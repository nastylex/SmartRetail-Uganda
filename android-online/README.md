# Smart Retail Online for Android

This package opens the production website using AndroidX Trusted Web Activity support. A compatible browser can verify the website and app signing identity with the published Digital Asset Links file. A browser without that support can display its own controls. The launcher contains no store data or credentials. A browser, network connection and online account are required.

The package ID ug.smartretail.online is intentionally separate from the earlier ug.smartretail offline pilot. Do not uninstall the pilot before copying any records needed from it. No automatic import is performed.

Build with Android 35 build tools (TOOLS), the path to android-35/android.jar (PLATFORM), ECJ 3.38 (ECJ) and a LIBS directory containing AndroidX browser 1.8.0, core 1.13.1, annotation 1.5.0, collection 1.2.0, concurrent-futures 1.1.0 and Guava listenablefuture 1.0 jars. For AARs use the contained classes.jar. Set KEYSTORE and KEYPASS using secure local credentials, then run ./build.sh. Keep keys out of source control. If signing with another certificate, update online/public/.well-known/assetlinks.json and republish the site. Android requires a matching signing identity for an in-place update.
