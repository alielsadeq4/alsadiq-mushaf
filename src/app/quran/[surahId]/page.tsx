"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Play,
  ArrowRight,
  ArrowLeft,
  Download,
  Heart,
  Plus,
  Loader2,
  CheckCircle,
  FileText,
  Share2,
  GraduationCap,
  Repeat,
  Square,
  ListMusic,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { getSurahById } from "@/data/surahs";
import { RECITERS } from "@/data/reciters";
import { buildAyahTrack } from "@/lib/providers/contentProvider";
import {
  playSurah,
  playAyahRange,
  playAyahMemorization,
  playAyahRangeMemorization,
  stopMemorization,
} from "@/lib/audio/playback";
import { downloadSurah } from "@/lib/audio/downloads";
import { downloadsStorage } from "@/lib/storage";
import { useAudioEngineState } from "@/stores/player";
import { usePlayerStore } from "@/stores/player";
import { useLibraryStore } from "@/stores/library";
import { QuranTextView } from "@/components/quran/quran-text-view";
import { shareSurah } from "@/lib/share";
import { cn } from "@/lib/utils";

/** Arabic-Indic digits for ornamental numerals (visual only) */
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
function toArabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

/* SDS-2: dialogs read as full-width bottom sheets on phones */
const SHEET_ON_MOBILE =
  "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:right-0 max-sm:w-full max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:border-x-0 max-sm:border-b-0 max-sm:slide-in-from-bottom-6";

export default function SurahDetailPage() {
  return (
    <Suspense fallback={<SurahDetailSkeleton />}>
      <SurahDetailContent />
    </Suspense>
  );
}

function SurahDetailSkeleton() {
  return (
    <div className="space-y-4 animate-fade-in-up pb-8">
      <div className="h-44 rounded-3xl bg-muted animate-pulse" />
      <div className="h-28 rounded-3xl bg-muted/70 animate-pulse" />
      <div className="h-64 rounded-3xl bg-muted/50 animate-pulse" />
    </div>
  );
}

function SurahDetailContent() {
  const params = useParams<{ surahId: string }>();
  const searchParams = useSearchParams();
  const surahId = parseInt(params.surahId, 10);
  const surah = getSurahById(surahId);

  // Deep link: /quran/2?ayah=255
  const deepLinkAyah = useMemo(() => {
    const raw = searchParams?.get("ayah");
    if (!raw) return 0;
    const n = parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 1) return 0;
    return Math.min(n, surah?.ayahCount || 1);
  }, [searchParams, surah?.ayahCount]);

  const reciterId = usePlayerStore((s) => s.reciterId);
  const setReciterId = usePlayerStore((s) => s.setReciterId);
  const addToQueue = useLibraryStore((s) => s.addToQueue);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const isFavorite = useLibraryStore((s) => s.isFavorite);

  // Track currently playing ayah for text sync
  const engine = useAudioEngineState();
  const currentEngineTrack = engine.getCurrentTrack();
  const currentPlayingAyah =
    currentEngineTrack?.surahId === surahId && currentEngineTrack?.ayahStart
      ? currentEngineTrack.ayahStart
      : 0;

  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(Math.min(7, surah?.ayahCount || 1));
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  // Memorization (Hifdh) mode state
  const [memoOpen, setMemoOpen] = useState(false);
  const [memoFromAyah, setMemoFromAyah] = useState(1);
  const [memoToAyah, setMemoToAyah] = useState(1);
  const [memoRepeats, setMemoRepeats] = useState(5);
  const [memoPauseSec, setMemoPauseSec] = useState(0);
  const memo = engine.getMemorization();

  // Check if surah is downloaded
  useEffect(() => {
    const checkDownloaded = async () => {
      const all = await downloadsStorage.getAll();
      const surahAyahCount = surah?.ayahCount || 0;
      const matchingTracks = all.filter((d) => d.surahId === surahId);
      setDownloaded(matchingTracks.length >= surahAyahCount && surahAyahCount > 0);
    };
    checkDownloaded();
  }, [surahId, surah?.ayahCount, downloading]);

  const handleDownload = async () => {
    if (!surah) return;
    setDownloading(true);
    try {
      await downloadSurah(surahId, reciterId, surah.name);
      setDownloaded(true);
    } finally {
      setDownloading(false);
    }
  };

  // Build the full surah track (for display purposes) — قبل أي early return (قاعدة hooks)
  const surahTrack = useMemo(() => {
    if (!surah) {
      return {
        id: `surah-${surahId}-${reciterId}`,
        title: "",
        category: "quran" as const,
        contentType: "surah" as const,
        reciterOrSpeaker: "",
        audioUrl: "",
        surahId,
        ayahStart: 1,
        ayahEnd: 0,
        downloadAllowed: true,
        verified: true,
      };
    }
    return {
      id: `surah-${surahId}-${reciterId}`,
      title: `سورة ${surah.name}`,
      category: "quran" as const,
      contentType: "surah" as const,
      reciterOrSpeaker: RECITERS.find((r) => r.id === reciterId)?.arabicName || "",
      audioUrl: "",
      surahId,
      ayahStart: 1,
      ayahEnd: surah.ayahCount,
      downloadAllowed: true,
      verified: true,
    };
  }, [surahId, reciterId, surah]);

  if (!surah) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">السورة غير موجودة</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/quran">العودة للقرآن</Link>
        </Button>
      </div>
    );
  }

  const fav = isFavorite(surahTrack.id);

  const handlePlayRange = () => {
    if (fromAyah > toAyah) {
      playAyahRange(surahId, toAyah, fromAyah, reciterId);
    } else {
      playAyahRange(surahId, fromAyah, toAyah, reciterId);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-28 md:pb-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground p-6 shadow-xl shadow-primary/25">
        <div className="absolute inset-0 pattern-arabesque opacity-25" aria-hidden="true" />
        <div
          className="absolute -top-20 -left-20 h-52 w-52 rounded-full bg-primary-foreground/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative z-10">
          <Link
            href="/quran"
            aria-label="العودة إلى فهرس القرآن"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary-foreground/10 px-3 -ms-1 text-sm text-primary-foreground/85 transition-all hover:bg-primary-foreground/20 hover:text-primary-foreground active:scale-95"
          >
            <ArrowRight className="h-4 w-4" />
            العودة للقرآن
          </Link>
          <div className="mt-4 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-4">
              {/* Ornamental diamond medallion with surah number */}
              <div className="relative h-16 w-16 flex-shrink-0 sm:h-[4.5rem] sm:w-[4.5rem]">
                <svg
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full text-gold drop-shadow"
                >
                  <path
                    d="M24 2 L46 14 L46 34 L24 46 L2 34 L2 14 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    opacity="0.8"
                  />
                  <path
                    d="M24 8 L40 17.5 L40 30.5 L24 40 L8 30.5 L8 17.5 Z"
                    fill="currentColor"
                    opacity="0.18"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary-foreground">
                    {toArabicDigits(surah.id)}
                  </span>
                </div>
              </div>
              <div className="min-w-0">
                <h1
                  className="quran-text text-3xl font-bold leading-snug sm:text-4xl"
                  style={{ textShadow: "0 2px 14px rgba(0,0,0,0.28)" }}
                >
                  {surah.name}
                </h1>
                <p className="mt-1 text-sm text-primary-foreground/85">
                  {surah.nameLatin} — {surah.nameTranslation}
                </p>
              </div>
            </div>
            {/* Header actions: share + download */}
            <div className="flex shrink-0 flex-col gap-2">
              <button
                type="button"
                onClick={() => void shareSurah(surahId)}
                title="مشاركة رابط السورة"
                aria-label="مشاركة رابط السورة"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-foreground/15 backdrop-blur-sm transition-all hover:bg-primary-foreground/25 active:scale-90"
              >
                <Share2 className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                title={
                  downloading
                    ? "جاري التنزيل..."
                    : downloaded
                      ? "تم التنزيل"
                      : "تنزيل السورة للعمل offline"
                }
                aria-label={
                  downloading
                    ? "جاري التنزيل..."
                    : downloaded
                      ? "تم التنزيل"
                      : "تنزيل السورة للعمل offline"
                }
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-sm transition-all active:scale-90 disabled:opacity-60",
                  downloaded
                    ? "bg-emerald-500/20 text-emerald-100 dark:text-emerald-300"
                    : "bg-primary-foreground/15 hover:bg-primary-foreground/25"
                )}
              >
                {downloading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : downloaded ? (
                  <CheckCircle className="h-5 w-5" />
                ) : (
                  <Download className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge className="rounded-full border border-primary-foreground/25 bg-primary-foreground/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              {toArabicDigits(surah.ayahCount)} آية
            </Badge>
            <Badge className="rounded-full border border-primary-foreground/25 bg-primary-foreground/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              {surah.revelationType === "meccan" ? "مكية" : "مدنية"}
            </Badge>
            <Badge className="rounded-full border border-primary-foreground/25 bg-primary-foreground/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              الجزء {surah.juzList.map((j) => toArabicDigits(j)).join("، ")}
            </Badge>
          </div>
        </div>
      </div>

      {/* Play full surah */}
      <Card className="rounded-2xl border-border/70 p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-gold/30">
            <ListMusic className="h-4.5 w-4.5" />
          </span>
          <h3 className="text-sm font-bold">تشغيل السورة كاملة</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={reciterId} onValueChange={setReciterId}>
            <SelectTrigger className="h-11 w-full rounded-xl sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RECITERS.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.arabicName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={() => playSurah(surahId, reciterId)}
            className="h-11 rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-gold/50 transition-all hover:shadow-xl hover:shadow-primary/35 active:scale-95"
          >
            <Play className="h-4 w-4 fill-current" />
            تشغيل السورة كاملة
          </Button>
          <Button
            variant="outline"
            onClick={() => addToQueue(surahTrack)}
            aria-label="إضافة السورة إلى طابور الانتظار"
            title="إضافة إلى الطابور"
            className="h-11 rounded-full transition-all active:scale-95"
          >
            <Plus className="h-4 w-4" />
            طابور
          </Button>
          <Button
            variant="outline"
            onClick={() => toggleFavorite(surahTrack)}
            aria-label={fav ? "إزالة السورة من المفضلة" : "إضافة السورة إلى المفضلة"}
            className={cn(
              "h-11 w-11 rounded-full p-0 transition-all active:scale-90",
              fav && "border-gold/50 bg-gold/10"
            )}
          >
            <Heart className={cn("h-4 w-4", fav && "fill-current text-primary")} />
          </Button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          سيتم بناء قائمة انتظار من {toArabicDigits(surah.ayahCount)} آية وتشغيلها بالترتيب تلقائيًا.
        </p>
      </Card>

      {/* Play ayah range */}
      <Card className="rounded-2xl border-border/70 p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-gold/30">
            <Play className="h-4.5 w-4.5" />
          </span>
          <h3 className="text-sm font-bold">تشغيل مدى محدد من الآيات</h3>
        </div>
        <div className="grid grid-cols-2 gap-3 items-end sm:grid-cols-4">
          <div>
            <Label htmlFor="from-ayah" className="text-xs">من آية</Label>
            <Input
              id="from-ayah"
              type="number"
              min={1}
              max={surah.ayahCount}
              value={fromAyah}
              onChange={(e) => setFromAyah(Math.max(1, Math.min(surah.ayahCount, parseInt(e.target.value) || 1)))}
              className="mt-1.5 h-11 rounded-xl bg-background/70 text-center"
            />
          </div>
          <div>
            <Label htmlFor="to-ayah" className="text-xs">إلى آية</Label>
            <Input
              id="to-ayah"
              type="number"
              min={1}
              max={surah.ayahCount}
              value={toAyah}
              onChange={(e) => setToAyah(Math.max(1, Math.min(surah.ayahCount, parseInt(e.target.value) || 1)))}
              className="mt-1.5 h-11 rounded-xl bg-background/70 text-center"
            />
          </div>
          <div className="col-span-2 sm:col-span-2">
            <Button
              onClick={handlePlayRange}
              className="h-11 w-full rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-gold/50 transition-all hover:shadow-xl hover:shadow-primary/35 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              تشغيل المدى ({toArabicDigits(Math.abs(toAyah - fromAyah) + 1)} آية)
            </Button>
          </div>
        </div>
      </Card>

      {/* Memorization (Hifdh) mode */}
      <Card className="rounded-2xl border-gold/25 p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 rounded-2xl bg-gold/15 p-2.5 ring-1 ring-gold/30">
            <GraduationCap className="h-5 w-5 text-accent dark:text-gold" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold">وضع التسميع والحفظ</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              كرّر آية أو مدى آيات عددًا محددًا مع فاصل صمت بين التكرارات — يعينك على
              الحفظ والتدبر. سيتقدم الصوت تلقائيًا للآية التالية بعد اكتمال العدد.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm" className="rounded-full transition-all active:scale-95" onClick={() => {
                // Reset to sensible defaults for this surah
                setMemoFromAyah(1);
                setMemoToAyah(Math.min(1, surah.ayahCount));
                setMemoRepeats(5);
                setMemoPauseSec(0);
                setMemoOpen(true);
              }}>
                <GraduationCap className="h-4 w-4" />
                ابدأ وضع التسميع
              </Button>
              {memo.enabled && (
                <>
                  <Badge className="gap-1 rounded-full bg-gold/15 text-accent ring-1 ring-gold/30 dark:text-gold">
                    <Repeat className="h-3 w-3" />
                    مفعّل — {toArabicDigits(memo.currentCount + 1)} / {toArabicDigits(memo.targetCount)}
                    {memo.pauseMs > 0 && ` • وقفة ${toArabicDigits(Math.round(memo.pauseMs / 1000))}ث`}
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => stopMemorization()}
                    className="rounded-full text-destructive transition-all hover:text-destructive active:scale-95"
                  >
                    <Square className="h-3.5 w-3.5" />
                    إيقاف الوضع
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Memorization dialog */}
      <Dialog open={memoOpen} onOpenChange={setMemoOpen}>
        <DialogContent
          className={cn(
            "gap-0 overflow-hidden rounded-2xl border-border/70 p-0 sm:max-w-md",
            SHEET_ON_MOBILE
          )}
        >
          <div className="relative border-b border-border/60 bg-gradient-to-bl from-primary/8 via-transparent to-gold/10 py-4 pl-5 pr-14">
            <div className="absolute inset-0 pattern-arabesque opacity-20" aria-hidden="true" />
            <DialogHeader className="relative text-right">
              <DialogTitle className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-accent ring-1 ring-gold/30 dark:text-gold">
                  <GraduationCap className="h-4.5 w-4.5" />
                </span>
                إعدادات وضع التسميع
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-relaxed">
                اختر مدى الآيات وعدد التكرارات والوقفة بينها. سيبدأ التشغيل فور تأكيدك.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="grid grid-cols-2 gap-3 px-5 py-4">
            <div>
              <Label htmlFor="memo-from" className="text-xs">من آية</Label>
              <Input
                id="memo-from"
                type="number"
                min={1}
                max={surah.ayahCount}
                value={memoFromAyah}
                onChange={(e) =>
                  setMemoFromAyah(Math.max(1, Math.min(surah.ayahCount, parseInt(e.target.value) || 1)))
                }
                className="mt-1.5 h-11 rounded-xl bg-background/70 text-center"
              />
            </div>
            <div>
              <Label htmlFor="memo-to" className="text-xs">إلى آية</Label>
              <Input
                id="memo-to"
                type="number"
                min={1}
                max={surah.ayahCount}
                value={memoToAyah}
                onChange={(e) =>
                  setMemoToAyah(Math.max(1, Math.min(surah.ayahCount, parseInt(e.target.value) || 1)))
                }
                className="mt-1.5 h-11 rounded-xl bg-background/70 text-center"
              />
            </div>
            <div>
              <Label htmlFor="memo-repeats" className="text-xs">عدد التكرارات لكل آية</Label>
              <Input
                id="memo-repeats"
                type="number"
                min={1}
                max={100}
                value={memoRepeats}
                onChange={(e) =>
                  setMemoRepeats(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))
                }
                className="mt-1.5 h-11 rounded-xl bg-background/70 text-center"
              />
            </div>
            <div>
              <Label htmlFor="memo-pause" className="text-xs">الوقفة بين التكرارات (ثانية)</Label>
              <Input
                id="memo-pause"
                type="number"
                min={0}
                max={60}
                value={memoPauseSec}
                onChange={(e) =>
                  setMemoPauseSec(Math.max(0, Math.min(60, parseInt(e.target.value) || 0)))
                }
                className="mt-1.5 h-11 rounded-xl bg-background/70 text-center"
              />
            </div>
          </div>

          <div className="mx-5 mb-4 rounded-xl border border-border/60 bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
            <p className="mb-1 font-semibold text-foreground">ملاحظات:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>القارئ الحالي: {RECITERS.find((r) => r.id === reciterId)?.arabicName || "—"}</li>
              <li>إذا كان &quot;من = إلى&quot; سيتم تكرار آية واحدة فقط.</li>
              <li>وقفة 0 = إعادة فورية دون صمت. جرب 2-3 ثوانٍ للحفظ.</li>
              <li>يمكنك إيقاف الوضع من هنا أو من شارة التسميع في المشغل.</li>
            </ul>
          </div>

          <DialogFooter className="gap-2 border-t border-border/60 bg-muted/30 px-5 py-4 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setMemoOpen(false)}
              className="rounded-full transition-all active:scale-95"
            >
              إلغاء
            </Button>
            <Button
              onClick={() => {
                const from = Math.min(memoFromAyah, memoToAyah);
                const to = Math.max(memoFromAyah, memoToAyah);
                if (from === to) {
                  void playAyahMemorization(surahId, from, reciterId, memoRepeats, memoPauseSec);
                } else {
                  void playAyahRangeMemorization(surahId, from, to, reciterId, memoRepeats, memoPauseSec);
                }
                setMemoOpen(false);
              }}
              className="rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-gold/50 transition-all hover:shadow-xl hover:shadow-primary/35 active:scale-95"
            >
              <GraduationCap className="h-4 w-4" />
              ابدأ التسميع
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ayahs list */}
      <Card className="rounded-2xl border-border/70 p-4 shadow-sm sm:p-5">
        <h3 className="mb-1 text-sm font-bold">الآيات ({toArabicDigits(surah.ayahCount)})</h3>
        <p className="mb-3 text-xs text-muted-foreground">
          اضغط على أي آية لتشغيلها من هذه الآية إلى نهاية السورة
        </p>
        <div className="grid max-h-96 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: surah.ayahCount }, (_, i) => i + 1).map((ayahNum, idx) => {
            const track = buildAyahTrack(surahId, ayahNum, reciterId);
            if (!track) return null;
            return (
              <button
                key={ayahNum}
                onClick={() => playAyahRange(surahId, ayahNum, surah.ayahCount, reciterId)}
                aria-label={`تشغيل من الآية ${ayahNum} إلى نهاية السورة`}
                className="group flex animate-fade-in-up items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-1.5 text-right transition-all hover:border-gold/30 hover:bg-muted/50 active:scale-[0.98]"
                style={{
                  animationDelay: `${Math.min(idx * 20, 200)}ms`,
                  animationFillMode: "both",
                }}
              >
                <span className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center">
                  <svg viewBox="0 0 36 36" aria-hidden="true" className="absolute inset-0 h-full w-full text-gold/60 transition-colors group-hover:text-gold">
                    <circle cx="18" cy="18" r="16.5" fill="none" stroke="currentColor" strokeWidth="1.25" />
                  </svg>
                  <span className="text-[11px] font-bold text-foreground/80">
                    {toArabicDigits(ayahNum)}
                  </span>
                </span>
                <span className="flex-1 truncate text-xs text-muted-foreground">
                  آية {toArabicDigits(ayahNum)}
                </span>
                <Play className="h-3.5 w-3.5 -translate-x-1 text-gold opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
              </button>
            );
          })}
        </div>
      </Card>

      {/* Quran text with audio sync */}
      <Card className="rounded-2xl border-border/70 p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-accent ring-1 ring-gold/30 dark:text-gold">
            <FileText className="h-4.5 w-4.5" />
          </span>
          <h3 className="text-sm font-bold">
            نص السورة {currentPlayingAyah > 0 && `(الآية ${currentPlayingAyah} قيد التلاوة)`}
          </h3>
        </div>
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          نص المصحف عثماني متزامن مع الصوت — تُميَّز الآية الجاري تلاوتها تلقائيًا وتُتبع أثناء التشغيل
        </p>
        <QuranTextView
          surahId={surahId}
          currentAyah={currentPlayingAyah}
          initialAyah={deepLinkAyah}
          autoScroll
          onPlayAyah={(ayah) => playAyahRange(surahId, ayah, surah.ayahCount, reciterId)}
        />
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-2">
        {surahId > 1 ? (
          <Button asChild variant="outline" size="sm" className="h-11 rounded-full px-4 transition-all active:scale-95">
            <Link href={`/quran/${surahId - 1}`} aria-label="الانتقال إلى السورة السابقة">
              <ArrowRight className="h-4 w-4" />
              السورة السابقة
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {surahId < 114 ? (
          <Button asChild variant="outline" size="sm" className="h-11 rounded-full px-4 transition-all active:scale-95">
            <Link href={`/quran/${surahId + 1}`} aria-label="الانتقال إلى السورة التالية">
              السورة التالية
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
