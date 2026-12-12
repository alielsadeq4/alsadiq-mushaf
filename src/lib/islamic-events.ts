// Islamic events keyed by hijri (month, day) — umalqura, computed locally.
// Informational only: virtues of known sunnah fasts with famous hadith
// references; neutral wording, no fatwas, no sectarian framing.

export interface IslamicEvent {
  id: string;
  /** Hijri month 1..12 */
  month: number;
  /** Hijri day of month */
  day: number;
  title: string;
  note?: string;
  /** Festive occasion (both Eids, Ramadan start…) */
  celebrate?: boolean;
  /** Occasion whose fast is a known sunnah (عاشوراء، عرفة…) */
  fasting?: boolean;
}

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  {
    id: "hijri-new-year",
    month: 1,
    day: 1,
    title: "رأس السنة الهجرية",
    note: "بداية عام هجري جديد — مناسبة لمراجعة النفس وتخطيط العبادة ودعاء السنة الطيبة.",
  },
  {
    id: "tasua",
    month: 1,
    day: 9,
    title: "تاسوعاء",
    note: "يوم قبيل عاشوراء — يُستحب صيامه مرافقًا لعاشوراء إن تيسّر.",
    fasting: true,
  },
  {
    id: "ashura",
    month: 1,
    day: 10,
    title: "يوم عاشوراء",
    note: "يوم صام به النبي ﷺ وأمر بصيامه؛ فضل صيامه عظيم: «إنه يكفّر السنة الماضية» (صحيح مسلم 1134).",
    fasting: true,
  },
  {
    id: "mawlid",
    month: 3,
    day: 12,
    title: "المولد النبوي الشريف",
    note: "ذكرى مولد النبي ﷺ — تُكثَر فيها الصلاة عليه ودراسة سيرته العطرة في المجالس العلمية.",
    celebrate: true,
  },
  {
    id: "nisf-shaban",
    month: 8,
    day: 15,
    title: "ليلة النصف من شعبان",
    note: "تاريخ شائع عند عامة المسلمين — يُعلَّق فيه إعمال الأعمال الصالحة عمومًا: صلاة، قراءة، ودعاء.",
  },
  {
    id: "ramadan-start",
    month: 9,
    day: 1,
    title: "أول رمضان",
    note: "بداية شهر الصيام ونزول القرآن — فعِّل «وضع رمضان» في المنصة لتتبّع الختمة والأعمال.",
    celebrate: true,
  },
  {
    id: "laylatul-qadr",
    month: 9,
    day: 27,
    title: "ليلة القدر (تقديري)",
    note: "التقديرات تختلف — تُتحرَّى في الليالي الوترى من العشر الأواخر؛ هي «خيرٌ من ألف شهر».",
    celebrate: true,
  },
  {
    id: "eid-al-fitr",
    month: 10,
    day: 1,
    title: "عيد الفطر",
    note: "أول شوال — جزاء الواصلين بعد شهر الصيام؛ فيه تكبير الله من فتح الصلاة.",
    celebrate: true,
  },
  {
    id: "arafa",
    month: 12,
    day: 9,
    title: "يوم عرفة",
    note: "أعظم أيام الحج؛ صيامه سنة للمقيم: «يكفّر السنة الماضية والباقية» (صحيح مسلم 1162).",
    fasting: true,
  },
  {
    id: "eid-al-adha",
    month: 12,
    day: 10,
    title: "عيد الأضحى",
    note: "يوم النحر — أشرف أيام العام؛ تُشرَّق فيه أيام التشريق بالتكبير بعد الصلوات المفروضة.",
    celebrate: true,
  },
  {
    id: "tashriq",
    month: 12,
    day: 11,
    title: "أيام التشريق",
    note: "أيام ١١–١٣ ذو الحجة — أيام أكل وشرب وذكر لله، يُكبَّر فيها بعد الصلوات المفروضة.",
  },
];

/** Events falling in a hijri month, sorted by day. */
export function getIslamicEventsForMonth(month: number): IslamicEvent[] {
  return ISLAMIC_EVENTS.filter((e) => e.month === month).sort((a, b) => a.day - b.day);
}

/** Event on a specific hijri (month, day) — undefined when none. */
export function getIslamicEvent(month: number, day: number): IslamicEvent | undefined {
  return ISLAMIC_EVENTS.find((e) => e.month === month && e.day === day);
}

/** الأيام البيض — 13, 14, 15 of every hijri month (highlight rule, not an event). */
export function isWhiteDay(day: number): boolean {
  return day === 13 || day === 14 || day === 15;
}
