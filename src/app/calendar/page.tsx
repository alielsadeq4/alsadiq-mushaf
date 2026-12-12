"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MoonStar,
  Sparkles,
  Star,
} from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";
import {
  formatHijri,
  hijriMonthGrid,
  hijriMonthName,
  hijriToday,
  isUmalquraSupported,
  type HijriInfo,
} from "@/lib/hijri";
import { getIslamicEvent, getIslamicEventsForMonth, isWhiteDay } from "@/lib/islamic-events";

/** أعمدة الشبكة تبدأ بالأحد (getDay() = 0) — تسميات عربية قصيرة. */
const WEEKDAYS = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

interface MonthView {
  year: number;
  month: number;
}

const noopSubscribe = () => () => {};

export default function CalendarPage() {
  // Lazy initializers: قيم الهجري تُحسب في أول رندر عميل — قبل انقلاب `mounted`
  // لا يُرسم منها شيء (هيكل تحميل من الطرفين)، فيتطابق ترطيب SSR مع العميل.
  // نفس نمط daily-plan: useSyncExternalStore + مُهيّئات كسولة بلا أي setState داخل الأثر.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [supported] = useState(() => isUmalquraSupported());
  const [today] = useState(() => hijriToday());
  const [view, setView] = useState<MonthView | null>(() =>
    supported && today ? { year: today.year, month: today.month } : null
  );
  const ready = mounted;

  const gregFmt = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", year: "numeric" });
    } catch {
      return null;
    }
  }, []);

  const fmtGreg = (d: Date): string => {
    if (gregFmt) {
      try {
        return gregFmt.format(d);
      } catch {
        /* fallthrough */
      }
    }
    return d.toLocaleDateString("ar");
  };

  const grid = useMemo(
    () => (ready && view ? hijriMonthGrid(view.year, view.month) : []),
    [ready, view]
  );

  const monthEvents = useMemo(
    () => (view ? getIslamicEventsForMonth(view.month) : []),
    [view]
  );

  const todayEvent = useMemo(
    () => (today ? getIslamicEvent(today.month, today.day) : undefined),
    [today]
  );

  const isCurrentMonth =
    !!view && !!today && view.year === today.year && view.month === today.month;

  /** التنقل بين الأشهر — التفاف حول السنة الهجرية. */
  const go = (dir: 1 | -1) => {
    setView((v) => {
      if (!v) return v;
      let year = v.year;
      let month = v.month + dir;
      if (month > 12) {
        month = 1;
        year += 1;
      }
      if (month < 1) {
        month = 12;
        year -= 1;
      }
      return { year, month };
    });
  };

  const leadingBlanks = grid.length ? grid[0].gregorianDate.getDay() : 0;

  const gregorianRange = useMemo(() => {
    if (!grid.length) return "";
    return `${fmtGreg(grid[0].gregorianDate)} — ${fmtGreg(grid[grid.length - 1].gregorianDate)}`;
  }, [grid, gregFmt]);

  if (!ready) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
          title="التقويم الهجري"
          subtitle="أشهر المنية والمناسبات — حساب أم القرى المحلي"
        />
        <div className="shimmer h-36 rounded-2xl" aria-hidden="true" />
        <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
          {Array.from({ length: 35 }, (_, i) => (
            <div key={i} className="shimmer h-12 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!supported || !today || !view) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
          title="التقويم الهجري"
          subtitle="أشهر المنية والمناسبات — حساب أم القرى المحلي"
        />
        <GlassCard className="p-8 text-center">
          <MoonStar className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold">تعذّر حساب التقويم الهجري</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            متصفحك لا يدعم حساب أم القرى المدمج في محرك التواريخ — جرّب متصفحًا أحدث ثم أعد المحاولة.
          </p>
        </GlassCard>
      </div>
    );
  }

  const monthName = hijriMonthName(view.month);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
        title="التقويم الهجري"
        subtitle="أشهر المنية والمناسبات — حساب أم القرى المحلي"
        actions={
          !isCurrentMonth ? (
            <button
              type="button"
              onClick={() => setView({ year: today.year, month: today.month })}
              aria-label="العودة إلى الشهر الحالي"
              className="pressable inline-flex h-11 items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 text-sm font-bold text-accent-foreground"
            >
              <CalendarDays className="h-4 w-4 text-accent" aria-hidden="true" />
              اليوم
            </button>
          ) : undefined
        }
      />

      {/* بطاقة اليوم */}
      <GlassCard glow className="p-6">
        <p className="text-xs font-semibold text-muted-foreground">اليوم</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {formatHijri(today)}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{fmtGreg(new Date())}</p>
        {todayEvent ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-accent/40 bg-accent/10 p-4">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-accent-foreground">{todayEvent.title}</p>
              {todayEvent.note ? (
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {todayEvent.note}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </GlassCard>

      {/* رابط وضع رمضان عند شهر رمضان */}
      {view.month === 9 ? (
        <Link
          href="/ramadan"
          aria-label="أنت في شهر رمضان — افتح وضع رمضان: الختمة والأعمال"
          className="pressable inline-flex h-11 items-center gap-2 self-start rounded-xl border border-accent/40 bg-accent/10 px-4 text-sm font-bold text-accent-foreground"
        >
          <MoonStar className="h-4 w-4 text-accent" aria-hidden="true" />
          أنت في رمضان — افتح وضع رمضان (الختمة والأعمال)
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : null}

      {/* التنقل بين الأشهر */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="الشهر الهجري السابق"
          className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card/60"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex flex-1 flex-col items-center text-center">
          <h2 className="text-lg font-extrabold sm:text-xl">
            {monthName} {view.year} هـ
          </h2>
          <p className="text-[11px] text-muted-foreground sm:text-xs">{gregorianRange}</p>
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="الشهر الهجري التالي"
          className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card/60"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* شبكة الشهر */}
      <GlassCard className="p-3 sm:p-4" role="group" aria-label={`تقويم ${monthName} ${view.year} هجري`}>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((label, i) => (
            <div
              key={label}
              className={cn(
                "pb-1 text-center text-[11px] font-bold text-muted-foreground",
                i === 5 && "text-accent"
              )}
              aria-hidden="true"
            >
              {label}
            </div>
          ))}
          {Array.from({ length: leadingBlanks }, (_, i) => (
            <div key={`pad-${i}`} aria-hidden="true" />
          ))}
          {grid.map((cell) => {
            const ev = getIslamicEvent(view.month, cell.hDay);
            const white = isWhiteDay(cell.hDay);
            const friday = cell.gregorianDate.getDay() === 5;
            return (
              <div
                key={cell.hDay}
                title={ev ? ev.title : undefined}
                aria-label={`${cell.hDay} ${monthName} ${view.year} هـ — ${fmtGreg(cell.gregorianDate)}`}
                className={cn(
                  "relative flex h-12 flex-col items-center justify-center rounded-xl border text-sm font-bold transition-colors",
                  cell.isToday
                    ? "border-accent/60 bg-accent/15 text-accent-foreground ring-2 ring-accent"
                    : "border-border/60 bg-card/40",
                  friday && !cell.isToday && "bg-accent/5",
                  ev && !cell.isToday && "border-accent/40 bg-accent/10"
                )}
              >
                <span className="leading-none">{cell.hDay}</span>
                <span className="mt-0.5 text-[9px] font-medium leading-none text-muted-foreground">
                  {cell.gregorianDate.getDate()}
                </span>
                {ev ? (
                  <span
                    className="absolute end-1 top-1 h-1.5 w-1.5 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                ) : null}
                {white ? (
                  <Star
                    className="absolute start-1 top-1 h-2.5 w-2.5 text-accent/70"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
        {!grid.length ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            تعذّر حساب هذا الشهر — التاريخ خارج نطاق أم القرى المدعوم.
          </p>
        ) : (
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 pt-3 text-[10px] text-muted-foreground sm:text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              مناسبة
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-2.5 w-2.5 text-accent/70" aria-hidden="true" />
              يوم أبيض (١٣–١٥)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-md bg-accent/10" aria-hidden="true" />
              الجمعة
            </span>
          </p>
        )}
      </GlassCard>

      {/* المناسبات والأيام البيض */}
      <div className="grid gap-4 sm:grid-cols-2">
        <GlassCard className="p-5">
          <div className="flex items-center gap-2">
            <MoonStar className="h-4 w-4 text-accent" aria-hidden="true" />
            <h3 className="text-sm font-extrabold">مناسبات شهر {monthName}</h3>
          </div>
          {monthEvents.length ? (
            <ul className="mt-3 space-y-3">
              {monthEvents.map((ev) => (
                <li key={ev.id} className="flex gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/15 text-xs font-extrabold text-accent-foreground"
                    aria-hidden="true"
                  >
                    {ev.day}
                  </span>
                  <div>
                    <p className="text-sm font-bold">{ev.title}</p>
                    {ev.note ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {ev.note}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              لا مناسبات خاصة في هذا الشهر — وبقيَ أيامه البيض ثابتة كل شهر.
            </p>
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 text-accent" aria-hidden="true" />
            <h3 className="text-sm font-extrabold">الأيام البيض — ثابتة كل شهر</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            أيام ١٣ و١٤ و١٥ من كل شهر هجري — صيام ثلاثة أيام من كل شهر كصيام الدهر (متفق عليه)،
            وهي بيّض الشهر حين يكتمل قمره. تميّزها في الشبكة بنجمة ذهبية، ولا تُعدّ مناسبة موسمية.
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
