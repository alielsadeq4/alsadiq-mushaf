"use client";

// /stats — «إنجازاتي»: لوحة تجميعية قراءة-فقط لكل إشارات التقدم المحلية.
// تقرأ لقطة واحدة (StatsSnapshot) بمُهيّئ كسول + بوابة mounted عبر
// useSyncExternalStore — hydration-safe: السيرفر والعميل يعرضان نفس الـskeleton
// قبل الترطيب. لا تكتب في أي مخزن.

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  Clock,
  Flame,
  Headphones,
  Heart,
  Hourglass,
  Lock,
  Medal,
  Moon,
  ScrollText,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { StatChip } from "@/components/ui/stat-chip";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SectionTitle } from "@/components/ui/section-title";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { StreakBadge } from "@/components/progress/streak-badge";
import { cn } from "@/lib/utils";
import {
  buildStatsSnapshot,
  hasAnyActivity,
  type StatsSnapshot,
} from "@/lib/storage/stats-aggregate";

const numberFmt = new Intl.NumberFormat("ar");
const dateFmt = new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", year: "numeric" });
const fmt = (n: number) => numberFmt.format(Math.max(0, Math.round(n)));
const noopSubscribe = () => () => {};

interface AchievementBadge {
  id: string;
  title: string;
  condition: string;
  icon: LucideIcon;
  earned: boolean;
}

function buildBadges(snap: StatsSnapshot): AchievementBadge[] {
  return [
    { id: "first-hour", title: "أول ساعة استماع", condition: "استمع 60 دقيقة إجمالًا", icon: Headphones, earned: snap.listenMinutesTotal >= 60 },
    { id: "full-moon", title: "قارئ البدر", condition: "استمع 300 دقيقة إجمالًا", icon: Moon, earned: snap.listenMinutesTotal >= 300 },
    { id: "chain", title: "متسلسل", condition: "سلسلة نشاط 3 أيام", icon: Flame, earned: snap.streak >= 3 },
    { id: "steadfast", title: "مثابر", condition: "أطول سلسلة 7 أيام", icon: Medal, earned: snap.bestStreak >= 7 },
    { id: "dhikr-lover", title: "عاشق الأذكار", condition: "1000 تسبيحة في المحصلة", icon: Sparkles, earned: snap.tasbihLifetime >= 1000 },
    { id: "khatmah-starter", title: "بادئ الختمة", condition: "احفظ صفحتك الأولى", icon: BookOpen, earned: snap.pagesMemorized >= 1 },
    { id: "pages-expert", title: "خَبِير الصفحات", condition: "30 صفحة محفوظة", icon: ScrollText, earned: snap.pagesMemorized >= 30 },
    { id: "third-mushaf", title: "ثلث المصحف", condition: "200 صفحة محفوظة", icon: BookMarked, earned: snap.pagesMemorized >= 200 },
    { id: "complete", title: "مُكتمِل", condition: "ختم المصحف كاملًا — 604 صفحة", icon: Trophy, earned: snap.pagesMemorized >= 604 },
    { id: "dua-devotee", title: "دوّاعٍ", condition: "كرّر الأدعية 50 مرة", icon: Heart, earned: snap.duasRepeats >= 50 },
  ];
}

function BadgeCard({ badge }: { badge: AchievementBadge }) {
  const Icon = badge.icon;
  return (
    <GlassCard
      lift={badge.earned}
      glow={badge.earned}
      aria-disabled={!badge.earned || undefined}
      title={badge.earned ? undefined : badge.condition}
      className={cn(
        "animate-pop-in flex flex-col items-center gap-2 px-3 py-5 text-center",
        !badge.earned && "opacity-70 grayscale"
      )}
    >
      <span
        className={cn(
          "flex h-12 w-12 items-center justify-center rounded-full",
          badge.earned
            ? "gradient-brand text-primary-foreground shadow-glow-gold"
            : "bg-muted text-muted-foreground"
        )}
      >
        {badge.earned ? <Icon className="h-5 w-5" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
      </span>
      <p className={cn("text-sm font-semibold", !badge.earned && "text-muted-foreground")}>{badge.title}</p>
      <p className="text-xs text-muted-foreground">{badge.earned ? `مفتوح — ${badge.condition}` : badge.condition}</p>
    </GlassCard>
  );
}

function StatsSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-hidden>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="shimmer h-36 rounded-xl bg-muted/40" />
        <div className="shimmer h-36 rounded-xl bg-muted/40" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="shimmer h-24 rounded-xl bg-muted/40" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="shimmer h-36 rounded-xl bg-muted/40" />
        ))}
      </div>
    </div>
  );
}

export default function StatsPage() {
  // Lazy initializer + بوابة mounted (نفس نمط daily-plan): اللقطة تُبنى في أول
  // رندر عميل (buildStatsSnapshot محمية بفحص window)، وقبل انقلاب `mounted`
  // لا تُرسم (هيكل تحميل من الطرفين) — بلا أي setState داخل الأثر.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [snapshot] = useState<StatsSnapshot>(() => buildStatsSnapshot());
  const snap = mounted ? snapshot : null;

  const badges = useMemo(() => (snap ? buildBadges(snap) : []), [snap]);

  const etaText = useMemo(() => {
    if (!snap?.khatmahEtaDate) return null;
    const d = new Date(`${snap.khatmahEtaDate}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : dateFmt.format(d);
  }, [snap]);

  const isEmpty = snap !== null && !hasAnyActivity(snap);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={<Trophy className="h-6 w-6" aria-hidden />}
        title="إنجازاتي"
        subtitle="رحلتك المضيئة — أرقامك الحقيقية"
      />

      {snap === null ? (
        <StatsSkeleton />
      ) : (
        <>
          {isEmpty && (
            <EmptyState
              icon={<Sparkles className="h-8 w-8" aria-hidden />}
              title="ابدأ رحلتك — استمع، اسبح، احفظ"
              description="لا توجد أرقام بعد. كل دقيقة استماع، كل تسبيحة، وكل صفحة تحفظها ستُضاء هنا."
              action={
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button asChild className="h-11 px-6">
                    <Link href="/quran">ابدأ الاستماع</Link>
                  </Button>
                  <Button asChild variant="outline" className="h-11 px-6">
                    <Link href="/tasbih">السبحة</Link>
                  </Button>
                  <Button asChild variant="outline" className="h-11 px-6">
                    <Link href="/hifdh">الحفظ</Link>
                  </Button>
                </div>
              }
            />
          )}

          {!isEmpty && (
            <>
              {/* البطل: السلسلة + حلقة الختمة */}
              <div className="grid gap-4 md:grid-cols-2">
                <GlassCard glow className="animate-fade-in-up flex items-center gap-4 p-5">
                  <StreakBadge current={snap.streak} best={snap.bestStreak} className="shrink-0" />
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-base font-semibold">سلسلة النشاط</p>
                    <p className="text-sm text-muted-foreground">
                      {snap.streak > 0
                        ? `${fmt(snap.streak)} يوم متتالٍ — وأطول سلسلة ${fmt(snap.bestStreak)} يوم`
                        : "لا سلسلة بعد — يوم نشاط واحد يبدأها"}
                    </p>
                  </div>
                </GlassCard>

                <GlassCard className="animate-fade-in-up flex items-center gap-5 p-5">
                  <ProgressRing
                    progress={snap.khatmahPct / 100}
                    size={112}
                    strokeWidth={10}
                    centerLabel={`${fmt(snap.khatmahPct)}٪`}
                    className="shrink-0"
                  />
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-base font-semibold">الختمة</p>
                    <p className="text-sm text-muted-foreground">
                      {fmt(snap.pagesMemorized)} من 604 صفحة محفوظة
                    </p>
                    {etaText && (
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Hourglass className="h-4 w-4" aria-hidden />
                        الختمة المتوقعة: {etaText}
                      </p>
                    )}
                  </div>
                </GlassCard>
              </div>

              {/* الأرقام السريعة */}
              <section className="flex flex-col gap-4">
                <SectionTitle title="أرقامك" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  <StatChip icon={<Headphones className="h-4 w-4" aria-hidden />} value={fmt(snap.listenMinutesToday)} label="دقائق الاستماع اليوم" tone="primary" />
                  <StatChip icon={<Headphones className="h-4 w-4" aria-hidden />} value={fmt(snap.listenMinutesWeek)} label="دقائق هذا الأسبوع" />
                  <StatChip icon={<Clock className="h-4 w-4" aria-hidden />} value={fmt(snap.listenMinutesTotal)} label="دقائق الاستماع الإجمالية" tone="gold" />
                  <StatChip icon={<Sparkles className="h-4 w-4" aria-hidden />} value={fmt(snap.tasbihToday)} label="عدّ التسبيح اليوم" />
                  <StatChip icon={<Sparkles className="h-4 w-4" aria-hidden />} value={fmt(snap.tasbihLifetime)} label="التسبيح الإجمالي" />
                  <StatChip icon={<Heart className="h-4 w-4" aria-hidden />} value={fmt(snap.duasRepeats)} label="أدعية مكررة" />
                  <StatChip icon={<BookOpen className="h-4 w-4" aria-hidden />} value={fmt(snap.pagesMemorized)} label="صفحات محفوظة" />
                  <StatChip icon={<Star className="h-4 w-4" aria-hidden />} value={fmt(snap.favoritesCount)} label="آيات مفضلة" />
                </div>
              </section>
            </>
          )}

          {/* الأوسمة — تظهر دائمًا بحالتها الصادقة (مقفولة رمادية بقفل) */}
          <section className="flex flex-col gap-4">
            <SectionTitle title="الأوسمة" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {badges.map((b) => (
                <BadgeCard key={b.id} badge={b} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
