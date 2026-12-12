"use client";

import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Repeat1,
  ListMusic,
  Clock,
  X,
  ChevronUp,
  ChevronDown,
  Gauge,
  Heart,
  Plus,
  Loader2,
  AlertCircle,
  GraduationCap,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getAudioEngine } from "@/lib/audio/engine";
import { useAudioEngineState, usePlayerStore } from "@/stores/player";
import { useLibraryStore } from "@/stores/library";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

const RATES = [0.75, 1, 1.25, 1.5, 2];
const SLEEP_TIMES = [5, 10, 15, 30, 45, 60];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Arabic-Indic digits for ornamental numerals (visual only) */
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
function toArabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

/* SDS-2: dialogs read as full-width bottom sheets on phones */
const SHEET_ON_MOBILE =
  "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:right-0 max-sm:w-full max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:border-x-0 max-sm:border-b-0 max-sm:slide-in-from-bottom-6";

/* Shared hairline treatment for the audio progress slider */
const HAIRLINE_SLIDER =
  "audio-slider h-5 w-full origin-center scale-y-[0.6] [&::-webkit-slider-thumb]:shadow-[0_0_0_3px_rgba(201,161,90,0.25)] [&::-moz-range-thumb]:shadow-[0_0_0_3px_rgba(201,161,90,0.25)]";

export function GlobalPlayerBar() {
  const engine = useAudioEngineState();
  const expanded = usePlayerStore((s) => s.expanded);
  const setExpanded = usePlayerStore((s) => s.setExpanded);
  const queueOpen = usePlayerStore((s) => s.queueOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const sleepTimerOpen = usePlayerStore((s) => s.sleepTimerOpen);
  const setSleepTimerOpen = usePlayerStore((s) => s.setSleepTimerOpen);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const isFavorite = useLibraryStore((s) => s.isFavorite);
  const addToQueue = useLibraryStore((s) => s.addToQueue);

  const track = engine.getCurrentTrack();
  const isPlaying = engine.isPlaying();
  const currentTime = engine.getCurrentTime();
  const duration = engine.getDuration();
  const loading = engine.getLoading();
  const error = engine.getError();
  const rate = engine.getRate();
  const volume = engine.getVolume();
  const repeatMode = engine.getRepeatMode();
  const sleepTimer = engine.getSleepTimer();
  const memorization = engine.getMemorization();

  if (!track) return null;

  const fav = isFavorite(track.id);

  const handleSeek = (value: number[]) => {
    engine.seek(value[0]);
  };

  const handleVolume = (value: number[]) => {
    engine.setVolume(value[0] / 100);
  };

  const handleRate = (r: number) => {
    engine.setRate(r);
  };

  const handleRepeat = () => {
    const modes: Array<"off" | "track" | "surah" | "next"> = ["off", "track", "surah", "next"];
    const idx = modes.indexOf(repeatMode);
    const next = modes[(idx + 1) % modes.length];
    engine.setRepeatMode(next);
  };

  const handleSleepTimer = (minutes: number) => {
    engine.startSleepTimer(minutes);
    setSleepTimerOpen(false);
  };

  const handleSleepTimerEndOfTrack = () => {
    engine.startSleepTimerEndOfTrack();
    setSleepTimerOpen(false);
  };

  return (
    <>
      {/* Mini player bar */}
      <div
        className={cn(
          "fixed bottom-16 left-0 right-0 z-50 md:bottom-0 transition-transform",
          expanded ? "translate-y-full opacity-0 pointer-events-none" : "translate-y-0"
        )}
      >
        <div className="mx-auto max-w-6xl px-2 pb-1 md:pb-3">
          <div className="glass rounded-2xl border border-gold/25 shadow-2xl shadow-black/25">
            {/* Progress bar — top of bar */}
            <div className="px-3 pt-2">
              <input
                type="range"
                min={0}
                max={duration || 0}
                value={currentTime}
                onChange={(e) => engine.seek(Number(e.target.value))}
                className={HAIRLINE_SLIDER}
                aria-label="شريط التقدم"
                style={{
                  background: `linear-gradient(to left, var(--accent) ${(currentTime / (duration || 1)) * 100}%, var(--muted) ${(currentTime / (duration || 1)) * 100}%)`,
                  borderRadius: "9999px",
                }}
              />
              <div className="flex justify-between px-1 mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Track info + controls */}
            <div className="flex items-center gap-2 px-3 py-2">
              {/* Track icon + title */}
              <button
                onClick={() => setExpanded(true)}
                className="flex flex-1 min-w-0 items-center gap-3 rounded-xl py-1 text-right transition-all active:scale-[0.98]"
                aria-label="فتح المشغل الكامل"
              >
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-md ring-1 ring-gold/40">
                  <TrackIcon category={track.category} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{track.title}</p>
                  <p className="quran-text truncate text-xs font-semibold text-muted-foreground">
                    {track.reciterOrSpeaker}
                  </p>
                  {memorization.enabled && (
                    <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-accent ring-1 ring-gold/30 dark:text-gold">
                      <GraduationCap className="h-2.5 w-2.5" />
                      تسميع {toArabicDigits(memorization.currentCount + 1)}/{toArabicDigits(memorization.targetCount)}
                      {memorization.pausingUntil && " • وقفة"}
                    </span>
                  )}
                </div>
              </button>

              {/* Mobile: play/pause + expand */}
              <div className="flex items-center gap-1 md:hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 rounded-full transition-all active:scale-90"
                  onClick={() => engine.togglePlay()}
                  aria-label={isPlaying ? "إيقاف" : "تشغيل"}
                  disabled={!!error}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current" />
                  )}
                </Button>
              </div>

              {/* Desktop: full controls */}
              <div className="hidden items-center gap-1 md:flex">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full transition-all hover:bg-gold/15 active:scale-90"
                  onClick={() => engine.previous()}
                  aria-label="السابق"
                >
                  <SkipForward className="h-4 w-4 rotate-180" />
                </Button>
                <Button
                  variant="default"
                  size="icon"
                  className="h-11 w-11 rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg shadow-primary/30 ring-2 ring-gold/50 transition-all hover:shadow-xl hover:shadow-primary/35 active:scale-90"
                  onClick={() => engine.togglePlay()}
                  aria-label={isPlaying ? "إيقاف" : "تشغيل"}
                  disabled={!!error}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full transition-all hover:bg-gold/15 active:scale-90"
                  onClick={() => engine.next()}
                  aria-label="التالي"
                >
                  <SkipForward className="h-4 w-4" />
                </Button>
              </div>

              {/* Right side: favorite + queue + more */}
              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-10 w-10 rounded-full transition-all active:scale-90 md:h-9 md:w-9",
                    fav && "text-primary hover:bg-gold/15"
                  )}
                  onClick={() => toggleFavorite(track)}
                  aria-label={fav ? "إزالة من المفضلة" : "إضافة للمفضلة"}
                >
                  <Heart className={cn("h-4 w-4", fav && "fill-current text-primary")} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden h-10 w-10 rounded-full transition-all hover:bg-gold/15 active:scale-90 md:flex md:h-9 md:w-9"
                  onClick={() => setQueueOpen(true)}
                  aria-label="قائمة الانتظار"
                >
                  <ListMusic className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full transition-all hover:bg-gold/15 active:scale-90 md:h-9 md:w-9"
                  onClick={() => setExpanded(true)}
                  aria-label="فتح المشغل الكامل"
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Error banner */}
            {error && (
              <div className="px-3 pb-2">
                <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="truncate">{error}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto ml-auto p-0"
                    onClick={() => engine.playTrack(track)}
                  >
                    إعادة المحاولة
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-screen expanded player */}
      <Sheet open={expanded} onOpenChange={setExpanded}>
        <SheetContent
          side="bottom"
          className="h-[100vh] overflow-hidden rounded-t-3xl border-gold/25 bg-background/90 p-0 backdrop-blur-2xl"
        >
          <ExpandedPlayer
            track={track}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            loading={loading}
            error={error}
            rate={rate}
            volume={volume}
            repeatMode={repeatMode}
            fav={fav}
            sleepTimer={sleepTimer}
            memorization={memorization}
            onTogglePlay={() => engine.togglePlay()}
            onSeek={(v) => engine.seek(v)}
            onVolume={(v) => engine.setVolume(v / 100)}
            onRate={(r) => engine.setRate(r)}
            onRepeat={() => {
              const modes: Array<"off" | "track" | "surah" | "next"> = ["off", "track", "surah", "next"];
              const idx = modes.indexOf(repeatMode);
              engine.setRepeatMode(modes[(idx + 1) % modes.length]);
            }}
            onPrevious={() => engine.previous()}
            onNext={() => engine.next()}
            onFav={() => toggleFavorite(track)}
            onAddQueue={() => addToQueue(track)}
            onClose={() => setExpanded(false)}
            onQueueOpen={() => {
              setExpanded(false);
              setQueueOpen(true);
            }}
            onSleepTimerOpen={() => setSleepTimerOpen(true)}
            onSleepTimerCancel={() => engine.cancelSleepTimer()}
            onStopMemorization={() => engine.stopMemorization()}
          />
        </SheetContent>
      </Sheet>

      {/* Queue sheet */}
      <Sheet open={queueOpen} onOpenChange={setQueueOpen}>
        <SheetContent side="left" className="w-full gap-0 p-0 sm:w-96">
          <SheetHeader className="relative border-b border-border/60 bg-gradient-to-bl from-primary/10 to-gold/10 py-4 pl-4 pr-14">
            <SheetTitle className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-gold/30">
                <ListMusic className="h-5 w-5" />
              </span>
              قائمة الانتظار
            </SheetTitle>
          </SheetHeader>
          <QueuePanel />
        </SheetContent>
      </Sheet>

      {/* Sleep timer dialog */}
      <Dialog open={sleepTimerOpen} onOpenChange={setSleepTimerOpen}>
        <DialogContent className={cn("gap-0 overflow-hidden rounded-2xl border-border/70 p-0 sm:max-w-sm", SHEET_ON_MOBILE)}>
          <div className="relative border-b border-border/60 bg-gradient-to-bl from-primary/8 via-transparent to-gold/10 py-4 pl-5 pr-14">
            <div className="absolute inset-0 pattern-arabesque opacity-20" aria-hidden="true" />
            <DialogHeader className="relative text-right">
              <DialogTitle className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-accent ring-1 ring-gold/30 dark:text-gold">
                  <Clock className="h-4.5 w-4.5" />
                </span>
                مؤقت النوم
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="space-y-1.5 px-4 py-4">
            {SLEEP_TIMES.map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => handleSleepTimer(min)}
                aria-label={`إيقاف التشغيل بعد ${min} دقيقة`}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border/70 px-4 py-2.5 text-sm transition-all hover:border-gold/40 hover:bg-accent/10 active:scale-[0.98]"
              >
                <Clock className="h-4 w-4 text-gold" />
                <span className="flex-1 text-right font-medium">{toArabicDigits(min)} دقيقة</span>
              </button>
            ))}
            <button
              type="button"
              onClick={handleSleepTimerEndOfTrack}
              aria-label="إيقاف التشغيل بعد نهاية المقطع الحالي"
              className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border/70 px-4 py-2.5 text-sm transition-all hover:border-gold/40 hover:bg-accent/10 active:scale-[0.98]"
            >
              <SkipForward className="h-4 w-4 rotate-180 text-gold" />
              <span className="flex-1 text-right font-medium">نهاية المقطع الحالي</span>
            </button>
            {sleepTimer.active && (
              <>
                <div className="mx-1 my-2 h-px bg-border" />
                <Button
                  variant="ghost"
                  className="min-h-11 w-full justify-center rounded-xl text-destructive transition-all hover:bg-destructive/10 active:scale-[0.98]"
                  onClick={() => {
                    engine.cancelSleepTimer();
                    setSleepTimerOpen(false);
                  }}
                >
                  إيقاف المؤقت
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ExpandedPlayer(props: {
  track: ReturnType<ReturnType<typeof getAudioEngine>["getCurrentTrack"]>;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  loading: boolean;
  error: string | null;
  rate: number;
  volume: number;
  repeatMode: "off" | "track" | "surah" | "next";
  fav: boolean;
  sleepTimer: ReturnType<ReturnType<typeof getAudioEngine>["getSleepTimer"]>;
  memorization: ReturnType<ReturnType<typeof getAudioEngine>["getMemorization"]>;
  onTogglePlay: () => void;
  onSeek: (v: number) => void;
  onVolume: (v: number) => void;
  onRate: (r: number) => void;
  onRepeat: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onFav: () => void;
  onAddQueue: () => void;
  onClose: () => void;
  onQueueOpen: () => void;
  onSleepTimerOpen: () => void;
  onSleepTimerCancel: () => void;
  onStopMemorization: () => void;
}) {
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);
  const track = props.track;

  useEffect(() => {
    if (!props.sleepTimer.active || !props.sleepTimer.endsAt) {
      // تصفير العدّاد داخل ردّ rAF وليس في جسم الأثر المتزامن
      const raf = requestAnimationFrame(() => setSleepRemaining(null));
      return () => cancelAnimationFrame(raf);
    }
    const update = () => {
      if (!props.sleepTimer.endsAt) return;
      const remaining = Math.max(0, props.sleepTimer.endsAt - Date.now());
      setSleepRemaining(Math.ceil(remaining / 60000));
    };
    update();
    const i = setInterval(update, 1000);
    return () => clearInterval(i);
  }, [props.sleepTimer]);

  if (!track) return null;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 pr-14">
        <Button
          variant="ghost"
          size="icon"
          onClick={props.onClose}
          aria-label="إغلاق المشغل الكامل"
          className="h-11 w-11 rounded-full transition-all active:scale-90"
        >
          <ChevronDown className="h-5 w-5" />
        </Button>
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full bg-gold",
              props.isPlaying && "animate-pulse"
            )}
            aria-hidden="true"
          />
          قيد التشغيل الآن
        </p>
        <Button
          variant="ghost"
          size="icon"
          onClick={props.onQueueOpen}
          aria-label="قائمة الانتظار"
          className="h-11 w-11 rounded-full transition-all active:scale-90"
        >
          <ListMusic className="h-5 w-5" />
        </Button>
      </div>

      {/* Cover art */}
      <div className="flex flex-1 items-center justify-center px-6">
        <div className="relative aspect-square w-full max-w-sm">
          {/* Gradient glow — breathes with playback */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute -inset-5 rounded-[3rem] bg-gradient-to-br from-primary/30 via-gold/25 to-accent/25 blur-2xl transition-opacity duration-700",
              props.isPlaying ? "opacity-100" : "opacity-40"
            )}
          />
          <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-primary via-primary to-accent shadow-2xl ring-1 ring-gold/50">
            <div className="absolute inset-0 pattern-arabesque opacity-40" aria-hidden="true" />
            <div
              className="absolute inset-3 rounded-[2rem] border border-primary-foreground/15"
              aria-hidden="true"
            />
            <div className="relative z-10 text-primary-foreground">
              <TrackIcon category={track.category} size="lg" />
            </div>
            {props.isPlaying && (
              <div className="absolute bottom-4 left-1/2 flex h-6 -translate-x-1/2 items-end gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="equalizer-bar w-1 rounded-full bg-primary-foreground/80"
                    style={{ height: "100%", animationDelay: `${i * 0.1}s` }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Track info */}
      <div className="px-6 py-4 text-center">
        <h2 className="quran-text mb-1 text-2xl font-bold">{track.title}</h2>
        <p className="quran-text text-base font-semibold text-foreground/75">
          {track.reciterOrSpeaker}
        </p>
        {track.category && (
          <Badge variant="secondary" className="mt-2 rounded-full px-3">
            {categoryLabel(track.category)}
          </Badge>
        )}
        {props.memorization.enabled && (
          <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-gold/15 px-3.5 py-1.5 text-xs text-accent ring-1 ring-gold/30 dark:text-gold">
            <GraduationCap className="h-3.5 w-3.5" />
            <span className="font-semibold">
              وضع التسميع — التكرار {toArabicDigits(props.memorization.currentCount + 1)} / {toArabicDigits(props.memorization.targetCount)}
            </span>
            {props.memorization.pauseMs > 0 && (
              <span className="opacity-70">
                • وقفة {toArabicDigits(Math.round(props.memorization.pauseMs / 1000))}ث
              </span>
            )}
            {props.memorization.pausingUntil && (
              <span className="animate-pulse opacity-70">• في الوقفة...</span>
            )}
            <button
              type="button"
              onClick={props.onStopMemorization}
              className="mr-1 rounded-full bg-accent/20 hover:bg-accent/30 px-2 py-0.5 text-[10px] transition-colors active:scale-90"
              aria-label="إيقاف وضع التسميع"
            >
              إيقاف
            </button>
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div className="px-6 py-3">
        <input
          type="range"
          min={0}
          max={props.duration || 0}
          value={props.currentTime}
          onChange={(e) => props.onSeek(Number(e.target.value))}
          className={HAIRLINE_SLIDER}
          aria-label="شريط التقدم"
          style={{
            background: `linear-gradient(to left, var(--accent) ${(props.currentTime / (props.duration || 1)) * 100}%, var(--muted) ${(props.currentTime / (props.duration || 1)) * 100}%)`,
            borderRadius: "9999px",
          }}
        />
        <div className="flex justify-between px-0.5 mt-1 text-xs tabular-nums text-muted-foreground">
          <span>{formatTime(props.currentTime)}</span>
          <span>{formatTime(props.duration)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="px-6 pb-4">
        <div className="mb-4 flex items-center justify-center gap-3 sm:gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={props.onFav}
            className={cn(
              "h-11 w-11 rounded-full transition-all active:scale-90",
              props.fav && "text-primary hover:bg-gold/15"
            )}
            aria-label={props.fav ? "إزالة من المفضلة" : "إضافة للمفضلة"}
          >
            <Heart className={cn("h-5 w-5", props.fav && "fill-current text-primary")} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={props.onPrevious}
            className="h-12 w-12 rounded-full border border-border bg-card/60 transition-all hover:bg-gold/10 hover:border-gold/40 active:scale-90"
            aria-label="السابق"
          >
            <SkipForward className="h-6 w-6 rotate-180" />
          </Button>
          <Button
            variant="default"
            size="icon"
            onClick={props.onTogglePlay}
            className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-xl shadow-primary/40 ring-2 ring-gold/50 transition-all hover:shadow-2xl hover:shadow-primary/45 active:scale-95"
            aria-label={props.isPlaying ? "إيقاف" : "تشغيل"}
            disabled={!!props.error}
          >
            {props.loading ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : props.isPlaying ? (
              <Pause className="h-7 w-7 fill-current" />
            ) : (
              <Play className="h-7 w-7 fill-current" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={props.onNext}
            className="h-12 w-12 rounded-full border border-border bg-card/60 transition-all hover:bg-gold/10 hover:border-gold/40 active:scale-90"
            aria-label="التالي"
          >
            <SkipForward className="h-6 w-6" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-full transition-all active:scale-90"
                aria-label="المزيد من الخيارات"
              >
                <Plus className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center">
              <DropdownMenuItem onClick={props.onAddQueue}>
                <ListMusic className="ml-2 h-4 w-4" />
                إضافة لقائمة الانتظار
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Secondary controls */}
        <div className="flex items-center justify-center gap-2">
          {/* Repeat */}
          <Button
            variant="ghost"
            size="icon"
            onClick={props.onRepeat}
            className={cn(
              "h-11 w-11 rounded-full transition-all hover:bg-gold/15 active:scale-90",
              props.repeatMode !== "off" && "bg-gold/10 text-primary ring-1 ring-gold/40"
            )}
            aria-label="وضع التكرار"
          >
            {props.repeatMode === "track" ? (
              <Repeat1 className="h-5 w-5" />
            ) : (
              <Repeat className="h-5 w-5" />
            )}
          </Button>

          {/* Speed */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-11 rounded-full border border-border bg-card/50 px-4 font-semibold tabular-nums transition-all hover:bg-gold/10 hover:border-gold/40 active:scale-95"
                aria-label="سرعة التشغيل"
              >
                <Gauge className="ml-1 h-4 w-4" />
                {props.rate}x
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>سرعة التشغيل</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {RATES.map((r) => (
                <DropdownMenuItem
                  key={r}
                  onClick={() => props.onRate(r)}
                  className={cn(props.rate === r && "bg-primary/10 text-primary")}
                >
                  {r}x
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sleep timer */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => props.sleepTimer.active ? props.onSleepTimerCancel() : props.onSleepTimerOpen()}
            className={cn(
              "relative h-11 w-11 rounded-full transition-all hover:bg-gold/15 active:scale-90",
              props.sleepTimer.active && "bg-gold/10 text-primary ring-1 ring-gold/40"
            )}
            aria-label="مؤقت النوم"
          >
            <Clock className="h-5 w-5" />
            {sleepRemaining !== null && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground ring-2 ring-background">
                {sleepRemaining}
              </span>
            )}
          </Button>

          {/* Volume */}
          <div className="flex w-28 items-center gap-2 sm:w-32">
            <VolumeX className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
            <Slider
              value={[props.volume * 100]}
              onValueChange={(v) => props.onVolume(v[0])}
              max={100}
              step={1}
              aria-label="مستوى الصوت"
            />
            <Volume2 className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          </div>
        </div>

        {props.error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{props.error}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-auto mr-auto p-0"
              onClick={() => getAudioEngine().playTrack(track)}
            >
              إعادة المحاولة
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function QueuePanel() {
  const queue = useLibraryStore((s) => s.queue);
  const removeFromQueue = useLibraryStore((s) => s.removeFromQueue);
  const playQueue = useLibraryStore((s) => s.playQueue);
  const clearQueue = useLibraryStore((s) => s.clearQueue);
  const engine = useAudioEngineState();
  const currentIndex = engine.getQueueIndex();

  if (queue.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center p-6 text-center">
        <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/60 ring-1 ring-gold/20">
          <ListMusic className="h-7 w-7 text-muted-foreground/50" />
        </span>
        <p className="font-medium text-muted-foreground">قائمة الانتظار فارغة</p>
        <p className="mt-1 text-xs text-muted-foreground/70">
          أضف المحتوى من زر &quot;+&quot; في المشغل
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2">
        <span className="text-sm text-muted-foreground">{toArabicDigits(queue.length)} عنصر</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearQueue}
          className="h-9 rounded-full text-destructive transition-all hover:bg-destructive/10 active:scale-95"
        >
          مسح الكل
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto py-1.5">
        {queue.map((item, idx) => (
          <div
            key={`${item.trackId}-${idx}`}
            className={cn(
              "mx-2 my-0.5 flex cursor-pointer items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-all hover:bg-muted/60 active:scale-[0.99]",
              idx === currentIndex && "border-gold/40 bg-primary/10"
            )}
            onClick={() => playQueue(idx)}
          >
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent ring-1 ring-gold/30">
              <TrackIcon category={item.category} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{item.title}</p>
              <p className="truncate text-xs text-muted-foreground">{item.reciterOrSpeaker}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 flex-shrink-0 rounded-full text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive active:scale-90"
              onClick={(e) => {
                e.stopPropagation();
                removeFromQueue(idx);
              }}
              aria-label={`إزالة ${item.title} من القائمة`}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TrackIcon({
  category,
  size = "sm",
}: {
  category?: string;
  size?: "sm" | "lg";
}) {
  const cls = size === "lg" ? "h-24 w-24" : "h-5 w-5 sm:h-6 sm:w-6";
  const stroke = size === "lg" ? 1 : 1.8;
  switch (category) {
    case "quran":
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={stroke}>
          <path d="M12 4v16M4 6c2 0 4 1 8 2 4-1 6-2 8-2v12c-2 0-4 1-8 2-4-1-6-2-8-2V6z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "ruqyah":
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={stroke}>
          <path d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "morning-azkar":
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={stroke}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" strokeLinecap="round" />
        </svg>
      );
    case "evening-azkar":
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={stroke}>
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "salawat":
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={stroke}>
          <path d="M12 21s-7-4.5-9.5-9C0 7 4 3 7 4.5c2 1 5 4.5 5 4.5s3-3.5 5-4.5C20 3 24 7 21.5 12c-2.5 4.5-9.5 9-9.5 9z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={stroke}>
          <path d="M9 18V5l12-2v13" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
  }
}

function categoryLabel(c: string): string {
  switch (c) {
    case "quran": return "القرآن الكريم";
    case "ruqyah": return "الرقية الشرعية";
    case "morning-azkar": return "أذكار الصباح";
    case "evening-azkar": return "أذكار المساء";
    case "salawat": return "الصلاة على النبي ﷺ";
    case "adhkar-general": return "أذكار";
    default: return c;
  }
}
