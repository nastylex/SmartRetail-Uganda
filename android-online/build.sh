#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
: "${TOOLS:?}" "${PLATFORM:?}" "${ECJ:?}" "${KEYSTORE:?}" "${KEYPASS:?}" "${LIBS:?}"
rm -rf build; mkdir -p build/{classes,gen,assets}
cp third-party/* build/assets/
"$TOOLS/aapt2" compile --dir res -o build/res.zip
"$TOOLS/aapt2" link -I "$PLATFORM" -A build/assets -o build/app.apk --manifest AndroidManifest.xml --java build/gen build/res.zip
classpath=$(printf '%s:' "$LIBS"/*.jar)
java -jar "$ECJ" -proc:none -warn:none -1.8 -bootclasspath "$PLATFORM:$TOOLS/core-lambda-stubs.jar" -classpath "$classpath" -d build/classes $(find src build/gen -name '*.java')
java -cp "$TOOLS/lib/d8.jar" com.android.tools.r8.R8 --release --min-api 28 --lib "$PLATFORM" --pg-conf rules.pro --output build $(find build/classes -name '*.class') "$LIBS"/*.jar
(cd build;zip -q app.apk classes.dex)
"$TOOLS/zipalign" -f 4 build/app.apk build/aligned.apk
"$TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out build/SmartRetail-Online.apk build/aligned.apk
"$TOOLS/apksigner" verify --verbose --print-certs build/SmartRetail-Online.apk
