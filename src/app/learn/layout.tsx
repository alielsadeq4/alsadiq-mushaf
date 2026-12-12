import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "دليل الوضوء والصلاة — خطوة بخطوة بالمصادر الصحيحة";
const description =
  "دليل تعليمي خطوة بخطوة للوضوء والصلاة على منصة الصادق: خطوات الوضوء التسع، وخطوات الصلاة من تكبيرة الإحرام إلى السلام، بأذكارها وصيغها المشهورة — موثقة من صحيح البخاري وصحيح مسلم.";
const url = "/learn";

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

export default function LearnLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "دليل الوضوء والصلاة",
    alternateName: "دليل العبادة — خطوة بخطوة",
    description: "الوضوء والصلاة خطوة بخطوة بالمصادر الصحيحة — صحيح البخاري وصحيح مسلم",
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
        { "@type": "ListItem", position: 2, name: "دليل الوضوء والصلاة", item: `${SITE_URL}/learn` },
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
