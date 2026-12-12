"use client";

import { useMemo, useSyncExternalStore } from "react";
import { CalendarDays } from "lucide-react";

import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};

/**
 * HijriChip — التاريخ الهجري الحي في الهيدر.
 * umalqura عبر Intl المدمج — يُشتق أثناء الرندر (memo بمُعاملات ثابتة) ويُعرض
 * فقط بعد انقلاب بوابة `mounted` (نفس نمط daily-plan) — بلا أي setState داخل الأثر.
 */
export function HijriChip({ className }: { className?: string }) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const text = useMemo<string | null>(() => {
    try {
      const fmt = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "long",
        year: "numeric",
        weekday: "long",
      });
      return fmt.format(new Date());
    } catch {
      return null;
    }
  }, []);

  const visible = mounted ? text : null;

  if (!visible) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent-foreground dark:text-[#E3C888]",
        className
      )}
      suppressHydrationWarning
    >
      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
      {visible}
    </span>
  );
}
