"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Droplets,
  Footprints,
  GraduationCap,
  HelpCircle,
  Info,
  ListChecks,
  Quote,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getSurahById } from "@/data/surahs";
import { playSurah } from "@/lib/audio/playback";
import {
  PRAYER_UNITS,
  PRAYER_CONDITIONS,
  QUIZ_QUESTIONS,
  SCHOLARS_NOTE,
  TEACHING_RECITER_ID,
  TEACHING_RECITER_NAME,
  type PrayerCondition,
  type PrayerItem,
} from "@/data/prayer-guide";

// ============================================================================
// تعليم الصلاة — وضع المحاكاة والاختبار الذاتي
// الحالة محفوظة على الجهاز فقط في localStorage بمفاتيح:
//   sadik:prayer-guide:done  — عناصر المحاكاة المُتمّة
//   sadik:prayer-guide:quiz  — إجابات الاختبار الذاتي
// ============================================================================

const DONE_KEY = "sadik:prayer-guide:done";
const QUIZ_KEY = "sadik:prayer-guide:quiz";

type TabId = "wudu" | "salah" | "adhkar";

function haptic(pattern: number | number[] = 35) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}

const EMPTY_MAP: Record<string, boolean> = {};

// متجر خارجي بسيط فوق localStorage — يُقرأ عبر useSyncExternalStore حتى لا
// تكون هناك setState في التهيئة، ويظل العرض متوافقًا بين السيرفر والعميل
const mapListeners = new Set<() => void>();
const mapCache = new Map<string, Record<string, boolean>>();

function subscribeMaps(listener: () => void) {
  mapListeners.add(listener);
  return () => {
    mapListeners.delete(listener);
  };
}

function emitMaps() {
  for (const l of mapListeners) l();
}

function readMap(key: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    // ignore
  }
  return {};
}

function getMapSnapshot(key: string): Record<string, boolean> {
  if (!mapCache.has(key)) mapCache.set(key, readMap(key));
  return mapCache.get(key)!;
}

function writeMap(key: string, value: Record<string, boolean>) {
  mapCache.set(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
  emitMaps();
}

function useSadikMap(key: string): Record<string, boolean> {
  return useSyncExternalStore(
    subscribeMaps,
    () => getMapSnapshot(key),
    () => EMPTY_MAP,
  );
}

function PageHeader() {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground p-6 relative overflow-hidden">
      <div className="absolute inset-0 pattern-arabesque opacity-20" />
      <div className="relative z-10">
        <Badge
          variant="secondary"
          className="bg-primary-foreground/20 text-primary-foreground border-0 mb-2"
        >
          <GraduationCap className="h-3 w-3 ml-1" />
          تعليم الصلاة
        </Badge>
        <h1 className="text-3xl font-bold mb-2">تعليم الصلاة</h1>
        <p className="text-primary-foreground/80 text-sm">
          الوضوء والصلاة وأذكار الحركة — خطوة بخطوة للمبتدئين والملتحقين حديثًا
        </p>
        <p className="text-primary-foreground/60 text-xs mt-2">
          نصوص من الصحيح بأرقامها — محاكاة تفاعلية واختبار ذاتي — بياناتك على جهازك فقط
        </p>
      </div>
    </div>
  );
}

/** زر نسخ أيقوني */
function CopyButton({ copied, onClick }: { copied: boolean; onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 shrink-0"
      onClick={onClick}
      aria-label={copied ? "تم النسخ" : "نسخ النص"}
    >
      {copied ? (
        <Check className="h-4 w-4 text-emerald-600" />
      ) : (
        <Copy className="h-4 w-4 text-gold" />
      )}
    </Button>
  );
}

interface StepCardProps {
  item: PrayerItem;
  done: boolean;
  copied: boolean;
  onToggle: (id: string) => void;
  onCopy: (item: PrayerItem) => void;
  onListen: (surahId: number) => void;
}

function StepCard({ item, done, copied, onToggle, onCopy, onListen }: StepCardProps) {
  const isNote = item.variant === "note";
  const surah = item.listenSurahId ? getSurahById(item.listenSurahId) : undefined;

  return (
    <Card
      className={cn(
        "p-4 rounded-2xl animate-fade-in-up",
        done && "border-gold/50 bg-gold/5",
        isNote && "border-amber-500/30 bg-amber-500/5",
      )}
      style={{ animationFillMode: "backwards" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 tabular-nums text-sm font-bold",
              isNote
                ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                : "border-gold/60 bg-gold/10 text-amber-800 dark:text-gold",
            )}
          >
            {item.order}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold">{item.title}</h3>
            <Badge
              variant="outline"
              className="mt-1 text-[10px] text-muted-foreground max-w-full whitespace-normal leading-snug"
            >
              {item.source}
            </Badge>
          </div>
        </div>
        <Button
          size="sm"
          variant={done ? "default" : "outline"}
          onClick={() => onToggle(item.id)}
          className={cn(
            "shrink-0",
            done
              ? "bg-gold text-[#0E0E12] border-0 hover:bg-gold/90"
              : "border-gold/40 hover:bg-gold/10",
          )}
          aria-label={done ? `إلغاء إتمام: ${item.title}` : `أتميتها: ${item.title}`}
        >
          {done ? (
            <>
              <Check className="ml-1 h-4 w-4" />
              تمت
            </>
          ) : (
            <>
              <Circle className="ml-1 h-4 w-4" />
              أتميتها
            </>
          )}
        </Button>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{item.reference}</p>

      {/* نص القرآن الحرفي — سطر لكل آية */}
      {item.ayahs && (
        <div className="mt-3 rounded-xl border border-gold/30 bg-gold/5 p-3">
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-gold/20 pb-2">
            <Badge className="border-0 bg-gold text-[10px] font-bold text-[#0E0E12]">
              نص القرآن — منقول حرفيًا
            </Badge>
            <CopyButton copied={copied} onClick={() => onCopy(item)} />
          </div>
          <div className="space-y-1.5">
            {item.ayahs.map((a) => (
              <p key={a.key} className="quran-text text-lg leading-loose text-foreground">
                {a.text}
                <span className="mr-1 text-xs text-muted-foreground">({a.key})</span>
              </p>
            ))}
          </div>
        </div>
      )}

      {/* نص منطوق واحد */}
      {!item.ayahs && item.recitedText && (
        <div className="mt-3 flex items-start gap-1 rounded-xl border border-gold/25 bg-gold/5 p-3">
          <p className="quran-text min-w-0 flex-1 text-lg leading-[2.1] text-foreground">
            {item.recitedText}
          </p>
          <CopyButton copied={copied} onClick={() => onCopy(item)} />
        </div>
      )}

      {/* نصوص متعددة في بطاقة واحدة */}
      {!item.ayahs && !item.recitedText && item.texts && (
        <div className="mt-3 space-y-2">
          {item.texts.map((t, idx) => (
            <div
              key={idx}
              className="flex items-start gap-1 rounded-xl border border-gold/25 bg-gold/5 p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="quran-text text-lg leading-[2.1] text-foreground">{t.text}</p>
                {t.note && <p className="mt-1 text-[11px] text-muted-foreground">{t.note}</p>}
              </div>
              {idx === 0 && <CopyButton copied={copied} onClick={() => onCopy(item)} />}
            </div>
          ))}
        </div>
      )}

      {/* ملاحظة على النص */}
      {item.recitedNote && (
        <p className="mt-1.5 text-[11px] text-muted-foreground">• {item.recitedNote}</p>
      )}

      {/* الاستماع التعليمي + التسميع */}
      {item.listenSurahId && surah && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onListen(item.listenSurahId as number)}
            className="border-gold/40 bg-card/60 hover:bg-gold/10"
            aria-label={`استماع سورة ${surah.name} بصوت ${TEACHING_RECITER_NAME}`}
          >
            <Volume2 className="ml-1 h-4 w-4 text-gold" />
            استمع — {TEACHING_RECITER_NAME}
          </Button>
          <Link
            href={`/quran/${item.listenSurahId}`}
            className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-gold/10"
            aria-label={`فتح سورة ${surah.name} لوضع التسميع`}
          >
            <GraduationCap className="h-3.5 w-3.5 text-gold" />
            تسميع سورة {surah.name}
          </Link>
        </div>
      )}
    </Card>
  );
}

function ConditionCard({
  condition,
  done,
  onToggle,
}: {
  condition: PrayerCondition;
  done: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <Card className={cn("p-4 rounded-2xl", done && "border-gold/50 bg-gold/5")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <span
              aria-hidden
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold"
            />
            {condition.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {condition.detail}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {condition.source} — {condition.reference}
          </p>
        </div>
        <Button
          size="sm"
          variant={done ? "default" : "outline"}
          onClick={() => onToggle(condition.id)}
          className={cn(
            "shrink-0",
            done
              ? "bg-gold text-[#0E0E12] border-0 hover:bg-gold/90"
              : "border-gold/40 hover:bg-gold/10",
          )}
          aria-label={done ? `إلغاء مراجعة: ${condition.title}` : `راجعته: ${condition.title}`}
        >
          {done ? (
            <>
              <Check className="ml-1 h-4 w-4" />
              راجعتُه
            </>
          ) : (
            "راجعتُه"
          )}
        </Button>
      </div>
    </Card>
  );
}

export default function PrayerGuidePage() {
  const [tab, setTab] = useState<TabId>("wudu");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [resetArmed, setResetArmed] = useState(false);
  const done = useSadikMap(DONE_KEY);
  const answers = useSadikMap(QUIZ_KEY);

  // كل عناصر المحاكاة القابلة للإتمام (35 عنصرًا)
  const allItems = useMemo(
    () =>
      PRAYER_UNITS.flatMap((u) => [u.introItem, ...u.items].filter((i): i is PrayerItem => Boolean(i))),
    [],
  );
  const total = allItems.length + PRAYER_CONDITIONS.length;
  const completedCount = allItems.filter((i) => done[i.id]).length +
    PRAYER_CONDITIONS.filter((c) => done[c.id]).length;
  const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
  const prevCount = useRef(-1);

  // احتفال عند إتمام كل العناصر (مرة واحدة)
  useEffect(() => {
    if (prevCount.current >= 0 && completedCount === total && prevCount.current < total) {
      haptic([100, 80, 200]);
      toast.success("ما شاء الله — أتممت كل عناصر الدليل بارك الله فيك");
    }
    prevCount.current = completedCount;
  }, [completedCount, total]);

  // إطفاء تأكيد إعادة التعيين تلقائيًا
  useEffect(() => {
    if (!resetArmed) return;
    const t = setTimeout(() => setResetArmed(false), 5000);
    return () => clearTimeout(t);
  }, [resetArmed]);

  const toggleItem = (id: string) => {
    haptic();
    writeMap(DONE_KEY, { ...done, [id]: !done[id] });
  };

  const handleCopy = async (item: PrayerItem) => {
    haptic();
    const body = item.ayahs
      ? item.ayahs.map((a) => a.text).join(" ")
      : item.recitedText
        ? item.recitedText
        : item.texts
          ? item.texts.map((t) => t.text).join("\n")
          : item.detail;
    const text = `${body}\n— ${item.source} (${item.reference})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      toast.success("تم نسخ النص مع مصدره");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("تعذر النسخ — انسخ النص يدويًا");
    }
  };

  const handleListen = (surahId: number) => {
    haptic();
    void playSurah(surahId, TEACHING_RECITER_ID);
  };

  const handleReset = () => {
    haptic();
    if (!resetArmed) {
      setResetArmed(true);
      toast.info("اضغط مرة أخرى لتأكيد إعادة التعيين");
      return;
    }
    setResetArmed(false);
    writeMap(DONE_KEY, {});
    toast.success("تمت إعادة تعيين تقدم المحاكاة");
  };

  const answerQuestion = (qid: string, choice: boolean) => {
    haptic();
    writeMap(QUIZ_KEY, { ...answers, [qid]: choice });
  };

  const resetQuiz = () => {
    haptic();
    writeMap(QUIZ_KEY, {});
    toast.info("تمت إعادة تعيين الاختبار الذاتي");
  };

  const answeredCount = QUIZ_QUESTIONS.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = QUIZ_QUESTIONS.filter(
    (q) => answers[q.id] !== undefined && answers[q.id] === q.answer,
  ).length;

  const TABS: { id: TabId; label: string; icon: typeof Droplets; count: number }[] = [
    { id: "wudu", label: "الوضوء", icon: Droplets, count: 11 },
    { id: "salah", label: "الصلاة", icon: Sparkles, count: 14 },
    { id: "adhkar", label: "أذكار الحركة", icon: Footprints, count: 10 },
  ];

  const unitDoneCount = (unitId: TabId) => {
    const unit = PRAYER_UNITS.find((u) => u.id === unitId);
    if (!unit) return 0;
    const ids = [unit.introItem?.id, ...unit.items.map((i) => i.id)].filter(Boolean) as string[];
    return ids.filter((id) => done[id]).length;
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in-up pb-8">
      <PageHeader />

      {/* شريط نسبة الإتمام العلوي + إعادة التعيين */}
      <Card className="p-4 rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ListChecks className="h-4 w-4 text-gold" />
            تقدم المحاكاة
          </p>
          <p className="text-sm tabular-nums text-muted-foreground">
            أتممت {completedCount.toLocaleString("ar-EG")} من {total.toLocaleString("ar-EG")} —{" "}
            <span className="font-bold text-gold">{pct.toLocaleString("ar-EG")}٪</span>
          </p>
        </div>
        <div
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="نسبة إتمام دليل تعليم الصلاة"
        >
          <div
            className="h-full rounded-full bg-gradient-to-l from-gold to-amber-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[11px] text-muted-foreground">
            محفوظ على جهازك في «sadik:prayer-guide:done»
          </p>
          <Button
            size="sm"
            variant={resetArmed ? "destructive" : "outline"}
            onClick={handleReset}
            aria-label="إعادة تعيين تقدم المحاكاة"
          >
            <RotateCcw className="ml-1 h-4 w-4" />
            {resetArmed ? "اضغط مرة أخرى للتأكيد" : "إعادة تعيين التقدم"}
          </Button>
        </div>
      </Card>

      {/* التبويبات الثلاثة */}
      <div className="flex flex-wrap justify-center gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                haptic();
                setTab(t.id);
              }}
              aria-pressed={tab === t.id}
              aria-label={`تبويب ${t.label}`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
                tab === t.id
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              <span className="text-[10px] opacity-70">({t.count.toLocaleString("ar-EG")})</span>
            </button>
          );
        })}
      </div>

      {/* محتوى التبويبات */}
      {PRAYER_UNITS.filter((u) => u.id === tab).map((unit) => (
        <section key={unit.id} className="space-y-3">
          <div className="rounded-2xl border border-gold/25 bg-gold/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">{unit.title}</h2>
              <Badge variant="outline" className="text-[10px] tabular-nums text-gold">
                {unitDoneCount(unit.id).toLocaleString("ar-EG")} / {(
                  (unit.introItem ? 1 : 0) + unit.items.length
                ).toLocaleString("ar-EG")}{" "}
                أُتمّت
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{unit.subtitle}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {unit.description}
            </p>
          </div>

          {/* بطاقة النية التمهيدية */}
          {unit.introItem && (
            <Card className="p-4 rounded-2xl border-gold/40 bg-gold/5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-gold/60 bg-gold/10">
                    <Quote className="h-4 w-4 text-gold" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold">{unit.introItem.title}</h3>
                    <Badge
                      variant="outline"
                      className="mt-1 text-[10px] text-muted-foreground whitespace-normal leading-snug"
                    >
                      {unit.introItem.source}
                    </Badge>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={done[unit.introItem.id] ? "default" : "outline"}
                  onClick={() => toggleItem(unit.introItem!.id)}
                  className={cn(
                    "shrink-0",
                    done[unit.introItem.id]
                      ? "bg-gold text-[#0E0E12] border-0 hover:bg-gold/90"
                      : "border-gold/40 hover:bg-gold/10",
                  )}
                  aria-label={
                    done[unit.introItem.id]
                      ? `إلغاء إتمام: ${unit.introItem.title}`
                      : `أتميتها: ${unit.introItem.title}`
                  }
                >
                  {done[unit.introItem.id] ? (
                    <>
                      <Check className="ml-1 h-4 w-4" />
                      تمت
                    </>
                  ) : (
                    "أتميتها"
                  )}
                </Button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {unit.introItem.detail}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">{unit.introItem.reference}</p>
              <div className="mt-2 flex items-start gap-1 rounded-xl border border-gold/25 bg-card/60 p-3">
                <p className="quran-text min-w-0 flex-1 text-lg leading-[2.1] text-foreground">
                  {unit.introItem.recitedText}
                </p>
                <CopyButton
                  copied={copiedId === unit.introItem.id}
                  onClick={() => handleCopy(unit.introItem!)}
                />
              </div>
              {unit.introItem.recitedNote && (
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  • {unit.introItem.recitedNote}
                </p>
              )}
            </Card>
          )}

          {/* خطوات الوحدة */}
          {unit.items.map((item) => (
            <StepCard
              key={item.id}
              item={item}
              done={Boolean(done[item.id])}
              copied={copiedId === item.id}
              onToggle={toggleItem}
              onCopy={handleCopy}
              onListen={handleListen}
            />
          ))}

          {/* شروط الصلاة + ملاحظة العلماء — في تبويب أذكار الحركة */}
          {unit.id === "adhkar" && (
            <>
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
                  <ListChecks className="h-4 w-4 text-gold" />
                  شروط الصلاة — بصياغة إجمالية
                </h2>
                {PRAYER_CONDITIONS.map((c) => (
                  <ConditionCard
                    key={c.id}
                    condition={c}
                    done={Boolean(done[c.id])}
                    onToggle={toggleItem}
                  />
                ))}
              </section>
              <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-gold" />
                <p className="text-xs leading-relaxed text-muted-foreground">{SCHOLARS_NOTE}</p>
              </div>
            </>
          )}
        </section>
      ))}

      {/* الاختبار الذاتي — 18 سؤال صح/خطأ */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <HelpCircle className="h-4 w-4 text-gold" />
          اختبار ذاتي — صح أو خطأ ({QUIZ_QUESTIONS.length.toLocaleString("ar-EG")} سؤالًا)
        </h2>

        <Card className="p-4 rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              <span className="font-bold text-gold tabular-nums">
                {correctCount.toLocaleString("ar-EG")}
              </span>{" "}
              إجابة صحيحة من{" "}
              <span className="tabular-nums">{answeredCount.toLocaleString("ar-EG")}</span> أجبت
              عليها — محفوظ في «sadik:prayer-guide:quiz»
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={resetQuiz}
              aria-label="إعادة تعيين الاختبار الذاتي"
            >
              <RotateCcw className="ml-1 h-4 w-4" />
              إعادة الاختبار
            </Button>
          </div>
        </Card>

        {PRAYER_UNITS.map((unit) => (
          <div key={unit.id} className="space-y-3">
            <h3 className="text-xs font-bold text-muted-foreground">
              أسئلة وحدة: {unit.title}
            </h3>
            {QUIZ_QUESTIONS.filter((q) => q.unitId === unit.id).map((q) => {
              const chosen = answers[q.id];
              const answered = chosen !== undefined;
              const correct = answered && chosen === q.answer;
              return (
                <Card
                  key={q.id}
                  className={cn(
                    "p-4 rounded-2xl",
                    answered && (correct ? "border-emerald-500/40" : "border-red-500/40"),
                  )}
                >
                  <p className="text-sm font-semibold leading-relaxed">{q.question}</p>
                  {!answered ? (
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => answerQuestion(q.id, true)}
                        className="border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
                        aria-label={`إجابة صح على: ${q.question}`}
                      >
                        صح
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => answerQuestion(q.id, false)}
                        className="border-red-500/40 text-red-700 hover:bg-red-500/10 dark:text-red-400"
                        aria-label={`إجابة خطأ على: ${q.question}`}
                      >
                        خطأ
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                        {correct ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" aria-hidden />
                        )}
                        {correct ? "صحيح — أحسنت" : "غير صحيحة — راجع الشرح"}
                        <Badge variant="outline" className="text-[10px] font-normal">
                          إجابتك: {chosen ? "صح" : "خطأ"} • الصواب: {q.answer ? "صح" : "خطأ"}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {q.explanation}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{q.source}</p>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        ))}
      </section>
    </div>
  );
}
