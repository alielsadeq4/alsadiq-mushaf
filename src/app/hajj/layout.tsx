import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "الحج والعمرة الميسر — المناسك خطوة بخطوة";
const description =
  "مناسك العمرة والحج خطوة بخطوة بالترتيب المعروف: الإحرام والتلبية، والطواف، والسعي، والحلق، ومن يوم التروية إلى الوقوف بعرفة ومزدلفة والرمي وطواف الوداع — مع التلبية وأذكار المناسك المعروفة، وبيان مواضع اختلاف الفقهاء دون تفصيل — على منصة الصادق.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/hajj" },
  openGraph: {
    title,
    description,
    url: "/hajj",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function HajjLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "الحج والعمرة الميسر",
    alternateName: "المناسك خطوة بخطوة",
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
        { "@type": "ListItem", position: 2, name: "الحج والعمرة الميسر", item: `${SITE_URL}/hajj` },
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
