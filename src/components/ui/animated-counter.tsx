"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * AnimatedCounter — رقم ينبض بهدوء عند تغيّر قيمته (بصمة العدّ في السبحة والإحصاءات).
 * CSS فقط: إعادة تركيب العقدة تعيد تشغيل الأنيميشن بلا أي مكتبة.
 */
interface AnimatedCounterProps {
  value: number | string;
  className?: string;
  /** مقياس النبضة */
  size?: "sm" | "md" | "lg";
}

const SIZES = { sm: "text-sm", md: "text-xl", lg: "text-3xl" } as const;

function AnimatedCounter({ value, className, size = "md" }: AnimatedCounterProps) {
  const [bumpKey, setBumpKey] = React.useState(0);
  const prev = React.useRef(value);

  React.useEffect(() => {
    if (prev.current !== value) {
      prev.current = value;
      setBumpKey((k) => k + 1);
    }
  }, [value]);

  return (
    <span
      key={bumpKey}
      className={cn("animate-scale-in inline-block font-extrabold tabular-nums", SIZES[size], className)}
    >
      {value}
    </span>
  );
}

export { AnimatedCounter };
