# عقود التخزين — docs/STORAGE-CONTRACTS.md

> المرجع الموحّد لكل مفتاح تخزين في منصة الصادق. أي ميزة جديدة تخزّن بيانات
> تُسجَّل هنا (قاعدة 8-5 من SDS-2). كل شيء محلي على جهاز المستخدم — لا يُرسل
> أي مفتاح لأي خادم.

قواعد عامة:

- بادئة localStorage الموحدة: `sadik:` — ولا يُكتب أي مفتاح بغيرها.
- القيم تُخزَّن JSON دائمًا عبر `src/lib/storage/index.ts` (باستثناء بعض
  المفاتيح النصية البسيطة مثل `"1"/"0"` المعلنة أدناه).
- كل المفاتيح client-only و hydration-safe (لا تُقرأ أثناء التصيير الخادمي).
- النسخ الاحتياطي: من الإعدادات عبر `src/lib/backup.ts` (ملف JSON للمستخدم) —
  عمود «نسخة احتياطية؟» يوضح ما يشمله ما تم التوثيق له في الكود.

## localStorage — `sadik:*`

| المفتاح | الوحدة المالكة | الشكل | ملاحظات | نسخة احتياطية؟ |
|---|---|---|---|---|
| `sadik:reciter-id` | `src/lib/storage/index.ts` (settingsStorage) | `string` (معرّف قارئ، افتراضي `alafasy`) | يقرأه ويكتبه player store عبر `setReciterId` | لا موثق |
| `sadik:theme` | `src/components/layout/theme-provider.tsx` | `"light" \| "dark" \| "system"` (نص) | يطبَّق قبل الترطيب لمنع وميض الثيم | لا |
| `sadik:onboarded` | `src/components/onboarding/welcome-sheet.tsx` | `"v2"` (نص) | علم أول زيارة — ورقة الترحيب تظهر إن غاب؛ غيّر القيمة لنسخة جديدة لإعادة العرض | لا |
| `sadik:show-translation` | `src/components/quran/quran-text-view.tsx` | `"1" \| "0"` (نص بسيط) | إظهار/إخفاء الترجمة في نص المصحف | لا |
| `sadik:continue-listening` | `src/lib/audio/engine.ts` (continueStorage) | `{trackId, title, category, reciterOrSpeaker, audioUrl, surahId, ayahStart, ayahEnd, currentTime, duration, updatedAt…}` | آخر موضع استماع — بطاقة «متابعة الاستماع» | لا موثق |
| `sadik:audio-source-config` | `src/lib/providers/contentProvider.ts` | `object` (إعدادات مصادر الصوت) | بدائل المصادر عند تعذر أحدها | لا |
| `sadik:prayer:settings` | `src/lib/storage/prayer-settings.ts` | `{methodId: "egyptian"\|"ummAlQura"\|"karachi"\|"mwl", madhab: "shafi"\|"hanafi"\|"cairo", location…}` (object) | المواقيت والطريقة والمذهب والموقع | لا |
| `sadik:location` | `src/app/qibla/page.tsx` | `object` (إحداثيات/مدينة) | موقع القبلة — لا يغادر الجهاز أبدًا | لا |
| `sadik:notify:prayer:settings` | `src/services/notifications/prayer-scheduler.ts` | `object` (تفعيل لكل صلاة) | إشعارات المواقيت — تعمل وال موقع مفتوحًا | لا |
| `sadik:notify:prayer:fired` | `src/services/notifications/prayer-scheduler.ts` | `Record<"YYYY-MM-DD HH:mm" \| key, true>` (map) | ذاكرة منع تكرار الإشعار في اليوم نفسه | لا |
| `sadik:progress:streak` | `src/lib/storage/progress.ts` | `{currentStreak, bestStreak, lastActiveDate, history[]}` | سلسلة الأيام المتصلة | لا |
| `sadik:progress:goal-pages` | `src/lib/storage/progress.ts` | `number` (1..604) | هدف الختمة اليومي بالصفحات | لا |
| `sadik:progress:khatmah-pages` | `src/lib/storage/progress.ts` | `number[]` (فهارس 0..603) | الصفحات المحفوظة | لا |
| `sadik:progress:review-pages` | `src/lib/storage/progress.ts` | `number[]` (فهارس 0..603) | الصفحات قيد المراجعة | لا |
| `sadik:progress:daily-log` | `src/lib/storage/progress.ts` | `Record<"YYYY-MM-DD", pagesDone>` | سجل الصفحات اليومي | لا |
| `sadik:khatmah` | `src/app/hifdh/page.tsx` | `{completedJuz: number[], startedAt: number}` | أجزاء الختمة المكتملة | لا |
| `sadik:hifdh` | `src/app/hifdh/page.tsx` | `Record<surahId, memorizedAyahCount>` | عدد الآيات المحفوظة لكل سورة | لا |
| `sadik:tasbih` | `src/lib/backup.ts` | `object` (مجمّع التسبيح المُصدَّر) | المفتاح الذي يقرأه/يكتبه ملف النسخ الاحتياطي صراحة | **نعم — موثق في backup.ts** |
| `sadik:tasbih:custom-dhikr` | `src/lib/storage/tasbih.ts` | `DhikrItem[]` | الأذكار المخصصة للمستخدم | لا |
| `sadik:tasbih:counts` | `src/lib/storage/tasbih.ts` | `Record<id, DhikrCounts>` | العدّادات الجارية | لا |
| `sadik:tasbih:history` | `src/lib/storage/tasbih.ts` | `CompletedTarget[]` | الأهداف المكتملة | لا |
| `sadik:tasbih:vibration` | `src/lib/storage/tasbih.ts` | `boolean` | اهتزاز عند كل تسبيحة | لا |
| `sadik:tasbih:selected-id` | `src/lib/storage/tasbih.ts` | `string` | الذكر المحدد حاليًا | لا |
| `sadik:duas:favorites` | `src/lib/storage/duas.ts` | `string[]` (معرّفات أدعية) | مفضلة الأدعية | لا |
| `sadik:duas:repeat-counts` | `src/lib/storage/duas.ts` | `Record<string, number>` | عدد التكرار لكل دعاء | لا |
| `sadik:names-tasbih-counts` | `src/app/names/page.tsx` | `Record<nameId, number>` | سبحة أسماء الله الحسنى لكل اسم | لا |
| `sadik:salawat:{id}:{target}` | `src/app/salawat/page.tsx` | `number` (نص عدّاد) | مفاتيح ديناميكية لكل صيغة صلاة وهدفها (عشر صيغ × أهداف) | لا |
| `sadik:goal` | `src/app/library/page.tsx` | `object` (هدف الاستماع) | هدف المكتبة — يُحذف بالمفتاح عند الصفر | لا |

مفاتيح عبر `storageStorage` العامة (`src/lib/storage/index.ts`، بادئة `sadik:`
ضمنية): `favoriteStorage` و `historyStorage` و `queueStorage` و
`sessionStorage` و `notificationStorage` و `downloadsStorage` — لا تُستدعى
داخل التطبيق إلا بأسماء دلالية، فانظر الملف نفسه للتفصيل عند إضافة أعمدة جديدة.

## IndexedDB — `sadik-db`

| المخزن (object store) | المفتاح (keyPath) | الشكل | ملاحظات |
|---|---|---|---|
| `downloads` | `id` | `{id, …metadata}` (سجل تنزيل) | فهرس التنزيلات في «مكتبتي» — الأساس للاستماع دون اتصال |
| `audio-blobs` | `key` | `{key, blob: Blob}` | كتل الصوت (mp3) الفعلية — تستخدم للتنزيلات غير المتصلة |

الاسم `sadik-db` معرَّف في `src/lib/storage/index.ts` (DB_VERSION واحد)،
والوصول عبر `downloadsStorage` وواجهات IDB في الملف نفسه.

## لا شيء آخر

لا مفاتيح `sadik:search*` (فهرس البحث مضمَّن في الحزمة لا في التخزين)، ولا
كوكيز تتبع، ولا تخزين خارج `sadik:*` و `sadik-db`.
