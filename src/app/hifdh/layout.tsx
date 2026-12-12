import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(
  /\/+$/,
  ""
);

const title = "الحفظ والختمة — خطة يومية وتتبع 604 صفحة";
const description =
  "مركز الحفظ والختمة على منصة الصادق: وضع 604 صفحة بشبكة جزء بجزء (محفوظة/مراجعة)، خطة يومية بعدد الصفحات، حلقة تقدم كاملة، تاريخ ختمة متوقع، ومتابعة سلسلة الأيام المتتالية — بياناتك محفوظة على جهازك فقط.";
const url = "/hifdh";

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

export default function HifdhLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "الحفظ والختمة",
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
        { "@type": "ListItem", position: 2, name: "الحفظ والختمة", item: `${SITE_URL}/hifdh` },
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
