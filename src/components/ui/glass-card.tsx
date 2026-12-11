import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * GlassCard — السطح القياسي للبطاقات في SDS-2.
 * زجاجية خفيفة تُبرز المحتوى فوق الخلفية، مع رفعة طفيفة عند التفاعل (اختيارية).
 */
interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** رفعة طفيفة + ظل عند المرور — للبطاقات القابلة للنقر */
  lift?: boolean;
  /** ظل ذهبي ناعم — للعناصر المميزة فقط (آية اليوم، الإنجازات) */
  glow?: boolean;
}

function GlassCard({ className, lift = false, glow = false, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass rounded-xl border border-border/60 shadow-sm",
        lift && "card-lift hover:shadow-md",
        glow && "shadow-glow-gold",
        className
      )}
      {...props}
    />
  );
}

export { GlassCard };
