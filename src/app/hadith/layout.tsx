import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "أحاديث مختارة — أربعون حديثًا صحيحًا";
const description =
  "أربعون حديثًا صحيحًا مختارة من صحيح البخاري وصحيح مسلم وكتب السنة المعتمدة، موزعة على مواضيع الحياة اليومية: النية والإخلاص، الأخلاق، الرحمة، الصلاة، القرآن، الذكر والدعاء، الصبر، الأعمال الصالحة، بر الوالدين والصداقة، والزهد والتوكل — مع فائدة عملية من سطر لكل حديث، ومفضلة ومشاركة. على منصة الصادق.";
const url = "/hadith";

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

export default function HadithLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "أحاديث مختارة — أربعون حديثًا صحيحًا",
    description: "أربعون حديثًا صحيحًا مختارة في الحياة اليومية مع الموضوع والراوي والفائدة العملية",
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
        { "@type": "ListItem", position: 2, name: "أحاديث مختارة", item: `${SITE_URL}/hadith` },
      ],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {children}
    </>
  );
}
