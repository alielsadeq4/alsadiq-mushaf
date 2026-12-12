/**
 * prayer-times.ts — حساب مواقيت الصلاة فلكيًا على الجهاز (أوفلاين 100%).
 * يعتمد على حزمة adhan (MIT) — بلا إنترنت ولا مفاتيح API نهائيًا.
 * القبلة في lib/qibla.ts من نفس الحزمة — لا تُعاد هنا.
 */
import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
} from "adhan";
import type { CalculationParameters } from "adhan";

/** الأوقات الستة بالترتيب (الشروق وقت فلكي وليس صلاة) */
export type PrayerKey = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

/** طرق الحساب المدعومة (كلها محلية داخل adhan) */
export type MethodId = "egyptian" | "ummAlQura" | "karachi" | "mwl";

/** المذهب — يؤثر على حساب العصر فقط (طول الظل) */
export type MadhabId = "shafi" | "hanafi";

export interface PrayerDayTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export interface PrayerEvent {
  name: PrayerKey;
  nameAr: string;
  date: Date;
}

export interface PrayerTimesResult {
  times: PrayerDayTimes;
  /** أول وقت قادم من الأوقات الستة (أو فجر الغد إن مضت كلها) */
  next: PrayerEvent | null;
}

export interface NextPrayerInfo extends PrayerTimesResult {
  next: PrayerEvent;
  /** آخر وقت مضى (عشاء الأمس قبل الفجر مثلًا) */
  previous: PrayerEvent | null;
  /** 0..1 — النسبة المنقضية بين الوقت السابق والقادم */
  progress: number;
  /** الثواني المتبقية حتى الوقت القادم */
  secondsRemaining: number;
  /** هل الوقت القادم صلاة فعلية (وليس الشروق)؟ */
  isPrayer: boolean;
}

export const PRAYER_KEYS: readonly PrayerKey[] = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

export const PRAYER_NAMES_AR: Record<PrayerKey, string> = {
  fajr: "الفجر",
  sunrise: "الشروق",
  dhuhr: "الظهر",
  asr: "العصر",
  maghrib: "المغرب",
  isha: "العشاء",
};

export const METHOD_LABELS_AR: Record<MethodId, string> = {
  egyptian: "الهيئة المصرية العامة للمساحة",
  ummAlQura: "أم القرى — مكة المكرمة",
  karachi: "جامعة كراتشي الإسلامية",
  mwl: "رابطة العالم الإسلامي",
};

export const MADHAB_LABELS_AR: Record<MadhabId, string> = {
  shafi: "الجمهور (شافعي)",
  hanafi: "حنفي",
};

const METHOD_FACTORIES: Record<MethodId, () => CalculationParameters> = {
  egyptian: CalculationMethod.Egyptian,
  ummAlQura: CalculationMethod.UmmAlQura,
  karachi: CalculationMethod.Karachi,
  mwl: CalculationMethod.MuslimWorldLeague,
};

/** مواقيت يوم معين بتاريخ/موقع/إعدادات محددة (حساب فلكي خالص) */
function computeDay(
  lat: number,
  lng: number,
  date: Date,
  methodId: MethodId,
  madhabId: MadhabId
): PrayerDayTimes {
  const params = METHOD_FACTORIES[methodId]();
  params.madhab = madhabId === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  const t = new PrayerTimes(new Coordinates(lat, lng), date, params);
  return {
    fajr: t.fajr,
    sunrise: t.sunrise,
    dhuhr: t.dhuhr,
    asr: t.asr,
    maghrib: t.maghrib,
    isha: t.isha,
  };
}

function asEvent(name: PrayerKey, date: Date): PrayerEvent {
  return { name, nameAr: PRAYER_NAMES_AR[name], date };
}

/**
 * حساب مواقيت اليوم + أول وقت قادم.
 * التواريخ كلها Date في المنطقة الزمنية للجهاز — بلا أي طلب شبكة.
 */
export function computePrayerTimes(
  lat: number,
  lng: number,
  date: Date,
  methodId: MethodId = "egyptian",
  madhabId: MadhabId = "shafi"
): PrayerTimesResult {
  const times = computeDay(lat, lng, date, methodId, madhabId);
  for (const key of PRAYER_KEYS) {
    const d = times[key];
    if (d.getTime() > date.getTime()) {
      return { times, next: asEvent(key, d) };
    }
  }
  // مضت كل أوقات اليوم — القادم فجر الغد
  const tomorrow = new Date(date);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextFajr = computeDay(lat, lng, tomorrow, methodId, madhabId).fajr;
  return { times, next: asEvent("fajr", nextFajr) };
}

/**
 * الصلاة القادمة والسابقة الآن + نسبة التقدم والعدّ التنازلي.
 * يُعاد حسابه كل ثانية من الصفحة — حساب فلكي خفيف بلا تكلفة تُذكر.
 */
export function nextPrayerInfo(
  lat: number,
  lng: number,
  now: Date,
  methodId: MethodId = "egyptian",
  madhabId: MadhabId = "shafi"
): NextPrayerInfo {
  const times = computeDay(lat, lng, now, methodId, madhabId);

  let previous: PrayerEvent | null = null;
  let next: PrayerEvent | null = null;
  for (const key of PRAYER_KEYS) {
    const d = times[key];
    if (d.getTime() > now.getTime()) {
      next = asEvent(key, d);
      break;
    }
    previous = asEvent(key, d);
  }

  // بعد العشاء — القادم فجر الغد
  if (!next) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    next = asEvent("fajr", computeDay(lat, lng, tomorrow, methodId, madhabId).fajr);
  }

  // قبل فجر اليوم — السابق عشاء الأمس
  if (now.getTime() < times.fajr.getTime()) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    previous = asEvent("isha", computeDay(lat, lng, yesterday, methodId, madhabId).isha);
  }

  const prevMs = previous ? previous.date.getTime() : now.getTime();
  const span = next.date.getTime() - prevMs;
  const elapsed = now.getTime() - prevMs;
  const progress = span > 0 ? Math.min(1, Math.max(0, elapsed / span)) : 0;

  return {
    times,
    next,
    previous,
    progress,
    secondsRemaining: Math.max(0, Math.round((next.date.getTime() - now.getTime()) / 1000)),
    isPrayer: next.name !== "sunrise",
  };
}

/** تنسيق الوقت بنظام 12 ساعة مع ص/م — يُعرض داخل سياق RTL فورًا («5:06 ص») */
export function formatTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const suffix = h < 12 ? "ص" : "م";
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** عدّ تنازلي H:MM:SS (يُعرض مع dir="ltr") */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}
