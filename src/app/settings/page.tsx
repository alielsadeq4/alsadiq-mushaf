"use client";

import { useState, useEffect, useRef } from "react";
import { Settings as SettingsIcon, Sun, Moon, Monitor, Bell, BellRing, Info, Server, CheckCircle, AlertCircle, RefreshCw, Download, Upload, Headphones, DatabaseBackup, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useThemeContext } from "@/components/layout/theme-provider";
import { RECITERS } from "@/data/reciters";
import { usePlayerStore } from "@/stores/player";
import { getAudioEngine } from "@/lib/audio/engine";
import {
  getAudioSourceConfig,
  setAudioSourceConfig,
  verifyAudioUrl,
  type AudioSourceConfig,
} from "@/lib/providers/contentProvider";
import { settingsStorage, historyStorage, favoriteStorage, queueStorage, sessionStorage as sessionStore, notificationStorage } from "@/lib/storage";
import {
  getAllNotifications,
  updateNotification,
  disableAllNotifications,
  restartScheduler,
  fireTestNotification,
} from "@/services/notifications/scheduler";
import {
  getPrayerNotifySettings,
  setPrayerNotifySettings,
  initPrayerScheduler,
  stopPrayerScheduler,
  restartPrayerScheduler,
  testPrayerNotification,
  PRAYER_NOTIFY_KEYS,
  PRAYER_NOTIFY_DEFAULTS,
  type PrayerNotifySettings,
  type NotifyPrayerKey,
} from "@/services/notifications/prayer-scheduler";
import { prayerSettingsStorage } from "@/lib/storage/prayer-settings";
import { PRAYER_NAMES_AR } from "@/lib/prayer-times";
import { GlowButton } from "@/components/ui/glow-button";
import { useLibraryStore } from "@/stores/library";
import { downloadBackup, importBackup, reportImportResult } from "@/lib/backup";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const RATES = [0.75, 1, 1.25, 1.5, 2];

// ===== SDS-2 shared visual primitives (page-local) =====

/** SectionTitle — themed section heading with an icon tile. */
function SectionTitle({
  icon: Icon,
  title,
  desc,
  id,
  delay = 0,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  title: string;
  desc?: string;
  id?: string;
  delay?: number;
}) {
  return (
    <div
      className="animate-fade-in-up flex items-center gap-3"
      style={{ animationDelay: `${delay * 60}ms`, animationFillMode: "both" }}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary shadow-sm">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-base font-bold leading-6">{title}</h2>
        {desc && <p className="text-xs text-muted-foreground">{desc}</p>}
      </div>
    </div>
  );
}

/** SettingRow — consistent label + description + control row (min 44px). */
function SettingRow({
  icon: Icon,
  label,
  desc,
  children,
  className,
}: {
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  label: React.ReactNode;
  desc?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-11 flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4",
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
        <div className="min-w-0">
          <p className="text-sm font-medium leading-6">{label}</p>
          {desc && <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{desc}</p>}
        </div>
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, setTheme } = useThemeContext();
  const reciterId = usePlayerStore((s) => s.reciterId);
  const setReciterId = usePlayerStore((s) => s.setReciterId);
  const clearHistory = useLibraryStore((s) => s.clearHistory);
  const initLibrary = useLibraryStore((s) => s.init);

  const [rate, setRate] = useState(1);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "default">("default");
  const [audioConfig, setAudioConfig] = useState<AudioSourceConfig>(getAudioSourceConfig());
  const [verifying, setVerifying] = useState(false);
  const [verificationResults, setVerificationResults] = useState<Record<string, boolean>>({});
  const [notifList, setNotifList] = useState<any[]>([]);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [prayerNotify, setPrayerNotify] = useState<PrayerNotifySettings>(PRAYER_NOTIFY_DEFAULTS);

  /** موقع GPS المحفوظ من إعدادات المواقيت — طبقة فوق fallback المجدول الداخلي (manual/city) */
  const getPrayerLocation = (): { lat: number; lng: number } | null => {
    const s = prayerSettingsStorage.get();
    return s.manual && s.useLocation ? { lat: s.manual.lat, lng: s.manual.lng } : null;
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const result = await importBackup(file);
      reportImportResult(result);
      initLibrary();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر استيراد النسخة الاحتياطية");
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    // التهيئة بعد التركيب — كل الـsetState داخل ردّ rAF وليس في جسم الأثر المتزامن
    const raf = requestAnimationFrame(() => {
      setRate(settingsStorage.getRate());
      setAudioConfig(getAudioSourceConfig());
      setNotifList(getAllNotifications());
      if (typeof Notification !== "undefined") {
        const p = Notification.permission;
        setNotifPermission(p);
        setNotificationsEnabled(p === "granted");
      }
      restartScheduler();

      // إشعارات المواقيت — تبدأ عند الفتح إن كانت مفعّلة والإذن ممنوح (نطاق PWA: أثناء فتح التطبيق)
      setPrayerNotify(getPrayerNotifySettings());
      initPrayerScheduler(getPrayerLocation);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleRateChange = (r: number) => {
    setRate(r);
    settingsStorage.setRate(r);
    getAudioEngine().setRate(r);
  };

  const handleClearHistory = () => {
    if (confirm("هل أنت متأكد من مسح سجل الاستماع؟")) {
      clearHistory();
      toast.success("تم مسح السجل");
    }
  };

  const handleClearAll = () => {
    if (confirm("سيتم مسح كل البيانات المحلية (المفضلة، الطابور، السجل، الإحصائيات). متابعة؟")) {
      historyStorage.clear();
      favoriteStorage.clear();
      queueStorage.clear();
      sessionStore.clear();
      initLibrary();
      toast.success("تم مسح جميع البيانات");
    }
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === "undefined") {
      toast.error("الإشعارات غير مدعومة على هذا الجهاز");
      return;
    }
    if (notifPermission === "granted") {
      setNotificationsEnabled(true);
      toast.success("تم تفعيل الإشعارات");
      return;
    }
    const result = await Notification.requestPermission();
    setNotifPermission(result);
    if (result === "granted") {
      setNotificationsEnabled(true);
      restartScheduler();
      toast.success("تم منح إذن الإشعارات — يمكنك الآن تحديد أوقات التذكير");
    } else {
      toast.error("تم رفض إذن الإشعارات");
    }
  };

  const handleTogglePrayerNotify = async (v: boolean) => {
    if (typeof Notification === "undefined") {
      toast.error("الإشعارات غير مدعومة على هذا الجهاز");
      return;
    }
    if (!v) {
      setPrayerNotify(setPrayerNotifySettings({ enabled: false }));
      stopPrayerScheduler();
      toast.info("تم إيقاف إشعارات المواقيت");
      return;
    }
    let permission: NotificationPermission = notifPermission;
    if (permission !== "granted") {
      permission = await Notification.requestPermission();
      setNotifPermission(permission);
    }
    if (permission !== "granted") {
      toast.error("تم رفض إذن الإشعارات — اسمح به من إعدادات المتصفح ثم أعد المحاولة");
      return;
    }
    setPrayerNotify(setPrayerNotifySettings({ enabled: true }));
    restartPrayerScheduler();
    toast.success("ستصلك إشعارات المواقيت ما دام التطبيق مفتوحًا");
  };

  const handlePrayerMinutesBefore = (value: string) => {
    const next = setPrayerNotifySettings({ minutesBefore: Number(value) as 0 | 5 | 10 });
    setPrayerNotify(next);
    if (next.enabled) restartPrayerScheduler();
  };

  const handleTogglePrayerKey = (key: NotifyPrayerKey, v: boolean) => {
    const next = setPrayerNotifySettings({
      perPrayer: { ...prayerNotify.perPrayer, [key]: v },
    });
    setPrayerNotify(next);
    if (next.enabled) restartPrayerScheduler();
  };

  const handleTestPrayerNotify = async () => {
    const ok = await testPrayerNotification();
    if (ok) toast.success("أرسلنا إشعارًا تجريبيًا — انظر أعلى الشاشة");
    else toast.error("تعذر إرسال الإشعار التجريبي");
  };

  const handleVerifyAllReciters = async () => {
    setVerifying(true);
    setVerificationResults({});
    const results: Record<string, boolean> = {};
    const sampleAyahUrl = (reciterId: string) => {
      const r = RECITERS.find((x) => x.id === reciterId);
      if (!r) return "";
      return `${r.baseUrl}/001001.${r.format}`;
    };
    for (const reciter of RECITERS) {
      const ok = await verifyAudioUrl(sampleAyahUrl(reciter.id));
      results[reciter.id] = ok;
      setVerificationResults({ ...results });
    }
    setVerifying(false);
    const okCount = Object.values(results).filter(Boolean).length;
    toast.success(`${okCount} من ${RECITERS.length} قارئ يعمل`);
  };

  const handleUpdateAudioConfig = (patch: Partial<AudioSourceConfig>) => {
    const next = { ...audioConfig, ...patch };
    setAudioConfig(next);
    setAudioSourceConfig(patch);
  };

  return (
    <div className="animate-fade-in-up space-y-8 pb-8">
      <div>
        <Badge variant="secondary" className="mb-2">
          <SettingsIcon className="ml-1 h-3 w-3" />
          الإعدادات
        </Badge>
        <h1 className="mb-2 text-3xl font-bold">الإعدادات</h1>
        <p className="text-sm text-muted-foreground">خصّص تجربتك في منصة الصادق</p>
      </div>

      {/* ===== الاستماع ===== */}
      <section className="space-y-3" aria-labelledby="settings-listening">
        <SectionTitle icon={Headphones} title="الاستماع" desc="المظهر والقارئ وسرعة التشغيل ومصادر الصوت" id="settings-listening" delay={0} />

        {/* Theme */}
        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Sun className="h-4 w-4 text-primary" aria-hidden />
            المظهر
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: "light", l: "فاتح", icon: Sun },
              { v: "dark", l: "ليلي", icon: Moon },
              { v: "system", l: "تلقائي", icon: Monitor },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.v;
              return (
                <button
                  key={opt.v}
                  onClick={() => setTheme(opt.v as any)}
                  aria-pressed={active}
                  className={cn(
                    "flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]",
                    active
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border hover:border-primary/30"
                  )}
                >
                  <Icon className={cn("h-5 w-5", active && "text-primary")} aria-hidden />
                  <span className={cn("text-xs font-medium", active && "text-primary")}>{opt.l}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Quran reciter */}
        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <SettingRow
            icon={Info}
            label="القارئ الافتراضي"
            desc="يُستخدم عند تشغيل السور والأقسام القرآنية"
          >
            <Select value={reciterId} onValueChange={setReciterId}>
              <SelectTrigger className="h-11 w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RECITERS.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    <div className="flex flex-col items-start">
                      <span>{r.arabicName}</span>
                      <span className="text-xs text-muted-foreground">{r.style}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingRow>
        </Card>

        {/* Playback rate */}
        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <SettingRow
            icon={SettingsIcon}
            label="سرعة التشغيل الافتراضية"
            desc="تُطبَّق على التلاوة عند بدء التشغيل"
          >
            <div className="flex flex-wrap gap-2" role="group" aria-label="اختيار سرعة التشغيل">
              {RATES.map((r) => (
                <Button
                  key={r}
                  variant={rate === r ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleRateChange(r)}
                  aria-pressed={rate === r}
                  className={cn("h-11 min-w-16 px-4 tabular-nums", rate === r && "bg-primary")}
                >
                  {r}x
                </Button>
              ))}
            </div>
          </SettingRow>
        </Card>

        {/* Audio Sources — مصادر الصوت */}
        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Server className="h-4 w-4 text-primary" aria-hidden />
              مصادر الصوت
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="h-10"
              onClick={handleVerifyAllReciters}
              disabled={verifying}
            >
              {verifying ? (
                <RefreshCw className="ml-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle className="ml-1 h-3.5 w-3.5" />
              )}
              فحص المصادر
            </Button>
          </div>

          <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
            المنصة تستخدم مصدرًا مجانيًا واحدًا موثوقًا (QuranicAudio.com عبر mirrors.quranicaudio.com)
            لكل القرّاء، مع إمكانية Fallback تلقائي عند فشل التشغيل. جميع المصادر مفتوحة وبدون مفتاح API.
          </p>

          {/* Primary reciter selection */}
          <div className="divide-y divide-border/60">
            <SettingRow label="القارئ الأساسي">
              <Select
                value={audioConfig.quranReciterId}
                onValueChange={(v) => {
                  handleUpdateAudioConfig({ quranReciterId: v });
                  setReciterId(v);
                }}
              >
                <SelectTrigger className="h-11 w-full sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RECITERS.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      <div className="flex items-center gap-2">
                        <span>{r.arabicName}</span>
                        {verificationResults[r.id] !== undefined && (
                          verificationResults[r.id] ? (
                            <CheckCircle className="h-3 w-3 text-emerald-500" aria-hidden />
                          ) : (
                            <AlertCircle className="h-3 w-3 text-destructive" aria-hidden />
                          )
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingRow>

            {/* Fallback toggle */}
            <SettingRow
              label="القارئ الاحتياطي (Fallback)"
              desc="عند فشل التشغيل من القارئ الأساسي، يُحاول المحرك القارئ الاحتياطي تلقائيًا"
            >
              <div className="flex h-11 items-center">
                <Switch
                  checked={audioConfig.enableFallback}
                  onCheckedChange={(v) => handleUpdateAudioConfig({ enableFallback: v })}
                  aria-label="تفعيل القارئ الاحتياطي"
                />
              </div>
            </SettingRow>

            {audioConfig.enableFallback && (
              <SettingRow label="القارئ الاحتياطي">
                <Select
                  value={audioConfig.fallbackReciterId}
                  onValueChange={(v) => handleUpdateAudioConfig({ fallbackReciterId: v })}
                >
                  <SelectTrigger className="h-11 w-full sm:w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RECITERS.filter((r) => r.id !== audioConfig.quranReciterId).map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        <div className="flex items-center gap-2">
                          <span>{r.arabicName}</span>
                          {verificationResults[r.id] !== undefined && (
                            verificationResults[r.id] ? (
                              <CheckCircle className="h-3 w-3 text-emerald-500" aria-hidden />
                            ) : (
                              <AlertCircle className="h-3 w-3 text-destructive" aria-hidden />
                            )
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingRow>
            )}
          </div>

          {/* Verification results */}
          {Object.keys(verificationResults).length > 0 && (
            <div className="mt-4 border-t border-border/60 pt-4">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                نتائج الفحص:
              </p>
              <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto">
                {RECITERS.map((r) => {
                  const status = verificationResults[r.id];
                  return (
                    <div
                      key={r.id}
                      className="flex items-center gap-2 rounded-lg bg-muted/40 p-1.5 text-xs"
                    >
                      {status === undefined ? (
                        <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" aria-hidden />
                      ) : status ? (
                        <CheckCircle className="h-3 w-3 text-emerald-500" aria-hidden />
                      ) : (
                        <AlertCircle className="h-3 w-3 text-destructive" aria-hidden />
                      )}
                      <span className="truncate">{r.arabicName}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Source info */}
          <Accordion type="single" collapsible className="mt-4">
            <AccordionItem value="source-info" className="border-0">
              <AccordionTrigger className="text-xs text-muted-foreground hover:no-underline">
                تفاصيل المصادر والتراخيص
              </AccordionTrigger>
              <AccordionContent className="space-y-2 text-xs text-muted-foreground">
                <div>
                  <strong className="text-foreground">المصدر الأساسي:</strong>{" "}
                  <a
                    href="https://mirrors.quranicaudio.com/everyayah"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    mirrors.quranicaudio.com/everyayah
                  </a>
                </div>
                <div>
                  <strong className="text-foreground">نمط الـ URL:</strong>{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[10px]" dir="ltr">
                    {`{reciter_slug}/{SSS}{AAA}.mp3`}
                  </code>
                </div>
                <div>
                  <strong className="text-foreground">الرخصة:</strong>{" "}
                  مجاني للاستخدام غير التجاري مع الإسناد — QuranicAudio.com
                </div>
                <div>
                  <strong className="text-foreground">CORS:</strong>{" "}
                  مفعّل (Access-Control-Allow-Origin: *)
                </div>
                <div className="border-t border-border/60 pt-2">
                  المنصة لا تعتمد على أي مفتاح API. المصدر عام ومجاني تمامًا،
                  ولا يتطلب تسجيل دخول أو مصادقة.
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </Card>
      </section>

      {/* ===== الإشعارات ===== */}
      <section className="space-y-3" aria-labelledby="settings-notifications">
        <SectionTitle icon={Bell} title="الإشعارات" desc="تذكيرات الأذكار والتلاوة وإشعارات المواقيت داخل جهازك" id="settings-notifications" delay={1} />

        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Bell className="h-4 w-4 text-primary" aria-hidden />
            الإشعارات والتذكيرات
          </h3>
          <div className="space-y-3">
            <SettingRow
              label="تفعيل الإشعارات"
              desc="لا نطلب الإذن إلا عند تفعيلك — الخصوصية أولًا"
            >
              <div className="flex h-11 items-center">
                <Switch
                  checked={notificationsEnabled}
                  onCheckedChange={(v) => {
                    if (v) handleEnableNotifications();
                    else {
                      setNotificationsEnabled(false);
                      disableAllNotifications();
                      setNotifList(getAllNotifications());
                      toast.info("تم إيقاف كل التذكيرات");
                    }
                  }}
                  aria-label="تفعيل الإشعارات"
                />
              </div>
            </SettingRow>

            {notifPermission === "granted" && notificationsEnabled && (
              <div className="space-y-2 border-t border-border/60 pt-3">
                {notifList.map((notif) => (
                  <div
                    key={notif.id}
                    className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/40 p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Switch
                        checked={notif.enabled}
                        onCheckedChange={(v) => {
                          const next = updateNotification(notif.id, { enabled: v });
                          setNotifList([...next]);
                          toast.success(v ? `تم تفعيل تذكير ${notif.label}` : `تم إيقاف تذكير ${notif.label}`);
                        }}
                        aria-label={`تفعيل ${notif.label}`}
                      />
                      <span className="truncate text-sm font-medium">{notif.label}</span>
                    </div>
                    <input
                      type="time"
                      value={notif.time}
                      onChange={(e) => {
                        const next = updateNotification(notif.id, { time: e.target.value });
                        setNotifList([...next]);
                      }}
                      disabled={!notif.enabled}
                      className="h-10 shrink-0 rounded-lg border border-input bg-background px-2.5 text-xs tabular-nums disabled:opacity-50"
                      aria-label={`وقت ${notif.label}`}
                    />
                  </div>
                ))}
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  تعمل التذكيرات أثناء فتح التطبيق (أو كتطبيق مثبّت PWA).
                  عند وصول الوقت، انقر الإشعار للانتقال للقسم مباشرة.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 w-full"
                  onClick={async () => {
                    const ok = await fireTestNotification();
                    if (ok) toast.success("أرسلنا إشعارًا تجريبيًا — انظر أعلى الشاشة");
                    else toast.error("تعذر إرسال الإشعار التجريبي");
                  }}
                >
                  <BellRing className="ml-1 h-4 w-4" />
                  أرسل إشعارًا تجريبيًا
                </Button>
              </div>
            )}

            {notifPermission === "denied" && (
              <p className="rounded-lg bg-destructive/10 p-2 text-xs text-destructive">
                تم رفض إذن الإشعارات من إعدادات المتصفح. يجب السماح بها من إعدادات الموقع.
              </p>
            )}
          </div>
        </Card>

        {/* Prayer-time notifications — إشعارات المواقيت */}
        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <BellRing className="h-4 w-4 text-primary" aria-hidden />
            إشعارات المواقيت
          </h3>
          <div className="space-y-3">
            <SettingRow
              label="إشعارات الصلاة"
              desc="تنبيه عند دخول كل صلاة — محسوبة offline من موقعك المحفوظ"
            >
              <div className="flex h-11 items-center">
                <Switch
                  checked={prayerNotify.enabled}
                  onCheckedChange={handleTogglePrayerNotify}
                  aria-label="تفعيل إشعارات الصلاة"
                />
              </div>
            </SettingRow>

            {notifPermission === "denied" && (
              <p className="rounded-lg bg-destructive/10 p-2 text-xs text-destructive">
                تم رفض إذن الإشعارات من إعدادات المتصفح — اسمح به من إعدادات الموقع ثم أعد التفعيل.
              </p>
            )}

            {prayerNotify.enabled && notifPermission === "granted" && (
              <div className="space-y-3 border-t border-border/60 pt-3">
                <SettingRow label="وقت التنبيه" desc="اختر متى يصلك التنبيه بالنسبة لدخول الوقت">
                  <Select
                    value={String(prayerNotify.minutesBefore)}
                    onValueChange={handlePrayerMinutesBefore}
                  >
                    <SelectTrigger className="h-11 w-full sm:w-56" aria-label="وقت التنبيه قبل دخول الصلاة">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">فورًا عند دخول الوقت</SelectItem>
                      <SelectItem value="5">قبل ٥ دقائق</SelectItem>
                      <SelectItem value="10">قبل ١٠ دقائق</SelectItem>
                    </SelectContent>
                  </Select>
                </SettingRow>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PRAYER_NOTIFY_KEYS.map((key) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-xl bg-muted/40 px-3 py-2"
                    >
                      <span className="truncate text-sm font-medium">
                        {PRAYER_NAMES_AR[key]}
                      </span>
                      <Switch
                        checked={prayerNotify.perPrayer[key]}
                        onCheckedChange={(v) => handleTogglePrayerKey(key, v)}
                        aria-label={`إشعار صلاة ${PRAYER_NAMES_AR[key]}`}
                      />
                    </div>
                  ))}
                </div>

                <GlowButton size="sm" onClick={handleTestPrayerNotify} className="h-11 w-full">
                  <BellRing className="ml-1 h-4 w-4" aria-hidden />
                  إشعار تجريبي
                </GlowButton>

                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  الإشعارات تعمل والموقع مفتوح — قد يحجبها النظام عند إغلاق التبويب بالكامل.
                </p>
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* ===== الحفظ والنسخ الاحتياطي ===== */}
      <section className="space-y-3" aria-labelledby="settings-backup">
        <SectionTitle icon={DatabaseBackup} title="الحفظ والنسخ الاحتياطي" desc="بياناتك على جهازك فقط — صدّرها أو امسحها" id="settings-backup" delay={2} />

        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Trash2 className="h-4 w-4 text-primary" aria-hidden />
            إدارة البيانات
          </h3>
          {/* Backup / restore */}
          <div className="mb-4 rounded-2xl border border-primary/25 bg-primary/5 p-4">
            <div className="mb-1 flex items-center gap-2">
              <DatabaseBackup className="h-4 w-4 text-primary" aria-hidden />
              <p className="text-xs font-semibold">نسخة احتياطية للمكتبة</p>
            </div>
            <p className="mb-3 text-[10px] leading-relaxed text-muted-foreground">
              صدّر مفضلتك وسجلك وإعداداتك كملف JSON واستورده على أي جهاز آخر.
              التنزيلات الصوتية تبقى على الجهاز الأصلي.
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-11 flex-1 border-primary/30 bg-card/60"
                onClick={() => {
                  if (downloadBackup()) toast.success("تم تنزيل النسخة الاحتياطية");
                  else toast.error("تعذر تنزيل النسخة الاحتياطية");
                }}
              >
                <Download className="ml-1 h-4 w-4" />
                تصدير
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-11 flex-1 border-primary/30 bg-card/60"
                onClick={() => backupInputRef.current?.click()}
                disabled={importing}
              >
                <Upload className="ml-1 h-4 w-4" />
                {importing ? "جارٍ الاستيراد..." : "استيراد"}
              </Button>
            </div>
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportBackup}
            />
          </div>
          <div className="space-y-2">
            <Button variant="outline" onClick={handleClearHistory} className="h-11 w-full justify-start">
              <Trash2 className="ml-2 h-4 w-4" />
              مسح سجل الاستماع
            </Button>
            <Button
              variant="outline"
              onClick={handleClearAll}
              className="h-11 w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="ml-2 h-4 w-4" />
              مسح جميع البيانات المحلية
            </Button>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
            جميع البيانات محفوظة محليًا على جهازك فقط. لا نجمع أي معلومات شخصية.
          </p>
        </Card>
      </section>

      {/* ===== حول التطبيق ===== */}
      <section className="space-y-3" aria-labelledby="settings-about">
        <SectionTitle icon={Info} title="حول التطبيق" desc="المنصة، المصادر، والإصدار" id="settings-about" delay={3} />

        <Card className="rounded-2xl border-border/60 p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold">عن المنصة</h3>
          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
            منصة الصادق — منصة استماع إسلامية صوتية متكاملة، من إعداد وتطوير علي محمد الصادق.
            المصادر الدينية موثقة من القرآن الكريم والسنة الصحيحة.
          </p>
          <Badge variant="outline" className="rounded-full text-[10px]">
            الإصدار 2.0.0 — © 2026
          </Badge>
        </Card>
      </section>
    </div>
  );
}
