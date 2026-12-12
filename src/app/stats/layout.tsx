import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "إنجازاتي — سلسلتك ووصولك";
const description =
  "لوحة إنجازاتك على منصة الصادق: دقائق الاستماع، عدّ التسبيح، صفحات الختمة المحفوظة، الأدعية المكررة، سلسلة الأيام المتتالية، والأوسمة المفتوحة — كل أرقامك الحقيقية في مكان واحد.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/stats" },
  openGraph: {
    title,
    description,
    url: "/stats",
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
  name: title,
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
      { "@type": "ListItem", position: 2, name: "إنجازاتي", item: `${SITE_URL}/stats` },
    ],
  },
};

export default function StatsLayout({ children }: { children: ReactNode }) {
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
