import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "موسوعة الأذكار — لكل حالة ومناسبة ذِكرٌ يجيب",
  description:
    "موسوعة الأذكار على منصة الصادق: أذكار ووصايا الجمعة، وتكبير العيد ووصف يومه، وأذكار المطر والاستسقاء، ودعاء رؤية الهلال، ودعاء إتمام القرآن — مع صفحات أذكار الصباح والمساء وبعد الصلاة والمواقف اليومية، جميعها موثقة من حصن المسلم والصحيحين.",
  alternates: { canonical: "/adhkar" },
  openGraph: {
    title: "موسوعة الأذكار — منصة الصادق",
    description:
      "أذكار الجمعة والعيد والمطر والاستسقاء ورؤية الهلال وإتمام القرآن — لكل حالة ومناسبة ذِكرٌ يجيب، من حصن المسلم والصحيحين.",
    url: "/adhkar",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title: "موسوعة الأذكار — منصة الصادق",
    description:
      "أذكار الجمعة والعيد والمطر والاستسقاء ورؤية الهلال وإتمام القرآن — موثقة من حصن المسلم والصحيحين.",
  },
};

export default function AdhkarLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "موسوعة الأذكار",
    description:
      "أذكار ووصايا الجمعة، تكبير العيد، أذكار المطر والاستسقاء، دعاء رؤية الهلال، دعاء إتمام القرآن — مع أذكار الصباح والمساء وبعد الصلاة والمواقف اليومية — موثقة من حصن المسلم والصحيحين.",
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
        { "@type": "ListItem", position: 2, name: "موسوعة الأذكار", item: `${SITE_URL}/adhkar` },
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
