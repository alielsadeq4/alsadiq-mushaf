import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Lock, Database, Eye, Trash2, MapPin, BellRing, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "سياسة الخصوصية | منصة الصادق",
  description:
    "سياسة الخصوصية في منصة الصادق: كل البيانات محلية على جهازك، بلا حسابات وبلا تتبع — وصلاحيات الموقع الجغرافي والإشعارات اختيارية بالكامل.",
};

export default function PrivacyPage() {
  return (
    <div className="animate-fade-in-up space-y-6 pb-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold">سياسة الخصوصية</h1>
        <p className="text-sm text-muted-foreground">آخر تحديث: 2026</p>
      </div>

      <Card className="border-emerald-500/30 bg-emerald-500/5 p-4">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">خصوصية أولًا</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              منصة الصادق لا تجمع أي بيانات شخصية. كل ما تفعله يبقى على جهازك.
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        <section>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
            <Database className="h-5 w-5 text-primary" aria-hidden="true" />
            البيانات المحفوظة محليًا
          </h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            تحفظ المنصة البيانات التالية على جهازك فقط (localStorage و IndexedDB):
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• المفضلة — العناصر التي اخترت حفظها.</li>
            <li>• قائمة الانتظار — الطابور الحالي.</li>
            <li>• سجل الاستماع — آخر المحتويات التي استمعت إليها.</li>
            <li>• موضع الاستماع — لإكمال الاستماع من حيث توقفت.</li>
            <li>• الإعدادات — القارئ، السرعة، المظهر.</li>
            <li>• الإحصائيات — وقت الاستماع اليومي والأسبوعي.</li>
            <li>• التنزيلات — الملفات الصوتية المنزّلة.</li>
            <li>• تقدم الحفظ والختمة والسبحة والإحصاءات المحلية الأخرى.</li>
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            باختصار: كل بياناتك محلية بالكامل — لا خادم يحفظها ولا طرف ثالث يطّلع عليها.
            للاطلاع على مصادر المحتوى وتراخيصه، راجع{" "}
            <Link
              href="/sources"
              className="inline-flex items-center gap-1 text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              وثيقة المصادر والتراخيص
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
            <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
            صلاحية الموقع الجغرافي (المواقيت والقبلة)
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            لا تطلب المنصة صلاحية موقعك إلا عندما تختار بنفسك «تحديد موقعي» في صفحة مواقيت
            الصلاة، وتُستخدم الإحداثيات لحسابين اثنين فقط: مواقيت الصلاة واتجاه القبلة.
            اتجاه القبلة يُحسب رياضيًا داخل جهازك، ولا تُخزَّن إحداثيات موقعك على الإطلاق
            ولا تُربط بهويتك ولا تُستخدم لأي غرض آخر — ويمكنك دائمًا الاختيار من قائمة المدن
            الجاهزة بدلًا من تحديد الموقع، أو رفض الإذن فلا يتوقف أي قسم آخر عن العمل.
          </p>
        </section>

        <section>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
            <BellRing className="h-5 w-5 text-primary" aria-hidden="true" />
            إشعارات المواقيت والأذكار
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            الإشعارات (تذكير المواقيت والأذكار) اختيارية بالكامل وتتطلب إذنك الصريح. لا نطلب
            الإذن إلا عند اختيارك تفعيلها من الإعدادات، ويمكنك إلغاؤها في أي وقت من
            الإعدادات أو من إعدادات المتصفح. تُنشأ الإشعارات محليًا على جهازك عبر Service
            Worker — فلا يوجد خادم يرسلها ولا رسائل تسويقية إطلاقًا.
          </p>
        </section>

        <section>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
            <Eye className="h-5 w-5 text-primary" aria-hidden="true" />
            ما الذي لا نجمعه
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• لا نجمع معلوماتك الشخصية (الاسم، البريد، الهاتف).</li>
            <li>• لا نستخدم ملفات تعريف الارتباط للتتبع.</li>
            <li>• لا نرسل بياناتك لأي خادم.</li>
            <li>• لا نستخدم أدوات تحليلية تتبع المستخدم.</li>
            <li>• لا نبيع بياناتك لأي طرف ثالث.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
            <Trash2 className="h-5 w-5 text-primary" aria-hidden="true" />
            التحكم في بياناتك
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            يمكنك في أي وقت مسح بياناتك المحلية من صفحة الإعدادات. يمكنك مسح سجل الاستماع
            فقط، أو مسح جميع البيانات دفعة واحدة. لا يمكن استرجاع البيانات بعد مسحها.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold">مصادر الصوت</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            تُحمَّل ملفات الصوت من مصادر خارجية معتمدة (EveryAyah.com و QuranicAudio.com)
            مباشرةً إلى متصفحك. لا تمر عبر خوادمنا. عند تنزيل محتوى للعمل دون إنترنت،
            يُحفظ على جهازك فقط.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold">التغييرات على السياسة</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            قد نُحدّث هذه السياسة مستقبلًا. أي تغييرات ستُنشر على هذه الصفحة. نلتزم
            دائمًا بمبدأ الخصوصية أولًا.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold">التواصل</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            لأي استفسار حول الخصوصية، يمكنك مراجعة صفحة الأسئلة الشائعة. نحن ملتزمون
            بشفافية كاملة في تعاملنا مع بياناتك — أو في الواقع، عدم تعاملنا معها.
          </p>
        </section>
      </div>

      <Card className="p-4 text-center">
        <p className="text-xs text-muted-foreground">
          منصة الصادق © 2026 — إعداد وتطوير علي محمد الصادق
        </p>
      </Card>
    </div>
  );
}
