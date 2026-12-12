"use client";

import { useState } from "react";
import {
  HelpCircle,
  Copy,
  Check,
  Info,
  Compass,
  ListChecks,
  BookOpen,
  Quote,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  JABIR_HADITH,
  ISTIKHARA_DUA,
  DUA_SOURCE,
  DUA_SECTIONS,
  ISTIKHARA_STEPS,
  ISTIKHARA_GUIDANCE,
  SCHOLARS_NOTE,
} from "@/data/istikhara";
import { toast } from "sonner";

function hapticSuccess() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(35);
}

function PageHeader() {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground p-6 relative overflow-hidden">
      <div className="absolute inset-0 pattern-arabesque opacity-20" />
      <div className="relative z-10">
        <Badge variant="secondary" className="bg-primary-foreground/20 text-primary-foreground border-0 mb-2">
          <HelpCircle className="h-3 w-3 ml-1" />
          دليل الاستخارة
        </Badge>
        <h1 className="text-3xl font-bold mb-2">الاستخارة</h1>
        <p className="text-primary-foreground/80 text-sm">
          خطوات ودعاء ومرشد عملي
        </p>
        <p className="text-primary-foreground/60 text-xs mt-2">
          كما علّمها النبي ﷺ — من حديث جابر رضي الله عنهما في الصحيح
        </p>
      </div>
    </div>
  );
}

export default function IstikharaPage() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    hapticSuccess();
    try {
      await navigator.clipboard.writeText(ISTIKHARA_DUA);
      setCopied(true);
      toast.success("تم نسخ دعاء الاستخارة كاملًا");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذر النسخ — انسخ النص يدويًا");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <PageHeader />

      {/* حديث جابر */}
      <Card className="p-4 border-gold/25 bg-gold/5">
        <p className="text-sm leading-relaxed">
          <Quote className="mb-1 inline h-4 w-4 text-gold" />
          <span className="quran-text text-base leading-loose"> {JABIR_HADITH.text}</span>
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{JABIR_HADITH.source}</p>
      </Card>

      {/* الخطوات المرقمة */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <ListChecks className="h-4 w-4 text-gold" />
          خطوات صلاة الاستخارة
        </h2>
        {ISTIKHARA_STEPS.map((step, i) => (
          <Card
            key={step.id}
            className="p-4 animate-fade-in-up"
            style={{ animationDelay: `${Math.min(i * 70, 350)}ms`, animationFillMode: "backwards" }}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-gold/60 bg-gold/10 text-sm font-bold text-amber-800 dark:text-gold tabular-nums">
                {step.order}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <h3 className="text-sm font-bold">{step.title}</h3>
                  <Badge variant="outline" className="text-[10px] text-muted-foreground">
                    {step.reference}
                  </Badge>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            </div>
          </Card>
        ))}
      </section>

      {/* الدعاء الكامل — بطاقة متوهجة */}
      <Card className="relative overflow-hidden border-gold/40 p-6 shadow-[0_0_50px_-12px_rgba(201,161,90,0.45)]">
        <div className="absolute inset-0 bg-gradient-to-br from-gold/10 via-transparent to-gold/5" />
        <div className="absolute inset-0 pattern-arabesque opacity-10" />
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge className="border-0 bg-gold text-[11px] font-bold text-[#0E0E12]">
                <Sparkles className="h-3 w-3" />
                الدعاء الكامل
              </Badge>
              <span className="text-[11px] text-muted-foreground">{DUA_SOURCE}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="border-gold/40 bg-card/60 hover:bg-gold/10"
              aria-label="نسخ الدعاء"
            >
              {copied ? (
                <>
                  <Check className="ml-1 h-4 w-4 text-emerald-600" />
                  تم النسخ
                </>
              ) : (
                <>
                  <Copy className="ml-1 h-4 w-4 text-gold" />
                  نسخ الدعاء
                </>
              )}
            </Button>
          </div>
          <p className="quran-text text-xl leading-[2.2] text-foreground">{ISTIKHARA_DUA}</p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            يُسمّي المسلم أمرك الخاص في مكان «هَذَا الْأَمْرَ» — بدلًا منها: «زواجي من فلانة»، «سفري إلى
            كذا»، «قبولي هذا العمل»...
          </p>
        </div>
      </Card>

      {/* تشريح الدعاء */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <BookOpen className="h-4 w-4 text-gold" />
          مقاطع الدعاء ومعانيها
        </h2>
        {DUA_SECTIONS.map((sec) => (
          <Card key={sec.id} className="p-4 border-r-2 border-r-gold/50">
            <p className="quran-text text-base text-foreground">{sec.phrase}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{sec.meaning}</p>
          </Card>
        ))}
      </section>

      {/* الإرشاد العملي */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <Compass className="h-4 w-4 text-gold" />
          مرشد عملي
        </h2>
        {ISTIKHARA_GUIDANCE.map((g) => (
          <Card key={g.id} className="p-4">
            <h3 className="text-sm font-bold mb-1">{g.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground mb-2">{g.description}</p>
            <ul className="space-y-1.5">
              {g.points.map((pt, j) => (
                <li key={j} className="flex items-start gap-2 text-sm leading-relaxed">
                  <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                  <span className="text-foreground/90">{pt}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </section>

      {/* ملاحظة الإحالة إلى أهل العلم */}
      <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-gold" />
        <p className="text-xs leading-relaxed text-muted-foreground">{SCHOLARS_NOTE}</p>
      </div>
    </div>
  );
}
