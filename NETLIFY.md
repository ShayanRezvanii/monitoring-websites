# Netlify

Register failed چون SQLite روی Netlify فایل فقط‌خواندنی است و معمولاً `AUTH_SECRET` هم ست نشده.

## متغیرهای محیطی (الزامی)

Site configuration → Environment variables:

| Key | Value |
|-----|--------|
| `AUTH_SECRET` | یک رشته تصادفی بلند (حداقل ۳۲ کاراکتر) |
| `DATABASE_URL` | `file:/tmp/pulsemonitor.db` |

مثال برای `AUTH_SECRET`:

```
openssl rand -base64 48
```

بعد از ذخیره، **Redeploy** کن.

## محدودیت مهم

دیسک `/tmp` روی Netlify پایدار نیست. بعد از cold start ممکن است کاربر ثبت‌شده پاک شود.

این داشبورد برای VPS / Node (`npm run start`) ساخته شده، نه serverless.

اگر حتماً Netlify می‌خواهی، از دیتابیس میزبانی‌شده (مثلاً Turso) استفاده کن.
