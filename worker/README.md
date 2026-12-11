# mb-gate — بوابة مباشر من أبوخليفة

Cloudflare Worker بيبقى البوابة الوحيدة لكل قراءة وكتابة على مستودع GitHub من لوحة الإدارة.
التوكن بقى Secret على Cloudflare، ومش بينزل على أي متصفح.

## ليه Worker ومش حل تاني

الموقع GitHub Pages = استضافة ستاتيك مفيها سيرفر، فأي رمز لازم يعدي على المتصفح.
الوركر هو الطبقة اللي بتشيل الرمز. الصفحات العامة فضلت زي ما هي على Pages؛ الوركر بيخدم
**صفحات الإدارة بس** (`/admin/...`) على دومين الوركر، فالcookie بيبقى نفس-الأصل (SameSite=Strict شغال فعلاً).

## الملفات

| ملف | وظيفته |
|---|---|
| `src/index.js` | الراوتر + كل الـhandlers |
| `src/lib.js` | base64، HMAC، PBKDF2، مقارنة بوقت ثابت، قواعد المسارات، فحص بايتات الصور |
| `src/session.js` | إنشاء/قراءة/إلغاء الجلسة + كوكي HttpOnly + CSRF |
| `src/throttle.js` | حد محاولات الدخول (لكل IP + على مستوى الموقع) |
| `src/github.js` | عميل GitHub Contents API |
| `src/pages.js` | صفحة الدخول + سكربت البوابة اللي بيتحقن في صفحات الإدارة |
| `test/run-tests.mjs` | 28 اختبار على الكود نفسه (KV وهمي + GitHub وهمي) |
| `test/panel-dom-test.mjs` | 7 اختبارات على صفحات اللوحة المعدّلة في DOM وهمي |
| `docs/deploy-ar.md` | خطوات النشر لإبراهيم بالمصري |
| `docs/security-notes.md` | إيه اللي محمي، وإيه اللي لسه مش محمي |

## الـAPI

كل المسارات تحت `/admin/api/` وعلى نفس أصل صفحة اللوحة.

| المسار | الطريقة | محتاج جلسة | محتاج CSRF |
|---|---|---|---|
| `/health` | GET | لا | لا |
| `/login` | POST `{password}` | لا | لا (فيه فحص Origin + قفل محاولات) |
| `/logout` | POST | نعم | نعم |
| `/session` | GET | لا (بيرد 401 لو مفيش) | لا |
| `/file?path=data/x.json` | GET | نعم | لا |
| `/file` | PUT `{path, content(base64), sha, message}` | نعم | نعم |
| `/upload` | POST `{path, content(base64), message}` | نعم | نعم |

صفحات الإدارة: `/admin/` (دخول) و`/admin/admin.html` و`/admin/news-post.html` و`/admin/news-review.html`
و`/admin/assets/*` — كلها بتمر على الجلسة، وبتتمرر من الموقع الأصلي مع حقن `/admin/_gate.js`.

## الأسرار المطلوبة (Cloudflare Secrets فقط)

- `GITHUB_TOKEN` — fine-grained، مستودع واحد، Contents: Read and write.
- `SESSION_SECRET` — 32 بايت عشوائية على الأقل (HMAC للكوكي وCSRF).
- `ADMIN_PASSWORD_HASH` — `pbkdf2$sha256$<iter>$<saltB64>$<hashB64>`.

مفيش سر في `wrangler.toml` ولا في الكود ولا في أي رد أو لوج.

## التشغيل والاختبار محليًا

```bash
# 1) اختبارات الكود (28 اختبار، من غير شبكة)
node test/run-tests.mjs

# 2) اختبارات صفحات اللوحة في DOM وهمي
npm i jsdom                      # مرة واحدة، مش جزء من الوركر
JSDOM_PATH=$PWD/node_modules/jsdom/lib/api.js node test/panel-dom-test.mjs

# 3) تشغيل حقيقي على workerd
printf 'SESSION_SECRET=%s\nADMIN_PASSWORD_HASH=%s\nGITHUB_TOKEN=%s\n' ... > .dev.vars
npx wrangler dev --port 8788
```

## النشر

شوف `docs/deploy-ar.md` لخطوات إبراهيم، والملخص التقني هنا:

```bash
wrangler kv namespace create MB_KV          # حط الـid في wrangler.toml
wrangler deploy
wrangler secret put GITHUB_TOKEN
wrangler secret put SESSION_SECRET
wrangler secret put ADMIN_PASSWORD_HASH
```

توليد هاش كلمة المرور (بيسيب الباسورد في الملف المؤقت بس، ومش بيطبعه):

```bash
node --input-type=module -e "import {pbkdf2B64} from './src/lib.js'; import {randomBytes} from 'node:crypto'; const s=randomBytes(16).toString('base64'); console.log('pbkdf2\$sha256\$10000\$'+s+'\$'+await pbkdf2B64(process.argv[1], s, 10000));" "$(cat /path/to/password/file)"
```

## بعد النشر: المطلوب من وكيل الواجهة

1. دمج الباتش (`patches/` أو الـdiff المرسل) على `admin.html`، `assets/js/admin.js`،
   `news-post.html`، `news-review.html`، و`assets/js/secret.js` (سطر رابط البوابة).
2. حط رابط البوابة في `GATE_URL` جوه `assets/js/secret.js` عشان ضغطة الـ7 تفتح اللوحة المحمية.

## طابور الأخبار: مفتاح لكل عنصر (بدل مصفوفة في مفتاح واحد)

الطابور (`data/news_queue.json`) مش مفتاح واحد: كل عنصر ليه مفتاحه `q:item:<id>`، ومعاهم
`q:rev` (رقم النسخة اللي اللوحة بتشوفه كـsha = `kv-<rev>`) و`q:mode` = `items`.

ليه: مع مفتاح واحد فيه مصفوفة، أي كتابتين قريبين من بعض بيقروا نسخة قديمة ويكتبوا فوق شغل
بعض — عناصر كانت بتضيع فعلاً (اتجرب: ٤ كتابات متوازية، واحد بس وصل). مع مفتاح لكل عنصر
مفيش تصادم خالص (اتجرب: ١٠ كتابات متوازية، العشرة وصلوا).

- القراءة بتجمع المصفوفة من المفاتيح وترتبها بالترتيب اللي اتكتبت بيه.
- كتابة اللوحة بتمسح بس العناصر اللي كانت موجودة وقت ما اللوحة قرأت (rev <= نسخة اللوحة)،
  فعنصر اتضاف من سكربت بعد قراءة اللوحة مستحيل يتمسح.
- المفتاح القديم (`file:data/news_queue.json`) لسه بيتقرا كـfallback لحد ما الترحيل يحوّل
  `q:mode`. يعني نشر الوركر لوحده مش بيغير أي حاجة قبل الترحيل.
- الترحيل: `python3 scripts/migrate_queue.py --dry-run` بعدين من غير `--dry-run`، وبعده
  `--verify`. المفتاح القديم ما بيتمسحش أبدًا.

### القيد المعروف: عدد عناصر الطابور

تجميع الطابور بيقرا مفتاح لكل عنصر، يعني الطلب الواحد بيعمل طلب فرعي لكل عنصر.
مع ١٢ عنصر الوضع مريح، لكن لو الطابور كبر فوق الأربعين تقريبًا ممكن نعدي حد الطلبات
الفرعية في خطة Workers المجانية، وساعتها لازم نشوف حل (تجميع مخزّن أو تقسيم).

### الرجوع للطريقة القديمة

1. امسح مفتاح `q:mode` من الـnamespace → الوركر يرجع يقرا المفتاح القديم فورًا (المصفوفة
   القديمة سليمة زي ما هي، الترحيل مش بيلمسها).
2. بعد كده امسح مفاتيح `q:item:*` و`q:rev` لو مش محتاجهم.
3. وللرجوع في الكود: `git revert` للكوميت بتاع الموديل ده، والكود القديم بيقرا المفتاح القديم.
