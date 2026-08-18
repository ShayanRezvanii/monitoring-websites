# Deploy on offline Windows server (بدون اینترنت)

## مشکل شما

| خطا | علت |
|-----|-----|
| `ETIMEDOUT 142.251.13.95:443` | Next.js می‌خواست فونت Google (Geist) دانلود کند — **حذف شد** |
| `next-swc.win32-x64-msvc.node is not a valid Win32 application` | `node_modules` روی سرور ناقص/اشتباه کپی شده یا build روی سرور بدون اینترنت اجرا شده |

## قانون مهم

**روی سرور build نکنید.** روی PC خودتان build بگیرید و کل پوشه آماده را ببرید.

---

## مرحله ۱ — روی PC (با اینترنت)

```powershell
cd C:\Users\s.rezvani\Documents\MonitoringWebsites
npm install
npm run build
```

سپس فایل zip بسازید:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\pack-offline.ps1
```

یا دستی این پوشه/فایل‌ها را zip کنید:

```
MonitoringWebsites/
├── .next/                 ← خروجی build (الزامی)
├── node_modules/          ← کامل، بدون حذف (الزامی)
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── dev.db             ← اختیاری (دیتای موجود)
├── public/
├── src/                   ← برای instrumentation و API
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
├── postcss.config.mjs
├── eslint.config.mjs
└── .env                   ← تنظیمات سرور (بسازید)
```

---

## مرحله ۲ — روی سرور (بدون اینترنت)

1. zip را extract کنید در:
   ```
   C:\inetpub\wwwroot\MonitoringWebsites
   ```

2. فایل `.env` بسازید:

```env
DATABASE_URL="file:./prisma/dev.db"
AUTH_SECRET="یک-رشته-طولانی-تصادفی-برای-امنیت"
NEXT_PUBLIC_APP_NAME="PulseMonitor"
```

3. اگر دیتابیس خالی است (اولین بار):

```powershell
cd C:\inetpub\wwwroot\MonitoringWebsites
npx prisma migrate deploy
```

> `migrate deploy` فقط migration محلی را اجرا می‌کند — به اینترنت نیاز ندارد.

4. اجرا:

```powershell
npm run start
```

پیش‌فرض: `http://localhost:3000`

---

## IIS

Next.js مستقیم روی IIS اجرا نمی‌شود. یکی از این روش‌ها:

**روش A — Node + Reverse Proxy (پیشنهادی)**  
- Node را با `npm run start` روی پورت 3000 اجرا کنید  
- در IIS از URL Rewrite / ARR به `http://127.0.0.1:3000` proxy بزنید  

**روش B — Windows Service با PM2/NSSM**  
- `npm run start` را به‌صورت سرویس ثبت کنید تا بعد از reboot بالا بیاید  

---

## چک‌لیست خطاهای رایج

| مشکل | راه‌حل |
|------|--------|
| SWC invalid | `node_modules` را دوباره از PC کامل کپی کنید؛ روی سرور `npm install` نزنید |
| ETIMEDOUT Google | فونت Google حذف شده؛ دوباره build بگیرید و `.next` جدید ببرید |
| Prisma error | روی PC قبل از zip: `npx prisma generate` (در build خودکار است) |
| Permission | به IIS_IUSRS یا user سرویس، read روی پوشه + write روی `prisma/dev.db` بدهید |

---

## حداقل فایل‌های ضروری (خلاصه)

| فایل/پوشه | لازم؟ |
|-----------|-------|
| `.next/` | ✅ |
| `node_modules/` | ✅ (کامل) |
| `prisma/` | ✅ |
| `public/` | ✅ |
| `src/` | ✅ |
| `package.json` | ✅ |
| `.env` | ✅ |
| `next.config.ts` | ✅ |

**نیازی نیست روی سرور:** `npm install`، `npm run build`، git، source dev-only
