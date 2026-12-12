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
  BookText,
  AlertTriangle,
  CalendarCheck2,
  Hourglass,
  Tent,
  HelpCircle,
  ScrollText,
  Footprints,
  AudioLines,
  SmilePlus,
  Hand,
  Calculator,
} from "lucide-react";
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

const MODES = [
  { id: "all", label: "الكل" },
  { id: "ayah", label: "الآيات" },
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

type AyahIndexState = "idle" | "loading" | "ready" | "error";

function typeToMode(type: string): string {
  switch (type) {
    case "ayah-hit":
      return "ayah";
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
  const [quranIndex, setQuranIndex] = useState<QuranIndex | null>(null);
  const [ayahState, setAyahState] = useState<AyahIndexState>("idle");
  const reciterId = usePlayerStore((s) => s.reciterId);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const results = useMemo(() => searchContent(debouncedQuery), [debouncedQuery]);

  const cleanQuery = debouncedQuery.trim();
  const ayahEligible = cleanQuery.length >= 2;

  // Lazy-load the ayah index on the first real ayah search
  // (setState داخل دالة async وليس في جسم الأثر المتزامن)
  useEffect(() => {
    if (!ayahEligible || quranIndex || ayahState !== "idle") return;
    let alive = true;
    void (async () => {
      setAyahState("loading");
      const idx = await fetchQuranIndex();
      if (!alive) return;
      if (idx) {
        setQuranIndex(idx);
        setAyahState("ready");
      } else {
        setAyahState("error");
      }
    })();
    return () => {
      alive = false;
    };
  }, [ayahEligible, quranIndex, ayahState]);

  const ayahHits = useMemo<AyahSearchHit[]>(() => {
    if (!quranIndex || cleanQuery.length < 2) return [];
    return searchAyahs(quranIndex, debouncedQuery, 50);
  }, [quranIndex, debouncedQuery, cleanQuery]);

  const retryLoadIndex = () => setAyahState("idle");

  const availableModes = useMemo(() => {
    const present = new Set(results.map((r) => typeToMode(r.type)));
    if (ayahEligible && (ayahState === "loading" || ayahState === "ready")) {
      present.add("ayah");
    }
    return MODES.filter((m) => m.id === "all" || present.has(m.id));
  }, [results, ayahEligible, ayahState]);

  const filtered = useMemo(
    () => (mode === "all" ? results : results.filter((r) => typeToMode(r.type) === mode)),
    [results, mode],
  );

  const showAyahSection = !!debouncedQuery && (mode === "all" || mode === "ayah");
  const ayahLoading = showAyahSection && ayahEligible && ayahState === "loading";
  const globalEmpty =
    !!debouncedQuery &&
    (mode === "ayah" || filtered.length === 0) &&
    (!showAyahSection || (ayahState === "ready" && ayahHits.length === 0));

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

  return (
    <div className="animate-fade-in-up space-y-5 pb-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold">البحث</h1>
        <p className="text-sm text-muted-foreground">
          ابحث نصيًا في كل آيات القرآن، أو في السور، القراء، الرقى، الأذكار، الأقسام، والصلاة على النبي ﷺ
        </p>
      </div>

      <div className="relative">
        <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          placeholder="ابحث في الآيات والأذكار..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-12 ps-10 text-base"
          autoFocus
          aria-label="بحث"
        />
      </div>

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

      {debouncedQuery && cleanQuery.length < 2 && (
        <p className="text-xs text-muted-foreground">
          اكتب حرفين على الأقل للبحث في الآيات
        </p>
      )}

      {debouncedQuery && availableModes.length > 1 && (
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

      {/* --- Full-text ayah search (فهرس الآيات النصي) --- */}
      {showAyahSection && (
        <div aria-busy={ayahLoading} className="space-y-3">
          {ayahState === "error" && (
            <Card className="border-destructive/40 bg-destructive/5 p-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 flex-shrink-0 text-destructive" aria-hidden="true" />
                <p className="flex-1 text-sm">
                  البحث في الآيات يحتاج اتصالًا أول مرة — تعذّر تحميل فهرس الآيات.
                </p>
                <button
                  onClick={retryLoadIndex}
                  className="h-11 flex-shrink-0 rounded-lg bg-destructive/10 px-4 text-sm font-medium text-destructive transition-colors hover:bg-destructive/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                <div key={i} className="h-24 animate-pulse rounded-xl bg-muted/60" />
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
                        <Link href={href} className="group min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                          <div className="mb-1.5 flex items-center gap-2">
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
                          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-primary transition-all hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.92]"
                          aria-label={`فتح سورة ${surah?.name ?? ""} — الآية ${hit.a}`}
                        >
                          <Play className="h-4 w-4 fill-current text-primary-foreground" aria-hidden="true" />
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

      {/* --- Metadata results (السور، القراء، الأذكار، الأقسام...) --- */}
      {mode !== "ayah" && filtered.length > 0 && (
        <>
          {mode === "all" && ayahState === "ready" && ayahHits.length > 0 && (
            <h2 className="text-sm font-semibold text-muted-foreground">
              في السور والقراء والأذكار والأقسام
            </h2>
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

      {globalEmpty && (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" aria-hidden="true" />}
          title="لا توجد نتائج مطابقة"
          description={`لا توجد نتائج لـ «${debouncedQuery}» — تأقن من كتابة الكلمة، فالبحث النصي يعمل بلا تشكيل؛ جرّب كلمة واحدة قصيرة أو اكتبها بدون همزات.`}
          action={
            <button
              onClick={() => setQuery("")}
              className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              aria-label="مسح البحث"
            >
              مسح البحث
            </button>
          }
        />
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
