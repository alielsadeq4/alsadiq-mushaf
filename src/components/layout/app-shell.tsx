"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Search, Settings } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { HijriChip } from "@/components/layout/hijri-chip";
import { GlobalPlayerBar } from "@/components/audio/global-player-bar";
import { usePlayerStore, useAudioEngineState } from "@/stores/player";
import { useLibraryStore } from "@/stores/library";
import {
  DESKTOP_NAV,
  FOOTER_NAV,
  MOBILE_TABS,
  NAV_GROUPS,
  isNavActive,
  type NavItem,
} from "@/config/navigation";

/**
 * AppShell — الهيكل الأم: هيدر زجاجي + درج جوال مجموعة + شريط تبويبات ذهبي.
 * التنقل يُقرأ من src/config/navigation.ts حصريًا — لا قوائم مكررة هنا.
 */
const noopSubscribe = () => () => {};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // بوابة الترطيب عبر useSyncExternalStore (نفس نمط daily-plan) — بلا setState داخل الأثر
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // إغلاق الدرج عند تغيير المسار — يُعدَّل أثناء الرندر بنمط prev-key الشرطي
  // (نمط React المعتمد «اضبط الحالة عند تغيّر prop») بدل useEffect متزامن.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setDrawerOpen(false);
  }

  const engine = useAudioEngineState();
  const initPlayer = usePlayerStore((s) => s.init);
  const initLibrary = useLibraryStore((s) => s.init);
  const currentTrack = engine.getCurrentTrack();
  const showPlayerBar = !!currentTrack;

  useEffect(() => {
    initPlayer();
    initLibrary();
  }, [initPlayer, initLibrary]);

  // حفظ موضع التلاوة دوريًا
  useEffect(() => {
    if (!mounted) return;
    const interval = setInterval(() => {
      const engine = getAudioEngine();
      engine.savePosition();
    }, 5000);
    return () => clearInterval(interval);
  }, [mounted]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* الهيدر */}
      <header className="glass-strong sticky top-0 z-40 border-b border-border/60 pt-safe">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
          {/* مشغل قائمة الجوال */}
          <div className="flex items-center gap-2">
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="القائمة">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </svg>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 p-0">
                <DrawerContent pathname={pathname} />
              </SheetContent>
            </Sheet>

            <Link href="/" className="flex items-center gap-2">
              <Logo />
              <div className="hidden sm:block">
                <p className="text-base font-bold leading-tight">الصادق</p>
                <p className="text-[10px] text-muted-foreground">منصة الاستماع الإسلامي</p>
              </div>
            </Link>
          </div>

          {/* شريط سطح المكتب */}
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="التنقل الرئيسي">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "pressable flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary dark:text-[#E3C888]"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* التاريخ الهجري + بحث + إعدادات */}
          <div className="flex items-center gap-1">
            <HijriChip className="hidden xl:inline-flex" />
            <Link href="/search" className="hidden md:flex">
              <Button variant="ghost" size="icon" aria-label="البحث">
                <Search className="h-5 w-5" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/settings" className="hidden md:flex">
              <Button variant="ghost" size="icon" aria-label="الإعدادات">
                <Settings className="h-5 w-5" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* المحتوى */}
      <main
        className={cn(
          "mx-auto w-full max-w-6xl flex-1 px-4",
          showPlayerBar ? "pb-44 md:pb-40" : "pb-24 md:pb-16"
        )}
      >
        {children}
      </main>

      {/* شريط المشغل العالمي */}
      {showPlayerBar && <GlobalPlayerBar />}

      {/* تبويبات الجوال */}
      <nav
        className="glass-strong fixed bottom-0 left-0 right-0 z-40 border-t border-border/60 pb-safe md:hidden"
        aria-label="التنقل السريع"
      >
        <div className="flex h-16 items-stretch justify-around">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "pressable relative flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                  active ? "text-primary dark:text-[#E3C888]" : "text-muted-foreground"
                )}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
              >
                {/* مؤشر ذهبي علوي للتبويب النشط */}
                {active ? (
                  <span
                    className="gradient-gold absolute top-0 h-0.5 w-8 rounded-full"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon className={cn("h-5 w-5 transition-transform", active && "scale-110")} aria-hidden="true" />
                <span className="text-[10px]">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* التذييل */}
      <footer className="mt-12 border-t border-border bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="grid grid-cols-1 gap-6 text-sm md:grid-cols-3">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Logo />
                <p className="font-bold">الصادق</p>
              </div>
              <p className="leading-relaxed text-muted-foreground">
                منصة استماع إسلامية متكاملة — القرآن الكريم والرقية الشرعية والأذكار والمواقيت
                والقبلة والزكاة وتتبع الختمة، بتجربة هادئة وفاخرة تعمل حتى بلا إنترنت.
              </p>
            </div>
            <div>
              <p className="mb-3 font-semibold">أقسام المنصة</p>
              <ul className="grid grid-cols-2 gap-2 text-muted-foreground">
                {pickQuickLinks().map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="hover:text-foreground">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-3 font-semibold">عن المنصة</p>
              <ul className="space-y-2 text-muted-foreground">
                {FOOTER_NAV.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="hover:text-foreground">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
            <p>الصادق — منصة الاستماع الإسلامي © 2026</p>
            <p className="mt-1">إعداد وتطوير: علي محمد الصادق</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** روابط سريعة ثابتة الاختيار من المصدر الموحد */
function pickQuickLinks(): NavItem[] {
  const wanted = ["/quran", "/prayer-times", "/morning", "/adhkar", "/duas", "/zakat", "/hifdh", "/stats"];
  return wanted
    .map((href) => NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === href))
    .filter((i): i is NavItem => Boolean(i));
}

/** محتوى درج الجوال — المجموعات الكاملة بعناوينها */
function DrawerContent({ pathname }: { pathname: string | null }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-4">
        <div className="flex items-center gap-2">
          <Logo />
          <div>
            <p className="text-lg font-bold leading-tight">الصادق</p>
            <p className="text-xs text-muted-foreground">منصة الاستماع الإسلامي</p>
          </div>
        </div>
        <HijriChip className="mt-3 w-full justify-center" />
      </div>
      <nav className="flex-1 overflow-y-auto p-3" aria-label="كل الأقسام">
        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="mb-4">
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary dark:text-[#E3C888]"
                      : "text-foreground hover:bg-muted"
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.hint ? (
                    <span className="hidden text-[10px] text-muted-foreground sm:block">
                      {item.hint}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-4">
        <p className="text-center text-xs text-muted-foreground">إعداد وتطوير علي محمد الصادق © 2026</p>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <div
      className="gradient-brand relative flex h-10 w-10 items-center justify-center rounded-lg shadow-md"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6 text-primary-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        {/* أيقونة المصحف المفتوح */}
        <path
          d="M12 4v16M4 6c2 0 4 1 8 2 4-1 6-2 8-2v12c-2 0-4 1-8 2-4-1-6-2-8-2V6z"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

// يُستورد أخيرًا لأنه يُستخدم داخل useEffect
import { getAudioEngine } from "@/lib/audio/engine";
