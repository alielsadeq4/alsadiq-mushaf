"use client";

import { useEffect, useMemo, useState } from "react";
import { Compass, Crosshair, MapPin, Navigation, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { SectionTitle } from "@/components/ui/section-title";
import { StatChip } from "@/components/ui/stat-chip";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QiblaCompass } from "@/components/qibla/qibla-compass";
import { distanceToMakkahKm, qiblaBearing } from "@/lib/qibla";
import { PRAYER_CITIES } from "@/data/prayer-cities";

/**
 * صفحة القبلة — بوصلة حية نحو الكعبة المشرفة.
 * الموقع: GPS بإذن المستخدم، وإلا آخر موقع محفوظ (نفس مفتاح المواقيت)،
 * وإلا أول مدينة من قائمة المدن (Team F1) — وكل الحسابات محلية بلا إنترنت.
 */

const LOCATION_KEY = "sadik:location";

interface CityOption {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

interface SavedLocation {
  lat: number;
  lng: number;
  name: string;
}

/** قائمة المدن من فريق المواقيت — المصدر الوحيد للمدن في المنصة */
const CITIES = PRAYER_CITIES;

const TIPS: string[] = [
  "ضع الجهاز أفقيًا (مسطحًا) بعيدًا عن المعادن — الأغطية المغناطيسية وحلقات الحوامل تُفسد قراءة الحساس.",
  "ابتعد عن الأجسام الحديدية الكبيرة والأسلاك الكهربائية؛ داخل السيارة أو المباني الخرسانية قد ينحرف الحساس.",
  "دوّر ببطء حتى يشير السهم إلى الأعلى وانتظر ثباته — يتحول الدوّار إلى الأخضر عند الاستقامة نحو القبلة.",
  "إن لم يستجب الحساس، فعّل إذن البوصلة من المتصفح أو اعتمد الاتجاه الثابت نسبيًا للشمال الموضح أسفل البوصلة.",
];

function cardinalAr(bearing: number): string {
  const dirs = [
    "الشمال",
    "الشمال الشرقي",
    "الشرق",
    "الجنوب الشرقي",
    "الجنوب",
    "الجنوب الغربي",
    "الغرب",
    "الشمال الغربي",
  ];
  return dirs[Math.round(bearing / 45) % 8];
}

function persistLocation(loc: SavedLocation) {
  try {
    localStorage.setItem(LOCATION_KEY, JSON.stringify(loc));
  } catch {
    /* التخزين غير متاح — نتجاهل بهدوء */
  }
}

export default function QiblaPage() {
  const [location, setLocation] = useState<SavedLocation | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [insecure, setInsecure] = useState(false);

  // الموقع المحفوظ أولًا، وإلا أول مدينة — وحارس السياق غير الآمن
  // (setState داخل ردّ rAF وليس في جسم الأثر المتزامن)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setInsecure(window.isSecureContext === false);
      let initial: SavedLocation | null = null;
      try {
        const raw = localStorage.getItem(LOCATION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedLocation;
          if (parsed && typeof parsed.lat === "number" && typeof parsed.lng === "number") {
            initial = { lat: parsed.lat, lng: parsed.lng, name: parsed.name || "موقعي الحالي" };
          }
        }
      } catch {
        /* ignore */
      }
      if (!initial && CITIES.length > 0) {
        initial = { lat: CITIES[0].lat, lng: CITIES[0].lng, name: CITIES[0].name };
      }
      if (initial) setLocation(initial);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const stats = useMemo(() => {
    if (!location) return null;
    const bearing = qiblaBearing(location.lat, location.lng);
    return {
      bearing,
      distance: distanceToMakkahKm(location.lat, location.lng),
      cardinal: cardinalAr(bearing),
    };
  }, [location]);

  // المدينة المختارة حاليًا (بمطابقة الإحداثيات) — يظهر في القائمة إن وُجدت
  const selectedCityId = useMemo(() => {
    if (!location) return undefined;
    const city = CITIES.find(
      (c) => Math.abs(c.lat - location.lat) < 0.02 && Math.abs(c.lng - location.lng) < 0.02
    );
    return city ? String(city.id) : undefined;
  }, [location]);

  const selectCity = (id: string) => {
    const city = CITIES.find((c) => String(c.id) === id);
    if (!city) return;
    const loc: SavedLocation = { lat: city.lat, lng: city.lng, name: city.name };
    setLocation(loc);
    persistLocation(loc);
  };

  const useMyLocation = () => {
    if (insecure) {
      toast.error("حساس الموقع يتطلب اتصالًا آمنًا (HTTPS) — افتح الصفحة عبر رابط آمن أو اختر مدينتك يدويًا");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("المتصفح لا يدعم تحديد الموقع — اختر مدينتك يدويًا");
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: SavedLocation = {
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          name: "موقعي الحالي",
        };
        setLocation(loc);
        persistLocation(loc);
        setGeoBusy(false);
        toast.success("تم تحديد موقعك — الاتجاه والمسافة حُدِّثا");
      },
      () => {
        setGeoBusy(false);
        toast.error("تعذر تحديد الموقع — اختر مدينتك يدويًا");
      },
      { timeout: 10000, maximumAge: 600000 }
    );
  };

  return (
    <div className="animate-fade-in-up space-y-6 pb-10">
      <PageHeader
        icon={<Compass className="h-6 w-6" aria-hidden="true" />}
        title="القبلة"
        subtitle="بوصلة حية نحو الكعبة المشرفة"
      />

      {insecure && (
        <GlassCard className="flex items-start gap-3 p-4">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-bold">الاتصال غير آمن</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              حساس البوصلة وتحديد الموقع يعملان فقط عبر HTTPS. يمكنك اختيار مدينتك يدويًا لعرض
              الاتجاه الثابت نسبيًا للشمال.
            </p>
          </div>
        </GlassCard>
      )}

      {/* تحديد الموقع */}
      <GlassCard className="p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Select value={selectedCityId} onValueChange={selectCity}>
              <SelectTrigger className="w-full" aria-label="اختر المدينة">
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                <SelectValue placeholder={location?.name || "اختر مدينتك"} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {CITIES.map((c) => (
                  <SelectItem key={String(c.id)} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={useMyLocation} disabled={geoBusy} className="pressable shrink-0">
            <Crosshair className="h-4 w-4" aria-hidden="true" />
            {geoBusy ? "جارٍ التحديد…" : "موقعي الحالي"}
          </Button>
        </div>
        {location ? (
          <p className="mt-2 text-xs text-muted-foreground">
            الموقع الحالي: <span className="font-semibold text-foreground">{location.name}</span>
          </p>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">
            لا توجد مدن متاحة بعد — استخدم زر «موقعي الحالي» لتحديد اتجاهك
          </p>
        )}
      </GlassCard>

      {location && stats ? (
        <>
          {/* البوصلة الحية */}
          <GlassCard glow className="p-4 sm:p-6">
            <QiblaCompass lat={location.lat} lng={location.lng} />
          </GlassCard>

          {/* الاتجاه والمسافة */}
          <div className="grid grid-cols-2 gap-3">
            <StatChip
              tone="gold"
              value={<span dir="ltr">{stats.bearing.toFixed(1)}°</span>}
              label="اتجاه القبلة من الشمال"
              icon={<Navigation className="h-4 w-4" aria-hidden="true" />}
              className="justify-center"
            />
            <StatChip
              tone="primary"
              value={<span>{stats.distance} كم</span>}
              label="المسافة إلى مكة المكرمة"
              icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
              className="justify-center"
            />
          </div>
          <p className="text-center text-sm text-muted-foreground">
            القبلة تقع نحو{" "}
            <span className="font-bold text-foreground">{stats.cardinal}</span> من {location.name}
          </p>
        </>
      ) : (
        /* هيكل تحميل بنفس شكل المحتوى */
        <div className="space-y-6">
          <div className="shimmer mx-auto aspect-square w-full max-w-[340px] rounded-full" />
          <div className="grid grid-cols-2 gap-3">
            <div className="shimmer h-16 rounded-xl" />
            <div className="shimmer h-16 rounded-xl" />
          </div>
        </div>
      )}

      {/* نصائح الاستخدام */}
      <div>
        <SectionTitle title="كيف أستخدمها" subtitle="خطوات قصيرة لاتجاه دقيق" />
        <GlassCard className="p-5">
          <ul className="space-y-3">
            {TIPS.map((tip) => (
              <li key={tip} className="flex items-start gap-3">
                <span
                  className="gradient-gold mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                  aria-hidden="true"
                />
                <span className="text-sm leading-relaxed text-muted-foreground">{tip}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}
