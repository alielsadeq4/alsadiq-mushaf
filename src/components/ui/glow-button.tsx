import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * GlowButton — الزر البطولي في SDS-2.
 * تدرج العلامة + توهج ناعم + بصمة لمسية (pressable) — للأفعال الأساسية فقط
 * (تشغيل، فتح، إتمام)؛ الأفعال الثانوية تبقى Button من shadcn.
 */
type GlowVariant = "primary" | "gold" | "ghost" | "success";
type GlowSize = "sm" | "md" | "lg";

interface GlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GlowVariant;
  size?: GlowSize;
}

const VARIANTS: Record<GlowVariant, string> = {
  primary: "gradient-brand text-primary-foreground shadow-glow-primary",
  gold: "gradient-gold text-[#1A1418] shadow-glow-gold",
  ghost:
    "bg-card/70 border border-border text-foreground hover:bg-accent/10 hover:border-accent/50",
  success: "bg-[#2D5016] text-white dark:bg-[#4A6B2A] shadow-sm",
};

const SIZES: Record<GlowSize, string> = {
  sm: "h-9 px-3 text-xs rounded-lg gap-1.5",
  md: "h-11 px-5 text-sm rounded-xl gap-2",
  lg: "h-14 px-7 text-base rounded-2xl gap-2.5",
};

function GlowButton({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: GlowButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "pressable inline-flex select-none items-center justify-center font-semibold",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        "disabled:pointer-events-none disabled:opacity-50",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    />
  );
}

export { GlowButton };
