# Enquiry form → Google Sheet + email

Each enquiry submitted on the website:

1. is checked by `api/enquiry.js` on the server: validation, a hidden honeypot field, a minimum fill time
   and a per-IP limit (5 per 10 minutes),
2. is sent with a shared secret to the Apps Script in this folder, which
   - adds a row to the **Enquiries** sheet (File → Download → Microsoft Excel (.xlsx) whenever you want an Excel file),
   - emails you the details (reply goes straight to the student),
   - emails the student a confirmation (at most one per address every 10 minutes).

The sheet URL and the secret only exist on the server. The browser only ever talks to `/api/enquiry`.

## One-time setup (about 10 minutes)

1. **Create the sheet.** Open <https://sheets.new>, name it e.g. "DYPU admission enquiries".
2. **Add the script.** In the sheet: Extensions → Apps Script. Delete the sample code, paste all of
   `Code.gs`, save.
3. **Set the secret.** Generate a random string, e.g. run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   In Apps Script: Project Settings (gear) → Script properties → Add:
   - `WEBHOOK_SECRET` = that string (required)
   - `NOTIFY_EMAIL` = where notifications go; comma-separate several (optional, defaults to your Google account)
   - `SENDER_NAME` = name shown on the emails (optional)
4. **Authorise and test.** In the editor choose the function `setup` → Run → allow the permissions
   (Sheets and "send email as you"). Then run `testEnquiry`: a test row appears and you receive both emails.
5. **Deploy.** Deploy → New deployment → type **Web app** →
   Execute as: **Me**, Who has access: **Anyone** → Deploy. Copy the URL ending in `/exec`.
   ("Anyone" is required for the website's server to reach it; requests without the secret are refused.)
6. **Connect the website.** In Vercel → Project → Settings → Environment Variables (Production):
   - `SHEETS_WEBHOOK_URL` = the `/exec` URL
   - `SHEETS_WEBHOOK_SECRET` = the same random string
   Redeploy. For local testing put the same two lines plus `VITE_CRM_ENDPOINT=/api/enquiry` in `.env`
   and run `npm run dev`.

When you change `Code.gs` later: Deploy → Manage deployments → edit → Version: New version (the URL stays the same).

## Limits and notes

- Gmail (MailApp) quota: about 100 recipients a day on a free Google account, 1,500 on Google Workspace.
  Every enquiry uses 2 (you + student). The sheet row is saved even when the quota is used up.
- For production, run the script from a Google account the university owns, so the emails come from
  the university and the data stays with it.
- Cells starting with `=`, `+`, `-` or `@` are stored as text, so a submission cannot inject a formula
  into the sheet or into Excel when downloaded.
- The per-IP limit lives in memory per serverless instance, so it slows abuse but is not a hard limit.
  If spam becomes a problem, add Cloudflare Turnstile or Vercel's firewall rate limiting.
- Personal data (name, phone, email) lands in the sheet: share it only with the admissions team.
