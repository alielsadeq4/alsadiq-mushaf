/**
 * storage/tasbih.ts — طبقة التخزين المحلي للسبحة (localStorage فقط).
 * نمط مطابق لـ lib/storage/index.ts، والبادئة الموحدة: sadik:tasbih:
 *
 * المفاتيح:
 *   sadik:tasbih:custom-dhikr  → DhikrItem[]         (الأذكار المخصصة)
 *   sadik:tasbih:counts        → Record<id, DhikrCounts>
 *   sadik:tasbih:history       → CompletedTarget[]    (الأهداف المكتملة)
 *   sadik:tasbih:vibration     → boolean
 *   sadik:tasbih:selected-id   → string
 */

import type { CompletedTarget, DhikrCounts, DhikrItem } from "@/lib/tasbih-engine";

const PREFIX = "sadik:tasbih:";
const MAX_COMPLETED_HISTORY = 50;

function lsGet<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(PREFIX + key);
    if (!v) return fallback;
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
}

function lsSet<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.error("[storage:tasbih] lsSet failed", err);
  }
}

function lsRemove(key: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PREFIX + key);
  } catch (err) {
    console.error("[storage:tasbih] lsRemove failed", err);
  }
}

export const tasbihStorage = {
  /* ---- الأذكار المخصصة (CRUD) ---- */
  getCustomDhikr(): DhikrItem[] {
    return lsGet<DhikrItem[]>("custom-dhikr", []).filter((d) => d && typeof d.id === "string");
  },
  addCustomDhikr(item: DhikrItem) {
    const list = this.getCustomDhikr();
    list.unshift(item);
    lsSet("custom-dhikr", list);
  },
  updateCustomDhikr(item: DhikrItem) {
    const list = this.getCustomDhikr().map((d) => (d.id === item.id ? item : d));
    lsSet("custom-dhikr", list);
  },
  removeCustomDhikr(id: string) {
    lsSet(
      "custom-dhikr",
      this.getCustomDhikr().filter((d) => d.id !== id)
    );
  },

  /* ---- عقد العدّ { id: { count, lifetime, lastDate } } ---- */
  getCounts(): Record<string, DhikrCounts> {
    return lsGet<Record<string, DhikrCounts>>("counts", {});
  },
  setCounts(counts: Record<string, DhikrCounts>) {
    lsSet("counts", counts);
  },
  removeCountsFor(ids: string[]) {
    const counts = this.getCounts();
    let changed = false;
    for (const id of ids) {
      if (id in counts) {
        delete counts[id];
        changed = true;
      }
    }
    if (changed) lsSet("counts", counts);
  },

  /* ---- سجلّ الأهداف المكتملة [{ dhikrId, date, target, completedAt }] ---- */
  getCompletedTargets(): CompletedTarget[] {
    return lsGet<CompletedTarget[]>("history", []).filter((h) => h && typeof h.dhikrId === "string");
  },
  addCompletedTarget(entry: CompletedTarget) {
    const list = [entry, ...this.getCompletedTargets()].slice(0, MAX_COMPLETED_HISTORY);
    lsSet("history", list);
  },
  removeCompletedForDhikr(id: string) {
    lsSet(
      "history",
      this.getCompletedTargets().filter((h) => h.dhikrId !== id)
    );
  },
  clearCompletedTargets() {
    lsRemove("history");
  },

  /* ---- الاهتزاز ---- */
  getVibration(): boolean {
    return lsGet<boolean>("vibration", true);
  },
  setVibration(on: boolean) {
    lsSet("vibration", on);
  },

  /* ---- الذكر المختار ---- */
  getSelectedId(fallback: string): string {
    return lsGet<string>("selected-id", fallback);
  },
  setSelectedId(id: string) {
    lsSet("selected-id", id);
  },

  /* ---- تصفير العدّادات: عدّ اليوم + الإجمالي + السجلّ (الإعدادات والأذكار تبقى) ---- */
  resetCounters() {
    lsRemove("counts");
    lsRemove("history");
  },
};
