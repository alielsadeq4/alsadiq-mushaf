/**
 * mushaf-pages.ts — دوال خالصة لخريطة صفحات المصحف الورقي المدني (604 صفحة).
 * بلا DOM وبلا تخزين — تُستخدم من السيرفر (توليد الصفحات الثابتة) ومن العميل (الفهرس).
 * البيانات في src/data/mushaf-pages.json + wrapper src/data/mushaf-pages.ts.
 */
import { MUSHAF_PAGES, type MushafPageEntry, type MushafSegment } from "@/data/mushaf-pages";

// ============================================================================
// الثوابت
// ============================================================================

/** إجمالي صفحات المصحف المدني */
export const MUSHAF_TOTAL_PAGES = 604;

/** مفتاح التخزين لآخر صفحة قرأها المستخدم */
export const MUSHAF_LAST_PAGE_KEY = "sadik:mushaf-last";

/** السور التي لا تُعرض قبلها البسملة كسطر مستقل (الفاتحة لأن آيتها الأولى بسملة، والتوبة لأنها بلا بسملة) */
export const SURAH_WITHOUT_BASMALA = new Set([1, 9]);

/** نص البسملة بالرسم العثماني (مطابق لنص chunk الآية 1:1) */
export const BASMALA_TEXT = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";

// ============================================================================
// أنواع التصميم (تمرر من صفحة السيرفر إلى جزيرة العميل — قابلة للتسلسل)
// ============================================================================

export interface MushafSegmentLayout extends MushafSegment {
  /** هل تبدأ السورة في هذه الصفحة (from === 1)؟ يُعرض عندها شريط اسم السورة */
  startsSurah: boolean;
}

export interface MushafPageLayout {
  page: number;
  prev: number | null;
  next: number | null;
  /** رقم الجزء إذا بدأ في هذه الصفحة (وسم أعلى الصفحة) */
  juzLabel: number | null;
  segments: MushafSegmentLayout[];
}

// ============================================================================
// الأرقام العربية الهندية
// ============================================================================

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/** تحويل رقم إلى أرقام عربية هندية (للعرض الورقي فقط) */
export function toArabicIndic(n: number): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

// ============================================================================
// قراءة الخريطة
// ============================================================================

/** صفحة المصحف (1..604) أو null إن كان الرقم خارج المدى */
export function getMushafPage(page: number): MushafPageEntry | null {
  if (!Number.isInteger(page) || page < 1 || page > MUSHAF_TOTAL_PAGES) return null;
  return MUSHAF_PAGES[page - 1] ?? null;
}

/** تحليل بارامتر المسار إلى رقم صفحة صالح أو null */
export function parseMushafPageParam(v: string | undefined): number | null {
  if (!v || !/^\d+$/.test(v)) return null;
  const n = parseInt(v, 10);
  return n >= 1 && n <= MUSHAF_TOTAL_PAGES ? n : null;
}

/**
 * بناء تصميم صفحة ورقية كامل (نقٍّ — يُستدعى من السيرفر أثناء التوليد الثابت
 * ويمكن استدعاؤه من العميل أيضًا).
 */
export function buildMushafPageLayout(page: number): MushafPageLayout | null {
  const entry = getMushafPage(page);
  if (!entry) return null;
  return {
    page,
    prev: page > 1 ? page - 1 : null,
    next: page < MUSHAF_TOTAL_PAGES ? page + 1 : null,
    juzLabel: entry.juz ?? null,
    segments: entry.surahs.map((s) => ({ ...s, startsSurah: s.from === 1 })),
  };
}

// ============================================================================
// الأجزاء الثلاثين (تقسيم شبكة الفهرس)
// ============================================================================

/** صفحات بدايات الأجزاء — مشتقة من وسم juz في البيانات (30 صفحة) */
export const MUSHAF_JUZ_START_PAGES: number[] = MUSHAF_PAGES.filter((p) => p.juz).map(
  (p) => p.page
);

/** الجزء الذي تقع فيه الصفحة (1..30) — تقسيم كامل غير متداخل للصفحات الـ604 */
export function juzOfPage(page: number): number {
  let juz = 1;
  for (let i = 0; i < MUSHAF_JUZ_START_PAGES.length; i++) {
    if (page >= MUSHAF_JUZ_START_PAGES[i]) juz = i + 1;
    else break;
  }
  return juz;
}

/** مدى صفحات الجزء [البداية، النهاية] شاملًا */
export function juzPageRange(juz: number): [number, number] {
  const idx = Math.min(30, Math.max(1, Math.floor(juz))) - 1;
  const start = MUSHAF_JUZ_START_PAGES[idx];
  const end = idx + 1 < MUSHAF_JUZ_START_PAGES.length ? MUSHAF_JUZ_START_PAGES[idx + 1] - 1 : MUSHAF_TOTAL_PAGES;
  return [start, end];
}

// ============================================================================
// بدايات السور
// ============================================================================

export interface MushafSurahStart {
  surahId: number;
  /** الصفحة التي تبدأ فيها السورة (آيتها الأولى 1) */
  page: number;
}

let surahStartsCache: MushafSurahStart[] | null = null;

/** صفحة بداية كل سورة من السور الـ114 (مشتقة مرة واحدة من الخريطة) */
export function getMushafSurahStarts(): MushafSurahStart[] {
  if (surahStartsCache) return surahStartsCache;
  const starts: MushafSurahStart[] = [];
  for (const entry of MUSHAF_PAGES) {
    for (const seg of entry.surahs) {
      if (seg.from === 1) starts.push({ surahId: seg.surahId, page: entry.page });
    }
  }
  starts.sort((a, b) => a.surahId - b.surahId);
  surahStartsCache = starts;
  return starts;
}

/** الصفحة التي تحتوي آية معينة (سورة، آية) أو null */
export function findPageOfAyah(surahId: number, ayah: number): number | null {
  for (const entry of MUSHAF_PAGES) {
    for (const seg of entry.surahs) {
      if (seg.surahId === surahId && ayah >= seg.from && ayah <= seg.to) return entry.page;
    }
  }
  return null;
}

// ============================================================================
// الربط بالختمة (نفس منطق src/lib/storage/progress.ts — فهارس 0..603)
// ============================================================================

/**
 * الصفحة التالية غير المكتملة في الختمة: أول فهرس 0..603 غير موجود في قائمة
 * الصفحات المنجزة → رقم الصفحة (فهرس + 1). إن اكتملت الـ604 كلها تبدأ من 1 مجددًا.
 */
export function nextKhatmahPage(donePageIndices: number[]): number {
  const done = new Set(donePageIndices);
  for (let i = 0; i < MUSHAF_TOTAL_PAGES; i++) {
    if (!done.has(i)) return i + 1;
  }
  return 1;
}
