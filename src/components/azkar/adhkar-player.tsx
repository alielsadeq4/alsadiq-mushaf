"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Sunrise, Moon, Play, Pause, RotateCcw, ChevronRight, ChevronLeft, Check, Volume2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { MORNING_ADHKAR, EVENING_ADHKAR } from "@/data/adhkar";
import type { AdhkarSet, DhikrItem } from "@/types/content";
import { cn } from "@/lib/utils";

interface AdhkarPlayerState {
  currentIndex: number;
  currentCount: number;
  isPlaying: boolean;
}

/* ---------- SDS-2 shared primitives (adhkar family) ---------- */

/** GlassCard — بطاقة زجاجية موحّدة لعائلة الأذكار */
export function GlassCard({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-border/60 glass shadow-sm",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** ProgressRing — حلقة تقدم ذهبية صغيرة (sm) */
function ProgressRing({ value, className }: { value: number; className?: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <svg
      viewBox="0 0 44 44"
      className={cn("h-11 w-11 -rotate-90 flex-shrink-0", className)}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="نسبة الإنجاز"
    >
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--muted)" strokeWidth="4" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        stroke="var(--ring)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped / 100)}
        className="transition-[stroke-dashoffset] duration-500 ease-out"
      />
    </svg>
  );
}

/** لون العدّاد حسب ثيم المجموعة — تظليل هادئ داخل الهوية */
const COUNTER_COLOR: Record<"amber" | "indigo" | "burgundy", string> = {
  amber: "text-amber-700 dark:text-amber-300",
  indigo: "text-indigo-700 dark:text-indigo-300",
  burgundy: "text-burgundy dark:text-gold",
};

/** لافتة صفحة موحّدة للعائلة (صباح/مساء/بعد الصلاة/متنوعة) */
export function FamilyPageHeader({
  icon,
  label,
  title,
  description,
  source,
  itemCount,
  verse,
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  description?: string;
  source: string;
  itemCount: number;
  /** نص قرآني اختياري يُعرض بخط Amiri داخل اللافتة */
  verse?: React.ReactNode;
}) {
  return (
    <header className="rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-cream p-6 relative overflow-hidden shadow-md">
      <div className="absolute inset-0 pattern-arabesque opacity-20" aria-hidden="true" />
      <div className="absolute -top-10 -left-10 h-40 w-40 rounded-full bg-gold/10 blur-2xl" aria-hidden="true" />
      <div className="relative z-10">
        <Badge
          variant="secondary"
          className="bg-gold/15 text-gold border border-gold/30 mb-3"
        >
          {icon}
          {label}
        </Badge>
        <h1 className="text-3xl font-bold mb-2">{title}</h1>
        {verse && (
          <p className="quran-text text-lg md:text-xl text-cream/90 max-w-2xl leading-relaxed mt-1">
            {verse}
          </p>
        )}
        {description && (
          <p className="text-cream/80 text-sm max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
        <p className="text-cream/60 text-xs mt-3 flex items-center gap-2 flex-wrap">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
          {itemCount} ذكرًا موثقًا
          <span aria-hidden="true">•</span>
          المصدر: {source}
        </p>
      </div>
    </header>
  );
}

/** زر «إعادة من البداية» — مُعرَّف خارج الرندر (static-components: لا مكونات داخل مكون) */
function ResetButton({
  onClick,
  confirmReset,
  full = true,
}: {
  onClick: () => void;
  confirmReset: boolean;
  full?: boolean;
}) {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      className={cn(
        "text-muted-foreground hover:text-foreground rounded-xl",
        full && "w-full",
        confirmReset &&
          "text-destructive hover:text-destructive bg-destructive/10 hover:bg-destructive/15"
      )}
      aria-label={confirmReset ? "تأكيد الإعادة من البداية" : "إعادة من البداية"}
    >
      <RotateCcw className={cn("h-4 w-4", confirmReset && "animate-spin")} />
      {confirmReset ? "اضغط مرة أخرى للتأكيد" : "إعادة من البداية"}
    </Button>
  );
}

export function AdhkarPlayer({
  adhkarSet,
  themeColor = "amber",
}: {
  adhkarSet: AdhkarSet;
  themeColor?: "amber" | "indigo" | "burgundy";
}) {
  const [state, setState] = useState<AdhkarPlayerState>({
    currentIndex: 0,
    currentCount: 0,
    isPlaying: false,
  });
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [confirmReset, setConfirmReset] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const items = adhkarSet.items;
  const currentItem = items[state.currentIndex];
  const isComplete = state.currentIndex >= items.length;

  // Reset state when adhkar set changes — يُضبط أثناء الرندر بنمط prev-key
  // الشرطي (نمط React المعتمد «اضبط الحالة عند تغيّر prop») بدل useEffect
  // متزامن؛ القيم الابتدائية مطابقة لقيم التصفير فلا فرق عند الجبل الأول.
  const [prevSetId, setPrevSetId] = useState(adhkarSet.id);
  if (prevSetId !== adhkarSet.id) {
    setPrevSetId(adhkarSet.id);
    setState({ currentIndex: 0, currentCount: 0, isPlaying: false });
    setCompleted(new Set());
  }

  // Auto-advance when count reached (if playing)
  useEffect(() => {
    if (!state.isPlaying || !currentItem) return;
    if (state.currentCount >= currentItem.count) {
      // Mark complete — داخل ردّ rAF وليس في جسم الأثر المتزامن
      // (بلا إلغاء في التنظيف: الفهرس المتأخر بلغ عدّه فعلًا فإضافته صحيحة دائمًا)
      requestAnimationFrame(() => {
        setCompleted((prev) => new Set(prev).add(state.currentIndex));
      });
      // Move to next after a brief delay
      const timer = setTimeout(() => {
        setState((prev) => ({
          currentIndex: prev.currentIndex + 1,
          currentCount: 0,
          isPlaying: true,
        }));
      }, 800);
      return () => clearTimeout(timer);
    }
    // Auto-increment when playing (simulating audio playback pace)
    const interval = setInterval(() => {
      setState((prev) => ({
        ...prev,
        currentCount: prev.currentCount + 1,
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, [state.isPlaying, state.currentCount, currentItem, state.currentIndex]);

  const handleIncrement = useCallback(() => {
    if (!currentItem) return;
    if (state.currentCount >= currentItem.count - 1) {
      // Last tap — mark complete and move next
      setCompleted((prev) => new Set(prev).add(state.currentIndex));
      setState((prev) => ({
        currentIndex: prev.currentIndex + 1,
        currentCount: 0,
        isPlaying: false,
      }));
    } else {
      setState((prev) => ({ ...prev, currentCount: prev.currentCount + 1 }));
    }
  }, [currentItem, state.currentCount, state.currentIndex]);

  const handlePrev = () => {
    setState((prev) => ({
      currentIndex: Math.max(0, prev.currentIndex - 1),
      currentCount: 0,
      isPlaying: false,
    }));
  };

  const handleNext = () => {
    setState((prev) => ({
      currentIndex: Math.min(items.length, prev.currentIndex + 1),
      currentCount: 0,
      isPlaying: false,
    }));
  };

  const handleReset = () => {
    setState({ currentIndex: 0, currentCount: 0, isPlaying: false });
    setCompleted(new Set());
  };

  const togglePlay = () => {
    setState((prev) => ({ ...prev, isPlaying: !prev.isPlaying }));
  };

  // إعادة من البداية — بخطوة تأكيد
  const requestReset = () => {
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    if (confirmReset) {
      handleReset();
      setConfirmReset(false);
    } else {
      setConfirmReset(true);
      confirmTimer.current = setTimeout(() => setConfirmReset(false), 3000);
    }
  };

  const doneCount = completed.size;
  const overallProgress = (state.currentIndex / items.length) * 100;

  if (isComplete) {
    return (
      <GlassCard className="p-8 text-center animate-fade-in-up" style={{ animationDelay: "0ms", animationFillMode: "both" }}>
        <div className="mx-auto h-16 w-16 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center mb-4">
          <Check className="h-8 w-8 text-gold" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-bold mb-2">أتممت الأذكار</h2>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          تقبل الله منك — تم إكمال {items.length} ذكر من {adhkarSet.title}
        </p>
        <div className="max-w-xs mx-auto">
          <ResetButton onClick={requestReset} confirmReset={confirmReset} />
        </div>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-4">
      {/* Keyframes المحلية — لا تعديل على globals.css */}
      <style>{`
        @keyframes counterPop {
          0% { transform: scale(1.18); opacity: 0.4; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      {/* Header: collection title + item count + auto-advance switch + ProgressRing */}
      <GlassCard
        className="p-4 flex items-center gap-4 animate-fade-in-up"
        style={{ animationDelay: "0ms", animationFillMode: "both" }}
      >
        <div className="relative flex items-center justify-center">
          <ProgressRing value={overallProgress} />
          <span className="absolute text-[9px] font-bold tabular-nums text-foreground pointer-events-none">
            {Math.round(overallProgress)}٪
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate">{adhkarSet.title}</p>
          <p className="text-xs font-semibold mt-0.5 tabular-nums">
            الذكر {Math.min(state.currentIndex + 1, items.length)} من {items.length}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
            {items.length} بندًا • {adhkarSet.source}
          </p>
        </div>
        <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
          <label
            htmlFor={`auto-advance-${adhkarSet.id}`}
            className="text-[10px] font-medium text-muted-foreground"
          >
            تلقائي
          </label>
          <Switch
            id={`auto-advance-${adhkarSet.id}`}
            checked={state.isPlaying}
            onCheckedChange={togglePlay}
            aria-label="التقدم التلقائي بين الأذكار"
            className="rtl:[&_[data-slot=switch-thumb][data-state=checked]]:-translate-x-[calc(100%-2px)]"
          />
        </div>
      </GlassCard>

      {/* Main dhikr card — GlassCard */}
      <GlassCard
        className="p-6 overflow-hidden animate-fade-in-up"
        style={{ animationDelay: "60ms", animationFillMode: "both" }}
      >
        <div className="absolute inset-0 pattern-arabesque opacity-[0.06] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 inset-x-8 h-px bg-gradient-to-l from-transparent via-gold/60 to-transparent" aria-hidden="true" />
        <div className="relative z-10 space-y-4">
          {/* Reference + status */}
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline" className="text-[10px] rounded-full border-border/70">
              {currentItem.reference}
            </Badge>
            {completed.has(state.currentIndex) ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 border border-gold/40 text-primary dark:text-gold px-2.5 py-0.5 text-[10px] font-bold">
                <Check className="h-3 w-3" aria-hidden="true" />
                تم
              </span>
            ) : (
              <Badge variant="secondary" className="text-[10px] rounded-full">
                قيد التلاوة
              </Badge>
            )}
          </div>

          {/* Dhikr text */}
          <div className="min-h-32 flex items-center justify-center">
            <p className="quran-text text-xl md:text-2xl leading-relaxed text-center">
              {currentItem.text}
            </p>
          </div>

          {/* Guided note (عمل لا ذكرٌ منطوق) */}
          {currentItem.textNote && (
            <p className="text-xs text-amber-700 dark:text-amber-300 text-center italic border border-amber-500/30 rounded-xl px-3 py-2 bg-amber-500/5 leading-relaxed">
              {currentItem.textNote}
            </p>
          )}

          {/* Virtue */}
          {currentItem.virtue && (
            <p className="text-xs text-muted-foreground text-center italic border-t border-border/60 pt-3 leading-relaxed flex items-center justify-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-gold flex-shrink-0" aria-hidden="true" />
              {currentItem.virtue}
            </p>
          )}

          {/* Counter */}
          <div className="flex items-center justify-center gap-3 pt-1">
            <span
              key={state.currentCount}
              className={cn(
                "inline-block text-4xl font-bold tabular-nums animate-[counterPop_.25s_ease-out]",
                COUNTER_COLOR[themeColor]
              )}
            >
              {state.currentCount}
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">
              / {currentItem.count}
            </span>
          </div>

          {/* Progress bar for current dhikr */}
          <Progress
            value={(state.currentCount / currentItem.count) * 100}
            className="h-1.5 max-w-xs mx-auto"
            aria-label={`تقدم الذكر الحالي: ${state.currentCount} من ${currentItem.count}`}
          />

          {/* Controls — icon row (360px-safe) */}
          <div className="flex items-center justify-center gap-2 pt-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrev}
              disabled={state.currentIndex === 0}
              className="h-11 w-11 rounded-xl"
              aria-label="الذكر السابق"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={togglePlay}
              className="h-12 w-12 rounded-full border-gold/40 text-gold hover:bg-gold/10 hover:text-gold"
              aria-label={state.isPlaying ? "إيقاف التشغيل التلقائي" : "تشغيل تلقائي"}
            >
              {state.isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNext}
              className="h-11 w-11 rounded-xl"
              aria-label="الذكر التالي"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </div>
          <Button
            size="lg"
            onClick={handleIncrement}
            className="h-16 w-full rounded-2xl bg-gradient-to-br from-burgundy to-[#8C1626] hover:from-[#7C1420] hover:to-[#9C1B2E] text-cream shadow-lg shadow-burgundy/30 active:scale-[0.97] transition-transform font-bold"
            aria-label={`اضغط للعدّ — ${state.currentCount + 1} من ${currentItem.count}`}
          >
            <Volume2 className="h-5 w-5 ml-2" aria-hidden="true" />
            اضغط للعدّ
          </Button>

          <p className="text-[10px] text-center text-muted-foreground mt-1 leading-relaxed">
            اضغط على زر «اضغط للعدّ» لكل تكرار، أو فعّل التقدم التلقائي من الأعلى
          </p>
        </div>
      </GlassCard>

      {/* All items list */}
      <GlassCard
        className="p-4 animate-fade-in-up"
        style={{ animationDelay: "120ms", animationFillMode: "both" }}
      >
        <h3 className="font-semibold mb-3 text-sm flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
          قائمة الأذكار
          <span className="text-[10px] font-normal text-muted-foreground tabular-nums">
            ({doneCount} تم)
          </span>
        </h3>
        <div className="space-y-1.5 max-h-72 overflow-y-auto pl-1">
          {items.map((item, idx) => {
            const isActive = idx === state.currentIndex;
            const isDone = completed.has(idx) || idx < state.currentIndex;
            return (
              <button
                key={item.id}
                onClick={() => setState({ currentIndex: idx, currentCount: 0, isPlaying: false })}
                aria-label={`الانتقال إلى الذكر ${idx + 1}`}
                aria-current={isActive || undefined}
                className={cn(
                  "w-full flex items-center gap-3 p-2 pl-3 rounded-xl text-right transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring",
                  isActive
                    ? "bg-primary/10 text-primary ring-1 ring-primary/30"
                    : "hover:bg-muted/50"
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold flex-shrink-0 tabular-nums",
                    isDone
                      ? "bg-gold/20 text-primary dark:text-gold border border-gold/40"
                      : isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                </span>
                <span className="text-xs truncate flex-1 leading-relaxed">
                  {item.text.slice(0, 60)}...
                </span>
                {/* Counter chip h-11 — pressable with completion state «تم» gold */}
                <span
                  className={cn(
                    "inline-flex h-11 min-w-[2.75rem] px-3 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums flex-shrink-0 transition-colors",
                    isDone
                      ? "bg-gold/15 border-gold/40 text-primary dark:text-gold"
                      : isActive
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card/60 border-border/70 text-muted-foreground"
                  )}
                >
                  {isDone ? "تم" : `× ${item.count}`}
                </span>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Reset with confirm */}
      <div className="animate-fade-in-up" style={{ animationDelay: "180ms", animationFillMode: "both" }}>
        <ResetButton onClick={requestReset} confirmReset={confirmReset} />
      </div>
    </div>
  );
}

// Page wrapper components
export function MorningAdhkarPage() {
  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <FamilyPageHeader
        icon={<Sunrise className="h-3 w-3 ml-1" aria-hidden="true" />}
        label="أذكار الصباح"
        title="أذكار الصباح"
        description={MORNING_ADHKAR.description}
        source={MORNING_ADHKAR.source}
        itemCount={MORNING_ADHKAR.items.length}
      />
      <AdhkarPlayer adhkarSet={MORNING_ADHKAR} themeColor="amber" />
    </div>
  );
}

export function EveningAdhkarPage() {
  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <FamilyPageHeader
        icon={<Moon className="h-3 w-3 ml-1" aria-hidden="true" />}
        label="أذكار المساء"
        title="أذكار المساء"
        description={EVENING_ADHKAR.description}
        source={EVENING_ADHKAR.source}
        itemCount={EVENING_ADHKAR.items.length}
      />
      <AdhkarPlayer adhkarSet={EVENING_ADHKAR} themeColor="indigo" />
    </div>
  );
}
