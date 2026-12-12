import type { MetadataRoute } from "next";
import { SURAHS } from "@/data/surahs";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alsadiq-mushaf.vercel.app").replace(/\/+$/, "");

const MAIN_ROUTES = [
  "",
  "/quran",
  "/hifdh",
  "/kids",
  "/ruqyah",
  "/morning",
  "/evening",
  "/after-prayer",
  "/adhkar-misc",
  "/names",
  "/salawat",
  "/tasbih",
  "/prayer-times",
  "/qibla",
  "/adhkar",
  "/duas",
  "/hadith",
  "/zakat",
  "/learn",
  "/calendar",
  "/stats",
  "/ramadan",
  "/library",
  "/search",
  "/settings",
  "/about",
  "/faq",
  "/privacy",
  "/sources",
  // الأقسام العشرة الجديدة
  "/daily-plan",
  "/fasting",
  "/hajj",
  "/istikhara",
  "/prophets",
  "/sirah",
  "/tajweed",
  "/moods",
  "/prayer-guide",
  // القسمان الجديدان
  "/tahseen",
  "/mushaf",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const mainEntries: MetadataRoute.Sitemap = MAIN_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));

  const surahEntries: MetadataRoute.Sitemap = SURAHS.map((surah) => ({
    url: `${SITE_URL}/quran/${surah.id}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...mainEntries, ...surahEntries];
}
