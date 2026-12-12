/**
 * tasbih-engine.ts — منطق السبحة الخالص: أنواع، ثوابت، ودوال نقية بلا React
 * ولا DOM ولا تخزين. قابلة للاختبار بالكامل، والواجهة والخزن طبقتان منفصلتان.
 *
 * مبدأ العدّ: كل ذكر له عقدة { count, lifetime, lastDate } —
 * «count» عدد اليوم الحالي (يُصفَّر تلقائيًا عند تغيّر التاريخ)، و«lifetime»
 * إجمالي ما سبق منذ أول استخدام. إتمام الهدف يُصفّر «count» لبدء دورة جديدة.
 */

/** ذكر واحد — من الثوابت المأثورة أو من إضافة المستخدم */
export interface DhikrItem {
  id: string;
  /** الاسم القصير المعروض في الشبس */
  label: string;
  /** نص الذكر الكامل (بالتشكيل في الثوابت) */
  text: string;
  /** الهدف المقترح — undefined أو 0 = عدّ حر بلا هدف */
  target?: number;
  createdAt: number;
  /** أُنشئ بواسطة المستخدم (قابل للتعديل والحذف) */
  isCustom?: boolean;
  /** مصدر الذكر إن ورد في السنة */
  source?: string;
}

/** عقدة العدّ لذكر واحد كما تُخزَّن */
export interface DhikrCounts {
  /** عدّ الجلسة/اليوم الحالي */
  count: number;
  /** إجمالي العدّ منذ الأزل */
  lifetime: number;
  /** مفتاح تاريخ آخر عدّ (todayKey) — لتحويل العدّ اليومي */
  lastDate: string;
}

/** هدف مكتمل — سجلّ في تاريخ الإنجازات */
export interface CompletedTarget {
  dhikrId: string;
  /** مفتاح تاريخ الإتمام (todayKey) */
  date: string;
  target: number;
  completedAt: number;
}

/** ناتج نقرة واحدة */
export interface TapOutcome {
  counts: DhikrCounts;
  /** اكتمل الهدف في هذه النقرة (يُصفَّر العدّ لبدء دورة جديدة) */
  completed: boolean;
}

/** سقف سجلّ الأهداف المكتملة المحفوظ */
export const MAX_COMPLETED_HISTORY = 50;

/** أقصى طول لنص ذكر مخصص */
export const MAX_CUSTOM_TEXT_LENGTH = 120;

/* ------------------------------------------------------------------ */
/* الثوابت — أذكار مأثورة فقط، بلا أي نصوص مُختلَقة                     */
/* ------------------------------------------------------------------ */

export const DEFAULT_PRESETS: DhikrItem[] = [
  {
    id: "subhan",
    label: "سبحان الله",
    text: "سُبْحَانَ اللَّهِ",
    target: 33,
    createdAt: 0,
    source: "من أذكار بعد الصلاة — البخاري ومسلم",
  },
  {
    id: "hamd",
    label: "الحمد لله",
    text: "الْحَمْدُ لِلَّهِ",
    target: 33,
    createdAt: 0,
  },
  {
    id: "akbar",
    label: "الله أكبر",
    text: "اللَّهُ أَكْبَرُ",
    target: 34,
    createdAt: 0,
  },
  {
    id: "tahlil",
    label: "لا إله إلا الله",
    text: "لَا إِلَهَ إِلَّا اللَّهُ",
    target: 100,
    createdAt: 0,
    source: "متفق عليه — البخاري ومسلم",
  },
  {
    id: "istighfar",
    label: "أستغفر الله",
    text: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
    target: 100,
    createdAt: 0,
  },
  {
    id: "subhan-wa-hamd",
    label: "سبحان الله وبحمده",
    text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    target: 100,
    createdAt: 0,
    source: "من قالها في يوم مائة مرة — البخاري",
  },
  {
    id: "hawla",
    label: "لا حول ولا قوة إلا بالله",
    text: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    target: 100,
    createdAt: 0,
    source: "كنز من كنوز الجنة — البخاري ومسلم",
  },
  {
    id: "tahlil-tawhid",
    label: "لا إله إلا الله وحده لا شريك له",
    text: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    target: 100,
    createdAt: 0,
    source: "كانت له عدل عشر رقاب — البخاري ومسلم",
  },
  {
    id: "salawat",
    label: "الصلاة على النبي",
    text: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّد",
    target: 100,
    createdAt: 0,
    source: "رواه مسلم",
  },
  {
    id: "free",
    label: "عدّاد حر",
    text: "اذكر الله كما تحب",
    createdAt: 0,
  },
];

/* ------------------------------------------------------------------ */
/* التاريخ                                                             */
/* ------------------------------------------------------------------ */

/**
 * مفتاح اليوم بصيغة YYYY-MM-DD بحسب التوقيت المحلي (لا UTC) —
 * هذا مفتاح «عدّ اليوم» في كل الحسابات والتخزين.
 */
export function todayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** تنسيق مفتاح تاريخ (YYYY-MM-DD) عربيًا: «5 ديسمبر» — آمن ضد انزياح المنطقة الزمنية */
export function formatDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y || 1970, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString("ar-EG", { day: "numeric", month: "long" });
}

/* ------------------------------------------------------------------ */
/* توليد المعرّفات والتحقق                                             */
/* ------------------------------------------------------------------ */

/** معرّف قصير فريد لذكر مخصص: تجريد النص + طابع زمني بأس 36 */
export function makeDhikrId(text: string, now: number): string {
  const slug = text
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .slice(0, 24);
  return `c-${slug || "dhikr"}-${now.toString(36)}`;
}

export interface DhikrValidation {
  ok: boolean;
  error?: string;
  text?: string;
  target?: number;
}

/** التحقق من إدخال ذكر مخصص: نص 1..120 حرفًا وهدف 0..100000 (فارغ = بلا هدف) */
export function validateDhikrInput(rawText: string, rawTarget: string | number): DhikrValidation {
  const text = rawText.trim().replace(/\s+/g, " ");
  if (!text) return { ok: false, error: "اكتب نص الذكر أولًا" };
  if (text.length > MAX_CUSTOM_TEXT_LENGTH) {
    return { ok: false, error: `النص طويل — الحد ${MAX_CUSTOM_TEXT_LENGTH} حرفًا` };
  }
  const parsed = typeof rawTarget === "number" ? rawTarget : Number.parseInt(rawTarget, 10);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return { ok: true, text, target: undefined };
  }
  if (parsed < 0 || parsed > 100000) {
    return { ok: false, error: "الهدف يجب أن يكون بين 0 و 100000" };
  }
  return { ok: true, text, target: parsed > 0 ? parsed : undefined };
}

/* ------------------------------------------------------------------ */
/* عمليات العدّ النقية                                                 */
/* ------------------------------------------------------------------ */

/** عقدة عدّ فارغة لليوم الحالي */
export function emptyCounts(today: string): DhikrCounts {
  return { count: 0, lifetime: 0, lastDate: today };
}

/** تنقية عقدة عدّ قادمة من التخزين — حماية من البيانات الناقصة أو التالفة */
export function sanitizeCounts(counts: DhikrCounts | undefined, today: string): DhikrCounts {
  if (!counts || typeof counts !== "object") return emptyCounts(today);
  return {
    count: Number.isFinite(counts.count) ? counts.count : 0,
    lifetime: Number.isFinite(counts.lifetime) ? counts.lifetime : 0,
    lastDate: typeof counts.lastDate === "string" ? counts.lastDate : today,
  };
}

/** عدد اليوم لذكر واحد — صفر إن كانت آخر جلسة في يوم سابق */
export function dailyCountOf(counts: DhikrCounts | undefined, today: string): number {
  const safe = sanitizeCounts(counts, today);
  return safe.lastDate === today ? safe.count : 0;
}

/** مجموع عدّ اليوم لكل الأذكار */
export function sumDaily(counts: Record<string, DhikrCounts>, today: string): number {
  let total = 0;
  for (const key of Object.keys(counts)) {
    total += dailyCountOf(counts[key], today);
  }
  return total;
}

/** المجموع الكلي لكل الأذكار (حصيلة العمر) */
export function sumLifetime(counts: Record<string, DhikrCounts>): number {
  let total = 0;
  for (const key of Object.keys(counts)) {
    total += sanitizeCounts(counts[key], todayKey()).lifetime;
  }
  return total;
}

/** هل وصل العدّ إلى الهدف؟ */
export function isTargetReached(count: number, target?: number): boolean {
  return typeof target === "number" && target > 0 && count >= target;
}

/** نسبة التقدم 0..1 — صفر إذا لم يُحدَّد هدف */
export function computeProgress(count: number, target?: number): number {
  if (!target || target <= 0) return 0;
  return Math.min(1, Math.max(0, count / target));
}

/**
 * نقرة واحدة: تجاوز اليوم يُصفّر عدد اليوم، ثم الزيادة، ثم إتمام الهدف
 * يُرجع completed=true ويُصفّر العدّ لبدء دورة جديدة. نقية تمامًا.
 */
export function applyTap(counts: DhikrCounts | undefined, today: string, target?: number): TapOutcome {
  const base = sanitizeCounts(counts, today);
  const isNewDay = base.lastDate !== today;
  const startCount = isNewDay ? 0 : base.count;
  const next = startCount + 1;
  const completed = isTargetReached(next, target);
  return {
    completed,
    counts: {
      count: completed ? 0 : next,
      lifetime: base.lifetime + 1,
      lastDate: today,
    },
  };
}

/** تراجع نقرة واحدة — عدّ اليوم والإجمالي معًا، بلا أرقام سالبة */
export function applyUndo(counts: DhikrCounts | undefined, today: string): DhikrCounts {
  const base = sanitizeCounts(counts, today);
  const isNewDay = base.lastDate !== today;
  return {
    count: isNewDay ? 0 : Math.max(0, base.count - 1),
    lifetime: Math.max(0, base.lifetime - 1),
    lastDate: today,
  };
}

/** سجلّ هدف مكتمل جديد */
export function makeCompletedTarget(dhikrId: string, date: string, target: number, now: number): CompletedTarget {
  return { dhikrId, date, target, completedAt: now };
}

/** إضافة سجلّ إلى التاريخ مع الحفاظ على السقف — يعيد قائمة جديدة */
export function pushCompletedTarget(
  history: CompletedTarget[],
  entry: CompletedTarget,
  max = MAX_COMPLETED_HISTORY
): CompletedTarget[] {
  return [entry, ...history].slice(0, max);
}

/* ------------------------------------------------------------------ */
/* البحث والتنسيق                                                      */
/* ------------------------------------------------------------------ */

/** إيجاد ذكر بمعرّفه بين الثوابت ثم الأذكار المخصصة */
export function getDhikrById(id: string, custom: DhikrItem[] = []): DhikrItem | undefined {
  return DEFAULT_PRESETS.find((d) => d.id === id) ?? custom.find((d) => d.id === id);
}

/** تنسيق رقم بالأرقام العربية للعرض */
export function formatArabicNumber(n: number): string {
  return n.toLocaleString("ar-EG");
}
