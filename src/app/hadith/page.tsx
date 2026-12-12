"use client";

import { useMemo, useState } from "react";
import { BookOpen, Copy, Heart, Search, Share2, ScrollText } from "lucide-react";
import { toast } from "sonner";

import { HADITHS, HADITH_THEMES, type HadithItem } from "@/data/hadiths";
import { EmptyState } from "@/components/ui/empty-state";
import { GlassCard } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { hapticSuccess, hapticTap } from "@/lib/haptics";
import { staggerStyle } from "@/lib/motion";
import { normalizeArabic } from "@/lib/search/arabic-search";
import { useHadithFavorites } from "@/lib/storage/hadiths";
import { cn } from "@/lib/utils";

// نسخ احتياطي للحافظة مع مهلة قصيرة — نفس نهج lib/share.ts
async function copyText(text: string): Promise<boolean> {
  try {
    const viaApi = await Promise.race([
      navigator.clipboard.writeText(text).then(() => true),
      new Promise<boolean>((res) => setTimeout(() => res(false), 1500)),
    ]);
    if (viaApi) return true;
  } catch {
    // نتابع للطريق القديم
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

async function shareHadith(hadith: HadithItem): Promise<void> {
  const url = `${window.location.origin}/hadith`;
  const text = `${hadith.text}\n${hadith.narrator} — ${hadith.reference}`;
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title: "أحاديث مختارة — منصة الصادق", text, url });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      // وإلا ننسخ بدلها
    }
  }
  const ok = await copyText(`${text}\n\nمنصة الصادق — أحاديث مختارة\n${url}`);
  if (ok) toast.success("تم نسخ الحديث والرابط — شاركه مع من تحب");
  else toast.error("تعذر النسخ — حاول مرة أخرى");
}

const ALL = "all";

export default function HadithPage() {
  const [activeTheme, setActiveTheme] = useState<string>(ALL);
  const [showFavorites, setShowFavorites] = useState(false);
  const [query, setQuery] = useState("");

  const { favorites, isFavorite, toggleFavorite } = useHadithFavorites();

  const filtered = useMemo(() => {
    let list = HADITHS;
    if (showFavorites) list = list.filter((h) => favorites.includes(h.id));
    if (activeTheme !== ALL) list = list.filter((h) => h.themeId === activeTheme);
    const q = query.trim();
    if (q) {
      const nq = normalizeArabic(q);
      list = list.filter((h) =>
        normalizeArabic(`${h.text} ${h.narrator} ${h.reference} ${h.benefit}`).includes(nq)
      );
    }
    return list;
  }, [activeTheme, showFavorites, query, favorites]);

  function handleCopy(hadith: HadithItem) {
    hapticTap();
    void copyText(`${hadith.text}\n${hadith.narrator} — ${hadith.reference}`).then((ok) => {
      if (ok) toast.success("تم نسخ الحديث");
      else toast.error("تعذر النسخ — حاول مرة أخرى");
    });
  }

  function handleShare(hadith: HadithItem) {
    hapticTap();
    void shareHadith(hadith);
  }

  function handleToggleFavorite(id: string) {
    toggleFavorite(id);
    if (!isFavorite(id)) hapticSuccess();
    else hapticTap();
  }

  const hasAnyFilter = activeTheme !== ALL || showFavorites || query.trim().length > 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<ScrollText className="h-6 w-6" aria-hidden="true" />}
        title="أحاديث مختارة"
        subtitle="أربعون حديثًا صحيحًا في الحياة اليومية"
      />

      {/* البحث */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في نص الحديث أو الراوي أو الفائدة…"
          aria-label="البحث في الأحاديث"
          className="glass h-11 w-full rounded-xl border border-border/60 bg-card/50 px-4 pe-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-accent"
        />
      </div>

      {/* رقائق المواضيع */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="تصفية حسب الموضوع">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            setActiveTheme(ALL);
          }}
          aria-pressed={activeTheme === ALL}
          className={cn(
            "pressable h-11 shrink-0 rounded-full px-4 text-sm font-bold transition-colors",
            activeTheme === ALL
              ? "gradient-brand text-primary-foreground shadow-glow-primary"
              : "border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
          )}
        >
          الكل ({HADITHS.length})
        </button>
        {HADITH_THEMES.map((theme) => {
          const active = activeTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                hapticTap();
                setActiveTheme(active ? ALL : theme.id);
              }}
              aria-pressed={active}
              className={cn(
                "pressable h-11 shrink-0 rounded-full px-4 text-sm font-bold transition-colors",
                active
                  ? "gradient-brand text-primary-foreground shadow-glow-primary"
                  : "border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
              )}
            >
              {theme.title}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            hapticTap();
            setShowFavorites((v) => !v);
          }}
          aria-pressed={showFavorites}
          className={cn(
            "pressable h-11 shrink-0 rounded-full px-4 text-sm font-bold transition-colors",
            showFavorites
              ? "bg-accent/15 text-accent ring-1 ring-accent/40"
              : "border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
          )}
        >
          المفضلة ({favorites.length})
        </button>
      </div>

      {/* البطاقات */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={
            showFavorites && favorites.length === 0 ? (
              <Heart className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Search className="h-6 w-6" aria-hidden="true" />
            )
          }
          title={showFavorites && favorites.length === 0 ? "لا مفضلات بعد" : "لا نتائج مطابقة"}
          description={
            showFavorites && favorites.length === 0
              ? "اضغط على أيقونة القلب في أي حديث لحفظه هنا وتسهيل مراجعته."
              : "جرّب كلمة أقصر أو غيّر الموضوع المحدد."
          }
          action={
            hasAnyFilter ? (
              <button
                type="button"
                onClick={() => {
                  setActiveTheme(ALL);
                  setShowFavorites(false);
                  setQuery("");
                }}
                className="pressable h-11 rounded-xl border border-border/60 bg-card/60 px-4 text-sm font-bold"
              >
                إظهار كل الأحاديث
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((hadith, i) => {
            const fav = isFavorite(hadith.id);
            const themeTitle = HADITH_THEMES.find((t) => t.id === hadith.themeId)?.title ?? "";
            return (
              <GlassCard key={hadith.id} lift className="animate-fade-in-up p-5" style={staggerStyle(i)}>
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
                      {themeTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(hadith.id)}
                      aria-label={fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
                      aria-pressed={fav}
                      className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-accent/10"
                    >
                      <Heart
                        className={cn("h-5 w-5", fav ? "fill-accent text-accent" : "text-muted-foreground")}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="text-base font-bold leading-relaxed sm:text-lg">{hadith.text}</p>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                    <BookOpen className="h-4 w-4 shrink-0 text-accent/70" aria-hidden="true" />
                    <span>
                      {hadith.narrator} — {hadith.reference}
                    </span>
                  </div>

                  <p className="rounded-lg bg-accent/10 px-3 py-2 text-xs leading-relaxed text-accent sm:text-sm">
                    {hadith.benefit}
                  </p>

                  <div className="flex items-center gap-2 border-t border-border/40 pt-3">
                    <button
                      type="button"
                      onClick={() => handleCopy(hadith)}
                      aria-label="نسخ الحديث"
                      className="pressable flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/50 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      نسخ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(hadith)}
                      aria-label="مشاركة الحديث"
                      className="pressable flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/50 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      مشاركة
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
