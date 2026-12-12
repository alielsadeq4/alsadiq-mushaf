"use client";

import { useState, useEffect, useCallback } from "react";
import { Heart, RotateCcw, Check, Target, ChevronDown, ChevronUp, Sparkles, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { GlassCard, FamilyPageHeader } from "@/components/azkar/adhkar-player";
import { SALAWAT_FORMS } from "@/data/salawat";
import { cn } from "@/lib/utils";

/** AnimatedCounter — رقم كبير ينبض بلطف عند كل تغيّر */
function AnimatedCounter({ value, className }: { value: number; className?: string }) {
  return (
    <span
      key={value}
      className={cn("inline-block tabular-nums animate-[counterPop_.3s_ease-out]", className)}
      aria-live="polite"
    >
      {value}
    </span>
  );
}

/** اهتزاز لطيف بنمط السبحة الرقمية (يعمل حيث يدعم الجهاز الاهتزاز فقط) */
const haptic = (pattern: number | number[]) => {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
};

export default function SalawatPage() {
  const [selectedId, setSelectedId] = useState(SALAWAT_FORMS[0].id);
  const [target, setTarget] = useState(100);
  const [count, setCount] = useState(0);
  const [customTarget, setCustomTarget] = useState<number | null>(null);
  const [openId, setOpenId] = useState<string | null>(SALAWAT_FORMS[0].id);

  const selected = SALAWAT_FORMS.find((s) => s.id === selectedId)!;

  const handleTap = useCallback(() => {
    setCount((c) => c + 1);
    haptic(60);
  }, []);

  const handleReset = () => setCount(0);

  const isComplete = count >= target;
  const progress = Math.min(100, (count / target) * 100);

  // Persist count across reloads — التصفير والتحميل معًا عند تغيير الاختيار،
  // داخل ردّ rAF وليس في جسم الأثر المتزامن (الناتج النهائي مطابق للسابق)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const saved = localStorage.getItem(`sadik:salawat:${selectedId}:${target}`);
      setCount(saved ? parseInt(saved, 10) || 0 : 0);
    });
    return () => cancelAnimationFrame(raf);
  }, [selectedId, target]);

  useEffect(() => {
    localStorage.setItem(`sadik:salawat:${selectedId}:${target}`, String(count));
  }, [count, selectedId, target]);

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <style>{`
        @keyframes counterPop {
          0% { transform: scale(1.18); opacity: 0.4; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes glowPulse {
          0%, 100% { box-shadow: 0 0 28px -10px rgba(201, 161, 90, 0.4); }
          50% { box-shadow: 0 0 40px -8px rgba(201, 161, 90, 0.6); }
        }
      `}</style>

      {/* Header — لافتة العائلة الموحّدة */}
      <FamilyPageHeader
        icon={<Heart className="h-3 w-3 ml-1" aria-hidden="true" />}
        label="الصلاة على النبي ﷺ"
        title="الصلاة على النبي ﷺ"
        verse="﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾ — الأحزاب 56"
        source="الصحابة الثابتة"
        itemCount={SALAWAT_FORMS.length}
      />

      {/* Virtue card */}
      <GlassCard className="p-4 border-gold/30">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-gold/15 border border-gold/30 h-11 w-11 flex items-center justify-center flex-shrink-0">
            <Sparkles className="h-5 w-5 text-gold" aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed">
            قال رسول الله ﷺ: «مَن صلَّى علي صلاةً واحدةً، صلَّى اللهُ عليه بها عشرًا»
            <span className="block text-xs text-muted-foreground mt-2">رواه مسلم</span>
          </p>
        </div>
      </GlassCard>

      {/* Target selector */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Target className="h-5 w-5 text-gold" aria-hidden="true" />
          <h3 className="font-semibold text-sm">اختر هدفك</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {[10, 100, 500, 1000].map((t) => (
            <Button
              key={t}
              variant={target === t ? "default" : "outline"}
              size="sm"
              onClick={() => setTarget(t)}
              aria-pressed={target === t}
              className={cn(
                "rounded-full active:scale-[0.97] transition-transform",
                target === t
                  ? "bg-burgundy hover:bg-[#7C1420] text-cream border-burgundy shadow-md shadow-burgundy/30"
                  : "border-border/70 hover:border-gold/50"
              )}
            >
              {t} مرة
            </Button>
          ))}
          <Button
            variant={target === customTarget ? "default" : "outline"}
            size="sm"
            onClick={() => {
              const val = prompt("أدخل العدد المخصص:");
              if (val) {
                const n = parseInt(val, 10);
                if (!isNaN(n) && n > 0) {
                  setCustomTarget(n);
                  setTarget(n);
                }
              }
            }}
            aria-pressed={target === customTarget}
            className={cn(
              "rounded-full active:scale-[0.97] transition-transform",
              target === customTarget
                ? "bg-burgundy hover:bg-[#7C1420] text-cream border-burgundy shadow-md shadow-burgundy/30"
                : "border-border/70 hover:border-gold/50"
            )}
          >
            مخصص
          </Button>
        </div>
      </GlassCard>

      {/* Hero counter — GlassCard glow */}
      <GlassCard
        className="p-6 overflow-hidden animate-[glowPulse_3s_ease-in-out_infinite]"
        aria-label={`العدّاد: ${count} من ${target}`}
      >
        <div className="absolute inset-0 pattern-arabesque opacity-[0.06] pointer-events-none" aria-hidden="true" />
        <div className="absolute top-0 inset-x-8 h-px bg-gradient-to-l from-transparent via-gold/60 to-transparent" aria-hidden="true" />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline" className="text-[10px] rounded-full border-border/70">
              {selected.reference}
            </Badge>
            {isComplete && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 border border-gold/40 text-primary dark:text-gold px-2.5 py-0.5 text-[10px] font-bold">
                <Check className="h-3 w-3" aria-hidden="true" />
                تم الهدف
              </span>
            )}
          </div>

          <div className="min-h-32 flex items-center justify-center text-center">
            <p className="quran-text text-xl md:text-2xl leading-relaxed">
              {selected.arabicText}
            </p>
          </div>

          {selected.virtue && (
            <p className="text-xs text-muted-foreground text-center italic border-t border-border/60 pt-3 leading-relaxed flex items-center justify-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-gold flex-shrink-0" aria-hidden="true" />
              {selected.virtue}
            </p>
          )}

          {/* Counter hero */}
          <div className="flex flex-col items-center gap-2 pt-2">
            <AnimatedCounter
              value={count}
              className="text-5xl md:text-6xl font-bold text-burgundy dark:text-gold"
            />
            <div className="text-sm text-muted-foreground tabular-nums">
              من {target}
            </div>
            <Progress
              value={progress}
              className="h-2 max-w-xs"
              aria-label={`تقدم الهدف: ${count} من ${target}`}
            />
          </div>

          {/* Tap button */}
          <Button
            onClick={handleTap}
            disabled={isComplete}
            className={cn(
              "w-full h-20 rounded-2xl text-lg font-bold shadow-xl transition-all active:scale-[0.98]",
              isComplete
                ? "bg-gold text-[#4A0A12] hover:bg-gold"
                : "bg-gradient-to-br from-burgundy to-[#8C1626] hover:from-[#7C1420] hover:to-[#9C1B2E] text-cream"
            )}
          >
            {isComplete ? (
              <>
                <Check className="h-6 w-6 ml-2" aria-hidden="true" />
                أكملت الهدف
              </>
            ) : (
              <>
                <Heart className="h-6 w-6 ml-2 fill-current" aria-hidden="true" />
                اللهم صلِّ على محمد
              </>
            )}
          </Button>

          <div className="flex items-center justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              aria-label="تصفير العدّاد"
              className="text-muted-foreground hover:text-foreground rounded-full"
            >
              <RotateCcw className="h-4 w-4 ml-1" aria-hidden="true" />
              تصفير
            </Button>
          </div>
        </div>
      </GlassCard>

      {/* Other forms list */}
      <GlassCard className="p-4">
        <h3 className="font-semibold mb-3 text-sm flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
          صيغ الصلاة على النبي ﷺ
        </h3>
        <div className="space-y-2">
          {SALAWAT_FORMS.map((form, idx) => {
            const isOpen = openId === form.id;
            const isSelected = selectedId === form.id;
            return (
              <div
                key={form.id}
                style={{ animationDelay: `${idx * 40}ms`, animationFillMode: "both" }}
                className={cn(
                  "rounded-xl border transition-all animate-fade-in-up",
                  isSelected
                    ? "border-gold/50 bg-gold/5"
                    : "border-border/70 hover:border-gold/30"
                )}
              >
                <button
                  onClick={() => {
                    setOpenId(isOpen ? null : form.id);
                  }}
                  aria-expanded={isOpen}
                  aria-label={`${form.reference} — ${isOpen ? "إخفاء" : "عرض"} النص الكامل`}
                  className="w-full flex items-center gap-2.5 p-3 text-right rounded-xl focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.99] transition-transform"
                >
                  <Heart
                    className={cn(
                      "h-4 w-4 flex-shrink-0",
                      isSelected ? "fill-current text-gold" : "text-muted-foreground"
                    )}
                    aria-hidden="true"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground truncate">{form.reference}</p>
                    <p className="text-sm font-medium truncate leading-relaxed">
                      {form.arabicText.slice(0, 80)}...
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  )}
                </button>
                {isOpen && (
                  <div className="p-3 pt-0 space-y-2">
                    <p className="quran-text text-base leading-relaxed">
                      {form.arabicText}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-gold flex-shrink-0" aria-hidden="true" />
                      {form.source}
                    </p>
                    {form.virtue && (
                      <p className="text-xs text-muted-foreground italic flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-gold flex-shrink-0" aria-hidden="true" />
                        {form.virtue}
                      </p>
                    )}
                    {!isSelected && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedId(form.id);
                          setOpenId(null);
                        }}
                        className="rounded-full border-gold/40 text-primary dark:text-gold hover:bg-gold/10 active:scale-[0.97] transition-transform"
                      >
                        استخدام هذه الصيغة
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
