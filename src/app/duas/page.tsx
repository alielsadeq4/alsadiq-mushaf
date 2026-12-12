"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookHeart,
  Compass,
  Copy,
  DoorOpen,
  HeartHandshake,
  Mountain,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { GlowButton } from "@/components/ui/glow-button";
import { Input } from "@/components/ui/input";
import { SectionTitle } from "@/components/ui/section-title";
import { EmptyState } from "@/components/ui/empty-state";
import { StatChip } from "@/components/ui/stat-chip";
import { DuaCard } from "@/components/duas/dua-card";
import { RABBANA_DUAS, DUA_THEMES, getDuasByTheme, type DuaItem } from "@/data/rabbana-duas";
import { SURAHS } from "@/data/surahs";
import { duasStorage } from "@/lib/storage/duas";
import { hapticTap, hapticSuccess } from "@/lib/haptics";
import { cn } from "@/lib/utils";

// «أدعية قرآنية» — صفحة أدعية «ربَّنا» الخالدة من القرآن
// كل النصوص القرآنية حرفية من chunk-*.json (انظر src/data/rabbana-duas.ts)

const THEME_ICONS: Record<string, LucideIcon> = {
  Compass,
  Wheat,
  HeartHandshake,
  Sparkles,
  DoorOpen,
  ShieldCheck,
  Mountain,
  Users,
};

/** تطبيع عربي للبحث: إزالة التشكيل والعلامات العثمانية وتوحيد الحروف */
function normalizeArabic(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "") // تشكيل وعلامات وتطويل
    .replace(/[\u0671\u0623\u0625\u0622]/g, "\u0627") // ٱ أ إ آ → ا
    .replace(/\u0629/g, "\u0647") // ة → ه
    .replace(/\u0649/g, "\u064A"); // ى → ي
}

/** نسخ إلى الحافظة مع مسار احتياطي — نفس نمط src/lib/share.ts */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    const viaApi = await Promise.race([
      navigator.clipboard.writeText(text).then(() => true),
      new Promise<boolean>((res) => setTimeout(() => res(false), 1500)),
    ]);
    if (viaApi) return true;
  } catch {
    // نمرر للمسار الاحتياطي
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function DuasPage() {
  const [activeTheme, setActiveTheme] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [repeatCounts, setRepeatCounts] = useState<Record<string, number>>({});

  // Hydration-safe: البيانات المحلية تُقرأ بعد التركيب فقط — setState داخل
  // ردّ requestAnimationFrame وليس في جسم الأثر المتزامن
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setFavorites(duasStorage.getFavorites());
      setRepeatCounts(duasStorage.getRepeatCounts());
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const surahNameById = useMemo(() => new Map(SURAHS.map((s) => [s.id, s.name])), []);

  const themeCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of RABBANA_DUAS) map.set(d.themeId, (map.get(d.themeId) ?? 0) + 1);
    return map;
  }, []);

  const filtered = useMemo(() => {
    const base = getDuasByTheme(activeTheme);
    const q = normalizeArabic(query.trim());
    if (!q) return base;
    return base.filter((d) => {
      const surahName = surahNameById.get(d.surahId) ?? "";
      return (
        normalizeArabic(d.text).includes(q) ||
        normalizeArabic(d.contextLine).includes(q) ||
        normalizeArabic(surahName).includes(q)
      );
    });
  }, [activeTheme, query, surahNameById]);

  const isGrouped = activeTheme === "all" && !query.trim();
  const groups = useMemo(() => {
    if (!isGrouped) return [];
    return DUA_THEMES.map((t) => ({
      theme: t,
      items: filtered.filter((d) => d.themeId === t.id),
    })).filter((g) => g.items.length > 0);
  }, [isGrouped, filtered]);

  // الأفعال — handlers موحّدة تمرر للبطاقات
  const handleCopy = useCallback(async (dua: DuaItem, surahName: string) => {
    const text = `﴿ ${dua.text} ﴾\n\nسورة ${surahName} — الآية ${dua.ayahNumber}\n— «أدعية قرآنية» من منصة الصادق`;
    const ok = await copyToClipboard(text);
    if (ok) {
      hapticSuccess();
      toast.success("تم نسخ الدعاء — اجعله حصنًا لك");
    } else {
      toast.error("تعذر النسخ — حاول مرة أخرى");
    }
  }, []);

  const handleShare = useCallback(async (dua: DuaItem, surahName: string) => {
    const text = `﴿ ${dua.text} ﴾\n\nسورة ${surahName} — الآية ${dua.ayahNumber}`;
    const title = `دعاء من سورة ${surahName} — الآية ${dua.ayahNumber}`;
    const url = `${window.location.origin}/quran/${dua.surahId}?ayah=${dua.ayahNumber}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        // نمرر للنسخ
      }
    }
    const ok = await copyToClipboard(`${text}\n\n${title}\n${url}`);
    if (ok) {
      toast.success("تم نسخ الدعاء والرابط — شاركه مع من تحب");
    } else {
      toast.error("تعذر النسخ — حاول مرة أخرى");
    }
  }, []);

  const handleToggleFavorite = useCallback((duaId: string) => {
    const nowFavorite = duasStorage.toggleFavorite(duaId);
    setFavorites(duasStorage.getFavorites());
    if (nowFavorite) {
      hapticSuccess();
      toast.success("حُفظ الدعاء في المفضلة");
    }
  }, []);

  const handleRepeat = useCallback((duaId: string) => {
    const next = duasStorage.incrementRepeat(duaId);
    setRepeatCounts((c) => ({ ...c, [duaId]: next }));
    hapticTap();
  }, []);

  const handleResetRepeat = useCallback((duaId: string) => {
    duasStorage.resetRepeat(duaId);
    setRepeatCounts((c) => {
      const next = { ...c };
      delete next[duaId];
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setActiveTheme("all");
    setQuery("");
    hapticTap();
  }, []);

  const activeThemeData = DUA_THEMES.find((t) => t.id === activeTheme);

  const renderGrid = (items: DuaItem[], startIndex = 0) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((dua, i) => (
        <DuaCard
          key={dua.id}
          dua={dua}
          surahName={surahNameById.get(dua.surahId) ?? ""}
          themeTitle={DUA_THEMES.find((t) => t.id === dua.themeId)?.title ?? ""}
          index={startIndex + i}
          isFavorite={favorites.includes(dua.id)}
          repeatCount={repeatCounts[dua.id] ?? 0}
          onToggleFavorite={handleToggleFavorite}
          onRepeat={handleRepeat}
          onResetRepeat={handleResetRepeat}
          onCopy={handleCopy}
          onShare={handleShare}
        />
      ))}
    </div>
  );

  return (
    <div className="animate-fade-in-up space-y-6 pb-8">
      <PageHeader
        icon={<BookHeart className="h-6 w-6" aria-hidden="true" />}
        title="أدعية قرآنية"
        subtitle="«ربنا» الذي علّمنا إياه الله في كتابه — أدعية الأنبياء والمؤمنين من الألف إلى الياء"
      />

      {/* إحصاءات سريعة */}
      <div className="flex flex-wrap gap-3">
        <StatChip
          value={RABBANA_DUAS.length}
          label="دعاءً قرآنيًا"
          icon={<BookHeart className="h-4 w-4" aria-hidden="true" />}
          tone="primary"
        />
        <StatChip value={DUA_THEMES.length} label="محاور في الحياة" />
        <StatChip
          value={favorites.length}
          label="محفوظة في مفضلتك"
          tone="gold"
        />
      </div>

      {/* البحث */}
      <GlassCard className="relative flex items-center p-1">
        <Search
          className="absolute start-3.5 h-5 w-5 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في نص الدعاء أو سياقه أو اسم السورة…"
          className="h-11 rounded-xl border-0 bg-transparent px-4 ps-11 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
          aria-label="بحث في الأدعية القرآنية"
        />
      </GlassCard>

      {/* رقائق المحاور */}
      <div
        className="flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="تصفية الأدعية حسب المحور"
      >
        <button
          type="button"
          onClick={() => setActiveTheme("all")}
          aria-pressed={activeTheme === "all"}
          className={cn(
            "pressable flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold",
            activeTheme === "all"
              ? "gradient-brand border-transparent text-primary-foreground shadow-glow-primary"
              : "border-border/60 bg-card/60 text-muted-foreground hover:border-accent/40 hover:text-foreground"
          )}
        >
          الكل
          <span className="text-xs opacity-80">{RABBANA_DUAS.length}</span>
        </button>
        {DUA_THEMES.map((t) => {
          const Icon = THEME_ICONS[t.icon];
          const isActive = activeTheme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTheme(t.id)}
              aria-pressed={isActive}
              className={cn(
                "pressable flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold",
                isActive
                  ? "gradient-brand border-transparent text-primary-foreground shadow-glow-primary"
                  : "border-border/60 bg-card/60 text-muted-foreground hover:border-accent/40 hover:text-foreground"
              )}
            >
              {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
              {t.title}
              <span className="text-xs opacity-80">{themeCounts.get(t.id) ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* المحتوى */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" aria-hidden="true" />}
          title="لا نتائج مطابقة"
          description="لم نجد دعاءً يطابق بحثك — جرّب كلمة أبسط مثل «ربنا» أو «المغفرة»، أو أعد ضبط التصفية."
          action={
            <GlowButton onClick={resetFilters} aria-label="عرض كل الأدعية">
              عرض كل الأدعية
            </GlowButton>
          }
        />
      ) : isGrouped ? (
        <div className="space-y-10">
          {groups.map((g) => (
            <section key={g.theme.id} aria-label={g.theme.title}>
              <SectionTitle
                title={g.theme.title}
                subtitle={`${g.items.length} دعاءً في هذا المحور`}
              />
              {renderGrid(g.items)}
            </section>
          ))}
        </div>
      ) : (
        <section aria-label={activeThemeData ? activeThemeData.title : "نتائج البحث"}>
          <SectionTitle
            title={activeThemeData ? activeThemeData.title : "نتائج البحث"}
            subtitle={`${filtered.length} دعاءً`}
          />
          {renderGrid(filtered)}
        </section>
      )}
    </div>
  );
}
