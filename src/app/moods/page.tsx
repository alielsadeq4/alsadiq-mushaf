"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Search,
  Play,
  BookOpen,
  Copy,
  Check,
  Share2,
  History,
  ListMusic,
  HeartPulse,
  CloudRain,
  Wheat,
  RotateCcw,
  Waves,
  Sparkles,
  Compass,
  ShieldCheck,
  ArrowLeft,
  HeartHandshake,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MOODS_GROUPS, type MoodsGroup, type MoodsCard } from "@/data/moods";
import {
  normalizeArabic,
  buildSurahQueueTracks,
  surahTracksToQueueItems,
} from "@/lib/providers/contentProvider";
import { playSurah, playAyahRange } from "@/lib/audio/playback";
import { getAudioEngine } from "@/lib/audio/engine";
import { shareAyah, shareSurah } from "@/lib/share";
import { getSurahById } from "@/data/surahs";
import type { AudioTrack } from "@/types/content";

// ============================================================================
// حالتي الآن — ثماني حالات مع مدى قرآني لكل حالة
// كل البيانات المحلية في localStorage بمفتاح sadik:moods-last (على الجهاز فقط)
// ============================================================================

const MOODS_LAST_KEY = "sadik:moods-last";
const MOODS_LAST_EVENT = "sadik:moods-last-changed";

interface LastListen {
  groupId: string;
  groupTitle: string;
  at: number;
}

/** الاشتراك في تغيّر «آخر حالة استمعتها» — حدث داخلي + storage للتبويبات الأخرى */
function subscribeMoodsLast(onChange: () => void) {
  window.addEventListener(MOODS_LAST_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(MOODS_LAST_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** قراءة آخر حالة مستمعة من localStorage — بلا فرق بين SSR والعميل */
function readMoodsLast(): LastListen | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(MOODS_LAST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LastListen;
    if (parsed && typeof parsed.groupId === "string" && typeof parsed.groupTitle === "string") {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

/** أيقونة كل مجموعة — عرض فقط، البيانات في data/moods.ts */
const GROUP_ICONS: Record<string, LucideIcon> = {
  anxiety: HeartPulse,
  sadness: CloudRain,
  rizq: Wheat,
  tawbah: RotateCcw,
  serenity: Waves,
  gratitude: Sparkles,
  decision: Compass,
  protection: ShieldCheck,
};

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicDigits(n: number): string {
  return String(n)
    .split("")
    .map((d) => AR_DIGITS[Number(d)] ?? d)
    .join("");
}

function haptic() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(35);
}

/** هل بطاقة المدى تغطي السورة كاملة؟ */
function isFullSurahCard(card: MoodsCard): boolean {
  const surah = getSurahById(card.surahId);
  return !!surah && card.fromAyah === 1 && card.toAyah === surah.ayahCount;
}

function rangeLabel(card: MoodsCard): string {
  if (card.fromAyah === card.toAyah) {
    return `سورة ${card.surahName} — الآية ${toArabicDigits(card.fromAyah)}`;
  }
  return `سورة ${card.surahName} — الآيات ${toArabicDigits(card.fromAyah)}–${toArabicDigits(card.toAyah)}`;
}

export default function MoodsPage() {
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // لوجو آخر حالة استمعتها — localStorage فقط، عبر useSyncExternalStore (بلا cascading renders)
  const last = useSyncExternalStore(subscribeMoodsLast, readMoodsLast, () => null);

  // 1) بحث فوري في أسماء الحالات — بتطبيع عربي (مشكول/مجرد)
  const filteredGroups = useMemo(() => {
    const q = normalizeArabic(query.trim());
    if (!q) return MOODS_GROUPS;
    return MOODS_GROUPS.filter((g) => {
      if (normalizeArabic(g.title).includes(q)) return true;
      if (normalizeArabic(g.description).includes(q)) return true;
      return g.cards.some((c) => normalizeArabic(c.surahName).includes(q));
    });
  }, [query]);

  // لوجو آخر حالة استمعتها — localStorage فقط
  const logLast = (group: MoodsGroup) => {
    const value: LastListen = { groupId: group.id, groupTitle: group.title, at: Date.now() };
    try {
      localStorage.setItem(MOODS_LAST_KEY, JSON.stringify(value));
      window.dispatchEvent(new Event(MOODS_LAST_EVENT));
    } catch {
      // ignore
    }
  };

  // 2) تشغيل هذا المدى — playAyahRange بالتواقيع الفعلية
  const handlePlayRange = async (group: MoodsGroup, card: MoodsCard) => {
    haptic();
    logLast(group);
    await playAyahRange(card.surahId, card.fromAyah, card.toAyah);
  };

  // 3) تشغيل السورة كاملة — playSurah
  const handlePlayFullSurah = async (group: MoodsGroup | null, surahId: number) => {
    haptic();
    if (group) logLast(group);
    await playSurah(surahId);
  };

  // 4) تشغيل المجموعة — بناء قائمة من كل بطاقات الحالة (نمط بناء القوائم نفسه)
  const handlePlayGroup = async (group: MoodsGroup) => {
    haptic();
    const tracks: AudioTrack[] = [];
    for (const card of group.cards) {
      const surahTracks = buildSurahQueueTracks(card.surahId);
      tracks.push(
        ...surahTracks.filter(
          (t) =>
            typeof t.ayahStart === "number" &&
            t.ayahStart >= card.fromAyah &&
            t.ayahStart <= card.toAyah
        )
      );
    }
    if (tracks.length === 0) {
      toast.error("لا توجد ملفات صوتية متاحة لهذه المجموعة");
      return;
    }
    const engine = getAudioEngine();
    engine.setQueue(surahTracksToQueueItems(tracks), 0);
    const lastTrack = tracks[tracks.length - 1];
    const displayTrack: AudioTrack = {
      ...tracks[0],
      id: `moods-${group.id}`,
      title: `${group.title} — مدى قرآني`,
      contentType: "ayah-range",
      ayahStart: tracks[0].ayahStart,
      ayahEnd: lastTrack.ayahEnd,
      textSource: `${group.title} — ${tracks.length} آية من نص القرآن`,
    };
    await engine.playTrack(displayTrack);
    logLast(group);
    toast.success(`تشغيل مجموعة «${group.title}» — ${tracks.length} آية`);
  };

  const handleResumeLast = () => {
    if (!last) return;
    const group = MOODS_GROUPS.find((g) => g.id === last.groupId);
    if (!group || group.cards.length === 0) return;
    void handlePlayGroup(group);
  };

  // 5) نسخ نص المدى كاملًا (نمط النسخ نفسه في صفحة الاستخارة)
  const handleCopyCard = async (card: MoodsCard) => {
    haptic();
    const text = card.verses.map((v) => `﴿ ${v.text} ﴾`).join("\n");
    try {
      await navigator.clipboard.writeText(`${text}\n\n— ${rangeLabel(card)}`);
      setCopiedId(card.id);
      toast.success("تم نسخ نص الآيات");
      setTimeout(() => setCopiedId((cur) => (cur === card.id ? null : cur)), 2000);
    } catch {
      toast.error("تعذر النسخ — انسخ النص يدويًا");
    }
  };

  // 5-ب) مشاركة الآية عبر lib/share — آية مفردة أو سورة كاملة برابط عميق
  const handleShareCard = async (card: MoodsCard) => {
    haptic();
    if (isFullSurahCard(card)) {
      await shareSurah(card.surahId);
    } else {
      await shareAyah(card.surahId, card.fromAyah);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      {/* الترويسة */}
      <div className="rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground p-6 relative overflow-hidden animate-fade-in-up">
        <div className="absolute inset-0 pattern-arabesque opacity-20" />
        <div className="relative z-10">
          <Badge variant="secondary" className="bg-primary-foreground/20 text-primary-foreground border-0 mb-2">
            <HeartHandshake className="h-3 w-3 ml-1" />
            آيات لكل حالة
          </Badge>
          <h1 className="text-3xl font-bold mb-2">حالتي الآن</h1>
          <p className="text-primary-foreground/80 text-sm">
            ثماني حالات يمرّ بها القلب — لكل حالة مدى قرآني من نص المصحف نفسه: استمع، ونسخ، وشارك.
          </p>
          <p className="text-primary-foreground/60 text-xs mt-2">
            بيانات الاستماع محفوظة على جهازك فقط — بلا حساب وبلا تتبع.
          </p>
        </div>
      </div>

      {/* آخر حالة استمعتها */}
      {last && (
        <Card className="p-4 border-gold/30 bg-gold/5 animate-fade-in-up" style={{ animationFillMode: "backwards" }}>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-xl bg-gold/15 flex items-center justify-center">
              <History className="h-5 w-5 text-gold" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">آخر حالة استمعتها</p>
              <p className="text-sm font-bold truncate">{last.groupTitle}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResumeLast}
              className="border-gold/40 bg-card/60 hover:bg-gold/10 shrink-0"
              aria-label={`استئناف الاستماع لحالة ${last.groupTitle}`}
            >
              <Play className="h-4 w-4 text-gold" />
              استئناف
            </Button>
          </div>
        </Card>
      )}

      {/* البحث الفوري */}
      <div className="relative">
        <Search
          aria-hidden
          className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن حالتك: قلق، حزن، رزق، توبة..."
          className="pr-10 rounded-2xl bg-card"
          aria-label="ابحث في أسماء الحالات"
        />
      </div>

      {/* المجموعات */}
      {filteredGroups.length === 0 ? (
        <Card className="p-8 text-center rounded-2xl">
          <Search className="h-8 w-8 text-muted-foreground/50 mx-auto mb-3" />
          <p className="text-sm font-semibold mb-1">لا توجد حالة مطابقة</p>
          <p className="text-xs text-muted-foreground">
            جرّب كلمة أخرى مثل: قلق، حزن، رزق، توبة، سكينة، حمد.
          </p>
        </Card>
      ) : (
        filteredGroups.map((group, gi) => {
          const Icon = GROUP_ICONS[group.id] ?? Sparkles;
          const fullSurah = group.fullSurahId ? getSurahById(group.fullSurahId) : null;
          return (
            <section
              key={group.id}
              id={`moods-${group.id}`}
              className="space-y-3 scroll-mt-24 animate-fade-in-up"
              style={{ animationDelay: `${Math.min(gi * 70, 350)}ms`, animationFillMode: "backwards" }}
            >
              {/* رأس المجموعة */}
              <div className="rounded-2xl border border-gold/20 bg-gold/5 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15">
                    <Icon className="h-5 w-5 text-gold" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold">{group.title}</h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {group.description}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {group.cards.length > 0 && (
                    <Button
                      size="sm"
                      onClick={() => void handlePlayGroup(group)}
                      aria-label={`تشغيل مجموعة ${group.title} كاملة`}
                    >
                      <ListMusic className="h-4 w-4" />
                      تشغيل المجموعة
                    </Button>
                  )}
                  {fullSurah && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handlePlayFullSurah(group, fullSurah.id)}
                      className="border-gold/40 bg-card/60 hover:bg-gold/10"
                      aria-label={`تشغيل سورة ${fullSurah.name} كاملة`}
                    >
                      <BookOpen className="h-4 w-4 text-gold" />
                      سورة {fullSurah.name} كاملة
                    </Button>
                  )}
                </div>
              </div>

              {/* بطاقات المدى */}
              {group.cards.map((card) => (
                <Card key={card.id} className="p-4 rounded-2xl border-r-2 border-r-gold/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[11px] text-muted-foreground">
                      {rangeLabel(card)}
                    </Badge>
                    {isFullSurahCard(card) && (
                      <Badge className="border-0 bg-gold text-[10px] font-bold text-[#0E0E12]">
                        السورة كاملة
                      </Badge>
                    )}
                  </div>
                  {card.note && (
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground flex items-start gap-1.5">
                      <span aria-hidden className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                      <span>{card.note}</span>
                    </p>
                  )}
                  <div className="mt-3 space-y-1">
                    {card.verses.map((v) => (
                      <p key={v.ayah} className="quran-text text-lg leading-loose text-foreground">
                        {v.text}
                        <span className="text-sm text-gold" aria-label={`الآية ${toArabicDigits(v.ayah)}`}>
                          {" "}
                          ﴿{toArabicDigits(v.ayah)}﴾
                        </span>
                      </p>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handlePlayRange(group, card)}
                      className="border-gold/40 bg-card/60 hover:bg-gold/10"
                      aria-label={`تشغيل ${rangeLabel(card)}`}
                    >
                      <Play className="h-4 w-4 text-gold" />
                      تشغيل هذا المدى
                    </Button>
                    {!isFullSurahCard(card) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handlePlayFullSurah(group, card.surahId)}
                        aria-label={`تشغيل سورة ${card.surahName} كاملة`}
                      >
                        <BookOpen className="h-4 w-4" />
                        السورة كاملة
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleCopyCard(card)}
                      aria-label={`نسخ ${rangeLabel(card)}`}
                    >
                      {copiedId === card.id ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      {copiedId === card.id ? "تم النسخ" : "نسخ"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleShareCard(card)}
                      aria-label={`مشاركة ${rangeLabel(card)}`}
                    >
                      <Share2 className="h-4 w-4" />
                      مشاركة
                    </Button>
                  </div>
                </Card>
              ))}

              {/* بطاقة الإحالة — لقسم الاستخارة أو الرقية بلا تكرار محتوى */}
              {group.referral && (
                <Link
                  href={group.referral.href}
                  className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 rounded-2xl"
                  aria-label={`${group.referral.title} — الانتقال إلى ${group.referral.href}`}
                >
                  <Card
                    className={cn(
                      "p-4 rounded-2xl border-gold/40 bg-gradient-to-br from-gold/10 via-transparent to-gold/5",
                      "transition-colors hover:bg-gold/15"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/20">
                        <Icon className="h-5 w-5 text-gold" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold">{group.referral.title}</h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {group.referral.description}
                        </p>
                        <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold">
                          {group.referral.cta}
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
