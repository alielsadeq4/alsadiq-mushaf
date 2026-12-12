import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "قصص الأنبياء — ملخصات قرآنية وآيات مفتاحية للاستماع";
const description =
  "قصص الأنبياء في القرآن على منصة الصادق: ست عشرة قصة بترتيب زمني — من آدم إلى محمد ﷺ — بملخص قرآني مشهور بلا إسرائيليات، وآيات مفتاحية تُستمع مباشرة من المصحف، وعبرة في سطر لكل قصة.";
const url = "/prophets";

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
  name: "قصص الأنبياء — الملخصات القرآنية والآيات المفتاحية والعبر",
  alternateName: "قصص الأنبياء في القرآن",
  description:
    "ست عشرة قصة لأنبياء القرآن بترتيب زمني، بملخص قرآني مشهور وآيات مفتاحية قابلة للاستماع وعبرة في سطر — على منصة الصادق.",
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
      { "@type": "ListItem", position: 2, name: "قصص الأنبياء", item: `${SITE_URL}${url}` },
    ],
  },
};

export default function ProphetsLayout({ children }: { children: ReactNode }) {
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
