/**
 * zakat — حسابات الزكاة الاستدلالية، محلية 100% بلا أي API أو أسعار حية.
 *
 * المرجع الحسابي المشهور:
 * - نصاب الذهب: 85 جرامًا (20 مثقالًا).
 * - نصاب الفضة: 595 جرامًا (200 درهم).
 * - النسبة: ربع العشر (2.5% = 1/40) بعد حولان الحول الهجري.
 * - النصاب المعتمد هو الأدنى (الفضة عند المشهور) — أسهل على المستحقين.
 */

export const NISAB_GOLD = 85; // جرامًا — المشهور
export const NISAB_SILVER = 595; // جرامًا — 200 درهم
export const ZAKAT_RATE = 0.025; // ربع العشر
export const SAA_KG = 2.5; // الصاع بحسب العُرف المعاصر ≈ 2.5 كجم من غالب الطعام

export interface ZakatInputs {
  goldGrams: number;
  silverGrams: number;
  goldPricePerGram: number;
  silverPricePerGram: number;
  /** النقود: نقد + محافظ بنكية */
  cash: number;
  /** عروض التجارة بقيمتها السوقية */
  tradeGoodsValue: number;
  /** ما لك من ديون مالية مرجوة التأدية */
  receivableDebts: number;
  /** ما عليك من ديون تنقض من المال */
  payableDebts: number;
}

export interface NisabValues {
  /** قيمة نصاب الذهب: 85 × سعر الجرام */
  gold: number;
  /** قيمة نصاب الفضة: 595 × سعر الجرام */
  silver: number;
  /** النصاب المعتمد — الأدنى (الفضة عند المشهور) */
  recommended: number;
  recommendedBasis: "gold" | "silver";
  /** ملاحظة تفسيرية موجزة */
  note: string;
}

export interface ZakatBreakdownRow {
  label: string;
  amount: number;
  /** بند يُخصم من المجموع (كالديون عليك) */
  deduction?: boolean;
}

export interface ZakatResult {
  /** مجموع المال قبل خصم الديون عليك */
  totalWealth: number;
  /** الصافي الخاضع للزكاة بعد الخصم */
  netWealth: number;
  nisab: NisabValues;
  isObligatory: boolean;
  /** الواجب دفعه سنويًا (2.5% من الصافي) */
  zakatDue: number;
  breakdown: ZakatBreakdownRow[];
}

function safe(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * computeNisab — النصاب بالذهب والفضة بحسب الأسعار المُدخلة، والمعتمد هو الأدنى.
 */
export function computeNisab({
  goldPricePerGram,
  silverPricePerGram,
}: Pick<ZakatInputs, "goldPricePerGram" | "silverPricePerGram">): NisabValues {
  const gold = round2(NISAB_GOLD * safe(goldPricePerGram));
  const silver = round2(NISAB_SILVER * safe(silverPricePerGram));

  let recommendedBasis: "gold" | "silver";
  if (silver <= 0 && gold > 0) {
    recommendedBasis = "gold";
  } else if (gold <= 0 && silver > 0) {
    recommendedBasis = "silver";
  } else {
    recommendedBasis = silver <= gold ? "silver" : "gold";
  }

  const recommended = recommendedBasis === "silver" ? silver : gold;
  const note =
    recommendedBasis === "silver"
      ? "المشهور تحصيل النصاب بالفضة أسهل على المستحقين — والله أعلم"
      : "بأسعارك الحالية نصاب الذهب أدنى من الفضة — والله أعلم";

  return { gold, silver, recommended, recommendedBasis, note };
}

/**
 * computeZakat — المجموع، خصم ما عليك، المقارنة بالنصاب الأدنى، ثم ربع العشر.
 * إن لم تُدخل أسعار المعادن يبقى النصاب صفرًا فلا تُلزم الزكاة (حماية من حساب خاطئ).
 */
export function computeZakat(inputs: ZakatInputs): ZakatResult {
  const goldValue = round2(safe(inputs.goldGrams) * safe(inputs.goldPricePerGram));
  const silverValue = round2(safe(inputs.silverGrams) * safe(inputs.silverPricePerGram));
  const cash = safe(inputs.cash);
  const tradeGoodsValue = safe(inputs.tradeGoodsValue);
  const receivableDebts = safe(inputs.receivableDebts);
  const payableDebts = safe(inputs.payableDebts);

  const totalWealth = round2(goldValue + silverValue + cash + tradeGoodsValue + receivableDebts);
  const netWealth = round2(Math.max(0, totalWealth - payableDebts));

  const nisab = computeNisab(inputs);
  const isObligatory = nisab.recommended > 0 && netWealth >= nisab.recommended;
  const zakatDue = isObligatory ? round2(netWealth * ZAKAT_RATE) : 0;

  const breakdown: ZakatBreakdownRow[] = [
    { label: "الذهب", amount: goldValue },
    { label: "الفضة", amount: silverValue },
    { label: "النقود (نقد وبنك)", amount: cash },
    { label: "عروض التجارة", amount: tradeGoodsValue },
    { label: "ديون مالية لك", amount: receivableDebts },
    { label: "الديون عليك (تُخصم)", amount: payableDebts > 0 ? -payableDebts : 0, deduction: payableDebts > 0 },
    { label: "الصافي الخاضع للزكاة", amount: netWealth },
  ];

  return { totalWealth, netWealth, nisab, isObligatory, zakatDue, breakdown };
}

/**
 * formatEGP — تنسيق مبلغ بالجنيه المصري وبالأرقام العربية (ar-EG): «١٢٣٤٥٫٥ ج.م».
 */
export function formatEGP(n: number): string {
  const num = Number.isFinite(n) ? n : 0;
  const formatted = new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
  return `${formatted} ج.م`;
}
