// ============================================================================
// Arabic full-text search — client-safe (no DOM / Node deps)
// ============================================================================
// Normalization rules are shared with scripts/build-quran-search-index.mjs
// (the script keeps its own standalone duplicate — keep both in sync):
//   - NFD + strip combining marks (tashkeel), Quranic ornaments U+06D6-U+06ED,
//     extended marks U+08F0-U+08F3, tatweel U+0640, ornate parentheses
//   - letter unification: أ إ آ ٱ → ا ، ة → ه ، ى → ي ، ؤ → و ، ئ → ي
// ============================================================================

export interface QuranIndexAyah {
  /** Surah number (1-114) */
  s: number;
  /** Ayah number */
  a: number;
  /** Normalized searchable text */
  t: string;
  /** Original display text (with tashkeel) */
  d: string;
}

export interface QuranIndex {
  v: number;
  ayahs: QuranIndexAyah[];
}

export interface AyahSearchHit extends QuranIndexAyah {
  score: number;
}

export interface HighlightSegment {
  text: string;
  hit: boolean;
}

/** Normalize Arabic text for matching (idempotent). */
export function normalizeArabic(input: string): string {
  if (!input) return "";
  return input
    .normalize("NFD")
    // Latin combining leftovers + Arabic tashkeel U+064B-U+065F + superscript alef
    .replace(/[\u0300-\u036F\u064B-\u065F\u0670]/g, "")
    // Quranic ornaments U+06D6-U+06ED, extended marks, tatweel, ornate parens
    .replace(/[\u06D6-\u06ED\u0640\u08F0-\u08F3\uFD3E\uFD3F]/g, "")
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627") // أ إ آ ٱ → ا
    .replace(/\u0629/g, "\u0647") // ة → ه
    .replace(/\u0649/g, "\u064A") // ى → ي
    .replace(/\u0624/g, "\u0648") // ؤ → و
    .replace(/\u0626/g, "\u064A") // ئ → ي
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Split into normalized word tokens (letters/digits only, len >= 2). */
export function tokenize(input: string): string[] {
  const n = normalizeArabic(input);
  if (!n) return [];
  return n
    .split(/[^a-z0-9\u0621-\u064A]+/)
    .filter((w) => w.length >= 2);
}

/**
 * Score one ayah against the query.
 *  - substring phrase match  → 100 (+15 if the ayah opens with it, + up to 10 for early position)
 *  - all query words present → 60 (any order)
 *  - some words present      → up to ~30 (proportional)
 *  - all-words prefix bonus  → +5
 * Returns 0 when nothing matches.
 */
export function scoreAyah(query: string, ayahText: string): number {
  const q = normalizeArabic(query);
  const t = normalizeArabic(ayahText);
  if (!q || !t) return 0;

  let score = 0;
  const pos = t.indexOf(q);
  if (pos >= 0) {
    score = 100;
    if (pos === 0) score += 15; // ayah opens with the phrase
    score += Math.max(0, 10 - Math.floor(pos / 40)); // earlier match ranks higher
  }

  const qTokens = tokenize(q);
  if (qTokens.length > 0) {
    const tTokens = tokenize(t);
    const present = qTokens.filter((w) => tTokens.includes(w)).length;
    const prefix = qTokens.filter((w) => tTokens.some((tw) => tw.startsWith(w))).length;
    if (score === 0) {
      if (qTokens.length > 1 && present === qTokens.length) {
        score = 60; // all words present, any order
      } else if (present > 0) {
        score = Math.round(30 * (present / qTokens.length));
      }
    }
    if (score > 0 && prefix === qTokens.length) score += 5;
  }
  return score;
}

/** Ranked full-text search over the prebuilt index. Returns top `limit` hits. */
export function searchAyahs(
  index: QuranIndex | null,
  query: string,
  limit = 50
): AyahSearchHit[] {
  if (!index || !Array.isArray(index.ayahs) || index.ayahs.length === 0) return [];
  const q = normalizeArabic(query);
  if (q.length < 2) return [];

  const hits: AyahSearchHit[] = [];
  for (const ayah of index.ayahs) {
    const score = scoreAyah(q, ayah.t); // t is pre-normalized — idempotent
    if (score > 0) hits.push({ ...ayah, score });
  }
  hits.sort((x, y) => y.score - x.score || x.s - y.s || x.a - y.a);
  return hits.slice(0, limit);
}

/**
 * Split display text into segments where the query matches, for rendering
 * with plain <span> elements (NO dangerouslySetInnerHTML).
 * Strategy: map normalized phrase occurrences back to display words;
 * fallback to per-word token matching for all-words queries.
 */
export function highlightSegments(display: string, query: string): HighlightSegment[] {
  if (!display) return [];
  const q = normalizeArabic(query);
  if (!q) return [{ text: display, hit: false }];

  const parts = display.split(/(\s+)/); // keep original whitespace
  const isWordPart: boolean[] = [];
  const wordIndexOfPart: number[] = [];
  const normWords: string[] = [];
  parts.forEach((part, i) => {
    if (!part) {
      isWordPart[i] = false;
      wordIndexOfPart[i] = -1;
      return;
    }
    if (/^\s+$/.test(part)) {
      isWordPart[i] = false;
      wordIndexOfPart[i] = -1;
    } else {
      isWordPart[i] = true;
      wordIndexOfPart[i] = normWords.length;
      normWords.push(stripPunct(normalizeArabic(part)));
    }
  });

  const markWord = new Array<boolean>(normWords.length).fill(false);

  // 1) normalized phrase occurrences → word range mapping
  const joined = normWords.join(" ");
  if (joined.includes(q)) {
    const starts: number[] = [];
    let cursor = 0;
    for (const w of normWords) {
      starts.push(cursor);
      cursor += w.length + 1;
    }
    let from = 0;
    for (;;) {
      const idx = joined.indexOf(q, from);
      if (idx < 0) break;
      const end = idx + q.length;
      for (let i = 0; i < normWords.length; i++) {
        const wStart = starts[i];
        const wEnd = wStart + normWords[i].length;
        if (wEnd <= idx || wStart >= end) continue;
        if (normWords[i].length > 0) markWord[i] = true;
      }
      from = end;
    }
  }

  // 2) fallback: word starts with / contains any query token
  if (!markWord.some(Boolean)) {
    const qTokens = tokenize(q);
    if (qTokens.length > 0) {
      normWords.forEach((w, i) => {
        if (w && qTokens.some((tk) => w.startsWith(tk) || w.includes(tk))) markWord[i] = true;
      });
    }
  }

  if (!markWord.some(Boolean)) return [{ text: display, hit: false }];

  const segments: HighlightSegment[] = [];
  parts.forEach((part, i) => {
    if (!part) return;
    const hit = isWordPart[i] ? markWord[wordIndexOfPart[i]] : false;
    const last = segments[segments.length - 1];
    if (last && last.hit === hit) last.text += part;
    else segments.push({ text: part, hit });
  });
  return segments;
}

function stripPunct(word: string): string {
  // keep only normalized Arabic letters + latin letters/digits
  return word.replace(/[^a-z0-9\u0621-\u064A]/g, "");
}
