"use client";

import { useState, useEffect, useRef } from "react";
import {
  BookOpenText,
  ChevronDown,
  Share2,
  Play,
  FileText,
  Languages,
  ImagePlus,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  getSurahText,
  type QuranVerse,
} from "@/services/quran/textService";
import { getSurahTafsir, TAFSIR_SOURCE } from "@/services/quran/tafsirService";
import {
  getSurahTranslation,
  TRANSLATION_SOURCE,
  type TranslationVerse,
} from "@/services/quran/translationService";
import { getSurahById } from "@/data/surahs";
import { ShareImageDialog } from "@/components/quran/share-image-dialog";
import { shareAyah } from "@/lib/share";
import { cn } from "@/lib/utils";

/** Arabic-Indic digits for ornamental numerals (visual only) */
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
function toArabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

interface QuranTextViewProps {
  surahId: number;
  currentAyah?: number;
  autoScroll?: boolean;
  /** Scroll to this ayah once on load (deep link ?ayah=N) */
  initialAyah?: number;
  /** Called when the user taps play on an ayah row */
  onPlayAyah?: (ayah: number) => void;
  className?: string;
}

export function QuranTextView({
  surahId,
  currentAyah = 0,
  autoScroll = true,
  initialAyah = 0,
  onPlayAyah,
  className,
}: QuranTextViewProps) {
  const [verses, setVerses] = useState<QuranVerse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // English translation (global toggle — loaded lazily for the whole surah)
  const [showTranslation, setShowTranslation] = useState(false);
  const [translationMap, setTranslationMap] = useState<Record<number, string>>({});
  const [translationLoading, setTranslationLoading] = useState(false);
  const translationLoadedFor = useRef<number | null>(null);

  // Tafsir state (loaded lazily for the whole surah on first open)
  const [tafsirMap, setTafsirMap] = useState<Record<number, string>>({});
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [openTafsir, setOpenTafsir] = useState<Set<number>>(new Set());
  const tafsirLoadedFor = useRef<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);
  const initialScrolledFor = useRef<string | null>(null);

  // Load Quran text (الـsetState داخل دالة async وليس في جسم الأثر المتزامن)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getSurahText(surahId);
        if (cancelled) return;
        setVerses(data);
        setLoading(false);
      } catch {
        if (cancelled) return;
        setError("تعذر تحميل نص السورة");
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [surahId]);

  // Reset tafsir state when surah changes — الحالة تُضبط أثناء الرندر بنمط
  // prev-key الشرطي (نمط React المعتمد «اضبط الحالة عند تغيّر prop»)، والمرايا
  // المرجعية تُصفَّر في أثر مستقل (المراجع لا تُلمس أثناء الرندر).
  const [prevSurahId, setPrevSurahId] = useState(surahId);
  if (prevSurahId !== surahId) {
    setPrevSurahId(surahId);
    setOpenTafsir(new Set());
    setTafsirMap({});
  }
  useEffect(() => {
    tafsirLoadedFor.current = null;
    translationLoadedFor.current = null;
  }, [surahId]);

  // Persist translation preference (داخل ردّ rAF وليس في جسم الأثر المتزامن)
  useEffect(() => {
    let raf = 0;
    try {
      const saved = localStorage.getItem("sadik:show-translation");
      if (saved === "1") raf = requestAnimationFrame(() => setShowTranslation(true));
    } catch {
      // ignore
    }
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggleTranslation = () => {
    setShowTranslation((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sadik:show-translation", next ? "1" : "0");
      } catch {
        // ignore
      }
      if (next) void ensureTranslation();
      return next;
    });
  };

  const ensureTranslation = async () => {
    if (translationLoadedFor.current === surahId || translationLoading) return;
    setTranslationLoading(true);
    try {
      const data = await getSurahTranslation(surahId);
      const map: Record<number, string> = {};
      for (const v of data) map[v.n] = v.text;
      setTranslationMap(map);
    } finally {
      setTranslationLoading(false);
      translationLoadedFor.current = surahId;
    }
  };

  // Follow the recitation
  useEffect(() => {
    if (!autoScroll || !currentAyah || !activeRef.current) return;
    activeRef.current.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [currentAyah, autoScroll]);

  // Deep link: scroll to ?ayah=N once after text loads
  useEffect(() => {
    if (!initialAyah || loading) return;
    const stamp = `${surahId}:${initialAyah}`;
    if (initialScrolledFor.current === stamp) return;
    const el = document.getElementById(`ayah-${surahId}-${initialAyah}`);
    if (el) {
      initialScrolledFor.current = stamp;
      setTimeout(() => {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    }
  }, [initialAyah, loading, surahId]);

  const ensureTafsir = async () => {
    if (tafsirLoadedFor.current === surahId || tafsirLoading) return;
    setTafsirLoading(true);
    try {
      const data = await getSurahTafsir(surahId);
      const map: Record<number, string> = {};
      for (const v of data) map[v.n] = v.text;
      setTafsirMap(map);
    } finally {
      setTafsirLoading(false);
      tafsirLoadedFor.current = surahId;
    }
  };

  const toggleTafsir = (n: number) => {
    setOpenTafsir((prev) => {
      const next = new Set(prev);
      if (next.has(n)) {
        next.delete(n);
      } else {
        next.add(n);
        void ensureTafsir();
      }
      return next;
    });
  };

  const handleShare = async (n: number) => {
    try {
      await shareAyah(surahId, n);
    } catch {
      // shareAyah handles its own fallbacks; silent here
    }
  };

  // الآية المُخطرّة لمشاركتها كصورة (بطاقة Canvas)
  const [imageAyah, setImageAyah] = useState<QuranVerse | null>(null);
  const surahMeta = getSurahById(surahId);

  // ============ Loading skeleton ============
  if (loading) {
    return (
      <Card className={cn("overflow-hidden", className)}>
        <div className="max-h-[420px] overflow-hidden p-4 space-y-3" dir="rtl" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-start gap-3 p-3">
              <div className="h-11 w-11 flex-shrink-0 rounded-full bg-muted animate-pulse ring-1 ring-gold/20" />
              <div className="flex-1 space-y-2">
                <div
                  className="h-4 rounded bg-muted animate-pulse"
                  style={{ width: `${88 - (i % 3) * 14}%`, animationDelay: `${i * 120}ms` }}
                />
                <div
                  className="h-4 rounded bg-muted animate-pulse"
                  style={{ width: `${55 - (i % 2) * 12}%`, animationDelay: `${i * 120 + 60}ms` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={cn("p-6 text-center", className)}>
        <FileText className="h-8 w-8 text-gold/50 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">{error}</p>
      </Card>
    );
  }

  if (verses.length === 0) {
    return (
      <Card className={cn("p-6 text-center", className)}>
        <p className="text-sm text-muted-foreground">لا يوجد نص متاح</p>
      </Card>
    );
  }

  // ============ Verses ============
  return (
    <Card className={cn("overflow-hidden rounded-2xl border-border/70 shadow-sm", className)}>
      {/* Toolbar — translation toggle */}
      <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-l from-transparent to-gold/5 px-3 py-1.5">
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <FileText className="h-3.5 w-3.5 text-gold" />
          {toArabicDigits(verses.length)} آية
        </span>
        <button
          type="button"
          onClick={toggleTranslation}
          aria-pressed={showTranslation}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all active:scale-95",
            showTranslation
              ? "bg-primary/15 text-primary ring-1 ring-primary/30"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
          title="إظهار معاني القرآن بالإنجليزية"
        >
          <Languages className="h-4 w-4" />
          الترجمة الإنجليزية
        </button>
      </div>
      <div
        ref={containerRef}
        className="max-h-[460px] overflow-y-auto p-3 space-y-2"
        dir="rtl"
      >
        {verses.map((verse, idx) => {
          const isActive = verse.n === currentAyah;
          const isPast = currentAyah > 0 && verse.n < currentAyah;
          const tafsirOpen = openTafsir.has(verse.n);
          return (
            <div
              key={verse.n}
              ref={isActive ? activeRef : undefined}
              className={cn(
                "rounded-2xl transition-all duration-300",
                isActive
                  ? "bg-gradient-to-l from-primary/10 via-primary/5 to-gold/10 ring-1 ring-gold/60 shadow-sm animate-ayah-pulse"
                  : "hover:bg-muted/40",
                tafsirOpen && !isActive && "bg-muted/30"
              )}
              id={`ayah-${surahId}-${verse.n}`}
              data-ayah-active={isActive ? verse.n : undefined}
            >
              {/* Stagger entrance wrapper (capped delay) */}
              <div
                className="animate-fade-in-up"
                style={{
                  animationDelay: `${Math.min(idx * 18, 180)}ms`,
                  animationFillMode: "both",
                }}
              >
                <div className="flex items-start gap-3 p-3">
                  {/* Ornamental medallion — doubles as the play control */}
                  <button
                    type="button"
                    onClick={() => onPlayAyah?.(verse.n)}
                    title="تشغيل من هذه الآية"
                    aria-label={
                      isActive
                        ? `الآية ${verse.n} قيد التلاوة — تشغيل من هذه الآية`
                        : `تشغيل من الآية ${verse.n}`
                    }
                    className={cn(
                      "group/med relative flex-shrink-0 flex h-11 w-11 items-center justify-center rounded-full transition-all hover:-translate-y-0.5 active:scale-90",
                      isActive
                        ? "bg-primary shadow-md shadow-gold/40"
                        : "hover:bg-primary/10"
                    )}
                  >
                    <svg
                      viewBox="0 0 44 44"
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full"
                    >
                      <circle
                        cx="22"
                        cy="22"
                        r="20.5"
                        fill="none"
                        strokeWidth="1.5"
                        className={isActive ? "stroke-gold" : "stroke-gold/60 group-hover/med:stroke-gold"}
                      />
                      <circle
                        cx="22"
                        cy="22"
                        r="15.5"
                        fill="none"
                        strokeWidth="0.75"
                        className={isActive ? "stroke-gold/70" : "stroke-gold/30 group-hover/med:stroke-gold/60"}
                      />
                    </svg>
                    {isActive ? (
                      <Play className="relative h-4 w-4 fill-current text-primary-foreground" />
                    ) : (
                      <span className="relative text-[13px] font-bold text-foreground/85">
                        {toArabicDigits(verse.n)}
                      </span>
                    )}
                  </button>
                  <p
                    className={cn(
                      "quran-text text-xl leading-loose flex-1 text-right md:text-2xl",
                      isActive ? "text-primary font-medium" : "",
                      isPast && "text-muted-foreground/70"
                    )}
                  >
                    {verse.text}
                    <span className="inline-block mx-1 text-sm font-bold text-gold">۝{toArabicDigits(verse.n)}</span>
                  </p>
                </div>

                {/* English translation */}
                {showTranslation && (
                  <div className="pb-1 pe-4 ps-14" dir="ltr">
                    {translationLoading && translationMap[verse.n] === undefined ? (
                      <div className="space-y-1.5 py-1">
                        <div className="h-3 w-11/12 rounded bg-muted animate-pulse" />
                        <div className="h-3 w-3/4 rounded bg-muted animate-pulse" />
                      </div>
                    ) : translationMap[verse.n] ? (
                      <p className="text-[13px] leading-relaxed text-muted-foreground">
                        {translationMap[verse.n]}
                      </p>
                    ) : null}
                  </div>
                )}

                {/* Ayah actions */}
                <div className="flex items-center gap-1 px-2 pb-1.5 -mt-0.5">
                  <button
                    type="button"
                    onClick={() => toggleTafsir(verse.n)}
                    aria-pressed={tafsirOpen}
                    aria-label={tafsirOpen ? `إخفاء تفسير الآية ${verse.n}` : `عرض تفسير الآية ${verse.n}`}
                    className={cn(
                      "inline-flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90",
                      tafsirOpen
                        ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <BookOpenText className="h-4.5 w-4.5" />
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        tafsirOpen && "rotate-180 text-gold"
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShare(verse.n)}
                    aria-label={`مشاركة الآية ${verse.n}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-90"
                  >
                    <Share2 className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageAyah(verse)}
                    aria-label={`مشاركة الآية ${verse.n} كصورة`}
                    title="مشاركة كصورة"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-90"
                  >
                    <ImagePlus className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Tafsir panel */}
                {tafsirOpen && (
                  <div className="mx-3 mb-3 rounded-xl border border-gold/25 bg-gradient-to-b from-gold/5 to-transparent px-4 py-3">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-accent dark:text-gold">
                      <BookOpenText className="h-3.5 w-3.5" />
                      التفسير الميسر — الآية {toArabicDigits(verse.n)}
                    </p>
                    {tafsirLoading && tafsirMap[verse.n] === undefined ? (
                      <div className="space-y-2 py-1">
                        <div className="h-3.5 w-full rounded bg-muted animate-pulse" />
                        <div className="h-3.5 w-4/5 rounded bg-muted animate-pulse" />
                      </div>
                    ) : tafsirMap[verse.n] ? (
                      <p className="text-sm leading-relaxed text-foreground/90">
                        {tafsirMap[verse.n]}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        لا يوجد تفسير متاح لهذه الآية
                      </p>
                    )}
                    <p className="mt-2 border-t border-gold/20 pt-1.5 text-[10px] text-muted-foreground">
                      {TAFSIR_SOURCE}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {showTranslation && (
        <p className="border-t border-border/60 bg-muted/20 px-3 py-2 text-[10px] text-muted-foreground" dir="rtl">
          {TRANSLATION_SOURCE}
        </p>
      )}

      {/* حوار مشاركة الآية كصورة */}
      <ShareImageDialog
        open={imageAyah !== null}
        onOpenChange={(o) => {
          if (!o) setImageAyah(null);
        }}
        text={imageAyah?.text ?? ""}
        surahName={surahMeta?.name ?? "القرآن"}
        ayahNumber={imageAyah?.n ?? 0}
      />
    </Card>
  );
}
