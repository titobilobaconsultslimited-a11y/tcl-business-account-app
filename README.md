# TCL Business Account Portal

A Next.js portal for client and service records, transactions, invoicing, receipts, and financial statements.

## Requirements

- Node.js 20 or later
- npm
- PostgreSQL / Neon connection string for persistent deployments
- Gmail account with 2-Step Verification enabled and a Google App Password for outgoing mail

## Local setup

1. Install packages with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `DATABASE_URL`, `APP_LOGIN_EMAIL`, an `APP_LOGIN_PASSWORD` of at least 12 characters, and a unique random `APP_SESSION_SECRET` of at least 32 characters.
4. For Gmail delivery, set `GMAIL_USER` to the sending Gmail address and `GMAIL_APP_PASSWORD` to its Google App Password.
5. Set `FINANCIAL_OPENING_BANK_BALANCE` and `FINANCIAL_SHARE_CAPITAL` to the actual accounting opening balances.
6. Start the application with `npm run dev`.

Never commit `.env.local`, a Gmail App Password, database credentials, or the application login password. In production, store these values in the hosting provider's encrypted environment-variable settings. The local JSON database is intended for development only; use PostgreSQL for persistent or multi-instance deployments.

## Gmail setup

Enable 2-Step Verification for the Gmail account, then create an App Password in the Google Account security settings. Use that generated password only as `GMAIL_APP_PASSWORD`; do not use the normal Gmail password. The app uses Gmail's SMTP service over TLS on port 465. Gmail configuration is server-only and is not returned by settings or API responses.

From the app, send annual returns reminders from the Annual Returns tracker, birthday wishes from Birthdays, and invoice or receipt PDFs from Invoices & Receipts. Nigerian client phone numbers are normalized to `+234` when saved and existing records are migrated; WhatsApp actions open a prefilled message for the user to review and send. Local 11-digit numbers beginning with `0` and 10-digit subscriber numbers are recognized. Other international formats are preserved, and a WhatsApp action is shown only when a usable international number is available.

The Birthdays tab supports multiple registered people per business and stores each person's birth month and year. It shows the age they turn that year, reminds once per month, and enables email or WhatsApp wishes during their birth month. Automated birthday emails are sent on the first day of each person's birth month when they have not already been marked as wished that year.

The daily scheduled job also sends annual returns emails 7 days before the filing due date, on the due date, and every 7 days while the filing remains pending. Reminders stop for the current due date when the record is no longer pending or its due date changes. Scheduled email event keys prevent repeat delivery when the daily job is retried; failed email sends can be retried on the next scheduled run.

## Checks

- `npm test` runs unit tests for invoice calculations, date validation, signed sessions, and atomic payment records.
- `npm run lint` runs ESLint.
- `npm run build` creates a production build.

## Deployment notes

Configure the same environment variables on the deployment host, including `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and `CRON_SECRET`, use a strong unique session signing secret, and redeploy after changing secrets. The existing Vercel Cron job runs daily at 08:00 UTC (09:00 Lagos time); scheduled email delivery uses the configured Gmail SMTP account and requires no additional email provider API. Keep database backups and verify financial opening balances with an accountant before relying on generated statements for filings.

## Phone push notifications

The app can send push alerts for annual returns due in 7 days, due today, or overdue; fully paid invoices; client birthdays not yet marked as wished; and the previous day's income and expenses. The daily summary is scheduled for 9:00 AM Lagos time.

1. Generate a VAPID key pair with `npx web-push generate-vapid-keys`.
2. Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, and a random `CRON_SECRET` in Vercel's encrypted environment variables. For automatic email reminders, also set `GMAIL_USER` and `GMAIL_APP_PASSWORD`. Keep the private key, app password, and cron secret server-side; never commit them.
3. Redeploy. `vercel.json` schedules the daily job for 08:00 UTC (09:00 Lagos time), and the cron endpoint checks Vercel's `Authorization` header against `CRON_SECRET`.
4. Open the installed app, sign in, then choose **Settings > Phone push notifications > Enable notifications on this device**. Allow notifications when prompted. On iPhone or iPad, install the app to the Home Screen first.

Push notifications require HTTPS, a supported browser, and a persistent PostgreSQL/Neon database in production. Vercel Cron runs on the production deployment.
