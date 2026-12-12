/**
 * prayer-cities.ts — مدن محفوظة لحساب المواقيت دون إنترنت.
 * الإحداثيات دقيقة بحدود ~0.05° — كافية لحساب المواقيت (فرق أقل من دقيقة عمومًا).
 * الترتيب يتبع المجموعات لتظهر في قائمة الاختيار بذلك التسلسل.
 */
export type PrayerCityGroup = "egypt" | "gulf" | "levant" | "north-africa" | "other";

export interface PrayerCity {
  id: string;
  name: string;
  lat: number;
  lng: number;
  group: PrayerCityGroup;
}

/** ترتيب المجموعات في القائمة */
export const PRAYER_CITY_GROUP_ORDER: readonly PrayerCityGroup[] = [
  "egypt",
  "gulf",
  "levant",
  "north-africa",
  "other",
];

export const PRAYER_CITY_GROUPS: Record<PrayerCityGroup, string> = {
  egypt: "مصر",
  gulf: "الخليج والجزيرة العربية",
  levant: "الشام والعراق وفلسطين",
  "north-africa": "شمال إفريقيا",
  other: "اليمن والسودان وتركيا",
};

export const PRAYER_CITIES: readonly PrayerCity[] = [
  // ————— مصر (25) —————
  { id: "cairo", name: "القاهرة", lat: 30.0444, lng: 31.2357, group: "egypt" },
  { id: "alexandria", name: "الإسكندرية", lat: 31.2001, lng: 29.9187, group: "egypt" },
  { id: "giza", name: "الجيزة", lat: 30.0131, lng: 31.2089, group: "egypt" },
  { id: "zagazig", name: "الزقازيق", lat: 30.5877, lng: 31.502, group: "egypt" },
  { id: "mansoura", name: "المنصورة", lat: 31.0409, lng: 31.3785, group: "egypt" },
  { id: "tanta", name: "طنطا", lat: 30.7865, lng: 30.9982, group: "egypt" },
  { id: "assiut", name: "أسيوط", lat: 27.181, lng: 31.1837, group: "egypt" },
  { id: "sohag", name: "سوهاج", lat: 26.5591, lng: 31.6957, group: "egypt" },
  { id: "aswan", name: "أسوان", lat: 24.0889, lng: 32.8998, group: "egypt" },
  { id: "luxor", name: "الأقصر", lat: 25.6872, lng: 32.6396, group: "egypt" },
  { id: "port-said", name: "بورسعيد", lat: 31.2653, lng: 32.3019, group: "egypt" },
  { id: "suez", name: "السويس", lat: 29.9668, lng: 32.5498, group: "egypt" },
  { id: "fayoum", name: "الفيوم", lat: 29.3084, lng: 30.8428, group: "egypt" },
  { id: "damietta", name: "دمياط", lat: 31.4165, lng: 31.8133, group: "egypt" },
  { id: "mahalla", name: "المحلة الكبرى", lat: 30.9723, lng: 31.167, group: "egypt" },
  { id: "shbin-elkom", name: "شبين الكوم", lat: 30.5618, lng: 31.0087, group: "egypt" },
  { id: "banha", name: "بنها", lat: 30.4594, lng: 31.1787, group: "egypt" },
  { id: "kafr-elshikh", name: "كفر الشيخ", lat: 31.1107, lng: 30.9388, group: "egypt" },
  { id: "hurghada", name: "الغردقة", lat: 27.2579, lng: 33.8116, group: "egypt" },
  { id: "sharm-elshikh", name: "شرم الشيخ", lat: 27.9158, lng: 34.33, group: "egypt" },
  { id: "marsa-matruh", name: "مرسى مطروح", lat: 31.3543, lng: 27.2373, group: "egypt" },
  { id: "el-gouna", name: "الجونة", lat: 27.9734, lng: 33.8896, group: "egypt" },
  { id: "minya", name: "المنيا", lat: 28.1099, lng: 30.7503, group: "egypt" },
  { id: "arish", name: "العريش", lat: 31.1249, lng: 33.7984, group: "egypt" },
  { id: "damanhur", name: "دمنهور", lat: 31.0345, lng: 30.4716, group: "egypt" },
  // ————— الخليج والجزيرة العربية (10) —————
  { id: "makkah", name: "مكة المكرمة", lat: 21.4225, lng: 39.8262, group: "gulf" },
  { id: "madinah", name: "المدينة المنورة", lat: 24.5247, lng: 39.5692, group: "gulf" },
  { id: "riyadh", name: "الرياض", lat: 24.7136, lng: 46.6753, group: "gulf" },
  { id: "jeddah", name: "جدة", lat: 21.4858, lng: 39.1925, group: "gulf" },
  { id: "dubai", name: "دبي", lat: 25.2048, lng: 55.2708, group: "gulf" },
  { id: "abu-dhabi", name: "أبوظبي", lat: 24.4539, lng: 54.3773, group: "gulf" },
  { id: "doha", name: "الدوحة", lat: 25.2854, lng: 51.531, group: "gulf" },
  { id: "kuwait-city", name: "الكويت", lat: 29.3759, lng: 47.9774, group: "gulf" },
  { id: "manama", name: "المنامة", lat: 26.2285, lng: 50.586, group: "gulf" },
  { id: "muscat", name: "مسقط", lat: 23.588, lng: 58.3829, group: "gulf" },
  // ————— الشام والعراق وفلسطين (5) —————
  { id: "amman", name: "عمّان", lat: 31.9454, lng: 35.9284, group: "levant" },
  { id: "beirut", name: "بيروت", lat: 33.8938, lng: 35.5018, group: "levant" },
  { id: "damascus", name: "دمشق", lat: 33.5138, lng: 36.2765, group: "levant" },
  { id: "baghdad", name: "بغداد", lat: 33.3152, lng: 44.3661, group: "levant" },
  { id: "al-quds", name: "القدس", lat: 31.7683, lng: 35.2137, group: "levant" },
  // ————— شمال إفريقيا (5) —————
  { id: "tunis", name: "تونس", lat: 36.8065, lng: 10.1815, group: "north-africa" },
  { id: "algiers", name: "الجزائر", lat: 36.7538, lng: 3.0588, group: "north-africa" },
  { id: "rabat", name: "الرباط", lat: 34.0209, lng: -6.8416, group: "north-africa" },
  { id: "tripoli", name: "طرابلس", lat: 32.8872, lng: 13.1913, group: "north-africa" },
  { id: "nouakchott", name: "نواكشوط", lat: 18.0735, lng: -15.9582, group: "north-africa" },
  // ————— اليمن والسودان وتركيا (3) —————
  { id: "sanaa", name: "صنعاء", lat: 15.3694, lng: 44.191, group: "other" },
  { id: "khartoum", name: "الخرطوم", lat: 15.5007, lng: 32.5599, group: "other" },
  { id: "istanbul", name: "إسطنبول", lat: 41.0082, lng: 28.9784, group: "other" },
];

/** المدينة الافتراضية عند تعذر تحديد الموقع */
export const DEFAULT_CITY_ID = "cairo";

export function getCityById(id: string | null | undefined): PrayerCity | undefined {
  if (!id) return undefined;
  return PRAYER_CITIES.find((c) => c.id === id);
}
