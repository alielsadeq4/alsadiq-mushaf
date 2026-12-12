"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Coins,
  Scale,
  CalendarClock,
  Users,
  BookOpen,
  HelpCircle,
  ListChecks,
  Quote,
  Copy,
  Check,
  Info,
  Plus,
  Minus,
  Trash2,
  ArrowLeftRight,
  Landmark,
  Percent,
  Lock,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  OBLIGATION_AYAH,
  RATE_HADITH,
  ZAKAT_RATE_PERCENT,
  ZAKAT_RATE_TEXT,
  GOLD_NISAB,
  SILVER_NISAB,
  NISAB_BASIS_OPTIONS,
  FITR_HADITH,
  FITR_SA_NOTE,
  FITR_DISCLAIMER,
  ZAKAT_CONDITIONS,
  ZAKAT_RECIPIENTS_AYAH,
  ZAKAT_RECIPIENTS,
  ZAKAT_RECIPIENTS_NOTE,
  DISPUTES,
  SCHOLARS_NOTE,
  DECLARED_ASSUMPTIONS,
} from "@/data/zakat-guide";
import {
  computeZakat,
  computeFitrah,
  computeHawl,
  parseAmount,
  parseISODate,
  toPureGold,
  round3,
  formatAmount,
  formatGrams,
  formatKg,
  buildZakatSummary,
  KARAT_OPTIONS,
  SA_KG,
  type Karat,
  type NisabBasis,
  type ZakatInputs,
} from "@/lib/zakat";

// ---------------------------------------------------------------------------
// التخزين المحلي — بيانات على الجهاز فقط
// ---------------------------------------------------------------------------

const INPUTS_KEY = "sadik:zakat-inputs";
const HAWL_KEY = "sadik:zakat-hawl-date";

interface ZakatForm {
  cash: string;
  goldGrams: string;
  goldPrice: string;
  silverGrams: string;
  silverPrice: string;
  stocks: string;
  tradeGoods: string;
  receivables: string;
  liabilities: string;
  nisabBasis: NisabBasis;
  fitrahPersons: string;
}

const EMPTY_FORM: ZakatForm = {
  cash: "",
  goldGrams: "",
  goldPrice: "",
  silverGrams: "",
  silverPrice: "",
  stocks: "",
  tradeGoods: "",
  receivables: "",
  liabilities: "",
  nisabBasis: "silver",
  fitrahPersons: "1",
};

function haptic() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(25);
}

// ---------------------------------------------------------------------------
// حقل مبلغ كبير للإصبع
// ---------------------------------------------------------------------------

function AmountField({
  label,
  hint,
  unit,
  value,
  onChange,
  ariaLabel,
}: {
  label: string;
  hint?: string;
  unit: string;
  value: string;
  onChange: (v: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold">{label}</Label>
      <div className="relative">
        <Input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="0"
          aria-label={ariaLabel || label}
          className="h-12 rounded-xl bg-background pr-3 pl-16 text-lg tabular-nums"
        />
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-muted-foreground">
          {unit}
        </span>
      </div>
      {hint ? <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// رأس الصفحة
// ---------------------------------------------------------------------------

function PageHeader() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground">
      <div className="pattern-arabesque absolute inset-0 opacity-20" aria-hidden="true" />
      <div className="relative z-10">
        <Badge
          variant="secondary"
          className="mb-2 border-0 bg-primary-foreground/20 text-primary-foreground"
        >
          <Scale className="h-3 w-3" />
          <span className="ml-1">أداة محسوبة — تعمل على جهازك</span>
        </Badge>
        <h1 className="text-3xl font-bold">حاسبة الزكاة</h1>
        <p className="mt-1 text-sm text-primary-foreground/80">
          ربع العشر ({ZAKAT_RATE_PERCENT}%) بعد بلوغ النصاب وحولان الحول — نقد وذهب وفضة وأسهم وعروض
          تجارة وزكاة فطر
        </p>
        <p className="mt-2 text-xs text-primary-foreground/60">
          كل الحسابات محلية بلا اتصال — وبياناتك محفوظة على جهازك فقط
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// الصفحة
// ---------------------------------------------------------------------------

export default function ZakatPage() {
  const [form, setForm] = useState<ZakatForm>(EMPTY_FORM);
  const [loaded, setLoaded] = useState(false);
  const [hawlDate, setHawlDate] = useState<string | null>(null);
  const [hawlDraft, setHawlDraft] = useState("");
  const [now, setNow] = useState<Date>(() => new Date());
  const [copied, setCopied] = useState(false);

  // محوّل القيراط
  const [karatWeight, setKaratWeight] = useState("");
  const [karat, setKarat] = useState<Karat>(21);

  // تحميل الحالة المحفوظة بعد الترطيب — عبر مهمة مجدولة (لا setState متزامن داخل الأثر)
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(INPUTS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ZakatForm>;
          setForm((f) => ({
            ...f,
            ...parsed,
            nisabBasis: parsed.nisabBasis === "gold" ? "gold" : "silver",
          }));
        }
        const hd = localStorage.getItem(HAWL_KEY);
        if (hd && parseISODate(hd)) {
          setHawlDate(hd);
          setHawlDraft(hd);
        }
      } catch {
        // تجاهل
      }
      setLoaded(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // حفظ تلقائي
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(INPUTS_KEY, JSON.stringify(form));
    } catch {
      // تجاهل
    }
  }, [form, loaded]);

  // نبضة الدقيقة لتجديد عدّاد الحول
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const setField = (key: keyof ZakatForm) => (v: string) =>
    setForm((f) => ({ ...f, [key]: v }));

  // النموذج ← مدخلات رقمية ← حساب عبر دوال lib الصرفة
  const inputs = useMemo<ZakatInputs>(
    () => ({
      cash: parseAmount(form.cash),
      goldGrams: parseAmount(form.goldGrams),
      goldPrice: parseAmount(form.goldPrice),
      silverGrams: parseAmount(form.silverGrams),
      silverPrice: parseAmount(form.silverPrice),
      stocks: parseAmount(form.stocks),
      tradeGoods: parseAmount(form.tradeGoods),
      receivables: parseAmount(form.receivables),
      liabilities: parseAmount(form.liabilities),
      nisabBasis: form.nisabBasis,
    }),
    [form]
  );

  const result = useMemo(() => computeZakat(inputs), [inputs]);
  const fitrah = useMemo(
    () => computeFitrah(parseAmount(form.fitrahPersons)),
    [form.fitrahPersons]
  );
  const hawl = useMemo(() => computeHawl(hawlDate, now), [hawlDate, now]);
  const summary = useMemo(() => buildZakatSummary(result, fitrah.kg), [result, fitrah.kg]);

  // محوّل القيراط — فوري عبر الدالة الصرفة
  const pureGrams = useMemo(
    () => toPureGold(parseAmount(karatWeight), karat),
    [karatWeight, karat]
  );

  const addPureGold = () => {
    haptic();
    if (pureGrams <= 0) {
      toast.error("أدخل وزن الذهب أولًا");
      return;
    }
    const current = parseAmount(form.goldGrams);
    const next = round3(current + pureGrams);
    setForm((f) => ({ ...f, goldGrams: String(next) }));
    toast.success(`أُضيف ${formatGrams(pureGrams)} غ ذهب خالص إلى النموذج`);
  };

  const saveHawlDate = () => {
    haptic();
    if (!parseISODate(hawlDraft)) {
      toast.error("اختر تاريخًا صحيحًا أولًا");
      return;
    }
    setHawlDate(hawlDraft);
    try {
      localStorage.setItem(HAWL_KEY, hawlDraft);
    } catch {
      // تجاهل
    }
    toast.success("تم تعيين المرجع الزكوي — يبدأ عدّ الحول من هذا اليوم");
  };

  const clearHawlDate = () => {
    haptic();
    setHawlDate(null);
    setHawlDraft("");
    try {
      localStorage.removeItem(HAWL_KEY);
    } catch {
      // تجاهل
    }
    toast.success("أُزيل تاريخ الحول");
  };

  const handleCopySummary = async () => {
    haptic();
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      toast.success("تم نسخ ملخص الحساب النصي");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذر النسخ — انسخ النص يدويًا");
    }
  };

  const visibleLines = result.lines.filter((l) => l.value !== 0);

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8 animate-fade-in-up">
      <PageHeader />

      {/* آية الوجوب */}
      <Card className="border-gold/25 bg-gold/5 p-4">
        <p className="quran-text text-lg leading-loose">{OBLIGATION_AYAH.text}</p>
        <p className="mt-2 text-xs text-muted-foreground">{OBLIGATION_AYAH.source}</p>
      </Card>

      {/* ١) نموذج الأصول */}
      <Card className="space-y-5 p-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-primary" />
          <h2 className="font-bold">أصولك المزكية</h2>
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            حفظ تلقائي على جهازك
          </Badge>
        </div>

        <AmountField
          label="النقد (أوراق، حسابات، محافظ)"
          unit="ريال"
          value={form.cash}
          onChange={setField("cash")}
        />
        <AmountField
          label="الذهب الخالص"
          unit="غرام"
          value={form.goldGrams}
          onChange={setField("goldGrams")}
          hint="اكتب وزن الذهب الخالص (24 عيارًا) — أو استخدم محوّل العيار أسفل الصفحة لتحويل 22/21/18 إلى خالص ثم أضِفه هنا."
        />
        <AmountField
          label="سعر جرام الذهب الخالص (24) الحالي"
          unit="ريال/غ"
          value={form.goldPrice}
          onChange={setField("goldPrice")}
          hint="سأله عند الصائغ أو البائع — الحاسبة أوفلاين فلا تجلب الأسعار بنفسها."
        />
        <AmountField
          label="الفضة"
          unit="غرام"
          value={form.silverGrams}
          onChange={setField("silverGrams")}
        />
        <AmountField
          label="سعر جرام الفضة الحالي"
          unit="ريال/غ"
          value={form.silverPrice}
          onChange={setField("silverPrice")}
        />
        <AmountField
          label="الأسهم والصناديق (القيمة السوقية)"
          unit="ريال"
          value={form.stocks}
          onChange={setField("stocks")}
          hint="انظر جدول الخلافات: تداول أو استثمار طويل."
        />
        <AmountField
          label="عروض التجارة (بضاعة معدّة للبيع)"
          unit="ريال"
          value={form.tradeGoods}
          onChange={setField("tradeGoods")}
        />
        <AmountField
          label="الديون المرجوة عند الناس (الشُّهَود)"
          unit="ريال"
          value={form.receivables}
          onChange={setField("receivables")}
          hint="ما يُرجو قبضه قبضًا يقينيًّا — يُدخل في المزكي على المشهور."
        />
        <AmountField
          label="خصم: الديون القائمة عليك"
          unit="ريال"
          value={form.liabilities}
          onChange={setField("liabilities")}
          hint="ما عليك من ديون لازم تُنقضي بوفائها — تُخصم من المال قبل حساب النصاب."
        />

        {/* مفتاح أساس النصاب */}
        <div className="space-y-2 rounded-xl border border-gold/30 bg-gold/5 p-3">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-gold" />
            <p className="text-sm font-bold">أساس النصاب</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {NISAB_BASIS_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  haptic();
                  setForm((f) => ({ ...f, nisabBasis: o.id }));
                }}
                aria-pressed={form.nisabBasis === o.id}
                aria-label={`اختيار ${o.title}`}
                className={cn(
                  "rounded-2xl border-2 p-3 text-right transition-colors",
                  form.nisabBasis === o.id
                    ? "border-gold bg-gold/10"
                    : "border-border bg-card hover:border-gold/40"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{o.title}</span>
                  {o.recommended ? (
                    <Badge className="border-0 bg-gold px-1.5 py-0 text-[10px] text-[#0E0E12]">
                      موصى به
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{o.note}</p>
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* ٢) محوّل القيراط */}
      <Card className="space-y-4 p-4">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-5 w-5 text-primary" />
          <h2 className="font-bold">محوّل عيارات الذهب</h2>
        </div>
        <AmountField
          label="وزن الذهب بأي عيار"
          unit="غرام"
          value={karatWeight}
          onChange={setKaratWeight}
          ariaLabel="وزن الذهب بالغرامات لأي عيار"
        />
        <div>
          <Label className="text-sm font-semibold">العيار</Label>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {KARAT_OPTIONS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  haptic();
                  setKarat(k);
                }}
                aria-pressed={karat === k}
                aria-label={`العيار ${k}`}
                className={cn(
                  "rounded-xl border-2 py-2.5 text-center text-base font-bold tabular-nums transition-colors",
                  karat === k ? "border-gold bg-gold/10 text-primary" : "border-border text-muted-foreground"
                )}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-gold/30 bg-gold/5 p-3">
          <div>
            <p className="text-xs text-muted-foreground">الذهب الخالص المكافئ</p>
            <p className="text-2xl font-bold tabular-nums text-primary" dir="ltr">
              {formatGrams(pureGrams)}
              <span className="mr-1 text-sm font-semibold text-muted-foreground">غرام</span>
            </p>
          </div>
          <Button onClick={addPureGold} className="rounded-xl" aria-label="إضافة الذهب الخالص إلى النموذج">
            <Plus className="h-4 w-4 ml-1" />
            أضِف إلى الذهب
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          الحساب: الوزن × العيار ÷ 24 — مثال: 100غ بعيار 21 = {formatGrams(100 * (21 / 24))} غ خالص.
        </p>
      </Card>

      {/* ٣) بطاقة النتيجة */}
      <Card className="overflow-hidden rounded-2xl border-gold/40">
        <div className="relative bg-gradient-to-br from-primary to-accent p-4 text-primary-foreground">
          <div className="pattern-arabesque absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Percent className="h-5 w-5" />
              <h2 className="font-bold">بطاقة النتيجة</h2>
            </div>
            <Badge
              variant="secondary"
              className={cn(
                "border-0",
                result.isDue
                  ? "bg-emerald-600/90 text-primary-foreground"
                  : "bg-primary-foreground/20 text-primary-foreground"
              )}
            >
              {!result.nisabKnown
                ? "النصاب غير محدد"
                : result.isDue
                  ? "الزكاة واجبة"
                  : "دون النصاب"}
            </Badge>
          </div>
        </div>

        <div className="space-y-2 p-4">
          {result.missingPrice && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-gold" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                أدخلت ذهبًا أو فضة بلا سعر جرام — أدخل السعر الحالي لحساب قيمتها وضبط النصاب.
              </p>
            </div>
          )}

          {visibleLines.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              أدخل أصولك أعلاه وستظهر تفصيلتها هنا فورًا
            </p>
          ) : (
            <div className="space-y-1">
              <div className="grid grid-cols-[1fr_auto_auto] gap-2 px-2 text-[10px] text-muted-foreground">
                <span>البند</span>
                <span>القيمة (ريال)</span>
                <span className="w-24 text-left">الزكاة 2.5%</span>
              </div>
              {visibleLines.map((l) => (
                <div
                  key={l.key}
                  className="grid grid-cols-[1fr_auto_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-sm odd:bg-muted/40"
                >
                  <span className={cn("text-xs", l.isDeduction && "font-semibold text-destructive")}>
                    {l.label}
                  </span>
                  <span className="tabular-nums text-muted-foreground" dir="ltr">
                    {formatAmount(l.value)}
                  </span>
                  <span
                    className={cn("w-24 text-left font-semibold tabular-nums", l.isDeduction && "text-destructive")}
                    dir="ltr"
                  >
                    {formatAmount(l.zakat)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-2 space-y-1.5 border-t border-dashed pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">صافي المال المزكي</span>
              <span className="font-bold tabular-nums" dir="ltr">
                {formatAmount(result.pool)} ريال
              </span>
            </div>
            {result.nisabKnown ? (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  قيمة النصاب ({result.basis === "gold" ? "أساس الذهب — 85غ" : "أساس الفضة — 595غ"})
                </span>
                <span className="font-semibold tabular-nums" dir="ltr">
                  {formatAmount(result.nisabValue)} ريال
                </span>
              </div>
            ) : (
              <p className="flex items-start gap-2 text-xs text-amber-600 dark:text-gold">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                أدخل سعر جرام الذهب أو الفضة لتحديد النصاب
              </p>
            )}
            {!result.isDue && result.shortfall > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">المتبقي للوصول إلى النصاب</span>
                <span className="font-semibold tabular-nums" dir="ltr">
                  {formatAmount(result.shortfall)} ريال
                </span>
              </div>
            )}
          </div>

          {/* الإجمالي */}
          <div className="mt-3 rounded-xl border border-gold/40 bg-gold/10 p-4 text-center">
            <p className="text-xs font-semibold text-muted-foreground">
              الزكاة الواجبة ({ZAKAT_RATE_PERCENT}% من صافي المزكي)
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-primary" dir="ltr">
              {formatAmount(result.total)}
              <span className="mr-2 text-base font-semibold">ريال</span>
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {result.isDue
                ? "تُخرج عند حالان الحول للفقراء من مصارف الزكاة الثمانية"
                : result.nisabKnown
                  ? "دون النصاب — لا زكاة عليك الآن"
                  : "بانتظار أسعار الذهب أو الفضة"}
            </p>
          </div>

          <Button
            onClick={handleCopySummary}
            variant="outline"
            className="w-full rounded-xl border-gold/40 hover:bg-gold/10"
            aria-label="نسخ الملخص النصي لحساب الزكاة"
          >
            {copied ? (
              <>
                <Check className="ml-1 h-4 w-4 text-emerald-600" />
                تم النسخ
              </>
            ) : (
              <>
                <Copy className="ml-1 h-4 w-4 text-gold" />
                نسخ الملخص النصي
              </>
            )}
          </Button>
        </div>
      </Card>

      {/* ٤) عدّاد الحول */}
      <Card className="space-y-4 p-4">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-primary" />
          <h2 className="font-bold">عدّاد الحول</h2>
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            حساب هجري محلي — بلا اتصال
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          حدِّد يومًا بدأ فيه مالك بالوصول إلى النصاب (أو يومَ أدّيت زكاة العام الماضي) — يُحسب الحول
          العام الهجري الكامل (354 أو 355 يومًا) بتقويم أم القرى على جهازك.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="date"
            dir="ltr"
            value={hawlDraft}
            onChange={(e) => setHawlDraft(e.target.value)}
            aria-label="اختيار تاريخ المرجع الزكوي"
            className="h-12 rounded-xl bg-background text-base tabular-nums"
          />
          <div className="flex gap-2">
            <Button onClick={saveHawlDate} className="h-12 flex-1 rounded-xl" aria-label="تعيين المرجع الزكوي">
              تعيين المرجع
            </Button>
            {hawlDate && (
              <Button
                onClick={clearHawlDate}
                variant="outline"
                className="h-12 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10"
                aria-label="إزالة تاريخ الحول"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {hawl.hasDate ? (
          <div className="space-y-3 rounded-xl border border-gold/30 bg-gold/5 p-4">
            {hawl.complete ? (
              <div className="text-center">
                <p className="text-lg font-bold text-primary">حال الحول — الزكاة واجبة الآن</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  أخرِج 2.5% من صافي المزكي وأنت في يوم أداء سابق على البحر
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">المتبقي لحالان الحول</p>
                    <p className="text-3xl font-bold tabular-nums text-primary" dir="ltr">
                      {hawl.daysRemaining}
                      <span className="mr-2 text-base font-semibold">يومًا</span>
                    </p>
                  </div>
                  <div className="text-left text-xs text-muted-foreground tabular-nums">
                    <p>
                      مضى: <span dir="ltr">{hawl.daysElapsed}</span> من{" "}
                      <span dir="ltr">{hawl.daysTotal}</span>
                    </p>
                    {hawl.targetISO && (
                      <p>
                        نهاية الحول: <span dir="ltr">{hawl.targetISO}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div
                  className="h-2.5 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(hawl.progress * 100)}
                  aria-label="تقدم الحول"
                >
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{ width: `${Math.round(hawl.progress * 100)}%` }}
                  />
                </div>
              </>
            )}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            لم يُعيَّن مرجع زكوي بعد — بدون تاريخ لا يبدأ العدّ
          </p>
        )}
      </Card>

      {/* ٥) حاسبة زكاة الفطر */}
      <Card className="space-y-4 p-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h2 className="font-bold">حاسبة زكاة الفطر</h2>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <AmountField
              label="عدد الأفراد (عن كل نَفَر صاع)"
              unit="نفر"
              value={form.fitrahPersons}
              onChange={setField("fitrahPersons")}
              ariaLabel="عدد أفراد زكاة الفطر"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => {
              haptic();
              setForm((f) => ({
                ...f,
                fitrahPersons: String(Math.max(0, parseAmount(f.fitrahPersons) - 1)),
              }));
            }}
            className="h-12 w-12 rounded-xl p-0"
            aria-label="إنقاص عدد الأفراد واحدًا"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              haptic();
              setForm((f) => ({
                ...f,
                fitrahPersons: String(parseAmount(f.fitrahPersons) + 1),
              }));
            }}
            className="h-12 w-12 rounded-xl p-0"
            aria-label="زيادة عدد الأفراد واحدًا"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-center">
          <p className="text-xs font-semibold text-muted-foreground">
            {fitrah.persons} نَفَر × {SA_KG} كجم (الصاع)
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-primary" dir="ltr">
            {formatKg(fitrah.kg)}
            <span className="mr-2 text-base font-semibold">كجم</span>
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground tabular-nums" dir="ltr">
            ≈ {fitrah.grams} غرامًا من غالب طعام البلد (تمر، أرز، شعير...)
          </p>
        </div>
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-gold" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            {FITR_DISCLAIMER}. {FITR_SA_NOTE}
          </p>
        </div>
      </Card>

      {/* شروط الوجوب */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-gold" />
          <h2 className="text-sm font-bold text-muted-foreground">شروط وجوب الزكاة</h2>
        </div>
        {ZAKAT_CONDITIONS.map((c) => (
          <div key={c.title} className="rounded-xl border p-3">
            <h3 className="text-sm font-bold">{c.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.detail}</p>
          </div>
        ))}
      </Card>

      {/* مصارف الزكاة */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-gold" />
          <h2 className="text-sm font-bold text-muted-foreground">مصارف الزكاة الثمانية</h2>
        </div>
        <p className="quran-text text-base leading-loose">{ZAKAT_RECIPIENTS_AYAH.text}</p>
        <p className="text-xs text-muted-foreground">{ZAKAT_RECIPIENTS_AYAH.source}</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ZAKAT_RECIPIENTS.map((r) => (
            <div key={r.name} className="rounded-xl border p-3">
              <p className="text-sm font-bold text-primary">{r.name}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{r.meaning}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">{ZAKAT_RECIPIENTS_NOTE}</p>
      </Card>

      {/* جدول الخلافات */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <HelpCircle className="h-4 w-4 text-gold" />
          مسائل الخلاف — بخياراتها الصريحة
        </h2>
        {DISPUTES.map((d) => (
          <Card key={d.id} className="space-y-3 p-4">
            <h3 className="text-sm font-bold">{d.title}</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">{d.intro}</p>
            {d.options.map((o, i) => (
              <div key={i} className="rounded-xl border-r-2 border-r-gold/50 bg-muted/30 p-3">
                <p className="text-sm font-bold">{o.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{o.detail}</p>
              </div>
            ))}
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-gold">
              <Info className="h-3.5 w-3.5 shrink-0" />
              خلاف معروف — اسأل أهل العلم عن حالتك قبل أن تُخرج الزكاة
            </p>
          </Card>
        ))}

        {/* بطاقة اسأل أهل العلم */}
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-gold" />
          <p className="text-xs leading-relaxed text-muted-foreground">{SCHOLARS_NOTE}</p>
        </div>
      </section>

      {/* النصوص والمصادر */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-gold" />
          <h2 className="text-sm font-bold text-muted-foreground">النصوص والمصادر المعتمدة</h2>
        </div>
        <Card className="border-gold/25 bg-gold/5 p-3">
          <p className="text-sm">
            <span className="text-gold">{ZAKAT_RATE_TEXT}</span> — {RATE_HADITH.text}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{RATE_HADITH.source}</p>
        </Card>
        {[GOLD_NISAB.hadith, SILVER_NISAB.hadith, FITR_HADITH].map((s, i) => (
          <div key={i} className="rounded-xl border p-3">
            <p className="quran-text text-base leading-loose">{s.text}</p>
            <p className="mt-2 text-xs text-muted-foreground">{s.source}</p>
          </div>
        ))}
        <div className="rounded-xl border p-3">
          <p className="text-xs text-muted-foreground">{GOLD_NISAB.detail}</p>
          <p className="mt-1 text-xs text-muted-foreground">{SILVER_NISAB.detail}</p>
        </div>
      </Card>

      {/* الافتراضات المعلنة + الخصوصية */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Coins className="h-4 w-4 text-gold" />
          <h2 className="text-sm font-bold text-muted-foreground">الافتراضات المعلنة في المنصة</h2>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DECLARED_ASSUMPTIONS.map((a) => (
            <div key={a.label} className="rounded-xl bg-muted/40 p-3 text-xs">
              <span className="font-bold text-primary">{a.label}: </span>
              <span className="text-muted-foreground tabular-nums">{a.value}</span>
            </div>
          ))}
        </div>
        <p className="flex items-start gap-2 rounded-xl border border-dashed border-border p-3 text-[11px] leading-relaxed text-muted-foreground">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          كل ما تكتبه هنا يُحفظ في جهازك فقط (localStorage) ولا يُرسل إلى أي خادم — منصة الصادق بلا
          حسابات وبلا تتبع.
        </p>
      </Card>
    </div>
  );
}
