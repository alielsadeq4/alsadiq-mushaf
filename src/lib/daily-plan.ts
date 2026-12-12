// الورد اليومي — pure plan logic (no side effects, no storage access).
// Deterministic day → plan mapping so SSR/CSR never disagree: the plan only
// depends on the passed `todayKey`, never on `Date` directly.

export type PlanKind =
  | "quran"
  | "adhkarMorning"
  | "adhkarEvening"
  | "tasbih"
  | "salawat"
  | "dua";

export interface DailyPlanItem {
  id: string;
  kind: PlanKind;
  title: string;
  /** Short motivational / explanatory line under the title. */
  subtitle?: string;
  /** Numeric goal when the item is countable (pages, tasbih counts…). */
  target?: number;
  /** Unit label for the target, e.g. "صفحات", "تسبيحة". */
  targetUnit?: string;
  /** In-app route the item points to; undefined for self-contained items (دعاء اليوم). */
  link?: string;
}

export interface RabbanaDua {
  text: string;
  /** Surah:ayah reference in Arabic, e.g. "البقرة: 201". */
  reference: string;
}

export interface DailyPlan {
  dateKey: string;
  items: DailyPlanItem[];
  dua: RabbanaDua;
}

// ---------------------------------------------------------------------------
// Targets (single source of truth — the page renders badges from these).
// Quran pages goal: no cross-team progress goal store exists in this tree yet,
// so the default lives here as an overridable constant.
// ---------------------------------------------------------------------------
export const QURAN_PAGES_TARGET = 4;
export const TASBIH_TARGET = 100;
export const SALAWAT_TARGET = 100;

// ---------------------------------------------------------------------------
// دعاء اليوم — 30 authentic Quranic duas (رَبَّنَا / رَبِّ), hand-verified
// against the mushaf order (surah:ayah). Self-contained on purpose: the
// planned `src/data/rabbana-duas.ts` dataset does not exist in this tree, and
// the feature must work fully on first run with zero missing imports.
// ---------------------------------------------------------------------------
export const RABBANA_DUAS: RabbanaDua[] = [
  { text: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", reference: "البقرة: 201" },
  { text: "رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ", reference: "البقرة: 250" },
  { text: "رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا", reference: "البقرة: 286" },
  { text: "رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا", reference: "البقرة: 286" },
  { text: "رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ", reference: "البقرة: 127" },
  { text: "رَبَّنَا وَاجْعَلْنَا مُسْلِمَيْنِ لَكَ وَمِن ذُرِّيَّتِنَا أُمَّةً مُّسْلِمَةً لَّكَ", reference: "البقرة: 128" },
  { text: "رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ", reference: "الأعراف: 23" },
  { text: "رَبَّنَا لَا تَجْعَلْنَا فِتْنَةً لِّلْقَوْمِ الظَّالِمِينَ وَنَجِّنَا بِرَحْمَتِكَ مِنَ الْقَوْمِ الْكَافِرِينَ", reference: "يونس: 85" },
  { text: "رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا", reference: "الكهف: 10" },
  { text: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً إِنَّكَ أَنتَ الْوَهَّابُ", reference: "آل عمران: 8" },
  { text: "رَبِّ هَبْ لِي مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً إِنَّكَ سَمِيعُ الدُّعَاءِ", reference: "آل عمران: 38" },
  { text: "رَبَّنَا اغْفِرْ لَنَا ذُنُوبَنَا وَإِسْرَافَنَا فِي أَمْرِنَا وَثَبِّتْ أَقْدَامَنَا", reference: "آل عمران: 147" },
  { text: "رَبَّنَا مَا خَلَقْتَ هَٰذَا بَاطِلًا سُبْحَانَكَ فَقِنَا عَذَابَ النَّارِ", reference: "آل عمران: 191" },
  { text: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي", reference: "طه: 25" },
  { text: "رَبِّ زِدْنِي عِلْمًا", reference: "طه: 114" },
  { text: "رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ", reference: "إبراهيم: 40" },
  { text: "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ", reference: "إبراهيم: 41" },
  { text: "رَبَّنَا اصْرِفْ عَنَّا عَذَابَ جَهَنَّمَ إِنَّ عَذَابَهَا كَانَ غَرَامًا", reference: "الفرقان: 65" },
  { text: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا", reference: "الفرقان: 74" },
  { text: "رَبِّ أَنزِلْنِي مُنزَلًا مُّبَارَكًا وَأَنتَ خَيْرُ الْمُنزِلِينَ", reference: "المؤمنون: 29" },
  { text: "رَبِّ اغْفِرْ وَارْحَمْ وَأَنتَ خَيْرُ الرَّاحِمِينَ", reference: "المؤمنون: 118" },
  { text: "رَبِّ لَا تَذَرْنِي فَرْدًا وَأَنتَ خَيْرُ الْوَارِثِينَ", reference: "الأنبياء: 89" },
  { text: "رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ", reference: "الشعراء: 83" },
  { text: "رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَى وَالِدَيَّ", reference: "النمل: 19" },
  { text: "رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ", reference: "القصص: 24" },
  { text: "رَبِّ نَجِّنِي مِنَ الْقَوْمِ الظَّالِمِينَ", reference: "القصص: 21" },
  { text: "رَبِّ هَبْ لِي مِنَ الصَّالِحِينَ", reference: "الصافات: 100" },
  { text: "رَبَّنَا أَتْمِمْ لَنُورَنَا وَاغْفِرْ لَنَا إِنَّكَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", reference: "التحريم: 8" },
  { text: "رَبَّنَا لَا تَجْعَلْنَا فِتْنَةً لِلَّذِينَ كَفَرُوا وَاغْفِرْ لَنَا رَبَّنَا إِنَّكَ أَنتَ الْعَزِيزُ الْحَكِيمُ", reference: "الممتحنة: 5" },
  { text: "رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِّلَّذِينَ آمَنُوا", reference: "الحشر: 10" },
];

/**
 * djb2 string hash (same family as the F11 hash): stable, tiny, uniform.
 * >>>1 keeps it unsigned-ish across engines; masked to 32 bits.
 */
export function djb2Hash(input: string): number {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h + input.charCodeAt(i)) >>> 0;
    h = h % 2147483647;
  }
  return h >>> 0;
}

/** Deterministic dua-of-the-day pick for a given date key. */
export function pickDuaOfDay(todayKey: string): RabbanaDua {
  const h = djb2Hash(todayKey);
  return RABBANA_DUAS[h % RABBANA_DUAS.length];
}

/** Local "YYYY-MM-DD" key — pure, takes a Date so callers control "today". */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parse a "YYYY-MM-DD" key back to a local Date (null on bad input). */
export function fromDateKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Static daily items — same every day; completion state is what varies. */
export const PLAN_ITEMS: DailyPlanItem[] = [
  {
    id: "quran-pages",
    kind: "quran",
    title: "الورد القرآني",
    subtitle: "تلاوة هادئة مع التدبر، ولو صفحة واحدة قبل النوم.",
    target: QURAN_PAGES_TARGET,
    targetUnit: "صفحات",
    link: "/quran",
  },
  {
    id: "adhkar-morning",
    kind: "adhkarMorning",
    title: "أذكار الصباح",
    subtitle: "حصن يومك من أول الصباح — تُقرأ بعد صلاة الفجر.",
    link: "/morning",
  },
  {
    id: "adhkar-evening",
    kind: "adhkarEvening",
    title: "أذكار المساء",
    subtitle: "خاتمة مطمئنة لليوم، قبل النوم أو بعد العصر.",
    link: "/evening",
  },
  {
    id: "tasbih-100",
    kind: "tasbih",
    title: "الهدف التسبيحي",
    subtitle: "سبحان الله والحمد لله ولا إله إلا الله والله أكبر.",
    target: TASBIH_TARGET,
    targetUnit: "تسبيحة",
    link: "/tasbih",
  },
  {
    id: "salawat-100",
    kind: "salawat",
    title: "الصلاة على النبي ﷺ",
    subtitle: "«من صلّى عليّ صلاةً صلى الله عليه بها عشرًا».",
    target: SALAWAT_TARGET,
    targetUnit: "صلاة",
    link: "/salawat",
  },
  {
    id: "dua-of-day",
    kind: "dua",
    title: "دعاء اليوم",
    subtitle: "دعاء قرآني يتغيّر كل يوم — أطل عليه وتدّبره، فالدعاء عبادة.",
    // self-contained: the dua text is rendered inline on the plan page itself
  },
];

/**
 * Build today's worship plan. Deterministic in `todayKey` so the component
 * can render it on mount without hydration mismatch.
 */
export function buildDailyPlan(todayKey: string): DailyPlan {
  return {
    dateKey: todayKey,
    items: PLAN_ITEMS,
    dua: pickDuaOfDay(todayKey),
  };
}
