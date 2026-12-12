import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "تعليم الصلاة — دليل الوضوء والصلاة وأذكار الحركة خطوة بخطوة";
const description =
  "دليل تعليم الصلاة على منصة الصادق للملتحقين حديثًا: 10 خطوات للوضوء من حديث عثمان بن عفان رضي الله عنه (البخاري 159، مسلم 226)، و14 خطوة لصلاة ركعتين نموذجية بنصوصها المشكولة (الاستفتاح والتشهد والصلاة الإبراهيمية وسجود السهو)، وأذكار الحركة الخمسة من حصن المسلم، وشروط الصلاة — مع استماع الفاتحة والإخلاص بصوت الحصري معلّم، ووضع محاكاة للإتمام، واختبار ذاتي من 18 سؤالًا.";
const url = "/prayer-guide";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "تعليم الصلاة — الوضوء والصلاة وأذكار الحركة خطوة بخطوة",
  alternateName: "دليل تعليم الصلاة",
  description:
    "دليل تعليمي للمبتدئين والملتحقين حديثًا: خطوات الوضوء من حديث عثمان (البخاري 159، مسلم 226)، وخطوات صلاة ركعتين بنصوصها، وأذكار الحركة من حصن المسلم، وشروط الصلاة — على منصة الصادق.",
  inLanguage: "ar",
  isPartOf: {
    "@type": "WebSite",
    name: "الصادق — منصة الاستماع الإسلامي",
    url: SITE_URL,
  },
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "تعليم الصلاة", item: `${SITE_URL}${url}` },
    ],
  },
};

export default function PrayerGuideLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
