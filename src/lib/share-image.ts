// مشاركة الآية كصورة — رسم بطاقة الآية على Canvas (1080×1350) ثم تصديرها PNG.
// لا صور خارجية إطلاقًا: كل الزخارف (شعاع ذهبي، شبكة معينات، الإطار المزدوج)
// مرسومة برمجيًا بألوان توكنز العلامة الثابتة.

export interface AyahImageOptions {
  text: string;
  surahName: string;
  ayahNumber: number;
  theme: "light" | "dark";
}

// توكنز العلامة (مطابقة لقيم globals.css المعلنة)
const GOLD = "#C9A15A";
const GOLD_LIGHT = "#E3C888";
const CREAM = "#F5EFE6";
const CHARCOAL = "#0E0E12";
const BURGUNDY = "#6B0F1A";
const GRADIENT_MID = "#8b2f3d"; // نقطة منتصف .gradient-brand
const INK = "#1A1418";

const W = 1080;
const H = 1350;
const TEXT_AREA_TOP = 210;
const TEXT_AREA_BOTTOM = 1150;
const TEXT_MAX_WIDTH = 820;
const MAX_LINES = 12;

type Ctx = CanvasRenderingContext2D & { direction?: CanvasDirection };

interface Palette {
  bg: string;
  glow: string;
  lattice: string;
  frame: string;
  frameInner: string;
  ink: string;
  header: string;
  ornament: string;
}

const PALETTES: Record<"light" | "dark", Palette> = {
  light: {
    bg: CREAM,
    glow: "rgba(201, 161, 90, 0.14)",
    lattice: "rgba(201, 161, 90, 0.08)",
    frame: GOLD,
    frameInner: "rgba(201, 161, 90, 0.55)",
    ink: INK,
    header: "#A98236",
    ornament: GOLD,
  },
  dark: {
    bg: CHARCOAL,
    glow: "rgba(201, 161, 90, 0.10)",
    lattice: "rgba(201, 161, 90, 0.07)",
    frame: GOLD,
    frameInner: "rgba(201, 161, 90, 0.5)",
    ink: CREAM,
    header: GOLD_LIGHT,
    ornament: GOLD,
  },
};

// ---------- حل الخط المحمّل عبر next/font ----------
// نبني span مخفيًا بالفئة "quran-text" ليورث عائلة next/font المحمّلة
// (--font-quran) ثم نقرأ computed fontFamily ونستخدمها في ctx.font.

let quranFamilyCache: string | null = null;
let sansFamilyCache: string | null = null;

function probeFontFamily(className: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const span = document.createElement("span");
  span.className = className;
  span.textContent = "أ";
  span.setAttribute("aria-hidden", "true");
  span.style.cssText =
    "position:absolute;top:0;inset-inline-start:0;opacity:0;pointer-events:none;line-height:0;";
  document.body.appendChild(span);
  let family = "";
  try {
    family = getComputedStyle(span).fontFamily || "";
  } catch {
    family = "";
  } finally {
    span.remove();
  }
  return family.trim() || fallback;
}

export async function resolveCardFonts(): Promise<{ quran: string; sans: string }> {
  const quranFallback = '"Amiri", "Scheherazade New", serif';
  const sansFallback = '"Cairo", sans-serif';
  if (typeof document === "undefined") {
    return { quran: quranFallback, sans: sansFallback };
  }
  try {
    await document.fonts.ready;
  } catch {
    // ignore — نكمل بالقيم الاحتياطية
  }
  if (!quranFamilyCache) quranFamilyCache = probeFontFamily("quran-text", quranFallback);
  if (!sansFamilyCache) sansFamilyCache = probeFontFamily("font-sans", sansFallback);
  return { quran: quranFamilyCache, sans: sansFamilyCache };
}

// ---------- لفّ النص RTL يدويًا ----------
// نقيس كل كلمة بـ measureText ونجمّع السطر بالترتيب المنطقي؛ محرك bidi
// في Canvas يرسم تسلسل الكلمات العربية من اليمين إلى اليسار تلقائيًا.

function wrapRtl(ctx: Ctx, words: string[], maxWidth: number): string[] {
  const lines: string[] = [];
  let current: string[] = [];
  let currentWidth = 0;
  const spaceWidth = ctx.measureText(" ").width;
  for (const word of words) {
    if (!word) continue;
    const wordWidth = ctx.measureText(word).width;
    const nextWidth = current.length === 0 ? wordWidth : currentWidth + spaceWidth + wordWidth;
    if (current.length > 0 && nextWidth > maxWidth) {
      lines.push(current.join(" "));
      current = [word];
      currentWidth = wordWidth;
    } else {
      current.push(word);
      currentWidth = nextWidth;
    }
  }
  if (current.length > 0) lines.push(current.join(" "));
  return lines;
}

// ---------- زخارف ----------
function drawDiamond(ctx: Ctx, cx: number, cy: number, r: number, fill: string): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function roundRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx: Ctx, p: Palette): void {
  // الخلفية الأساسية
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  // شعاع ذهبي ناعم في منتصف البطاقة
  const glow = ctx.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H * 0.42, 620);
  glow.addColorStop(0, p.glow);
  glow.addColorStop(1, "rgba(201, 161, 90, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // شبكة معينات دقيقة: خطوط قطرية متقاطعة بزوايا ±45° بألفا منخفض جدًا
  ctx.save();
  ctx.strokeStyle = p.lattice;
  ctx.lineWidth = 1;
  const step = 56;
  ctx.beginPath();
  for (let d = -H; d < W + H; d += step) {
    // اتجاه \ 
    ctx.moveTo(d, 0);
    ctx.lineTo(d + H, H);
    // اتجاه /
    ctx.moveTo(W - d, 0);
    ctx.lineTo(W - d - H, H);
  }
  ctx.stroke();
  ctx.restore();
}

function drawFrame(ctx: Ctx, p: Palette): void {
  // الإطار المزدوج الذهبي
  ctx.save();
  ctx.strokeStyle = p.frame;
  ctx.lineWidth = 3;
  roundRect(ctx, 36, 36, W - 72, H - 72, 28);
  ctx.stroke();

  ctx.strokeStyle = p.frameInner;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 54, 54, W - 108, H - 108, 20);
  ctx.stroke();

  // معينات الزوايا الأربع مع نقطة داخلية
  const corners: Array<[number, number]> = [
    [36, 36],
    [W - 36, 36],
    [36, H - 36],
    [W - 36, H - 36],
  ];
  for (const [cx, cy] of corners) {
    drawDiamond(ctx, cx, cy, 11, p.ornament);
    drawDiamond(ctx, cx, cy, 4, p.bg);
  }
  ctx.restore();
}

function drawHeader(ctx: Ctx, p: Palette, sans: string, surahName: string): void {
  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = p.header;
  ctx.font = `700 42px ${sans}`;
  ctx.fillText(`سورة ${surahName}`, W / 2, 132);

  // فاصل زخرفي: خط شعري + معين مركزي
  ctx.strokeStyle = p.ornament;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(340, 184);
  ctx.lineTo(W / 2 - 26, 184);
  ctx.moveTo(W / 2 + 26, 184);
  ctx.lineTo(740, 184);
  ctx.stroke();
  ctx.globalAlpha = 1;
  drawDiamond(ctx, W / 2, 184, 9, p.ornament);
  ctx.restore();
}

function drawAyahText(
  ctx: Ctx,
  p: Palette,
  quran: string,
  words: string[]
): void {
  const sizes = [64, 60, 56, 52, 48];
  let size = sizes[sizes.length - 1];
  let lines: string[] = [];

  for (const candidate of sizes) {
    ctx.font = `400 ${candidate}px ${quran}`;
    const wrapped = wrapRtl(ctx, words, TEXT_MAX_WIDTH);
    const lineHeight = candidate * 1.85;
    if (wrapped.length <= MAX_LINES && wrapped.length * lineHeight <= TEXT_AREA_BOTTOM - TEXT_AREA_TOP) {
      size = candidate;
      lines = wrapped;
      break;
    }
    size = candidate;
    lines = wrapped;
  }

  // أمان نهائي: لا نتجاوز MAX_LINES أبدًا
  if (lines.length > MAX_LINES) {
    lines = lines.slice(0, MAX_LINES);
    lines[MAX_LINES - 1] = `${lines[MAX_LINES - 1]} …`;
  }

  const lineHeight = size * 1.85;
  const blockHeight = lines.length * lineHeight;
  const startY = TEXT_AREA_TOP + (TEXT_AREA_BOTTOM - TEXT_AREA_TOP - blockHeight) / 2;

  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = p.ink;
  ctx.font = `400 ${size}px ${quran}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, startY + i * lineHeight + lineHeight / 2);
  });
  ctx.restore();
}

function drawFooter(
  ctx: Ctx,
  sans: string,
  surahName: string,
  ayahNumber: number
): void {
  // شريط التذييل بتدرج العلامة
  const bandY = 1180;
  const bandH = 116;
  const gradient = ctx.createLinearGradient(0, bandY, W, bandY + bandH);
  gradient.addColorStop(0, BURGUNDY);
  gradient.addColorStop(0.45, GRADIENT_MID);
  gradient.addColorStop(1, GOLD);
  ctx.save();
  ctx.fillStyle = gradient;
  roundRect(ctx, 54, bandY, W - 108, bandH, 16);
  ctx.fill();

  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = CREAM;
  ctx.font = `700 34px ${sans}`;
  ctx.fillText("الصادق — منصة الاستماع الإسلامي", W / 2, bandY + 42);

  ctx.fillStyle = GOLD_LIGHT;
  ctx.font = `600 28px ${sans}`;
  ctx.fillText(`سورة ${surahName} • الآية ${ayahNumber}`, W / 2, bandY + 86);
  ctx.restore();
}

/** يرسم بطاقة الآية كاملة على canvas المعطى (1080×1350). */
export async function drawAyahCard(
  canvas: HTMLCanvasElement,
  options: AyahImageOptions
): Promise<void> {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("تعذر تجهيز لوحة الرسم — حاول مرة أخرى");
  }
  const c = ctx as Ctx;
  c.clearRect(0, 0, W, H);

  const { quran, sans } = await resolveCardFonts();
  const p = PALETTES[options.theme];
  const words = options.text.trim().split(/\s+/).filter(Boolean);

  drawBackground(c, p);
  drawFrame(c, p);
  drawHeader(c, p, sans, options.surahName);
  drawAyahText(c, p, quran, words);
  drawFooter(c, sans, options.surahName, options.ayahNumber);
}

/** يرسم البطاقة ويعيدها كـ Blob بصيغة PNG (جودة 0.92). */
export async function renderAyahImage(options: AyahImageOptions): Promise<Blob> {
  if (typeof document === "undefined") {
    throw new Error("المشاركة كصورة تعمل داخل المتصفح فقط");
  }
  const canvas = document.createElement("canvas");
  await drawAyahCard(canvas, options);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png", 0.92);
  });
  if (!blob) {
    throw new Error("تعذر إنشاء صورة الآية — حاول مرة أخرى");
  }
  return blob;
}
