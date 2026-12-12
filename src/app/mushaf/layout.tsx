import type { Metadata } from "next";

/** غلاف مسار المصحف الورقي — Metadata للفهرس (الصفحات الداخلية لها metadata خاصة) */
export const metadata: Metadata = {
  title: "المصحف الورقي",
  description:
    "المصحف الورقي كاملًا — 604 صفحات كالمصحف المدني بالرسم العثماني، بخط أميري وإطارات ذهبية، مربوط بورد الختمة اليومي مع استماع وتنقّل سلس.",
};

export default function MushafLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
