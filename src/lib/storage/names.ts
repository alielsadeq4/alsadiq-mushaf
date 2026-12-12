// ============================================================================
// storage/names — أسماء الله الحسنى: عدّاد التسبيح والمفضلة
// Contract (docs/STORAGE-CONTRACTS.md):
//   sadik:names:counts    → Record<string, number>  (اسم id → عدد التسبيح)
//   sadik:names:favorites → string[]                 (معرّفات الأسماء المفضلة)
// Legacy: «sadik:names-tasbih-counts» (قبل v2) يُرحّل تلقائيًا في أول قراءة.
// ============================================================================

const COUNTS_KEY = "sadik:names:counts";
const FAVORITES_KEY = "sadik:names:favorites";
const LEGACY_COUNTS_KEY = "sadik:names-tasbih-counts";

export type NameCounts = Record<string, number>;

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown, tag: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`[names] failed to persist ${tag}`, err);
  }
}

export function loadNameCounts(): NameCounts {
  const current = readJSON<NameCounts>(COUNTS_KEY, {});
  if (Object.keys(current).length > 0) return current;
  // ترحيل العدّاد القديم (v1) إلى المفتاح الموحّد الجديد
  const legacy = readJSON<NameCounts>(LEGACY_COUNTS_KEY, {});
  if (Object.keys(legacy).length > 0) {
    writeJSON(COUNTS_KEY, legacy, "counts (migrated)");
    return legacy;
  }
  return {};
}

export function saveNameCounts(counts: NameCounts) {
  writeJSON(COUNTS_KEY, counts, "counts");
}

export function loadFavorites(): string[] {
  return readJSON<string[]>(FAVORITES_KEY, []);
}

export function saveFavorites(favorites: string[]) {
  writeJSON(FAVORITES_KEY, favorites, "favorites");
}
