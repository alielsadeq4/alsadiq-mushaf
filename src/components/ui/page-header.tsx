import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * PageHeader — رأس الصفحة القياسي: أيقونة داخل ميدالية ذهبية + عنوان + وصف.
 * كل صفحة تبدأ به لتوحيد الإيقاع البصري من أول سطر.
 */
interface PageHeaderProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  /** محاذاة يمين (افتراضي RTL) أو وسط */
  align?: "start" | "center";
  actions?: React.ReactNode;
  className?: string;
}

function PageHeader({ icon, title, subtitle, align = "start", actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "animate-fade-in-up mb-6 flex flex-col gap-4 sm:flex-row sm:items-center",
        align === "center" ? "items-center text-center sm:flex-col" : "sm:justify-between",
        className
      )}
    >
      <div className={cn("flex items-center gap-3", align === "center" && "flex-col gap-2")}>
        {icon ? (
          <div
            className="gradient-brand flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-primary-foreground shadow-glow-primary"
            aria-hidden="true"
          >
            {icon}
          </div>
        ) : null}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          {subtitle ? (
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export { PageHeader };
