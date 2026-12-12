"use client";

import { useMemo, useState } from "react";
import {
  Footprints,
  Search,
  ChevronDown,
  ChevronUp,
  MapPin,
  CalendarDays,
  Sparkles,
  BookOpen,
  Info,
  ScrollText,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SIRAH_EVENTS, type SirahEvent } from "@/data/sirah";
import { cn } from "@/lib/utils";

// تأخير متدرج لبطاقات الخط الزمني (احترام prefers-reduced-motion موجود في globals.css)
function staggerStyle(i: number) {
  return {
    animationDelay: `${Math.min(i * 70, 500)}ms`,
    animationFillMode: "backwards",
  } as React.CSSProperties;
}

function hapticSuccess() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(35);
}

// تطبيع عربي مبسط للبحث: إزالة التشكيل وتوحيد الألف والياء والتاء المربوطة
function normalizeArabic(s: string): string {
  return s
    .replace(/[\u064B-\u0652\u0670]/g, "")
    .replace(/[أإآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ـ/g, "")
    .toLowerCase();
}

function EmptyState({ icon: Icon, title, desc }: { icon: React.ElementType; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="h-12 w-12 text-muted-foreground/50 mb-3" />
      <p className="text-muted-foreground font-medium">{title}</p>
      <p className="text-xs text-muted-foreground/70 mt-1">{desc}</p>
    </div>
  );
}

function PageHeader() {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground p-6 relative overflow-hidden">
      <div className="absolute inset-0 pattern-arabesque opacity-20" />
      <div className="relative z-10">
        <Badge variant="secondary" className="bg-primary-foreground/20 text-primary-foreground border-0 mb-2">
          <Footprints className="h-3 w-3 ml-1" />
          خط الزمن
        </Badge>
        <h1 className="text-3xl font-bold mb-2">السيرة النبوية</h1>
        <p className="text-primary-foreground/80 text-sm">
          خط الزمن — من المولد إلى الوفاة ﷺ
        </p>
        <p className="text-primary-foreground/60 text-xs mt-2">
          {SIRAH_EVENTS.length} محطة من الثابت المشهور — اضغط على أي بطاقة لقراءة تفاصيلها وعبرتها
        </p>
      </div>
    </div>
  );
}

function TimelineItem({
  ev,
  isOpen,
  onToggle,
  index,
}: {
  ev: SirahEvent;
  isOpen: boolean;
  onToggle: () => void;
  index: number;
}) {
  return (
    <li
      className="relative animate-fade-in-up"
      style={staggerStyle(index)}
    >
      {/* العقدة الذهبية على الخط */}
      <span
        aria-hidden
        className={cn(
          "absolute right-1 top-5 z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-card text-[11px] font-bold shadow-sm transition-colors",
          isOpen ? "border-gold bg-gold/20" : "border-gold/60 text-gold"
        )}
      >
        {ev.order}
      </span>

      <Card className="mr-12 overflow-hidden border-gold/20 transition-shadow hover:shadow-md">
        <button
          onClick={onToggle}
          aria-expanded={isOpen}
          className="w-full text-right p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 rounded-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="inline-flex max-w-full items-center rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-gold">
                <CalendarDays className="ml-1 h-3 w-3 shrink-0" />
                <span className="truncate">{ev.year}</span>
              </span>
              <h3 className="mt-2 text-base font-bold leading-snug">{ev.title}</h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0 text-gold" />
                <span className="truncate">{ev.place}</span>
              </p>
            </div>
            <span className="mt-1 shrink-0 rounded-full bg-muted p-1">
              {isOpen ? (
                <ChevronUp className="h-4 w-4 text-gold" />
              ) : (
                <ChevronDown className="h-4 w-4 text-gold" />
              )}
            </span>
          </div>
        </button>

        {isOpen && (
          <div className="space-y-3 border-t border-gold/15 px-4 pb-4 pt-3">
            <p className="text-sm leading-relaxed text-foreground/90">{ev.summary}</p>
            <div className="flex items-start gap-2 rounded-xl border border-gold/25 bg-gold/10 p-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <p className="text-sm leading-relaxed">
                <span className="font-bold text-amber-800 dark:text-gold">العبرة: </span>
                {ev.lesson}
              </p>
            </div>
          </div>
        )}
      </Card>
    </li>
  );
}

export default function SirahPage() {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(SIRAH_EVENTS[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = normalizeArabic(query.trim());
    if (!q) return SIRAH_EVENTS;
    return SIRAH_EVENTS.filter((ev) =>
      [ev.title, ev.place, ev.year, ev.summary, ev.lesson]
        .map(normalizeArabic)
        .some((field) => field.includes(q))
    );
  }, [query]);

  const toggle = (id: string) => {
    hapticSuccess();
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <PageHeader />

      {/* ملاحظة صياغة التواريخ */}
      <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-gold" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          التواريخ قبل الهجرة وبعض تفاصيل الشهور تقديرية إذ اختلفت فيها المصنفات، فجاءت هنا بصياغة
          حذرة («تقريبًا» و«المشهور» و«التقديري»). لا جدل في الخلافات هنا — فقط الثابت المشهور.
        </p>
      </div>

      {/* البحث */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في المحطات: بدر، الهجرة، خديجة..."
          className="pr-9 bg-card"
          aria-label="البحث في محطات السيرة"
        />
      </div>

      {/* خط الزمن العمودي RTL */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="لا توجد نتائج"
          desc="جرّب كلمة أخرى مثل: البعثة، بدر، فتح مكة"
        />
      ) : (
        <div className="relative">
          {/* الخط الرأسي */}
          <div
            aria-hidden
            className="absolute bottom-4 right-[17px] top-4 w-0.5 bg-gradient-to-b from-gold/60 via-gold/30 to-transparent"
          />
          <ol className="space-y-4">
            {filtered.map((ev, i) => (
              <TimelineItem
                key={ev.id}
                ev={ev}
                index={i}
                isOpen={openId === ev.id}
                onToggle={() => toggle(ev.id)}
              />
            ))}
          </ol>
        </div>
      )}

      {/* المصادر */}
      <Card className="border-gold/25 bg-gold/5 p-4">
        <div className="flex items-start gap-2">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <div>
            <p className="mb-1 flex items-center gap-1 text-sm font-semibold">
              <ScrollText className="h-3.5 w-3.5 text-gold" />
              مصادر المحتوى
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              جُمعت هذه المحطات من الثابت المشهور في المصنفات المعتمدة للسيرة — مثل «الرحيق المختوم»
              للمباركفوري، وسيرة ابن هشام، و«البداية والنهاية» لابن كثير — وما ورد في الصحيحين من
              أحاديث الأحداث نُقل بصيغه المشهورة. ولا يتضمن المحتوى جدلًا في الخلافات، فالمرجعية
              الأولى فيها هي الكتب المعتمدة لا الأقوال المتفرقة.
            </p>
          </div>
        </div>
      </Card>

      {/* تذييل صغير */}
      <div className="text-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setOpenId(SIRAH_EVENTS[0]?.id ?? null);
            setQuery("");
            hapticSuccess();
          }}
          className="text-muted-foreground"
        >
          <ChevronUp className="ml-1 h-4 w-4" />
          العودة إلى البداية — الولادة بمكة
        </Button>
      </div>
    </div>
  );
}
