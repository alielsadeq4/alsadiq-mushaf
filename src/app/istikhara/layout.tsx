import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "الاستخارة — خطوات صلاة الاستخارة والدعاء الكامل";
const description =
  "دليل الاستخارة على منصة الصادق: خطوات صلاة الاستخارة كما في حديث جابر رضي الله عنهما (البخاري 1162)، والدعاء الكامل المعروف حرفيًا مع نسخه، وكيف تُقرأ الإجابة — تسهيلًا أو صرًّا — ومتى تُستحب الاستخارة في الأمور المباحة، بإجمالٍ من الكتب المعتمدة.";
const url = "/istikhara";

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
  name: "الاستخارة — الخطوات والدعاء والمرشد العملي",
  alternateName: "دليل صلاة الاستخارة",
  description:
    "خطوات صلاة الاستخارة والدعاء الكامل من حديث جابر (البخاري 1162) مع مرشد عملي — على منصة الصادق.",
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
      { "@type": "ListItem", position: 2, name: "الاستخارة", item: `${SITE_URL}${url}` },
    ],
  },
};

export default function IstikharaLayout({ children }: { children: ReactNode }) {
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
