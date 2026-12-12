"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Compass } from "lucide-react";
import { toast } from "sonner";
import { angleDelta, qiblaBearing } from "@/lib/qibla";
import { hapticSuccess, hapticTap } from "@/lib/haptics";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { GlowButton } from "@/components/ui/glow-button";

/**
 * QiblaCompass — بوصلة حية نحو الكعبة المشرفة (SDS-2).
 * - الدوّار ثابت (الشمال للأعلى) ويدور مؤشر الكعبة بزاوية القبلة ناقص اتجاه الجهاز.
 * - iOS 13+ يتطلب DeviceOrientationEvent.requestPermission() بنقرة مستخدم —
 *   الرفض يُفسَّر بلطف ويُحوَّل العرض إلى الوضع الثابت نسبيًا للشمال.
 * - إن لم تصلكم أي أحداث حساس خلال ~ثانيتين → وضع احتياطي ثابت، بلا حركة زائفة.
 * - مكون نقي: يعتمد على {lat, lng} فقط، وكل القراءات تبقى على الجهاز.
 */

/** iOS Safari يضيف webkitCompassHeading إلى حدث الاتجاه — نُعلنها محليًا */
interface DeviceOrientationEventWithHeading extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

/** iOS 13+ يطلب إذنًا صريحًا قبل أي أحداث اتجاه */
type DeviceOrientationEventCtorWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

type Phase = "idle" | "listening" | "active" | "fallback";

const SENSOR_TIMEOUT_MS = 2000;
/** أقل من 5° بين اتجاه الجهاز والقبلة → استقامة */
const ALIGNED_DEG = 5;
/** يتجاوز 10° انحرافًا → يُعاد تسليح اهتزاز النجاح مرة واحدة */
const REALIGN_DEG = 10;

/** علامات كل 15° — كبرى عند كل 90° */
const TICKS = Array.from({ length: 24 }, (_, i) => i * 15);

interface QiblaCompassProps {
  lat: number;
  lng: number;
}

export function QiblaCompass({ lat, lng }: QiblaCompassProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [needsPermission, setNeedsPermission] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);

  const gotEventRef = useRef(false);
  const headingRef = useRef(0);
  const targetRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const latchRef = useRef(false);
  const listenerRef = useRef<{ type: string; handler: (e: Event) => void } | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bearing = useMemo(() => qiblaBearing(lat, lng), [lat, lng]);

  /** تنعيم الحركة من بيانات الحساس فقط — أقرب مسار زاوي بعامل تخميد */
  const pushHeading = useCallback((target: number) => {
    targetRef.current = target;
    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const t = targetRef.current;
      if (t == null) return;
      const cur = headingRef.current;
      const d = ((t - cur + 540) % 360) - 180;
      const next = (cur + d * 0.3 + 360) % 360;
      headingRef.current = next;
      setHeading(next);
    });
  }, []);

  const stopListening = useCallback(() => {
    const l = listenerRef.current;
    if (l) {
      window.removeEventListener(l.type, l.handler);
      listenerRef.current = null;
    }
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timeoutRef.current != null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    targetRef.current = null;
  }, []);

  const startListening = useCallback(() => {
    const handler = (e: Event) => {
      const ev = e as DeviceOrientationEventWithHeading;
      let h: number | null = null;
      const wh = ev.webkitCompassHeading;
      if (typeof wh === "number" && !Number.isNaN(wh)) {
        // iOS: اتجاه مع عقارب الساعة من الشمال مباشرة
        h = ((wh % 360) + 360) % 360;
      } else if (typeof ev.alpha === "number") {
        // أندرويد: alpha مطلق عكس عقارب الساعة — نحوّله إلى اتجاه مع عقارب الساعة
        h = (((360 - ev.alpha) % 360) + 360) % 360;
      }
      if (h == null) return;
      if (!gotEventRef.current) {
        gotEventRef.current = true;
        setPhase("active");
      }
      pushHeading(h);
    };
    // المطلق إن توفر (أندرويد) وإلا العادي (iOS و webkit)
    const type = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    stopListening();
    gotEventRef.current = false;
    window.addEventListener(type, handler);
    listenerRef.current = { type, handler };
    // لا أحداث خلال ~ثانيتين → وضع ثابت نسبيًا للشمال
    timeoutRef.current = setTimeout(() => {
      if (!gotEventRef.current) {
        stopListening();
        setPhase("fallback");
      }
    }, SENSOR_TIMEOUT_MS);
  }, [pushHeading, stopListening]);

  // قرار البدء: إذن iOS، أو استماع مباشر، أو لا حساس أصلًا → ثابت
  // (كل الـsetState داخل ردود rAF وليس في جسم الأثر المتزامن؛ التنظيف يلغي
  // الـrAF غير المنطلق ويوقف الاستماع المنطلق — نفس سلوك السابق).
  useEffect(() => {
    const DOME = (typeof window !== "undefined"
      ? window.DeviceOrientationEvent
      : undefined) as DeviceOrientationEventCtorWithPermission | undefined;
    let raf = 0;
    if (!DOME) {
      raf = requestAnimationFrame(() => setPhase("fallback"));
    } else if (typeof DOME.requestPermission === "function") {
      raf = requestAnimationFrame(() => {
        setNeedsPermission(true);
        setPhase("idle");
      });
    } else {
      raf = requestAnimationFrame(() => {
        setPhase("listening");
        startListening();
      });
    }
    return () => {
      cancelAnimationFrame(raf);
      stopListening();
    };
  }, [startListening, stopListening]);

  /** طلب إذن iOS — يجب أن يكون داخل نقرة المستخدم */
  const enableCompass = useCallback(async () => {
    hapticTap();
    const DOME = (typeof window !== "undefined"
      ? window.DeviceOrientationEvent
      : undefined) as DeviceOrientationEventCtorWithPermission | undefined;
    if (!DOME?.requestPermission) return;
    try {
      const res = await DOME.requestPermission();
      if (res === "granted") {
        setNeedsPermission(false);
        setPhase("listening");
        startListening();
        toast.success("تم تفعيل البوصلة — وجّه جهازك حتى يشير السهم إلى الأعلى");
      } else {
        setPhase("fallback");
        toast.error("لم يُمنح إذن البوصلة — فعّله من إعدادات المتصفح لهذا الموقع لعرض الاتجاه الحي");
      }
    } catch {
      setPhase("fallback");
      toast.error("تعذر تفعيل البوصلة — تأكد من السماح بالوصول إلى حساس الحركة والاتجاه في متصفحك");
    }
  }, [startListening]);

  const aligned = phase === "active" && heading != null && angleDelta(heading, bearing) < ALIGNED_DEG;

  // اهتزاز النجاح مرة واحدة — يُعاد تسليحه فقط بعد انحراف يتجاوز 10°
  useEffect(() => {
    if (aligned) {
      if (!latchRef.current) {
        latchRef.current = true;
        hapticSuccess();
      }
    } else if (heading != null && angleDelta(heading, bearing) > REALIGN_DEG) {
      latchRef.current = false;
    }
  }, [aligned, heading, bearing]);

  /** زاوية مؤشر الكعبة على الدوّار: حيّ = القبلة − اتجاه الجهاز، وإلا ثابتة نسبيًا للشمال */
  const markerAngle =
    phase === "active" && heading != null
      ? (((bearing - heading) % 360) + 360) % 360
      : (((bearing % 360) + 360) % 360);

  const ringColor = aligned ? "var(--chart-4)" : "var(--accent)";
  const needleColor = aligned ? "var(--chart-4)" : "var(--accent)";

  return (
    <div className="flex flex-col items-center gap-4">
      {/* الدوّار */}
      <div className="relative mx-auto aspect-square w-full max-w-[340px]" dir="ltr">
        {/* النقشة العربية الماسية في القلب */}
        <div
          className="pattern-diamond absolute inset-[23%] rounded-full border border-border/60 bg-card/40"
          aria-hidden="true"
        />
        <svg
          viewBox="0 0 320 320"
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label={cn(
            "بوصلة القبلة — الاتجاه",
            `${bearing.toFixed(0)} درجة من الشمال`,
            aligned ? "أنت مستقيم نحو القبلة" : undefined
          )}
        >
          {/* الحلقة الذهبية الخارجية */}
          <circle
            cx="160"
            cy="160"
            r="152"
            fill="none"
            stroke={ringColor}
            strokeWidth="3"
            style={{ transition: `stroke 250ms ${EASE}` }}
          />
          <circle cx="160" cy="160" r="133" fill="none" stroke="var(--border)" strokeWidth="1" />
          {/* علامات كل 15° — كبرى كل 90° */}
          {TICKS.map((deg) => {
            const major = deg % 90 === 0;
            return (
              <line
                key={deg}
                x1="160"
                y1={major ? "10" : "21"}
                x2="160"
                y2="28"
                stroke={major ? "var(--accent)" : "var(--muted-foreground)"}
                strokeWidth={major ? 2.5 : 1}
                opacity={major ? 0.9 : 0.5}
                transform={`rotate(${deg} 160 160)`}
              />
            );
          })}
          {/* الاتجاهات الأصلية بالعربية */}
          <text
            x="160"
            y="46"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="17"
            fontWeight="700"
            fill="var(--accent)"
          >
            ش
          </text>
          <text
            x="276"
            y="160"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="17"
            fontWeight="700"
            fill="var(--muted-foreground)"
          >
            ق
          </text>
          <text
            x="160"
            y="274"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="17"
            fontWeight="700"
            fill="var(--muted-foreground)"
          >
            ج
          </text>
          <text
            x="44"
            y="160"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="17"
            fontWeight="700"
            fill="var(--muted-foreground)"
          >
            غ
          </text>
          {/* المؤشر + الكعبة — يدوران بزاوية (القبلة − اتجاه الجهاز) */}
          <g transform={`rotate(${markerAngle} 160 160)`}>
            <line
              x1="160"
              y1="150"
              x2="160"
              y2="86"
              stroke={needleColor}
              strokeWidth="3"
              strokeLinecap="round"
              style={{ transition: `stroke 250ms ${EASE}` }}
            />
            {/* قرص خلف المكعب ليبرز ليلًا ونهارًا */}
            <circle
              cx="160"
              cy="62"
              r="23"
              style={{ fill: "color-mix(in srgb, var(--cream) 82%, var(--charcoal))" }}
              stroke="var(--gold)"
              strokeWidth="1"
              opacity="0.95"
            />
            {/* مكعب الكعبة المصغَّر — أسود بحزام ذهبي */}
            <polygon points="147,55 160,47 173,55 160,63" style={{ fill: "color-mix(in srgb, var(--charcoal) 40%, white)" }} />
            <polygon points="147,55 160,63 160,81 147,73" style={{ fill: "var(--charcoal)" }} />
            <polygon points="173,55 160,63 160,81 173,73" style={{ fill: "color-mix(in srgb, var(--charcoal) 70%, white)" }} />
            <polygon points="147,64 160,72 160,77 147,69" style={{ fill: "var(--gold)" }} />
            <polygon points="160,72 173,64 173,69 160,77" style={{ fill: "var(--gold)" }} />
          </g>
          {/* المحور المركزي — ثابت لا يدور */}
          <circle cx="160" cy="160" r="9" fill="var(--primary)" />
          <circle cx="160" cy="160" r="3.5" fill="var(--accent)" />
        </svg>
        {/* مسحة خضراء هادئة على الدوّار عند الاستقامة */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          aria-hidden="true"
          style={{
            backgroundColor: aligned ? "color-mix(in srgb, var(--chart-4) 10%, transparent)" : "transparent",
            transition: `background-color 250ms ${EASE}`,
          }}
        />
      </div>

      {/* الحالة / التفعيل */}
      <div aria-live="polite" className="flex min-h-[6rem] flex-col items-center justify-center gap-2 text-center">
        {needsPermission ? (
          <>
            <GlowButton size="lg" onClick={() => void enableCompass()}>
              <Compass className="h-5 w-5" aria-hidden="true" />
              تفعيل البوصلة
            </GlowButton>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              نحتاج إذنك لقراءة اتجاه الجهاز — تُعالَج القراءة على جهازك فقط ولا تُرسل لأي جهة
            </p>
          </>
        ) : phase === "active" ? (
          aligned ? (
            <p className="flex items-center gap-2 text-base font-bold text-[var(--chart-4)]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              أنت مستقيم نحو القبلة
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              دوّر جهازك ببطء حتى يشير السهم الذهبي إلى الأعلى
            </p>
          )
        ) : phase === "listening" ? (
          <p className="text-sm text-muted-foreground">جارٍ البحث عن حساس البوصلة…</p>
        ) : phase === "fallback" ? (
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            حرّك جهازك أو ادعم جهازك بالبوصلة — العرض ثابت نسبيًا للشمال
          </p>
        ) : null}
      </div>
    </div>
  );
}
