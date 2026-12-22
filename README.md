# Smart Retail Uganda

[Open Smart Retail online](https://smartretail-uganda.vercel.app/) · [Online setup and operations](online/README.md)

[Download Smart Retail Online for Android](https://smartretail-uganda.vercel.app/SmartRetail-Online.apk)

The online app lives in `online/`. Sign in from a phone or desktop. On Android, choose Install app or Add to Home screen from the browser menu. This is separate from the original offline APK below.

## Original offline Android pilot 1.0

[Download the Android pilot](https://github.com/nastylex/SmartRetail-Uganda/raw/refs/heads/main/downloads/SmartRetail-Uganda.apk) · [SHA-256 checksum](SHA256SUMS)

The Android app opens a bundled local interface in Android System WebView. It uses the Java platform APIs and requires Android 9 or later with an up-to-date System WebView. The APK starts with an empty business. The separate practice HTML opens a sample bakery, uses temporary memory and cannot send Android alerts. Use fictional information in the practice version.

## Start a ledger

1. Enter the business name and confirm the same five digits twice. Store the passcode safely. The app locks on restart and when Android stops its activity. Backgrounding may discard an unsaved draft.
2. Allow notifications if desired. Open Shelves, add each product and optionally photograph it. The camera writes directly to private storage. The photo is reused when changing quantities, costs and prices. Replacing a photo or cancelling a draft can leave an unused encrypted picture in private storage.
3. Set the current quantity and add new units only when restocking. Enter cost to make or buy one unit, its selling fee and its selling price in whole UGX. The expiry field tracks one date per shelf item. For different batches, create separately named items or update the earliest date manually.
4. Use Records → Add day and select a date before entering figures. Daily totals leave stock unchanged. Product sales deduct stock by default today. Historical entries default to leaving current stock unchanged. Select the stock option for a missed day that should affect today's count. Enter historic prices explicitly when no dated price exists.
5. Save one record per business day. Enter an explicit zero on a day with no sales. Corrections replace the active entry and retain its prior figures in the record. Price changes never rewrite earlier records. A single daily row per product represents one unit price. Split different price groups into separate items when needed.
6. Finance shows revenue, gross profit (revenue less product costs), contribution profit (gross less selling fees), and operating profit (contribution less other recorded expenses). Credit sales count in revenue. The credit field records sales on credit, without collections or customer balances. Totals depend on complete records. No tax computation is included.
7. Settings changes the first reminder hour. Default local times are 7, 8, 9 and 10 pm while today has no entry. A daily morning stock reminder can appear for low stock or expiry within three days. The bell shows details. Android can defer or suppress alerts, particularly under battery restrictions or after force-stop.

## Privacy and limitations

No INTERNET permission, advertising, analytics or external account. The native bridge encrypts the ledger, a PIN verifier and photos with an Android Keystore AES-GCM key. The five-digit code gates normal app access and failed attempts trigger timed waits. This is a pilot without an independent security audit. Local app preferences include reminder state, dates and failed-attempt counters. Cloud backup and system transfer are disabled in the manifest. The private ledger uses atomic whole-file writes, best suited to a small shop.

Keep separate records during the pilot. There is no passcode recovery, backup export or restore. Clearing storage, losing the phone or uninstalling can permanently destroy data. Do not uninstall for an update. The pilot has a temporary signing identity. Rebuilding with a different key cannot update that installation in place. Use a stable signing key and plan data migration before a wider rollout.

## Build and tests

Use a Unix shell, Python 3, zip, a JDK with javac, Android SDK platform 35 and build tools 35.0.0. Set ANDROID_HOME. Set KEYSTORE to a local signing keystore and KEYPASS to its password, then run ./build.sh. The key entry should use the store password. The optional ECJ environment variable selects an Eclipse compiler jar. TOOLS and PLATFORM can point to the Android build tools directory and android.jar directly. Signing keys are excluded from source. The script assembles web sources and inline assets, compiles Java/resources, runs D8, aligns the APK, signs and verifies it.

Run node tests/ledger.cjs. For UI tests install Python Playwright and set CHROME to a Chromium executable. Run python3 assemble.py, python3 tests/ui.py and python3 tests/bridge.py. The latter uses a mock Android bridge. No Android runtime was available during initial testing.

For device acceptance use fictional records. Check first launch and wrong PIN delays, reopen after a reboot, photograph bread and check the gallery, test sellout/restock, and save two days at different unit prices. Check notifications with the phone locked before and after completing a day. Test offline, denied permissions, midnight rollover, low storage and long product lists before relying on the pilot.

Manrope font and Lucide icons are bundled. See assets/OFL.txt and assets/LICENSE.
