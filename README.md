# Equipment Borrower Management System (EBMS)

Installable PWA for office equipment registration, QR-based borrow/return tracking, borrower profiles, overdue monitoring, and automated Google Apps Script email reminders.

## Stack

- **Frontend:** Vite, Tailwind CSS, Flowbite, Motion, Anime.js, Three.js, Chart.js, `qrcode`, `html5-qrcode`, `signature_pad`, `vite-plugin-pwa`
- **Backend:** Google Apps Script (`apps-script/Code.gs`, `Mailer.gs`, `Analytics.gs`)
- **Database & Storage:** Google Sheets + Google Drive
- **Hosting:** GitHub Pages (`.github/workflows/deploy.yml`)

## Local Development

```bash
npm install
npm run dev
```

Without a configured Google Apps Script `/exec` URL, the app runs in **Demo Mode** using `localStorage` so you can test every workflow (OTP login, equipment registration, QR routing, borrow/return signatures, unreturned list, and dashboard charts) immediately.

## Backend Deployment (Google Apps Script)

1. Create a Google Sheet named **EBMS Database** and a Google Drive folder named **EBMS Uploads**.
2. Open **Extensions → Apps Script** from the Sheet.
3. Copy `apps-script/appsscript.json`, `apps-script/Code.gs`, `apps-script/Mailer.gs`, and `apps-script/Analytics.gs` into the Apps Script project.
4. Run `setupSheets()` and grant permissions, then run `setupTriggers()` to install the 8:00 AM `Asia/Manila` daily reminder trigger.
5. Set `drive_folder_id` in the `SETTINGS` sheet and verify your admin email in `USERS`.
6. Click **Deploy → New deployment → Web app** (**Execute as: Me**, **Who has access: Anyone**) and copy the `/exec` URL.
7. Paste the `/exec` URL into **Settings** in the app (or set `VITE_API_URL` as a GitHub Actions repository variable).

## Build

```bash
npm run build
```
