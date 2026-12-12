"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Tent,
  Copy,
  Check,
  ChevronDown,
  ChevronLeft,
  AlertTriangle,
  BookHeart,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  TALBIYA,
  TALBIYA_NOTE,
  MANASIK_ADHKAR,
  UMRAH_STEPS,
  HAJJ_STEPS,
  HAJJ_NOTES,
} from "@/data/hajj-guide";

// ============================================================================
// الحج والعمرة الميسر — المناسك خطوة بخطوة
// البيانات في src/data/hajj-guide.ts — نصوص موثقة وصياغة على المشهور
// ============================================================================

const AR_NUMERALS = ["١", "٢", "٣", "٤", "٥", "٦", "٧", "٨"];

function StepCard({
  number,
  title,
  detail,
  note,
}: {
  number: number;
  title: string;
  detail: string;
  note?: string;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-border bg-muted/20 p-3">
      <span
        className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
        style={{ fontFamily: "var(--font-arabic)" }}
      >
        {AR_NUMERALS[number - 1]}
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{detail}</p>
        {note && (
          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-muted-foreground/90 leading-relaxed">
            <ChevronDown className="mt-0.5 h-3 w-3 flex-shrink-0 text-accent" />
            {note}
          </p>
        )}
      </div>
    </div>
  );
}

export default function HajjPage() {
  const [copied, setCopied] = useState(false);

  const copyTalbiya = async () => {
    try {
      await navigator.clipboard.writeText(TALBIYA.text);
      setCopied(true);
      toast.success("تم نسخ التلبية");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("لم يتم النسخ — انسخها يدويًا");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up pb-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-primary-foreground p-6 text-center">
        <div className="absolute inset-0 pattern-arabesque opacity-20" aria-hidden="true" />
        <div className="relative z-10">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/20">
            <Tent className="h-6 w-6 text-gold" />
          </div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-arabic)" }}>
            الحج والعمرة
          </h1>
          <p className="mt-1 text-xs text-primary-foreground/70">المناسك خطوة بخطوة</p>
        </div>
      </div>

      {/* التلبية — glow card with copy */}
      <Card className="relative overflow-hidden rounded-2xl border-gold/50 bg-gold/5">
        <div className="absolute inset-0 pattern-arabesque opacity-10" aria-hidden="true" />
        <div className="relative z-10 p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold" />
              <h2 className="font-bold">التلبية</h2>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={copyTalbiya}
              className="gap-1.5 border-gold/40 bg-card/80"
              aria-label="نسخ التلبية"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "تم النسخ" : "نسخ"}
            </Button>
          </div>
          <div className="rounded-xl border border-gold/30 bg-card p-4 text-center">
            <p
              className="quran-text text-xl leading-loose text-primary"
              style={{ fontFamily: "var(--font-arabic)" }}
            >
              {TALBIYA.text}
            </p>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">{TALBIYA.source}</p>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{TALBIYA_NOTE}</p>
        </div>
      </Card>

      {/* Steps — عمرة / حج */}
      <Tabs defaultValue="umrah">
        <TabsList className="w-full max-w-[220px] mx-auto grid grid-cols-2">
          <TabsTrigger value="umrah">العمرة</TabsTrigger>
          <TabsTrigger value="hajj">الحج</TabsTrigger>
        </TabsList>

        <TabsContent value="umrah" className="mt-4">
          <Card className="p-5 rounded-2xl">
            <h2 className="font-bold mb-1">مناسك العمرة — خمس خطوات</h2>
            <p className="text-xs text-muted-foreground mb-4">
              بالترتيب المعروف — من الميقات إلى الحلق.
            </p>
            <div className="space-y-3">
              {UMRAH_STEPS.map((s) => (
                <StepCard key={s.number} {...s} />
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="hajj" className="mt-4">
          <Card className="p-5 rounded-2xl">
            <h2 className="font-bold mb-1">مناسك الحج — من التروية إلى الوداع</h2>
            <p className="text-xs text-muted-foreground mb-4">
              بالترتيب المعروف من ٨ ذي الحجة إلى آخر العهد بالبيت.
            </p>
            <div className="space-y-3">
              {HAJJ_STEPS.map((s) => (
                <StepCard key={s.number} {...s} />
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* أذكار المناسك */}
      <Card className="p-5 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <BookHeart className="h-5 w-5 text-accent" />
          <h2 className="font-bold">أذكار المناسك</h2>
        </div>
        <div className="space-y-3">
          {MANASIK_ADHKAR.map((d) => (
            <div key={d.text} className="rounded-xl border border-border bg-muted/20 p-3">
              <p className="quran-text text-base leading-relaxed text-foreground">{d.text}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">{d.source}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* ملاحظات مهمة */}
      <Card className="p-5 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <h2 className="font-bold">ملاحظات مهمة</h2>
        </div>
        <div className="space-y-3">
          {HAJJ_NOTES.map((n) => (
            <div key={n.title} className="rounded-xl border border-border bg-muted/20 p-3">
              <h3 className="text-sm font-semibold">{n.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{n.detail}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/fasting" className="group">
            <Badge
              variant="secondary"
              className="cursor-pointer py-1.5 px-3 gap-1 group-hover:bg-primary/10 group-hover:text-primary transition-colors"
            >
              دليل الصيام
              <ChevronLeft className="h-3 w-3" />
            </Badge>
          </Link>
          <Link href="/ramadan" className="group">
            <Badge
              variant="secondary"
              className="cursor-pointer py-1.5 px-3 gap-1 group-hover:bg-primary/10 group-hover:text-primary transition-colors"
            >
              وضع رمضان
              <ChevronLeft className="h-3 w-3" />
            </Badge>
          </Link>
        </div>
      </Card>
    </div>
  );
}
