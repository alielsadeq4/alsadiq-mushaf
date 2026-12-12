import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "الرقية الشرعية بتلاوتها الحقيقية",
  description:
    "مجموعات الرقية الشرعية (الشاملة، التحصين اليومي، العين والحسد، السحر، الخوف والوسواس) بتلاوة صوتية حقيقية للآيات القرآنية آيةً آية: الفاتحة، آية الكرسي، آخر البقرة، المعوذات، وآيات الرقي من الأعراف ويونس وطه — مع الأدعية النبوية المأثورة نصوصًا.",
  alternates: { canonical: "/ruqyah" },
};

const ruqyahJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "الرقية الشرعية بتلاوتها الحقيقية",
  url: "/ruqyah",
  inLanguage: "ar",
  description:
    "مجموعات رقية شرعية موثقة تشغّل تلاوة حقيقية للآيات القرآنية من مصادر متعددة القراء، وتعرض الأدعية النبوية المأثورة نصوصًا للقراءة.",
};

export default function RuqyahLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ruqyahJsonLd) }}
      />
    </>
  );
}
