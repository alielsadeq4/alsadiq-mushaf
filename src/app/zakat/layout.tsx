import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "حاسبة الزكاة — حساب الزكاة وزكاة الفطر محليًا";
const description =
  "احسب زكاة مالك (الذهب والفضة والنقود وعروض التجارة والديون) وزكاة الفطر بدقة وسهولة — حساب محلي بالكامل على جهازك: لا أسعار حية ولا API ولا إرسال أي بيانات لأي سيرفر، على منصة الصادق.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/zakat" },
  openGraph: {
    title,
    description,
    url: "/zakat",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function ZakatLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "حاسبة الزكاة",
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
        { "@type": "ListItem", position: 2, name: "حاسبة الزكاة", item: `${SITE_URL}/zakat` },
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
