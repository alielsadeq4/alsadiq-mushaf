// stats-aggregate.ts — قارئ تجميعي للإحصاءات لشاشة «إنجازاتي» (/stats).
// قراءة فقط: لا يكتب في أي مخزن — يجمع كل إشارات التقدم المحلية في لقطة واحدة.
// دفاعيّة بالكامل: أي مخزن مفقود أو تالف ⇒ قيم صفرية، لا استثناءات.

import { favoriteStorage, sessionStorage } from "@/lib/storage";
import { tasbihStorage } from "@/lib/storage/tasbih";
import { duasStorage } from "@/lib/storage/duas";
import { progressStorage, TOTAL_PAGES } from "@/lib/storage/progress";
import { computeGoals } from "@/lib/progress";

/** لقطة إحصاءات مجمّعة — تُبنى بعد الـmount فقط (hydration-safe) */
export interface StatsSnapshot {
  /** دقائق الاستماع اليوم */
  listenMinutesToday: number;
  /** دقائق الاستماع آخر 7 أيام (اليوم + الستة السابقة) */
  listenMinutesWeek: number;
  /** إجمالي دقائق الاستماع */
  listenMinutesTotal: number;
  /** عدّ التسبيح اليوم */
  tasbihToday: number;
  /** محصلة التسبيح التاريخية (lifetime عبر كل الأذكار) */
  tasbihLifetime: number;
  /** إجمالي مرات تكرار الأدعية */
  duasRepeats: number;
  /** عدد صفحات الختمة المحفوظة (من 604) */
  pagesMemorized: number;
  /** عدد عناصر المفضلة */
  favoritesCount: number;
  /** السلسلة الحالية (أيام) */
  streak: number;
  /** أطول سلسلة تاريخية (أيام) */
  bestStreak: number;
  /** نسبة الختمة 0..100 */
  khatmahPct: number;
  /** تاريخ الختمة المتوقع "YYYY-MM-DD" — null إن لم تُحفظ أي صفحة بعد */
  khatmahEtaDate: string | null;
}

export function emptyStatsSnapshot(): StatsSnapshot {
  return {
    listenMinutesToday: 0,
    listenMinutesWeek: 0,
    listenMinutesTotal: 0,
    tasbihToday: 0,
    tasbihLifetime: 0,
    duasRepeats: 0,
    pagesMemorized: 0,
    favoritesCount: 0,
    streak: 0,
    bestStreak: 0,
    khatmahPct: 0,
    khatmahEtaDate: null,
  };
}

function safeRead<T>(read: () => T, fallback: T): T {
  try {
    const v = read();
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

/** مفتاح يوم بصيغة ISO (متوافق مع ما يخزّنه sessionStorage: toISOString().slice(0,10)) */
function isoDayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** مفتاح اليوم بالتوقيت المحلي — قبوله أيضًا لأن بعض المخازن قد تستخدمه */
function localDayKey(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toMinutes(seconds: number): number {
  return Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds / 60) : 0;
}

/** يبني اللقطة الكاملة من كل المخازن الموجودة — استدعِه داخل useEffect بعد الـmount */
export function buildStatsSnapshot(now: Date = new Date()): StatsSnapshot {
  if (typeof window === "undefined") return emptyStatsSnapshot();

  const todayIso = isoDayKey(now);
  const localToday = localDayKey(now);
  const isToday = (k: unknown) => k === todayIso || k === localToday;

  // الاستماع — ListenSession { date: "YYYY-MM-DD", totalSeconds, sessionsCount }
  const sessions = safeRead(() => sessionStorage.getAll(), []);
  const weekKeys = new Set<string>();
  for (let i = 0; i < 7; i++) {
    weekKeys.add(isoDayKey(new Date(now.getTime() - i * 86_400_000)));
  }

  let secondsToday = 0;
  let secondsWeek = 0;
  let secondsTotal = 0;
  for (const s of sessions) {
    if (!s || typeof s.totalSeconds !== "number") continue;
    const secs = Math.max(0, s.totalSeconds);
    secondsTotal += secs;
    if (typeof s.date === "string" && weekKeys.has(s.date)) secondsWeek += secs;
    if (s.date === todayIso) secondsToday += secs;
  }

  // التسبيح — Record<id, { count, lifetime, lastDate }>
  let tasbihToday = 0;
  let tasbihLifetime = 0;
  const tasbihCounts = safeRead(() => tasbihStorage.getCounts(), {});
  for (const v of Object.values(tasbihCounts)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const c = v as unknown as { count?: unknown; lifetime?: unknown; lastDate?: unknown };
    if (typeof c.lifetime === "number" && Number.isFinite(c.lifetime) && c.lifetime > 0) {
      tasbihLifetime += c.lifetime;
    }
    if (isToday(c.lastDate) && typeof c.count === "number" && Number.isFinite(c.count) && c.count > 0) {
      tasbihToday += c.count;
    }
  }

  // الأدعية — Record<duaId, repeats>
  let duasRepeats = 0;
  const duaCounts = safeRead(() => duasStorage.getRepeatCounts(), {} as Record<string, number>);
  for (const v of Object.values(duaCounts)) {
    if (typeof v === "number" && Number.isFinite(v) && v > 0) duasRepeats += v;
  }

  // الختمة والسلاسل — progressStorage (وضع الصفحات)
  const pages = safeRead(() => progressStorage.getKhatmahPages(), [] as number[]);
  const pagesMemorized = Array.isArray(pages) ? pages.length : 0;
  const st = safeRead(() => progressStorage.getStreak(), null);
  const streak = Math.max(0, Math.floor(st?.currentStreak ?? 0));
  const bestStreak = Math.max(Math.max(0, Math.floor(st?.bestStreak ?? 0)), streak);

  // المفضلة
  const favorites = safeRead(() => favoriteStorage.getAll(), []);
  const favoritesCount = Array.isArray(favorites) ? favorites.length : 0;

  const khatmahPct = Math.min(100, Math.max(0, (pagesMemorized / TOTAL_PAGES) * 100));

  let khatmahEtaDate: string | null = null;
  if (pagesMemorized > 0) {
    const goalPages = safeRead(() => progressStorage.getGoalPages(), 5);
    const goal = computeGoals(pagesMemorized, { perDay: goalPages, totalPages: TOTAL_PAGES, today: now });
    khatmahEtaDate = goal.etaDate;
  }

  return {
    listenMinutesToday: toMinutes(secondsToday),
    listenMinutesWeek: toMinutes(secondsWeek),
    listenMinutesTotal: toMinutes(secondsTotal),
    tasbihToday,
    tasbihLifetime,
    duasRepeats,
    pagesMemorized,
    favoritesCount,
    streak,
    bestStreak,
    khatmahPct,
    khatmahEtaDate,
  };
}

/** هل هناك أي نشاط مسجّل على الإطلاق؟ (لحالة الفراغ الشاملة) */
export function hasAnyActivity(s: StatsSnapshot): boolean {
  return (
    s.listenMinutesTotal > 0 ||
    s.tasbihLifetime > 0 ||
    s.duasRepeats > 0 ||
    s.pagesMemorized > 0 ||
    s.favoritesCount > 0
  );
}
