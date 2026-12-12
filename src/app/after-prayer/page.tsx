"use client";

import { useState, useMemo } from "react";
import { BellRing, Info } from "lucide-react";
import { GlassCard, FamilyPageHeader, AdhkarPlayer } from "@/components/azkar/adhkar-player";
import { cn } from "@/lib/utils";
import { PRAYER_ADHKAR_GROUPS } from "@/data/prayer-adhkar";
import type { AdhkarSet } from "@/types/content";

export default function AfterPrayerPage() {
  const [activeId, setActiveId] = useState(PRAYER_ADHKAR_GROUPS[0].id);

  // نبني AdhkarSet متوافقًا مع AdhkarPlayer من المجموعة النشطة
  const activeSet = useMemo<AdhkarSet>(() => {
    const group =
      PRAYER_ADHKAR_GROUPS.find((g) => g.id === activeId) ?? PRAYER_ADHKAR_GROUPS[0];
    return {
      id: group.id,
      title: group.title,
      category: "morning-azkar", // حقل تقني غير مستخدم في العرض
      description: group.description,
      source: group.source,
      items: group.items,
    };
  }, [activeId]);

  const totalItems = PRAYER_ADHKAR_GROUPS.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      {/* Header — لافتة العائلة الموحّدة */}
      <FamilyPageHeader
        icon={<BellRing className="h-3 w-3 ml-1" aria-hidden="true" />}
        label="أذكار ما بعد الصلاة"
        title="أذكار بعد كل صلاة"
        description="أذكار ثابتة تقال بعد التسليم قبل الانصراف — تسبيحٌ بأجْب، وتمامُ المئة، والصلاة على النبي ﷺ — كلها موثقة من صحيح مسلم وسنن أبي داود والترمذي والنسائي."
        source="حصن المسلم"
        itemCount={totalItems}
      />

      {/* Timing note */}
      <GlassCard className="p-4 border-gold/30">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-gold/15 border border-gold/30 h-11 w-11 flex items-center justify-center flex-shrink-0">
            <Info className="h-5 w-5 text-gold" aria-hidden="true" />
          </span>
          <div className="text-sm leading-relaxed">
            <p className="font-semibold mb-1">متى تقال هذه الأذكار؟</p>
            <p className="text-muted-foreground text-xs md:text-sm">
              بعد السلام من الصلاة المكتوبة وقبل الانصراف من مكانه — دُبُر الصلاة كما ورد
              في الأحاديث، سواء كنت مصليًا فرادي أو جماعة.
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Group tabs */}
      <div
        className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        role="tablist"
        aria-label="مجموعات أذكار بعد الصلاة"
      >
        {PRAYER_ADHKAR_GROUPS.map((g, idx) => {
          const active = g.id === activeId;
          return (
            <button
              key={g.id}
              role="tab"
              aria-selected={active}
              onClick={() => setActiveId(g.id)}
              style={{ animationDelay: `${idx * 50}ms`, animationFillMode: "both" }}
              className={cn(
                "flex-shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold transition-all border animate-fade-in-up active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-ring",
                active
                  ? "bg-primary text-primary-foreground border-primary shadow-md shadow-burgundy/30"
                  : "bg-card/70 text-muted-foreground border-border/70 hover:border-gold/50 hover:text-foreground"
              )}
            >
              {g.title}
              <span
                className={cn(
                  "mx-1 text-[10px] tabular-nums rounded-full px-1.5 py-0.5",
                  active ? "bg-primary-foreground/20" : "bg-muted/70"
                )}
              >
                {g.items.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active group description */}
      <p className="text-sm text-muted-foreground leading-relaxed px-1">
        {activeSet.description}
      </p>

      {/* Sequential player */}
      <AdhkarPlayer adhkarSet={activeSet} themeColor="burgundy" />

      {/* Sources footer */}
      <GlassCard className="p-4">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <span className="font-semibold text-foreground">المصادر المعتمدة لهذا القسم: </span>
          صحيح مسلم • صحيح البخاري • سنن أبي داود • سنن الترمذي (حسن صحيح) • النسائي في عمل
          اليوم والليلة (صحيح) — وفق ترتيب حصن المسلم للشيخ سعيد بن علي القحطاني. لا يُعتمد
          في المنصة أي ذكر لا أصل له في هذه الكتب.
        </p>
      </GlassCard>
    </div>
  );
}
