/**
 * navigation.ts — المصدر الوحيد لتنقل المنصة (درس موحّد: لا قوائم مكررة).
 * كل شاشة جديدة تُسجَّل هنا فقط — الشريط الجانبي والدرج والتبويبات تقرأ من هنا.
 */
import {
  Home,
  BookOpen,
  BookMarked,
  Baby,
  Shield,
  Sunrise,
  Moon,
  BellRing,
  ListChecks,
  Sparkles,
  Heart,
  CircleDot,
  Compass,
  Library,
  Search,
  Settings,
  CalendarDays,
  CompassIcon,
  HandHeart,
  BookHeart,
  Landmark,
  GraduationCap,
  Trophy,
  ScrollText,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** وصف قصير يظهر تحت العنوان في الدرج وبطاقات "المزيد" */
  hint?: string;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "quran",
    title: "القرآن والكلم",
    items: [
      { href: "/quran", label: "المصحف الكامل", icon: BookOpen, hint: "114 سورة بتلاوة متزامنة" },
      { href: "/hifdh", label: "الحفظ والختمة", icon: BookMarked, hint: "خطتك وختمتك خطوة بخطوة" },
      { href: "/kids", label: "سور للصغار", icon: Baby, hint: "مختارات قصيرة بألوان مبهجة" },
      { href: "/search", label: "البحث الشامل", icon: Search, hint: "في الآيات والأذكار والدعاء" },
    ],
  },
  {
    id: "worship",
    title: "العبادة اليومية",
    items: [
      { href: "/prayer-times", label: "مواقيت الصلاة", icon: Compass, hint: "حساب فلكي يعمل بلا إنترنت" },
      { href: "/qibla", label: "القبلة", icon: CompassIcon, hint: "بوصلة حية واتجاه الكعبة" },
      { href: "/calendar", label: "التقويم الهجري", icon: CalendarDays, hint: "الأشهر والمناسبات الإسلامية" },
      { href: "/tasbih", label: "السبحة الإلكترونية", icon: CircleDot, hint: "عدّ بالهدف والاهتزاز" },
      { href: "/names", label: "الأسماء الحسنى", icon: Sparkles, hint: "99 اسمًا بمعانِها" },
      { href: "/salawat", label: "الصلاة على النبي ﷺ", icon: Heart, hint: "عشر صيغ بفضائلها" },
    ],
  },
  {
    id: "adhkar",
    title: "الأذكار والدعاء",
    items: [
      { href: "/morning", label: "أذكار الصباح", icon: Sunrise, hint: "حصنك اليومي الصباحي" },
      { href: "/evening", label: "أذكار المساء", icon: Moon, hint: "حصنك اليومي المسائي" },
      { href: "/after-prayer", label: "أذكار بعد الصلاة", icon: BellRing, hint: "أدعية الفرض والتسبيح" },
      { href: "/adhkar", label: "موسوعة الأذكار", icon: ListChecks, hint: "لكل حالة ومناسبة ذِكر" },
      { href: "/duas", label: "أدعية قرآنية", icon: BookHeart, hint: "«ربنا» في القرآن كاملًا" },
      { href: "/ruqyah", label: "الرقية الشرعية", icon: Shield, hint: "مجموعات موثقة بتلاوتها" },
    ],
  },
  {
    id: "learn",
    title: "تعلم وأعمال",
    items: [
      { href: "/learn", label: "الوضوء والصلاة", icon: GraduationCap, hint: "دليل مصوّر خطوة بخطوة" },
      { href: "/zakat", label: "حاسبة الزكاة", icon: HandHeart, hint: "ذهب وفضة ونقود وعروض" },
      { href: "/hadith", label: "أحاديث مختارة", icon: ScrollText, hint: "٤٠ حديثًا صحيحًا مشروحًا" },
      { href: "/ramadan", label: "وضع رمضان", icon: Moon, hint: "عد تنازلي وبرنامج اليوم" },
    ],
  },
  {
    id: "progress",
    title: "تقدمي",
    items: [
      { href: "/library", label: "مكتبتي", icon: Library, hint: "المفضلة والتنزيلات والتاريخ" },
      { href: "/stats", label: "إنجازاتي", icon: Trophy, hint: "سلاسل وإنجازات وإحصاءات" },
    ],
  },
];

export const FLAT_NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** روابط التذييل واللوحات الثانوية (خارج المجموعات) */
export const FOOTER_NAV: NavItem[] = [
  { href: "/settings", label: "الإعدادات", icon: Settings },
  { href: "/about", label: "حول المشروع", icon: Landmark },
  { href: "/faq", label: "الأسئلة الشائعة", icon: ListChecks },
  { href: "/sources", label: "المصادر والتراخيص", icon: ScrollText },
];

/** أعلى شريط سطح المكتب — أهم 7 */
export const DESKTOP_NAV: NavItem[] = [
  { href: "/", label: "الرئيسية", icon: Home },
  { href: "/quran", label: "المصحف", icon: BookOpen },
  { href: "/prayer-times", label: "المواقيت", icon: Compass },
  { href: "/morning", label: "أذكار الصباح", icon: Sunrise },
  { href: "/evening", label: "أذكار المساء", icon: Moon },
  { href: "/tasbih", label: "السبحة", icon: CircleDot },
  { href: "/hifdh", label: "الحفظ", icon: BookMarked },
];

/** تبويبات الجوال الخمسة الذهبية */
export const MOBILE_TABS: NavItem[] = [
  { href: "/", label: "الرئيسية", icon: Home },
  { href: "/quran", label: "المصحف", icon: BookOpen },
  { href: "/prayer-times", label: "المواقيت", icon: Compass },
  { href: "/adhkar", label: "الأذكار", icon: ListChecks },
  { href: "/library", label: "مكتبتي", icon: Library },
];

/** هل هذا المسار نشط؟ (يدعم الأقسام الفرعية مثل /adhkar/friday و/quran/12) */
export function isNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}
