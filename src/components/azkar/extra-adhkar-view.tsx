"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CalendarDays,
  Sparkles,
  CloudRain,
  MoonStar,
  BookOpen,
  Check,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { SectionTitle } from "@/components/ui/section-title";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { staggerStyle } from "@/lib/motion";
import { hapticTick, hapticSuccess } from "@/lib/haptics";
import type { DhikrItem, MiscAdhkarGroup } from "@/types/content";

const GROUP_ICONS: Record<string, ReactNode> = {
  friday: <CalendarDays className="h-6 w-6" aria-hidden="true" />,
  eid: <Sparkles className="h-6 w-6" aria-hidden="true" />,
  rain: <CloudRain className="h-6 w-6" aria-hidden="true" />,
  hilal: <MoonStar className="h-6 w-6" aria-hidden="true" />,
  khatm: <BookOpen className="h-6 w-6" aria-hidden="true" />,
};

interface ExtraAdhkarViewProps {
  group: MiscAdhkarGroup;
}

export function ExtraAdhkarView({ group }: ExtraAdhkarViewProps) {
  const items = group.items;

  // يُعاد تركيب المكوّن عند تغيّر المجموعة (key={group.id} في الصفحة) — فتبدأ العدّادات من الصفر
  const [counts, setCounts] = useState<Record<string, number>>({});

  const completedCount = useMemo(
    () => items.filter((item) => (counts[item.id] ?? 0) >= item.count).length,
    [items, counts]
  );
  const isGroupComplete = items.length > 0 && completedCount === items.length;
  const progress = items.length ? completedCount / items.length : 0;

  const handleIncrement = (item: DhikrItem) => {
    const current = counts[item.id] ?? 0;
    if (current >= item.count) return;
    hapticTick();
    const next = { ...counts, [item.id]: Math.min(current + 1, item.count) };
    setCounts(next);
    /* الاحتفال لحظة إتمام المجموعة كاملة */
    if (items.every((it) => (next[it.id] ?? 0) >= it.count)) {
      hapticSuccess();
      toast.success("تم إتمام المجموعة — تقبّل الله منك");
    }
  };

  const handleResetItem = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  };

  const handleResetAll = () => {
    setCounts({});
  };

  return (
    <div className="animate-fade-in-up space-y-6 pb-10">
      <PageHeader
        icon={
          GROUP_ICONS[group.id] ?? (
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          )
        }
        title={group.title}
        subtitle={group.description}
        actions={
          <Button asChild variant="outline" className="pressable h-11 px-4">
            <Link href="/adhkar">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              كل الأقسام
            </Link>
          </Button>
        }
      />

      {/* تقدّم المجموعة — أو بطاقة الإتمام */}
      <SectionTitle
        title="تقدّم المجموعة"
        subtitle={`المصدر: ${group.source}`}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetAll}
            className="pressable h-9 text-muted-foreground"
            aria-label="إعادة ضبط تقدّم المجموعة"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            إعادة الكل
          </Button>
        }
      />

      {isGroupComplete ? (
        <EmptyState
          icon={<CheckCircle2 className="h-7 w-7" aria-hidden="true" />}
          title="تم إتمام المجموعة"
          description={`تقبّل الله منك — أتممت ${items.length} ذكرًا من ${group.title} بأدواتها الثابتة.`}
          action={
            <Button onClick={handleResetAll} variant="outline" className="pressable h-11 px-5">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              ابدأ من جديد
            </Button>
          }
          className="border-emerald-600/40 bg-emerald-600/5"
        />
      ) : (
        <GlassCard className="p-5">
          <div className="flex items-center gap-4">
            <ProgressRing
              progress={progress}
              size={72}
              strokeWidth={7}
              centerLabel={
                <span className="text-sm font-bold tabular-nums">
                  {completedCount}
                  <span className="text-muted-foreground">/{items.length}</span>
                </span>
              }
            />
            <div className="flex-1 space-y-2">
              <Progress value={progress * 100} className="h-2" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                أتممت{" "}
                <span className="font-bold tabular-nums text-foreground">
                  {completedCount}
                </span>{" "}
                من{" "}
                <span className="font-bold tabular-nums text-foreground">
                  {items.length}
                </span>{" "}
                ذكرًا — اضغط على عدّاد كل ذكر لتسجيل تكراره.
              </p>
            </div>
          </div>
        </GlassCard>
      )}

      {/* بطاقات الأذكار */}
      <SectionTitle title="الأذكار" subtitle="اضغط العدّاد لتسجيل كل تكرار — واملأ العدد المطلوب" />
      <div className="space-y-3">
        {items.map((item, idx) => {
          const current = counts[item.id] ?? 0;
          const isDone = current >= item.count;
          return (
            <GlassCard
              key={item.id}
              style={staggerStyle(idx)}
              className={cn(
                "animate-pop-in p-5",
                isDone && "border-emerald-600/40"
              )}
            >
              <div className="flex items-start gap-3">
                {/* نص الذكر */}
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-base leading-relaxed sm:text-lg",
                      isDone ? "text-emerald-700 dark:text-emerald-400" : "text-foreground"
                    )}
                  >
                    {item.text}
                  </p>
                  {item.textNote ? (
                    <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs italic leading-relaxed text-amber-700 dark:text-amber-400">
                      {item.textNote}
                    </p>
                  ) : null}
                </div>

                {/* عدّاد التكرار + إعادة */}
                <div className="flex shrink-0 flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleIncrement(item)}
                    aria-disabled={isDone}
                    aria-label={
                      isDone
                        ? `تم إتمام ذكر: ${item.text.slice(0, 30)}`
                        : `سجّل تكرارًا للذكر: ${item.text.slice(0, 30)} — ${current} من ${item.count}`
                    }
                    className={cn(
                      "pressable flex h-11 min-w-[76px] flex-col items-center justify-center rounded-xl border px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      isDone
                        ? "border-transparent bg-emerald-600 text-primary-foreground shadow-sm"
                        : "gradient-brand border-transparent text-primary-foreground shadow-glow-primary"
                    )}
                  >
                    {isDone ? (
                      <span className="flex items-center gap-1 text-xs font-bold">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        تم
                      </span>
                    ) : (
                      <>
                        <span className="text-lg font-extrabold leading-none tabular-nums">
                          {current}
                        </span>
                        <span className="text-[10px] leading-none opacity-80">
                          من {item.count}
                        </span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetItem(item.id)}
                    aria-label={`إعادة ذكر: ${item.text.slice(0, 30)}`}
                    className="pressable flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* السند */}
              <div className="mt-3 flex items-center gap-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="leading-relaxed">{item.reference}</span>
              </div>

              {/* الفضل */}
              {item.virtue ? (
                <p className="mt-2 flex items-start gap-1.5 text-xs italic leading-relaxed text-muted-foreground">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>{item.virtue}</span>
                </p>
              ) : null}
            </GlassCard>
          );
        })}
      </div>

      {/* ملاحظة العدّ */}
      <Badge variant="outline" className="mx-auto flex h-auto w-fit max-w-full justify-center px-4 py-2 text-[11px] font-normal leading-relaxed">
        العدّاد للتثبيت والانضباط فقط — والنية وقصد القلب أساسُ الذكر
      </Badge>
    </div>
  );
}
