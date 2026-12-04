# مباشر من أبوخليفة

تطبيق ويب ثابت (Static) + لوحة أدمن، بدون قاعدة بيانات. كل البيانات في `data/data.json` داخل المستودع، ولوحة الأدمن بتعدّله عن طريق GitHub API.

## التشغيل

1. ارفع الملفات دي على مستودع GitHub.
2. فعّل GitHub Pages: Settings ← Pages ← Source: Deploy from a branch ← `main` / (root).
3. الموقع هيشتغل على `https://<user>.github.io/<repo>/`.

## لوحة الأدمن

- افتح `admin.html` من على الموقع.
- هتحتاج Personal Access Token بصلاحية **Contents: Read and write** على المستودع:
  من <https://github.com/settings/personal-access-tokens> ← Fine-grained tokens ← اختار المستودع ← Permissions: Contents = Read and write.
- الرمز والمستودع بيتخزنوا على جهازك بس (localStorage).
- أي حفظ بيعمل Commit جديد، والتعديل يظهر على الموقع خلال دقيقة تقريبًا.

## بنية الملفات

| المسار | الوظيفة |
| --- | --- |
| `index.html` | التطبيق: الأخبار، استوديو التصميم، المساعد الذكي، التواصل |
| `admin.html` | لوحة الأدمن |
| `data/data.json` | كل المحتوى (الإعدادات والمنشورات) |
| `assets/img/` | اللوجو والإطار المعتمدين |
| `assets/uploads/` | صور المنشورات (بتترفع من لوحة الأدمن) |

## المساعد الذكي

بيشتغل بمفتاح Google Gemini مجاني من <https://aistudio.google.com/apikey>. المفتاح بيتخزن على جهاز المستخدم بس.
