import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  Headphones,
  BookOpen,
  GraduationCap,
  Sun,
  Clock,
  Compass,
  Calculator,
  CalendarDays,
  Search,
  Shield,
  Sparkles,
  Heart,
  Library,
  Baby,
  Code2,
  WifiOff,
  Database,
  EyeOff,
  MapPin,
  FileText,
  HelpCircle,
  Lock,
  CheckCircle2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "من نحن | منصة الصادق",
  description:
    "منصة الصادق — المصحف التفاعلي: استماع وقراءة وحفظ وأذكار ومواقيت وقبلة، مجانًا وبدون حساب وبدون تتبع. من إعداد وتطوير علي محمد الصادق.",
};

interface Feature {
  icon: typeof Headphones;
  title: string;
  desc: string;
  href?: string;
}

const FEATURES: Feature[] = [
  {
    icon: Headphones,
    title: "استمع 10 قرّاء",
    desc: "تلاوة آية بآية بصوت نخبة من القراء، مع سرعة وتكرار ومؤقت نوم.",
    href: "/quran",
  },
  {
    icon: BookOpen,
    title: "اقرأ بالتفسير",
    desc: "التفسير الميسّر لكل آية، وترجمة إنجليزية اختيارية — دون إنترنت.",
    href: "/quran",
  },
  {
    icon: GraduationCap,
    title: "احفظ بخطة",
    desc: "ختمة الأجزاء الثلاثين وتتبع حفظ الآيات بحاسبة وتيرة.",
    href: "/hifdh",
  },
  {
    icon: Sun,
    title: "أذكارك",
    desc: "الصباح والمساء وأذكار بعد الصلاة ومواقف اليوم — بعدّاد.",
    href: "/morning",
  },
  {
    icon: Clock,
    title: "مواقيتك",
    desc: "مواقيت الصلاة لمدينتك مع إشعارات محلية اختيارية.",
    href: "/prayer-times",
  },
  {
    icon: Compass,
    title: "قبلتك",
    desc: "اتجاه القبلة بحساب فلكي دقيق داخل جهازك.",
    href: "/prayer-times",
  },
  {
    icon: Calculator,
    title: "زكاتك",
    desc: "حاسبة زكاة المال تعمل بالكامل على جهازك — بخصوصية تامة.",
  },
  {
    icon: CalendarDays,
    title: "تقويمك",
    desc: "التقويم الهجري المحلي (أم القرى) وأحداث السنة — وضع رمضان.",
    href: "/ramadan",
  },
  {
    icon: Search,
    title: "بحث شامل",
    desc: "ابحث في السور والقراء والأذكار والرقى وأسماء الله — بلا تشكيل.",
    href: "/search",
  },
  {
    icon: Shield,
    title: "الرقية الشرعية",
    desc: "أدعية وتحصين موثقة من الكتاب والسنة الصحيحة.",
    href: "/ruqyah",
  },
  {
    icon: Sparkles,
    title: "أسماء الله الحسنى",
    desc: "99 اسمًا بمعناها المختصر مع سبحة مستقلة لكل اسم.",
    href: "/names",
  },
  {
    icon: Library,
    title: "مكتبتي",
    desc: "متابعة، مفضلة، تنزيلات تعمل دون إنترنت، وإحصائيات.",
    href: "/library",
  },
  {
    icon: Heart,
    title: "الصلاة على النبي ﷺ",
    desc: "عشر صيغ موثقة من السنة الصحيحة مع أهداف للعدّ.",
    href: "/salawat",
  },
  {
    icon: Baby,
    title: "سور للصغار",
    desc: "18 سورة بثلاث مستويات وفوائد موثقة للأطفال.",
    href: "/kids",
  },
];

const TECH: { icon: typeof Code2; title: string; desc: string }[] = [
  {
    icon: WifiOff,
    title: "PWA تعمل دون إنترنت",
    desc: "ثبّتها من المتصفح على شاشتك الرئيسية، وستعمل كتطبيق كامل؛ المحتوى المنزّل (الصوت والنص) متاح دون اتصال عبر Service Worker.",
  },
  {
    icon: MapPin,
    title: "حسابات محلية",
    desc: "المواقيت والقبلة والتقويم الهجري والسبحة والإحصائيات تُحسب وتُخزَّن داخل جهازك — لا خوادم ولا مفاتيح API.",
  },
  {
    icon: EyeOff,
    title: "بلا تتبع",
    desc: "لا حسابات، لا إعلانات، لا أدوات تحليلية. بياناتك في localStorage و IndexedDB على جهازك فقط، ويمكنك مسحها متى شئت.",
  },
];

const QUICK_LINKS: { icon: typeof FileText; label: string; href: string }[] = [
  { icon: FileText, label: "المصادر والتراخيص", href: "/sources" },
  { icon: HelpCircle, label: "الأسئلة الشائعة", href: "/faq" },
  { icon: Lock, label: "سياسة الخصوصية", href: "/privacy" },
];

function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.icon;
  const inner = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{feature.title}</span>
        <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
          {feature.desc}
        </span>
      </span>
    </>
  );

  if (feature.href) {
    return (
      <Link
        href={feature.href}
        className="group flex items-start gap-3 rounded-2xl border border-border bg-card p-3 text-start transition-all hover:border-primary/40 hover:shadow-sm active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3">
      {inner}
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="animate-fade-in-up space-y-8 pb-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground">
        <div className="pattern-arabesque absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative z-10">
          <h1 className="mb-2 text-3xl font-bold">من نحن</h1>
          <p className="text-sm text-primary-foreground/80">
            منصة الصادق — المصحف التفاعلي: قرآن وأذكار ومواقيت في تطبيق واحد، مجاني وخاص.
          </p>
        </div>
      </div>

      {/* من نحن */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">منصة الصادق</h2>
        <p className="leading-relaxed text-muted-foreground">
          «منصة الصادق» مشروع عربي مستقل يجمع حاجات المسلم اليومية في مكان واحد: الاستماع إلى
          القرآن الكريم بأصوات عشرة من القراء الموثقين، وقراءته مع التفسير الميسّر والترجمة،
          والحفظ بخطة ختمة واضحة، والأذكار والرقية بعدّادات دقيقة المصادر، ثم المواقيت والقبلة
          والتقويم الهجري — كل ذلك في تجربة هادئة موجهة للهاتف أولًا، تعمل كتطبيق (PWA) دون
          إنترنت بعد التنزيل.
        </p>
        <p className="leading-relaxed text-muted-foreground">
          نبني المنصة على مبدأين لا نتنازل عنهما: <strong className="text-foreground">الموثوقية</strong> —
          كل نص ديني يُذكر بمصدره من الكتاب والسنة الصحيحة وما لم يثبت لم يُنسب —
          و<strong className="text-foreground">الخصوصية</strong> — لا حسابات ولا إعلانات ولا تتبع،
          وكل بياناتك تبقى على جهازك.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { n: "114", l: "سورة كاملة" },
            { n: "10", l: "قرّاء موثقين" },
            { n: "6236", l: "آية بالتفسير" },
            { n: "0", l: "حسابات مطلوبة" },
          ].map((s) => (
            <div
              key={s.l}
              className="rounded-xl border border-border bg-card px-3 py-2.5 text-center"
            >
              <p className="text-lg font-bold text-primary">{s.n}</p>
              <p className="text-[11px] text-muted-foreground">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* الميزات */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">ماذا تقدم المنصة؟</h2>
        <p className="text-sm text-muted-foreground">
          نظرة سريعة على الأقسام — اضغط أي ميزة للانتقال إليها مباشرة.
        </p>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <FeatureCard key={f.title} feature={f} />
          ))}
        </div>
      </section>

      {/* المطور */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">المطوّر</h2>
        <Card className="p-4">
          <div className="flex items-start gap-3">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-lg font-bold text-primary-foreground"
              aria-hidden="true"
            >
              ع
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">علي محمد الصادق</p>
              <p className="text-xs text-muted-foreground">مؤسس ومطوّر منصة الصادق</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                يطوّر المنصة ويصون محتواها بنفسه، ويحرص على أن تكون منتجًا حقيقيًا جاهزًا
                للإنتاج — لا نموذجًا تجريبيًا: كل مصدر ديني يُتحقَّق منه قبل اعتماده، وكل
                ميزة تُختبر على الهاتف قبل النشر. للملاحظات والاقتراحات، راجع صفحة
                الأسئلة الشائعة أدناه.
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* التقنية */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Code2 className="h-5 w-5 text-primary" aria-hidden="true" />
          التقنية
        </h2>
        <div className="space-y-2.5">
          {TECH.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.title} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{t.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
        <ul className="space-y-1.5 pt-1 text-sm text-muted-foreground">
          {[
            "Next.js مع TypeScript و Tailwind CSS — بنية حديثة سريعة على الهواتف الضعيفة.",
            "التخزين محلي بالكامل: localStorage و IndexedDB — وتصدير واستيراد للمكتبة.",
            "أذكار وتنبيهات عبر Service Worker على الجهاز — دون أي خدمة خارجية.",
          ].map((li) => (
            <li key={li.slice(0, 24)} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{li}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* روابط */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">استكشف المزيد</h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {QUICK_LINKS.map((l) => {
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 transition-all hover:border-primary/40 hover:shadow-sm active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span className="text-sm font-medium">{l.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <Card className="p-4 text-center">
        <p className="text-xs text-muted-foreground">منصة الصادق © 2026 — إعداد وتطوير علي محمد الصادق</p>
      </Card>
    </div>
  );
}
