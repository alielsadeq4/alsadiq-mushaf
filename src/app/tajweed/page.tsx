"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Mic, ChevronDown, RotateCcw, BookOpen, Volume2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getSurahById } from "@/data/surahs";
import { TAJWEED_RULES, TAJWEED_CATEGORIES, type TajweedRule, type TajweedExample } from "@/data/tajweed";

// أحكام التجويد الميسر — قواعد التلاوة بأمثلة قرآنية حرفية وأزرار استماع للآيات

export default function TajweedPage() {
  const [category, setCategory] = useState<string>("all");

  const filtered = useMemo(
    () =>
      category === "all"
        ? TAJWEED_RULES
        : TAJWEED_RULES.filter((r) => r.categories.includes(category)),
    [category],
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10 animate-fade-in-up">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-950 text-primary-foreground p-6 relative overflow-hidden">
        <div className="absolute inset-0 pattern-arabesque opacity-20" />
        <div className="relative z-10">
          <Badge
            variant="secondary"
            className="bg-primary-foreground/20 text-primary-foreground border-0 mb-3"
          >
            <Mic className="h-3 w-3 ml-1" />
            دليل التلاوة الصحيحة
          </Badge>
          <h1 className="text-3xl font-bold mb-2">أحكام التجويد الميسر</h1>
          <p className="text-primary-foreground/80 text-sm max-w-2xl">
            قواعد التلاوة الصحيحة بأمثلة مسموعة — شرحٌ واضح لكل حكم مع آيات حرفية
            من المصحف وزر استماع ينقلك إلى موضعها في القرآن.
          </p>
          <p className="text-primary-foreground/60 text-xs mt-3">
            {TAJWEED_RULES.length} قاعدة أساسية · {TAJWEED_CATEGORIES.length} أبواب · أمثلة حرفية من المصحف
          </p>
        </div>
      </div>

      {/* Category chips */}
      <div className="flex flex-wrap gap-2">
        <CategoryChip
          label="الكل"
          count={TAJWEED_RULES.length}
          active={category === "all"}
          onClick={() => setCategory("all")}
        />
        {TAJWEED_CATEGORIES.map((c) => (
          <CategoryChip
            key={c}
            label={c}
            count={TAJWEED_RULES.filter((r) => r.categories.includes(c)).length}
            active={category === c}
            onClick={() => setCategory(c)}
          />
        ))}
      </div>

      {/* Rule cards */}
      {filtered.length === 0 ? (
        <EmptyState
          title="لا توجد قواعد في هذا الباب"
          desc="اختر بابًا آخر من الأبواب أعلاه لعرض قواعده."
          onReset={() => setCategory("all")}
        />
      ) : (
        <div className="space-y-5">
          {filtered.map((rule, i) => (
            <RuleCard key={rule.id} rule={rule} index={i} />
          ))}
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground pt-2">
        الأمثلة منقولة حرفيًا من نص المصحف العثماني المتوفر في المنصة، وكل زر استماع يفتح الآية في مكانها داخل القرآن الكريم.
      </p>
    </div>
  );
}

function CategoryChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 hover:-translate-y-0.5",
        active
          ? "border-transparent bg-primary text-primary-foreground shadow-md shadow-primary/25"
          : "border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {label}
      <span className={cn("mr-1.5", active ? "opacity-80" : "opacity-60")}>({count})</span>
    </button>
  );
}

function RuleCard({ rule, index }: { rule: TajweedRule; index: number }) {
  return (
    <Card
      className="group relative overflow-hidden border-border/60 bg-card/90 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 animate-fade-in-up"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="absolute inset-0 pattern-arabesque opacity-[0.05] pointer-events-none" />
      <div className="relative z-10 p-5 space-y-4">
        {/* Title row */}
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-sm font-bold text-white shadow-md shadow-emerald-800/25">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-lg leading-snug">{rule.title}</h3>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {rule.categories.map((c) => (
                <Badge key={c} variant="outline" className="text-[10px] px-2 py-0">
                  {c}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Definition */}
        <p className="text-sm leading-relaxed text-muted-foreground">{rule.definition}</p>

        {/* How to apply — collapsible */}
        <details className="rounded-xl border border-border/50 bg-muted/30 px-4 py-3">
          <summary className="flex cursor-pointer select-none items-center gap-1.5 text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden">
            <ChevronDown className="h-4 w-4 transition-transform duration-200" />
            <span>كيف تُطبّقها؟ خطوات العمل</span>
          </summary>
          <ol className="mt-3 space-y-2">
            {rule.howTo.map((step, j) => (
              <li key={j} className="flex items-start gap-2.5 text-sm leading-relaxed">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                  {j + 1}
                </span>
                <span className="text-foreground/90">{step}</span>
              </li>
            ))}
          </ol>
        </details>

        {/* Example */}
        <ExampleBlock example={rule.example} primary />

        {/* Second example */}
        {rule.secondExample && <ExampleBlock example={rule.secondExample} />}
      </div>
    </Card>
  );
}

function ExampleBlock({
  example,
  primary = false,
}: {
  example: TajweedExample;
  primary?: boolean;
}) {
  const surah = getSurahById(example.surahId);
  return (
    <div
      className={cn(
        "rounded-xl border p-4 space-y-3",
        primary
          ? "border-emerald-600/25 bg-emerald-600/5"
          : "border-border/50 bg-muted/30",
      )}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Badge
          variant="secondary"
          className={cn(
            "gap-1 text-[11px]",
            primary && "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-0",
          )}
        >
          <BookOpen className="h-3 w-3" />
          سورة {surah?.name ?? example.surahId} · الآية {example.ayahNumber}
        </Badge>
        <Button
          asChild
          size="sm"
          className="gap-1.5 bg-gradient-to-l from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-600/25 transition-all hover:-translate-y-0.5 hover:shadow-emerald-600/40 hover:from-emerald-700 hover:to-emerald-600"
        >
          <Link href={`/quran/${example.surahId}?ayah=${example.ayahNumber}`}>
            <Volume2 className="h-3.5 w-3.5" />
            اسمع الآية
          </Link>
        </Button>
      </div>
      <p
        className={cn(
          "quran-text text-center leading-loose",
          primary ? "text-xl sm:text-2xl" : "text-lg sm:text-xl",
        )}
        dir="rtl"
      >
        ﴿{example.excerpt}﴾
      </p>
      <p className="text-xs leading-relaxed text-muted-foreground">{example.note}</p>
    </div>
  );
}

function EmptyState({
  title,
  desc,
  onReset,
}: {
  title: string;
  desc: string;
  onReset: () => void;
}) {
  return (
    <Card className="p-10 text-center border-dashed border-border/60 bg-card/60">
      <Mic className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
      <h3 className="font-semibold text-sm mb-1">{title}</h3>
      <p className="text-xs text-muted-foreground mb-4">{desc}</p>
      <Button variant="outline" size="sm" onClick={onReset} className="gap-1.5">
        <RotateCcw className="h-3.5 w-3.5" />
        عرض كل القواعد
      </Button>
    </Card>
  );
}
