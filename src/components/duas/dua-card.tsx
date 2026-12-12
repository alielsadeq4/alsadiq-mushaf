"use client";

import * as React from "react";
import { Copy, Heart, Repeat, RotateCcw, Share2 } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import type { DuaItem } from "@/data/rabbana-duas";
import { cn } from "@/lib/utils";
import { staggerStyle } from "@/lib/motion";

/**
 * DuaCard — بطاقة دعاء قرآني وفق SDS-2:
 * نص الآية بخط quran-text، ثم سياقه، ثم شارات المرجع والمحور، ثم أفعال البطاقة.
 * كل الأفعال من صفحة الأدعية (handlers) — البطاقة عارض نقي.
 */

const LONG_TEXT_THRESHOLD = 450;

interface DuaCardProps {
  dua: DuaItem;
  /** اسم السورة من SURAHS عبر surahId */
  surahName: string;
  themeTitle: string;
  index: number;
  isFavorite: boolean;
  repeatCount: number;
  onToggleFavorite: (duaId: string) => void;
  onRepeat: (duaId: string) => void;
  onResetRepeat: (duaId: string) => void;
  onCopy: (dua: DuaItem, surahName: string) => void;
  onShare: (dua: DuaItem, surahName: string) => void;
}

function DuaCard({
  dua,
  surahName,
  themeTitle,
  index,
  isFavorite,
  repeatCount,
  onToggleFavorite,
  onRepeat,
  onResetRepeat,
  onCopy,
  onShare,
}: DuaCardProps) {
  const isLong = dua.text.length > LONG_TEXT_THRESHOLD;
  const [expanded, setExpanded] = React.useState(false);

  return (
    <GlassCard className="animate-pop-in flex flex-col gap-4 p-5 sm:p-6" style={staggerStyle(index)}>
      {/* نص الآية */}
      <div className="flex flex-col gap-2">
        <p
          className={cn(
            "quran-text text-center text-xl leading-loose sm:text-2xl",
            isLong && !expanded && "line-clamp-6"
          )}
        >
          ﴿ {dua.text} ﴾
        </p>
        {isLong ? (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="pressable mx-auto flex h-11 items-center rounded-full px-4 text-xs font-semibold text-accent hover:bg-accent/10"
            aria-expanded={expanded}
            aria-label={expanded ? "طُوي نص الآية" : "عرض الآية كاملة"}
          >
            {expanded ? "طُوي الآية" : "عرض الآية كاملة"}
          </button>
        ) : null}
      </div>

      {/* السياق */}
      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{dua.contextLine}</p>

      {dua.note ? (
        <p className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          <span className="font-bold text-accent-foreground dark:text-[#E3C888]">ملاحظة: </span>
          {dua.note}
        </p>
      ) : null}

      {/* المرجع والمحور + المفضلة */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="border-border/70 bg-card/60 px-3 py-1 text-xs font-bold">
          سورة {surahName} · الآية {dua.ayahNumber}
        </Badge>
        <Badge variant="secondary" className="px-3 py-1 text-xs">
          {themeTitle}
        </Badge>
        {dua.isRabbana ? (
          <Badge className="gradient-gold border-0 px-3 py-1 text-xs font-bold text-[#1A1418]">
            دعاء «ربَّنا»
          </Badge>
        ) : (
          <Badge variant="secondary" className="px-3 py-1 text-xs text-muted-foreground">
            دعاء بنداء «ربِّ» أو «اللهم»
          </Badge>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            "pressable ms-auto h-11 w-11 shrink-0",
            isFavorite ? "text-destructive" : "text-muted-foreground"
          )}
          onClick={() => onToggleFavorite(dua.id)}
          aria-label={isFavorite ? "إزالة الدعاء من المفضلة" : "حفظ الدعاء في المفضلة"}
          aria-pressed={isFavorite}
        >
          <Heart className="h-5 w-5" aria-hidden="true" fill={isFavorite ? "currentColor" : "none"} />
        </Button>
      </div>

      {/* الأفعال */}
      <div className="flex items-center gap-1 border-t border-border/40 pt-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="pressable h-11 w-11 text-muted-foreground hover:text-foreground"
          onClick={() => onCopy(dua, surahName)}
          aria-label={`نسخ دعاء سورة ${surahName} آية ${dua.ayahNumber}`}
        >
          <Copy className="h-5 w-5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="pressable h-11 w-11 text-muted-foreground hover:text-foreground"
          onClick={() => onShare(dua, surahName)}
          aria-label={`مشاركة دعاء سورة ${surahName} آية ${dua.ayahNumber}`}
        >
          <Share2 className="h-5 w-5" aria-hidden="true" />
        </Button>

        {/* عدّاد التكرار — لمن يريد أن يتعوّد بالدعاء */}
        <button
          type="button"
          onClick={() => onRepeat(dua.id)}
          className="pressable flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          aria-label={`كرر دعاء سورة ${surahName} آية ${dua.ayahNumber} — العدد الحالي ${repeatCount}`}
        >
          <Repeat className="h-5 w-5" aria-hidden="true" />
          {repeatCount > 0 ? (
            <AnimatedCounter value={repeatCount} size="sm" className="text-accent" />
          ) : null}
        </button>
        {repeatCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="pressable h-11 w-11 text-muted-foreground hover:text-foreground"
            onClick={() => onResetRepeat(dua.id)}
            aria-label="تصفير عدّاد التكرار لهذا الدعاء"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </GlassCard>
  );
}

export { DuaCard };
