/**
 * progress.ts — منطق خالص للتقدم: السلاسل (streaks) وأهداف الختمة.
 * بلا DOM وبلا تخزين — تخزينه في src/lib/storage/progress.ts.
 * وحدات قابلة لإعادة الاستخدام من أي شاشة (الاستماع، الحفظ، الختمة...).
 */

// ============================================================================
// أنواع
// ============================================================================

export interface StreakState {
  /** عدد الأيام المتتالية حتى اليوم */
  currentStreak: number;
  /** أطول سلسلة وصلها المستخدم تاريخيًا */
  bestStreak: number;
  /** مفتاح آخر يوم نشاط ("YYYY-MM-DD") أو null إن لم يكن هناك نشاط */
  lastActiveDate: string | null;
  /** سجل مفاتيح أيام النشاط (تصاعدي، مقصوص لآخر 400 يوم) */
  history: string[];
}

export const EMPTY_STREAK: StreakState = {
  currentStreak: 0,
  bestStreak: 0,
  lastActiveDate: null,
  history: [],
};

export interface KhatmahGoal {
  /** الورد اليومي المعتمد (صفحات/يوم) */
  dailyGoalPages: number;
  /** نسبة الإنجاز الكلية 0..100 */
  progressPct: number;
  /** الصفحات المحفوظة/المكتملة */
  memorizedPages: number;
  /** الصفحات المتبقية */
  remainingPages: number;
  /** عدد الأيام المقدرة للانتهاء بالوتيرة الحالية */
  daysToFinish: number;
  /** تاريخ الختمة المتوقع كمفتاح "YYYY-MM-DD" */
  etaDate: string;
}

const MS_PER_DAY = 86_400_000;
const HISTORY_CAP = 400;

// ============================================================================
// أدوات مفاتيح التاريخ (توقيت محلي — لا UTC حتى لا ينزاح "اليوم")
// ============================================================================

/** مفتاح اليوم "YYYY-MM-DD" بالتوقيت المحلي */
export function getTodayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function keyToDate(key: string): Date {
  // T00:00:00 يضمن التفسير المحلي بدل UTC
  return new Date(`${key}T00:00:00`);
}

/**
 * فرق الأيام بين مفتاحين: موجب يعني أن `a` بعد `b`.
 * يعيد NaN إن كان أحد المفتاحين غير صالح.
 */
export function diffDateKeys(a: string, b: string): number {
  const ta = keyToDate(a).getTime();
  const tb = keyToDate(b).getTime();
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return NaN;
  return Math.round((ta - tb) / MS_PER_DAY);
}

/** يضيف أيامًا لمفتاح تاريخ ويعيد مفتاحًا جديدًا (يتعامل مع انتقال الشهور/السنوات) */
export function addDaysToKey(key: string, days: number): string {
  const d = keyToDate(key);
  if (!Number.isFinite(d.getTime())) return key;
  d.setDate(d.getDate() + days);
  return getTodayKey(d);
}

// ============================================================================
// السلاسل (Streaks)
// ============================================================================

/**
 * يسجل نشاط اليوم في السلسلة:
 * - نفس اليوم: idempotent — يعيد الحالة كما هي دون نسخ.
 * - يوم متصل (فرق 1): +1 على السلسلة الحالية.
 * - فجوة (>1) أو أول نشاط: تبدأ سلسلة جديدة من 1.
 * - فجوة سالبة (ساعة الجهاز للخلف): تجاهل آمن يعيد الحالة كما هي.
 * الأفضل والسجل يُحدَّثان دائمًا وفق النتيجة.
 */
export function updateStreakOnActivity(state: StreakState, todayKey: string): StreakState {
  const { lastActiveDate, currentStreak, bestStreak, history } = state;

  if (lastActiveDate === todayKey) return state;

  let next: number;
  if (!lastActiveDate) {
    next = 1;
  } else {
    const gap = diffDateKeys(todayKey, lastActiveDate);
    if (!Number.isFinite(gap) || gap <= 0) return state;
    next = gap === 1 ? currentStreak + 1 : 1;
  }

  const nextHistory = history.includes(todayKey)
    ? history
    : [...history, todayKey].sort().slice(-HISTORY_CAP);

  return {
    currentStreak: next,
    bestStreak: Math.max(bestStreak, next),
    lastActiveDate: todayKey,
    history: nextHistory,
  };
}

// ============================================================================
// أهداف الختمة
// ============================================================================

/** عدد الأيام لإتمام صفحات متبقية بوتيرة معينة (0 إن لا يوجد متبقٍ أو الوتيرة غير صالحة) */
export function daysToFinish(remainingPages: number, perDay: number): number {
  if (!Number.isFinite(remainingPages) || remainingPages <= 0) return 0;
  if (!Number.isFinite(perDay) || perDay <= 0) return 0;
  return Math.ceil(remainingPages / perDay);
}

/**
 * يحسب أهداف الختمة من عدد الصفحات المكتملة.
 * الافتراضي: 604 صفحة (المصحف المدني)، وتيرة 5 صفحات/يوم.
 */
export function computeGoals(
  memorizedPages: number,
  opts: { perDay?: number; totalPages?: number; today?: Date } = {}
): KhatmahGoal {
  const totalPages = opts.totalPages ?? 604;
  const perDay = opts.perDay ?? 5;
  const done = Math.min(totalPages, Math.max(0, memorizedPages));
  const remaining = Math.max(0, totalPages - done);
  const progressPct =
    totalPages > 0 ? Math.min(100, Math.max(0, (done / totalPages) * 100)) : 0;
  const days = daysToFinish(remaining, perDay);
  const etaDate = addDaysToKey(getTodayKey(opts.today), days);

  return {
    dailyGoalPages: perDay,
    progressPct,
    memorizedPages: done,
    remainingPages: remaining,
    daysToFinish: days,
    etaDate,
  };
}
