import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ChevronDown, Sun, ShieldCheck, BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة | منصة الصادق",
  description:
    "إجابات على أكثر الأسئلة شيوعًا حول منصة الصادق: المجانية، العمل دون إنترنت، المصادر، الخصوصية، وميزات التطبيق.",
};

const FAQS = [
  {
    q: "هل المنصة مجانية؟",
    a: "نعم، المنصة مجانية بالكامل. جميع المصادر الصوتية من مصادر مفتوحة مسموح باستخدامها. لا توجد اشتراكات أو إعلانات.",
    group: "use",
  },
  {
    q: "هل أستطيع الاستماع بدون إنترنت؟",
    a: "نعم، يمكنك تنزيل المحتوى المسموح به من صفحة المكتبة، ثم الاستماع إليه لاحقًا دون اتصال بالإنترنت. كما تعمل المنصة كتطبيق PWA قابل للتثبيت على الهاتف.",
    group: "use",
  },
  {
    q: "ما هي مصادر المحتوى الديني؟",
    a: "القرآن الكريم بصيغته الصوتية من موقع EveryAyah.com و QuranicAudio.com — مصادر معتمدة ومجانية. الأذكار من حصن المسلم للشيخ سعيد القحطاني. الرقى من القرآن الكريم والأدعية الثابتة في الكتب التسعة. الصلاة على النبي ﷺ من صيغ السلف الثابتة في البخاري ومسلم وغيرهما.",
    group: "sources",
  },
  {
    q: "هل تحفظون بياناتي الشخصية؟",
    a: "لا. جميع البيانات (المفضلة، السجل، الإحصائيات، الإعدادات) محفوظة محليًا على جهازك فقط في localStorage و IndexedDB. لا نجمع أي معلومات شخصية ولا نرسلها لأي خادم.",
    group: "privacy",
  },
  {
    q: "هل يمكنني تغيير القارئ؟",
    a: "نعم، توفر المنصة 8 قراء معتمدين. يمكنك تغيير القارئ من صفحة القرآن أو من الإعدادات، وسيتم حفظ اختيارك.",
    group: "use",
  },
  {
    q: "هل تدعم المنصة العمل في الخلفية؟",
    a: "نعم، عند دعم المتصفح والجهاز، يستمر تشغيل الصوت في الخلفية وعلى شاشة القفل عبر Media Session API. كما يدعم التطبيق المثبَّت كـ PWA العمل في الخلفية.",
    group: "use",
  },
  {
    q: "ما هو مؤقت النوم؟",
    a: "مؤقت النوم يوقف التشغيل تلقائيًا بعد مدة محددة (5، 10، 15، 30، 45، أو 60 دقيقة) أو في نهاية المقطع الحالي. يساعدك على الاستماع قبل النوم دون القلق من استمرار التشغيل.",
    group: "use",
  },
  {
    q: "هل الرقية بديل عن العلاج الطبي؟",
    a: "لا. الرقية الشرعية أسباب، والشفاء من الله وحده. لا نَعِد بأي شفاء مضمون. للحالات المرضية، يُرجى مراجعة طبيب مختص. الرقية لا تُغني عن العلاج الطبي عند الحاجة.",
    group: "sources",
  },
  {
    q: "هل تُحفظ إحصائيات الاستماع؟",
    a: "تُحفظ الإحصائيات محليًا على جهازك فقط — وقت الاستماع اليومي والأسبوعي والشهري. لا تُرسل لأي خادم. يمكنك مسحها في أي وقت من الإعدادات.",
    group: "privacy",
  },
  {
    q: "هل يمكنني المساهمة في المشروع؟",
    a: "المشروع من إعداد وتطوير علي محمد الصادق. للملاحظات والاقتراحات، يرجى التواصل عبر صفحة المصادر والتراخيص.",
    group: "sources",
  },
];

const GROUPS = [
  { id: "use", title: "الاستخدام والميزات", icon: Sun },
  { id: "privacy", title: "الخصوصية والبيانات", icon: ShieldCheck },
  { id: "sources", title: "المصادر والموثوقية", icon: BookOpen },
] as const;

const NUMBERED_FAQS = FAQS.map((faq, i) => ({ ...faq, n: i + 1 }));

export default function FAQPage() {
  return (
    <div className="animate-fade-in-up space-y-6 pb-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold">الأسئلة الشائعة</h1>
        <p className="text-sm text-muted-foreground">إجابات على أكثر الأسئلة شيوعًا</p>
      </div>

      {GROUPS.map((group) => {
        const Icon = group.icon;
        const items = NUMBERED_FAQS.filter((f) => f.group === group.id);
        return (
          <section key={group.id} className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              {group.title}
            </h2>
            <div className="space-y-2.5">
              {items.map((faq) => {
                return (
                  <details
                    key={faq.q}
                    className="group rounded-2xl border border-border bg-card transition-colors open:border-primary/40 hover:border-primary/30"
                  >
                    <summary className="flex cursor-pointer list-none items-start gap-3 p-4 [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {faq.n}
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-semibold leading-relaxed">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="border-t border-border/60 px-4 pb-4 pt-3 ps-[3.25rem] text-sm leading-relaxed text-muted-foreground">
                      {faq.a}
                    </p>
                  </details>
                );
              })}
            </div>
          </section>
        );
      })}

      <Card className="p-4 text-center">
        <p className="text-xs text-muted-foreground">
          لم تجد إجابتك؟ راجع{" "}
          <Link
            href="/sources"
            className="text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            صفحة المصادر والتراخيص
          </Link>{" "}
          أو{" "}
          <Link
            href="/privacy"
            className="text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            سياسة الخصوصية
          </Link>
        </p>
      </Card>
    </div>
  );
}
