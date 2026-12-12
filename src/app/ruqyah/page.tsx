"use client";

import { useState } from "react";
import {
  Play,
  Shield,
  ChevronDown,
  AlertCircle,
  Clock,
  Plus,
  Heart,
  Volume2,
  BookOpenText,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlowButton } from "@/components/ui/glow-button";
import { RUQYAH_COLLECTIONS } from "@/data/ruqyah";
import {
  buildRuqyahTrack,
  buildRuqyahQueueTracks,
  buildAyahRangeTracks,
  countRuqyahAyat,
  surahTracksToQueueItems,
  getSurahById,
} from "@/lib/providers/contentProvider";
import type { RuqyahSection } from "@/types/content";
import { getAudioEngine } from "@/lib/audio/engine";
import { useLibraryStore } from "@/stores/library";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const RUQYAH_TYPE_LABEL: Record<string, string> = {
  shamilah: "شاملة",
  tahseen: "تحصين يومي",
  "ayn-hasad": "عين وحسد",
  sihr: "سحر",
  "khawf-waswas": "خوف ووسواس",
  organized: "منظمة",
};

/** وسم نصي موجز لمراجع الآيات: «البقرة 255 • الفلق 1–5» */
function formatAyahRefs(refs: NonNullable<RuqyahSection["ayahRefs"]>): string {
  return refs
    .map((ref) => {
      const surah = getSurahById(ref.surahId);
      const range = ref.from === ref.to ? `${ref.from}` : `${ref.from}–${ref.to}`;
      return `${surah ? surah.name : `سورة ${ref.surahId}`} ${range}`;
    })
    .join(" • ");
}

export default function RuqyahPage() {
  const [openId, setOpenId] = useState<string | null>(null);
  const addToQueue = useLibraryStore((s) => s.addToQueue);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const isFavorite = useLibraryStore((s) => s.isFavorite);

  // تشغيل المجموعة كاملة: طابور الآيات الحقيقية من buildRuqyahQueueTracks
  const handlePlayCollection = (id: string) => {
    const track = buildRuqyahTrack(id);
    const tracks = buildRuqyahQueueTracks(id);
    if (!track || tracks.length === 0) {
      toast.error("لا تتوفر تلاوة صوتية لهذه المجموعة — هي مجموعة أدعية مأثورة تُقرأ");
      return;
    }
    getAudioEngine().setQueue(surahTracksToQueueItems(tracks), 0);
    getAudioEngine().playTrack(track);
    toast.success(`تشغيل ${track.title} — ${tracks.length} آية بتلاوة حقيقية`);
  };

  // تشغيل مقطع واحد (الآيات الحقيقية لهذا المقطع فقط)
  const handlePlaySection = (section: RuqyahSection) => {
    const tracks = (section.ayahRefs ?? []).flatMap((ref) =>
      buildAyahRangeTracks(ref.surahId, ref.from, ref.to)
    );
    if (tracks.length === 0) {
      toast.error("لا تلاوة لهذا المقطع — إنه دعاء مأثور يُقرأ");
      return;
    }
    getAudioEngine().setQueue(surahTracksToQueueItems(tracks), 0);
    getAudioEngine().playTrack(tracks[0]);
    toast.success(`تشغيل: ${section.title} — ${tracks.length} آية`);
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-primary-foreground p-6 relative overflow-hidden">
        <div className="absolute inset-0 pattern-arabesque opacity-20" />
        <div className="relative z-10">
          <Badge variant="secondary" className="bg-primary-foreground/20 text-primary-foreground border-0 mb-2">
            <Shield className="h-3 w-3 ml-1" aria-hidden />
            الرقية الشرعية
          </Badge>
          <h1 className="text-3xl font-bold mb-2">الرقية الشرعية</h1>
          <p className="text-primary-foreground/80 text-sm max-w-2xl">
            رقى موثقة بتلاوة حقيقية للآيات القرآنية آيةً آية، مع الأدعية الثابتة عن النبي ﷺ نصوصًا. الرقية سبب والشفاء من الله وحده.
          </p>
        </div>
      </div>

      {/* Important disclaimer — الرقية أسباب والشفاء بيد الله */}
      <Card className="p-4 border-amber-500/30 bg-amber-500/5">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-amber-700 dark:text-amber-500 mb-1">
              الرقية أسباب والشفاء بيد الله
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              الرقية الشرعية أسباب، والشفاء بيد الله وحده. لا نَعِد بأي شفاء مضمون.
              لا تُغني عن العلاج الطبي عند الحاجة. راجع طبيبًا مختصًا للحالات المرضية.
            </p>
          </div>
        </div>
      </Card>

      {/* Ruqyah collections */}
      <div className="space-y-4">
        {RUQYAH_COLLECTIONS.map((ruqyah) => {
          const isOpen = openId === ruqyah.id;
          const track = buildRuqyahTrack(ruqyah.id);
          const ayatCount = countRuqyahAyat(ruqyah); // عدد الآيات المسموعة فعليًا
          const hasAudio = ayatCount > 0;
          const fav = track ? isFavorite(track.id) : false;
          return (
            <Card key={ruqyah.id} className="overflow-hidden">
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-700 to-emerald-900 flex items-center justify-center flex-shrink-0">
                    <Shield className="h-6 w-6 text-white" aria-hidden />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-bold text-lg">{ruqyah.title}</h2>
                      <Badge variant="secondary" className="text-[10px]">
                        {RUQYAH_TYPE_LABEL[ruqyah.ruqyahType]}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                      {ruqyah.description}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                      {hasAudio ? (
                        <span className="flex items-center gap-1 font-medium text-primary">
                          <Volume2 className="h-3 w-3" aria-hidden />
                          {ayatCount} آية مسموعة بتلاوة حقيقية
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <BookOpenText className="h-3 w-3" aria-hidden />
                          مجموعة أدعية مأثورة — للقراءة
                        </span>
                      )}
                      {ruqyah.durationEstimate && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden />
                          ~ {Math.ceil(ruqyah.durationEstimate / 60)} دقيقة
                        </span>
                      )}
                      <span>{ruqyah.sections.length} مقطع</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-4 flex-wrap">
                  {hasAudio && (
                    <GlowButton
                      size="md"
                      onClick={() => handlePlayCollection(ruqyah.id)}
                      aria-label={`استمع لمجموعة ${ruqyah.title} — ${ayatCount} آية`}
                    >
                      <Play className="h-4 w-4" aria-hidden />
                      استمع للمجموعة
                    </GlowButton>
                  )}
                  {track && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-11"
                        onClick={() => addToQueue(track)}
                        aria-label={`أضف ${ruqyah.title} إلى الطابور`}
                      >
                        <Plus className="h-4 w-4 ml-1" aria-hidden />
                        طابور
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-11 w-11 px-0"
                        onClick={() => toggleFavorite(track)}
                        aria-label={fav ? `إزالة ${ruqyah.title} من المفضلة` : `أضف ${ruqyah.title} إلى المفضلة`}
                      >
                        <Heart className={cn("h-4 w-4", fav && "fill-current text-primary")} aria-hidden />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-11 mr-auto"
                    onClick={() => setOpenId(isOpen ? null : ruqyah.id)}
                    aria-expanded={isOpen}
                    aria-label={isOpen ? `إخفاء نصوص ${ruqyah.title}` : `عرض نصوص ${ruqyah.title}`}
                  >
                    {isOpen ? "إخفاء النصوص" : "عرض النصوص"}
                    <ChevronDown className={cn("h-4 w-4 mr-1 transition-transform", isOpen && "rotate-180")} aria-hidden />
                  </Button>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-border">
                  <div className="p-4 space-y-3 bg-muted/30">
                    {ruqyah.sections.map((section, idx) => {
                      const isAyah = (section.ayahRefs?.length ?? 0) > 0;
                      return (
                        <div
                          key={section.id}
                          className="rounded-xl border border-border/60 bg-card p-3 space-y-2 shadow-sm"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {idx + 1}
                            </span>
                            <h3 className="font-semibold text-sm">{section.title}</h3>
                            {isAyah ? (
                              <Badge variant="outline" className="text-[10px]">
                                {formatAyahRefs(section.ayahRefs!)}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">
                                دعاء مأثور
                              </Badge>
                            )}
                            {section.repeat && (
                              <Badge variant="outline" className="text-[10px]">
                                × {section.repeat}
                              </Badge>
                            )}
                            {isAyah && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-11 w-11 px-0 mr-auto"
                                onClick={() => handlePlaySection(section)}
                                aria-label={`تشغيل تلاوة ${section.title}`}
                              >
                                <Play className="h-4 w-4 text-primary" aria-hidden />
                              </Button>
                            )}
                          </div>
                          {isAyah ? (
                            <p className="quran-text text-base leading-loose">{section.text}</p>
                          ) : (
                            <p className="font-sans font-semibold text-base leading-loose text-foreground/90">
                              {section.text}
                            </p>
                          )}
                          <p className="text-[10px] text-muted-foreground">
                            {section.source}
                            {section.reference ? ` — ${section.reference}` : ""}
                          </p>
                        </div>
                      );
                    })}
                    <p className="text-[10px] text-muted-foreground italic">
                      المصدر: {ruqyah.source}
                    </p>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
