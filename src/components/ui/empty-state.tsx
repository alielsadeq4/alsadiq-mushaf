import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * EmptyState — الحالة الفارغة القياسية: أيقونة هادئة + عنوان + دعوة لفعل واحد واضح.
 * كل قائمة/فلتر فارغ يعرضها — لا يبقى المستخدم أبدًا أمام صفحة صامتة.
 */
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "animate-pop-in flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-card/40 px-6 py-12 text-center",
        className
      )}
    >
      {icon ? (
        <div
          className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 text-accent"
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <div>
        <p className="font-bold">{title}</p>
        {description ? (
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export { EmptyState };
