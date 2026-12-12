// الورد اليومي — on-device completion state (localStorage, client-only).
// Prefix family: "sadik:dailyplan:" — single key "sadik:dailyplan:v1" holding
// { done: Record<dateKey, string[]> }. Hydration-safe: every read/write is
// guarded by a `typeof window` check and try/catch; failures degrade to an
// empty store instead of throwing, and writes report success so the UI can
// surface a graceful fallback toast.

const KEY = "sadik:dailyplan:v1";

export interface DailyPlanStore {
  /** dateKey ("YYYY-MM-DD", local) → completed item ids of that day. */
  done: Record<string, string[]>;
}

export interface DailyStreak {
  /** Consecutive days with ≥1 completed item, ending today (or yesterday). */
  current: number;
  /** Longest streak ever recorded in the kept history. */
  best: number;
  /** True when today already has ≥1 completed item. */
  activeToday: boolean;
}

/** How much history we keep (days) — keeps localStorage tiny forever. */
const HISTORY_LIMIT = 120;

function emptyStore(): DailyPlanStore {
  return { done: {} };
}

function isValidDateKey(key: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(key);
}

function sanitize(store: unknown): DailyPlanStore {
  if (!store || typeof store !== "object") return emptyStore();
  const raw = (store as { done?: unknown }).done;
  if (!raw || typeof raw !== "object") return emptyStore();
  const done: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isValidDateKey(k) || !Array.isArray(v)) continue;
    const ids = v.filter((id): id is string => typeof id === "string");
    if (ids.length > 0) done[k] = Array.from(new Set(ids));
  }
  return { done };
}

function lsGet(): DailyPlanStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const v = window.localStorage.getItem(KEY);
    if (!v) return emptyStore();
    return sanitize(JSON.parse(v));
  } catch {
    return emptyStore();
  }
}

function lsSet(store: DailyPlanStore): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch (err) {
    console.error("[daily-plan] write failed", err);
    return false;
  }
}

/** Drop keys older than HISTORY_LIMIT days (keeps the map bounded). */
function prune(store: DailyPlanStore, todayKey: string): DailyPlanStore {
  const keys = Object.keys(store.done).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
  if (keys.length <= HISTORY_LIMIT) return store;
  const keep = new Set(keys.slice(0, HISTORY_LIMIT));
  if (!keep.has(todayKey)) keep.add(todayKey);
  const done: Record<string, string[]> = {};
  for (const k of keys) if (keep.has(k)) done[k] = store.done[k];
  return { done };
}

/** Read the whole store (already sanitized; never throws). */
export function getDailyPlanStore(): DailyPlanStore {
  return lsGet();
}

/** Completed item ids for one day (empty array when none / bad key). */
export function getDoneForDate(dateKey: string): string[] {
  if (!isValidDateKey(dateKey)) return [];
  return lsGet().done[dateKey] ?? [];
}

/** Add/remove one item id for a day. Returns false when persistence failed. */
export function setItemDone(dateKey: string, itemId: string, done: boolean): boolean {
  if (!isValidDateKey(dateKey) || !itemId) return false;
  const store = lsGet();
  const list = new Set(store.done[dateKey] ?? []);
  if (done) list.add(itemId);
  else list.delete(itemId);
  if (list.size === 0) delete store.done[dateKey];
  else store.done[dateKey] = Array.from(list);
  return lsSet(prune(store, dateKey));
}

/** Clear one day's completions entirely (the "reset today" action). */
export function resetDay(dateKey: string): boolean {
  if (!isValidDateKey(dateKey)) return false;
  const store = lsGet();
  delete store.done[dateKey];
  return lsSet(store);
}

/**
 * Derive the streak from completion history — no separate counter to corrupt:
 * "once/day" semantics fall out naturally (the day enters the map when its
 * first item is checked). Streak still shows as alive if yesterday was done
 * but today isn't yet (user can extend it today).
 */
export function computeStreak(store: DailyPlanStore, todayKey: string): DailyStreak {
  const hasDay = (key: string) => (store.done[key]?.length ?? 0) > 0;
  const activeToday = hasDay(todayKey);

  // Walk backwards day by day (bounded: map is pruned to HISTORY_LIMIT).
  let current = 0;
  const start = new Date();
  const today = isValidDateKey(todayKey) ? todayKey : null;
  if (today) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
    if (m) start.setFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  for (let i = 0; i < HISTORY_LIMIT + 1; i++) {
    const probe = new Date(start);
    probe.setDate(start.getDate() - i);
    const y = probe.getFullYear();
    const mo = String(probe.getMonth() + 1).padStart(2, "0");
    const d = String(probe.getDate()).padStart(2, "0");
    const key = `${y}-${mo}-${d}`;
    if (hasDay(key)) {
      current++;
    } else if (i === 0) {
      // today not done yet — streak may still be alive from yesterday
      continue;
    } else {
      break;
    }
  }

  // Best streak within kept history.
  const keys = Object.keys(store.done).sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of keys) {
    const d = new Date(
      Number(key.slice(0, 4)),
      Number(key.slice(5, 7)) - 1,
      Number(key.slice(8, 10)),
    );
    if (prev !== null) {
      const p = new Date(
        Number(prev.slice(0, 4)),
        Number(prev.slice(5, 7)) - 1,
        Number(prev.slice(8, 10)),
      );
      const diff = Math.round((d.getTime() - p.getTime()) / 86400000);
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = key;
  }
  best = Math.max(best, current);

  return { current, best, activeToday };
}
