import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "دليل الصيام — أحكام وأذكار على المشهور";
const description =
  "أحكام الصيام على المشهور: أركانه، ومن يُعفى منه، ومفسداته المعروفة، وعشر مسائل شائعة مع جوابها الموجز، وأذكار الصائم الموثقة من دعاء الإفطار إلى فضل السحور — على منصة الصادق.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/fasting" },
  openGraph: {
    title,
    description,
    url: "/fasting",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function FastingLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "دليل الصيام",
    alternateName: "أحكام وأذكار الصيام",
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
        { "@type": "ListItem", position: 2, name: "دليل الصيام", item: `${SITE_URL}/fasting` },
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
