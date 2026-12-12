"use client";

import { useState, useMemo } from "react";
import {
  MoonStar,
  Home,
  Utensils,
  Plane,
  HeartHandshake,
  BellRing,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { GlassCard, FamilyPageHeader, AdhkarPlayer } from "@/components/azkar/adhkar-player";
import { cn } from "@/lib/utils";
import { MISC_ADHKAR_GROUPS } from "@/data/misc-adhkar";
import type { AdhkarSet } from "@/types/content";

/** ميدالية أيقونية لكل موقف يومي */
const GROUP_ICONS: Record<string, LucideIcon> = {
  "sleep-wake": MoonStar,
  "home-mosque": Home,
  "food-clothes": Utensils,
  travel: Plane,
  distress: HeartHandshake,
  "adhan-prayer": BellRing,
};

export default function MiscAdhkarPage() {
  const [activeId, setActiveId] = useState<string | null>(null);

  const activeGroup = useMemo(
    () => MISC_ADHKAR_GROUPS.find((g) => g.id === activeId) ?? null,
    [activeId]
  );

  const activeSet = useMemo<AdhkarSet | null>(() => {
    if (!activeGroup) return null;
    return {
      id: activeGroup.id,
      title: activeGroup.title,
      category: "morning-azkar", // حقل تقني غير مستخدم في العرض
      description: activeGroup.description,
      source: activeGroup.source,
      items: activeGroup.items,
    };
  }, [activeGroup]);

  const totalItems = MISC_ADHKAR_GROUPS.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      {/* Header — لافتة العائلة الموحّدة */}
      <FamilyPageHeader
        icon={<BellRing className="h-3 w-3 ml-1" aria-hidden="true" />}
        label="أذكار متنوعة"
        title="أذكار المواقف اليومية"
        description="أذكار النوم والاستيقاظ، والمنزل والمسجد، والطعام واللباس، والسفر، والكرب والاستخارة، والأذان — مواقف يومك كله معلَّقة بذكر الله، من حصن المسلم."
        source="حصن المسلم"
        itemCount={totalItems}
      />

      {/* Group selection — بطاقات بميداليات أيقونية */}
      {activeGroup === null && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {MISC_ADHKAR_GROUPS.map((g, idx) => {
            const Icon = GROUP_ICONS[g.id] ?? BellRing;
            return (
              <button
                key={g.id}
                onClick={() => setActiveId(g.id)}
                aria-label={`فتح مجموعة: ${g.title}`}
                style={{ animationDelay: `${idx * 60}ms`, animationFillMode: "both" }}
                className="text-right group animate-fade-in-up focus-visible:outline-2 focus-visible:outline-ring rounded-2xl"
              >
                <GlassCard className="h-full p-5 group-hover:border-gold/50 group-hover:shadow-md group-active:scale-[0.98] transition-all overflow-hidden">
                  <div className="absolute inset-0 pattern-arabesque opacity-[0.05] pointer-events-none" aria-hidden="true" />
                  <div className="relative z-10 flex items-start gap-4">
                    {/* Icon medallion */}
                    <span className="relative rounded-2xl bg-gold/15 border border-gold/30 h-12 w-12 flex items-center justify-center flex-shrink-0 group-hover:bg-gold/25 transition-colors">
                      <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
                      <span
                        className="absolute -top-1.5 -left-1.5 h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center tabular-nums"
                        aria-hidden="true"
                      >
                        {idx + 1}
                      </span>
                    </span>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base mb-1 group-hover:text-primary transition-colors leading-relaxed">
                        {g.title}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{g.description}</p>
                      <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1.5">
                        <span className="inline-block h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
                        {g.items.length} ذكرًا • {g.source}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-gold group-hover:-translate-x-1 transition-all flex-shrink-0 mt-3" aria-hidden="true" />
                  </div>
                </GlassCard>
              </button>
            );
          })}
        </div>
      )}

      {/* Active group player */}
      {activeGroup !== null && activeSet !== null && (
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold leading-relaxed">{activeGroup.title}</h2>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {activeGroup.items.length} ذكرًا • {activeGroup.source}
              </p>
            </div>
            <button
              onClick={() => setActiveId(null)}
              aria-label="العودة إلى كل المواقف"
              className={cn(
                "flex-shrink-0 inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:border-gold/50 hover:text-foreground transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-ring"
              )}
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              كل المواقف
            </button>
          </div>
          <AdhkarPlayer adhkarSet={activeSet} themeColor="burgundy" />
        </>
      )}

      {/* Sources footer */}
      <GlassCard className="p-4">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <span className="font-semibold text-foreground">المصادر المعتمدة لهذا القسم: </span>
          صحيح البخاري • صحيح مسلم • سنن أبي داود • سنن الترمذي • ابن ماجه (حسن) — وفق ترتيب
          حصن المسلم للشيخ سعيد بن علي القحطاني. لا يُعتمد في المنصة أي ذكر لا أصل له في هذه
          الكتب.
        </p>
      </GlassCard>
    </div>
  );
}
