"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Banknote,
  Coins,
  CreditCard,
  HandCoins,
  HandHeart,
  Info,
  Lock,
  Scale,
  ShoppingBag,
  Wheat,
} from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "@/components/ui/glass-card";
import { GlowButton } from "@/components/ui/glow-button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { ProgressRing } from "@/components/ui/progress-ring";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { staggerStyle } from "@/lib/motion";
import { hapticSuccess } from "@/lib/haptics";
import { computeZakat, formatEGP, SAA_KG } from "@/lib/zakat";
import type { ZakatInputs } from "@/lib/zakat";

/**
 * حاسبة الزكاة — حساب استدلالي محلي 100%: لا أسعار حية، لا API، ولا أي تخزين.
 * كل الحقول اختيارية وتبدأ من الصفر، والنتيجة تتحدث حيًّا مع الكتابة.
 * الأرقام في ذاكرة الصفحة فقط وتزول بإغلاقها — خصوصية كاملة.
 */

type RawState = Record<keyof ZakatInputs, string>;

const EMPTY_RAW: RawState = {
  goldGrams: "",
  silverGrams: "",
  goldPricePerGram: "",
  silverPricePerGram: "",
  cash: "",
  tradeGoodsValue: "",
  receivableDebts: "",
  payableDebts: "",
};

/** تحويل النص إلى رقم موجب — يقبل الأرقام العربية والفاصلة العربية ويتجاهل ما سواها */
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/٫/g, ".")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d.]/g, "");
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

interface NumberFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

/** حقل رقمي قياسي RTL — هدف لمس 44px وموصول بالتسمية عبر htmlFor */
function NumberField({ id, label, value, onChange, hint }: NumberFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        value={value}
        placeholder="٠"
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="h-11 text-base"
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-[11px] leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function FieldGroup({
  icon,
  title,
  children,
  index,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  index: number;
}) {
  return (
    <GlassCard className="animate-pop-in space-y-4 p-4 sm:p-5" style={staggerStyle(index)}>
      <p className="flex items-center gap-2 text-sm font-bold">
        <span className="text-accent" aria-hidden="true">
          {icon}
        </span>
        {title}
      </p>
      {children}
    </GlassCard>
  );
}

export default function ZakatPage() {
  const [raw, setRaw] = useState<RawState>(EMPTY_RAW);
  const [fitrPriceRaw, setFitrPriceRaw] = useState("");

  const inputs = useMemo<ZakatInputs>(
    () => ({
      goldGrams: parseNum(raw.goldGrams),
      silverGrams: parseNum(raw.silverGrams),
      goldPricePerGram: parseNum(raw.goldPricePerGram),
      silverPricePerGram: parseNum(raw.silverPricePerGram),
      cash: parseNum(raw.cash),
      tradeGoodsValue: parseNum(raw.tradeGoodsValue),
      receivableDebts: parseNum(raw.receivableDebts),
      payableDebts: parseNum(raw.payableDebts),
    }),
    [raw]
  );

  const result = useMemo(() => computeZakat(inputs), [inputs]);
  const fitrPerSaa = parseNum(fitrPriceRaw) * SAA_KG;
  const progress = result.nisab.recommended > 0 ? Math.min(1, result.netWealth / result.nisab.recommended) : 0;

  const setField = (key: keyof ZakatInputs) => (value: string) =>
    setRaw((prev) => ({ ...prev, [key]: value }));

  // الزر صريح حتى مع الحساب الحيّ — يؤكد النتيجة ويهتز ويخبر
  const handleCalculate = () => {
    hapticSuccess();
    if (result.nisab.recommended <= 0) {
      toast.info("أدخل سعر جرام الذهب أو الفضة أولًا لحساب النصاب");
    } else if (result.isObligatory) {
      toast.success(`الزكاة الواجبة: ${formatEGP(result.zakatDue)} سنويًا — تقبل الله`);
    } else {
      toast.info("لا زكاة واجبة حاليًا — المال دون النصاب المعتمد");
    }
  };

  return (
    <div className="animate-fade-in-up space-y-8">
      <PageHeader
        icon={<HandHeart className="h-6 w-6" aria-hidden="true" />}
        title="حاسبة الزكاة"
        subtitle="حساب محلي دقيق — لا شيء يُرسل لأي سيرفر"
      />

      {/* المدخلات */}
      <section aria-label="أموالك وأسعار المعادن">
        <SectionTitle title="أموالك" subtitle="كل الحقول اختيارية — اتركها فارغة إن لم تنطبق عليك" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldGroup icon={<Coins className="h-4 w-4" />} title="الذهب" index={0}>
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                id="gold-grams"
                label="الكمية بالجرام"
                value={raw.goldGrams}
                onChange={setField("goldGrams")}
                hint="حُليّ مستعملًا أو مخزّنًا — عمدًا أو انفقًا"
              />
              <NumberField
                id="gold-price"
                label="سعر الجرام اليوم"
                value={raw.goldPricePerGram}
                onChange={setField("goldPricePerGram")}
              />
            </div>
          </FieldGroup>

          <FieldGroup icon={<Coins className="h-4 w-4" />} title="الفضة" index={1}>
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                id="silver-grams"
                label="الكمية بالجرام"
                value={raw.silverGrams}
                onChange={setField("silverGrams")}
              />
              <NumberField
                id="silver-price"
                label="سعر الجرام اليوم"
                value={raw.silverPricePerGram}
                onChange={setField("silverPricePerGram")}
              />
            </div>
          </FieldGroup>

          <FieldGroup icon={<Banknote className="h-4 w-4" />} title="النقود (نقد وبنك)" index={2}>
            <NumberField
              id="cash"
              label="المبلغ الإجمالي"
              value={raw.cash}
              onChange={setField("cash")}
              hint="المحفظة والحسابات البنكية والمحافظ الإلكترونية"
            />
          </FieldGroup>

          <FieldGroup icon={<ShoppingBag className="h-4 w-4" />} title="عروض التجارة" index={3}>
            <NumberField
              id="trade-goods"
              label="قيمتها السوقية اليوم"
              value={raw.tradeGoodsValue}
              onChange={setField("tradeGoodsValue")}
              hint="البضائع المعدّة للبيع بقيمتها الحالية"
            />
          </FieldGroup>

          <FieldGroup icon={<HandCoins className="h-4 w-4" />} title="ديون مالية لك" index={4}>
            <NumberField
              id="receivable-debts"
              label="ما لك من ديون مرجوة التأدية"
              value={raw.receivableDebts}
              onChange={setField("receivableDebts")}
              hint="أموال لدى الناس يُرجى ردّها — تُضاف إلى المجموع"
            />
          </FieldGroup>

          <FieldGroup icon={<CreditCard className="h-4 w-4" />} title="ديون عليك" index={5}>
            <NumberField
              id="payable-debts"
              label="ما عليك من ديون منقضٍّ أو قريب الاستحقاق"
              value={raw.payableDebts}
              onChange={setField("payableDebts")}
              hint="تُخصم من مجموع المال قبل الحساب"
            />
          </FieldGroup>
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-5">
          <GlowButton type="button" onClick={handleCalculate} className="pressable h-11 sm:w-auto">
            احسب الزكاة
          </GlowButton>
          <p className="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            لا يُحفظ ولا يُرسل شيء — الأرقام في ذاكرة الصفحة فقط وتزول بإغلاقها.
          </p>
        </div>
      </section>

      {/* النتيجة الحية */}
      <section aria-label="نتيجة حساب الزكاة">
        <SectionTitle title="النتيجة" subtitle="تتحدّث مع كل رقم تكتبه" />
        <GlassCard glow className="animate-fade-in-up p-5 sm:p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">
                  النصاب المعتمد ({result.nisab.recommendedBasis === "silver" ? "بالفضة" : "بالذهب"})
                </p>
                <p className="mt-1 text-lg font-extrabold">
                  {result.nisab.recommended > 0 ? formatEGP(result.nisab.recommended) : "أدخل سعر الجرام لحساب النصاب"}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{result.nisab.note}</p>
              </div>

              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                  result.isObligatory
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-muted text-muted-foreground"
                )}
              >
                {result.isObligatory ? "الزكاة واجبة" : "لا زكاة واجبة حاليًا"}
              </span>

              <div>
                <p className="text-xs font-semibold text-muted-foreground">الواجب دفعه (2.5٪ سنويًا)</p>
                <AnimatedCounter value={formatEGP(result.zakatDue)} size="lg" className="text-accent" />
              </div>
            </div>

            <div className="flex flex-col items-center gap-2">
              <ProgressRing
                progress={progress}
                size={112}
                strokeWidth={9}
                centerLabel={<span className="text-base font-extrabold tabular-nums">{Math.round(progress * 100)}٪</span>}
              />
              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                نسبة صافي مالك من النصاب
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-2 border-t border-border/60 pt-4 sm:grid-cols-2">
            {result.breakdown.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2 text-sm"
              >
                <span className="text-muted-foreground">{row.label}</span>
                <span className={cn("font-bold tabular-nums", row.deduction && "text-destructive")}>
                  {formatEGP(row.amount)}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </section>

      {/* زكاة الفطر */}
      <section aria-label="زكاة الفطر">
        <SectionTitle
          title="زكاة الفطر"
          subtitle="صاعان عن كل مسلم — صغيرًا أو كبيرًا — من غالب طعام البلد"
        />
        <GlassCard className="animate-fade-in-up p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Wheat className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div className="w-full space-y-4">
              <p className="text-sm leading-relaxed">
                الصاع بحسب العُرف المعاصر يقارب <span className="font-extrabold">2.5 كجم</span> من غالب طعام بلدك
                (قمحًا أو أرزًا ونحوهما). أدخل سعر الكيلوغرام لتقدير قيمة الصاع الواحد، ثم اضربها بعدد أفراد أسرتك.
              </p>
              <NumberField
                id="fitr-price"
                label="سعر الكيلوغرام من غالب طعام بلدك"
                value={fitrPriceRaw}
                onChange={setFitrPriceRaw}
              />
              <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2.5">
                <span className="text-sm font-semibold">قيمة الصاع الواحد (≈ {SAA_KG} كجم)</span>
                <AnimatedCounter value={formatEGP(fitrPerSaa)} />
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                الأصل إخراجها طعامًا قبل عيد الفطر، ويجوز إخراج قيمتها نقدًا عند من أجاز ذلك من أهل العلم — والله أعلم.
              </p>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* معلومات */}
      <section aria-label="متى تجب الزكاة">
        <SectionTitle title="متى تجب الزكاة؟" />
        <GlassCard className="animate-fade-in-up border-accent/30 bg-accent/5 p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-bold">
            <Info className="h-4 w-4 text-accent" aria-hidden="true" />
            خلاصة فقهية موجزة
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li className="flex items-start gap-2">
              <Scale className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              الذهب والفضة والنقود وعروض التجارة تجب زكاتها بعد <b className="text-foreground">حولان عام هجري</b> كامل
              وهي بلغة النصاب — والنصاب يُقدَّر هنا بالفضة (595 جرامًا) وهو المشهور وأسهل على المستحقين.
            </li>
            <li className="flex items-start gap-2">
              <Scale className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              يُخصم ما عليك من ديون منقضية قبل الحساب، ويُضاف ما لك من ديون مرجوة التأدية إلى مجموع المال.
            </li>
            <li className="flex items-start gap-2">
              <Scale className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              زكاة الفطر تجب عن كل فرد من الأسرة ليلة عيد الفطر، وتقدَّر بما حسبته أعلاه.
            </li>
          </ul>
          <p className="mt-4 border-t border-border/60 pt-3 text-xs font-semibold leading-relaxed text-foreground/80">
            هذه حاسبة استدلالية تقديرية — راجع أهل العلم في حالاتك الخاصة.
          </p>
        </GlassCard>
      </section>
    </div>
  );
}
