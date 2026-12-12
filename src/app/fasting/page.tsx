"use client";

import Link from "next/link";
import {
  MoonStar,
  Hand,
  UserX,
  Ban,
  MessageCircleQuestion,
  Sunrise,
  Sunset,
  ChevronDown,
  ChevronLeft,
  AlertTriangle,
  Ear,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  FASTING_PILLARS,
  EXEMPT_CASES,
  FASTING_BREAKERS,
  BREAKERS_CAUTION,
  FASTING_FAQ,
  IFTAR_DUAS,
  SUHOOR_VIRTUE,
  SUHOOR_NOTE,
  FASTING_DUAA_NOTE,
} from "@/data/fasting-guide";

// ============================================================================
// دليل الصيام — أحكام وأذكار على المشهور
// النصوص الدينية موثقة بمصادرها في src/data/fasting-guide.ts
// ============================================================================

const AR_NUMERALS = ["١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩", "١٠"];

export default function FastingPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up pb-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-primary-foreground p-6 text-center">
        <div className="absolute inset-0 pattern-arabesque opacity-20" aria-hidden="true" />
        <div className="relative z-10">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/20">
            <MoonStar className="h-6 w-6 text-gold" />
          </div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-arabic)" }}>
            دليل الصيام
          </h1>
          <p className="mt-1 text-xs text-primary-foreground/70">
            أحكام وأذكار على المشهور
          </p>
        </div>
      </div>

      {/* ١) أركان الصيام */}
      <Card className="p-5 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <Hand className="h-5 w-5 text-primary" />
          <h2 className="font-bold">أركان الصيام</h2>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed mb-3">
          على المشهور: أركان الصيام اثنان — النية والإمساك عن المفطرات.
        </p>
        <div className="space-y-3">
          {FASTING_PILLARS.map((p) => (
            <div key={p.number} className="flex gap-3 rounded-xl border border-border bg-muted/20 p-3">
              <span
                className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
                style={{ fontFamily: "var(--font-arabic)" }}
              >
                {AR_NUMERALS[p.number - 1]}
              </span>
              <div>
                <h3 className="text-sm font-semibold">{p.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{p.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ٢) من يُعفى من الصوم */}
      <Card className="p-5 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <UserX className="h-5 w-5 text-accent" />
          <h2 className="font-bold">من يُعفى من الصوم</h2>
        </div>
        <div className="space-y-3">
          {EXEMPT_CASES.map((c) => (
            <div key={c.title} className="rounded-xl border border-border bg-muted/20 p-3">
              <h3 className="text-sm font-semibold">{c.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{c.detail}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* ٣) مفسدات الصيام */}
      <Card className="p-5 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <Ban className="h-5 w-5 text-destructive" />
          <h2 className="font-bold">مفسدات الصيام</h2>
        </div>
        <ul className="space-y-2.5">
          {FASTING_BREAKERS.map((b, i) => (
            <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-foreground">
              <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-destructive" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-xs text-muted-foreground leading-relaxed">{BREAKERS_CAUTION}</p>
        </div>
      </Card>

      {/* ٤) مسائل شائعة — Accordion-style details */}
      <Card className="p-5 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <MessageCircleQuestion className="h-5 w-5 text-primary" />
          <h2 className="font-bold">مسائل شائعة</h2>
        </div>
        <div className="space-y-2.5">
          {FASTING_FAQ.map((f, i) => (
            <details key={i} className="group rounded-xl border border-border bg-muted/20 open:bg-muted/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 text-sm font-semibold">
                <span className="flex items-center gap-2">
                  <span
                    className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
                    style={{ fontFamily: "var(--font-arabic)" }}
                  >
                    {AR_NUMERALS[i]}
                  </span>
                  <span>{f.q}</span>
                </span>
                <ChevronDown className="h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-3 pb-3 pt-1">
                <p className="text-sm text-muted-foreground leading-relaxed">{f.a}</p>
                {f.caution && (
                  <Badge variant="secondary" className="mt-2 text-[11px] font-normal">
                    {f.caution}
                  </Badge>
                )}
              </div>
            </details>
          ))}
        </div>
      </Card>

      {/* ٥) أذكار الصائم */}
      <Card className="p-5 rounded-2xl">
        <div className="flex items-center gap-2 mb-4">
          <Sunset className="h-5 w-5 text-accent" />
          <h2 className="font-bold">أذكار الصائم</h2>
        </div>

        <h3 className="text-sm font-semibold mb-2">دعاء الإفطار</h3>
        <div className="space-y-3">
          {IFTAR_DUAS.map((d) => (
            <div key={d.text} className="rounded-xl border border-border bg-muted/20 p-3">
              <p className="quran-text text-lg leading-relaxed text-foreground">{d.text}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">{d.source}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-border/70 p-3">
          <Ear className="h-4 w-4 text-accent flex-shrink-0" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            {FASTING_DUAA_NOTE.text} — {FASTING_DUAA_NOTE.source}.
          </p>
        </div>

        <div className="mt-5">
          <div className="flex items-center gap-2 mb-2">
            <Sunrise className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-semibold">فضل السحور</h3>
          </div>
          <div className="space-y-3">
            {SUHOOR_VIRTUE.map((v) => (
              <div key={v.text} className="rounded-xl border border-border bg-muted/20 p-3">
                <p className="quran-text text-lg leading-loose text-foreground">{v.text}</p>
                <p className="mt-2 text-[11px] text-muted-foreground">{v.source}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground leading-relaxed">{SUHOOR_NOTE}</p>
        </div>
      </Card>

      {/* ٦) تنبيه عام + روابط */}
      <Card className="p-5 rounded-2xl border-gold/40 bg-gold/5">
        <h2 className="font-bold mb-2">تنبيه</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          هذا الدليل صُيغ على المعروف المشهور بتهذيب موجز، والمسائل الخلافية أُشير إليها دون
          تفصيل — فمن احتاج حكمًا في خاصة حاله فليسأل أهل العلم. والله أعلم.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/ramadan" className="group">
            <Badge
              variant="secondary"
              className="cursor-pointer py-1.5 px-3 gap-1 group-hover:bg-primary/10 group-hover:text-primary transition-colors"
            >
              وضع رمضان
              <ChevronLeft className="h-3 w-3" />
            </Badge>
          </Link>
          <Link href="/hajj" className="group">
            <Badge
              variant="secondary"
              className="cursor-pointer py-1.5 px-3 gap-1 group-hover:bg-primary/10 group-hover:text-primary transition-colors"
            >
              الحج والعمرة الميسر
              <ChevronLeft className="h-3 w-3" />
            </Badge>
          </Link>
        </div>
      </Card>

      <p className={cn("text-center text-[11px] text-muted-foreground")}>
        الأحاديث المذكورة موثقة بمصادرها: متفق عليه / أبو داود / الترمذي / النسائي وابن ماجه.
      </p>
    </div>
  );
}
