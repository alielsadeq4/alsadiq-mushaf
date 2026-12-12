"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search as SearchIcon,
  BookOpen,
  Shield,
  Sunrise,
  Moon,
  Heart,
  Play,
  BellRing,
  Sparkles,
  LayoutGrid,
  BookText,
  Info,
  AlertTriangle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { EmptyState } from "@/components/ui/empty-state";
import { searchContent } from "@/lib/providers/contentProvider";
import { buildSurahTrack, buildRuqyahTrack } from "@/lib/providers/contentProvider";
import { getAudioEngine } from "@/lib/audio/engine";
import { usePlayerStore } from "@/stores/player";
import { getSurahById } from "@/data/surahs";
import {
  searchAyahs,
  highlightSegments,
  type QuranIndex,
  type AyahSearchHit,
} from "@/lib/search/arabic-search";
import Link from "next/link";

type SearchMode = "all" | "ayah" | "info";
type AyahIndexState = "idle" | "loading" | "ready" | "error";

const MODES: { value: SearchMode; label: string; icon: LucideIcon }[] = [
  { value: "all", label: "الكل", icon: LayoutGrid },
  { value: "ayah", label: "الآيات", icon: BookText },
  { value: "info", label: "المعلومات", icon: Info },
];

// Lazy full-text index — fetched once on the first ayah search, cached at
// module level. A failed fetch resets the promise so the user can retry.
let quranIndexPromise: Promise<QuranIndex | null> | null = null;

function fetchQuranIndex(): Promise<QuranIndex | null> {
  if (!quranIndexPromise) {
    quranIndexPromise = fetch("/search/quran-index.json")
      .then((res): Promise<QuranIndex> =>
        res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))
      )
      .catch((): QuranIndex | null => {
        quranIndexPromise = null; // allow retry on next attempt
        return null;
      });
  }
  return quranIndexPromise;
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [mode, setMode] = useState<SearchMode>("all");
  const [quranIndex, setQuranIndex] = useState<QuranIndex | null>(null);
  const [ayahState, setAyahState] = useState<AyahIndexState>("idle");
  const reciterId = usePlayerStore((s) => s.reciterId);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const results = useMemo(() => searchContent(debouncedQuery), [debouncedQuery]);

  const cleanQuery = debouncedQuery.trim();
  const ayahEligible = cleanQuery.length >= 2 && mode !== "info";

  // Lazy-load the ayah index on the first real ayah search
  useEffect(() => {
    if (!ayahEligible || quranIndex || ayahState !== "idle") return;
    let alive = true;
    setAyahState("loading");
    fetchQuranIndex().then((idx) => {
      if (!alive) return;
      if (idx) {
        setQuranIndex(idx);
        setAyahState("ready");
      } else {
        setAyahState("error");
      }
    });
    return () => {
      alive = false;
    };
  }, [ayahEligible, quranIndex, ayahState]);

  const ayahHits = useMemo<AyahSearchHit[]>(() => {
    if (!quranIndex || cleanQuery.length < 2 || mode === "info") return [];
    return searchAyahs(quranIndex, debouncedQuery, 50);
  }, [quranIndex, debouncedQuery, cleanQuery, mode]);

  const retryLoadIndex = () => setAyahState("idle");

  const handlePlay = (type: string, id: string) => {
    const engine = getAudioEngine();
    if (type === "surah") {
      const track = buildSurahTrack(Number(id), reciterId);
      if (track) engine.playTrack(track);
    } else if (type === "ruqyah") {
      const track = buildRuqyahTrack(id);
      if (track) engine.playTrack(track);
    }
  };

  const getHref = (type: string, id: string): string => {
    switch (type) {
      case "surah": return "/quran";
      case "reciter": return "/quran";
      case "ruqyah": return "/ruqyah";
      case "adhkar-morning": return "/morning";
      case "adhkar-evening": return "/evening";
      case "adhkar-group":
        return [
          "after-every-prayer", "after-fajr", "after-maghrib-isha", "after-witr",
        ].includes(id) ? "/after-prayer" : "/adhkar-misc";
      case "name-of-allah": return "/names";
      case "salawat": return "/salawat";
      case "dhikr-item":
        return id.startsWith("ap-") ? "/after-prayer"
          : id.startsWith("sw-") || id.startsWith("hm-") || id.startsWith("fc-") ||
            id.startsWith("tr-") || id.startsWith("ds-") || id.startsWith("ad-")
            ? "/adhkar-misc" : "/morning";
      default: return "/";
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "surah": return BookOpen;
      case "reciter": return BookOpen;
      case "ruqyah": return Shield;
      case "adhkar-morning": return Sunrise;
      case "adhkar-evening": return Moon;
      case "adhkar-group": return BellRing;
      case "name-of-allah": return Sparkles;
      case "salawat": return Heart;
      case "dhikr-item": return Sunrise;
      default: return SearchIcon;
    }
  };

  const getPlayable = (type: string): boolean => {
    return type === "surah" || type === "ruqyah";
  };

  const renderHighlighted = (display: string, q: string) => {
    const segs = highlightSegments(display, q);
    if (segs.length <= 1) return display;
    return segs.map((seg, i) =>
      seg.hit ? (
        <span
          key={i}
          className="rounded-sm px-0.5"
          style={{ background: "color-mix(in oklab, var(--accent) 40%, transparent)" }}
        >
          {seg.text}
        </span>
      ) : (
        <span key={i}>{seg.text}</span>
      )
    );
  };

  const metaVisible = mode !== "ayah" && results.length > 0;
  const ayahLoading = ayahEligible && ayahState !== "ready" && ayahState !== "error";
  const globalEmpty =
    !!debouncedQuery &&
    !metaVisible &&
    (!ayahEligible || (ayahState === "ready" && ayahHits.length === 0));

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">البحث</h1>
        <p className="text-muted-foreground text-sm">
          ابحث نصيًا في كل آيات القرآن الكريم، أو في السور، القراء، الرقى، الأذكار، والصلاة على النبي ﷺ
        </p>
      </div>

      <div className="relative">
        <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="search"
          placeholder="ابحث في الآيات والأذكار..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pr-10 h-12 text-base"
          autoFocus
          aria-label="بحث"
        />
      </div>

      <div
        className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
        role="tablist"
        aria-label="نطاق البحث"
      >
        {MODES.map((m) => {
          const Icon = m.icon;
          const active = mode === m.value;
          return (
            <button
              key={m.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(m.value)}
              className={`h-11 rounded-lg flex items-center justify-center gap-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {m.label}
            </button>
          );
        })}
      </div>

      {!debouncedQuery && (
        <Card className="p-6">
          <h3 className="font-semibold mb-3 text-sm">اقتراحات البحث</h3>
          <div className="flex flex-wrap gap-2">
            {["الفاتحة", "يس", "الملك", "الرقية", "العين", "أذكار", "العفاسي", "الحصري"].map((s) => (
              <button
                key={s}
                onClick={() => setQuery(s)}
                className="px-3 py-1.5 rounded-full bg-muted hover:bg-muted/70 text-sm transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </Card>
      )}

      {debouncedQuery && cleanQuery.length < 2 && mode !== "info" && (
        <p className="text-xs text-muted-foreground">
          اكتب حرفين على الأقل للبحث في الآيات
        </p>
      )}

      {/* --- Full-text ayah search --- */}
      {debouncedQuery && mode !== "info" && (
        <div aria-busy={ayahLoading} className="space-y-3">
          {ayahState === "error" && (
            <Card className="p-4 border-destructive/40 bg-destructive/5">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0" aria-hidden="true" />
                <p className="text-sm flex-1">
                  البحث في الآيات يحتاج اتصالًا أول مرة — تعذّر تحميل فهرس الآيات.
                </p>
                <button
                  onClick={retryLoadIndex}
                  className="h-11 px-4 rounded-lg bg-destructive/10 text-destructive text-sm font-medium hover:bg-destructive/20 transition-colors flex-shrink-0"
                  aria-label="إعادة محاولة تحميل فهرس الآيات"
                >
                  إعادة المحاولة
                </button>
              </div>
            </Card>
          )}

          {ayahLoading && (
            <div className="space-y-2" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-muted/60 animate-pulse" />
              ))}
            </div>
          )}

          {ayahState === "ready" && ayahHits.length > 0 && (
            <>
              <p className="text-xs text-muted-foreground">
                {ayahHits.length} آية{ayahHits.length === 50 ? " (أول 50 نتيجة)" : ""}
              </p>
              <div className="space-y-3">
                {ayahHits.map((hit, idx) => {
                  const surah = getSurahById(hit.s);
                  const href = `/quran/${hit.s}?ayah=${hit.a}`;
                  return (
                    <GlassCard key={`${hit.s}-${hit.a}-${idx}`} lift className="p-4">
                      <div className="flex items-start gap-3">
                        <Link href={href} className="flex-1 min-w-0 group">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-xs font-bold text-accent">
                              سورة {surah?.name ?? ""}
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              آية {hit.a}
                            </Badge>
                          </div>
                          <p dir="rtl" className="quran-text text-lg leading-loose text-foreground">
                            {renderHighlighted(hit.d, debouncedQuery)}
                          </p>
                        </Link>
                        <Link
                          href={href}
                          className="h-11 w-11 rounded-full bg-primary hover:bg-primary/90 flex items-center justify-center flex-shrink-0"
                          aria-label={`فتح سورة ${surah?.name ?? ""} — الآية ${hit.a}`}
                        >
                          <Play className="h-4 w-4 text-primary-foreground fill-current" aria-hidden="true" />
                        </Link>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {globalEmpty && (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" aria-hidden="true" />}
          title="لا توجد نتائج مطابقة"
          description="تأقن من كتابة الكلمة — البحث النصي يعمل بلا تشكيل، فجرّب كلمة واحدة قصيرة أو اكتبها بدون همزات."
          action={
            <button
              onClick={() => setQuery("")}
              className="h-11 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
              aria-label="مسح البحث"
            >
              مسح البحث
            </button>
          }
        />
      )}

      {metaVisible && (
        <>
          {mode === "all" && (
            <h2 className="text-sm font-semibold text-muted-foreground">
              في السور والقراء والأذكار
            </h2>
          )}
          <p className="text-sm text-muted-foreground">{results.length} نتيجة</p>
          <div className="space-y-2">
            {results.map((r, idx) => {
              const Icon = getIcon(r.type);
              const playable = getPlayable(r.type);
              return (
                <Card key={`${r.type}-${r.id}-${idx}`} className="p-3 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                      <Icon className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <Link href={getHref(r.type, r.id)} className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate hover:text-primary transition-colors">{r.title}</p>
                      {r.subtitle && (
                        <p className="text-xs text-muted-foreground truncate">{r.subtitle}</p>
                      )}
                    </Link>
                    {r.category && (
                      <Badge variant="outline" className="text-[10px] hidden sm:flex">
                        {categoryLabel(r.category)}
                      </Badge>
                    )}
                    {playable && (
                      <button
                        onClick={() => handlePlay(r.type, r.id)}
                        className="h-9 w-9 rounded-full bg-primary hover:bg-primary/90 flex items-center justify-center flex-shrink-0"
                        aria-label="تشغيل"
                      >
                        <Play className="h-4 w-4 text-primary-foreground fill-current" />
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function categoryLabel(c: string): string {
  switch (c) {
    case "quran": return "قرآن";
    case "ruqyah": return "رقية";
    case "morning-azkar": return "صباح";
    case "evening-azkar": return "مساء";
    case "salawat": return "صلاة";
    default: return c;
  }
}
