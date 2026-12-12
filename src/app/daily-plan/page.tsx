"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  CircleDot,
  ClipboardCheck,
  Flame,
  HandHeart,
  Heart,
  Moon,
  RotateCcw,
  Sunrise,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { formatHijri, getHijriInfo } from "@/lib/hijri";
import { buildDailyPlan, toDateKey, type DailyPlanItem, type PlanKind } from "@/lib/daily-plan";
import {
  computeStreak,
  getDailyPlanStore,
  resetDay,
  setItemDone,
  type DailyPlanStore,
} from "@/lib/storage/daily-plan";
import { progressStorage } from "@/lib/storage/progress";
import { nextKhatmahPage, toArabicIndic } from "@/lib/mushaf-pages";

// الورد اليومي — one page aggregating today's plan: قرآن، أذكار، تسبيح،
// صلاة على النبي، دعاء اليوم. All state stays on device (sadik:dailyplan:*).

const KIND_META: Record<PlanKind, { icon: LucideIcon }> = {
  quran: { icon: BookOpen },
  adhkarMorning: { icon: Sunrise },
  adhkarEvening: { icon: Moon },
  tasbih: { icon: CircleDot },
  salawat: { icon: Heart },
  dua: { icon: HandHeart },
};

/** Arabic streak label: 1 يوم، 2 يومان، 3–10 أيام، 11+ يومًا. */
function streakLabel(n: number): string {
  if (n === 1) return "يوم واحد متتالٍ";
  if (n === 2) return "يومان متتاليان";
  if (n <= 10) return `${n} أيام متتالية`;
  return `${n} يومًا متتاليًا`;
}

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}

/** Hydration gate: server/hydration pass → false, client after → true. */
const noopSubscribe = () => () => {};

function formatGregorian(date: Date): string {
  try {
    return new Intl.DateTimeFormat("ar", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return "";
  }
}

export default function DailyPlanPage() {
  // Lazy initializers: all client-only values (date key, storage, hijri) are
  // computed on the first client render — before `mounted` flips they are
  // never rendered, so SSR and hydration output match (skeleton both sides).
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()));
  const [store, setStore] = useState<DailyPlanStore>(() => getDailyPlanStore());
  const [hijriText, setHijriText] = useState(() => formatHijri(getHijriInfo()));
  const [gregorianText, setGregorianText] = useState(() => formatGregorian(new Date()));
  const dateKeyRef = useRef(dateKey);
  const storageWarned = useRef(false);
  // ورد اليوم في المصحف الورقي — أول صفحة غير مكتملة في الختمة (نفس منطق progress؛
  // lazy initializer محمي بفحص window مثل getDailyPlanStore أعلاه)
  const [mushafPage] = useState<number | null>(() =>
    nextKhatmahPage(progressStorage.getKhatmahPages()),
  );

  // Midnight rollover: past midnight the plan rebuilds (new dua, fresh
  // checklist) — setState runs in the interval callback, not the effect body.
  useEffect(() => {
    const t = setInterval(() => {
      const now = new Date();
      const key = toDateKey(now);
      if (key !== dateKeyRef.current) {
        dateKeyRef.current = key;
        setDateKey(key);
        setHijriText(formatHijri(getHijriInfo()));
        setGregorianText(formatGregorian(now));
        setStore(getDailyPlanStore());
      }
    }, 60000);
    return () => clearInterval(t);
  }, []);

  const plan = useMemo(() => (dateKey ? buildDailyPlan(dateKey) : null), [dateKey]);
  const doneIds = useMemo(
    () => (dateKey ? (store.done[dateKey] ?? []) : []),
    [store, dateKey],
  );
  const doneSet = useMemo(() => new Set(doneIds), [doneIds]);
  const streak = useMemo(
    () => computeStreak(store, dateKey),
    [store, dateKey],
  );
  const total = plan?.items.length ?? 0;
  const doneCount = plan ? plan.items.filter((i) => doneSet.has(i.id)).length : 0;
  const allDone = total > 0 && doneCount === total;

  const toggle = useCallback(
    (item: DailyPlanItem) => {
      if (!plan || !dateKey) return;
      const wasDone = doneSet.has(item.id);
      const nextDone = !wasDone;
      const wasComplete = plan.items.every((i) => doneSet.has(i.id));

      const nextSet = new Set(doneSet);
      if (nextDone) nextSet.add(item.id);
      else nextSet.delete(item.id);
      const nextList = Array.from(nextSet);

      // Optimistic update — the UI must never lag behind the tap.
      setStore((prev) => ({ done: { ...prev.done, [dateKey]: nextList } }));

      // Persist (streak is derived from history, so the first check of the
      // day updates it once/day automatically — no separate counter).
      const ok = setItemDone(dateKey, item.id, nextDone);
      if (!ok && !storageWarned.current) {
        storageWarned.current = true;
        toast.error("تعذّر حفظ التقدّم على الجهاز", {
          description: "سيبقى التحديد محفوظًا خلال هذه الجلسة فقط.",
        });
      }

      vibrate(nextDone ? 30 : 15);
      if (!wasComplete && nextSet.size === plan.items.length) {
        vibrate([100, 80, 200]);
        toast.success("بارك الله فيك — أتممت ورد اليوم", {
          description: "حافظ على وردك غدًا أيضًا، فالاستمرارية أحبّ إلى الله.",
        });
      }
    },
    [plan, dateKey, doneSet],
  );

  const handleReset = useCallback(() => {
    if (!dateKey) return;
    const ok = resetDay(dateKey);
    setStore(getDailyPlanStore());
    if (ok) {
      vibrate(50);
      toast.info("أُعيد ضبط ورد اليوم", { description: "سجلّ الأيام السابقة بقية محفوظًا." });
    } else if (!storageWarned.current) {
      storageWarned.current = true;
      toast.error("تعذّر الحفظ على الجهاز", { description: "لم يتم مسح التحديدات، حاول لاحقًا." });
    }
  }, [dateKey]);

  const progress = total > 0 ? doneCount / total : 0;
  const R = 56;
  const CIRC = 2 * Math.PI * R;

  if (!mounted || !plan) {
    // Skeleton — also the server-rendered state (no date/storage on server).
    return (
      <div className="max-w-xl mx-auto space-y-6 pb-8" aria-busy="true" aria-label="جارٍ تحضير الورد اليومي">
        <div className="h-10 w-48 rounded-xl bg-muted animate-pulse mx-auto" />
        <Card className="p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-muted animate-pulse mx-auto" />
          <div className="h-36 w-36 rounded-full bg-muted animate-pulse mx-auto" />
          <div className="h-6 w-32 rounded-full bg-muted animate-pulse mx-auto" />
        </Card>
        {[0, 1, 2].map((i) => (
          <Card key={i} className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-muted animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 rounded bg-muted animate-pulse" />
              <div className="h-3 w-48 rounded bg-muted animate-pulse" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-8">
      {/* Page header */}
      <header className="text-center space-y-1 animate-fade-in-up">
        <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold font-arabic text-foreground">الورد اليومي</h1>
        <p className="text-sm text-muted-foreground">خطة واحدة تجمع يومك كله</p>
      </header>

      {/* Hero: date + progress ring + streak */}
      <Card className="relative overflow-hidden p-6 glass animate-fade-in-up" style={{ animationDelay: "40ms" }}>
        <div className="pattern-arabesque absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {gregorianText || dateKey}
            </span>
            {hijriText ? (
              <Badge variant="outline" className="border-accent/50 bg-accent/10 font-semibold">
                {hijriText}
              </Badge>
            ) : null}
          </div>

          <div className="relative mx-auto h-40 w-40" dir="ltr">
            <svg
              viewBox="0 0 128 128"
              className="h-40 w-40"
              role="img"
              aria-label={`أُنجز ${doneCount} من ${total} عناصر الورد`}
            >
              <circle cx="64" cy="64" r={R} fill="none" stroke="var(--muted)" strokeWidth="10" />
              <circle
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke={allDone ? "var(--accent)" : "var(--primary)"}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={CIRC * (1 - progress)}
                transform="rotate(-90 64 64)"
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center" dir="rtl">
              <div className="text-center select-none" aria-hidden="true">
                <p
                  className="text-3xl font-bold tabular-nums"
                  style={{ color: allDone ? "var(--accent)" : "var(--foreground)" }}
                >
                  {doneCount}<span className="text-muted-foreground text-lg"> / {total}</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">{allDone ? "اكتمل الورد" : "أُنجز من الورد"}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold",
                streak.activeToday ? "border-accent/50 bg-accent/10" : "border-border bg-muted/50",
              )}
            >
              <Flame
                className={cn("h-4 w-4", streak.activeToday ? "text-accent" : "text-muted-foreground")}
                aria-hidden="true"
              />
              {streak.current > 0 ? streakLabel(streak.current) : "ابدأ سلسلتك اليوم"}
            </span>
            {streak.best > 1 ? (
              <span className="text-xs text-muted-foreground">أطول سلسلة: {streak.best}</span>
            ) : null}
          </div>

          {allDone ? (
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-accent">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              أتممت ورد اليوم — بارك الله فيك
            </p>
          ) : null}
        </div>
      </Card>

      {/* المصحف الورقي — بطاقة واحدة تفتح ورد اليوم في صفحته */}
      {mounted && mushafPage ? (
        <Card className="flex items-center gap-3 border-gold/40 bg-gold/5 p-4 animate-fade-in-up">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-accent ring-1 ring-gold/30 dark:text-gold">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">افتح ورد اليوم في المصحف الورقي</p>
            <p className="tabular-nums text-xs text-muted-foreground">
              الصفحة {toArabicIndic(mushafPage)} — أول صفحة غير مكتملة في ختمتك
            </p>
          </div>
          <Link
            href={`/mushaf/${mushafPage}`}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-gold/40 bg-background/60 px-3 text-xs font-semibold transition-colors hover:bg-gold/10"
            aria-label={`فتح ورد اليوم في المصحف الورقي — الصفحة ${mushafPage}`}
          >
            افتح
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Card>
      ) : null}

      {/* Checklist */}
      <section className="space-y-3" aria-label="قائمة ورد اليوم">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold font-arabic">ورد اليوم</h2>
          <Badge variant="secondary" className="tabular-nums">{doneCount} / {total}</Badge>
        </div>

        <ul className="space-y-3">
          {plan.items.map((item, idx) => {
            const isDone = doneSet.has(item.id);
            const meta = KIND_META[item.kind];
            const Icon = meta.icon;
            const row = (
              <>
                <button
                  type="button"
                  onClick={() => toggle(item)}
                  aria-pressed={isDone}
                  aria-label={isDone ? `إلغاء إنجاز ${item.title}` : `تحديد ${item.title} كمنجز`}
                  className={cn(
                    "grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 transition-all active:scale-95",
                    isDone
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-transparent hover:border-accent",
                  )}
                >
                  <Check className={cn("h-5 w-5 transition-opacity", isDone ? "opacity-100" : "opacity-30")} aria-hidden="true" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={cn("font-semibold", isDone && "text-muted-foreground line-through decoration-accent/60")}>
                      {item.title}
                    </span>
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    {item.target ? (
                      <Badge variant="outline" className="border-accent/50 bg-accent/10 text-xs tabular-nums">
                        الهدف: {item.target} {item.targetUnit}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.subtitle}</p>
                </div>

                {item.link ? (
                  <Link
                    href={item.link}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent/10 hover:text-foreground"
                    aria-label={`فتح صفحة ${item.title}`}
                  >
                    فتح
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </>
            );

            if (item.kind === "dua") {
              return (
                <li key={item.id} className="animate-fade-in-up" style={{ animationDelay: `${60 + idx * 40}ms` }}>
                  <Card
                    className={cn(
                      "flex items-start gap-3 p-4 transition-colors",
                      isDone && "border-accent/40 bg-accent/5",
                    )}
                  >
                    {row}
                  </Card>
                  <Card className="mt-2 border-r-4 border-r-accent/60 p-4" aria-label={`نص ${item.title}`}>
                    <p className="quran-text text-center font-bold text-xl leading-loose" dir="rtl">
                      {plan.dua.text}
                    </p>
                    <div className="mt-3 flex justify-center">
                      <Badge variant="outline" className="border-accent/50 bg-accent/10 text-xs">
                        {plan.dua.reference}
                      </Badge>
                    </div>
                  </Card>
                </li>
              );
            }

            return (
              <li key={item.id} className="animate-fade-in-up" style={{ animationDelay: `${60 + idx * 40}ms` }}>
                <Card
                  className={cn(
                    "flex items-center gap-3 p-4 transition-colors",
                    isDone && "border-accent/40 bg-accent/5",
                  )}
                >
                  {row}
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Reset today */}
      <div className="flex justify-center">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
              <RotateCcw className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
              إعادة ضبط اليوم
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>إعادة ضبط ورد اليوم؟</AlertDialogTitle>
              <AlertDialogDescription>
                سيتم مسح جميع تحديدات اليوم فقط، مع إبقاء سجلّ الأيام السابقة وسلسلتك كما هما. لا يمكن التراجع.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleReset}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                نعم، أعِد الضبط
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
