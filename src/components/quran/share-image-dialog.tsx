"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GlowButton } from "@/components/ui/glow-button";
import { drawAyahCard } from "@/lib/share-image";
import { hapticSuccess } from "@/lib/haptics";
import { cn } from "@/lib/utils";

type ThemeChoice = "site" | "light" | "dark";

interface ShareImageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  text: string;
  surahName: string;
  ayahNumber: number;
}

const THEME_OPTIONS: Array<{ value: ThemeChoice; label: string }> = [
  { value: "site", label: "يتبع الموقع" },
  { value: "light", label: "فاتح" },
  { value: "dark", label: "ليلي" },
];

/**
 * حوار «مشاركة الآية كصورة» — معاينة حية على Canvas مع تبديل الثيم،
 * ثم مشاركة عبر Web Share API (مع الملف) أو تنزيل مباشر كاحتياط.
 */
export function ShareImageDialog({
  open,
  onOpenChange,
  text,
  surahName,
  ayahNumber,
}: ShareImageDialogProps) {
  const [theme, setTheme] = useState<ThemeChoice>("site");
  const [rendering, setRendering] = useState(true);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const blobRef = useRef<Blob | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const canShareFiles = useMemo(
    () =>
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function",
    []
  );

  const fileName = `ayah-${ayahNumber}-${surahName.replace(/\s+/g, "-")}.png`;

  // معاينة حية: إعادة الرسم عند تغيّر الثيم أو الآية
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas || !text) return;
    let cancelled = false;
    setRendering(true);
    const resolvedTheme: "light" | "dark" =
      theme === "site"
        ? document.documentElement.classList.contains("dark")
          ? "dark"
          : "light"
        : theme;

    drawAyahCard(canvas, { text, surahName, ayahNumber, theme: resolvedTheme })
      .then(() => {
        if (cancelled) return;
        return new Promise<void>((resolve) => {
          canvas.toBlob(
            (blob) => {
              if (!cancelled && blob) {
                blobRef.current = blob;
                setBlobUrl((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return URL.createObjectURL(blob);
                });
              }
              resolve();
            },
            "image/png",
            0.92
          );
        });
      })
      .catch(() => {
        if (!cancelled) toast.error("تعذر تجهيز الصورة — حاول مرة أخرى");
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, theme, text, surahName, ayahNumber]);

  const shareData = useMemo(
    () => ({
      title: `سورة ${surahName} — الآية ${ayahNumber}`,
      text: `﴿ ${text} ﴾`,
    }),
    [surahName, ayahNumber, text]
  );

  const handleShare = async () => {
    const blob = blobRef.current;
    if (!blob) {
      toast.error("لم تكتمل الصورة بعد — انتظر لحظة وحاول مرة أخرى");
      return;
    }
    const file = new File([blob], fileName, { type: "image/png" });
    try {
      if (canShareFiles && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], ...shareData });
        hapticSuccess();
        toast.success("تمت المشاركة — بارك الله فيك");
        return;
      }
      // احتياط: تنزيل مباشر
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      hapticSuccess();
      toast.success("تم تنزيل البطاقة — تجدها في مجلد التنزيلات");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error("تعذر مشاركة الصورة — حاول التنزيل بدلًا منها");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="sm:max-w-md">
        <DialogHeader className="text-start">
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-accent" aria-hidden="true" />
            مشاركة الآية كصورة
          </DialogTitle>
          <DialogDescription>
            بطاقة أنيقة بنص الآية — شاركها أو نزّلها كصورة PNG عالية الجودة.
          </DialogDescription>
        </DialogHeader>

        {/* مبدّل الثيم */}
        <div
          role="group"
          aria-label="ثيم البطاقة"
          className="mx-auto grid w-full grid-cols-3 gap-1 rounded-full border border-border/60 bg-muted/60 p-1"
        >
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTheme(opt.value)}
              aria-pressed={theme === opt.value}
              className={cn(
                "pressable inline-flex h-11 items-center justify-center rounded-full px-3 text-xs font-semibold transition-colors",
                theme === opt.value
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* المعاينة الحية */}
        <div
          className={cn(
            "relative mx-auto w-full max-w-[300px] overflow-hidden rounded-2xl border border-border/70 bg-card shadow-glow-gold",
            rendering && "animate-pulse"
          )}
        >
          <canvas
            ref={canvasRef}
            width={1080}
            height={1350}
            aria-label={`معاينة بطاقة الآية ${ayahNumber} من سورة ${surahName}`}
            className="block h-auto w-full"
          />
          {rendering && (
            <div className="absolute inset-0 grid place-items-center bg-background/40">
              <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
            </div>
          )}
        </div>

        {/* الإجراء الأساسي */}
        {canShareFiles ? (
          <GlowButton
            variant="primary"
            size="md"
            className="w-full"
            onClick={() => void handleShare()}
            disabled={rendering || !blobUrl}
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            مشاركة
          </GlowButton>
        ) : (
          <a
            href={blobUrl ?? "#"}
            download={fileName}
            aria-disabled={rendering || !blobUrl}
            onClick={() => {
              if (blobUrl) hapticSuccess();
              toast.success("تم تنزيل البطاقة — تجدها في مجلد التنزيلات");
            }}
            className={cn(
              "pressable gradient-gold inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#1A1418] shadow-glow-gold",
              (rendering || !blobUrl) && "pointer-events-none opacity-50"
            )}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            تنزيل الصورة
          </a>
        )}
      </DialogContent>
    </Dialog>
  );
}
