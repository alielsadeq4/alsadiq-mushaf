import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "مواقيت الصلاة — حساب فلكي محلي يعمل بلا إنترنت";
const description =
  "مواقيت الفجر والشروق والظهر والعصر والمغرب والعشاء لأكثر من 45 مدينة عربية، محسوبة فلكيًا على جهازك عبر طريقة الهيئة المصرية أو أم القرى أو كراتشي أو رابطة العالم الإسلامي — مع عدّ تنازلي للصلاة القادمة وحلقة تقدم واتجاه القبلة، بلا إنترنت ولا مفاتيح API.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/prayer-times" },
  openGraph: {
    title,
    description,
    url: "/prayer-times",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function PrayerTimesLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "مواقيت الصلاة",
    alternateName: "Prayer Times",
    description,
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
        { "@type": "ListItem", position: 2, name: "مواقيت الصلاة", item: `${SITE_URL}/prayer-times` },
      ],
    },
  };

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
