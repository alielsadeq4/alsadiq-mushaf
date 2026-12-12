import { Flame } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * StreakBadge — شارة سلسلة الأيام المتتالية (أيقونة اللهب + العدد + تسمية).
 * مكوّن قابل لإعادة الاستخدام في أي شاشة تتبع (الحفظ، الاستماع، الختمة).
 * الحالة "النشطة" (>= 7 أيام) تتوهج ذهبيًا.
 */
interface StreakBadgeProps {
  /** عدد الأيام المتتالية الحالي */
  current: number;
  /** اختياري: أطول سلسلة — تظهر في التسمية */
  best?: number;
  /** تسمية بديلة (الافتراضي "أيام متتالية" أو "الأفضل: N" عند تمرير best) */
  label?: string;
  className?: string;
}

function StreakBadge({ current, best, label, className }: StreakBadgeProps) {
  const active = current >= 7;
  const defaultLabel = best != null ? `الأفضل: ${best}` : "أيام متتالية";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 leading-none",
        active
          ? "border-accent/50 bg-accent/10 text-accent-foreground dark:text-[#E3C888] shadow-sm"
          : "border-border/60 bg-card/70 text-foreground",
        className
      )}
      aria-label={`سلسلة ${current} ${current === 1 ? "يوم" : "أيام"} متتالية`}
    >
      <Flame
        className={cn("h-4 w-4 shrink-0", active ? "text-accent" : "text-muted-foreground")}
        aria-hidden="true"
      />
      <span className="text-sm font-extrabold tabular-nums">{current}</span>
      <span className="text-[11px] font-medium text-muted-foreground">{label ?? defaultLabel}</span>
    </span>
  );
}

export { StreakBadge };
