"use client";

import { useState, useEffect, useMemo } from "react";
import { Search as SearchIcon, BookOpen, Shield, Sunrise, Moon, Heart, Play, BellRing, Sparkles, CalendarCheck2, Hourglass, Tent, HelpCircle, ScrollText, Footprints, AudioLines, SmilePlus, Hand, Calculator } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { searchContent } from "@/lib/providers/contentProvider";
import { buildSurahTrack, buildRuqyahTrack } from "@/lib/providers/contentProvider";
import { getAudioEngine } from "@/lib/audio/engine";
import { usePlayerStore } from "@/stores/player";
import Link from "next/link";

const MODES = [
  { id: "all", label: "الكل" },
  { id: "quran", label: "القرآن" },
  { id: "adhkar", label: "الأذكار" },
  { id: "ruqyah", label: "الرقية" },
  { id: "names", label: "أسماء الله" },
  { id: "salawat", label: "الصلاة" },
  { id: "sections", label: "الأقسام" },
] as const;

// أيقونات الأقسام الثابتة في نتائج البحث (المفتاح = مسار القسم)
const SECTION_ICONS: Record<string, typeof SearchIcon> = {
  "/daily-plan": CalendarCheck2,
  "/fasting": Hourglass,
  "/hajj": Tent,
  "/istikhara": HelpCircle,
  "/prophets": ScrollText,
  "/sirah": Footprints,
  "/tajweed": AudioLines,
  "/moods": SmilePlus,
  "/prayer-guide": Hand,
  "/zakat": Calculator,
};

function typeToMode(type: string): string {
  switch (type) {
    case "surah":
    case "reciter":
      return "quran";
    case "ruqyah":
      return "ruqyah";
    case "adhkar-morning":
    case "adhkar-evening":
    case "adhkar-group":
    case "dhikr-item":
      return "adhkar";
    case "name-of-allah":
      return "names";
    case "salawat":
      return "salawat";
    case "section":
      return "sections";
    default:
      return "other";
  }
}

function Highlighted({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (q.length < 2) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-sm bg-primary/15 px-0.5 text-primary">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [mode, setMode] = useState<string>("all");
  const reciterId = usePlayerStore((s) => s.reciterId);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const results = useMemo(() => searchContent(debouncedQuery), [debouncedQuery]);

  const availableModes = useMemo(() => {
    const present = new Set(results.map((r) => typeToMode(r.type)));
    return MODES.filter((m) => m.id === "all" || present.has(m.id));
  }, [results]);

  const filtered = useMemo(
    () => (mode === "all" ? results : results.filter((r) => typeToMode(r.type) === mode)),
    [results, mode],
  );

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
      case "section": return id;
      default: return "/";
    }
  };

  const getIcon = (type: string, id?: string) => {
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
      case "section": return (id && SECTION_ICONS[id]) || SearchIcon;
      default: return SearchIcon;
    }
  };

  const getPlayable = (type: string): boolean => {
    return type === "surah" || type === "ruqyah";
  };

  return (
    <div className="animate-fade-in-up space-y-5 pb-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold">البحث</h1>
        <p className="text-sm text-muted-foreground">
          ابحث في السور، القراء، الرقى، الأذكار، والصلاة على النبي ﷺ
        </p>
      </div>

      <div className="relative">
        <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          placeholder="ابحث..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-12 ps-10 text-base"
          autoFocus
          aria-label="بحث"
        />
      </div>

      {debouncedQuery && results.length === 0 && (
        <div className="py-12 text-center">
          <SearchIcon className="mx-auto mb-3 h-12 w-12 text-muted-foreground/50" aria-hidden="true" />
          <p className="text-muted-foreground">لا توجد نتائج لـ &quot;{debouncedQuery}&quot;</p>
        </div>
      )}

      {!debouncedQuery && (
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold">اقتراحات البحث</h3>
          <div className="flex flex-wrap gap-2">
            {["الفاتحة", "يس", "الملك", "الرقية", "العين", "أذكار", "العفاسي", "الحصري"].map((s) => (
              <button
                key={s}
                onClick={() => setQuery(s)}
                className="rounded-full bg-muted px-3 py-1.5 text-sm transition-all hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.95]"
              >
                {s}
              </button>
            ))}
          </div>
        </Card>
      )}

      {results.length > 0 && (
        <>
          {availableModes.length > 1 && (
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="تصفية النتائج حسب القسم"
            >
              {availableModes.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.95] ${
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}

          <p className="text-sm text-muted-foreground">{filtered.length} نتيجة</p>
          <div className="space-y-1.5">
            {filtered.map((r, idx) => {
              const Icon = getIcon(r.type, r.id);
              const playable = getPlayable(r.type);
              return (
                <Card
                  key={`${r.type}-${r.id}-${idx}`}
                  className="p-2.5 transition-all hover:border-primary/40 hover:shadow-md"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent">
                      <Icon className="h-4.5 w-4.5 text-primary-foreground" aria-hidden="true" />
                    </div>
                    <Link
                      href={getHref(r.type, r.id)}
                      className="min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <p className="truncate text-sm font-medium transition-colors hover:text-primary">
                        <Highlighted text={r.title} query={debouncedQuery} />
                      </p>
                      {r.subtitle && (
                        <p className="truncate text-xs text-muted-foreground">
                          <Highlighted text={r.subtitle} query={debouncedQuery} />
                        </p>
                      )}
                    </Link>
                    {r.category && (
                      <Badge variant="outline" className="hidden text-[10px] sm:flex">
                        {categoryLabel(r.category)}
                      </Badge>
                    )}
                    {playable && (
                      <button
                        onClick={() => handlePlay(r.type, r.id)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary transition-all hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.92]"
                        aria-label={`تشغيل ${r.title}`}
                      >
                        <Play className="h-4 w-4 fill-current text-primary-foreground" aria-hidden="true" />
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
