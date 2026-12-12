import { cn } from "@/lib/utils";

/**
 * ProgressRing — حلقة تقدم دائرية قياسية (SVG خالص، بلا مكتبات).
 * تُستخدم للختمة والأهداف والعدّ — بديل بصري فخم لأشرطة التقدم الطولية.
 */
interface ProgressRingProps {
  /** 0..1 */
  progress: number;
  size?: number;
  strokeWidth?: number;
  /** نص الوسط (مثل نسبة مئوية أو رقم) */
  centerLabel?: React.ReactNode;
  className?: string;
  /** لون التقدم — افتراضي ذهبي العلامة */
  color?: string;
  /** تتبع خلفي */
  trackColor?: string;
}

function ProgressRing({
  progress,
  size = 96,
  strokeWidth = 8,
  centerLabel,
  className,
  color = "var(--gold)",
  trackColor = "color-mix(in srgb, var(--muted-foreground) 20%, transparent)",
}: ProgressRingProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="progressbar"
        aria-valuenow={Math.round(clamped * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      {centerLabel ? (
        <div className="absolute inset-0 flex items-center justify-center text-center">
          {centerLabel}
        </div>
      ) : null}
    </div>
  );
}

export { ProgressRing };
