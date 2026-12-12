// ============================================================================
// حاسبة الزكاة — منطق الحساب الصرف (دوال قابلة للاختبار، بلا آثار جانبية)
// كل الأرقام الشرعية موثقة بمصادرها في src/data/zakat-guide.ts
//   • النسبة 2.5% (ربع العشر) — أبو داود 1562
//   • نصاب الذهب 85غ (20 مثقالًا × 4.25غ) — أبو داود 1573
//   • نصاب الفضة 595غ (200 درهم × 2.975غ) — مسلم 979
//   • الصاع 2.176 كجم — متفق عليه (البخاري 1503، مسلم 985) بتقدير معلن
// ============================================================================

export type NisabBasis = "gold" | "silver";

/** نسبة الزكاة: ربع العشر = 2.5% — بعد بلوغ النصاب وحولان الحول */
export const ZAKAT_RATE = 0.025;

/** نصاب الذهب: عشرون مِثقالًا × 4.25غ = 85غ (افتراض معلن: المثقال = 4.25غ) */
export const GOLD_NISAB_GRAMS = 85;
export const MITHQAL_GRAMS = 4.25;
export const GOLD_MITHQAL_COUNT = 20;

/** نصاب الفضة: مئتا درهم × 2.975غ = 595غ (افتراض معلن: الدرهم = 2.975غ) */
export const SILVER_NISAB_GRAMS = 595;
export const DIRHAM_GRAMS = 2.975;
export const SILVER_DIRHAM_COUNT = 200;

/** تقدير الصاع المعتمد في المنصة — بعض العلماء رجّح أكثر */
export const SA_KG = 2.176;

/** طول العام الهجري (حول الزكاة) — 354 أو 355 يومًا */
export const HAWL_DAYS_MIN = 354;
export const HAWL_DAYS_MAX = 355;

export const KARAT_OPTIONS = [24, 22, 21, 18] as const;
export type Karat = (typeof KARAT_OPTIONS)[number];

export function isKarat(k: number): k is Karat {
  return (KARAT_OPTIONS as readonly number[]).includes(k);
}

/** نقاء الذهب حسب العيار: العيار ÷ 24 */
export function karatPurity(karat: Karat): number {
  return karat / 24;
}

/** محوّل القيراط: وزن بأي عيار ← جرامات ذهب خالص (الوزن × العيار ÷ 24) */
export function toPureGold(grams: number, karat: Karat): number {
  if (!Number.isFinite(grams) || grams <= 0) return 0;
  return grams * karatPurity(karat);
}

/** تقريب إلى منزلتين (هللات) — نصفًا لأعلى مع حماية من أخطاء الفاصلة العائمة */
export function round2(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

/** تقريب إلى ثلاث منازل (غرامات) */
export function round3(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.round((x + Number.EPSILON) * 1000) / 1000;
}

/**
 * تحويل آمن لقيمة حقل نصي إلى رقم غير سالب.
 * يقبل الأرقام العربية (٠-٩) والفاصلة العربية (٫) والفواصل العشرية والألف.
 */
export function parseAmount(v: string | number): number {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : 0;
  let s = String(v ?? "").trim();
  if (!s) return 0;
  // الأرقام الهندية والعربية الموسعة
  s = s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  s = s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  s = s.replace("٫", ".").replace(/,/g, "").replace(/\s/g, "");
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

// ---------------------------------------------------------------------------
// نموذج الأصول والحساب
// ---------------------------------------------------------------------------

export interface ZakatInputs {
  /** النقد (أوراق، حسابات بنكية، محافظ) */
  cash: number;
  /** جرامات الذهب الخالص (24 عيارًا، أو المكافئ بعد تحويل العيار) */
  goldGrams: number;
  /** سعر جرام الذهب الخالص الحالي */
  goldPrice: number;
  /** جرامات الفضة */
  silverGrams: number;
  /** سعر جرام الفضة الحالي */
  silverPrice: number;
  /** الأسهم والصناديق (قيمتها السوقية الحالية) */
  stocks: number;
  /** عروض التجارة (بضاعة مُعدّة للبيع بتكلفة السوق) */
  tradeGoods: number;
  /** الديون المرجوة عند الناس (الشُّهَود) */
  receivables: number;
  /** الديون القائمة على المالك — تُخصم من المزكي */
  liabilities: number;
  /** أساس النصاب: الذهب 85غ أو الفضة 595غ */
  nisabBasis: NisabBasis;
}

export const DEFAULT_ZAKAT_INPUTS: ZakatInputs = {
  cash: 0,
  goldGrams: 0,
  goldPrice: 0,
  silverGrams: 0,
  silverPrice: 0,
  stocks: 0,
  tradeGoods: 0,
  receivables: 0,
  liabilities: 0,
  nisabBasis: "silver",
};

export interface ZakatLine {
  key: string;
  label: string;
  /** القيمة المزكية للبند (الخصم قيمة سالبة) */
  value: number;
  /** زكاة البند بمقدار 2.5% (الخصم بقيمة سالبة) */
  zakat: number;
  isDeduction?: boolean;
}

export interface ZakatResult {
  lines: ZakatLine[];
  /** صافي المال المزكي بعد خصم الديون القائمة */
  pool: number;
  /** قيمة النصاب بأساس المختار */
  nisabValue: number;
  /** هل يمكن تحديد النصاب؟ (يتطلب سعر الذهب أو الفضة) */
  nisabKnown: boolean;
  /** أساس النصاب المستخدم */
  basis: NisabBasis;
  isAboveNisab: boolean;
  /** هل الزكاة واجبة؟ */
  isDue: boolean;
  /** الزكاة الواجبة (2.5%) — منزلتان */
  total: number;
  /** المتبقي للوصول إلى النصاب (صفر عند الوجوب) */
  shortfall: number;
  /** هل هناك أصل معروض بلا سعر؟ (ذهب/فضة بلا سعر جرام) */
  missingPrice: boolean;
}

const ASSET_LABELS = {
  cash: "النقد",
  gold: "الذهب",
  silver: "الفضة",
  stocks: "الأسهم والصناديق",
  tradeGoods: "عروض التجارة",
  receivables: "الديون المرجوة",
  liabilities: "خصم الديون القائمة",
} as const;

function positive(x: number): number {
  return Number.isFinite(x) && x > 0 ? x : 0;
}

/** حساب الزكاة الكامل: البنود + النصاب + الواجب — 2.5% على صافي المزكي */
export function computeZakat(inp: ZakatInputs): ZakatResult {
  const cash = positive(inp.cash);
  const goldGrams = positive(inp.goldGrams);
  const goldPrice = positive(inp.goldPrice);
  const silverGrams = positive(inp.silverGrams);
  const silverPrice = positive(inp.silverPrice);
  const stocks = positive(inp.stocks);
  const tradeGoods = positive(inp.tradeGoods);
  const receivables = positive(inp.receivables);
  const liabilities = positive(inp.liabilities);

  const goldValue = goldGrams * goldPrice;
  const silverValue = silverGrams * silverPrice;

  const values = {
    cash,
    gold: goldValue,
    silver: silverValue,
    stocks,
    tradeGoods,
    receivables,
    liabilities,
  };

  const lines: ZakatLine[] = [
    "cash",
    "gold",
    "silver",
    "stocks",
    "tradeGoods",
    "receivables",
    "liabilities",
  ].map((key) => {
    const raw = key === "liabilities" ? -values[key] : values[key];
    const value = round2(raw);
    return {
      key,
      label: ASSET_LABELS[key as keyof typeof ASSET_LABELS],
      value,
      zakat: value === 0 ? 0 : round2(value * ZAKAT_RATE),
      isDeduction: key === "liabilities",
    };
  });

  const pool = round2(
    cash + goldValue + silverValue + stocks + tradeGoods + receivables - liabilities
  );

  const basis: NisabBasis = inp.nisabBasis === "gold" ? "gold" : "silver";
  const basisPrice = basis === "gold" ? goldPrice : silverPrice;
  const basisGrams = basis === "gold" ? GOLD_NISAB_GRAMS : SILVER_NISAB_GRAMS;
  const nisabValue = round2(basisGrams * positive(basisPrice));
  const nisabKnown = nisabValue > 0;
  const isAboveNisab = nisabKnown && pool >= nisabValue - 1e-9;
  const isDue = isAboveNisab && pool > 0;
  const total = isDue ? round2(pool * ZAKAT_RATE) : 0;
  const shortfall =
    nisabKnown && !isAboveNisab ? round2(Math.max(0, nisabValue - pool)) : 0;
  const missingPrice =
    (goldGrams > 0 && goldPrice <= 0) || (silverGrams > 0 && silverPrice <= 0);

  return {
    lines,
    pool,
    nisabValue,
    nisabKnown,
    basis,
    isAboveNisab,
    isDue,
    total,
    shortfall,
    missingPrice,
  };
}

// ---------------------------------------------------------------------------
// زكاة الفطر
// ---------------------------------------------------------------------------

export interface FitrahResult {
  /** عدد الأفراد = عدد الأصُع */
  persons: number;
  /** الكمية بالكيلوغرام (2.176 كجم × العدد) — منزلتان */
  kg: number;
  /** الكمية بالغرامات (عدد صحيح) */
  grams: number;
}

/** حاسبة زكاة الفطر: صاع طعام عن كل نفر — صاع ≈ 2.176 كجم */
export function computeFitrah(persons: number): FitrahResult {
  const p = Number.isFinite(persons) && persons > 0 ? Math.floor(persons) : 0;
  const capped = Math.min(p, 999);
  const kg = round2(capped * SA_KG);
  const grams = Math.round(capped * SA_KG * 1000);
  return { persons: capped, kg, grams };
}

// ---------------------------------------------------------------------------
// عدّاد الحول — حساب هجري محلي (تقويم أم القرى عبر Intl، بلا أي API)
// ---------------------------------------------------------------------------

export interface HawlStatus {
  hasDate: boolean;
  /** تاريخ المرجع الزكوي (YYYY-MM-DD) */
  dateISO: string | null;
  /** نهاية الحول: نفس اليوم الهجري من العام التالي (null عند تعذر التقويم) */
  targetISO: string | null;
  /** طول الحول بالأيام: 354/355 فعليًا، أو 354 احتياطًا */
  daysTotal: number;
  /** الأيام المفضية من الحول */
  daysElapsed: number;
  /** الأيام المتبقية لحالان الحول (0 عند الحالان) */
  daysRemaining: number;
  /** هل حال الحول؟ */
  complete: boolean;
  /** التقدم 0..1 */
  progress: number;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** تحويل نص تاريخ ISO محلي (YYYY-MM-DD) إلى Date منتصف الليل المحلي */
export function parseISODate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** تحويل Date إلى نص ISO محلي (YYYY-MM-DD) */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

interface HijriParts {
  day: number;
  month: number;
  year: number;
}

/** القراءة الهجرية لتاريخ ميلادي عبر تقويم أم القرى (محليًا) */
function hijriParts(d: Date): HijriParts | null {
  try {
    const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
    const parts = fmt.formatToParts(d);
    const day = parseInt(parts.find((p) => p.type === "day")?.value || "0", 10);
    const month = parseInt(parts.find((p) => p.type === "month")?.value || "0", 10);
    const year = parseInt(parts.find((p) => p.type === "year")?.value || "0", 10);
    if (!day || !month || !year) return null;
    return { day, month, year };
  } catch {
    return null;
  }
}

/**
 * نهاية الحول: نفس اليوم والشهر الهجري من العام التالي (354 أو 355 يومًا فعلية)
 * عبر تقويم أم القرى المحلي — وإن تعذر التقويم أُرجع null (ويُعتمد 354 يومًا).
 */
export function hawlTargetDate(startISO: string): string | null {
  const start = parseISODate(startISO);
  if (!start) return null;
  const startParts = hijriParts(start);
  if (!startParts) return null;
  const probe = new Date(start.getTime());
  for (let i = 1; i <= 380; i++) {
    probe.setDate(probe.getDate() + 1);
    const h = hijriParts(probe);
    if (
      h &&
      h.year === startParts.year + 1 &&
      h.month === startParts.month &&
      h.day === startParts.day
    ) {
      return toISODate(probe);
    }
  }
  return null;
}

/** حالة الحول لتاريخ مرجع معطى (now اختياري للاختبار) */
export function computeHawl(dateISO: string | null, now: Date = new Date()): HawlStatus {
  const empty: HawlStatus = {
    hasDate: false,
    dateISO: null,
    targetISO: null,
    daysTotal: HAWL_DAYS_MIN,
    daysElapsed: 0,
    daysRemaining: HAWL_DAYS_MIN,
    complete: false,
    progress: 0,
  };
  const start = parseISODate(dateISO || "");
  if (!start) return empty;

  const targetISO = hawlTargetDate(dateISO as string);
  const target = targetISO ? parseISODate(targetISO) : null;
  const daysTotal = target
    ? Math.round((target.getTime() - start.getTime()) / 86400000)
    : HAWL_DAYS_MIN;

  const today = startOfDay(now);
  const elapsedRaw = Math.floor((today.getTime() - start.getTime()) / 86400000);
  const daysElapsed = Math.max(0, elapsedRaw);
  const daysRemaining = Math.max(0, daysTotal - daysElapsed);
  const complete = daysRemaining <= 0 && elapsedRaw >= daysTotal;
  const progress = daysTotal > 0 ? Math.min(1, Math.max(0, daysElapsed / daysTotal)) : 0;

  return {
    hasDate: true,
    dateISO: toISODate(start),
    targetISO,
    daysTotal,
    daysElapsed,
    daysRemaining,
    complete,
    progress,
  };
}

// ---------------------------------------------------------------------------
// منسّقات الأرقام (محلية، بلا شبكة)
// ---------------------------------------------------------------------------

const amountFmt = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** تنسيق مبلغ بمنزلتين: "10,000.00" */
export function formatAmount(x: number): string {
  return amountFmt.format(round2(x));
}

/** تنسيق وزن بالغرامات بثلاث منازل: "87.500" */
export function formatGrams(x: number): string {
  const g = round3(x);
  return g.toFixed(3);
}

/** تنسيق كتلة بالكيلوغرام بمنزلتين: "10.88" */
export function formatKg(x: number): string {
  return round2(x).toFixed(2);
}

// ---------------------------------------------------------------------------
// ملخص نصي قابل للنسخ
// ---------------------------------------------------------------------------

/** تاريخ عربي مقروء بأرقام لاتينية */
export function formatArabicDate(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(now);
  } catch {
    return toISODate(now);
  }
}

export function buildZakatSummary(
  res: ZakatResult,
  fitrahKg: number,
  now: Date = new Date()
): string {
  const rows: string[] = [];
  rows.push("ملخص حساب الزكاة — منصة الصادق");
  rows.push(`التاريخ: ${formatArabicDate(now)}`);
  rows.push("");
  for (const l of res.lines) {
    if (l.value === 0) continue;
    const sign = l.isDeduction ? "-" : "";
    rows.push(`${l.label}: ${sign}${formatAmount(Math.abs(l.value))} ريال`);
  }
  rows.push(`صافي المال المزكي: ${formatAmount(res.pool)} ريال`);
  if (res.nisabKnown) {
    const basisText =
      res.basis === "gold" ? "أساس الذهب — 85 جرامًا" : "أساس الفضة — 595 جرامًا";
    rows.push(`قيمة النصاب (${basisText}): ${formatAmount(res.nisabValue)} ريال`);
    if (res.isDue) {
      rows.push(`الزكاة الواجبة (2.5%): ${formatAmount(res.total)} ريال`);
    } else {
      rows.push(
        `دون النصاب — لا زكاة واجبة الآن (يفضل ${formatAmount(res.shortfall)} ريال للوصول إلى النصاب)`
      );
    }
  } else {
    rows.push("لم يُحدَّد النصاب — أدخل سعر جرام الذهب أو الفضة الحالي");
  }
  if (fitrahKg > 0) {
    rows.push(`زكاة الفطر: ${formatKg(fitrahKg)} كجم (تقدير الصاع: ${SA_KG} كجم)`);
  }
  rows.push("");
  rows.push("الحساب تقديري على سبيل الإجمال — تُرجع التفاصيل الخلافية لأهل العلم.");
  return rows.join("\n");
}
