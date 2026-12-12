import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "أسماء الله الحسنى — الأسماء التسعة والتسعون بالمعنى والتسبيح";
const description =
  "أسماء الله الحسنى التسعة والتسعون بمعانٍ مختصرة موثقة من تيسير الكريم الرحمن للسعدي — ابحث وسبّح كل اسم بعدّاد محفوظ على جهازك، وتابع تقدّمك في أحصاء الأسماء على منصة الصادق.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/names" },
  openGraph: {
    title,
    description,
    url: "/names",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function NamesLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "أسماء الله الحسنى",
    description,
    inLanguage: "ar",
    isPartOf: { "@type": "WebSite", name: "الصادق", url: SITE_URL },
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
