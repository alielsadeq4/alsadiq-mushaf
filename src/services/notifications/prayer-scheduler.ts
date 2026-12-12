/**
 * prayer-scheduler.ts — إشعارات مواقيت الصلاة (اختيارية — opt-in بالكامل).
 * تُحسب المواقيت offline من محرك المواقيت (lib/prayer-times — adhan) بلا أي شبكة،
 * ويُفحص الجدول كل ٣٠ ثانية ما دام التطبيق/التبويب مفتوحًا (نمط scheduler.ts نفسه).
 * الإطلاق عبر Service Worker عند التوفر (يعمل والتبويب مخفي + click-to-focus)،
 * وإلا Notification على مستوى الصفحة. لا يُطلب الإذن إلا من صفحة الإعدادات.
 * نطاق PWA: الإشعارات تعمل ما دام التطبيق مفتوحًا — قد يحجبها النظام عند إغلاق
 * التبويب بالكامل (قيد مقبول وموثّق في صفحة الإعدادات).
 */
import {
  computePrayerTimes,
  nextPrayerInfo,
  formatTime,
  PRAYER_NAMES_AR,
  type PrayerKey,
} from "@/lib/prayer-times";
import { prayerSettingsStorage } from "@/lib/storage/prayer-settings";
import { getCityById } from "@/data/prayer-cities";

const PREFIX = "sadik:notify:prayer:";
const SETTINGS_STORAGE_KEY = `${PREFIX}settings`;
const FIRED_STORAGE_KEY = `${PREFIX}fired`;

/** الصلوات الخمس القابلة للإشعار (الشروق فلكي — له مفتاح مستقل sunriseNotify) */
export type NotifyPrayerKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

export const PRAYER_NOTIFY_KEYS: readonly NotifyPrayerKey[] = [
  "fajr",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

export interface PrayerNotifySettings {
  enabled: boolean;
  minutesBefore: 0 | 5 | 10;
  perPrayer: Record<NotifyPrayerKey, boolean>;
  sunriseNotify: boolean;
}

export const PRAYER_NOTIFY_DEFAULTS: PrayerNotifySettings = {
  enabled: false,
  minutesBefore: 0,
  perPrayer: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  sunriseNotify: false,
};

const BEFORE_VALUES: readonly number[] = [0, 5, 10];
const BEFORE_AR: Record<number, string> = { 5: "٥", 10: "١٠" };
/** فحص كل 30s + خفض المتصفح لمؤقتات الخلفية (~60s) — ولا نُطلق إشعارًا متأخرًا قديمًا */
const GRACE_MS = 90_000;
const TICK_MS = 30_000;
const NOTIFY_URL = "/prayer-times";

type FiredMap = Record<string, true>;

// ————— التخزين (localStorage فقط) —————

function sanitizeNotify(raw: unknown): PrayerNotifySettings {
  const d = PRAYER_NOTIFY_DEFAULTS;
  if (!raw || typeof raw !== "object") return { ...d, perPrayer: { ...d.perPrayer } };
  const r = raw as Partial<PrayerNotifySettings>;
  const perPrayer = { ...d.perPrayer };
  if (r.perPrayer && typeof r.perPrayer === "object") {
    const rp = r.perPrayer as Record<string, unknown>;
    for (const k of PRAYER_NOTIFY_KEYS) {
      if (typeof rp[k] === "boolean") perPrayer[k] = rp[k] as boolean;
    }
  }
  const mb = Number(r.minutesBefore);
  return {
    enabled: r.enabled === true,
    minutesBefore: (BEFORE_VALUES.includes(mb) ? mb : d.minutesBefore) as 0 | 5 | 10,
    perPrayer,
    sunriseNotify: r.sunriseNotify === true,
  };
}

export function getPrayerNotifySettings(): PrayerNotifySettings {
  if (typeof window === "undefined") {
    return { ...PRAYER_NOTIFY_DEFAULTS, perPrayer: { ...PRAYER_NOTIFY_DEFAULTS.perPrayer } };
  }
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return sanitizeNotify(raw ? JSON.parse(raw) : null);
  } catch {
    return sanitizeNotify(null);
  }
}

export function setPrayerNotifySettings(patch: Partial<PrayerNotifySettings>): PrayerNotifySettings {
  const next = sanitizeNotify({ ...getPrayerNotifySettings(), ...patch });
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      console.error("[prayer-notify] persist settings failed", err);
    }
  }
  return next;
}

/** خريطة «ما أُطلق اليوم» — مفتاحها `${dateKey}:${prayer}` وتُنظّف من أيام سابقة */
function loadFired(dateKey: string): FiredMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(FIRED_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as FiredMap) : {};
    const fresh: FiredMap = {};
    for (const k of Object.keys(parsed)) {
      if (k.startsWith(`${dateKey}:`)) fresh[k] = true;
    }
    return fresh;
  } catch {
    return {};
  }
}

function saveFired(map: FiredMap) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.error("[prayer-notify] persist fired failed", err);
  }
}

// ————— الموقع والتاريخ —————

/** تاريخ محلي (لا ISO-UTC) — صلاة فجر اليوم يجب أن تُخزن باسم يوم اليوم المحلي */
function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function resolveLocation(): { lat: number; lng: number } | null {
  const live = getLocationFn?.();
  if (live && Number.isFinite(live.lat) && Number.isFinite(live.lng)) return live;
  const s = prayerSettingsStorage.get();
  if (s.manual) return { lat: s.manual.lat, lng: s.manual.lng };
  const city = getCityById(s.cityId);
  if (city) return { lat: city.lat, lng: city.lng };
  return null;
}

// ————— العرض —————

/** SW أولًا (يعمل والتبويب مخفي + click-to-focus من sw.js) وإلا Notification صفحة */
async function showPrayerNotification(payload: {
  title: string;
  body: string;
  tag: string;
  url: string;
}): Promise<void> {
  const options: NotificationOptions & { data?: { url: string } } = {
    body: payload.body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    lang: "ar",
    dir: "rtl",
    tag: payload.tag,
    data: { url: payload.url },
  };
  if (typeof navigator !== "undefined" && navigator.serviceWorker) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(payload.title, options);
        return;
      }
    } catch (err) {
      console.error("[prayer-notify] SW show failed, falling back", err);
    }
  }
  if (typeof Notification === "undefined") return;
  const n = new Notification(payload.title, options);
  n.onclick = () => {
    window.focus();
    window.location.href = payload.url;
    n.close();
  };
}

/** «حان وقت صلاة الفجر — 5:06 ص» أو «باقي ٥ دقائق على صلاة الفجر — وقتها 5:06 ص» */
function prayerBody(key: PrayerKey, at: Date, minutesBefore: 0 | 5 | 10): string {
  const time = formatTime(at);
  const nameAr = key === "sunrise" ? "الشروق" : `صلاة ${PRAYER_NAMES_AR[key]}`;
  if (minutesBefore === 0) return `حان وقت ${nameAr} — ${time}`;
  return `باقي ${BEFORE_AR[minutesBefore]} دقائق على ${nameAr} — وقتها ${time}`;
}

// ————— الفحص —————

async function checkOnce(): Promise<void> {
  if (typeof window === "undefined") return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const settings = getPrayerNotifySettings();
  if (!settings.enabled) return;

  const loc = resolveLocation();
  if (!loc) return;

  const ps = prayerSettingsStorage.get();
  const now = new Date();
  let times;
  try {
    times = computePrayerTimes(loc.lat, loc.lng, now, ps.methodId, ps.madhab).times;
  } catch {
    return;
  }

  const dateKey = localDateKey(now);
  const fired = loadFired(dateKey);
  const keys: readonly PrayerKey[] = settings.sunriseNotify
    ? [...PRAYER_NOTIFY_KEYS, "sunrise"]
    : PRAYER_NOTIFY_KEYS;

  for (const key of keys) {
    if (key !== "sunrise" && !settings.perPrayer[key]) continue;
    const at = times[key];
    const fireAt = at.getTime() - settings.minutesBefore * 60_000;
    const lateMs = now.getTime() - fireAt;
    // الإشعارات مخصصة للخلفية — تُطلق بغضّ النظر عن document.hidden، لكن لا قديمًا
    if (lateMs < 0 || lateMs > GRACE_MS) continue;
    const fireId = `${dateKey}:${key}`;
    if (fired[fireId]) continue;
    fired[fireId] = true;
    saveFired(fired);
    void showPrayerNotification({
      title: "مواقيت الصلاة — الصادق",
      body: prayerBody(key, at, settings.minutesBefore),
      tag: `prayer-${key}-${dateKey}`,
      url: NOTIFY_URL,
    });
  }
}

// ————— دورة الحياة —————

let schedulerTimer: ReturnType<typeof setInterval> | null = null;
let getLocationFn: (() => { lat: number; lng: number } | null) | null = null;

/**
 * تشغيل الجدول — لا يبدأ إلا بصدق: إذن ممنوح + الميزة مفعّلة.
 * getLocation طبقة فوق الموقع المحفوظ (GPS الحي إن وُجد)؛ داخليًا يعود إلى
 * manual/city من prayerSettingsStorage، وإلا يتجاهل الدورة بهدوء.
 */
export function initPrayerScheduler(
  getLocation: () => { lat: number; lng: number } | null = () => null
): void {
  getLocationFn = getLocation;
  if (typeof window === "undefined") return;
  if (schedulerTimer) return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (!getPrayerNotifySettings().enabled) return;
  schedulerTimer = setInterval(() => {
    void checkOnce();
  }, TICK_MS);
  void checkOnce();
}

export function stopPrayerScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}

/** تغيير الإعدادات → إيقاف ثم بدء (يحتفظ بآخر getLocation) */
export function restartPrayerScheduler(
  getLocation?: () => { lat: number; lng: number } | null
): void {
  if (getLocation) getLocationFn = getLocation;
  stopPrayerScheduler();
  initPrayerScheduler(getLocationFn ?? (() => null));
}

/** إشعار تجريبي فوري — تستخدمه صفحة الإعدادات */
export async function testPrayerNotification(): Promise<boolean> {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") {
    return false;
  }
  try {
    let example = "حان وقت صلاة المغرب — 6:12 م";
    const loc = resolveLocation();
    if (loc) {
      const ps = prayerSettingsStorage.get();
      const info = nextPrayerInfo(loc.lat, loc.lng, new Date(), ps.methodId, ps.madhab);
      if (info.isPrayer) example = prayerBody(info.next.name, info.next.date, 0);
    }
    await showPrayerNotification({
      title: "إشعار تجريبي — مواقيت الصلاة",
      body: `هكذا سيصلك التنبيه عند كل صلاة. مثال: ${example}`,
      tag: "sadik-prayer-notify-test",
      url: "/settings",
    });
    return true;
  } catch (err) {
    console.error("[prayer-notify] test failed", err);
    return false;
  }
}
