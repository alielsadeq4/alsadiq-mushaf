/**
 * prayer-settings.ts — إعدادات مواقيت الصلاة (localStorage فقط — بلا إنترنت).
 * النمط مطابق لـ lib/storage/index.ts لكن ببادئة مستقلة «sadik:prayer:»
 * حتى لا تتعارض مفاتيح المواقيت مع بقية إعدادات المنصة.
 */
import type { MadhabId, MethodId } from "@/lib/prayer-times";

const PREFIX = "sadik:prayer:";

/** موقع يدوي (نتيجة GPS) — يُستخدم عند تفعيل useLocation */
export interface PrayerManualLocation {
  lat: number;
  lng: number;
  label: string;
}

export interface PrayerSettings {
  methodId: MethodId;
  madhab: MadhabId;
  /** معرّف مدينة من data/prayer-cities — أو null عند الاعتماد على الموقع اليدوي */
  cityId: string | null;
  /** موقع يدوي محفوظ من زر «استخدم موقعي» */
  manual: PrayerManualLocation | null;
  /** تفضيل GPS الجهاز بدل المدينة المحفوظة */
  useLocation: boolean;
}

export const PRAYER_SETTINGS_DEFAULTS: PrayerSettings = {
  methodId: "egyptian",
  madhab: "shafi",
  cityId: "cairo",
  manual: null,
  useLocation: false,
};

const METHOD_IDS: readonly MethodId[] = ["egyptian", "ummAlQura", "karachi", "mwl"];
const MADHAB_IDS: readonly MadhabId[] = ["shafi", "hanafi"];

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
    console.error("[prayer-settings] lsSet failed", err);
  }
}

/** تنظيف القيم المقروءة — التخزين المحلي قد يحمل بيانات قديمة أو تالفة */
function sanitize(raw: unknown): PrayerSettings {
  const d = PRAYER_SETTINGS_DEFAULTS;
  if (!raw || typeof raw !== "object") return { ...d };
  const r = raw as Partial<PrayerSettings>;
  const manual =
    r.manual &&
    typeof r.manual === "object" &&
    Number.isFinite(r.manual.lat) &&
    Number.isFinite(r.manual.lng)
      ? {
          lat: r.manual.lat,
          lng: r.manual.lng,
          label: typeof r.manual.label === "string" && r.manual.label ? r.manual.label : "موقعي الحالي",
        }
      : null;
  return {
    methodId: METHOD_IDS.includes(r.methodId as MethodId) ? (r.methodId as MethodId) : d.methodId,
    madhab: MADHAB_IDS.includes(r.madhab as MadhabId) ? (r.madhab as MadhabId) : d.madhab,
    cityId: typeof r.cityId === "string" && r.cityId ? r.cityId : null,
    manual,
    useLocation: r.useLocation === true && manual !== null,
  };
}

export const prayerSettingsStorage = {
  get(): PrayerSettings {
    return sanitize(lsGet<unknown>("settings", PRAYER_SETTINGS_DEFAULTS));
  },
  set(patch: Partial<PrayerSettings>) {
    lsSet("settings", { ...this.get(), ...patch });
  },
  setMethodId(methodId: MethodId) {
    this.set({ methodId });
  },
  setMadhab(madhab: MadhabId) {
    this.set({ madhab });
  },
  /** اختيار مدينة يلغي تفضيل GPS تلقائيًا */
  setCity(cityId: string | null) {
    this.set({ cityId, useLocation: false });
  },
  /** حفظ موقع GPS يفعّل useLocation تلقائيًا */
  setManualLocation(manual: PrayerManualLocation | null) {
    this.set({ manual, useLocation: manual !== null });
  },
  setUseLocation(useLocation: boolean) {
    this.set({ useLocation });
  },
  reset() {
    lsSet("settings", PRAYER_SETTINGS_DEFAULTS);
  },
};
