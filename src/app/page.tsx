"use client";

import Link from "next/link";
import { useState, useEffect, type ComponentProps } from "react";
import {
  BookOpen,
  Shield,
  ShieldCheck,
  Sunrise,
  Moon,
  MoonStar,
  Heart,
  Play,
  ChevronLeft,
  Clock,
  Search,
  WifiOff,
  UserX,
  ScanEye,
  AudioLines,
  ListMusic,
  Hand,
  Sparkles,
  Library,
  BookMarked,
  Baby,
  CircleDot,
  Compass,
  BellRing,
  ListChecks,
  CalendarCheck2,
  Hourglass,
  Tent,
  HelpCircle,
  ScrollText,
  Footprints,
  AudioWaveform,
  SmilePlus,
  PersonStanding,
  Calculator,
  BookHeart,
  BookType,
  Quote,
  GraduationCap,
  CalendarDays,
  CompassIcon,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useLibraryStore } from "@/stores/library";
import { usePlayerStore } from "@/stores/player";
import { getAudioEngine } from "@/lib/audio/engine";
import { buildSurahTrack } from "@/lib/providers/contentProvider";
import { playSurah } from "@/lib/audio/playback";
import { SURAHS } from "@/data/surahs";
import { getRamadanStatus, type RamadanStatus } from "@/lib/hijri";
import { DailyAyahCard } from "@/components/home/daily-ayah-card";
import { WelcomeSheet } from "@/components/onboarding/welcome-sheet";
import { ArabesqueDivider, BismillahOrnament } from "@/components/decor/ornaments";

/* ================= SDS-2 «الفخامة الهادئة» — local primitives ================= */

const GRADIENT_BRAND = "bg-gradient-to-br from-burgundy via-[#8B1A2B] to-gold";
const TEXT_GRADIENT_GOLD =
  "bg-gradient-to-br from-[#F3DCA8] via-gold to-[#B08A45] bg-clip-text text-transparent";

/** Entrance stagger — uses the existing `animate-fade-in-up` keyframes. */
const entrance = (i: number) => ({
  animationDelay: `${i * 70}ms`,
  animationFillMode: "both" as const,
});

const gridEntrance = (i: number) => ({
  animationDelay: `${Math.min(i * 45, 420)}ms`,
  animationFillMode: "both" as const,
});

/** GlassCard — quiet-luxury glass surface with a gentle lift on hover. */
function GlassCard({ className, ...props }: ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        "relative overflow-hidden gap-0 rounded-2xl border-border/70 bg-card/80 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-xl hover:shadow-gold/15",
        className
      )}
      {...props}
    />
  );
}

/** SectionTitle — centered heading with a gold diamond ornament. */
function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="text-center animate-fade-in-up">
      <h2
        className="text-xl md:text-2xl font-bold tracking-tight"
        style={{ fontFamily: "var(--font-arabic)" }}
      >
        {title}
      </h2>
      <div className="mt-2.5 flex items-center justify-center gap-2" aria-hidden="true">
        <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold/70" />
        <span className="h-1.5 w-1.5 rotate-45 bg-gold shadow-[0_0_6px_rgba(201,161,90,0.55)]" />
        <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold/70" />
      </div>
      {subtitle && <p className="mt-2 text-center text-sm text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

const SECTION_ITEMS = [
  {
    href: "/quran",
    title: "القرآن الكريم",
    desc: "114 سورة كاملة آيةً آية، بأصوات نخبة من القراء المتقنين",
    icon: BookOpen,
    tint: "from-burgundy to-gold",
  },
  {
    href: "/ruqyah",
    title: "الرقية الشرعية",
    desc: "رقى موثقة من الكتاب والسنة — آيات الحفظ والشفا",
    icon: Shield,
    tint: "from-emerald-700 to-emerald-900",
  },
  {
    href: "/morning",
    title: "أذكار الصباح",
    desc: "حصن المسلم — ورد يومك بترتيب وأذكار موثقة",
    icon: Sunrise,
    tint: "from-amber-500 to-orange-700",
  },
  {
    href: "/evening",
    title: "أذكار المساء",
    desc: "حصن المسلم — ورد آخر يومك قبل النوم",
    icon: Moon,
    tint: "from-indigo-700 to-purple-900",
  },
  {
    href: "/salawat",
    title: "الصلاة على النبي ﷺ",
    desc: "عشر صيغ موثقة بعدّاد سهل وإحصاء لما سبق",
    icon: Heart,
    tint: "from-rose-600 to-rose-900",
  },
  {
    href: "/after-prayer",
    title: "أذكار بعد كل صلاة",
    desc: "أذكار التسليم المشتركة وزيادات الفجر والمغرب — موثقة من مسلم وغيره",
    icon: BellRing,
    tint: "from-teal-700 to-teal-900",
  },
  {
    href: "/names",
    title: "أسماء الله الحسنى",
    desc: "تسعة وتسعون اسمًا بمعانٍ مختصرة وسبحة لكل اسم محفوظة على جهازك",
    icon: Sparkles,
    tint: "from-gold to-burgundy",
  },
  {
    href: "/adhkar-misc",
    title: "أذكار متنوعة",
    desc: "النوم والاستيقاظ والمنزل والطعام والسفر والكرب والاستخارة — من حصن المسلم",
    icon: ListChecks,
    tint: "from-emerald-700 to-emerald-900",
  },
  {
    href: "/daily-plan",
    title: "الورد اليومي",
    desc: "خطة يومية تجمع القرآن والأذكار في ورد واحد يناسب وقتك",
    icon: CalendarCheck2,
    tint: "from-amber-500 to-orange-700",
  },
  {
    href: "/fasting",
    title: "الصيام",
    desc: "أحكام الصيام وفضله وأذكار الاستعداد لشهر الصيام",
    icon: Hourglass,
    tint: "from-teal-700 to-teal-900",
  },
  {
    href: "/hajj",
    title: "الحج والعمرة",
    desc: "مناسك الحج والعمرة خطوة بخطوة مع أدعية مأثورة",
    icon: Tent,
    tint: "from-emerald-700 to-emerald-900",
  },
  {
    href: "/istikhara",
    title: "الاستخارة",
    desc: "دعاء الاستخارة وصيغته مع إرشاد مختصر قبل القرار",
    icon: HelpCircle,
    tint: "from-indigo-700 to-purple-900",
  },
  {
    href: "/prophets",
    title: "قصص الأنبياء",
    desc: "قصص الأنبياء عليهم السلام من القرآن الكريم",
    icon: ScrollText,
    tint: "from-rose-600 to-rose-900",
  },
  {
    href: "/sirah",
    title: "السيرة النبوية",
    desc: "رحلة في سيرة النبي ﷺ — من المولد إلى النبوغة",
    icon: Footprints,
    tint: "from-burgundy to-gold",
  },
  {
    href: "/tajweed",
    title: "التجويد",
    desc: "قواعد التجويد شرحًا وتطبيقًا مع نماذج مسموعة",
    icon: AudioWaveform,
    tint: "from-gold to-burgundy",
  },
  {
    href: "/moods",
    title: "حالتي الآن",
    desc: "اختر ما تشعر به الآن ليرشدك إلى الأذكار والآيات المناسبة",
    icon: SmilePlus,
    tint: "from-amber-500 to-orange-700",
  },
  {
    href: "/prayer-guide",
    title: "تعليم الصلاة",
    desc: "تعلم الوضوء والصلاة خطوة بخطوة بالأدلة",
    icon: PersonStanding,
    tint: "from-teal-700 to-teal-900",
  },
  {
    href: "/zakat",
    title: "حاسبة الزكاة",
    desc: "احسب زكاة المال والذهب والفضة والتجارة بدقة",
    icon: Calculator,
    tint: "from-emerald-700 to-emerald-900",
  },
  {
    href: "/adhkar",
    title: "موسوعة الأذكار",
    desc: "أذكار الجمعة والعيد والمطر والاستسقاء وإتمام القرآن — من حصن المسلم والصحيحين",
    icon: BookMarked,
    tint: "from-amber-500 to-orange-700",
  },
  {
    href: "/calendar",
    title: "التقويم الهجري",
    desc: "الأشهر والمناسبات الإسلامية والأيام البيض — حساب محلي يعمل بلا إنترنت",
    icon: CalendarDays,
    tint: "from-teal-700 to-teal-900",
  },
  {
    href: "/duas",
    title: "أدعية القرآن",
    desc: "أدعية «ربنا» في القرآن كاملًا بسياق نزولها — نسخًا ومشاركة",
    icon: BookHeart,
    tint: "from-indigo-700 to-purple-900",
  },
  {
    href: "/hadith",
    title: "أحاديث مختارة",
    desc: "أربعون حديثًا صحيحًا في مواضيع الحياة مع فائدة عملية لكل حديث",
    icon: Quote,
    tint: "from-rose-600 to-rose-900",
  },
  {
    href: "/learn",
    title: "التعلّم",
    desc: "الوضوء والصلاة خطوة بخطوة بالصيغ المشهورة من البخاري ومسلم",
    icon: GraduationCap,
    tint: "from-gold to-burgundy",
  },
  {
    href: "/qibla",
    title: "القبلة",
    desc: "بوصلة حية لاتجاه الكعبة مع بُعد مكة عن موقعك — بلا إنترنت",
    icon: CompassIcon,
    tint: "from-emerald-700 to-emerald-900",
  },
  {
    href: "/stats",
    title: "إحصائياتي",
    desc: "إنجازاتك في مكان واحد: دقائق الاستماع والتسبيح وصفحات الختمة والأوسمة",
    icon: Trophy,
    tint: "from-amber-500 to-orange-700",
  },
  {
    href: "/tahseen",
    title: "التحصين",
    desc: "صيغ الوقاية الموثقة مع قائمة يومية وسلسلة التزام",
    icon: ShieldCheck,
    tint: "from-teal-700 to-teal-900",
  },
  {
    href: "/mushaf",
    title: "المصحف الورقي",
    desc: "604 صفحات بترقيم المصحف المدني، مربوطة بختمتك",
    icon: BookType,
    tint: "from-burgundy to-gold",
  },
];

const FEATURES = [
  {
    icon: AudioLines,
    title: "تلاوات خالصة وموثوقة",
    desc: "التسجيلات من QuranicAudio المجانية، والنص عثماني من قطر — بدون أي إعلانات أو مقاطع مزعجة.",
  },
  {
    icon: WifiOff,
    title: "يعمل بدون إنترنت",
    desc: "نزّل أي سورة أو رقية واستمع إليها لاحقًا دون اتصال — كل النصوص مخزنة داخل التطبيق.",
  },
  {
    icon: UserX,
    title: "بلا حساب ولا تتبع",
    desc: "لا تسجيل ولا بريد ولا كوكيز تتبع. بياناتك (مكتبتك وسجلك) تبقى على جهازك فقط.",
  },
  {
    icon: ScanEye,
    title: "النص يتبع التلاوة",
    desc: "اقرأ مع التلاوة — تُميَّز الآية الجارية وتُتابع الشاشة تلقائيًا، مع تفسير ميسر لكل آية.",
  },
];

const STEPS = [
  {
    icon: ListMusic,
    title: "اختر ما تريد",
    desc: "سورة، رقية، ورد أذكار، أو صلاة على النبي ﷺ — كل الأقسام على الشاشة الرئيسية.",
  },
  {
    icon: AudioLines,
    title: "اختر القارئ",
    desc: "عشرة قراء متاحون بجودة عالية، وبديل تلقائي إن تعذر أحد المصادر.",
  },
  {
    icon: Hand,
    title: "استمع واقرأ معنا",
    desc: "اضغط تشغيل وسيتبع النص الصوت آيةً آية، وأضف ما تحب إلى مكتبتك للعودة إليه.",
  },
];

export default function HomePage() {
  const continueListening = useLibraryStore((s) => s.continueListening);
  const reciterId = usePlayerStore((s) => s.reciterId);

  // Ramadan mode banner — computed locally (Intl umalqura) after mount;
  // setState داخل ردّ rAF وليس في جسم الأثر المتزامن
  const [ramadanStatus, setRamadanStatus] = useState<RamadanStatus | null>(null);
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setRamadanStatus(getRamadanStatus());
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleResume = () => {
    if (!continueListening) return;
    const engine = getAudioEngine();
    engine.playTrack({
      id: continueListening.trackId,
      title: continueListening.title,
      category: continueListening.category,
      contentType: "audio-clip",
      reciterOrSpeaker: continueListening.reciterOrSpeaker,
      audioUrl: continueListening.audioUrl,
      surahId: continueListening.surahId,
      ayahStart: continueListening.ayahStart,
      ayahEnd: continueListening.ayahEnd,
      downloadAllowed: false,
      verified: true,
    });
    // Seek to saved position after a brief delay
    setTimeout(() => {
      if (continueListening.currentTime > 5) {
        engine.seek(continueListening.currentTime);
      }
    }, 500);
  };

  return (
    <div className="animate-fade-in-up">
      {/* ===================== HERO ===================== */}
      <section className="hero-glow relative overflow-hidden rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-primary-foreground shadow-xl shadow-burgundy/20">
        {/* Diamond lattice overlay (pattern-diamond) */}
        <div className="absolute inset-0 pattern-arabesque opacity-30" aria-hidden="true" />
        {/* Soft gold glows */}
        <div
          className="absolute -top-24 -start-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 -end-16 h-80 w-80 rounded-full bg-gold/10 blur-3xl"
          aria-hidden="true"
        />
        {/* Bottom gold hairline */}
        <div
          className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-l from-transparent via-gold/60 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10 px-5 py-10 md:px-12 md:py-16 text-center">
          {/* Gradient-brand medallion with slow rotating dashed ring */}
          <div className="relative mx-auto mb-6 h-24 w-24 animate-fade-in-up" style={entrance(0)}>
            <span
              className="absolute -inset-2.5 rounded-full border border-dashed border-gold/40 animate-spin-slow"
              aria-hidden="true"
            />
            <span
              className="absolute -inset-4 rounded-full bg-gold/20 blur-2xl"
              aria-hidden="true"
            />
            <div
              className={`relative h-24 w-24 rounded-full p-[3px] ${GRADIENT_BRAND} shadow-xl shadow-black/30`}
            >
              <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-burgundy via-[#5A0B14] to-[#3E070E]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-10 w-10 text-gold"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path
                    d="M12 4v16M4 6c2 0 4 1 8 2 4-1 6-2 8-2v12c-2 0-4 1-8 2-4-1-6-2-8-2V6z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          <BismillahOrnament
            className="animate-fade-in-up mx-auto mb-5 w-48 opacity-90"
          />

          <h1
            className={`animate-fade-in-up text-4xl md:text-6xl font-bold tracking-tight ${TEXT_GRADIENT_GOLD}`}
            style={{ ...entrance(1), fontFamily: "var(--font-arabic)" }}
          >
            الصادق
          </h1>
          <p
            className="animate-fade-in-up mt-3 text-xs md:text-sm text-primary-foreground/70 font-medium"
            style={entrance(2)}
          >
            منصة الاستماع الإسلامي — من إعداد علي محمد الصادق
          </p>

          {/* Ayah in Amiri */}
          <p
            className="quran-text animate-fade-in-up mt-6 text-2xl md:text-4xl leading-relaxed text-gold"
            style={entrance(3)}
          >
            وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ
          </p>
          <p
            className="animate-fade-in-up mt-1 text-[11px] md:text-xs text-primary-foreground/50"
            style={entrance(4)}
          >
            سورة القمر — الآية ١٧
          </p>

          {/* Tagline */}
          <p
            className="animate-fade-in-up mx-auto mt-6 max-w-xl text-sm md:text-lg text-primary-foreground/85 leading-relaxed"
            style={entrance(5)}
          >
            استمع إلى القرآن والرقية والأذكار — مصادر موثوقة، بلا حساب، بلا إعلانات
          </p>

          {/* CTAs */}
          <div
            className="animate-fade-in-up mt-8 flex flex-col sm:flex-row items-center justify-center gap-3"
            style={entrance(6)}
          >
            <Button
              size="lg"
              onClick={() => playSurah(1)}
              className="w-full sm:w-auto h-12 bg-gold text-burgundy hover:bg-gold/95 font-bold text-base shadow-lg shadow-gold/30 hover:shadow-gold/50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all"
            >
              <Play className="h-5 w-5 ms-2 fill-current" />
              ابدأ الاستماع الآن
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full sm:w-auto h-12 bg-transparent border-gold/40 text-gold hover:bg-gold/10 hover:text-gold active:scale-[0.98] transition-all"
            >
              <Link href="#sections">
                استكشف الأقسام
                <ChevronLeft className="h-4 w-4 me-1" />
              </Link>
            </Button>
          </div>

          {/* Trust chips */}
          <div
            className="animate-fade-in-up mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] md:text-xs text-gold/90"
            style={entrance(7)}
          >
            <span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1">
              بلا إعلانات
            </span>
            <span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1">
              بلا تتبع
            </span>
            <span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1">
              بلا حساب
            </span>
            <span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1">
              يعمل بدون إنترنت
            </span>
          </div>
        </div>
      </section>

      {/* ===================== AYAH OF THE DAY ===================== */}
      <section className="mt-4" aria-label="آية اليوم">
        <DailyAyahCard />
      </section>

      {/* ===================== STATS BAR ===================== */}
      <section className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
        {[
          { value: String(SURAHS.length), label: "سورة كاملة" },
          { value: "10", label: "قراء متقون" },
          { value: "99", label: "اسمًا لله الحسنى" },
          { value: "8", label: "أقسام أذكار ورقى" },
        ].map((s, i) => (
          <GlassCard
            key={s.label}
            className="animate-fade-in-up p-4 md:p-5 text-center"
            style={gridEntrance(i)}
          >
            <div className="flex flex-col items-center">
              <p
                className="text-2xl md:text-3xl font-bold text-primary tabular-nums"
                style={{ fontFamily: "var(--font-arabic)" }}
              >
                {s.value}
              </p>
              <span
                className="mt-1.5 h-px w-8 bg-gradient-to-l from-transparent via-gold/60 to-transparent"
                aria-hidden="true"
              />
              <p className="mt-1.5 text-xs md:text-sm text-muted-foreground">{s.label}</p>
            </div>
          </GlassCard>
        ))}
      </section>

      {/* ===================== RAMADAN BANNER (seasonal) ===================== */}
      {ramadanStatus && ramadanStatus.daysUntilRamadan > 0 && ramadanStatus.daysUntilRamadan <= 30 && (
        <Link href="/ramadan" className="block mt-4 group">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-primary-foreground p-4 shadow-lg shadow-burgundy/20 active:scale-[0.99] transition-transform">
            <div className="absolute inset-0 pattern-arabesque opacity-25" aria-hidden="true" />
            <div
              className="absolute inset-y-0 start-0 w-1 bg-gradient-to-b from-gold/70 to-transparent"
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 flex-shrink-0">
                <MoonStar className="h-6 w-6 text-gold" aria-hidden="true" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">
                  رمضان على الأبواب — متبقٍ {ramadanStatus.daysUntilRamadan}{" "}
                  {ramadanStatus.daysUntilRamadan === 1 ? "يوم" : "أيام"}
                </p>
                <p className="text-xs text-primary-foreground/70 mt-0.5">
                  استعد بختمة يومية وأذكار الإفطار — اضغط للمزيد
                </p>
              </div>
              <ChevronLeft className="h-5 w-5 text-gold group-hover:-translate-x-1 transition-transform flex-shrink-0" aria-hidden="true" />
            </div>
          </div>
        </Link>
      )}
      {ramadanStatus?.isRamadan && (
        <Link href="/ramadan" className="block mt-4 group">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-primary-foreground p-4 border border-gold/40 shadow-lg shadow-gold/20 active:scale-[0.99] transition-transform">
            <div className="absolute inset-0 pattern-arabesque opacity-30" aria-hidden="true" />
            <div className="relative z-10 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 flex-shrink-0">
                <MoonStar className="h-6 w-6 text-gold" aria-hidden="true" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">
                  رمضان كريم — اليوم {ramadanStatus.ramadanDay} من الشهر المبارك
                </p>
                <p className="text-xs text-primary-foreground/70 mt-0.5">
                  شهر القرآن: ختمة يومية وأذكار الإفطار وفضل الصيام
                </p>
              </div>
              <ChevronLeft className="h-5 w-5 text-gold group-hover:-translate-x-1 transition-transform flex-shrink-0" aria-hidden="true" />
            </div>
          </div>
        </Link>
      )}

      {/* ===================== CONTINUE LISTENING ===================== */}
      {continueListening && (
        <section className="mt-8">
          <h2 className="animate-fade-in-up text-lg font-bold mb-3 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Clock className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            متابعة الاستماع
          </h2>
          <GlassCard
            className="animate-fade-in-up cursor-pointer hover:border-gold/50"
            onClick={handleResume}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleResume();
              }
            }}
          >
            <div className="p-4">
              <div className="flex items-center gap-4">
                <div
                  className={`h-14 w-14 rounded-2xl ${GRADIENT_BRAND} flex items-center justify-center flex-shrink-0 shadow-md shadow-gold/25`}
                >
                  <Play className="h-6 w-6 text-white fill-current" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{continueListening.title}</p>
                  <p className="text-sm text-muted-foreground truncate">
                    {continueListening.reciterOrSpeaker}
                  </p>
                  {continueListening.currentTime > 0 && (
                    <div className="mt-2">
                      <div
                        className="h-1.5 rounded-full bg-muted overflow-hidden"
                        role="presentation"
                      >
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-gold via-[#DDBE82] to-gold shadow-[0_0_6px_rgba(201,161,90,0.55)]"
                          style={{
                            width: `${
                              ((continueListening.currentTime || 0) /
                                (continueListening.duration || 1)) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
                <ChevronLeft className="h-5 w-5 text-muted-foreground flex-shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
              </div>
            </div>
          </GlassCard>
        </section>
      )}

      {/* ===================== FEATURES ===================== */}
      <section className="mt-10">
        <SectionTitle
          title="لماذا الصادق؟"
          subtitle="تجربة استماع هادئة تحترم وقتك وخصوصيتك"
        />
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <GlassCard key={f.title} className="animate-fade-in-up p-5" style={gridEntrance(i)}>
                <div
                  className={`mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl ${GRADIENT_BRAND} shadow-md shadow-gold/20`}
                >
                  <Icon className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-sm md:text-base">{f.title}</h3>
                <p className="mt-1.5 text-xs md:text-sm text-muted-foreground leading-relaxed">
                  {f.desc}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* ===================== SECTIONS ===================== */}
      <section id="sections" className="mt-10 scroll-mt-20">
        <SectionTitle title="الأقسام" subtitle="سبعة وعشرون قسمًا، كل محتواها موثق بمصدره" />
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {SECTION_ITEMS.map((cat, idx) => {
            const Icon = cat.icon;
            const large = idx === 0;
            return (
              <Link
                key={cat.href}
                href={cat.href}
                className={
                  large
                    ? "md:col-span-3 lg:col-span-2 group animate-fade-in-up"
                    : "md:col-span-1 group animate-fade-in-up"
                }
                style={gridEntrance(idx)}
              >
                <GlassCard className="h-full p-5 min-h-32 active:scale-[0.99]">
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${cat.tint} opacity-10 group-hover:opacity-20 transition-opacity`}
                    aria-hidden="true"
                  />
                  <div className="relative z-10 flex items-start gap-4">
                    <div
                      className={`rounded-2xl ${GRADIENT_BRAND} p-3 shadow-lg shadow-gold/20 flex-shrink-0 transition-transform duration-300 group-hover:scale-105`}
                    >
                      <Icon className="h-6 w-6 text-white" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-lg mb-1 group-hover:text-primary transition-colors">
                        {cat.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">{cat.desc}</p>
                    </div>
                    <ChevronLeft
                      className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:-translate-x-1 transition-all flex-shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </GlassCard>
              </Link>
            );
          })}
        </div>
      </section>

      <ArabesqueDivider className="mx-auto mt-10 max-w-md opacity-60" />

      {/* ===================== QUICK SURAH ACCESS ===================== */}
      <section className="mt-10">
        <div className="animate-fade-in-up flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">وصول سريع للسور</h2>
          <Link href="/quran" className="text-sm text-primary hover:underline underline-offset-4">
            عرض كل السور
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {[1, 36, 55, 67, 18, 112, 113, 114].map((surahId, i) => {
            const track = buildSurahTrack(surahId, reciterId);
            if (!track) return null;
            return (
              <GlassCard
                key={surahId}
                className="animate-fade-in-up cursor-pointer active:scale-[0.98]"
                style={gridEntrance(i)}
                onClick={() => playSurah(surahId)}
              >
                <div className="p-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`relative h-10 w-10 rounded-xl ${GRADIENT_BRAND} flex items-center justify-center flex-shrink-0 shadow-sm shadow-gold/20`}
                    >
                      <span className="text-xs font-bold text-white tabular-nums">
                        {surahId}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate quran-text">
                        {track.title.replace("سورة ", "")}
                      </p>
                      <p className="text-[10px] text-muted-foreground">اضغط للتشغيل</p>
                    </div>
                    <Play
                      className="h-4 w-4 text-muted-foreground transition-colors hover:text-gold"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* ===================== HOW IT WORKS ===================== */}
      <section className="mt-10">
        <SectionTitle title="كيف تعمل؟" subtitle="ثلاث خطوات ولا شيء أكثر" />
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <GlassCard key={step.title} className="animate-fade-in-up p-5" style={gridEntrance(i)}>
                <span
                  className="absolute top-2 start-4 text-5xl font-bold text-gold/15 select-none tabular-nums"
                  aria-hidden="true"
                  style={{ fontFamily: "var(--font-arabic)" }}
                >
                  {i + 1}
                </span>
                <div
                  className={`relative mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl ${GRADIENT_BRAND} shadow-md shadow-gold/20`}
                >
                  <Icon className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
                <h3 className="relative font-bold text-sm md:text-base">{step.title}</h3>
                <p className="relative mt-1.5 text-xs md:text-sm text-muted-foreground leading-relaxed">
                  {step.desc}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* ===================== SHORTCUTS ===================== */}
      <section className="mt-10 grid grid-cols-3 md:grid-cols-4 gap-3">
        {[
          { href: "/hifdh", icon: BookMarked, label: "الحفظ والختمة", sub: "تتبّع ختمتك وحفظك" },
          { href: "/kids", icon: Baby, label: "سور للصغار", sub: "قصيرة بمستويات" },
          { href: "/library", icon: Library, label: "مكتبتي", sub: "المفضلة والتنزيلات" },
          { href: "/library?tab=history", icon: Clock, label: "سجل الاستماع", sub: "آخر ما سمعت" },
          { href: "/tasbih", icon: CircleDot, label: "السبحة", sub: "عدّاد الأذكار" },
          { href: "/prayer-times", icon: Compass, label: "المواقيت", sub: "الصلوات والقبلة" },
          { href: "/after-prayer", icon: BellRing, label: "أذكار بعد الصلاة", sub: "تسليم كل صلاة" },
          { href: "/names", icon: Sparkles, label: "أسماء الله", sub: "٩٩ اسمًا بسبحة" },
          { href: "/adhkar-misc", icon: ListChecks, label: "أذكار متنوعة", sub: "مواقف يومك" },
          { href: "/ramadan", icon: MoonStar, label: "وضع رمضان", sub: "ختمة وعداد هجري" },
          { href: "/search", icon: Search, label: "البحث", sub: "ابحث في المنصة" },
        ].map((item, i) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="animate-fade-in-up"
              style={gridEntrance(i)}
            >
              <GlassCard className="p-4 text-center h-full active:scale-[0.98]">
                <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-xs md:text-sm font-semibold">{item.label}</p>
                <p className="text-[10px] text-muted-foreground">{item.sub}</p>
              </GlassCard>
            </Link>
          );
        })}
      </section>

      {/* ===================== FINAL CTA ===================== */}
      <section className="mt-12">
        <div className="animate-fade-in-up relative overflow-hidden rounded-2xl bg-gradient-to-br from-burgundy via-burgundy to-[#4A0A12] text-primary-foreground text-center shadow-xl shadow-burgundy/20">
          <div className="absolute inset-0 pattern-arabesque opacity-30" aria-hidden="true" />
          <div
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-gold/60 to-transparent"
            aria-hidden="true"
          />
          <div className="relative z-10 px-6 py-10">
            <span
              className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 bg-gold/10"
              aria-hidden="true"
            >
              <Sparkles className="h-6 w-6 text-gold" />
            </span>
            <h2 className="text-xl md:text-2xl font-bold">
              جاهز تبدأ؟ الفاتحة على بُعد ضغطة واحدة
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-primary-foreground/75">
              لا تسجيل، لا إعلانات — فقط استماع هادئ في أي وقت
            </p>
            <Button
              size="lg"
              onClick={() => playSurah(1)}
              className="mt-6 h-12 bg-gold text-burgundy hover:bg-gold/95 font-bold text-base shadow-lg shadow-gold/30 hover:shadow-gold/50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all"
            >
              <Play className="h-5 w-5 ms-2 fill-current" />
              ابدأ الاستماع الآن
            </Button>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          الصادق — منصة استماع إسلامية مجانية من إعداد علي محمد الصادق © 2026
        </p>
      </section>

      <WelcomeSheet />
    </div>
  );
}
