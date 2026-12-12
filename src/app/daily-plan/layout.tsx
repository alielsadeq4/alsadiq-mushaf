import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "الورد اليومي — خطتك في مكان واحد";
const description =
  "ورد يومي واحد يجمع يومك كله على منصة الصادق: الورد القرآني، أذكار الصباح والمساء، هدف التسبيح، الصلاة على النبي ﷺ، ودعاء قرآني يتغيّر كل يوم — مع حلقة تقدّم وسلسلة أيام متتالية، بلا حساب ولا إنترنت.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/daily-plan" },
  openGraph: {
    title,
    description,
    url: "/daily-plan",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function DailyPlanLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "الورد اليومي",
    alternateName: "خطتك اليومية في مكان واحد",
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
        { "@type": "ListItem", position: 2, name: "الورد اليومي", item: `${SITE_URL}/daily-plan` },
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
