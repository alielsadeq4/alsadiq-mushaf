import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, ExternalLink, BookOpen, Clock, Database, Quote } from "lucide-react";
import { RECITERS } from "@/data/reciters";

export const metadata: Metadata = {
  title: "المصادر والتراخيص | منصة الصادق",
  description:
    "جميع مصادر المحتوى في منصة الصادق: نص القرآن والتفسير والترجمة والأذكار والأحاديث والمواقيت والتقويم — مع تراخيصها.",
};

function SourceRow({
  title,
  license,
  link,
  linkLabel,
  children,
}: {
  title: string;
  license?: string;
  link?: { href: string; label: string };
  linkLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold">{title}</p>
        {license && (
          <Badge variant="secondary" className="text-[10px]">
            {license}
          </Badge>
        )}
      </div>
      <div className="text-xs leading-relaxed text-muted-foreground">{children}</div>
      {link && (
        <p className="text-[10px] text-muted-foreground">
          {linkLabel ? `${linkLabel}: ` : "المصدر: "}
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {link.label} <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </p>
      )}
    </div>
  );
}

function SourceCard({ children }: { children: ReactNode }) {
  return <Card className="divide-y divide-border [&>*]:p-4 [&>*+*]:pt-4">{children}</Card>;
}

export default function SourcesPage() {
  return (
    <div className="animate-fade-in-up space-y-6 pb-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold">المصادر والتراخيص</h1>
        <p className="text-sm text-muted-foreground">
          نلتزم بالشفافية الكاملة في مصادر المحتوى الديني والتراخيص
        </p>
      </div>

      <Card className="border-emerald-500/30 bg-emerald-500/5 p-4">
        <div className="flex items-start gap-3">
          <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">التزامنا</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              جميع المصادر الدينية موثقة ومُتحقَّق منها. لا نستخدم أي محتوى مجهول المصدر
              أو أحاديث ضعيفة أو مزورة. كل نص يذكر مصدره ومرجعه الصحيح.
            </p>
          </div>
        </div>
      </Card>

      {/* القرآن الكريم — النص والصوت */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
          القرآن الكريم — النص والصوت
        </h2>
        <SourceCard>
          <SourceRow title="النص القرآني الكامل" license="محلي — دون إنترنت">
            نص القرآن الكريم كاملًا (6236 آية، رواية حفص عن عاصم) مخزَّن داخل التطبيق في
            أجزاء بيانات محلية (chunks) بصيغة شبيهة بمشروع Tanzil — مع بيانات السور الـ
            114: الأسماء، عدد الآيات، نوع الوحي، وتوزيع الأجزاء. لا يعتمد عرض النص على أي
            واجهة خارجية.
          </SourceRow>
          <SourceRow
            title="الصوت — آية بآية"
            license="استخدام مجاني مع الإسناد"
            link={{ href: "https://everyayah.com", label: "EveryAyah.com" }}
          >
            موقع EveryAyah.com يوفر ملفات صوتية لكل آية من القرآن الكريم لعدد من القراء،
            برخصة تسمح بالاستخدام المجاني. ملفات الصوت تُحمَّل مباشرة من الموقع إلى متصفحك.
          </SourceRow>
          <SourceRow
            title="الصوت — سورة كاملة"
            license="استماع وتنزيل مجاني"
            link={{ href: "https://quranicaudio.com", label: "QuranicAudio.com" }}
          >
            موقع QuranicAudio.com يوفر ملفات صوتية كاملة لكل سورة لعدد من القراء، ويسمح
            بالاستماع والتنزيل مجانًا.
          </SourceRow>
        </SourceCard>
      </section>

      {/* القراء */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">القراء المعتمدون</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {RECITERS.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold">{r.arabicName}</p>
                  <p className="text-xs text-muted-foreground">{r.name}</p>
                </div>
                {r.verified && (
                  <Badge variant="secondary" className="text-[10px]">
                    <CheckCircle className="ml-1 h-3 w-3" aria-hidden="true" />
                    موثّق
                  </Badge>
                )}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{r.style}</p>
              <p className="mt-2 text-[10px] italic text-muted-foreground">{r.source}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* التفسير والترجمة */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Quote className="h-5 w-5 text-primary" aria-hidden="true" />
          التفسير والترجمة
        </h2>
        <SourceCard>
          <SourceRow
            title="التفسير الميسّر — مجمع الملك فهد لطباعة المصحف الشريف"
            license="مخزَّن محليًا"
            link={{ href: "https://quran.com", label: "Quran.com" }}
          >
            تفسير ميسر لكل آية متاح داخل نص السورة (زر «التفسير» تحت كل آية). النص كامل
            ومخزَّن داخل التطبيق (6236 آية) — يعمل بدون إنترنت، وتم جلبه من واجهة Quran.com
            البرمجية المجانية (tafsir: ar-tafsir-muyassar).
          </SourceRow>
          <SourceRow
            title="ترجمة معاني القرآن — Saheeh International"
            license="استخدام غير تجاري بالإسناد"
            link={{ href: "https://quran.com", label: "Quran.com — resource 20" }}
          >
            ترجمة معاني القرآن إلى الإنجليزية متاحة اختياريًا داخل نص السورة (زر «الترجمة
            الإنجليزية» أعلى البطاقة)، مخزَّنة محليًا داخل التطبيق وتُجلب من واجهة Quran.com
            البرمجية المجانية. الاستخدام غير تجاري مع الإسناد الكامل للمصدر.
          </SourceRow>
        </SourceCard>
      </section>

      {/* الأذكار والأدعية والأحاديث */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Database className="h-5 w-5 text-primary" aria-hidden="true" />
          الأذكار والأدعية والأحاديث
        </h2>
        <SourceCard>
          <SourceRow title="الأذكار — حصن المسلم">
            أذكار الصباح والمساء وأذكار المواقف اليومية من كتاب «حصن المسلم» للشيخ سعيد بن
            علي القحطاني — من أشهر كتب الأذكار وأوسعها انتشارًا. كل ذكر مذكور مع مرجعه من
            الكتاب أو السنة (البخاري، مسلم، أبو داود، الترمذي، النسائي، ابن ماجه، أحمد).
          </SourceRow>
          <SourceRow title="الأحاديث — الصحيحان والسنن بأرقامها المشهورة">
            كل حديث أو أثر مذكور في المنصة (أذكار بعد الصلاة، فوائد الصغار ورمضان، الصلاة
            على النبي ﷺ) مُسند إلى كتابه: صحيح البخاري وصحيح مسلم وسنن أبي داود والترمذي
            والنسائي — بالرقم المشهور للحديث عند أهل العلم حيث أمكن، وإلا فبلفظ الإسناد
            المعتمد في الكتاب المصدر. وما لم يثبت صحته لم يُذكر.
          </SourceRow>
          <SourceRow title="الأدعية القرآنية — من نص القرآن">
            الأدعية المأخوذة حرفيًا من نص القرآن الكريم (أدعية الفاتحة، أدعية الأنبياء
            عليهم السلام، المعوذات، آية الكرسي) تُعرض كما هي في النص القرآني المحفوظ محليًا،
            وتُذكر بمرجعها: السورة والآية — من بيانات النص القرآني نفسها الموضحة أعلاه.
          </SourceRow>
          <SourceRow title="الرقية الشرعية">
            نصوص الرقية مأخوذة من آيات القرآن الكريم (الفاتحة، آية الكرسي، أواخر البقرة،
            الإخلاص، الفلق، الناس، وآيات أخرى) والأدعية الثابتة عن النبي ﷺ في كتب الحديث
            الصحيحة. كل مقطع يذكر مصدره ومرجعه. لا نَعِد بأي شفاء مضمون — الرقية أسباب
            والشفاء من الله وحده.
          </SourceRow>
          <SourceRow title="الصلاة على النبي ﷺ">
            صيغ الصلاة على النبي ﷺ مأخوذة من صحيح البخاري ومسلم وسنن أبي داود والترمذي
            وموطأ مالك. لا ننسب فضلًا أو عددًا معينًا لصيغة إلا إذا كان المحتوى والمصدر
            يدعمان ذلك. الأهداف (10، 100، 500) أهداف اختيارية للممارسة الشخصية فقط.
          </SourceRow>
          <SourceRow title="قسم الأطفال ووضع رمضان">
            الفوائد والأحاديث المذكورة في قسم «سور للصغار» و«وضع رمضان» تقتصر على الروايات
            المتفق عليها أو الصحيحة المعروفة (البخاري، مسلم، أبو داود، الترمذي) مع ذكر
            المصدر أسفل كل فائدة. وما لم يثبت لم تُنسب له فضيلة.
          </SourceRow>
        </SourceCard>
      </section>

      {/* المواقيت والقبلة والتقويم */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Clock className="h-5 w-5 text-primary" aria-hidden="true" />
          المواقيت والقبلة والتقويم
        </h2>
        <SourceCard>
          <SourceRow
            title="مواقيت الصلاة — مكتبة adhan مفتوحة المصدر"
            license="رخصة MIT"
            link={{ href: "https://github.com/batoulapps/adhan-js", label: "adhan-js (GitHub)" }}
          >
            تُحسب المواقيت فلكيًا داخل جهازك عبر مكتبة adhan مفتوحة المصدر (رخصة MIT) —
            دون أي خادم أو مفتاح API، وفق طريقة الهيئة المصرية العامة للمساحة. وتتوفر قائمة
            مدن عربية وإسلامية جاهزة، مع إمكانية تحديد موقعك تلقائيًا (يُعالَج على الجهاز
            فقط).
          </SourceRow>
          <SourceRow
            title="اتجاه القبلة"
            license="حساب محلي"
          >
            اتجاه القبلة يُحسب رياضيًا داخل الجهاز (زاوية الدائرة العظمى إلى الكعبة
            المشرفة) بدون أي خدمة خارجية.
          </SourceRow>
          <SourceRow
            title="التقويم الهجري"
            license="محلي — تقويم أم القرى"
          >
            التاريخ الهجري يُحسب محليًا على جهازك عبر واجهة Intl بمنطقة التقويم
            «islamic-umalqura» (تقويم أم القرى المعتمد في المملكة العربية السعودية) — دون
            اتصال بالإنترنت، ولهذا يعمل التقويم وعداد رمضان دون إنترنت وللأبد.
          </SourceRow>
        </SourceCard>
      </section>

      <Card className="p-4 text-center">
        <p className="text-xs text-muted-foreground">
          منصة الصادق © 2026 — إعداد وتطوير علي محمد الصادق
        </p>
        <p className="mt-1 text-[10px] text-muted-foreground">
          نرحب بأي ملاحظات حول المصادر عبر صفحة الأسئلة الشائعة
        </p>
      </Card>
    </div>
  );
}
