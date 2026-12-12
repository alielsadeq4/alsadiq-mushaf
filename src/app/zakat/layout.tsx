import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "حاسبة الزكاة — نقد وذهب وفضة وأسهم وزكاة الفطر";
const description =
  "حاسبة الزكاة على منصة الصادق: ربع العشر (2.5%) بعد بلوغ النصاب وحولان الحول (أبو داود 1562)، نصاب الذهب 85 جرامًا (أبو داود 1573) والفضة 595 جرامًا (مسلم 979)، محوّل عيارات الذهب، عدّاد الحول الهجري محليًّا، وحاسبة زكاة الفطر صاعًا عن كل نفر (متفق عليه: البخاري 1503، مسلم 985) — تعمل كلها على جهازك دون اتصال، وجدول الخلافات مع بطاقة إحالة إلى أهل العلم.";
const url = "/zakat";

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
  name: "حاسبة الزكاة — نقد وذهب وفضة وأسهم وزكاة الفطر",
  alternateName: "حاسبة الزكاة وزكاة الفطر",
  description:
    "حاسبة زكاة المال (2.5% بعد النصاب والحول) وزكاة الفطر بمصادر موثقة: أبو داود 1562 و1573، مسلم 979، البخاري 1503 ومسلم 985 — تعمل محليًا على الجهاز دون اتصال.",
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
      { "@type": "ListItem", position: 2, name: "حاسبة الزكاة", item: `${SITE_URL}${url}` },
    ],
  },
};

export default function ZakatLayout({ children }: { children: ReactNode }) {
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
