import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "الإعدادات — الصادق",
  description:
    "إعدادات منصة الصادق: المظهر، القارئ الافتراضي، سرعة التشغيل، الإشعارات والمواقيت، والبيانات المحلية.",
  robots: { index: false, follow: true },
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
