import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSurahById } from "@/data/surahs";
import { MUSHAF_PAGES, type MushafPageEntry } from "@/data/mushaf-pages";
import {
  buildMushafPageLayout,
  parseMushafPageParam,
  toArabicIndic,
  type MushafPageLayout,
} from "@/lib/mushaf-pages";
import { MushafPageClient } from "@/app/mushaf/page";

/**
 * المصحف الورقي — صفحة واحدة ورقية من الـ604 (سيرفر ثابت + جزيرة عميل خفيفة).
 *
 * الأداء: هذا الملف وظائف صرفة وبلا استيرادات ثقيلة، فتولّد Next كل الصفحات الـ604
 * ثابتًا وقت البناء (النص يُجلب لاحقًا من الـchunks المحلية في العميل كما في باقي
 * صفحات التطبيق).
 *
 * لتقييد التوليد الثابت لاحقًا إن أبطأ البناء — تعديل سطر واحد في generateStaticParams
 * (مثال: أول 40 صفحة فقط، والبقية تُصيَّر عند الطلب لأن dynamicParams يساوي true افتراضيًا):
 *   return MUSHAF_PAGES.slice(0, 40).map((p) => ({ page: String(p.page) }));
 */

export function generateStaticParams(): { page: string }[] {
  return MUSHAF_PAGES.map((p) => ({ page: String(p.page) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  const n = parseMushafPageParam(page);
  const entry = n ? getSurahNames(n) : null;
  return {
    title: `صفحة ${n ? toArabicIndic(n) : page} — المصحف الورقي`,
    description: entry
      ? `صفحة ${n} من المصحف الورقي المدني (604 صفحات): ${entry}. نص عثماني بخط أميري مع إمكانية الاستماع وربط بورد الختمة.`
      : "صفحة من المصحف الورقي المدني — 604 صفحات بالرسم العثماني.",
  };
}

function getSurahNames(page: number): string | null {
  const entry = MUSHAF_PAGES[page - 1];
  if (!entry) return null;
  return entry.surahs
    .map((seg: MushafPageEntry["surahs"][number]) => {
      const s = getSurahById(seg.surahId);
      return s ? `سورة ${s.name} (آيات ${seg.from}–${seg.to})` : "";
    })
    .filter(Boolean)
    .join(" و");
}

export default async function MushafPaperPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const n = parseMushafPageParam(page);
  const layout: MushafPageLayout | null = n ? buildMushafPageLayout(n) : null;
  if (!layout) notFound();
  return <MushafPageClient layout={layout} />;
}
