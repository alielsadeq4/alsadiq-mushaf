import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * SectionTitle — عنوان قسم داخل الصفحة مع فاصل ذهبي ناعم، وإجراء اختياري على الطرف.
 */
interface SectionTitleProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

function SectionTitle({ title, subtitle, action, className }: SectionTitleProps) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-3", className)}>
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
          <span className="gradient-gold h-5 w-1 rounded-full" aria-hidden="true" />
          {title}
        </h2>
        {subtitle ? <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export { SectionTitle };
