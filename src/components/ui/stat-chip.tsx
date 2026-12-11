import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * StatChip — رقم + تسمية داخل شارة هادئة، للإحصاءات السريعة.
 */
interface StatChipProps {
  value: React.ReactNode;
  label: string;
  icon?: React.ReactNode;
  tone?: "default" | "gold" | "primary";
  className?: string;
}

const TONES = {
  default: "bg-card/70 border-border/60 text-foreground",
  gold: "bg-accent/10 border-accent/40 text-accent-foreground dark:text-[#E3C888]",
  primary: "bg-primary/10 border-primary/30 text-primary dark:text-[#E3C888]",
} as const;

function StatChip({ value, label, icon, tone = "default", className }: StatChipProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border px-3 py-2 backdrop-blur-sm",
        TONES[tone],
        className
      )}
    >
      {icon ? <span className="opacity-80">{icon}</span> : null}
      <div className="leading-tight">
        <p className="text-lg font-extrabold">{value}</p>
        <p className="text-[11px] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export { StatChip };
