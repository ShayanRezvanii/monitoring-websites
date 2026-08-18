# Deploy to GitHub — راهنمای سریع

## روش ۱ (ساده‌تر) — ساخت ریپو از سایت GitHub

1. برو به: https://github.com/new
2. Repository name: `monitoring-websites`
3. **Public** یا Private — هر کدام که می‌خواهی
4. **تیک README / .gitignore / license را نزن** (ریپو خالی باشد)
5. Create repository

بعد در PowerShell داخل پوشه پروژه:

```powershell
cd C:\Users\s.rezvani\Documents\MonitoringWebsites
git remote add origin https://github.com/ShayanRezvanii/monitoring-websites.git
git push -u origin main
```

اگر از تو پسورد خواست، از **Personal Access Token** استفاده کن (روش ۲).

---

## روش ۲ — Token (بدون کد دستگاه)

1. برو به: https://github.com/settings/tokens/new
2. Note: `cursor-deploy`
3. Expiration: 90 days
4. Scopes: تیک **`repo`**
5. Generate token — token را کپی کن (فقط یک بار نشان داده می‌شود)

در PowerShell:

```powershell
$env:Path += ";C:\Program Files\GitHub CLI"
echo YOUR_TOKEN_HERE | gh auth login --with-token
gh repo create ShayanRezvanii/monitoring-websites --public --source=. --remote=origin --push
```

یا بدون gh:

```powershell
git remote add origin https://github.com/ShayanRezvanii/monitoring-websites.git
git push -u origin main
# Username: ShayanRezvanii
# Password: <همان token>
```

---

## روش ۳ — کد دستگاه gh

کد در **خروجی ترمینال Cursor** چاپ می‌شود، نه داخل اپ GitHub.

1. در Cursor ترمینال بزن: `gh auth login`
2. کدی مثل `2BDB-C345` در ترمینال می‌بینی
3. برو https://github.com/login/device
4. همان کد را **خودت تایپ کن** در سایت
5. بعد:

```powershell
gh repo create monitoring-websites --public --source=. --remote=origin --push
```

---

## وضعیت فعلی پروژه

- Git commit آماده است روی branch `main`
- `.env` و `dev.db` push **نمی‌شوند** (امن)
- Remote پیش‌فرض: `https://github.com/ShayanRezvanii/monitoring-websites.git`
