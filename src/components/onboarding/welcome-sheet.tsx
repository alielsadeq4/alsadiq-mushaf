"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BookOpen, Compass, Headphones, Sunrise, Mic } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { GlowButton } from "@/components/ui/glow-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RECITERS, DEFAULT_RECITER_ID } from "@/data/reciters";
import { usePlayerStore } from "@/stores/player";

/**
 * ورقة الترحيب لأول زيارة — تظهر مرة واحدة فقط.
 * العلم: localStorage «sadik:onboarded» = "v2" (انظر docs/STORAGE-CONTRACTS.md)
 * نقطة التركيب: داخل الصفحة الرئيسية فقط (src/app/page.tsx) — ليس في AppShell.
 */
const ONBOARDED_KEY = "sadik:onboarded";
const ONBOARDED_VALUE = "v2";

const QUICK_LINKS = [
  {
    href: "/quran",
    icon: BookOpen,
    title: "استمع للمصحف",
    desc: "١١٤ سورة بتلاوة آية بآية",
  },
  {
    href: "/morning",
    icon: Sunrise,
    title: "أذكارك اليومية",
    desc: "ورد الصباح والمساء من حصن المسلم",
  },
  {
    href: "/prayer-times",
    icon: Compass,
    title: "مواقيتك وقبلتك",
    desc: "مواقيت الصلاة واتجاه القبلة",
  },
] as const;

const noopSubscribe = () => () => {};

export function WelcomeSheet() {
  const [open, setOpen] = useState(false);
  // بوابة الترطيب عبر useSyncExternalStore (نفس نمط daily-plan) — بلا setState داخل الأثر
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [reciterId, setReciterId] = useState<string>(DEFAULT_RECITER_ID);
  const setPlayerReciterId = usePlayerStore((s) => s.setReciterId);

  useEffect(() => {
    let seen = false;
    try {
      seen = window.localStorage.getItem(ONBOARDED_KEY) === ONBOARDED_VALUE;
    } catch {
      seen = false;
    }
    // فتح الورقة داخل ردّ rAF وليس في جسم الأثر المتزامن
    if (!seen) {
      const raf = requestAnimationFrame(() => setOpen(true));
      return () => cancelAnimationFrame(raf);
    }
  }, []);

  const finish = () => {
    try {
      window.localStorage.setItem(ONBOARDED_KEY, ONBOARDED_VALUE);
    } catch {
      /* التخزين غير متاح — لا مانع من الإغلاق */
    }
    setOpen(false);
  };

  // لا نصَّ إطلاقًا قبل التثبيت على العميل — يمنع اختلاف الترطيب
  if (!mounted) return null;

  return (
    <Sheet open={open} onOpenChange={(v) => (v ? setOpen(true) : finish())}>
      <SheetContent
        side="bottom"
        className="rounded-t-3xl border-border bg-card max-h-[92vh] overflow-y-auto"
      >
        <SheetHeader className="text-center items-center pb-2">
          {/* شعار العلامة */}
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-gold/90 to-gold/70 shadow-lg shadow-black/20"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8 text-burgundy"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                d="M12 4v16M4 6c2 0 4 1 8 2 4-1 6-2 8-2v12c-2 0-4 1-8 2-4-1-6-2-8-2V6z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <SheetTitle
            className="text-3xl font-bold text-primary"
            style={{ fontFamily: "var(--font-arabic)" }}
          >
            الصادق
          </SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground">
            منصة الاستماع الإسلامي — قرآن ورقية وأذكار، بلا حساب وبلا إعلانات،
            وبياناتك كلها على جهازك.
          </SheetDescription>
        </SheetHeader>

        {/* بطاقات البدء السريع */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-1">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={finish}
                aria-label={item.title}
                className="pressable flex sm:flex-col items-center gap-3 sm:gap-2 rounded-xl border border-border bg-background/60 p-3 text-start sm:text-center min-h-[72px] hover:border-primary/40 hover:bg-accent/5 transition-colors"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{item.title}</span>
                  <span className="block text-[11px] text-muted-foreground leading-snug">
                    {item.desc}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>

        {/* اختيار القارئ الافتراضي */}
        <div className="mt-3 rounded-xl border border-border bg-background/60 p-3">
          <label
            htmlFor="welcome-reciter"
            className="mb-2 flex items-center gap-2 text-sm font-bold"
          >
            <Headphones
              className="h-4 w-4 text-primary"
              aria-hidden="true"
            />
            اختيار القارئ الافتراضي
          </label>
          <Select
            value={reciterId}
            onValueChange={(v) => {
              setReciterId(v);
              setPlayerReciterId(v);
            }}
          >
            <SelectTrigger
              id="welcome-reciter"
              aria-label="اختيار القارئ الافتراضي"
              className="h-11 w-full"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Mic
                  className="h-4 w-4 text-muted-foreground flex-shrink-0"
                  aria-hidden="true"
                />
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {RECITERS.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.arabicName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-2 text-[11px] text-muted-foreground">
            يمكنك تغييره لاحقًا من الإعدادات أو من صفحة القرآن.
          </p>
        </div>

        {/* البدء */}
        <div className="pt-4 pb-1">
          <GlowButton
            size="lg"
            onClick={finish}
            className="w-full"
            aria-label="لنبدأ رحلتنا"
          >
            لنبدأ رحلتنا
          </GlowButton>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            بالمتابعة أنت توافق على أن جميع بياناتك تُخزَّن محليًا على جهازك فقط.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default WelcomeSheet;
