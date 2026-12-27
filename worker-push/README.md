# mb-push — إشعارات الويبه لمباشر من أبوخليفة

وركر Cloudflare صغير بيبعت إشعارات المتصفح (Web Push) للمشتركين. **التكلفة صفر** على الخطة المجانية.

## الحقيقة التقنية (مهم)
- **أندرويد/كروم:** الإشعارات تشتغل من المتصفح نفسه بدون تثبيت التطبيق.
- **آيفون/آيباد:** الإشعارات تشتغل **بس** لو المنصة مضافة للشاشة الرئيسية (iOS 16.4+). جوه سفاري نفسه مفيش إشعارات. عشان كده الزر بيعرض خطوات «إضافة إلى الشاشة الرئيسية» بدل ما يشتغل ويقف.
- البوش بيتبعت **فاضي** (بدون payload) عشان ما نحتاجش تشفير AES/ECDH. النص بييجي من `GET /latest` وقت وصول الإشعار في الـservice worker. أبسط وأقل كود.
- **حد الخطة المجانية:** Worker 100,000 طلب/يوم، و50 subrequest لكل طلب. عشان كده البث بيتبعت على دفعات ٤٥ مشترك كل دقيقة (cron). ٢٦٠٠ مشترك = البث كله يوصل خلال حوالي ساعة.

## النشر (مرة واحدة)
```bash
cd worker-push
npm i -g wrangler           # أو npx wrangler
wrangler login              # بحساب Cloudflare بتاع إبراهيم
wrangler kv namespace create MB_PUSH     # هيطبع id → حطه في wrangler.toml
node gen-vapid.mjs          # يطبع VAPID_PUBLIC_KEY و VAPID_PRIVATE_JWK
wrangler secret put VAPID_PRIVATE_JWK    # الصق الـ JSON
wrangler secret put VAPID_PUBLIC_KEY     # الصق المفتاح العام
wrangler secret put ADMIN_TOKEN          # أي نص طويل عشوائي (سر الإرسال)
wrangler secret put VAPID_SUBJECT        # mailto:Ibrahim.ahmed.khalf@gmail.com
wrangler deploy
```
بعد النشر:
1. لو المفتاح العام اتغيّر، حدّث `VAPID` في `assets/js/notify.js` وارفع `?v=`.
2. اتأكد إن `https://mb-push.mubashir-abukhalifa.workers.dev/health` بيرجع `{"ok":true}` — الزر بيختفي لوحده لو الوركر مش موجود، فمفيش زر مكسور.

## إرسال إشعار
```bash
curl -X POST https://mb-push.mubashir-abukhalifa.workers.dev/send \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title":"خبر جديد","body":"تعديل مواصفات عملة الجنيهين","url":"news-coin-2egp-20261226.html"}'
```
بيرجع `{subs, chunks}`. الإرسال الفعلي بيبدأ في أول دقيقة بعد كده (cron).

## الملفات
- `index.js` — الوركر (subscribe / unsubscribe / send / latest / health + cron).
- `wrangler.toml` — الإعدادات والـ cron.
- `gen-vapid.mjs` — توليد مفاتيح VAPID.

## ملاحظات
- مفيش أي بيانات شخصية: الاشتراك = endpoint + مفاتيح التشفير بتاعة المتصفح بس، ومفيش IP ولا اسم.
- الاشتراكات اللي بترجع 404/410 (المستخدم شال الإشعارات أو مسح المتصفح) بتتشال أوتوماتيك.
