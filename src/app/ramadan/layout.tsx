import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "وضع رمضان — العدّ التنازلي وختمة الشهر وأدعية الصائم";
const description =
  "رفيقك في رمضان: عدّ تنازلي لأول الشهر وختمة كاملة جزءًا يوميًا، أدعية الإفطار وليلة القدر بمصادر موثقة، برنامج يوم رمضان من السحور إلى قيام الليل — حساب هجري محلي بالكامل على منصة الصادق.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/ramadan" },
  openGraph: {
    title,
    description,
    url: "/ramadan",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RamadanLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "وضع رمضان",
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
