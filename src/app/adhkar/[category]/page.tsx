import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EXTRA_ADHKAR_GROUPS, getExtraGroupById } from "@/data/adhkar-extra";
import { ExtraAdhkarView } from "@/components/azkar/extra-adhkar-view";

type PageProps = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return EXTRA_ADHKAR_GROUPS.map((group) => ({ category: group.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  const group = getExtraGroupById(category);

  if (!group) {
    return { title: "القسم غير موجود — موسوعة الأذكار" };
  }

  const title = `${group.title} — موسوعة الأذكار`;
  const description = `${group.description} — ${group.items.length} ذكرًا موثقًا من ${group.source} على منصة الصادق.`;
  const url = `/adhkar/${group.id}`;

  return {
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
}

export default async function ExtraAdhkarCategoryPage({ params }: PageProps) {
  const { category } = await params;
  const group = getExtraGroupById(category);

  if (!group) notFound();

  // key={group.id}: إعادة تركيب العرض عند التنقل بين الأقسام — تُصفَّر العدّادات تلقائيًا
  return <ExtraAdhkarView key={group.id} group={group} />;
}
