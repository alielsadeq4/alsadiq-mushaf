/**
 * qibla.ts — اتجاه القبلة والمسافة إلى مكة المكرمة.
 * الحساب الفلكي عبر حزمة adhan (MIT) — يعمل أوفلاين بلا إنترنت نهائيًا.
 */
import { Coordinates, Qibla } from "adhan";

/** إحداثيات الكعبة المشرفة */
export const KAABA = { lat: 21.4224779, lng: 39.8258709 } as const;

/**
 * زاوية القبلة بالدرجات من الشمال الحقيقي (0-360، مع عقارب الساعة).
 * مثال: القاهرة ≈ 136.1°
 */
export function qiblaBearing(lat: number, lng: number): number {
  const q = Qibla(new Coordinates(lat, lng)) as unknown as number;
  return q;
}

/** المسافة إلى مكة المكرمة بالكيلومترات (Haversine) */
export function distanceToMakkahKm(lat: number, lng: number): number {
  const R = 6371; // نصف قطر الأرض كم
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(KAABA.lat - lat);
  const dLng = toRad(KAABA.lng - lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat)) * Math.cos(toRad(KAABA.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/**
 * أصغر فرق زاوي بين اتجاهين (0-180) — لتحديد مدى "الاستقامة" نحو القبلة
 * وتلوين مؤشر البوصلة أخضر عند الاستقامة.
 */
export function angleDelta(a: number, b: number): number {
  const d = Math.abs(((a - b + 540) % 360) - 180);
  return 180 - d < 0 ? 180 - d : Math.abs(d);
}
