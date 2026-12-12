"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Baby,
  BadgeCheck,
  Car,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  DoorOpen,
  Eye,
  Flame,
  HeartHandshake,
  House,
  Info,
  MoonStar,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Share2,
  Sunrise,
  Sunset,
  Toilet,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { hapticSuccess, hapticTap, hapticTick } from "@/lib/haptics";
import { staggerStyle } from "@/lib/motion";
import {
  normalizeArabic,
  buildSurahQueueTracks,
  surahTracksToQueueItems,
} from "@/lib/providers/contentProvider";
import { playSurah } from "@/lib/audio/playback";
import { getAudioEngine } from "@/lib/audio/engine";
import { shareAyah, shareSurah } from "@/lib/share";
import { getSurahById } from "@/data/surahs";
import {
  TAHSEEN_CATEGORIES,
  DAILY_ROUTINE,
  QUICK_TAHSEEN_IDS,
  SCHOLARS_NOTE,
  HERO_AYAH,
  getTahseenItemById,
  TAHSEEN_TOTAL_ITEMS,
  type TahseenItem,
  type TahseenCategory,
} from "@/data/tahseen";
import type { AudioTrack } from "@/types/content";

// ============================================================================
// التحصين — 11 بابًا و48 صيغة واقية موثقة، مع قائمة تحصين يومي بعدّادات،
// وسلسلة التزام، وتشغيل صوتي للمعوذات وآية الكرسي، ووضع أطفال، ووضع سريع.
// كل الحالة على الجهاز في localStorage بمفاتيح تبدأ بـ sadik:
// ============================================================================

const KEY_DAILY = "sadik:tahseen-daily"; // { date, counts }
const KEY_STREAK = "sadik:tahseen-streak"; // { last, current, best }
const KEY_KIDS = "sadik:tahseen-kids"; // boolean
const KEY_PROGRESS = "sadik:tahseen-progress"; // { read: {itemId:true} }
const KEY_TAB = "sadik:tahseen-tab"; // categoryId

interface DailyState {
  date: string;
  counts: Record<string, number>;
}
interface StreakState {
  last: string;
  current: number;
  best: number;
}
interface ProgressState {
  read: Record<string, true>;
}

/** معرفات بنود الورد اليومي الفريدة (بعض الصيغ مشتركة بين الصباح والمساء) */
const ROUTINE_UNIQUE_IDS = Array.from(new Set(DAILY_ROUTINE.flatMap((s) => s.itemIds)));

const SLOT_ICONS: Record<string, LucideIcon> = {
  morning: Sunrise,
  evening: Sunset,
  sleep: MoonStar,
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "morning-evening": Sunrise,
  sleep: MoonStar,
  "exit-enter": DoorOpen,
  khala: Toilet,
  travel: Car,
  home: House,
  kids: Baby,
  ayn: Eye,
  shaytan: ShieldAlert,
  khawf: Flame,
  marital: HeartHandshake,
};

const KIND_LABELS: Record<TahseenItem["kind"], string> = {
  quran: "قرآن",
  dhikr: "ذكر",
  action: "عمل",
  referral: "إحالة",
};

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicDigits(n: number): string {
  return String(n)
    .split("")
    .map((d) => AR_DIGITS[Number(d)] ?? d)
    .join("");
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function yesterdayKey(): string {
  const t = new Date();
  t.setDate(t.getDate() - 1);
  return toDateKey(t);
}

/** 1 يوم، 2 يومان، 3–10 أيام، 11+ يومًا */
function streakLabel(n: number): string {
  if (n === 1) return "يوم واحد متتالٍ";
  if (n === 2) return "يومان متتاليان";
  if (n <= 10) return `${n} أيام متتالية`;
  return `${n} يومًا متتاليًا`;
}

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* التخزين ممتلئ أو محجوب — نتجاهل بهدوء */
  }
}

/** هل المدى يغطي السورة كاملة؟ */
function isFullSurahRef(surahId: number, to: number): boolean {
  const surah = getSurahById(surahId);
  return !!surah && to === surah.ayahCount;
}

function rangeLabelOf(item: TahseenItem): string {
  const refs = item.ayahRefs ?? [];
  if (refs.length === 0) return "";
  const parts = refs.map((r) => {
    const surah = getSurahById(r.surahId);
    if (!surah) return "";
    if (r.from === r.to) return `${surah.name} ${toArabicDigits(r.from)}`;
    if (r.from === 1 && r.to === surah.ayahCount) return `سورة ${surah.name}`;
    return `${surah.name} ${toArabicDigits(r.from)}–${toArabicDigits(r.to)}`;
  });
  return parts.filter(Boolean).join(" + ");
}

export default function TahseenPage() {
  /* الحالة — تُقرأ من التخزين بعد التركيب (hydration-safe) */
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState(TAHSEEN_CATEGORIES[0].id);
  const [kids, setKids] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [dayKey, setDayKey] = useState("");
  const [streak, setStreak] = useState<StreakState>({ last: "", current: 0, best: 0 });
  const [read, setRead] = useState<Record<string, true>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);

  /* التحميل الأولي + انتقال منتصف الليل (ورد جديد وسلسلة محفوظة) */
  useEffect(() => {
    const today = toDateKey(new Date());
    const daily = loadJson<DailyState | null>(KEY_DAILY, null);
    const validCounts = daily && daily.date === today ? daily.counts : {};
    const savedStreak = loadJson<StreakState>(KEY_STREAK, { last: "", current: 0, best: 0 });
    const savedKids = loadJson<boolean>(KEY_KIDS, false);
    const savedProgress = loadJson<ProgressState>(KEY_PROGRESS, { read: {} });
    const savedTab = loadJson<string>(KEY_TAB, TAHSEEN_CATEGORIES[0].id);
    const validTab = TAHSEEN_CATEGORIES.some((c) => c.id === savedTab)
      ? savedTab
      : TAHSEEN_CATEGORIES[0].id;

    setDayKey(today);
    setCounts(validCounts);
    setStreak(savedStreak);
    setKids(savedKids);
    setRead(savedProgress.read);
    setActiveTab(validTab);
    setMounted(true);

    if (daily && daily.date !== today) saveJson(KEY_DAILY, { date: today, counts: {} });

    const t = setInterval(() => {
      const key = toDateKey(new Date());
      setDayKey((prev) => {
        if (key === prev) return prev;
        saveJson(KEY_DAILY, { date: key, counts: {} });
        setCounts({});
        return key;
      });
    }, 60000);
    return () => clearInterval(t);
  }, []);

  /* ---------------------------------------------------------- مشتقات */
  const activeCategory = useMemo(
    () => TAHSEEN_CATEGORIES.find((c) => c.id === activeTab) ?? TAHSEEN_CATEGORIES[0],
    [activeTab]
  );

  const doneToday = useMemo(
    () =>
      ROUTINE_UNIQUE_IDS.filter((id) => {
        const item = getTahseenItemById(id);
        const target = item?.repeat ?? 1;
        return (counts[id] ?? 0) >= target;
      }).length,
    [counts]
  );

  const routineTotal = ROUTINE_UNIQUE_IDS.length;
  const dayComplete = doneToday === routineTotal && routineTotal > 0;

  const readTotal = useMemo(
    () => TAHSEEN_CATEGORIES.reduce((sum, c) => sum + c.items.filter((i) => read[i.id]).length, 0),
    [read]
  );
  const overallPct = Math.round((readTotal / TAHSEEN_TOTAL_ITEMS) * 100);

  const searchResults = useMemo(() => {
    const q = normalizeArabic(query.trim());
    if (!q) return null;
    const out: { cat: TahseenCategory; items: TahseenItem[] }[] = [];
    for (const cat of TAHSEEN_CATEGORIES) {
      const items = cat.items.filter(
        (i) =>
          normalizeArabic(i.title).includes(q) ||
          normalizeArabic(i.text).includes(q) ||
          normalizeArabic(i.source).includes(q) ||
          normalizeArabic(i.reference).includes(q)
      );
      if (items.length > 0) out.push({ cat, items });
    }
    return out;
  }, [query]);

  /* ---------------------------------------------------------- حفظ */
  const saveCounts = useCallback((next: Record<string, number>) => {
    saveJson(KEY_DAILY, { date: toDateKey(new Date()), counts: next });
  }, []);

  const selectTab = useCallback((id: string) => {
    setActiveTab(id);
    saveJson(KEY_TAB, id);
    hapticTap();
  }, []);

  const toggleKids = useCallback(
    (on: boolean) => {
      setKids(on);
      saveJson(KEY_KIDS, on);
      hapticTap();
      toast.info(on ? "وضع الأطفال: خط أكبر وصيغة أقصر" : "العرض الكامل للبالغين");
    },
    []
  );

  const toggleRead = useCallback(
    (id: string) => {
      setRead((prev) => {
        const next = { ...prev };
        if (next[id]) delete next[id];
        else {
          next[id] = true;
          hapticTick();
        }
        saveJson(KEY_PROGRESS, { read: next } satisfies ProgressState);
        return next;
      });
    },
    []
  );

  /* ---------------------------------------------------------- الورد اليومي */
  const incrementRoutine = useCallback(
    (item: TahseenItem) => {
      const target = item.repeat ?? 1;
      const cur = counts[item.id] ?? 0;
      if (cur >= target) {
        hapticTap();
        toast.info("اكتمل هذا الورد بالفعل — بارك الله فيك");
        return;
      }
      const next = cur + 1;
      const nextCounts = { ...counts, [item.id]: next };
      setCounts(nextCounts);
      saveCounts(nextCounts);
      hapticTick();

      if (next >= target) {
        const allDone = ROUTINE_UNIQUE_IDS.every((id) => {
          const it = getTahseenItemById(id);
          return (nextCounts[id] ?? 0) >= (it?.repeat ?? 1);
        });
        if (allDone) {
          const nextStreak =
            streak.last === dayKey
              ? streak
              : {
                  last: dayKey,
                  current: streak.last === yesterdayKey() ? streak.current + 1 : 1,
                  best: 0,
                };
          nextStreak.best = Math.max(streak.best, nextStreak.current);
          setStreak(nextStreak);
          saveJson(KEY_STREAK, nextStreak);
          hapticSuccess();
          toast.success("أتممت تحصين اليوم كاملًا", {
            description: `سلسلة الالتزام: ${streakLabel(nextStreak.current)} — تقبّل الله منك`,
          });
        } else {
          hapticSuccess();
          toast.success(`اكتمل «${item.title}» — احفظه بنية التحصين`);
        }
      }
    },
    [counts, dayKey, saveCounts, streak]
  );

  const resetRoutineItem = useCallback(
    (item: TahseenItem) => {
      const nextCounts = { ...counts };
      delete nextCounts[item.id];
      setCounts(nextCounts);
      saveCounts(nextCounts);
      hapticTap();
    },
    [counts, saveCounts]
  );

  /* ---------------------------------------------------------- الصوت */
  const playItem = useCallback(async (item: TahseenItem) => {
    hapticTap();
    const refs = item.ayahRefs ?? [];
    if (refs.length === 0) return;
    const tracks: AudioTrack[] = [];
    for (const r of refs) {
      const surahTracks = buildSurahQueueTracks(r.surahId);
      tracks.push(
        ...surahTracks.filter(
          (t) =>
            typeof t.ayahStart === "number" && t.ayahStart >= r.from && t.ayahStart <= r.to
        )
      );
    }
    if (tracks.length === 0) {
      toast.error("لا توجد ملفات صوتية متاحة لهذا المدى");
      return;
    }
    const engine = getAudioEngine();
    engine.setQueue(surahTracksToQueueItems(tracks), 0);
    const displayTrack: AudioTrack = {
      ...tracks[0],
      id: `tahseen-${item.id}`,
      title: item.title,
      contentType: "ayah-range",
      ayahStart: tracks[0].ayahStart,
      ayahEnd: tracks[tracks.length - 1].ayahEnd,
      textSource: `${item.title} — تحصين (${tracks.length} آية)`,
    };
    await engine.playTrack(displayTrack);
    toast.success(`تشغيل «${item.title}» — ${tracks.length} آية`);
  }, []);

  const handlePlayFullSurah = useCallback(async (surahId: number) => {
    hapticTap();
    await playSurah(surahId);
  }, []);

  /* ---------------------------------------------------------- نسخ ومشاركة */
  const copyItem = useCallback(async (item: TahseenItem) => {
    hapticTap();
    const body = `${item.title}\n${item.text.trim()}\n\nالمصدر: ${item.source}`;
    try {
      await navigator.clipboard.writeText(body);
      setCopiedId(item.id);
      toast.success("تم نسخ الصيغة بمصدرها");
      setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 2000);
    } catch {
      toast.error("تعذر النسخ — انسخ النص يدويًا");
    }
  }, []);

  const shareItem = useCallback(async (item: TahseenItem) => {
    hapticTap();
    const refs = item.ayahRefs ?? [];
    if (item.isAyah && refs.length > 0) {
      const r0 = refs[0];
      if (isFullSurahRef(r0.surahId, r0.to) && refs.length === 1) {
        await shareSurah(r0.surahId);
      } else {
        await shareAyah(r0.surahId, r0.from);
      }
      return;
    }
    const payload = `${item.text.trim()}\n\nالمصدر: ${item.source}\n— قسم التحصين على منصة الصادق`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${item.title} — التحصين`, text: payload });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(payload);
      toast.success("تم نسخ الصيغة والمصدر — شاركها مع من تحب");
    } catch {
      toast.error("تعذر النسخ — حاول مرة أخرى");
    }
  }, []);

  /* ---------------------------------------------------------- هيكل التحميل */
  if (!mounted) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 pb-10" aria-busy="true">
        <div className="shimmer h-40 rounded-2xl" aria-hidden="true" />
        <div className="shimmer h-16 rounded-xl" aria-hidden="true" />
        <div className="shimmer h-48 rounded-2xl" aria-hidden="true" />
        <div className="shimmer h-11 rounded-full" aria-hidden="true" />
        <div className="shimmer h-64 rounded-2xl" aria-hidden="true" />
      </div>
    );
  }

  const quickItems = QUICK_TAHSEEN_IDS.map(getTahseenItemById).filter(
    (i): i is TahseenItem => !!i
  );
  const heroItem = getTahseenItemById("fe-001");
  const HeaderIcon = CATEGORY_ICONS[activeCategory.id] ?? ShieldCheck;

  /* ---------------------------------------------------------- بطاقة بند */
  const renderItem = (item: TahseenItem, cat: TahseenCategory, index: number) => {
    if (item.kind === "referral" && item.referral) {
      return (
        <Link
          key={item.id}
          href={item.referral.href}
          className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
          aria-label={`${item.referral.title} — الانتقال إلى ${item.referral.href}`}
        >
          <Card
            className="rounded-2xl border-gold/40 bg-gradient-to-br from-gold/10 via-transparent to-gold/5 p-4 transition-colors hover:bg-gold/15"
            style={{ ...staggerStyle(index), animationFillMode: "backwards" }}
          >
            <div className="flex items-center gap-3 animate-fade-in-up">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/20">
                <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold">{item.referral.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {item.referral.description}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold">
                  {item.referral.cta}
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </Card>
        </Link>
      );
    }

    const isDone = !!read[item.id];
    const displayText = kids ? item.kidsText ?? item.text : item.text;
    const canPlay = (item.ayahRefs?.length ?? 0) > 0;
    const refs0 = item.ayahRefs;
    const fullRef =
      refs0 && refs0.length === 1 && refs0[0].from === 1 && isFullSurahRef(refs0[0].surahId, refs0[0].to)
        ? refs0[0]
        : null;

    return (
      <Card
        key={item.id}
        className={cn(
          "rounded-2xl border-r-2 border-r-gold/40 p-4 animate-fade-in-up",
          isDone && "border-gold/40 bg-gold/5"
        )}
        style={{ ...staggerStyle(index), animationFillMode: "backwards" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[10px] text-muted-foreground">
              {KIND_LABELS[item.kind]}
            </Badge>
            {item.repeat ? (
              <Badge className="border-0 bg-gold/15 text-[10px] font-bold text-amber-800 dark:text-gold">
                تُقال {toArabicDigits(item.repeat)} مرات
              </Badge>
            ) : null}
            {canPlay && rangeLabelOf(item) ? (
              <Badge variant="outline" className="text-[10px] text-muted-foreground">
                {rangeLabelOf(item)}
              </Badge>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => toggleRead(item.id)}
            aria-label={isDone ? `إلغاء علامة قراءة ${item.title}` : `تحديد ${item.title} كمقروء`}
            aria-pressed={isDone}
            className="pressable flex h-8 items-center gap-1.5 rounded-full border border-border/60 px-2.5 text-[11px] font-semibold text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {isDone ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            ) : (
              <Circle className="h-4 w-4" aria-hidden="true" />
            )}
            {isDone ? "قُرئت" : "قرأتها"}
          </button>
        </div>

        <h3 className="mt-2 text-sm font-bold">{item.title}</h3>

        <p
          className={cn(
            "quran-text mt-2 text-foreground",
            kids ? "text-2xl leading-[2.4]" : "text-lg leading-loose"
          )}
        >
          {displayText.trim()}
        </p>

        {!kids && item.note ? (
          <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <span aria-hidden className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
            <span>{item.note}</span>
          </p>
        ) : null}

        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
          <span>{kids ? item.source : `${item.reference} — ${item.source}`}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3">
          {canPlay ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void playItem(item)}
              className="border-gold/40 bg-card/60 hover:bg-gold/10"
              aria-label={`تشغيل ${item.title}`}
            >
              <Play className="h-4 w-4 text-gold" />
              تشغيل
            </Button>
          ) : null}
          {fullRef ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handlePlayFullSurah(fullRef.surahId)}
              aria-label={`تشغيل السورة كاملة من ${item.title}`}
            >
              السورة كاملة
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void copyItem(item)}
            aria-label={`نسخ ${item.title}`}
          >
            {copiedId === item.id ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copiedId === item.id ? "تم النسخ" : "نسخ"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void shareItem(item)}
            aria-label={`مشاركة ${item.title}`}
          >
            <Share2 className="h-4 w-4" />
            مشاركة
          </Button>
        </div>

        <p className="sr-only">من قسم: {cat.title}</p>
      </Card>
    );
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10">
      {/* الترويسة — درع التحصين */}
      <div className="relative animate-fade-in-up overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground">
        <div className="absolute inset-0 pattern-arabesque opacity-20" aria-hidden="true" />
        <div className="relative z-10">
          <Badge
            variant="secondary"
            className="mb-2 border-0 bg-primary-foreground/20 text-primary-foreground"
          >
            <ShieldCheck className="ml-1 h-3 w-3" />
            حُرزٌ بالكتاب والسنة
          </Badge>
          <h1 className="mb-2 text-3xl font-bold">التحصين</h1>
          <p className="text-sm text-primary-foreground/80">
            الصيغ الواقية الثابتة: من الصباح إلى النوم، ومن البيت إلى السفر — كل صيغة بمصدرها
            من الصحيحين والسنن الصحيحة.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-full bg-primary-foreground/15 px-3 py-1">
              {toArabicDigits(TAHSEEN_CATEGORIES.length)} أبوابًا
            </span>
            <span className="rounded-full bg-primary-foreground/15 px-3 py-1">
              {toArabicDigits(TAHSEEN_TOTAL_ITEMS)} صيغة موثقة
            </span>
            <span className="rounded-full bg-primary-foreground/15 px-3 py-1">
              {toArabicDigits(DAILY_ROUTINE.reduce((s, d) => s + d.itemIds.length, 0))} وردًا
              يوميًا
            </span>
          </div>
        </div>
      </div>

      {/* شريط الالتزام */}
      <div className="grid grid-cols-3 gap-2 animate-fade-in-up" style={{ animationFillMode: "backwards" }}>
        <div
          className={cn(
            "flex flex-col items-center gap-1 rounded-xl border p-3 text-center",
            dayComplete ? "border-accent/50 bg-accent/10" : "border-border bg-card/60"
          )}
        >
          <Flame
            className={cn("h-4 w-4", dayComplete ? "text-accent" : "text-muted-foreground")}
            aria-hidden="true"
          />
          <span className="text-[11px] font-bold leading-tight">
            {streak.current > 0 ? streakLabel(streak.current) : "ابدأ سلسلتك اليوم"}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-xl border border-border bg-card/60 p-3 text-center">
          <Trophy className="h-4 w-4 text-gold" aria-hidden="true" />
          <span className="text-[11px] font-bold leading-tight">
            أفضل سلسلة: {toArabicDigits(streak.best)}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-xl border border-border bg-card/60 p-3 text-center">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span className="text-[11px] font-bold leading-tight">
            أورد اليوم: {toArabicDigits(doneToday)}/{toArabicDigits(routineTotal)}
          </span>
        </div>
      </div>

      {/* أدوات: تحصين سريع + وضع الأطفال + تقدم القراءة */}
      <Card className="space-y-4 p-4 animate-fade-in-up" style={{ animationFillMode: "backwards" }}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15"
              aria-hidden="true"
            >
              <Zap className="h-5 w-5 text-gold" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold">تحصين سريع</p>
              <p className="text-xs text-muted-foreground">٣ صيغ أساسية في بطاقة واحدة</p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => {
              hapticTap();
              setQuickOpen(true);
            }}
            className="pressable shrink-0"
            aria-label="فتح بطاقة التحصين السريع"
          >
            <Zap className="h-4 w-4" />
            افتح
          </Button>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10"
              aria-hidden="true"
            >
              <Baby className="h-5 w-5 text-accent" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold">وضع الأطفال</p>
              <p className="text-xs text-muted-foreground">خط أكبر وصيغة أقصر للتعويد</p>
            </div>
          </div>
          <Switch
            checked={kids}
            onCheckedChange={toggleKids}
            aria-label="تفعيل أو تعطيل وضع الأطفال"
            className="pressable h-11 w-[52px] shrink-0"
          />
        </div>

        <div className="border-t border-border/60 pt-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-muted-foreground">تقدم قراءتك للصيغ</span>
            <span className="font-bold tabular-nums">
              {toArabicDigits(readTotal)}/{toArabicDigits(TAHSEEN_TOTAL_ITEMS)} —{" "}
              {toArabicDigits(overallPct)}٪
            </span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={overallPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`تقدم القراءة ${overallPct} بالمئة`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-l from-gold to-accent transition-all duration-500"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </Card>

      {/* البطاقة الافتتاحية — آية الكرسي */}
      <Card className="relative overflow-hidden border-gold/40 p-6 shadow-[0_0_50px_-12px_rgba(201,161,90,0.45)] animate-fade-in-up" style={{ animationFillMode: "backwards" }}>
        <div className="absolute inset-0 bg-gradient-to-br from-gold/10 via-transparent to-gold/5" aria-hidden="true" />
        <div className="absolute inset-0 pattern-arabesque opacity-10" aria-hidden="true" />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className="border-0 bg-gold text-[11px] font-bold text-[#0E0E12]">
              <ShieldCheck className="h-3 w-3" />
              أعلى آيات التحصين
            </Badge>
            <span className="text-[11px] text-muted-foreground">{HERO_AYAH.source}</span>
          </div>
          <p
            className={cn(
              "quran-text leading-[2.3] text-foreground",
              kids ? "text-2xl" : "text-xl sm:text-2xl"
            )}
          >
            {HERO_AYAH.text}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">{HERO_AYAH.reference}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {heroItem ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void playItem(heroItem)}
                className="border-gold/40 bg-card/60 hover:bg-gold/10"
                aria-label="تشغيل آية الكرسي"
              >
                <Play className="h-4 w-4 text-gold" />
                تشغيل الآية
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void shareAyah(2, 255)}
              aria-label="مشاركة آية الكرسي"
            >
              <Share2 className="h-4 w-4" />
              مشاركة
            </Button>
          </div>
        </div>
      </Card>

      {/* قائمة التحصين اليومي */}
      <section className="space-y-3 animate-fade-in-up" style={{ animationFillMode: "backwards" }}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">قائمة التحصين اليومي</h2>
          <Badge variant="outline" className="text-[11px] text-muted-foreground">
            عدّ باللمس — نمط السبحة
          </Badge>
        </div>
        {DAILY_ROUTINE.map((slot, si) => {
          const SlotIcon = SLOT_ICONS[slot.id] ?? Sunrise;
          const slotItems = slot.itemIds
            .map(getTahseenItemById)
            .filter((i): i is TahseenItem => !!i);
          const slotDone = slotItems.filter((i) => (counts[i.id] ?? 0) >= (i.repeat ?? 1)).length;
          return (
            <Card
              key={slot.id}
              className="p-4 animate-fade-in-up"
              style={{ ...staggerStyle(si), animationFillMode: "backwards" }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold/15">
                    <SlotIcon className="h-5 w-5 text-gold" aria-hidden="true" />
                  </span>
                  <h3 className="text-sm font-bold">ورد الـ{slot.title}</h3>
                </div>
                <Badge
                  className={cn(
                    "border-0 text-[11px] font-bold tabular-nums",
                    slotDone === slotItems.length
                      ? "bg-emerald-600 text-white"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {toArabicDigits(slotDone)}/{toArabicDigits(slotItems.length)}
                </Badge>
              </div>
              <ul className="mt-3 space-y-2">
                {slotItems.map((item) => {
                  const target = item.repeat ?? 1;
                  const value = counts[item.id] ?? 0;
                  const done = value >= target;
                  return (
                    <li
                      key={`${slot.id}-${item.id}`}
                      className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/40 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold">{item.title}</p>
                        {target > 1 ? (
                          <p className="text-[10px] text-muted-foreground">
                            {toArabicDigits(target)} مرات
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => incrementRoutine(item)}
                        aria-label={`عد ${item.title} — ${value} من ${target}`}
                        className={cn(
                          "pressable flex h-10 min-w-[64px] shrink-0 items-center justify-center rounded-full border text-sm font-bold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                          done
                            ? "border-transparent bg-emerald-600 text-white"
                            : "border-gold/40 bg-gold/10 text-amber-800 dark:text-gold"
                        )}
                      >
                        {done ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          `${toArabicDigits(value)}/${toArabicDigits(target)}`
                        )}
                      </button>
                      {value > 0 && !done ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => resetRoutineItem(item)}
                          className="pressable h-9 w-9 shrink-0 text-muted-foreground"
                          aria-label={`تصفير عداد ${item.title}`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </Card>
          );
        })}
        {dayComplete ? (
          <div className="flex items-center gap-2 rounded-xl border border-accent/50 bg-accent/10 p-3 animate-pop-in">
            <Flame className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <p className="text-xs font-bold leading-relaxed">
              أتممت ورد اليوم كاملًا — سلسلة الالتزام: {streakLabel(streak.current)}. عد غدًا
              لتتوالى السلسلة.
            </p>
          </div>
        ) : null}
      </section>

      {/* البحث الفوري */}
      <div className="relative animate-fade-in-up" style={{ animationFillMode: "backwards" }}>
        <Search
          aria-hidden="true"
          className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في الصيغ: كرسي، معوذات، نوم، خوف..."
          className="rounded-2xl bg-card pr-10"
          aria-label="ابحث في صيغ التحصين"
        />
      </div>

      {/* تبويبات الأبواب الـ11 */}
      {!searchResults ? (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden animate-fade-in-up">
          {TAHSEEN_CATEGORIES.map((cat, i) => {
            const Icon = CATEGORY_ICONS[cat.id] ?? ShieldCheck;
            const isActive = cat.id === activeTab;
            const catProgress = Math.round(
              (cat.items.filter((it) => read[it.id]).length /
                Math.max(1, cat.items.filter((it) => it.kind !== "referral").length)) *
                100
            );
            return (
              <button
                key={cat.id}
                type="button"
                style={{ ...staggerStyle(i), animationFillMode: "backwards" }}
                onClick={() => selectTab(cat.id)}
                aria-pressed={isActive}
                aria-label={`باب ${cat.title} — تقدم القراءة ${catProgress} بالمئة`}
                className={cn(
                  "pressable flex h-11 shrink-0 snap-start items-center gap-1.5 rounded-full border px-4 text-sm font-semibold animate-pop-in outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive
                    ? "border-transparent bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-glow-primary"
                    : "border-border bg-card/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{cat.title}</span>
                {catProgress === 100 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* المحتوى: بحث أو باب نشط */}
      {searchResults ? (
        searchResults.length === 0 ? (
          <Card className="rounded-2xl p-8 text-center animate-fade-in-up">
            <Search className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
            <p className="mb-1 text-sm font-semibold">لا توجد صيغة مطابقة</p>
            <p className="text-xs text-muted-foreground">
              جرّب كلمة أخرى مثل: كرسي، معوذات، نوم، خروج، عين، خوف.
            </p>
          </Card>
        ) : (
          searchResults.map(({ cat, items }) => (
            <section key={cat.id} className="space-y-3 animate-fade-in-up">
              <h2 className="text-sm font-bold text-muted-foreground">
                {cat.title} — {toArabicDigits(items.length)} نتيجة
              </h2>
              {items.map((item, i) => renderItem(item, cat, i))}
            </section>
          ))
        )
      ) : (
        <section className="space-y-3">
          {/* رأس الباب */}
          <div className="rounded-2xl border border-gold/20 bg-gold/5 p-4 animate-fade-in-up">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15">
                <HeaderIcon className="h-5 w-5 text-gold" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold">{activeCategory.title}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {activeCategory.description}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                  {toArabicDigits(activeCategory.items.length)} بندًا — تقدم القراءة:{" "}
                  {toArabicDigits(
                    Math.round(
                      (activeCategory.items.filter((it) => read[it.id]).length /
                        Math.max(
                          1,
                          activeCategory.items.filter((it) => it.kind !== "referral").length
                        )) *
                        100
                    )
                  )}
                  ٪
                </p>
              </div>
            </div>
          </div>
          {activeCategory.items.map((item, i) => renderItem(item, activeCategory, i))}
        </section>
      )}

      {/* ملاحظة الإحالة إلى أهل العلم */}
      <div
        className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 animate-fade-in-up"
        style={{ animationFillMode: "backwards" }}
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-gold" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">{SCHOLARS_NOTE}</p>
      </div>

      {/* التحصين السريع — بطاقة المستعجل */}
      <Dialog open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-gold" aria-hidden="true" />
              تحصين سريع — ٣ صيغ لا غنى عنها
            </DialogTitle>
            <DialogDescription>
              للمستعجل: هذه الصيغ الثلاث تكفي تحصينك اليوم — قلها بنية القرب من الله.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/10 via-transparent to-gold/5 p-4">
            {quickItems.map((item, i) => (
              <div
                key={item.id}
                className={cn("py-3", i > 0 && "border-t border-border/60")}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="text-xs font-bold">
                    {i + 1}. {item.title}
                  </p>
                  {item.repeat ? (
                    <Badge className="border-0 bg-gold/15 text-[10px] font-bold text-amber-800 dark:text-gold">
                      {toArabicDigits(item.repeat)} مرات
                    </Badge>
                  ) : null}
                </div>
                <p className="quran-text mt-1.5 text-lg leading-loose">{item.text.trim()}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {item.ayahRefs?.length ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void playItem(item)}
                      className="h-8 border-gold/40 bg-card/60 px-3 text-xs hover:bg-gold/10"
                      aria-label={`تشغيل ${item.title} من التحصين السريع`}
                    >
                      <Play className="h-3.5 w-3.5 text-gold" />
                      تشغيل
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void copyItem(item)}
                    className="h-8 px-3 text-xs"
                    aria-label={`نسخ ${item.title} من التحصين السريع`}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    نسخ
                  </Button>
                  <span className="text-[10px] text-muted-foreground">{item.source}</span>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
