#!/usr/bin/env node
// ============================================================================
// build-quran-search-index.mjs — prebuilt normalized full-text search index
// ============================================================================
// Reads public/quran-text/chunk-*.json (shape: {"<surah>": [{n, key, text}]}
// with key="surah:ayah") and writes public/search/quran-index.json:
//     { v: 1, ayahs: [{ s, a, t, d }] }  sorted by (s, a)
//       s = surah number, a = ayah number,
//       t = normalized searchable text, d = original display text (tashkeel).
// STANDALONE: carries its own normalizeArabic duplicate (must stay in sync
// with src/lib/search/arabic-search.ts). Run: node scripts/build-quran-search-index.mjs
// ============================================================================
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
const SRC_DIR = join(ROOT, "public", "quran-text");
const OUT_DIR = join(ROOT, "public", "search");
const OUT_FILE = join(OUT_DIR, "quran-index.json");

// --- normalization (duplicate of src/lib/search/arabic-search.ts) -----------
function normalizeArabic(input) {
  if (!input) return "";
  return input
    .normalize("NFD")
    // Latin combining leftovers + Arabic tashkeel U+064B-U+065F + superscript alef
    .replace(/[\u0300-\u036F\u064B-\u065F\u0670]/g, "")
    // Quranic ornaments/pause marks U+06D6-U+06ED, extended marks, tatweel, ornate parens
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

// --- collect chunks ----------------------------------------------------------
let files = [];
try {
  files = readdirSync(SRC_DIR)
    .filter((f) => /^chunk-\d+\.json$/.test(f))
    .sort((x, y) => {
      const nx = Number((/(\d+)/.exec(x) || [])[1] || 0);
      const ny = Number((/(\d+)/.exec(y) || [])[1] || 0);
      return nx - ny;
    });
} catch (err) {
  console.error(`ERROR: cannot read ${SRC_DIR} — ${err && err.message}`);
  process.exit(1);
}
if (files.length === 0) {
  console.error(`ERROR: no chunk-*.json files found in ${SRC_DIR}`);
  process.exit(1);
}
console.log(`Found ${files.length} chunk file(s) in public/quran-text`);

// --- index -------------------------------------------------------------------
const ayahs = [];
const surahIds = new Set();
const seen = new Set(); // dedup "s:a" across chunks

for (const file of files) {
  let raw;
  try {
    raw = JSON.parse(readFileSync(join(SRC_DIR, file), "utf8"));
  } catch (err) {
    console.error(`ERROR: failed to parse ${file} — ${err && err.message}`);
    process.exit(1);
  }
  let count = 0;
  for (const [surahKey, list] of Object.entries(raw)) {
    const s = Number.parseInt(surahKey, 10);
    if (!Number.isFinite(s) || !Array.isArray(list)) continue;
    for (const entry of list) {
      const text = typeof entry === "string" ? entry : String((entry && entry.text) || "");
      const a =
        entry && typeof entry === "object" && Number.isFinite(entry.n)
          ? Number(entry.n)
          : Number.parseInt(String((entry && entry.key) || "").split(":")[1] || "", 10);
      if (!Number.isFinite(a) || !text.trim()) continue;
      const k = `${s}:${a}`;
      if (seen.has(k)) continue;
      seen.add(k);
      ayahs.push({ s, a, t: normalizeArabic(text), d: text.trim() });
      surahIds.add(s);
      count++;
    }
  }
  console.log(`  ${file}: ${count} ayat`);
}

ayahs.sort((x, y) => x.s - y.s || x.a - y.a);

// --- write -------------------------------------------------------------------
mkdirSync(OUT_DIR, { recursive: true });
const json = JSON.stringify({ v: 1, ayahs }); // compact — keeps size minimal
writeFileSync(OUT_FILE, json);

const bytes = statSync(OUT_FILE).size;
const first = ayahs[0];
console.log("--------------------------------------------------");
console.log(`Indexed ${ayahs.length} ayat across ${surahIds.size} surahs`);
if (first) console.log(`Sample ${first.s}:${first.a} normalized → ${first.t.slice(0, 60)}`);
console.log(`Wrote ${OUT_FILE} (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
if (ayahs.length !== 6236) {
  console.warn(`WARNING: expected 6236 ayat, got ${ayahs.length} — check chunk completeness`);
}
if (bytes > 6 * 1024 * 1024) {
  console.warn("WARNING: index exceeds the ~6MB budget — serve gzip/br or trim display text");
}
