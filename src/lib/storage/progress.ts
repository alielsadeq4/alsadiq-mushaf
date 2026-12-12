// storage/progress.ts — تقدم الحفظ والختمة بوضع الصفحات (device-only, privacy-first)
//
// المفاتيح (البادئة "sadik:progress:"):
//   sadik:progress:streak        = StreakState {currentStreak, bestStreak, lastActiveDate, history[]}
//   sadik:progress:goal-pages    = number (1..604)
//   sadik:progress:khatmah-pages = number[] (فهارس الصفحات المحفوظة 0..603)
//   sadik:progress:review-pages  = number[] (فهارس الصفحات قيد المراجعة 0..603)
//   sadik:progress:daily-log     = Record<"YYYY-MM-DD", pagesDone>
//
// نمط آمن للترطيب (hydration-safe): كل القراءات تتحقق من window وتُطهَّر قبل الإرجاع،
// والصفحة تقرأ داخل useEffect بعد الـmount (انظر src/app/hifdh/page.tsx).

import { EMPTY_STREAK, type StreakState } from "@/lib/progress";

const PREFIX = "sadik:progress:";
const MAX_PAGE_INDEX = 603; // 0..603 => 604 صفحة
export const TOTAL_PAGES = 604;
export const DEFAULT_GOAL_PAGES = 5;

/** مفاتيح التخزين الصريحة — للتوثيق والاختبار */
export const PROGRESS_KEYS = {
  streak: `${PREFIX}streak`,
  goalPages: `${PREFIX}goal-pages`,
  khatmahPages: `${PREFIX}khatmah-pages`,
  reviewPages: `${PREFIX}review-pages`,
  dailyLog: `${PREFIX}daily-log`,
} as const;

export interface ProgressSnapshot {
  streak: StreakState;
  goalPages: number;
  khatmahPages: number[];
  reviewPages: number[];
  dailyLog: Record<string, number>;
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function lsGet(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function lsSet(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.error("[storage] progress lsSet failed", err);
  }
}

function lsRemove(key: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

// ------------------------------- المطهّرات -------------------------------

function sanitizePages(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  const set = new Set<number>();
  for (const x of v) {
    const n = typeof x === "number" ? x : NaN;
    if (Number.isInteger(n) && n >= 0 && n <= MAX_PAGE_INDEX) set.add(n);
  }
  return [...set].sort((a, b) => a - b);
}

function sanitizeStreak(v: unknown): StreakState {
  if (!v || typeof v !== "object" || Array.isArray(v)) return EMPTY_STREAK;
  const o = v as Record<string, unknown>;
  const current =
    typeof o.currentStreak === "number" && Number.isFinite(o.currentStreak) && o.currentStreak >= 0
      ? Math.floor(o.currentStreak)
      : 0;
  const best =
    typeof o.bestStreak === "number" && Number.isFinite(o.bestStreak) && o.bestStreak >= 0
      ? Math.floor(o.bestStreak)
      : 0;
  const last = typeof o.lastActiveDate === "string" && DATE_KEY_RE.test(o.lastActiveDate)
    ? o.lastActiveDate
    : null;
  const history = Array.isArray(o.history)
    ? o.history
        .filter((x): x is string => typeof x === "string" && DATE_KEY_RE.test(x))
        .sort()
        .slice(-400)
    : [];
  return {
    currentStreak: current,
    bestStreak: Math.max(best, current),
    lastActiveDate: last,
    history,
  };
}

function sanitizeGoal(v: unknown): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : NaN;
  if (!Number.isInteger(n)) return DEFAULT_GOAL_PAGES;
  return Math.min(TOTAL_PAGES, Math.max(1, n));
}

function sanitizeLog(v: unknown): Record<string, number> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (!DATE_KEY_RE.test(k)) continue;
    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
      out[k] = Math.min(TOTAL_PAGES, Math.floor(val));
    }
  }
  return out;
}

// ------------------------------- الواجهة -------------------------------

export const progressStorage = {
  /** قراءة كل الحالة دفعة واحدة — للترطيب بعد الـmount */
  getAll(): ProgressSnapshot {
    return {
      streak: this.getStreak(),
      goalPages: this.getGoalPages(),
      khatmahPages: this.getKhatmahPages(),
      reviewPages: this.getReviewPages(),
      dailyLog: this.getDailyLog(),
    };
  },

  getStreak(): StreakState {
    return sanitizeStreak(lsGet("streak"));
  },
  setStreak(streak: StreakState) {
    lsSet("streak", sanitizeStreak(streak));
  },

  getGoalPages(): number {
    return sanitizeGoal(lsGet("goal-pages"));
  },
  setGoalPages(goal: number) {
    lsSet("goal-pages", sanitizeGoal(goal));
  },

  /** فهارس الصفحات المحفوظة (0..603) مرتبة */
  getKhatmahPages(): number[] {
    return sanitizePages(lsGet("khatmah-pages"));
  },
  setKhatmahPages(pages: number[]) {
    lsSet("khatmah-pages", sanitizePages(pages));
  },

  /** فهارس الصفحات قيد المراجعة (0..603) مرتبة */
  getReviewPages(): number[] {
    return sanitizePages(lsGet("review-pages"));
  },
  setReviewPages(pages: number[]) {
    lsSet("review-pages", sanitizePages(pages));
  },

  /** سجل يومي: مفتاح التاريخ → عدد الصفحات المحفوظة فيه */
  getDailyLog(): Record<string, number> {
    return sanitizeLog(lsGet("daily-log"));
  },
  setDailyLog(log: Record<string, number>) {
    lsSet("daily-log", sanitizeLog(log));
  },

  /** مسح كل بيانات وضع الصفحات (لا يمس sadik:khatmah / sadik:hifdh) */
  clearAll() {
    lsRemove("streak");
    lsRemove("goal-pages");
    lsRemove("khatmah-pages");
    lsRemove("review-pages");
    lsRemove("daily-log");
  },
};
