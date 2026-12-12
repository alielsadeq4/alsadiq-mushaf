"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  ChevronDown,
  Play,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PROPHET_STORIES_ORDERED, type ProphetStory, type KeyAyahRef } from "@/data/prophets";
import { getSurahById } from "@/data/surahs";
import { cn } from "@/lib/utils";

/**
 * قصص الأنبياء في القرآن — «عبرة لا حكاية»
 * بطاقات زمنية (timeline) لكل نبي: ملخص قرآني مشهور + آيات مفتاحية بأزرار استماع
 * تتعمق إلى /quran/{surahId}?ayah={from} + سطر العبرة.
 */

export default function ProphetsPage() {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return PROPHET_STORIES_ORDERED;
    return PROPHET_STORIES_ORDERED.filter(
      (p) => p.name.includes(q) || p.honorific.includes(q) || p.summary.includes(q) || p.lesson.includes(q)
    );
  }, [query]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-primary-foreground p-6 relative overflow-hidden">
        <div className="absolute inset-0 pattern-arabesque opacity-20" aria-hidden="true" />
        <div className="relative z-10">
          <Badge variant="secondary" className="bg-primary-foreground/20 text-primary-foreground border-0 mb-2">
            <Users className="h-3 w-3 ml-1" />
            قصص الأنبياء
          </Badge>
          <h1 className="text-3xl font-bold mb-2">قصص الأنبياء</h1>
          <p className="text-primary-foreground/80 text-sm max-w-2xl leading-relaxed">
            من القرآن — عبرة لا حكاية. ست عشرة قصة للأنبياء بملخصٍ قرآني موجز، وآياتٍ مفتاحية تُستمع
            مباشرة، وعبرةٍ في سطر.
          </p>
          <p className="text-primary-foreground/60 text-xs mt-2 flex items-center gap-1">
            <BookOpen className="h-3 w-3" />
            المعلوم القرآني المشهور فقط — بلا أحاديث ولا إسرائيليات ولا تفاصيل مُبتدَعة.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن نبي: نوح، يوسف، موسى…"
          className="pr-10 text-right"
          aria-label="ابحث في قصص الأنبياء"
        />
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <EmptyState icon={Search} title="لا توجد نتائج" desc={`لم نجد نبيًّا يطابق «${query.trim()}» — جرّب اسمًا آخر`} />
      ) : (
        <div className="space-y-1">
          {filtered.map((prophet, idx) => (
            <ProphetCard
              key={prophet.id}
              prophet={prophet}
              isLast={idx === filtered.length - 1}
              open={expanded.has(prophet.id)}
              onToggle={() => toggle(prophet.id)}
              staggerStyle={{ animationDelay: `${idx * 60}ms`, animationFillMode: "both" }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProphetCard({
  prophet,
  isLast,
  open,
  onToggle,
  staggerStyle,
}: {
  prophet: ProphetStory;
  isLast: boolean;
  open: boolean;
  onToggle: () => void;
  staggerStyle: React.CSSProperties;
}) {
  return (
    <div className="flex gap-3 sm:gap-4 animate-fade-in-up" style={staggerStyle}>
      {/* Medallion + timeline connector */}
      <div className="flex flex-col items-center flex-shrink-0 pt-4">
        <div
          className="h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-gradient-to-br from-gold to-[#8A6D3B] text-[#2A1C08] font-bold text-sm sm:text-base flex items-center justify-center shadow-md ring-2 ring-gold/30"
          aria-hidden="true"
        >
          {prophet.chronologicalOrder}
        </div>
        {!isLast && <div className="w-px flex-1 bg-gold/25 mt-2" aria-hidden="true" />}
      </div>

      <Card className="flex-1 mb-5 overflow-hidden">
        {/* Card header — toggle */}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`prophet-${prophet.id}`}
          className="w-full text-right flex items-center gap-3 p-4 hover:bg-muted/30 transition-colors"
        >
          <div className="flex-1 min-w-0">
            <h2 className="text-lg sm:text-xl font-bold leading-snug">{prophet.name}</h2>
            <p className="text-xs text-gold mt-0.5 truncate">{prophet.honorific}</p>
          </div>
          <Badge variant="outline" className="text-[10px] border-gold/40 text-gold flex-shrink-0 hidden sm:inline-flex">
            النبي {prophet.chronologicalOrder} من {PROPHET_STORIES_ORDERED.length}
          </Badge>
          <ChevronDown
            className={cn("h-4 w-4 text-muted-foreground flex-shrink-0 transition-transform", open && "rotate-180")}
          />
        </button>

        {/* Details */}
        {open && (
          <div id={`prophet-${prophet.id}`} className="px-4 pb-4 space-y-4 border-t border-border/60 pt-4">
            {/* Summary */}
            <p className="text-sm leading-relaxed text-foreground/90">{prophet.summary}</p>

            {/* Key ayahs — listen chips */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <Play className="h-3 w-3 text-gold" />
                آيات مفتاحية — استمع للقصة
              </p>
              <div className="flex flex-wrap gap-2">
                {prophet.keyAyahs.map((ref) => (
                  <AyahChip key={`${ref.surahId}-${ref.ayahFrom}`} ref_={ref} />
                ))}
              </div>
            </div>

            {/* Lesson — gold-tinted note */}
            <div className="bg-gold/10 border border-gold/30 rounded-xl p-3 flex gap-2 items-start">
              <Sparkles className="h-4 w-4 text-gold flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-semibold text-gold mb-0.5">العِبْرة</p>
                <p className="text-sm leading-relaxed text-foreground/90">{prophet.lesson}</p>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function AyahChip({ ref_ }: { ref_: KeyAyahRef }) {
  const surah = getSurahById(ref_.surahId);
  if (!surah) return null;
  const range = ref_.ayahTo > ref_.ayahFrom ? `${ref_.ayahFrom}–${ref_.ayahTo}` : `${ref_.ayahFrom}`;
  return (
    <Link
      href={`/quran/${ref_.surahId}?ayah=${ref_.ayahFrom}`}
      className="inline-flex items-center gap-2 rounded-lg border border-gold/40 bg-gold/5 hover:bg-gold/15 transition-colors px-3 py-1.5 max-w-full"
      aria-label={`استمع: ${ref_.label} — سورة ${surah.name} آيات ${range}`}
    >
      <Play className="h-3.5 w-3.5 text-gold flex-shrink-0 fill-current" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block text-xs font-semibold leading-tight truncate">{ref_.label}</span>
        <span className="block text-[10px] text-muted-foreground leading-tight">
          سورة {surah.name} · آية {range}
        </span>
      </span>
    </Link>
  );
}

function EmptyState({ icon: Icon, title, desc }: { icon: React.ElementType; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="h-12 w-12 text-muted-foreground/50 mb-3" />
      <p className="text-muted-foreground font-medium">{title}</p>
      <p className="text-xs text-muted-foreground/70 mt-1">{desc}</p>
    </div>
  );
}
