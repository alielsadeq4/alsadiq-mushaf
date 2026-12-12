// Duas storage — favorites + per-dua repeat counts
// Key prefix: "sadik:duas:" — localStorage only, client-only, hydration-safe
// (كل القراءات تُحمى بفحص window حتى لا تُستدعى أثناء SSR أبدًا)

const PREFIX = "sadik:duas:";
const FAVORITES_KEY = "favorites"; // sadik:duas:favorites → string[] (dua ids)
const COUNTS_KEY = "repeat-counts"; // sadik:duas:repeat-counts → Record<string, number>

function readJson<T>(suffix: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(PREFIX + suffix);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(suffix: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREFIX + suffix, JSON.stringify(value));
  } catch (err) {
    console.error("[storage:duas] write failed", err);
  }
}

export const duasStorage = {
  /** كل الدعوات المحفوظة (ids) */
  getFavorites(): string[] {
    return readJson<string[]>(FAVORITES_KEY, []);
  },

  isFavorite(duaId: string): boolean {
    return this.getFavorites().includes(duaId);
  },

  /** يقلب حالة المفضلة ويُرجع الحالة الجديدة */
  toggleFavorite(duaId: string): boolean {
    const list = this.getFavorites();
    const exists = list.includes(duaId);
    const next = exists ? list.filter((id) => id !== duaId) : [duaId, ...list];
    writeJson(FAVORITES_KEY, next);
    return !exists;
  },

  /** عدّادات التكرار لكل دعاء */
  getRepeatCounts(): Record<string, number> {
    return readJson<Record<string, number>>(COUNTS_KEY, {});
  },

  /** يزيد عدّاد التكرار ويُرجع القيمة الجديدة */
  incrementRepeat(duaId: string): number {
    const counts = this.getRepeatCounts();
    const next = (counts[duaId] ?? 0) + 1;
    counts[duaId] = next;
    writeJson(COUNTS_KEY, counts);
    return next;
  },

  /** تصفير عدّاد دعاء واحد */
  resetRepeat(duaId: string): void {
    const counts = this.getRepeatCounts();
    delete counts[duaId];
    writeJson(COUNTS_KEY, counts);
  },

  /** مسح كل بيانات الأدعية (المفضلة والعدّادات) */
  clearAll(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(PREFIX + FAVORITES_KEY);
      localStorage.removeItem(PREFIX + COUNTS_KEY);
    } catch (err) {
      console.error("[storage:duas] clear failed", err);
    }
  },
};
