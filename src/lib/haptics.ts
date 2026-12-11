/**
 * haptics.ts — اهتزاز لطيف ومحترم لكل تفاعل ملموس.
 * يعمل فقط على الأجهزة الداعمة، ويتجاهل تفضيل reduced-motion ليس صامتًا بل هادئًا.
 */
function vibrate(pattern: number | number[]) {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* بعض المتصفحات ترفض برميًا — نتجاهل بهدوء */
  }
}

/** نقرة خفيفة — للأزرار والتبويبات */
export const hapticTap = () => vibrate(10);

/** تحديد/إتمام — للعدّ في السبحة أو إتمام ذِكر */
export const hapticTick = () => vibrate(18);

/** نجاح — إتمام هدف أو ختمة */
export const hapticSuccess = () => vibrate([30, 60, 30]);

/** تحذير/خطأ — فشل عملية */
export const hapticError = () => vibrate([20, 40, 20, 40]);
