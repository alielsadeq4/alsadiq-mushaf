import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "التحصين — الصيغ الواقية الثابتة من الكتاب والسنة";
const description =
  "دليل التحصين على منصة الصادق: 11 بابًا و48 صيغة واقية موثقة — تحصين الصباح والمساء والنوم والخروج والسفر والبيت والأطفال والعين والوسواس والخوف — كل صيغة بمصدرها وفضلها، مع قائمة تحصين يومي بعدّادات وسلسلة التزام وتشغيل صوتي للمعوذات وآية الكرسي.";
const url = "/tahseen";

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
  name: "التحصين — الصيغ الواقية الثابتة",
  alternateName: "دليل التحصين الشرعي",
  description:
    "أذكار التحصين الواقية من الكتاب والسنة: الصيغ الثابتة صباحًا ومساءً، وتحصين النوم والخروج والسفر والبيت والأطفال والعين والوسواس والخوف — بمصادرها من الصحيحين والسنن الصحيحة.",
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
      { "@type": "ListItem", position: 2, name: "التحصين", item: `${SITE_URL}${url}` },
    ],
  },
};

export default function TahseenLayout({ children }: { children: ReactNode }) {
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
