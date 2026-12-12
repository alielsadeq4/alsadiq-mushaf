"use client";

import { Droplets, GraduationCap, Info, Landmark } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { GlassCard } from "@/components/ui/glass-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { staggerStyle } from "@/lib/motion";
import {
  WUDU_STEPS,
  WUDU_GUIDANCE,
  WUDU_AFTER_DUA,
  SALAH_STEPS,
  SALAH_GUIDANCE,
  type WorshipStep,
} from "@/data/worship-guide";

/** بطاقة خطوة مرقّمة — ميدالية ذهبية دائرية + عنوان + وصف + تنبيه + مصدر */
function StepCard({ step, index }: { step: WorshipStep; index: number }) {
  return (
    <GlassCard className="animate-fade-in-up p-4 sm:p-5" style={staggerStyle(index)}>
      <div className="flex items-start gap-3">
        <span
          className="gradient-gold flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-extrabold text-primary-foreground shadow-glow-gold"
          aria-hidden="true"
        >
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold sm:text-lg">{step.title}</h3>
            {step.count ? (
              <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-accent">
                {step.count}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm leading-7 text-foreground sm:text-[0.9375rem]">
            {step.description}
          </p>
          {step.note ? (
            <p className="mt-1.5 text-xs leading-6 text-muted-foreground sm:text-sm">{step.note}</p>
          ) : null}
          {step.reference ? (
            <p className="mt-2.5 inline-block rounded-md bg-muted px-2 py-1 text-[11px] font-semibold text-muted-foreground">
              المصدر: {step.reference}
            </p>
          ) : null}
        </div>
      </div>
    </GlassCard>
  );
}

/** بطاقة «شروط وأخطاء شائعة» — معلومات فقهية أساسية معتمدة */
function GuidanceCard({ title, points }: { title: string; points: string[] }) {
  return (
    <GlassCard
      className="animate-fade-in-up border-accent/40 bg-accent/5 p-4 sm:p-5"
      style={staggerStyle(4)}
    >
      <div className="flex items-center gap-2">
        <Info className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        <h3 className="text-base font-bold sm:text-lg">{title}</h3>
      </div>
      <ul className="mt-3 flex flex-col gap-2.5">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}

/** ذكر ما بعد الوضوء — نص ثابت في الصحيح */
function AfterDuaCard() {
  return (
    <GlassCard className="animate-fade-in-up p-4 sm:p-5" style={staggerStyle(WUDU_STEPS.length)}>
      <h3 className="text-base font-bold sm:text-lg">دعاء ما بعد الوضوء</h3>
      <p className="mt-2 text-base font-semibold leading-8 text-foreground sm:text-lg">
        {WUDU_AFTER_DUA.text}
      </p>
      <p className="mt-2 text-xs font-semibold text-muted-foreground sm:text-sm">
        المصدر: {WUDU_AFTER_DUA.reference}
      </p>
      {WUDU_AFTER_DUA.virtue ? (
        <p className="mt-1.5 text-xs leading-6 text-muted-foreground sm:text-sm">
          {WUDU_AFTER_DUA.virtue}
        </p>
      ) : null}
    </GlassCard>
  );
}

export default function LearnPage() {
  return (
    <div className="animate-fade-in-up space-y-6 pb-10">
      <PageHeader
        icon={<GraduationCap className="h-6 w-6" aria-hidden="true" />}
        title="دليل العبادة"
        subtitle="الوضوء والصلاة خطوة بخطوة بالمصادر الصحيحة"
      />

      <Tabs defaultValue="wudu">
        <TabsList className="grid h-11 w-full grid-cols-2 rounded-xl p-1 sm:w-fit">
          <TabsTrigger value="wudu" className="gap-2 text-base font-bold">
            <Droplets className="h-4 w-4" aria-hidden="true" />
            الوضوء
          </TabsTrigger>
          <TabsTrigger value="salah" className="gap-2 text-base font-bold">
            <Landmark className="h-4 w-4" aria-hidden="true" />
            الصلاة
          </TabsTrigger>
        </TabsList>

        <TabsContent value="wudu" className="mt-4 flex flex-col gap-4">
          {WUDU_STEPS.map((step, i) => (
            <StepCard key={step.id} step={step} index={i} />
          ))}
          <AfterDuaCard />
          <GuidanceCard title={WUDU_GUIDANCE.title} points={WUDU_GUIDANCE.points} />
        </TabsContent>

        <TabsContent value="salah" className="mt-4 flex flex-col gap-4">
          {SALAH_STEPS.map((step, i) => (
            <StepCard key={step.id} step={step} index={i} />
          ))}
          <GuidanceCard title={SALAH_GUIDANCE.title} points={SALAH_GUIDANCE.points} />
        </TabsContent>
      </Tabs>

      <GlassCard className="p-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">المصادر المعتمدة في الدليل: </span>
          صحيح البخاري • صحيح مسلم • سنن أبي داود والترمذي والنسائي في السنن المؤكدة — هذا الدليل
          تعليمي مبسط وفق الفقه المعروف، وللتفاصيل والفروع راجع أهل العلم.
        </p>
      </GlassCard>
    </div>
  );
}
