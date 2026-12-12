import type { Metadata } from "next";
import type { ReactNode } from "react";

import { RABBANA_DUAS } from "@/data/rabbana-duas";
import { getSurahById } from "@/data/surahs";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const TITLE = "الأدعية القرآنية — ربنا في القرآن";
const DESCRIPTION = `«ربنا» الذي علّمنا إياه الله في كتابه — مجموعة مختارة من ${RABBANA_DUAS.length} أدعية قرآنية مشهورة من البقرة وآل عمران والأعراف والمائدة والفرقان والشعراء والقصص والأحقاف والحشر والممتحنة، مع سياق نزول كل دعاء ومحوره (الثبات، الرزق، العفو، الاستغفار، حسن الخاتمة)، ونسخ ومشاركة وحفظ المفضلة على منصة الصادق.`;
const URL = "/duas";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function DuasLayout({ children }: { children: ReactNode }) {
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
        { "@type": "ListItem", position: 2, name: "الأدعية القرآنية", item: `${SITE_URL}${URL}` },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      name: "أدعية «ربنا» في القرآن الكريم",
      numberOfItems: RABBANA_DUAS.length,
      itemListElement: RABBANA_DUAS.map((d, i) => {
        const surah = getSurahById(d.surahId);
        return {
          "@type": "ListItem",
          position: i + 1,
          name: `دعاء من سورة ${surah?.name ?? d.surahId} — الآية ${d.ayahNumber}`,
          url: `${SITE_URL}/quran/${d.surahId}?ayah=${d.ayahNumber}`,
        };
      }),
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
