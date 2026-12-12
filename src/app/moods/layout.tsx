import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "حالتي الآن — آيات لكل حالة من القرآن الكريم";
const description =
  "قسم حالتي الآن على منصة الصادق: ثماني حالات (قلق وضيق صدر، حزن وهم، همّ الرزق، الندم والتوبة، السكينة، الامتنان والحمد، قبل قرار مهم، التحصين والشفاء) مع مدى قرآني لكل حالة من نص المصحف نفسه — استمع للمدى أو للسورة كاملة، وانسخ الآية وشاركها. بلا حساب وبلا تتبع.";
const url = "/moods";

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

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "حالتي الآن — آيات لكل حالة",
  alternateName: "قسم الحالات النفسية القرآنية",
  description:
    "ثماني حالات نفسية مع مدى قرآني لكل حالة من نص المصحف نفسه، مع تشغيل المدى أو السورة كاملة ونسخ ومشاركة الآيات — على منصة الصادق.",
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
      { "@type": "ListItem", position: 2, name: "حالتي الآن", item: `${SITE_URL}${url}` },
    ],
  },
};

export default function MoodsLayout({ children }: { children: ReactNode }) {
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
