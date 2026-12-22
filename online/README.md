# Smart Retail Uganda online

[Open the live workspace](https://smartretail-uganda.vercel.app/)

[Install Smart Retail Online for Android](https://smartretail-uganda.vercel.app/SmartRetail-Online.apk) or install from the browser's Add to Home Screen or Install menu to run in a separate window. A network connection is required. This version uses the website on both phone and desktop. The original Android pilot is independent, with no automatic transfer of its local data.

## Using one account

1. Choose Create a business. Enter a business name, email and a password of at least 10 characters. Keep the password safe. Email delivery, verification and forgotten-password recovery are not set up.
2. Sign in as Manager to add products and costs. Switch view for On-Site sales. Changing the role on one browser affects its other tabs. For simultaneous roles or calls use two independent devices or browser profiles.
3. To connect a separate shop device, open Settings → On-Site access and generate a staff code. Use the business email plus this code on the staff device. Revoke access from Settings. The code is a credential. Keep it private.
4. Use New sale to record each purchase. Daily entry reviews or corrects the cumulative day. Do not add the day's purchases twice. Ledger dates use Uganda time. Earlier records default to leaving stock unchanged.
5. Enable notifications separately on each device for the intended role. On sign-out, the browser subscription is removed locally. Permissions, network availability and browser background processing affect delivery. The daily reminder job runs around 7 pm Uganda time. The open app also checks for missing entries hourly until 10 pm.
6. Calls use a microphone, WebRTC and a public STUN server. No recording or paid relay. For a call both roles should be online. Voice can fail behind restrictive networks. Refresh the page to check for new incoming calls if push is disabled.
7. Download a CSV of daily financial totals from Manager settings. Keep separate records during the pilot.

## Run and maintain

This folder is the Vercel project root. Use Node 24+, npm ci, then node tests/ledger.mjs. Configure a private Vercel Blob store in the same region as the functions. Set BLOB_READ_WRITE_TOKEN or use a connected private store with OIDC. Use independent, high-entropy secret values for APP_KEY and CRON_SECRET. Keep APP_KEY stable because it also maps account emails to ledger paths. Set PUSH_PUBLIC and PUSH_PRIVATE to a Web Push VAPID key pair and edit the subject in lib/notify.js for another deployment. Never commit keys. Deploy the contents of this directory to Vercel. The initial deployment was uploaded directly, without automatic Git deploys.

For tests/flow.py use Python Playwright, CHROME, TEST_EMAIL and TEST_URL with an isolated test deployment. The integration test creates a business, so use a fresh test email on each run.

One private versioned-by-ETag JSON object per business, plus separate photo objects. Each update checks the original version before writing. Aim for small businesses only. A 3.2 MB ledger maximum, one staff access code per shop, and one shared voice channel limit scale. Passwords use salted scrypt. Rate limiting is per warm function instance. Before wider public onboarding add verified email, account recovery, distributed abuse controls, retention and independent backups, then move transaction history to a database. The deployment includes a scheduled job for up to 100 workspaces. Monitor Vercel usage, especially if the app stays open for long shifts.
