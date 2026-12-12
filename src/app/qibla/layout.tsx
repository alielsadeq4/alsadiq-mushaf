import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const TITLE = "القبلة — بوصلة حية نحو الكعبة";
const DESCRIPTION =
  "بوصلة حية تحدد اتجاه القبلة نحو الكعبة المشرفة من موقعك الحالي أو مدينتك، مع المسافة إلى مكة المكرمة بالكيلومترات — حساب فلكي محلي يعمل بدون إنترنت، وتنبيه أخضر عند الاستقامة نحو القبلة على منصة الصادق.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/qibla" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/qibla",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function QiblaLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: TITLE,
    description: DESCRIPTION,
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
        { "@type": "ListItem", position: 2, name: "القبلة", item: `${SITE_URL}/qibla` },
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
