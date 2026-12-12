"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SURAHS, getSurahById } from "@/data/surahs";
import { getSurahText } from "@/services/quran/textService";
import { buildAyahTrack, surahTracksToQueueItems } from "@/lib/providers/contentProvider";
import { getAudioEngine } from "@/lib/audio/engine";
import { usePlayerStore } from "@/stores/player";
import { progressStorage } from "@/lib/storage/progress";
import type { AudioTrack } from "@/types/content";
import {
  BASMALA_TEXT,
  MUSHAF_LAST_PAGE_KEY,
  MUSHAF_JUZ_START_PAGES,
  MUSHAF_TOTAL_PAGES,
  SURAH_WITHOUT_BASMALA,
  getMushafPage,
  getMushafSurahStarts,
  juzOfPage,
  juzPageRange,
  nextKhatmahPage,
  parseMushafPageParam,
  toArabicIndic,
  type MushafPageLayout,
} from "@/lib/mushaf-pages";
import type { MushafPageEntry } from "@/data/mushaf-pages";

/* ===========================================================================
   المصحف الورقي — الفهرس (/mushaf) + جزيرة الصفحة الورقية (MushafPageClient).
   الجزيرة تُصدَّر باسم مخصص وتُستخدم من src/app/mushaf/[page]/page.tsx (مكوّن سيرفر
   ثابت) — هكذا تبقى صفحات الـ604 قابلة للتوليد الثابت مع تفاعل عميل خفيف.
   =========================================================================== */

/** لون حبر النص الورقي (بني داكن على ورق كريمي، وكريمي دافئ في الوضع الداكن) */
const INK_CLASS = "text-[#2A2114] dark:text-[#E9DFC5]";

/** بوابة الترطيب: false على السيرفر وفي passes الترطيب، true بعد ذلك على العميل */
const noopSubscribe = () => () => {};

/** قراءة آخر صفحة (آمنة على السيرفر — window guard) */
function readLastPage(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(MUSHAF_LAST_PAGE_KEY);
    const n = raw ? parseInt(raw, 10) : NaN;
    return Number.isInteger(n) && n >= 1 && n <= MUSHAF_TOTAL_PAGES ? n : null;
  } catch {
    return null;
  }
}

/** صفحة بداية الوورد الافتراضية: ختمة ← آخر قراءة ← الأولى */
function resolvePreferredPage(khatmaNext: number | null, lastPage: number | null): number {
  return khatmaNext ?? lastPage ?? 1;
}

/* =========================== جزيرة الصفحة الورقية =========================== */

export function MushafPageClient({ layout }: { layout: MushafPageLayout }) {
  const router = useRouter();
  const reciterId = usePlayerStore((s) => s.reciterId);
  const [reloadKey, setReloadKey] = useState(0);
  const [jumpValue, setJumpValue] = useState("");
  const [startingAudio, setStartingAudio] = useState(false);

  // حالة النص: مفتاح يحدد جاهزية بيانات الصفحة الحالية — التحميل مشتق، بلا setState خارج الردود
  const [data, setData] = useState<{ key: string; texts: Map<string, string>; failed: boolean }>({
    key: "",
    texts: new Map(),
    failed: false,
  });
  const wantKey = `${layout.page}:${reloadKey}`;
  const loading = data.key !== wantKey;
  const failed = loading ? false : data.failed;
  const texts = data.texts;

  // تحميل النص العثماني من الـchunks المحلية (مثل باقي صفحات التطبيق)
  useEffect(() => {
    let cancelled = false;
    const ids = Array.from(new Set(layout.segments.map((s) => s.surahId)));
    Promise.all(ids.map((id) => getSurahText(id)))
      .then((lists) => {
        if (cancelled) return;
        const map = new Map<string, string>();
        for (const verses of lists) {
          for (const v of verses) map.set(v.key, v.text);
        }
        setData({ key: wantKey, texts: map, failed: false });
      })
      .catch(() => {
        if (!cancelled) setData({ key: wantKey, texts: new Map(), failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [layout, reloadKey, wantKey]);

  // إرجاع آخر صفحة قرأها المستخدم (يُحفظ عند كل زيارة)
  useEffect(() => {
    try {
      localStorage.setItem(MUSHAF_LAST_PAGE_KEY, String(layout.page));
    } catch {
      /* التخزين غير متاح — تجاهل */
    }
  }, [layout.page]);

  // التنقل بأسهم لوحة المفاتيح — RTL: يسار = التالية، يمين = السابقة
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.key === "ArrowLeft" && layout.next) router.push(`/mushaf/${layout.next}`);
      else if (e.key === "ArrowRight" && layout.prev) router.push(`/mushaf/${layout.prev}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, layout.next, layout.prev]);

  const ayahCount = useMemo(
    () => layout.segments.reduce((sum, s) => sum + (s.to - s.from + 1), 0),
    [layout]
  );

  // «استمع هذه الصفحة» — بناء قائمة آيات الصفحة عبر محرك التشغيل الحالي
  const playPage = useCallback(async () => {
    const engine = getAudioEngine();
    const tracks: AudioTrack[] = [];
    for (const seg of layout.segments) {
      for (let a = seg.from; a <= seg.to; a++) {
        const t = buildAyahTrack(seg.surahId, a, reciterId);
        if (t) tracks.push(t);
      }
    }
    if (tracks.length === 0) {
      toast.error("لا توجد ملفات صوتية متاحة لهذه الصفحة");
      return;
    }
    setStartingAudio(true);
    try {
      engine.setQueue(surahTracksToQueueItems(tracks), 0);
      await engine.playTrack(tracks[0]);
      toast.success(
        `تشغيل صفحة ${toArabicIndic(layout.page)} — ${toArabicIndic(tracks.length)} آية`
      );
    } finally {
      setStartingAudio(false);
    }
  }, [layout, reciterId]);

  const submitJump = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const n = parseMushafPageParam(jumpValue.trim());
      if (!n) {
        toast.error("أدخل رقم صفحة بين ١ و٦٠٤");
        return;
      }
      router.push(`/mushaf/${n}`);
    },
    [jumpValue, router]
  );

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 pb-10">
      {/* شريط الأدوات — فوق الورقة */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          onClick={playPage}
          disabled={startingAudio}
          className="h-11 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-md shadow-gold/25 transition-all hover:brightness-110 active:scale-95"
          aria-label={`استمع إلى آيات صفحة ${layout.page}`}
        >
          {startingAudio ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          )}
          استمع هذه الصفحة
        </Button>
        <form onSubmit={submitJump} className="flex items-center gap-1.5">
          <Input
            inputMode="numeric"
            placeholder="رقم الصفحة"
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            aria-label="القفز إلى صفحة برقمها"
            className="h-11 w-28 rounded-full border-border/70 bg-card/80 text-center tabular-nums"
          />
          <Button
            type="submit"
            variant="outline"
            className="h-11 rounded-full border-gold/40 px-4 font-semibold hover:bg-gold/10"
          >
            اذهب
          </Button>
        </form>
        <Link
          href="/mushaf"
          className="inline-flex h-11 items-center gap-1 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
          aria-label="العودة إلى فهرس المصحف"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          الفهرس
        </Link>
      </div>

      {/* ================= الورقة ================= */}
      <article
        aria-label={`صفحة ${layout.page} من المصحف`}
        className="relative overflow-hidden rounded-md border-[3px] border-[color:var(--gold)] bg-[#FBF7EA] shadow-[0_14px_44px_-14px_rgba(23,89,74,0.45)] dark:bg-[#191512] dark:shadow-[0_14px_44px_-14px_rgba(0,0,0,0.8)]"
      >
        {/* الإطار الذهبي المزدوج — الخط الداخلي الرفيع */}
        <div
          className="pointer-events-none absolute inset-2 z-10 rounded-[2px] border border-[color:var(--gold)]/60 dark:border-[color:var(--gold)]/45"
          aria-hidden="true"
        />

        <div className="relative px-4 pb-3 pt-5 sm:px-8">
          {/* وسم الجزء عند بدايته */}
          {layout.juzLabel !== null ? (
            <div className="mb-3 flex justify-center">
              <span className="rounded-full border border-[color:var(--gold)]/70 bg-[color:var(--gold)]/10 px-4 py-0.5 text-xs font-bold text-[color:var(--burgundy)] dark:text-[color:var(--gold)]">
                الجزء {toArabicIndic(layout.juzLabel)}
              </span>
            </div>
          ) : null}

          {layout.segments.map((seg) => {
            const surah = getSurahById(seg.surahId);
            if (!surah) return null;
            const ayat: ReactNode[] = [];
            if (loading) {
              // هيكل تحميل مطابق للشكل (نفسه في SSR والترطيب)
              for (let i = 0; i < 6; i++) {
                ayat.push(
                  <span
                    key={`sk-${seg.surahId}-${i}`}
                    className="mx-auto mb-3 block h-4 animate-pulse rounded bg-[#e5dcc3] dark:bg-[#2a241c]"
                    style={{ width: `${94 - (i % 3) * 14}%` }}
                  />
                );
              }
            } else if (failed) {
              ayat.push(
                <span key="err" className="block text-center text-sm text-muted-foreground">
                  تعذّر تحميل نص هذه الصفحة.
                </span>
              );
            } else {
              for (let a = seg.from; a <= seg.to; a++) {
                const text = texts.get(`${seg.surahId}:${a}`);
                ayat.push(
                  <span key={`${seg.surahId}:${a}`}>
                    {text ?? ""}
                    <span
                      className="ayah-end mx-0.5 align-middle text-[0.72em] text-[color:var(--gold)] dark:text-[color:var(--gold)]"
                      aria-label={`الآية ${a}`}
                    >
                      {`\u06DD${toArabicIndic(a)}`}
                    </span>{" "}
                  </span>
                );
              }
            }

            return (
              <div key={`${seg.surahId}-${seg.from}`}>
                {/* شريط اسم السورة عند بدايتها — بلون الهوية */}
                {seg.startsSurah ? (
                  <header className="mb-3 overflow-hidden rounded-md bg-[color:var(--burgundy)] text-[color:var(--cream)] shadow-sm">
                    <div className="flex items-center justify-between gap-2 border-b border-[color:var(--gold)]/50 px-3 py-1 text-[10px] font-medium sm:text-xs">
                      <span>{surah.revelationType === "meccan" ? "مكية" : "مدنية"}</span>
                      <span className="tabular-nums">
                        عدد آياتها {toArabicIndic(surah.ayahCount)}
                      </span>
                    </div>
                    <div className="quran-text py-1.5 text-center text-lg font-bold sm:text-xl">
                      سُورَةُ {surah.name}
                    </div>
                  </header>
                ) : (
                  <p className="mb-1 text-center text-[11px] text-[#8a7a5c] dark:text-[#9b8a68]">
                    تتمة سورة {surah.name}
                  </p>
                )}

                {/* البسملة سطرًا مستقلًا عند بداية السورة (ما عدا الفاتحة والتوبة) */}
                {seg.startsSurah && !SURAH_WITHOUT_BASMALA.has(seg.surahId) ? (
                  <p
                    dir="rtl"
                    className={cn(
                      "quran-text my-2 text-center text-base font-bold text-[color:var(--burgundy)] sm:text-lg dark:text-[color:var(--gold)]",
                      failed && "hidden"
                    )}
                  >
                    {BASMALA_TEXT}
                  </p>
                ) : null}

                {/* نص الصفحة — سطر متصل موزّع الأطراف كالورق */}
                <p
                  dir="rtl"
                  className={cn(
                    "quran-text text-justify leading-[2.35] tracking-normal",
                    INK_CLASS,
                    failed && "min-h-24"
                  )}
                  style={{
                    fontSize: "clamp(1.05rem, 1.2vw + 0.85rem, 1.45rem)",
                    wordSpacing: "0.12em",
                  }}
                >
                  {ayat}
                </p>

                {failed && !loading ? (
                  <div className="mt-2 text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-full text-xs"
                      onClick={() => setReloadKey((k) => k + 1)}
                    >
                      إعادة المحاولة
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* رقم الصفحة أسفل الوسط بإطار زخرفي */}
          <div className="mt-5 flex justify-center pb-1">
            <span className="tabular-nums rounded-full border border-[color:var(--gold)]/70 px-4 py-0.5 text-sm font-bold text-[color:var(--burgundy)] dark:text-[color:var(--gold)]">
              {toArabicIndic(layout.page)}
            </span>
          </div>
        </div>
      </article>

      {/* ================= التنقل ================= */}
      <nav className="flex items-center justify-between gap-3" aria-label="التنقل بين الصفحات">
        {layout.prev !== null ? (
          <Button
            asChild
            variant="outline"
            className="h-12 flex-1 rounded-full border-gold/40 font-semibold hover:bg-gold/10 active:scale-95 sm:flex-none sm:px-6"
          >
            <Link href={`/mushaf/${layout.prev}`} aria-label={`الصفحة السابقة ${layout.prev}`}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
              السابقة
              <span className="tabular-nums text-muted-foreground">{toArabicIndic(layout.prev)}</span>
            </Link>
          </Button>
        ) : (
          <span className="flex-1 sm:flex-none" />
        )}

        <span className="tabular-nums text-sm text-muted-foreground">
          {toArabicIndic(layout.page)} / {toArabicIndic(MUSHAF_TOTAL_PAGES)}
        </span>

        {layout.next !== null ? (
          <Button
            asChild
            className="h-12 flex-1 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-md shadow-gold/25 hover:brightness-110 active:scale-95 sm:flex-none"
          >
            <Link href={`/mushaf/${layout.next}`} aria-label={`الصفحة التالية ${layout.next}`}>
              <span className="tabular-nums">{toArabicIndic(layout.next)}</span>
              التالية
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <span className="flex-1 sm:flex-none" />
        )}
      </nav>
      <p className="text-center text-xs text-muted-foreground">
        استخدم أسهم لوحة المفاتيح ← → للتنقل بين الصفحات
      </p>
    </div>
  );
}

/* =============================== الفهرس =============================== */

export default function MushafIndexPage() {
  // الترطيب الآمن: قيم العميل في lazy initializers محمية بفحص window (مثل باقي الصفحات)،
  // والبوابة mounted عبر useSyncExternalStore — بلا أي setState داخل الأثر.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [lastPage] = useState<number | null>(() => readLastPage());
  const [khatmaDone] = useState<number[]>(() => progressStorage.getKhatmahPages());
  const [goalPages] = useState(() => progressStorage.getGoalPages());
  const [juzOverride, setJuzOverride] = useState<number | null>(null);

  const khatmaNext = useMemo(() => nextKhatmahPage(khatmaDone), [khatmaDone]);
  // الجزء الافتراضي: من ورد الختمة أو آخر قراءة (بعد الترطيب) — والتغيير اليدوي له الأولوية
  const juz = juzOverride ?? (mounted ? juzOfPage(resolvePreferredPage(khatmaNext, lastPage)) : 1);

  const doneSet = useMemo(() => new Set(khatmaDone), [khatmaDone]);
  const doneCount = khatmaDone.length;
  const donePct = Math.round((doneCount / MUSHAF_TOTAL_PAGES) * 100);
  const surahStarts = useMemo(() => getMushafSurahStarts(), []);

  const juzPages = useMemo(() => {
    const [start, end] = juzPageRange(juz);
    const list: MushafPageEntry[] = [];
    for (let p = start; p <= end; p++) {
      const entry = getMushafPage(p);
      if (entry) list.push(entry);
    }
    return list;
  }, [juz]);

  const selectJuz = useCallback((n: number) => {
    setJuzOverride(n);
  }, []);

  const preferred = resolvePreferredPage(khatmaNext, lastPage);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-10">
      {/* ================= الترويسة ================= */}
      <header className="relative overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground shadow-lg shadow-gold/10 animate-fade-in-up">
        <div className="pattern-arabesque absolute inset-0 opacity-25" aria-hidden="true" />
        <div
          className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-l from-transparent via-gold/60 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10 space-y-1.5 text-center">
          <Badge
            variant="secondary"
            className="mb-1 rounded-full border-0 bg-primary-foreground/20 px-3 text-primary-foreground backdrop-blur-sm"
          >
            <BookMarked className="h-3 w-3" aria-hidden="true" />
            المصحف الورقي
          </Badge>
          <h1 className="quran-text text-3xl font-bold">المصحف الورقي</h1>
          <p className="text-sm text-primary-foreground/80">
            ٦٠٤ صفحات كالمصحف المدني — الرسم العثماني بخط أميري، مربوط بورد ختمتك
          </p>
        </div>
      </header>

      {/* ================= بطاقتا المتابعة والورد ================= */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="متابعة القراءة والختمة">
        {/* متابعة القراءة */}
        {!mounted ? (
          <Card className="p-4" aria-hidden="true">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="mt-3 h-8 w-32 animate-pulse rounded bg-muted" />
          </Card>
        ) : lastPage ? (
          <Card className="group flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-gold/10">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/15 text-accent ring-1 ring-gold/30 dark:text-gold">
              <History className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">متابعة القراءة</p>
              <p className="font-bold">
                الصفحة {toArabicIndic(lastPage)}
                <span className="ms-2 text-xs font-normal text-muted-foreground">
                  (آخر ما قرأته)
                </span>
              </p>
            </div>
            <Button
              asChild
              size="sm"
              className="h-9 shrink-0 rounded-full bg-primary px-4 text-primary-foreground hover:brightness-110"
            >
              <Link href={`/mushaf/${lastPage}`} aria-label={`متابعة القراءة من الصفحة ${lastPage}`}>
                افتح
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </Card>
        ) : (
          <Card className="flex items-center gap-3 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/15 text-accent ring-1 ring-gold/30 dark:text-gold">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">ابدأ القراءة</p>
              <p className="font-bold">من صفحة الفاتحة</p>
            </div>
            <Button
              asChild
              size="sm"
              className="h-9 shrink-0 rounded-full bg-primary px-4 text-primary-foreground hover:brightness-110"
            >
              <Link href="/mushaf/1" aria-label="فتح الصفحة الأولى">
                افتح
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </Card>
        )}

        {/* ورد اليوم من الختمة */}
        {!mounted ? (
          <Card className="p-4" aria-hidden="true">
            <div className="h-4 w-28 animate-pulse rounded bg-muted" />
            <div className="mt-3 h-8 w-36 animate-pulse rounded bg-muted" />
          </Card>
        ) : (
          <Card className="flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-gold/10">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <BookMarked className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">ورد اليوم من الختمة</p>
              <p className="font-bold">
                الصفحة {toArabicIndic(khatmaNext ?? 1)}
                <span className="ms-2 text-xs font-normal text-muted-foreground">
                  الورد: {toArabicIndic(goalPages)} صفحات/يوم
                </span>
              </p>
              <div
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={donePct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`أُنجز ${doneCount} صفحة من ${MUSHAF_TOTAL_PAGES}`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-l from-gold to-primary transition-[width] duration-500"
                  style={{ width: `${Math.max(2, donePct)}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] tabular-nums text-muted-foreground">
                أُنجز {toArabicIndic(doneCount)} من {toArabicIndic(MUSHAF_TOTAL_PAGES)} صفحة ({toArabicIndic(donePct)}٪)
              </p>
            </div>
            <Button
              asChild
              size="sm"
              className="h-9 shrink-0 rounded-full bg-primary px-4 text-primary-foreground hover:brightness-110"
            >
              <Link
                href={`/mushaf/${khatmaNext ?? 1}`}
                aria-label={`فتح ورد اليوم: الصفحة ${khatmaNext ?? 1}`}
              >
                افتح
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </Card>
        )}
      </section>

      {/* ================= اختيار الجزء + شبكة الصفحات ================= */}
      <section className="space-y-3" aria-label="تصفح الصفحات حسب الجزء">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold font-arabic">تصفّح بالأجزاء</h2>
          <Badge variant="outline" className="border-gold/40 bg-gold/10 tabular-nums text-accent dark:text-gold">
            الجزء {toArabicIndic(juz)} — الصفحات {toArabicIndic(juzPageRange(juz)[0])}–
            {toArabicIndic(juzPageRange(juz)[1])}
          </Badge>
        </div>

        {/* أزرار الأجزاء الثلاثين */}
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10" role="tablist" aria-label="الأجزاء الثلاثون">
          {MUSHAF_JUZ_START_PAGES.map((startPage, i) => {
            const n = i + 1;
            const active = juz === n;
            return (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`الجزء ${n} — يبدأ في الصفحة ${startPage}`}
                onClick={() => selectJuz(n)}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border py-2 transition-all active:scale-95",
                  active
                    ? "border-transparent bg-gradient-to-br from-primary to-accent text-white shadow-md shadow-gold/25"
                    : "border-border/70 bg-card/60 hover:-translate-y-0.5 hover:border-gold/40"
                )}
              >
                <span className="text-base font-bold tabular-nums">{toArabicIndic(n)}</span>
                <span className={cn("text-[8px]", active ? "text-white/80" : "text-muted-foreground")}>
                  جزء
                </span>
              </button>
            );
          })}
        </div>

        {/* شبكة صفحات الجزء المحدد */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {juzPages.map((entry, i) => {
            const first = entry.surahs[0];
            const surah = SURAHS[first.surahId - 1];
            const isDone = doneSet.has(entry.page - 1);
            return (
              <Link
                key={entry.page}
                href={`/mushaf/${entry.page}`}
                aria-label={`الصفحة ${entry.page} — ${surah?.name ?? ""} من آية ${first.from}`}
                className={cn(
                  "group relative overflow-hidden rounded-xl border p-3 transition-all animate-fade-in-up active:scale-[0.98]",
                  isDone
                    ? "border-accent/40 bg-accent/5 hover:-translate-y-0.5 hover:border-gold/50"
                    : "border-border/70 bg-card/60 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md hover:shadow-gold/10"
                )}
                style={{ animationDelay: `${Math.min(i * 25, 250)}ms`, animationFillMode: "both" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="quran-text text-xl font-bold text-[color:var(--burgundy)] dark:text-[color:var(--gold)] tabular-nums">
                    {toArabicIndic(entry.page)}
                  </span>
                  {entry.juz ? (
                    <span className="rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[9px] font-bold text-accent dark:text-gold">
                      جزء {toArabicIndic(entry.juz)}
                    </span>
                  ) : isDone ? (
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-white" aria-label="مكتملة في الختمة">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 truncate text-xs font-semibold">{surah?.name}</p>
                <p className="tabular-nums text-[10px] text-muted-foreground">
                  آية {toArabicIndic(first.from)}–{toArabicIndic(first.to)}
                  {entry.surahs.length > 1 ? ` +${toArabicIndic(entry.surahs.length - 1)} سورة` : ""}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ================= بدايات السور ================= */}
      <section className="space-y-3" aria-label="بدايات السور">
        <h2 className="text-lg font-bold font-arabic">بداية السور</h2>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4">
          {surahStarts.map((s) => {
            const surah = SURAHS[s.surahId - 1];
            return (
              <Link
                key={s.surahId}
                href={`/mushaf/${s.page}`}
                aria-label={`سورة ${surah?.name ?? ""} — تبدأ في الصفحة ${s.page}`}
                className="flex items-center justify-between gap-1.5 rounded-lg border border-border/60 bg-card/50 px-2.5 py-1.5 text-sm transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:bg-gold/5 active:scale-[0.98]"
              >
                <span className="quran-text truncate font-bold">{surah?.name}</span>
                <span className="tabular-nums shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary dark:text-gold">
                  {toArabicIndic(s.page)}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ================= معاينة سريعة لورد اليوم (شبكة الورقية) ================= */}
      <section className="text-center" aria-label="فتح المصحف">
        <p className="mb-3 text-sm text-muted-foreground">
          جاهز للقراءة؟ افتح صفحة وردك مباشرة في شكلها الورقي.
        </p>
        <Button
          asChild
          className="h-12 rounded-full bg-gradient-to-br from-primary to-accent px-8 font-bold text-white shadow-lg shadow-gold/25 hover:brightness-110 active:scale-95"
        >
          <Link href={`/mushaf/${preferred}`} aria-label={`فتح الصفحة ${preferred} في المصحف الورقي`}>
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            افتح المصحف الورقي — الصفحة {toArabicIndic(preferred)}
          </Link>
        </Button>
      </section>
    </div>
  );
}
