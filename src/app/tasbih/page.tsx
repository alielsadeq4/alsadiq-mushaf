"use client";

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  CircleDot,
  Infinity as InfinityIcon,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Vibrate,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { SectionTitle } from "@/components/ui/section-title";
import { StatChip } from "@/components/ui/stat-chip";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressRing } from "@/components/ui/progress-ring";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { cn } from "@/lib/utils";
import { hapticError, hapticSuccess, hapticTap, hapticTick } from "@/lib/haptics";
import { staggerStyle } from "@/lib/motion";
import { tasbihStorage } from "@/lib/storage/tasbih";
import {
  applyTap,
  applyUndo,
  computeProgress,
  dailyCountOf,
  DEFAULT_PRESETS,
  formatDateKey,
  formatArabicNumber,
  getDhikrById,
  makeCompletedTarget,
  makeDhikrId,
  MAX_COMPLETED_HISTORY,
  MAX_CUSTOM_TEXT_LENGTH,
  pushCompletedTarget,
  sumDaily,
  sumLifetime,
  todayKey,
  validateDhikrInput,
} from "@/lib/tasbih-engine";
import type { CompletedTarget, DhikrCounts, DhikrItem } from "@/lib/tasbih-engine";

/**
 * السبحة الإلكترونية — عدّ بهدف واهتزاز وحصيلة عمرة.
 * المنطق في lib/tasbih-engine.ts والخزن في lib/storage/tasbih.ts —
 * هذه الصفحة واجهة فقط: كل البيانات محفوظة على الجهاز (localStorage).
 */

const FIRST_PRESET_ID = DEFAULT_PRESETS[0].id;

const noopSubscribe = () => () => {};

export default function TasbihPage() {
  /* الحالة — مُهيّئات كسلية من التخزين (دوال tasbihStorage محمية بفحص window).
     نفس نمط daily-plan: بوابة mounted عبر useSyncExternalStore — قبل انقلابها
     لا يُرسم منها شيء (هيكل تحميل من الطرفين) — بلا أي setState داخل الأثر. */
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [customDhikr, setCustomDhikr] = useState<DhikrItem[]>(() => tasbihStorage.getCustomDhikr());
  const [selectedId, setSelectedId] = useState<string>(() => {
    const savedSelected = tasbihStorage.getSelectedId(FIRST_PRESET_ID);
    const all = [...DEFAULT_PRESETS, ...tasbihStorage.getCustomDhikr()];
    return all.some((d) => d.id === savedSelected) ? savedSelected : FIRST_PRESET_ID;
  });
  const [counts, setCounts] = useState<Record<string, DhikrCounts>>(() => tasbihStorage.getCounts());
  const [history, setHistory] = useState<CompletedTarget[]>(() => tasbihStorage.getCompletedTargets());
  const [vibration, setVibration] = useState<boolean>(() => tasbihStorage.getVibration());

  /* مدير الأذكار المخصصة */
  const [managerOpen, setManagerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formText, setFormText] = useState("");
  const [formTarget, setFormTarget] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DhikrItem | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  /* مرايا مرجعية — مصدر الحقيقة فوري للنقرات المتسارعة (لا تضيع نقرة).
     تُهيَّأ من الحالة الكسلية فتطابق قيم التخزين من أول رندر عميل. */
  const countsRef = useRef<Record<string, DhikrCounts>>(counts);
  const historyRef = useRef<CompletedTarget[]>(history);

  const allDhikr = useMemo(() => [...DEFAULT_PRESETS, ...customDhikr], [customDhikr]);
  const active = allDhikr.find((d) => d.id === selectedId) ?? DEFAULT_PRESETS[0];

  const today = todayKey();
  const displayCount = dailyCountOf(counts[active.id], today);
  const progress = computeProgress(displayCount, active.target);
  const todayTotal = sumDaily(counts, today);
  const lifetimeTotal = sumLifetime(counts);
  const goalsCount = history.length;
  const recentGoals = history.slice(0, 7);

  /* إرسال مركزي لعقد العدّ: المرآة + الحالة + التخزين معًا */
  const commitCounts = useCallback((next: Record<string, DhikrCounts>) => {
    countsRef.current = next;
    setCounts(next);
    tasbihStorage.setCounts(next);
  }, []);

  const selectDhikr = useCallback(
    (id: string) => {
      setSelectedId(id);
      tasbihStorage.setSelectedId(id);
      hapticTap();
    },
    []
  );

  /* نقرة العدّ — النقرة نفسها مصدر الحقيقة، فالنقرات السريعة لا تضيع.
     دالة عادية بلا useCallback: مُذكِّر React Compiler يولّد التذكير تلقائيًا،
     والتغليف اليدوي هنا كان يمنع التجميع (preserve-manual-memoization). */
  const handleTap = () => {
    const now = todayKey();
    const out = applyTap(countsRef.current[active.id], now, active.target);
    commitCounts({ ...countsRef.current, [active.id]: out.counts });
    if (vibration) hapticTick();

    if (out.completed && active.target) {
      if (vibration) hapticSuccess();
      const entry = makeCompletedTarget(active.id, now, active.target, Date.now());
      const nextHistory = pushCompletedTarget(historyRef.current, entry, MAX_COMPLETED_HISTORY);
      historyRef.current = nextHistory;
      setHistory(nextHistory);
      tasbihStorage.addCompletedTarget(entry);
      toast.success(`أتممت هدف ${active.label}`, {
        description: `${formatArabicNumber(active.target)} تسبيحة — تقبّل الله منك، وأعد الدورة إن أحببت`,
      });
    }
  };

  const handleUndo = () => {
    const now = todayKey();
    const next = applyUndo(countsRef.current[active.id], now);
    commitCounts({ ...countsRef.current, [active.id]: next });
    hapticTap();
  };

  const toggleVibration = useCallback((on: boolean) => {
    setVibration(on);
    tasbihStorage.setVibration(on);
    if (on) hapticTap();
  }, []);

  const handleResetAll = useCallback(() => {
    tasbihStorage.resetCounters();
    countsRef.current = {};
    setCounts({});
    historyRef.current = [];
    setHistory([]);
    setResetOpen(false);
    hapticTap();
    toast.info("صُفّرت العدّادات — بداية جديدة ونية طيبة");
  }, []);

  /* مدير الأذكار المخصصة */
  const openAddDialog = useCallback(() => {
    setEditingId(null);
    setFormText("");
    setFormTarget("");
    setManagerOpen(true);
  }, []);

  const openEditDialog = useCallback((item: DhikrItem) => {
    setEditingId(item.id);
    setFormText(item.text);
    setFormTarget(item.target ? String(item.target) : "");
    setManagerOpen(true);
  }, []);

  const handleSaveCustom = useCallback(() => {
    const res = validateDhikrInput(formText, formTarget);
    if (!res.ok || !res.text) {
      toast.error(res.error ?? "تحقق من المدخلات");
      hapticError();
      return;
    }

    if (editingId) {
      const existing = customDhikr.find((d) => d.id === editingId);
      if (!existing) return;
      const updated: DhikrItem = { ...existing, text: res.text, label: res.text, target: res.target };
      tasbihStorage.updateCustomDhikr(updated);
      setCustomDhikr((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      toast.success("حُدّث الذكر المخصص");
    } else {
      const now = Date.now();
      const item: DhikrItem = {
        id: makeDhikrId(res.text, now),
        label: res.text,
        text: res.text,
        target: res.target,
        createdAt: now,
        isCustom: true,
      };
      tasbihStorage.addCustomDhikr(item);
      setCustomDhikr((prev) => [item, ...prev]);
      setSelectedId(item.id);
      tasbihStorage.setSelectedId(item.id);
      toast.success("أُضيف الذكر المخصص واختياره الآن");
    }
    setManagerOpen(false);
  }, [customDhikr, editingId, formTarget, formText]);

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    tasbihStorage.removeCustomDhikr(id);
    tasbihStorage.removeCountsFor([id]);
    tasbihStorage.removeCompletedForDhikr(id);
    setCustomDhikr((prev) => prev.filter((d) => d.id !== id));

    const nextCounts = { ...countsRef.current };
    delete nextCounts[id];
    countsRef.current = nextCounts;
    setCounts(nextCounts);

    const nextHistory = historyRef.current.filter((h) => h.dhikrId !== id);
    historyRef.current = nextHistory;
    setHistory(nextHistory);

    if (selectedId === id) {
      setSelectedId(FIRST_PRESET_ID);
      tasbihStorage.setSelectedId(FIRST_PRESET_ID);
    }
    setDeleteTarget(null);
    toast.info("حُذف الذكر المخصص مع عدّه وسجلّه");
  }, [deleteTarget, selectedId]);

  /* هيكل تحميل بنفس شكل المحتوى — لا سبينر وحيد وسط فراغ */
  if (!mounted) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 pb-10" aria-busy="true">
        <PageHeader
          icon={<CircleDot className="h-6 w-6" aria-hidden="true" />}
          title="السبحة الإلكترونية"
          subtitle="عدّ بهدف واهتزاز وحصيلة عمرة"
        />
        <div className="shimmer h-11 rounded-full" aria-hidden="true" />
        <div className="shimmer h-[300px] rounded-2xl" aria-hidden="true" />
        <div className="grid grid-cols-3 gap-2 sm:gap-3" aria-hidden="true">
          <div className="shimmer h-16 rounded-xl" />
          <div className="shimmer h-16 rounded-xl" />
          <div className="shimmer h-16 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl animate-fade-in-up space-y-6 pb-10">
      <PageHeader
        icon={<CircleDot className="h-6 w-6" aria-hidden="true" />}
        title="السبحة الإلكترونية"
        subtitle="عدّ بهدف واهتزاز وحصيلة عمرة"
      />

      {/* شبس اختيار الذكر — تمرير أفقي */}
      <SectionTitle
        title="اختر الذكر"
        subtitle="أذكار مأثورة بأهدافها، أو أضف ذكرك المخصص"
        action={
          <Button
            variant="outline"
            onClick={openAddDialog}
            className="pressable h-11 px-4"
            aria-label="إضافة ذكر مخصص"
          >
            <Plus aria-hidden="true" />
            مخصص
          </Button>
        }
      />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {allDhikr.map((d, i) => {
          const isSelected = d.id === selectedId;
          return (
            <button
              key={d.id}
              type="button"
              style={staggerStyle(i)}
              onClick={() => selectDhikr(d.id)}
              aria-pressed={isSelected}
              aria-label={`اختيار ذكر ${d.label}${d.target ? ` — الهدف ${d.target}` : " — بلا هدف"}`}
              className={cn(
                "pressable flex h-11 shrink-0 snap-start items-center gap-1.5 rounded-full border px-4 text-sm font-semibold animate-pop-in outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isSelected
                  ? "gradient-brand border-transparent text-primary-foreground shadow-glow-primary"
                  : "border-border bg-card/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              <span className="max-w-[170px] truncate">{d.label}</span>
              {d.target ? (
                <span className={cn("text-[10px] font-bold tabular-nums", isSelected ? "opacity-80" : "opacity-60")}>
                  ({d.target})
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* البطاقة البطولية: كل البطاقة هدف نقرة */}
      <GlassCard className="overflow-hidden" glow>
        <button
          type="button"
          onClick={handleTap}
          aria-label={`عدّ ${active.label}${active.target ? ` — الهدف ${active.target}` : " — عدّ حر"} — العدد الحالي ${displayCount}`}
          className="pressable flex min-h-[280px] w-full touch-manipulation select-none flex-col items-center justify-center gap-5 rounded-xl px-6 py-8 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <div className="text-center">
            <p className="text-gradient-brand mx-auto max-w-md text-2xl font-extrabold leading-relaxed sm:text-3xl">
              {active.text}
            </p>
            {active.source ? (
              <p className="mt-1.5 text-[11px] text-muted-foreground">{active.source}</p>
            ) : null}
          </div>

          <ProgressRing
            progress={progress}
            size={200}
            strokeWidth={10}
            centerLabel={
              <div className="flex flex-col items-center gap-1">
                <AnimatedCounter
                  value={formatArabicNumber(displayCount)}
                  size="lg"
                  className="text-4xl sm:text-5xl"
                />
                <span className="text-xs font-medium text-muted-foreground">
                  {active.target ? `من ${formatArabicNumber(active.target)}` : "عدّ حر — بلا هدف"}
                </span>
              </div>
            }
          />

          <span className="text-xs text-muted-foreground">اضغط في أي مكان بالبطاقة للعدّ</span>
        </button>
      </GlassCard>

      {/* تراجع نقرة */}
      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline"
          onClick={handleUndo}
          className="pressable h-11 px-5"
          aria-label="تراجع عن نقرة واحدة"
        >
          <Minus aria-hidden="true" />
          تراجع
        </Button>
        <p className="text-xs text-muted-foreground">كل نقرة تُحفظ على جهازك فورًا</p>
      </div>

      {/* الإحصاءات السريعة */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <StatChip
          value={<AnimatedCounter value={formatArabicNumber(todayTotal)} size="md" />}
          label="عدّ اليوم"
          icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
          tone="default"
          className="justify-center"
        />
        <StatChip
          value={<AnimatedCounter value={formatArabicNumber(lifetimeTotal)} size="md" />}
          label="العدّ الكلي"
          icon={<InfinityIcon className="h-4 w-4" aria-hidden="true" />}
          tone="primary"
          className="justify-center"
        />
        <StatChip
          value={<AnimatedCounter value={formatArabicNumber(goalsCount)} size="md" />}
          label="أهداف مكتملة"
          icon={<Trophy className="h-4 w-4" aria-hidden="true" />}
          tone="gold"
          className="justify-center"
        />
      </div>

      {/* آخر الأهداف المكتملة */}
      <div>
        <SectionTitle title="آخر الأهداف المكتملة" subtitle="سجلّ إتمامك — آخر ٧ فقط" />
        {recentGoals.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
            title="لا أهداف مكتملة بعد"
            description="أتمم هدف أي ذكر — كـ٣٣ تسبيحة مثلًا — وسيُسجَّل هنا بتاريخه إن شاء الله."
          />
        ) : (
          <GlassCard className="divide-y divide-border/60 overflow-hidden">
            {recentGoals.map((h) => {
              const item = getDhikrById(h.dhikrId, customDhikr);
              return (
                <div key={`${h.dhikrId}-${h.completedAt}`} className="flex items-center gap-3 px-4 py-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10"
                    aria-hidden="true"
                  >
                    <CheckCircle2 className="h-5 w-5 text-accent" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{item?.label ?? "ذكر سابق"}</p>
                    <p className="text-[11px] text-muted-foreground">{formatDateKey(h.date)}</p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 tabular-nums">
                    {formatArabicNumber(h.target)}
                  </Badge>
                </div>
              );
            })}
          </GlassCard>
        )}
      </div>

      {/* الإعدادات: الاهتزاز + التصفير */}
      <SectionTitle title="الإعدادات" />
      <GlassCard className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10"
              aria-hidden="true"
            >
              <Vibrate className="h-5 w-5 text-accent" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold">الاهتزاز</p>
              <p className="text-xs text-muted-foreground">نبضة خفيفة عند كل عدّ واكتمال</p>
            </div>
          </div>
          <Switch
            checked={vibration}
            onCheckedChange={toggleVibration}
            aria-label="تفعيل أو تعطيل الاهتزاز"
            className="pressable h-11 w-[52px]"
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10"
              aria-hidden="true"
            >
              <RotateCcw className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold">تصفير العدّادات</p>
              <p className="text-xs text-muted-foreground">حذف عدّ اليوم والإجمالي وسجلّ الأهداف</p>
            </div>
          </div>
          <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                className="pressable h-11 text-destructive hover:text-destructive"
                aria-label="تصفير العدّادات — يتأكيد"
              >
                تصفير
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>تصفير العدّادات؟</AlertDialogTitle>
                <AlertDialogDescription>
                  سيُحذف عدّ اليوم والإجمالي الكلي وسجلّ الأهداف المكتملة. أذكارك المخصصة والإعدادات تبقى،
                  ولا يمكن التراجع بعد التصفير.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="pressable">إلغاء</AlertDialogCancel>
                <AlertDialogAction onClick={handleResetAll} className="pressable">
                  نعم، صفّر الكل
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </GlassCard>

      {/* مدير الأذكار المخصصة */}
      <Dialog open={managerOpen} onOpenChange={setManagerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? "تعديل ذكر مخصص" : "ذكر مخصص جديد"}</DialogTitle>
            <DialogDescription>
              اكتب الذكر وحدّد هدفًا اختياريًا — يُحفظ على جهازك فقط.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label htmlFor="tasbih-dhikr-text" className="mb-1.5 block text-sm font-semibold">
                نص الذكر
              </label>
              <Input
                id="tasbih-dhikr-text"
                value={formText}
                onChange={(e) => setFormText(e.target.value)}
                placeholder="اكتب ذكرك هنا"
                maxLength={MAX_CUSTOM_TEXT_LENGTH}
                className="h-11"
              />
            </div>
            <div>
              <label htmlFor="tasbih-dhikr-target" className="mb-1.5 block text-sm font-semibold">
                الهدف (اختياري)
              </label>
              <Input
                id="tasbih-dhikr-target"
                type="number"
                inputMode="numeric"
                min={0}
                value={formTarget}
                onChange={(e) => setFormTarget(e.target.value)}
                placeholder="مثال: 100 — اتركه فارغًا للعدّ الحر"
                className="h-11"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setManagerOpen(false)} className="pressable h-11">
              إلغاء
            </Button>
            <Button onClick={handleSaveCustom} className="pressable h-11">
              <Check aria-hidden="true" />
              {editingId ? "حفظ التعديل" : "إضافة الذكر"}
            </Button>
          </DialogFooter>

          {customDhikr.length > 0 ? (
            <div className="space-y-2 border-t border-border/60 pt-3">
              <p className="text-sm font-bold">أذكارك المخصصة ({customDhikr.length})</p>
              {customDhikr.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-3 py-2"
                >
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold">{item.text}</p>
                  {item.target ? (
                    <Badge variant="secondary" className="shrink-0 tabular-nums">
                      {item.target}
                    </Badge>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(item)}
                    className="pressable h-11 w-11 shrink-0"
                    aria-label={`تعديل الذكر ${item.text}`}
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(item)}
                    className="pressable h-11 w-11 shrink-0 text-destructive hover:text-destructive"
                    aria-label={`حذف الذكر ${item.text}`}
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* تأكيد حذف ذكر مخصص */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => (!open ? setDeleteTarget(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف «{deleteTarget?.text ?? ""}»؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيُحذف الذكر المخصص مع عدّه وسجلّ أهدافه نهائيًا، ولا يمكن التراجع.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="pressable" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="pressable">
              حذف نهائي
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
