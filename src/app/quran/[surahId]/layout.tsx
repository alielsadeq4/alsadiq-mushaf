import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getSurahById } from "@/data/surahs";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

type SurahPageProps = {
  children: ReactNode;
  params: Promise<{ surahId: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ surahId: string }> }): Promise<Metadata> {
  const { surahId } = await params;
  const id = Number.parseInt(surahId, 10);
  const surah = Number.isFinite(id) ? getSurahById(id) : undefined;

  if (!surah) {
    return { title: "السورة غير موجودة" };
  }

  const revelation = surah.revelationType === "meccan" ? "مكية" : "مدنية";
  const title = `سورة ${surah.name} — استماع وتلاوة كاملة`;
  const description = `استمع لسورة ${surah.name} (${surah.nameLatin} — ${surah.nameTranslation}) كاملة بأصوات نخبة من القرّاء: ${surah.ayahCount} آية، ${revelation} — مع النص المتزامن مع التلاوة، وضع الحفظ والتسميع، والتنزيل للاستماع بدون إنترنت على منصة الصادق.`;
  const url = `/quran/${surah.id}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "الصادق",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SurahLayout({ children, params }: SurahPageProps) {
  const { surahId } = await params;
  const id = Number.parseInt(surahId, 10);
  const surah = Number.isFinite(id) ? getSurahById(id) : undefined;

  if (!surah) return <>{children}</>;

  const revelation = surah.revelationType === "meccan" ? "مكية" : "مدنية";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `سورة ${surah.name} — ${surah.nameLatin}`,
    alternateName: surah.nameTranslation,
    description: `استماع وتلاوة سورة ${surah.name} كاملة — ${surah.ayahCount} آية — ${revelation}`,
    inLanguage: "ar",
    isPartOf: {
      "@type": "WebSite",
      name: "الصادق — منصة الاستماع الإسلامي",
      url: SITE_URL,
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "القرآن الكريم", item: `${SITE_URL}/quran` },
        { "@type": "ListItem", position: 3, name: `سورة ${surah.name}`, item: `${SITE_URL}/quran/${surah.id}` },
      ],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
