import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const title = "سور للصغار — استماع وحفظ بأصوات نخبة القرّاء";
const description =
  "سور قصيرة محبوبة مرتبة بمستويات للصغار — الفاتحة والإخلاص والمعوذات وسور الجزء الثلاثين الأخير — مع وضع التسميع والاستماع الفوري وفوائد موثقة بمصادر صحيحة، على منصة الصادق.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/kids" },
  openGraph: {
    title,
    description,
    url: "/kids",
    type: "website",
    siteName: "الصادق",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function KidsLayout({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "سور للصغار",
    description,
    inLanguage: "ar",
    isPartOf: { "@type": "WebSite", name: "الصادق", url: SITE_URL },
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
