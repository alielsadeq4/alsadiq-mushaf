import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "أحكام التجويد الميسر — تعلّم مع أمثلة مسموعة";
const description =
  "دليل ميسّر لأهم أحكام التجويد: النون الساكنة والتنوين (الإظهار والإدغام والإقلاب والإخفاء)، ميم الساكنة، المدود، القلقلة، اللام الشمسية والقمرية، اللام الساكنة، وهمزة الوصل والقطع — بشرح واضح وخطوات عملية وأمثلة قرآنية حرفية من المصحف العثماني مع زر استماع يفتح الآية داخل المصحف.";
const url = "/tajweed";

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

export default function TajweedLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "أحكام التجويد الميسر",
    alternateName: "قواعد التجويد بأمثلة مسموعة",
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
        { "@type": "ListItem", position: 2, name: "أحكام التجويد الميسر", item: `${SITE_URL}/tajweed` },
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
