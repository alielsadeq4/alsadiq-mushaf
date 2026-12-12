"use client";

import { useState, useMemo, useEffect, type ComponentProps } from "react";
import Link from "next/link";
import { Search, Play, BookOpen, Filter, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SURAHS, JUZ_LIST, getSurahsByJuz } from "@/data/surahs";
import { RECITERS } from "@/data/reciters";
import { buildSurahTrack } from "@/lib/providers/contentProvider";
import { getAudioEngine } from "@/lib/audio/engine";
import { playSurah } from "@/lib/audio/playback";
import { usePlayerStore } from "@/stores/player";
import { useLibraryStore } from "@/stores/library";

/* ================= SDS-2 «الفخامة الهادئة» — local primitives ================= */

const GRADIENT_BRAND = "bg-gradient-to-br from-burgundy via-[#8B1A2B] to-gold";

/** Entrance stagger — uses the existing `animate-fade-in-up` keyframes. */
const entrance = (i: number) => ({
  animationDelay: `${i * 70}ms`,
  animationFillMode: "both" as const,
});

const gridEntrance = (i: number) => ({
  animationDelay: `${Math.min(i * 35, 400)}ms`,
  animationFillMode: "both" as const,
});

/** GlassCard — quiet-luxury glass surface with a gentle lift on hover. */
function GlassCard({ className, ...props }: ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        "relative overflow-hidden gap-0 rounded-2xl border-border/70 bg-card/80 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-xl hover:shadow-gold/15",
        className
      )}
      {...props}
    />
  );
}

/** Shimmer skeleton row for the surah grid. */
function SurahSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-border/60 bg-card/70 p-3.5"
        >
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 flex-shrink-0 animate-pulse rounded-xl bg-muted" />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-11 w-11 flex-shrink-0 animate-pulse rounded-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shimmer skeleton for the juz browser. */
function JuzSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  );
}

export default function QuranPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "meccan" | "medinan">("all");
  const [browseMode, setBrowseMode] = useState<"surah" | "juz">("surah");
  const [selectedJuz, setSelectedJuz] = useState(1);
  const reciterId = usePlayerStore((s) => s.reciterId);
  const setReciterId = usePlayerStore((s) => s.setReciterId);
  const addToQueue = useLibraryStore((s) => s.addToQueue);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const isFavorite = useLibraryStore((s) => s.isFavorite);

  // Shimmer skeleton on first paint — purely visual, data is local and instant
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 350);
    return () => clearTimeout(t);
  }, []);

  const filteredSurahs = useMemo(() => {
    return SURAHS.filter((s) => {
      const matchesQuery =
        !query ||
        s.name.includes(query) ||
        s.nameLatin.toLowerCase().includes(query.toLowerCase()) ||
        s.nameTranslation.toLowerCase().includes(query.toLowerCase()) ||
        String(s.id) === query;
      const matchesFilter = filter === "all" || s.revelationType === filter;
      return matchesQuery && matchesFilter;
    });
  }, [query, filter]);

  const handlePlay = (surahId: number) => {
    playSurah(surahId, reciterId);
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-8" aria-busy={booting}>
      {/* ===================== HEADER ===================== */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground p-6 shadow-lg shadow-gold/10 border border-gold/20">
        <div className="absolute inset-0 pattern-arabesque opacity-25" aria-hidden="true" />
        <div
          className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-l from-transparent via-gold/60 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10">
          <Badge
            variant="secondary"
            className="animate-fade-in-up bg-primary-foreground/20 text-primary-foreground border-0 mb-2 rounded-full px-3 backdrop-blur-sm"
            style={entrance(0)}
          >
            <BookOpen className="h-3 w-3 ms-1" aria-hidden="true" />
            القرآن الكريم
          </Badge>
          <h1
            className="animate-fade-in-up text-3xl font-bold mb-2 quran-text"
            style={entrance(1)}
          >
            القرآن الكريم
          </h1>
          <p className="animate-fade-in-up text-primary-foreground/80 text-sm" style={entrance(2)}>
            114 سورة بأصوات نخبة من القراء — تشغيل كامل لكل سورة مع إمكانية التحكم في السرعة والتكرار
          </p>
        </div>
      </div>

      {/* ===================== SEARCH + FILTERS ===================== */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground/80"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="ابحث عن سورة بالاسم أو الرقم..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-12 rounded-xl border-border/70 bg-card/80 ps-12 pe-4 text-base shadow-sm backdrop-blur-sm transition-colors focus-visible:border-gold/50"
            aria-label="البحث في السور"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Browse mode switch */}
          <div className="inline-flex h-10 items-center justify-center rounded-xl bg-muted p-1 text-muted-foreground shadow-inner">
            {[
              { v: "surah", l: "حسب السورة" },
              { v: "juz", l: "حسب الجزء" },
            ].map((opt) => (
              <button
                key={opt.v}
                onClick={() => setBrowseMode(opt.v as typeof browseMode)}
                aria-pressed={browseMode === opt.v}
                className={cn(
                  "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all active:scale-95",
                  browseMode === opt.v && "bg-background text-foreground shadow-sm"
                )}
              >
                {opt.l}
              </button>
            ))}
          </div>
          {browseMode === "surah" && (
            <>
              <Filter className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <div className="inline-flex h-10 items-center justify-center rounded-xl bg-muted p-1 text-muted-foreground shadow-inner">
                {[
                  { v: "all", l: "الكل" },
                  { v: "meccan", l: "مكية" },
                  { v: "medinan", l: "مدنية" },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    onClick={() => setFilter(opt.v as typeof filter)}
                    aria-pressed={filter === opt.v}
                    className={cn(
                      "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all active:scale-95",
                      filter === opt.v && "bg-background text-foreground shadow-sm"
                    )}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="ms-auto flex items-center gap-2">
            <span className="text-sm text-muted-foreground">القارئ:</span>
            <Select value={reciterId} onValueChange={setReciterId}>
              <SelectTrigger className="w-48 rounded-xl bg-card/80 shadow-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RECITERS.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.arabicName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {browseMode === "surah" && (
        <p className="text-sm text-muted-foreground">
          عرض {filteredSurahs.length} من {SURAHS.length} سورة
        </p>
      )}

      {/* Juz browsing */}
      {browseMode === "juz" &&
        (booting ? (
          <JuzSkeleton />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
              {JUZ_LIST.map((juz) => (
                <button
                  key={juz.number}
                  onClick={() => setSelectedJuz(juz.number)}
                  aria-pressed={selectedJuz === juz.number}
                  className={cn(
                    "flex flex-col items-center justify-center py-3 rounded-xl border transition-all duration-300 active:scale-95",
                    selectedJuz === juz.number
                      ? `${GRADIENT_BRAND} border-transparent text-white shadow-md shadow-gold/30`
                      : "border-border/70 bg-card/60 text-foreground hover:border-gold/40 hover:-translate-y-0.5 hover:shadow-md hover:shadow-gold/10"
                  )}
                >
                  <span
                    className={cn(
                      "text-lg font-bold tabular-nums",
                      selectedJuz === juz.number && "drop-shadow-sm"
                    )}
                  >
                    {juz.number}
                  </span>
                  <span
                    className={cn(
                      "text-[9px]",
                      selectedJuz === juz.number ? "text-white/80" : "text-muted-foreground"
                    )}
                  >
                    جزء
                  </span>
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              {JUZ_LIST[selectedJuz - 1]?.name} — السور الواقعة في هذا الجزء:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {getSurahsByJuz(selectedJuz).map((surah, idx) => (
                <GlassCard
                  key={surah.id}
                  className="animate-fade-in-up"
                  style={gridEntrance(idx)}
                >
                  <div className="p-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${GRADIENT_BRAND} text-sm font-bold text-white tabular-nums flex-shrink-0 shadow-sm shadow-gold/25`}
                      >
                        {surah.id}
                      </span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold quran-text truncate">{surah.name}</h3>
                        <p className="text-xs text-muted-foreground">{surah.ayahCount} آية</p>
                      </div>
                      <Button
                        size="icon"
                        className="h-10 w-10 rounded-full bg-primary text-primary-foreground shadow-md shadow-gold/30 hover:shadow-lg hover:shadow-gold/40 hover:brightness-110 active:scale-95 transition-all flex-shrink-0"
                        onClick={() => handlePlay(surah.id)}
                        aria-label={`تشغيل سورة ${surah.name}`}
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        ))}

      {browseMode === "surah" ? (
        booting ? (
          <SurahSkeleton />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSurahs.map((surah, idx) => {
              const track = buildSurahTrack(surah.id, reciterId);
              if (!track) return null;
              const fav = isFavorite(track.id);
              return (
                <GlassCard
                  key={surah.id}
                  className="animate-fade-in-up group active:scale-[0.99]"
                  style={gridEntrance(idx)}
                >
                  <div className="p-3.5">
                    <div className="flex items-center gap-3">
                      {/* Number medallion — gradient brand */}
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl ${GRADIENT_BRAND} flex-shrink-0 shadow-md shadow-gold/25 transition-transform duration-300 group-hover:scale-105`}
                      >
                        <span className="text-sm font-bold text-white tabular-nums">
                          {surah.id}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <Link href={`/quran/${surah.id}`} className="block">
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold quran-text text-lg truncate hover:text-primary transition-colors">
                              {surah.name}
                            </h3>
                            <Badge
                              variant="outline"
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0 text-[10px] font-medium",
                                surah.revelationType === "meccan"
                                  ? "border-primary/25 bg-primary/10 text-primary"
                                  : "border-border bg-secondary text-secondary-foreground"
                              )}
                            >
                              {surah.revelationType === "meccan" ? "مكية" : "مدنية"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {surah.nameLatin}
                            <span className="mx-1.5 text-border" aria-hidden="true">
                              ·
                            </span>
                            <span className="tabular-nums">{surah.ayahCount} آية</span>
                          </p>
                        </Link>
                      </div>

                      <Button
                        size="icon"
                        className={`h-11 w-11 rounded-full ${GRADIENT_BRAND} text-white shadow-md shadow-gold/30 hover:shadow-lg hover:shadow-gold/50 hover:brightness-110 active:scale-95 transition-all flex-shrink-0`}
                        onClick={() => handlePlay(surah.id)}
                        aria-label={`تشغيل سورة ${surah.name}`}
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </Button>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2 pt-2.5 border-t border-border/50 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 rounded-lg text-xs"
                        onClick={() => addToQueue(track)}
                      >
                        + طابور
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 rounded-lg text-xs"
                        onClick={() => toggleFavorite(track)}
                      >
                        {fav ? "★ مفضلة" : "☆ مفضلة"}
                      </Button>
                      <Link href={`/quran/${surah.id}`} className="ms-auto">
                        <Button variant="ghost" size="sm" className="h-7 rounded-lg text-xs">
                          تفاصيل ←
                        </Button>
                      </Link>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )
      ) : null}

      {browseMode === "surah" && !booting && filteredSurahs.length === 0 && (
        <div className="animate-fade-in-up text-center py-12">
          <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <BookOpen className="h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
          </span>
          <p className="text-muted-foreground">لا توجد نتائج مطابقة</p>
        </div>
      )}
    </div>
  );
}
