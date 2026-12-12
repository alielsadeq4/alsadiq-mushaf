"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ListChecks,
  CalendarDays,
  Sparkles,
  CloudRain,
  MoonStar,
  BookOpen,
  Sunrise,
  Moon,
  Landmark,
  ChevronRight,
  BadgeCheck,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { SectionTitle } from "@/components/ui/section-title";
import { staggerStyle } from "@/lib/motion";
import { EXTRA_ADHKAR_GROUPS } from "@/data/adhkar-extra";
import { MORNING_ADHKAR, EVENING_ADHKAR } from "@/data/adhkar";
import { PRAYER_ADHKAR_GROUPS } from "@/data/prayer-adhkar";
import { MISC_ADHKAR_GROUPS } from "@/data/misc-adhkar";

interface HubCard {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
  count: number;
  /** بطاقات المناسبات الجديدة داخل الموسوعة */
  internal?: boolean;
}

const cards: HubCard[] = [
  {
    href: "/adhkar/friday",
    icon: <CalendarDays className="h-6 w-6" aria-hidden="true" />,
    title: "أذكار ووصايا الجمعة",
    description: "الصلاة على النبي ﷺ، والساعة المستجابة، وسورة الكهف، وآداب خطبة الجمعة",
    count: EXTRA_ADHKAR_GROUPS.find((g) => g.id === "friday")!.items.length,
    internal: true,
  },
  {
    href: "/adhkar/eid",
    icon: <Sparkles className="h-6 w-6" aria-hidden="true" />,
    title: "تكبير العيد ووصف يومه",
    description: "الصيغة الثابتة عن الصحابة في العيدين ووقت التكبير وسنن اليوم",
    count: EXTRA_ADHKAR_GROUPS.find((g) => g.id === "eid")!.items.length,
    internal: true,
  },
  {
    href: "/adhkar/rain",
    icon: <CloudRain className="h-6 w-6" aria-hidden="true" />,
    title: "أذكار المطر والاستسقاء",
    description: "عند نزول المطر وبعده وحين شدته — وأدعية الاستسقاء عند القحط",
    count: EXTRA_ADHKAR_GROUPS.find((g) => g.id === "rain")!.items.length,
    internal: true,
  },
  {
    href: "/adhkar/hilal",
    icon: <MoonStar className="h-6 w-6" aria-hidden="true" />,
    title: "دعاء رؤية الهلال",
    description: "يُفتتح الشهر بالأمن والإيمان والسلامة والتوفيق لما يحب الله ويرضى",
    count: EXTRA_ADHKAR_GROUPS.find((g) => g.id === "hilal")!.items.length,
    internal: true,
  },
  {
    href: "/adhkar/khatm",
    icon: <BookOpen className="h-6 w-6" aria-hidden="true" />,
    title: "دعاء إتمام القرآن",
    description: "الدعاء المشهور عند الختمة وجلسة الدعاء التي تليها — رحمةً بالقرآن",
    count: EXTRA_ADHKAR_GROUPS.find((g) => g.id === "khatm")!.items.length,
    internal: true,
  },
];

const existingLinks: HubCard[] = [
  {
    href: "/morning",
    icon: <Sunrise className="h-6 w-6" aria-hidden="true" />,
    title: "أذكار الصباح",
    description: "تحصين الصباح بالذكر من آية الكرسي والمعوذات والأذكار المأثورة",
    count: MORNING_ADHKAR.items.length,
  },
  {
    href: "/evening",
    icon: <Moon className="h-6 w-6" aria-hidden="true" />,
    title: "أذكار المساء",
    description: "تحصين المساء ونومه — نظراؤها لأذكار الصباح في الثبات",
    count: EVENING_ADHKAR.items.length,
  },
  {
    href: "/after-prayer",
    icon: <Landmark className="h-6 w-6" aria-hidden="true" />,
    title: "أذكار بعد الصلاة",
    description: "دبر كل صلاة مكتوبة — مشتركة وخاصة بالفجر والمغرب والوتر",
    count: PRAYER_ADHKAR_GROUPS.reduce((acc, g) => acc + g.items.length, 0),
  },
  {
    href: "/adhkar-misc",
    icon: <ListChecks className="h-6 w-6" aria-hidden="true" />,
    title: "أذكار المواقف اليومية",
    description: "النوم والمنزل والطعام والسفر والكرب والأذان — من حصن المسلم",
    count: MISC_ADHKAR_GROUPS.reduce((acc, g) => acc + g.items.length, 0),
  },
];

function HubCardItem({ card, index }: { card: HubCard; index: number }) {
  return (
    <Link
      href={card.href}
      style={staggerStyle(index)}
      className="pressable block animate-pop-in rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label={`${card.title} — ${card.count} ذكرًا`}
    >
      <GlassCard lift className="h-full p-5">
        <div className="flex items-start gap-4">
          <div
            className="gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-primary-foreground shadow-glow-primary"
            aria-hidden="true"
          >
            {card.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-bold">{card.title}</h3>
              {card.internal ? (
                <BadgeCheck
                  className="h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {card.description}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground">
                {card.count} ذكرًا
              </span>
              <ChevronRight
                className="h-4 w-4 text-muted-foreground/70"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </GlassCard>
    </Link>
  );
}

export default function AdhkarHubPage() {
  const totalExtra = cards.reduce((acc, c) => acc + c.count, 0);

  return (
    <div className="animate-fade-in-up space-y-6 pb-10">
      <PageHeader
        icon={<ListChecks className="h-6 w-6" aria-hidden="true" />}
        title="موسوعة الأذكار"
        subtitle="لكل حالة ومناسبة ذِكرٌ يجيب — مناسبات وتوقيتات وصِيَغ موثقة"
      />

      <SectionTitle
        title="أذكار المناسبات"
        subtitle={`${EXTRA_ADHKAR_GROUPS.length} مناسبات — ${totalExtra} ذكرًا موثقًا`}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, i) => (
          <HubCardItem key={card.href} card={card} index={i} />
        ))}
      </div>

      <SectionTitle
        title="أقسام الأذكار الموجودة"
        subtitle="أذكار الثبات والمواقف اليومية على صفحاتها"
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {existingLinks.map((card, i) => (
          <HubCardItem key={card.href} card={card} index={i} />
        ))}
      </div>

      <GlassCard className="p-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">المصادر المعتمدة في الموسوعة: </span>
          صحيح البخاري • صحيح مسلم • سنن أبي داود • سنن النسائي • سنن الدارقطني • حصن المسلم
          للشيخ سعيد بن علي القحطاني — لا يُعتمد في المنصة أي ذكر لا أصل له في هذه الكتب.
        </p>
      </GlassCard>
    </div>
  );
}
