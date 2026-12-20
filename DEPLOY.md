# نشر نسخة التيست (mb-new) على Cloudflare Workers

الفرع ده فيه المشروع كامل كتطبيق Next.js في جذر الريبو (مش جوه فولدر)، ومظبوط لـ OpenNext على Cloudflare.

## 1) قبل البناء — الصور
مجلد `public/assets` (حوالي 190 ميجا) مش مرفوع على الفرع ده عشان حجمه.
بيتبني من نفس ريبو المشروع على `main`:

```bash
git fetch origin main
git checkout origin/main -- assets
mkdir -p public && rm -rf public/assets && cp -r assets public/assets
```

(لو `public/assets` موجود أصلًا ومظبوط، الخطوة دي مش لازمة.)

## 2) البناء والنشر

```bash
npm ci
npx opennextjs-cloudflare build
npx wrangler deploy
```

- اسم الـWorker: **mb-new** (مظبوط في `wrangler.jsonc`).
- إعداد الـWorker: `main = .open-next/worker.js`، `assets.directory = .open-next/assets`، `compatibility_flags = ["nodejs_compat"]`، `compatibility_date = 2025-03-25`.
- ملف الإعداد: `wrangler.jsonc` + `open-next.config.ts`.

## 3) المتغيرات والأسرار على الـWorker

| الاسم | النوع | القيمة |
|---|---|---|
| `ABU_KHALIFA_SESSION_SECRET` | secret | نص عشوائي قوي (توقيع جلسات الدخول) |
| `ABU_KHALIFA_STORAGE_DRIVER` | var | `github` (عشان الكتابة تشتغل — شوف تحت) |
| `ABU_KHALIFA_GITHUB_OWNER` | var | `ibrahimahmedkhalf-netizen` |
| `ABU_KHALIFA_GITHUB_REPO` | var | `mubashir-abukhalifa` |
| `ABU_KHALIFA_GITHUB_BRANCH` | var | `test-merge-20261220` |
| `ABU_KHALIFA_GITHUB_FILE_PATH` | var | `data/db.json` |
| `ABU_KHALIFA_GITHUB_TOKEN` | secret | توكن GitHub بصلاحية `contents: write` على الريبو |

```bash
npx wrangler secret put ABU_KHALIFA_SESSION_SECRET
npx wrangler secret put ABU_KHALIFA_GITHUB_TOKEN
npx wrangler deploy
```

من غير `ABU_KHALIFA_STORAGE_DRIVER=github` الموقع بيقرا نسخة `data/db.json` المضمّنة في البيلد (قراءة بس، وأي إضافة أو تعديل هيفشل).

## 4) ملاحظات
- كل عملية حفظ معناها كوميت جديد على `data/db.json` في الفرع ده (مش على `main`).
- لوحة الإدارة: `/login` ثم `/admin` (حساب الأدمن في `data/db.json`).
- في `data/slider-items.json` قائمة كروت السلايدر المحفوظة (بتُستخدم على Workers لأن مفيش نظام ملفات لقراءة الصور).
