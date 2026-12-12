"use client";

import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * HijriChip — التاريخ الهجري الحي في الهيدر.
 * umalqura عبر Intl المدمج — بلا أي API وبلا فروقات ترطيب (يُعرض بعد التركيب).
 */
export function HijriChip({ className }: { className?: string }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    try {
      const fmt = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "long",
        year: "numeric",
        weekday: "long",
      });
      setText(fmt.format(new Date()));
    } catch {
      setText(null);
    }
  }, []);

  if (!text) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent-foreground dark:text-[#E3C888]",
        className
      )}
      suppressHydrationWarning
    >
      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
      {text}
    </span>
  );
}
