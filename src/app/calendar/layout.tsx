import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "التقويم الهجري والمناسبات — حساب أم القرى";
const description =
  "تقويم هجري كامل محليًا بحساب أم القرى: شبكة الشهور مع التنقل بينها، بطاقة اليوم بالتاريخين الهجري والميلادي، المناسبات الإسلامية (رأس السنة، عاشوراء، المولد النبوي الشريف، رمضان، العيدين، يوم عرفة) وتظليل الأيام البيض — بلا أي API خارجي.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/calendar" },
  openGraph: {
    title,
    description,
    url: "/calendar",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function CalendarLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "التقويم الهجري والمناسبات",
    description,
    inLanguage: "ar",
    url: `${SITE_URL}/calendar`,
    isPartOf: {
      "@type": "WebSite",
      name: "الصادق — منصة الاستماع الإسلامي",
      url: SITE_URL,
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "التقويم الهجري", item: `${SITE_URL}/calendar` },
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
