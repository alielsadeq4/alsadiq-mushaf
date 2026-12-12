"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Share2, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { GlowButton } from "@/components/ui/glow-button";
import { SURAHS, getSurahById } from "@/data/surahs";
import { getAyahText } from "@/services/quran/textService";
import { getSurahTafsir } from "@/services/quran/tafsirService";
import { shareAyah } from "@/lib/share";

/**
 * آية اليوم — بطاقة مميزة على الصفحة الرئيسية.
 * اختيار ثابت (deterministic) لكل يوم: hash لمفتاح التاريخ المحلي % 6236
 * ثم إسقاط تراكمي على أعداد آيات السور. لا شبكة خارج chunk-fetches الموجودة.
 * الفشل صامت: نختفي دون كسر الصفحة الرئيسية أبدًا.
 */

const TOTAL_AYAHS = 6236;

/** djb2 — تجزئة ثابتة وسريعة لمفتاح التاريخ (YYYY-MM-DD) */
function hashDateKey(key: string): number {
  let h = 5381;
  for (let i = 0; i < key.length; i++) {
    h = (((h << 5) + h + key.charCodeAt(i)) >>> 0);
  }
  return h;
}

/** hash(التاريخ) % 6236 → {سورة، آية} عبر القائمة التراكمية لأعداد الآيات */
function pickDailyAyah(key: string): { surah: number; ayah: number } {
  const index = hashDateKey(key) % TOTAL_AYAHS; // 0..6235
  let acc = 0;
  for (const s of SURAHS) {
    if (index < acc + s.ayahCount) {
      return { surah: s.id, ayah: index - acc + 1 };
    }
    acc += s.ayahCount;
  }
  // غير قابل للوصول نظريًا (المجموع = 6236) — احتياط آمن
  return { surah: 1, ayah: 1 };
}

/** مفتاح التاريخ المحلي YYYY-MM-DD (لا نستخدم toISOString لأنه UTC) */
function localDateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

type LoadStatus = "loading" | "ready" | "error";

interface DailyAyah {
  surah: number;
  ayah: number;
  name: string;
  text: string;
  tafsir: string;
}

/** Skeleton بنفس شكل البطاقة (shimmer/pulse) — يُعرض أيضًا أثناء SSR */
function DailyAyahSkeleton() {
  return (
    <GlassCard glow className="overflow-hidden rounded-2xl" aria-hidden="true">
      <div className="h-12 animate-pulse bg-burgundy/90" />
      <div className="space-y-3 p-4">
        <div className="mx-auto h-5 w-11/12 animate-pulse rounded bg-muted" />
        <div className="mx-auto h-5 w-4/5 animate-pulse rounded bg-muted" />
        <div className="mx-auto h-5 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-14 animate-pulse rounded-lg bg-muted/60" />
        <div className="flex gap-2 pt-1">
          <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
          <div className="h-9 w-9 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    </GlassCard>
  );
}

export function DailyAyahCard() {
  const router = useRouter();
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [dateLabel, setDateLabel] = useState("");
  const [ayah, setAyah] = useState<DailyAyah | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // الـsetState داخل دالة async وليس في جسم الأثر المتزامن — نفس الترتيب السابق
    void (async () => {
      const now = new Date();
      setDateLabel(
        new Intl.DateTimeFormat("ar-EG", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(now)
      );

      const { surah, ayah: ayahNum } = pickDailyAyah(localDateKey(now));

      Promise.all([getAyahText(surah, ayahNum), getSurahTafsir(surah)])
        .then(([text, tafsirList]) => {
          if (cancelled) return;
          const tafsirText =
            tafsirList.find((v) => v.key === `${surah}:${ayahNum}`)?.text ?? "";
          if (!text) {
            setStatus("error");
            return;
          }
          setAyah({
            surah,
            ayah: ayahNum,
            name: getSurahById(surah)?.name ?? "",
            text,
            tafsir: tafsirText,
          });
          setStatus("ready");
        })
        .catch(() => {
          if (!cancelled) setStatus("error");
        });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // فشل صامت — لا نعرض شيئًا ولا نكسر الصفحة الرئيسية
  if (status === "error") return null;
  if (status === "loading" || !ayah) return <DailyAyahSkeleton />;

  const canClamp = ayah.text.length > 180;

  const handleRead = () => {
    router.push(`/quran/${ayah.surah}?ayah=${ayah.ayah}`);
  };

  const handleShare = () => {
    shareAyah(ayah.surah, ayah.ayah);
  };

  return (
    <GlassCard glow className="animate-pop-in overflow-hidden rounded-2xl">
      {/* شريط الترويسة الزخرفي */}
      <div className="relative overflow-hidden bg-gradient-to-bl from-burgundy to-burgundy/85 px-4 py-3 text-primary-foreground">
        <div className="absolute inset-0 pattern-diamond opacity-30" aria-hidden="true" />
        <div className="relative z-10 flex items-center gap-2">
          <Sparkles className="h-4 w-4 flex-shrink-0 text-gold" aria-hidden="true" />
          <p className="font-bold text-sm" style={{ fontFamily: "var(--font-arabic)" }}>
            آية اليوم
          </p>
          <span className="ms-auto truncate text-[11px] text-primary-foreground/70">
            {dateLabel}
          </span>
        </div>
      </div>

      {/* نص الآية */}
      <div className="p-4 pt-4">
        <p
          className={`quran-text text-center text-2xl leading-[2.2] md:text-3xl ${
            expanded || !canClamp ? "" : "line-clamp-5"
          }`}
          dir="rtl"
          lang="ar"
        >
          ﴿ {ayah.text} ﴾
        </p>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          سورة {ayah.name} — الآية {ayah.ayah}
        </p>

        {canClamp && (
          <div className="mt-1 flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="pressable inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              aria-expanded={expanded}
            >
              {expanded ? "طوي النص" : "اقرأ الآية كاملة"}
            </button>
          </div>
        )}

        {/* مقتطف التفسير الميسر */}
        {ayah.tafsir && (
          <div className="mt-3 rounded-lg border border-border/50 bg-muted/60 p-3">
            <p className="mb-1 text-[11px] font-bold text-accent">التفسير الميسر</p>
            <p
              className="line-clamp-3 text-xs leading-relaxed text-muted-foreground md:text-sm"
              dir="rtl"
            >
              {ayah.tafsir}
            </p>
          </div>
        )}

        {/* الأفعال */}
        <div className="mt-4 flex items-center gap-2">
          <GlowButton size="sm" variant="primary" onClick={handleRead}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            اقرأ في المصحف
          </GlowButton>
          <button
            type="button"
            onClick={handleShare}
            aria-label="مشاركة الآية"
            className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card/60 text-muted-foreground transition-colors hover:border-accent/50 hover:bg-accent/10 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </GlassCard>
  );
}
