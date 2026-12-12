/**
 * Zخارفات جاهزة للاستخدام — هوية «السكينة الروحانية» (زمردي × ذهبي × عاجي)
 * - SVG inline بالكامل، بلا أي مكتبات خارجية.
 * - آمنة لـ RTL (تصميم متماثل) وتعمل في مكوّنات الخادم والعميل.
 * - الألوان تتبع رموز globals.css (var(--gold) / tokens) فتتجدد مع الهوية تلقائيًا.
 */

import { cn } from "@/lib/utils";

/* ============================================================
   ArabesqueDivider — فاصل أفقي بنقش أرابيسك رفيع بلون ذهبي شفاف
   ============================================================ */
export function ArabesqueDivider({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 32"
      fill="none"
      role="presentation"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={cn("h-7 w-full text-gold", className)}
    >
      <defs>
        <linearGradient id="arabesque-grad-l" x1="0" y1="16" x2="172" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--gold)" stopOpacity="0" />
          <stop offset="0.55" stopColor="var(--gold)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="arabesque-grad-r" x1="400" y1="16" x2="228" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--gold)" stopOpacity="0" />
          <stop offset="0.55" stopColor="var(--gold)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* الخيطان الجانبيان المتلاشيان نحو الأطراف */}
      <line x1="4" y1="16" x2="172" y2="16" stroke="url(#arabesque-grad-l)" strokeWidth="1" />
      <line x1="228" y1="16" x2="396" y2="16" stroke="url(#arabesque-grad-r)" strokeWidth="1" />

      {/* ماسة صغيرة على كل خيط (تقطيع زخرفي) */}
      <rect x="178" y="12" width="8" height="8" transform="rotate(45 182 16)" fill="var(--gold)" opacity="0.55" />
      <rect x="214" y="12" width="8" height="8" transform="rotate(45 218 16)" fill="var(--gold)" opacity="0.55" />

      {/* لمسة أرابيسك رفيع: شبحات نباتية صغيرة تنبثق من الخيط */}
      <path d="M162 16 q -8 -7 -17 -6 q 6 5 17 6" stroke="var(--gold)" strokeWidth="0.8" opacity="0.45" />
      <path d="M238 16 q 8 -7 17 -6 q -6 5 -17 6" stroke="var(--gold)" strokeWidth="0.8" opacity="0.45" />
      <path d="M162 16 q -8 7 -17 6 q 6 -5 17 -6" stroke="var(--gold)" strokeWidth="0.8" opacity="0.45" />
      <path d="M238 16 q 8 7 17 6 q -6 -5 -17 -6" stroke="var(--gold)" strokeWidth="0.8" opacity="0.45" />

      {/* نجمة ثمانية مركزية: مربعان متداخلان + نقطة عاجية */}
      <rect x="190" y="6" width="20" height="20" stroke="var(--gold)" strokeWidth="1.1" opacity="0.9" />
      <rect x="190" y="6" width="20" height="20" transform="rotate(45 200 16)" stroke="var(--gold)" strokeWidth="1.1" opacity="0.9" />
      <circle cx="200" cy="16" r="2.4" fill="var(--gold)" opacity="0.9" />
    </svg>
  );
}

/* ============================================================
   BismillahOrnament — البسملة بخط أميري داخل إطار زخرفي ناعم
   مع نجمة ثمانية خلفية خفيفة. موجه لبطاقة افتتاحية (يضيفها فريق الدمج).
   ============================================================ */
export function BismillahOrnament({ className }: { className?: string }) {
  return (
    <div
      dir="rtl"
      className={cn(
        "relative isolate flex flex-col items-center gap-4 overflow-hidden rounded-[1.75rem] border border-gold/35 bg-card/70 px-6 py-9 text-center",
        className,
      )}
    >
      {/* نجمة ثمانية خلفية خفيفة جدًا */}
      <svg
        viewBox="0 0 100 100"
        fill="currentColor"
        role="presentation"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-auto h-40 w-40 text-gold opacity-[0.07]"
      >
        <rect x="26" y="26" width="48" height="48" />
        <rect x="26" y="26" width="48" height="48" transform="rotate(45 50 50)" />
      </svg>

      {/* ماسات إطار صغيرة أعلى وأسفل (تكسر الحد بأناقة) */}
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-gold/60 bg-background"
      />
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rotate-45 border border-gold/60 bg-background"
      />

      <p
        lang="ar"
        dir="rtl"
        className="font-quran relative text-2xl leading-[2] text-primary sm:text-3xl"
      >
        بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ
      </p>

      <ArabesqueDivider className="relative w-44 opacity-80 sm:w-56" />
    </div>
  );
}
