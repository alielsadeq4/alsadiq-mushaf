// Hijri date utilities — computed locally via Intl (islamic-umalqura calendar).
// No external API needed — works offline and forever.

export interface HijriInfo {
  day: number;
  month: number;
  monthName: string;
  year: number;
}

const HIJRI_MONTH_NAMES = [
  "محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
  "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
];

const RAMADAN = 9;

function makeFormatter(): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
}

function readParts(date: Date, fmt: Intl.DateTimeFormat): HijriInfo | null {
  try {
    const parts = fmt.formatToParts(date);
    const day = parseInt(parts.find((p) => p.type === "day")?.value || "0", 10);
    const month = parseInt(parts.find((p) => p.type === "month")?.value || "0", 10);
    const year = parseInt(parts.find((p) => p.type === "year")?.value || "0", 10);
    if (!day || !month || !year) return null;
    return { day, month, monthName: HIJRI_MONTH_NAMES[month - 1] || "", year };
  } catch {
    return null;
  }
}

/**
 * Defensive check: some engines silently fall back to the Gregorian calendar
 * when the umalqura calendar is unknown — detect that once and gate the
 * month-grid helpers on it (2024-01-01 CE is mid-Jumada II 1445 AH).
 */
function umalquraReliable(): boolean {
  try {
    const h = readParts(new Date(2024, 0, 1), makeFormatter());
    return !!h && h.year >= 1444 && h.year <= 1446 && h.month >= 1 && h.month <= 12;
  } catch {
    return false;
  }
}

/** Whether the engine can compute islamic-umalqura locally (not a gregorian fallback). */
export function isUmalquraSupported(): boolean {
  return umalquraReliable();
}

/** Current hijri date (umalqura). */
export function getHijriInfo(): HijriInfo | null {
  try {
    return readParts(new Date(), makeFormatter());
  } catch {
    return null;
  }
}

/** Today's hijri date as { year, month, day, monthName } — umalqura, computed locally. */
export function hijriToday(): HijriInfo | null {
  return getHijriInfo();
}

/** umalqura parts for an arbitrary gregorian date. */
export function gregorianToHijri(date: Date): HijriInfo | null {
  try {
    return readParts(date, makeFormatter());
  } catch {
    return null;
  }
}

/** Hijri month name by number (1..12), e.g. hijriMonthName(9) === "رمضان". */
export function hijriMonthName(month: number): string {
  return HIJRI_MONTH_NAMES[month - 1] || "";
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Same gregorian calendar day? */
function sameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * Locate the gregorian date of 1/{month}/{year} AH (umalqura).
 * 1 Muharram 1 AH ≈ 19 July 622 CE; mean hijri year ≈ 354.367 days.
 * Linear estimate refined by scanning ±16 days; fallback walks from today.
 */
function locateHijriMonthStart(year: number, month: number): Date | null {
  if (month < 1 || month > 12 || year < 1) return null;
  const meanDays = Math.round((year - 1) * 354.367068 + (month - 1) * 29.530589);
  const estimate = addDays(new Date(622, 6, 19), meanDays);
  for (let offset = -16; offset <= 16; offset++) {
    const d = addDays(estimate, offset);
    const h = gregorianToHijri(d);
    if (h && h.year === year && h.month === month && h.day === 1) return d;
  }
  // Fallback: walk from today toward the target month (up to ~±2.2 years).
  const today = startOfLocalDay(new Date());
  const th = gregorianToHijri(today);
  if (th) {
    const delta = (year - th.year) * 12 + (month - th.month);
    const step = delta >= 0 ? 1 : -1;
    let probe = today;
    for (let i = 0; i < 800; i++) {
      probe = addDays(probe, step);
      const h = gregorianToHijri(probe);
      if (!h) continue;
      if (h.year === year && h.month === month && h.day === 1) return probe;
    }
  }
  return null;
}

export interface HijriGridCell {
  /** Local-midnight gregorian date of that hijri day. */
  gregorianDate: Date;
  /** Hijri day of month (1..29/30). */
  hDay: number;
  /** Whether this cell is today's gregorian date. */
  isToday: boolean;
}

/**
 * Grid of the umalqura month {year, month}: one cell per hijri day, derived by
 * walking gregorian days whose umalqura (year, month) matches. Month lengths
 * vary 29/30 — returns [] when the calendar is unsupported or out of range.
 */
export function hijriMonthGrid(year: number, month: number): HijriGridCell[] {
  if (!umalquraReliable()) return [];
  const start = locateHijriMonthStart(year, month);
  if (!start) return [];
  const today = startOfLocalDay(new Date());
  const cells: HijriGridCell[] = [];
  const probe = new Date(start);
  for (let i = 0; i < 31; i++) {
    const h = gregorianToHijri(probe);
    if (!h || h.year !== year || h.month !== month) break;
    cells.push({
      gregorianDate: new Date(probe),
      hDay: h.day,
      isToday: sameLocalDay(probe, today),
    });
    probe.setDate(probe.getDate() + 1);
  }
  return cells;
}

/** Length of a hijri month (29 or 30) — null when undeterminable. */
export function hijriMonthLength(year: number, month: number): number | null {
  const grid = hijriMonthGrid(year, month);
  return grid.length ? grid.length : null;
}

export interface RamadanStatus {
  isRamadan: boolean;
  /** 1..29/30 during Ramadan; 0 otherwise */
  ramadanDay: number;
  /** Days until next Ramadan starts (0 during Ramadan) */
  daysUntilRamadan: number;
  /** Approximate remaining days of Ramadan (null when unknown/off-season) */
  ramadanDaysRemaining: number | null;
  hijri: HijriInfo | null;
}

/**
 * Ramadan status for today. Iterates up to 400 days ahead to locate the next
 * Ramadan 1 (runs once on mount — cheap enough on-device).
 */
export function getRamadanStatus(): RamadanStatus {
  const today = getHijriInfo();
  const base: RamadanStatus = {
    isRamadan: false,
    ramadanDay: 0,
    daysUntilRamadan: 0,
    ramadanDaysRemaining: null,
    hijri: today,
  };
  if (!today) return base;

  if (today.month === RAMADAN) {
    // Remaining days: find Ramadan 1 of next year — iterate forward
    let fmt: Intl.DateTimeFormat;
    try {
      fmt = makeFormatter();
    } catch {
      return { ...base, isRamadan: true, ramadanDay: today.day };
    }
    const probe = new Date();
    let daysRemaining: number | null = null;
    for (let i = 1; i <= 60; i++) {
      probe.setDate(probe.getDate() + 1);
      const h = readParts(probe, fmt);
      if (!h) continue;
      if (h.month === RAMADAN) {
        // still in Ramadan
        continue;
      } else {
        // We passed the last day — days remaining = i - 1 from today
        daysRemaining = i - 1;
        break;
      }
    }
    return {
      isRamadan: true,
      ramadanDay: today.day,
      daysUntilRamadan: 0,
      ramadanDaysRemaining: daysRemaining,
      hijri: today,
    };
  }

  // Off-season: find next Ramadan 1
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = makeFormatter();
  } catch {
    return base;
  }
  const probe = new Date();
  for (let i = 1; i <= 400; i++) {
    probe.setDate(probe.getDate() + 1);
    const h = readParts(probe, fmt);
    if (!h) continue;
    if (h.month === RAMADAN && h.day === 1) {
      return { ...base, daysUntilRamadan: i, hijri: today };
    }
  }
  return base;
}

/** Formatted hijri date string, e.g. "١٢ رمضان ١٤٤٧ هـ" (Arabic-Indic optional). */
export function formatHijri(h: HijriInfo | null): string {
  if (!h) return "";
  return `${h.day} ${h.monthName} ${h.year} هـ`;
}
