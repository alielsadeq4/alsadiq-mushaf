"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CloudSun,
  Compass,
  Crosshair,
  Clock,
  MapPin,
  Moon,
  RefreshCw,
  Sun,
  SunMedium,
  Sunrise,
  Sunset,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "@/components/ui/glass-card";
import { GlowButton } from "@/components/ui/glow-button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressRing } from "@/components/ui/progress-ring";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { staggerStyle } from "@/lib/motion";
import { hapticError, hapticSuccess, hapticTap, hapticTick } from "@/lib/haptics";
import { formatHijri, getHijriInfo } from "@/lib/hijri";
import type { HijriInfo } from "@/lib/hijri";
import { qiblaBearing } from "@/lib/qibla";
import {
  formatCountdown,
  formatTime,
  MADHAB_LABELS_AR,
  METHOD_LABELS_AR,
  nextPrayerInfo,
  PRAYER_KEYS,
  PRAYER_NAMES_AR,
} from "@/lib/prayer-times";
import type { MadhabId, MethodId, PrayerKey } from "@/lib/prayer-times";
import {
  prayerSettingsStorage,
} from "@/lib/storage/prayer-settings";
import type { PrayerSettings } from "@/lib/storage/prayer-settings";
import {
  DEFAULT_CITY_ID,
  getCityById,
  PRAYER_CITIES,
  PRAYER_CITY_GROUPS,
  PRAYER_CITY_GROUP_ORDER,
} from "@/data/prayer-cities";

/**
 * مواقيت الصلاة — حساب فلكي محلي بالكامل عبر adhan (بلا إنترنت ولا مفاتيح API).
 * الموقع والطريقة والمذهب محفوظة في sadik:prayer: عبر lib/storage/prayer-settings.
 */

const PRAYER_ICONS: Record<PrayerKey, typeof Sun> = {
  fajr: CloudSun,
  sunrise: Sunrise,
  dhuhr: Sun,
  asr: SunMedium,
  maghrib: Sunset,
  isha: Moon,
};

const MADHAB_IDS: readonly MadhabId[] = ["shafi", "hanafi"];
const METHOD_IDS: readonly MethodId[] = ["egyptian", "ummAlQura", "karachi", "mwl"];

function resolveLocation(settings: PrayerSettings): { lat: number; lng: number; label: string; fromGps: boolean } {
  if (settings.useLocation && settings.manual) {
    return { lat: settings.manual.lat, lng: settings.manual.lng, label: settings.manual.label, fromGps: true };
  }
  const city = getCityById(settings.cityId) ?? getCityById(DEFAULT_CITY_ID);
  return { lat: city?.lat ?? 30.0444, lng: city?.lng ?? 31.2357, label: city?.name ?? "القاهرة", fromGps: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

const noopSubscribe = () => () => {};

export default function PrayerTimesPage() {
  // Lazy initializers: الإعدادات والوقت يُقرآن في أول رندر عميل — قبل انقلاب
  // `hydrated` لا يُرسم منهما شيء (هيكل تحميل من الطرفين). نفس نمط daily-plan:
  // useSyncExternalStore + مُهيّئات كسولة — بلا أي setState داخل الأثر المتزامن.
  const [settings, setSettings] = useState<PrayerSettings>(() => prayerSettingsStorage.get());
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [now, setNow] = useState<Date | null>(() => new Date());
  const [geoBusy, setGeoBusy] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const prevNextRef = useRef<{ name: PrayerKey; dateMs: number; key: string } | null>(null);

  // نبضة الساعة — ثانية بثانية (setState داخل ردّ المؤقّت وليس في جسم الأثر)
  useEffect(() => {
    if (!hydrated) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [hydrated]);

  // التاريخ الهجري محليًا (Intl) — مشتق أثناء الرندر ويُحدَّث عند تبدل اليوم
  const dayKey = now ? now.toDateString() : "";
  const hijri = useMemo(() => (hydrated ? getHijriInfo() : null), [hydrated, dayKey]);

  const location = useMemo(() => resolveLocation(settings), [settings]);

  // الحساب الفلكي — على الجهاز لحظة بلحظة (retryNonce يعيد المحاولة عند فشل سابق)
  const info = useMemo(() => {
    if (!hydrated || !now) return null;
    try {
      return nextPrayerInfo(location.lat, location.lng, now, settings.methodId, settings.madhab);
    } catch {
      return null;
    }
  }, [hydrated, now, location, settings.methodId, settings.madhab, retryNonce]);

  // اكتمال العدّ — دخول وقت صلاة جديدة: اهتزاز + تنبيه (الشروق استثناء لأنه ليس صلاة)
  useEffect(() => {
    if (!info) return;
    const key = `${info.next.name}-${info.next.date.getTime()}`;
    const prev = prevNextRef.current;
    if (prev && prev.key !== key && prev.name !== "sunrise" && prev.dateMs <= Date.now()) {
      hapticTick();
      toast.success(`حان الآن وقت ${PRAYER_NAMES_AR[prev.name]}`, {
        description: "حسب التوقيت المحلي لجهازك",
      });
    }
    prevNextRef.current = { name: info.next.name, dateMs: info.next.date.getTime(), key };
  }, [info]);

  const updateSettings = useCallback((patch: Partial<PrayerSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    prayerSettingsStorage.set(patch);
  }, []);

  const selectCity = (id: string) => {
    hapticTap();
    updateSettings({ cityId: id, useLocation: false });
  };

  const selectMethod = (id: string) => {
    hapticTap();
    updateSettings({ methodId: id as MethodId });
  };

  const selectMadhab = (id: MadhabId) => {
    hapticTap();
    updateSettings({ madhab: id });
  };

  const useMyLocation = () => {
    hapticTap();
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("متصفحك لا يدعم تحديد الموقع — اخترنا القاهرة مؤقتًا");
      updateSettings({ cityId: DEFAULT_CITY_ID, useLocation: false });
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateSettings({
          manual: {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lng: Number(pos.coords.longitude.toFixed(4)),
            label: "موقعي الحالي",
          },
          useLocation: true,
        });
        setGeoBusy(false);
        hapticSuccess();
        toast.success("تم تحديد موقعك — المواقيت محسوبة على جهازك فورًا");
      },
      () => {
        setGeoBusy(false);
        hapticError();
        toast.error("تعذّر الوصول إلى موقعك — عدنا إلى القاهرة، ويمكنك اختيار مدينتك من القائمة");
        updateSettings({ cityId: DEFAULT_CITY_ID, useLocation: false });
      },
      { timeout: 10000, maximumAge: 600000 }
    );
  };

  const bearing = useMemo(() => {
    try {
      return qiblaBearing(location.lat, location.lng);
    } catch {
      return 0;
    }
  }, [location.lat, location.lng]);

  // أجزاء العدّ التنازلي للوقت القادم
  const countdownParts = useMemo(() => {
    if (!info) return null;
    const total = info.secondsRemaining;
    return { hh: Math.floor(total / 3600), mm: Math.floor((total % 3600) / 60), ss: total % 60 };
  }, [info]);

  return (
    <div className="animate-fade-in-up space-y-6 pb-10">
      <PageHeader
        icon={<Clock className="h-6 w-6" aria-hidden="true" />}
        title="مواقيت الصلاة"
        subtitle="حساب فلكي محلي — يعمل بلا إنترنت"
      />

      {/* ————— الموقع وإعدادات الحساب ————— */}
      <GlassCard className="rounded-2xl p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              المدينة
            </span>
            <div className="flex items-center gap-2">
              <Select
                value={settings.useLocation && settings.manual ? "" : settings.cityId ?? ""}
                onValueChange={selectCity}
              >
                <SelectTrigger className="h-11 w-full flex-1" aria-label="اختر مدينتك">
                  <SelectValue placeholder={location.label || "اختر مدينتك"} />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {PRAYER_CITY_GROUP_ORDER.map((group) => (
                    <SelectGroup key={group}>
                      <SelectLabel>{PRAYER_CITY_GROUPS[group]}</SelectLabel>
                      {PRAYER_CITIES.filter((c) => c.group === group).map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              <GlowButton
                onClick={useMyLocation}
                disabled={geoBusy}
                variant="primary"
                className="shrink-0"
                aria-label="استخدم موقعي الحالي لحساب المواقيت"
              >
                <Crosshair className={cn("h-4 w-4", geoBusy && "animate-pulse")} aria-hidden="true" />
                <span className="hidden sm:inline">{geoBusy ? "جارٍ التحديد…" : "استخدم موقعي"}</span>
                <span className="sm:hidden">{geoBusy ? "…" : "موقعي"}</span>
              </GlowButton>
            </div>
            {location.fromGps && (
              <p className="text-[11px] text-muted-foreground">
                يُحسب الموقع من GPS الجهاز بدقة ±50 مترًا — اختيار مدينة يعيدك للقائمة.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-muted-foreground">طريقة الحساب</span>
            <Select value={settings.methodId} onValueChange={selectMethod}>
              <SelectTrigger className="h-11 w-full" aria-label="اختر طريقة حساب المواقيت">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METHOD_IDS.map((id) => (
                  <SelectItem key={id} value={id}>
                    {METHOD_LABELS_AR[id]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-xs font-semibold text-muted-foreground">مذهب حساب العصر</span>
              <div
                role="group"
                aria-label="المذهب في حساب العصر"
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
              >
                {MADHAB_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectMadhab(id)}
                    aria-pressed={settings.madhab === id}
                    className={cn(
                      "pressable h-11 min-w-[52px] rounded-lg px-3 text-xs font-semibold transition-all duration-150",
                      settings.madhab === id
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {MADHAB_LABELS_AR[id]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* ————— هيكل التحميل ————— */}
      {!hydrated ? (
        <div className="space-y-6" aria-hidden="true">
          <div className="shimmer h-44 rounded-2xl" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shimmer h-32 rounded-xl" />
            ))}
          </div>
        </div>
      ) : !info ? (
        <EmptyState
          icon={<TriangleAlert className="h-6 w-6" aria-hidden="true" />}
          title="تعذّر حساب المواقيت"
          description="حصل خطأ غير متوقع أثناء الحساب الفلكي على جهازك — جرّب مرة أخرى، ولا يحتاج الأمر أي اتصال بالإنترنت."
          action={
            <GlowButton onClick={() => setRetryNonce((n) => n + 1)}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              إعادة المحاولة
            </GlowButton>
          }
        />
      ) : (
        <>
          {/* ————— العدّ التنازلي للوقت القادم ————— */}
          <GlassCard glow className="relative overflow-hidden rounded-2xl p-5 sm:p-6">
            <div className="pattern-arabesque absolute inset-0 opacity-20" aria-hidden="true" />
            <div className="relative z-10 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="order-2 text-center sm:order-1 sm:text-start">
                <p className="text-xs font-semibold text-muted-foreground">
                  {info.isPrayer ? "الصلاة القادمة" : "الشروق القادم"}
                </p>
                <p
                  className="mt-1 text-3xl font-extrabold text-accent sm:text-4xl"
                  style={{ fontFamily: "var(--font-arabic)" }}
                >
                  {info.next.nameAr}
                </p>
                <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
                  {location.label} — {formatTime(info.next.date)}
                </p>
                <div
                  className="mt-3 flex items-center justify-center gap-1 text-3xl font-extrabold tabular-nums text-foreground sm:justify-start sm:text-4xl"
                  dir="ltr"
                  role="timer"
                  aria-label={`الوقت المتبقي حتى ${info.next.nameAr}: ${formatCountdown(info.secondsRemaining)}`}
                >
                  {countdownParts && (
                    <>
                      <AnimatedCounter value={pad2(countdownParts.hh)} size="lg" className="text-accent" />
                      <span className="text-muted-foreground">:</span>
                      <AnimatedCounter value={pad2(countdownParts.mm)} size="lg" className="text-accent" />
                      <span className="text-muted-foreground">:</span>
                      <AnimatedCounter value={pad2(countdownParts.ss)} size="lg" className="text-accent" />
                    </>
                  )}
                </div>
              </div>
              <div className="order-1 sm:order-2">
                <ProgressRing
                  progress={info.progress}
                  size={112}
                  strokeWidth={9}
                  centerLabel={
                    <span className="text-[11px] font-bold leading-tight text-muted-foreground">
                      مضى
                      <br />
                      {Math.round(info.progress * 100)}%
                    </span>
                  }
                />
              </div>
            </div>
            <p className="relative z-10 mt-4 text-center text-[11px] text-muted-foreground sm:text-start">
              التاريخ الهجري: <span className="font-bold text-foreground">{formatHijri(hijri) || "غير متاح"}</span>
              {" "}— الطريقة: {METHOD_LABELS_AR[settings.methodId]}
            </p>
          </GlassCard>

          {/* ————— شبكة الأوقات الستة ————— */}
          <SectionTitle title="أوقات اليوم" subtitle={`${location.label} — بتوقيت جهازك المحلي`} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {PRAYER_KEYS.map((key, i) => {
              const Icon = PRAYER_ICONS[key];
              const isNext = info.next.name === key;
              const isCurrent = info.previous?.name === key && key !== "sunrise";
              const isSunrise = key === "sunrise";
              return (
                <GlassCard
                  key={key}
                  className={cn(
                    "animate-pop-in relative rounded-2xl p-4 text-center",
                    isNext && "border-accent/60 bg-accent/5 ring-2 ring-accent/50",
                    isCurrent && !isNext && "border-primary/40 bg-primary/5",
                    isSunrise && "border-dashed"
                  )}
                  style={staggerStyle(i)}
                >
                  <Icon
                    className={cn(
                      "mx-auto mb-2 h-5 w-5",
                      isNext ? "text-accent" : isCurrent ? "text-primary" : "text-muted-foreground"
                    )}
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold">{PRAYER_NAMES_AR[key]}</p>
                  {isSunrise && <p className="mt-0.5 text-[10px] leading-tight text-muted-foreground">وقت فلكي — ليس صلاة</p>}
                  <p
                    className={cn(
                      "mt-1.5 text-xl font-extrabold tabular-nums",
                      isNext ? "text-accent" : isCurrent ? "text-primary" : "text-foreground"
                    )}
                  >
                    {formatTime(info.times[key])}
                  </p>
                  {isNext && (
                    <span className="mt-2 inline-block rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent">
                      القادم
                    </span>
                  )}
                  {isCurrent && !isNext && (
                    <span className="mt-2 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                      الوقت الحالي
                    </span>
                  )}
                </GlassCard>
              );
            })}
          </div>

          {/* ————— القبلة ————— */}
          <Link
            href="/qibla"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            aria-label={`الاتجاه نحو الكعبة ${bearing.toFixed(1)} درجة — افتح البوصلة الحية`}
          >
            <GlassCard lift className="flex items-center gap-4 rounded-2xl p-4">
              <div
                className="gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-primary-foreground"
                aria-hidden="true"
              >
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">
                  الاتجاه نحو الكعبة:{" "}
                  <span className="tabular-nums text-accent" dir="ltr">
                    {bearing.toFixed(1)}°
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">من {location.label} — افتح البوصلة الحية</p>
              </div>
              <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </GlassCard>
          </Link>

          <p className="px-4 text-center text-[11px] leading-relaxed text-muted-foreground">
            تُحسب المواقيت فلكيًا على جهازك لحظة فتح الصفحة — بلا إنترنت ولا مفاتيح API — وتُخزَّن إعداداتك محليًا فقط.
          </p>
        </>
      )}
    </div>
  );
}
