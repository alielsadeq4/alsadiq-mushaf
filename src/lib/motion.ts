/**
 * motion.ts — لغة الحركة الموحدة (CSS-first: بلا مكتبات، بلا زحمة).
 * القاعدة: الحركة تُرشد ولا تُلهي — كل شيء يحترم prefers-reduced-motion تلقائيًا
 * عبر الـmedia query في globals.css.
 */

/** دخول الصفحة أو القسم الرئيسي */
export const ENTER = "animate-fade-in-up";

/** دخول أسرع للعناصر الثانوية */
export const ENTER_FAST = "animate-scale-in";

/** ظهور منيم للشبكات والقوائم */
export const ENTER_POP = "animate-pop-in";

/**
 * تأخير متدرج لعناصر قائمة/شبكة — حركة "تتالي" أنيقة.
 * الاستخدام: style={staggerStyle(i)}
 */
export function staggerStyle(index: number, stepMs = 55, capMs = 440) {
  return { animationDelay: `${Math.min(index * stepMs, capMs)}ms` };
}

/**
 * أزمنة الحركة المعتمدة (للاستخدام في inline transitions عند الحاجة):
 * فورية للتفاعل، سريعة للحالة، هادئة للدخول.
 */
export const DURATION = { tap: 150, state: 250, enter: 400 } as const;

/** منحنى الارتداد الناعم المعتمد في كل النظام ("الوثبة الهادئة") */
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
