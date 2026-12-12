"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import {
  Library,
  Heart,
  Clock,
  Download,
  ListMusic,
  History,
  TrendingUp,
  Play,
  Trash2,
  Target,
  X,
  HardDrive,
  Loader2,
  CheckCircle,
  Sun,
  CalendarDays,
  CalendarRange,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useLibraryStore } from "@/stores/library";
import { usePlayerStore } from "@/stores/player";
import { getAudioEngine } from "@/lib/audio/engine";
import { sessionStorage } from "@/lib/storage";
import { downloadsStorage } from "@/lib/storage";
import {
  downloadTrack,
  deleteDownload,
  getDownloadedUrl,
  formatSize,
  subscribeToDownloads,
  type DownloadProgress,
} from "@/lib/audio/downloads";
import { buildSurahTrack } from "@/lib/providers/contentProvider";
import { playSurah } from "@/lib/audio/playback";
import { cn } from "@/lib/utils";
import type { AudioTrack, Category, DownloadedTrack } from "@/types/content";

export default function LibraryPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-muted-foreground">جارٍ التحميل...</div>}>
      <LibraryContent />
    </Suspense>
  );
}

// ===== SDS-2 shared visual primitives (page-local) =====

/** GlassCard — glass surface with a soft brand-tinted lift on hover. */
function GlassCard({
  children,
  className,
  delay,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <Card
      className={cn(
        "rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-sm transition-all duration-300",
        "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5",
        typeof delay === "number" && delay > 0 && "animate-fade-in-up",
        className
      )}
      style={
        typeof delay === "number" && delay > 0
          ? { animationDelay: `${Math.min(delay, 5) * 50}ms`, animationFillMode: "both" }
          : undefined
      }
    >
      {children}
    </Card>
  );
}

/** StatChip — compact numeric summary tile. */
function StatChip({
  icon: Icon,
  label,
  value,
  delay = 0,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  label: string;
  value: string;
  delay?: number;
}) {
  return (
    <div
      className="animate-fade-in-up flex flex-col items-center gap-1.5 rounded-2xl border border-border/60 bg-muted/30 px-2 py-3 text-center"
      style={{ animationDelay: `${Math.min(delay, 5) * 50}ms`, animationFillMode: "both" }}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <p className="text-base font-bold leading-none tabular-nums">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

/** ProgressRing — circular progress with the brand gold→burgundy gradient. */
function ProgressRing({
  percent,
  size = 76,
  stroke = 7,
  children,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`التقدم ${Math.round(clamped)} بالمئة`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#sds-ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          className="transition-[stroke-dashoffset] duration-500"
        />
        <defs>
          <linearGradient id="sds-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--gold)" />
            <stop offset="100%" stopColor="var(--burgundy)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/** TypeBadge — category badge with a brand-tinted style per content type. */
const CATEGORY_BADGE_STYLES: Record<string, string> = {
  quran: "border-primary/25 bg-primary/10 text-primary",
  ruqyah: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  "morning-azkar": "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "evening-azkar": "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  salawat: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
};

function TypeBadge({ category }: { category: Category }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "shrink-0 rounded-full border px-2 text-[10px] font-medium",
        CATEGORY_BADGE_STYLES[category] || "border-border bg-muted/40 text-muted-foreground"
      )}
    >
      {categoryLabel(category)}
    </Badge>
  );
}

function LibraryContent() {
  const params = useSearchParams();
  const initialTab = params.get("tab") || "favorites";

  const favorites = useLibraryStore((s) => s.favorites);
  const queue = useLibraryStore((s) => s.queue);
  const history = useLibraryStore((s) => s.history);
  const continueListening = useLibraryStore((s) => s.continueListening);
  const removeFromFavorites = useLibraryStore((s) => s.removeFromFavorites);
  const removeFromQueue = useLibraryStore((s) => s.removeFromQueue);
  const moveQueueItem = useLibraryStore((s) => s.moveQueueItem);
  const playQueue = useLibraryStore((s) => s.playQueue);
  const removeFromHistory = useLibraryStore((s) => s.removeFromHistory);
  const clearHistory = useLibraryStore((s) => s.clearHistory);

  const [sessions, setSessions] = useState<any[]>([]);
  const [downloads, setDownloads] = useState<DownloadedTrack[]>([]);
  const [storageInfo, setStorageInfo] = useState({ usage: 0, quota: 0 });
  const [progress, setProgress] = useState<Record<string, DownloadProgress>>({});

  // قراءة جلسات الاستماع بعد التركيب — setState داخل ردّ rAF وليس في جسم الأثر
  // المتزامن؛ refreshDownloads معرّفة قبل الأثر (وإلا فوهو وصول قبل التصريح).
  const refreshDownloads = async () => {
    const all = await downloadsStorage.getAll();
    setDownloads(all);
    const info = await downloadsStorage.estimateStorage();
    setStorageInfo(info);
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setSessions(sessionStorage.getAll());
      void refreshDownloads();
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const unsub = subscribeToDownloads((p) => {
      setProgress((prev) => ({ ...prev, [p.trackId]: p }));
      if (p.status === "completed") {
        setTimeout(() => {
          setProgress((prev) => {
            const next = { ...prev };
            delete next[p.trackId];
            return next;
          });
        }, 2000);
        refreshDownloads();
      }
    });
    return unsub;
  }, []);

  const handlePlayFavorite = async (fav: typeof favorites[0]) => {
    const track: AudioTrack = {
      id: fav.trackId,
      title: fav.title,
      category: fav.category,
      contentType: "audio-clip",
      reciterOrSpeaker: fav.reciterOrSpeaker,
      audioUrl: fav.audioUrl,
      surahId: fav.surahId,
      ayahStart: fav.ayahStart,
      ayahEnd: fav.ayahEnd,
      downloadAllowed: false,
      verified: true,
    };

    // If this is a surah track, use the queue builder
    if (fav.surahId && fav.category === "quran" && fav.ayahEnd && fav.ayahEnd > 1) {
      // Check if downloaded
      const downloaded = downloads.find((d) => d.trackId === fav.trackId);
      if (downloaded) {
        const url = await getDownloadedUrl(downloaded.blobKey);
        if (url) {
          // Use downloaded blob
          getAudioEngine().playTrack({ ...track, audioUrl: url });
          return;
        }
      }
      // Otherwise play from CDN via queue
      playSurah(fav.surahId, usePlayerStore.getState().reciterId);
    } else {
      getAudioEngine().playTrack(track);
    }
  };

  const handleDeleteDownload = async (download: DownloadedTrack) => {
    if (confirm(`حذف "${download.title}" من التنزيلات؟`)) {
      await deleteDownload(download.id, download.blobKey);
      refreshDownloads();
    }
  };

  const todaySeconds = sessions.find((s) => s.date === new Date().toISOString().slice(0, 10))?.totalSeconds || 0;
  const weekSeconds = sessions
    .filter((s) => {
      const d = new Date(s.date);
      const now = new Date();
      const diff = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
      return diff <= 7;
    })
    .reduce((sum, s) => sum + s.totalSeconds, 0);
  const monthSeconds = sessions
    .filter((s) => {
      const d = new Date(s.date);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, s) => sum + s.totalSeconds, 0);

  const storagePercent = storageInfo.quota > 0 ? Math.min(100, (storageInfo.usage / storageInfo.quota) * 100) : 0;

  return (
    <div className="animate-fade-in-up space-y-6 pb-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground shadow-lg shadow-primary/15">
        <div className="absolute inset-0 pattern-arabesque opacity-20" />
        <div className="relative z-10">
          <Badge variant="secondary" className="mb-2 border-0 bg-primary-foreground/20 text-primary-foreground">
            <Library className="ml-1 h-3 w-3" />
            مكتبتي
          </Badge>
          <h1 className="mb-2 text-3xl font-bold">مكتبتي</h1>
          <p className="text-sm text-primary-foreground/80">
            مفضلاتك، تنزيلاتك، قائمة الانتظار، وسجل استماعك
          </p>
        </div>
      </div>

      {/* Continue listening */}
      {continueListening && (
        <GlassCard className="p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Clock className="h-4 w-4 text-primary" aria-hidden />
            متابعة الاستماع
          </h3>
          <button
            className="flex w-full items-center gap-3 rounded-xl p-2 text-right transition-all hover:bg-muted/40 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              const track: AudioTrack = {
                id: continueListening.trackId,
                title: continueListening.title,
                category: continueListening.category,
                contentType: "audio-clip",
                reciterOrSpeaker: continueListening.reciterOrSpeaker,
                audioUrl: continueListening.audioUrl,
                surahId: continueListening.surahId,
                ayahStart: continueListening.ayahStart,
                ayahEnd: continueListening.ayahEnd,
                downloadAllowed: false,
                verified: true,
              };
              getAudioEngine().playTrack(track);
              setTimeout(() => {
                if (continueListening.currentTime > 5) {
                  getAudioEngine().seek(continueListening.currentTime);
                }
              }, 500);
            }}
            aria-label={`متابعة الاستماع: ${continueListening.title}`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-md shadow-primary/20">
              <Play className="h-5 w-5 fill-current text-primary-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{continueListening.title}</p>
              <p className="truncate text-xs text-muted-foreground">{continueListening.reciterOrSpeaker}</p>
            </div>
          </button>
        </GlassCard>
      )}

      {/* Tabs */}
      <Tabs defaultValue={initialTab} className="w-full">
        <TabsList className="grid h-12 w-full grid-cols-5 gap-1 rounded-2xl border border-border/60 bg-muted/50 p-1">
          <TabsTrigger
            value="favorites"
            className="rounded-xl text-xs data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm sm:text-sm"
            aria-label="المفضلة"
          >
            <Heart className="h-4 w-4" />
            <span className="hidden sm:inline">المفضلة</span>
          </TabsTrigger>
          <TabsTrigger
            value="queue"
            className="rounded-xl text-xs data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm sm:text-sm"
            aria-label="الطابور"
          >
            <ListMusic className="h-4 w-4" />
            <span className="hidden sm:inline">الطابور</span>
          </TabsTrigger>
          <TabsTrigger
            value="downloads"
            className="rounded-xl text-xs data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm sm:text-sm"
            aria-label="التنزيلات"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">التنزيلات</span>
            {downloads.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-4 min-w-4 rounded-full px-1 text-[9px]">
                {downloads.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="rounded-xl text-xs data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm sm:text-sm"
            aria-label="السجل"
          >
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">السجل</span>
          </TabsTrigger>
          <TabsTrigger
            value="stats"
            className="rounded-xl text-xs data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm sm:text-sm"
            aria-label="الإحصائيات"
          >
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">الإحصائيات</span>
          </TabsTrigger>
        </TabsList>

        {/* Favorites tab */}
        <TabsContent value="favorites" className="space-y-2 pt-3">
          {favorites.length === 0 ? (
            <EmptyState icon={Heart} title="لا توجد مفضلات" desc="أضف عناصر للمفضلة من زر القلب" />
          ) : (
            favorites.map((fav, i) => {
              const isDownloaded = downloads.some((d) => d.trackId === fav.trackId);
              return (
                <GlassCard key={fav.id} className="p-3" delay={i}>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-sm transition-all hover:shadow-md hover:shadow-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
                      onClick={() => handlePlayFavorite(fav)}
                      aria-label={`تشغيل ${fav.title}`}
                    >
                      <Play className="h-5 w-5 fill-current text-primary-foreground" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{fav.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{fav.reciterOrSpeaker}</p>
                    </div>
                    <TypeBadge category={fav.category} />
                    {isDownloaded && <CheckCircle className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden />}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeFromFavorites(fav.id)}
                      aria-label={`إزالة ${fav.title} من المفضلة`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </GlassCard>
              );
            })
          )}
        </TabsContent>

        {/* Queue tab */}
        <TabsContent value="queue" className="space-y-2 pt-3">
          {queue.length === 0 ? (
            <EmptyState icon={ListMusic} title="قائمة الانتظار فارغة" desc="أضف عناصر للطابور من زر +" />
          ) : (
            <>
              <Button
                variant="default"
                onClick={() => playQueue(0)}
                className="h-11 w-full rounded-xl bg-primary text-base shadow-md shadow-primary/20 hover:bg-primary/90"
              >
                <Play className="ml-2 h-4 w-4" />
                تشغيل القائمة
              </Button>
              <p className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/40 bg-primary/5 py-2.5 text-xs text-muted-foreground">
                <GripVertical className="h-3.5 w-3.5 text-primary" aria-hidden />
                اسحب العناصر لإعادة الترتيب
              </p>
              <QueueDragList
                items={queue}
                onReorder={(newQueue) => {
                  // Update store in order
                  newQueue.forEach((item, newIdx) => {
                    const currentIdx = queue.findIndex(
                      (q) => q.trackId === item.trackId && q.addedAt === item.addedAt
                    );
                    if (currentIdx !== -1 && currentIdx !== newIdx) {
                      moveQueueItem(currentIdx, newIdx);
                    }
                  });
                }}
                onRemove={removeFromQueue}
              />
            </>
          )}
        </TabsContent>

        {/* Downloads tab */}
        <TabsContent value="downloads" className="space-y-3 pt-3">
          {/* Storage info */}
          {storageInfo.quota > 0 && (
            <GlassCard className="p-4">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <HardDrive className="h-4 w-4" aria-hidden />
                </span>
                <p className="text-sm font-medium">التخزين المستخدم</p>
                <span className="ms-auto text-xs font-semibold tabular-nums text-muted-foreground">
                  {Math.round(storagePercent)}٪
                </span>
              </div>
              <Progress value={(storageInfo.usage / storageInfo.quota) * 100} className="mb-1 h-2" />
              <p className="text-xs text-muted-foreground">
                {formatSize(storageInfo.usage)} من {formatSize(storageInfo.quota)} متاح
              </p>
            </GlassCard>
          )}

          {/* Active downloads */}
          {Object.values(progress).length > 0 && (
            <GlassCard className="p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
                قيد التنزيل
              </h3>
              <div className="space-y-2.5">
                {Object.values(progress).map((p) => (
                  <div key={p.trackId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate" dir="auto">{p.trackId}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-primary">{Math.round(p.percent)}٪</span>
                    </div>
                    <Progress value={p.percent} className="h-1.5" />
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Downloaded items */}
          {downloads.length === 0 ? (
            <EmptyState
              icon={Download}
              title="لا توجد تنزيلات"
              desc="نزّل المحتوى المسموح به للاستماع بدون إنترنت"
            />
          ) : (
            downloads.map((dl, i) => (
              <GlassCard key={dl.id} className="p-3" delay={i}>
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                    <Download className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{dl.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {dl.reciterOrSpeaker} · {formatSize(dl.size)}
                    </p>
                  </div>
                  <TypeBadge category={dl.category} />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => handleDeleteDownload(dl)}
                    aria-label={`حذف التنزيل ${dl.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </GlassCard>
            ))
          )}
        </TabsContent>

        {/* History tab */}
        <TabsContent value="history" className="space-y-2 pt-3">
          {history.length === 0 ? (
            <EmptyState icon={History} title="لا يوجد سجل" desc="سيظهر هنا ما تستمع إليه" />
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={clearHistory}
                className="h-11 w-full rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="ml-2 h-4 w-4" />
                مسح السجل
              </Button>
              {history.map((item, i) => (
                <GlassCard key={item.id} className="p-3" delay={i}>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted/50">
                      <History className="h-5 w-5 text-muted-foreground" aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.reciterOrSpeaker} — {formatDate(item.listenedAt)} — {Math.round(item.duration)}ث
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeFromHistory(item.id)}
                      aria-label={`إزالة ${item.title} من السجل`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </GlassCard>
              ))}
            </>
          )}
        </TabsContent>

        {/* Stats tab */}
        <TabsContent value="stats" className="space-y-4 pt-3">
          <GlassCard className="p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <TrendingUp className="h-4 w-4 text-primary" aria-hidden />
              إحصائيات الاستماع
            </h3>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <StatChip icon={Sun} label="اليوم" value={formatMin(todaySeconds)} delay={0} />
              <StatChip icon={CalendarDays} label="الأسبوع" value={formatMin(weekSeconds)} delay={1} />
              <StatChip icon={CalendarRange} label="الشهر" value={formatMin(monthSeconds)} delay={2} />
            </div>
          </GlassCard>

          {/* Listening goal */}
          <GoalCard todaySeconds={todaySeconds} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 py-12 text-center">
      <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/40">
        <Icon className="h-7 w-7 text-muted-foreground/60" aria-hidden />
      </span>
      <p className="font-medium text-muted-foreground">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground/70">{desc}</p>
    </div>
  );
}

function formatMin(seconds: number): string {
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}د`;
  const h = Math.floor(m / 60);
  return `${h}س ${m % 60}د`;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "اليوم";
  const diff = (today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (diff < 2) return "أمس";
  if (diff < 7) return "هذا الأسبوع";
  return d.toLocaleDateString("ar");
}

function categoryLabel(c: Category): string {
  switch (c) {
    case "quran": return "قرآن";
    case "ruqyah": return "رقية";
    case "morning-azkar": return "صباح";
    case "evening-azkar": return "مساء";
    case "salawat": return "صلاة";
    default: return c;
  }
}

// ===== Listening goal =====

function GoalCard({ todaySeconds }: { todaySeconds: number }) {
  const [goal, setGoal] = useState<{ type: string; target: number } | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    // setState داخل ردّ rAF وليس في جسم الأثر المتزامن
    const raf = requestAnimationFrame(() => {
      const stored = localStorage.getItem("sadik:goal");
      if (stored) {
        try {
          setGoal(JSON.parse(stored));
        } catch {}
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const saveGoal = (type: string, target: number) => {
    const g = { type, target, createdAt: Date.now() };
    localStorage.setItem("sadik:goal", JSON.stringify(g));
    setGoal(g);
    setEditing(false);
  };

  const todayMinutes = Math.floor(todaySeconds / 60);
  const targetMinutes = goal?.target || 0;
  const percent = targetMinutes > 0 ? Math.min(100, (todayMinutes / targetMinutes) * 100) : 0;
  const achieved = targetMinutes > 0 && todayMinutes >= targetMinutes;

  return (
    <GlassCard className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Target className="h-4 w-4 text-primary" aria-hidden />
          هدف الاستماع اليومي
        </h3>
        {goal && !editing && (
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            تعديل
          </Button>
        )}
      </div>

      {!goal && !editing && (
        <div className="space-y-2">
          <p className="text-xs leading-relaxed text-muted-foreground">
            حدد هدفًا يوميًا للتنظيم الشخصي — بدون نقاط أو مزاحمة، فقط تنظيم هادئ.
          </p>
          <div className="flex flex-wrap gap-2">
            {[10, 20, 30].map((m) => (
              <Button key={m} variant="outline" size="sm" className="h-10" onClick={() => saveGoal("minutes", m)}>
                {m} دقيقة يوميًا
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="h-10"
              onClick={() => {
                const v = prompt("أدخل هدف الدقائق اليومية:");
                const n = parseInt(v || "", 10);
                if (Number.isFinite(n) && n > 0) saveGoal("minutes", n);
              }}
            >
              مخصص
            </Button>
          </div>
        </div>
      )}

      {editing && (
        <div className="flex flex-wrap gap-2">
          {[10, 20, 30, 45, 60].map((m) => (
            <Button
              key={m}
              variant={goal?.target === m ? "default" : "outline"}
              size="sm"
              className="h-10"
              onClick={() => saveGoal("minutes", m)}
            >
              {m} دقيقة
            </Button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="h-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => {
              localStorage.removeItem("sadik:goal");
              setGoal(null);
              setEditing(false);
            }}
          >
            إزالة الهدف
          </Button>
        </div>
      )}

      {goal && !editing && (
        <div className="flex items-center gap-4">
          <ProgressRing percent={percent} size={76} stroke={7}>
            <div className="text-center">
              <p className="text-sm font-bold leading-none tabular-nums">{Math.round(percent)}٪</p>
              <p className="mt-1 text-[9px] text-muted-foreground">من الهدف</p>
            </div>
          </ProgressRing>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm">
              <span>
                {achieved ? "🎉" : ""}
                {todayMinutes} من {targetMinutes} دقيقة
              </span>
              <span className="text-xs text-muted-foreground">
                {achieved ? "أتممت هدفك اليوم" : `باقي ${Math.max(0, targetMinutes - todayMinutes)} دقيقة`}
              </span>
            </div>
            <Progress value={percent} className="h-2" />
          </div>
        </div>
      )}
    </GlassCard>
  );
}

function QueueDragList({
  items,
  onReorder,
  onRemove,
}: {
  items: any[];
  onReorder: (newItems: any[]) => void;
  onRemove: (index: number) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = items.findIndex(
      (it) => `${it.trackId}-${it.addedAt}` === active.id
    );
    const newIdx = items.findIndex(
      (it) => `${it.trackId}-${it.addedAt}` === over.id
    );
    if (oldIdx === -1 || newIdx === -1) return;
    onReorder(arrayMove(items, oldIdx, newIdx));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext
        items={items.map((it) => `${it.trackId}-${it.addedAt}`)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-2">
          {items.map((item, idx) => (
            <SortableQueueItem
              key={`${item.trackId}-${item.addedAt}`}
              item={item}
              index={idx}
              onRemove={() => onRemove(idx)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableQueueItem({
  item,
  index,
  onRemove,
}: {
  item: any;
  index: number;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `${item.trackId}-${item.addedAt}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-2xl border-border/60 bg-card/80 p-3 shadow-sm backdrop-blur-sm transition-shadow",
        !isDragging && "hover:border-primary/30 hover:shadow-md",
        isDragging && "z-10 scale-[1.02] bg-card shadow-xl shadow-primary/20 ring-2 ring-primary/60"
      )}
    >
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          className="flex h-10 w-9 shrink-0 cursor-grab items-center justify-center rounded-lg text-muted-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary active:cursor-grabbing active:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring touch-none"
          {...attributes}
          {...listeners}
          aria-label={`اسحب ${item.title} لإعادة الترتيب`}
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary ring-1 ring-inset ring-primary/30">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{item.title}</p>
          <p className="truncate text-xs text-muted-foreground">{item.reciterOrSpeaker}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          onClick={onRemove}
          aria-label={`إزالة ${item.title} من الطابور`}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}
