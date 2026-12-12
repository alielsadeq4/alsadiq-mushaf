import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "السيرة النبوية — خط الزمن من المولد إلى الوفاة ﷺ";
const description =
  "خط زمن تفاعلي لمحطات السيرة النبوية ﷺ: الولادة بمكة، الرضاعة في بني سعد، البعثة في غار حراء، الإسراء والمعراج، الهجرة إلى المدينة، بدر وأحد وصلح الحديبية، فتح مكة، حجة الوداع، والوفاة ﷺ — من الثابت المشهور فقط، بصياغة حذرة للتواريخ التقديرية، مع العبرة من كل محطة.";
const url = "/sirah";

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
  name: "السيرة النبوية — خط الزمن",
  alternateName: "خط الزمن النبوي — من المولد إلى الوفاة ﷺ",
  description:
    "محطات السيرة النبوية ﷺ في خط زمن تفاعلي — من الثابت المشهور مع العبرة — على منصة الصادق.",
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
      { "@type": "ListItem", position: 2, name: "السيرة النبوية", item: `${SITE_URL}${url}` },
    ],
  },
};

export default function SirahLayout({ children }: { children: ReactNode }) {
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
