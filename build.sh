#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tools="${TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}"
platform="${PLATFORM:-${ANDROID_HOME:-}/platforms/android-35/android.jar}"
: "${KEYSTORE:?Set KEYSTORE to your signing keystore path}"
: "${KEYPASS:?Set KEYPASS in the environment}"
python3 assemble.py
rm -rf build
mkdir -p build/{gen,classes}
"$tools/aapt2" compile --dir res -o build/res.zip
mkdir -p build/assets
cp assets/{index.html,LICENSE,OFL.txt} build/assets/
"$tools/aapt2" link -I "$platform" -A build/assets -o build/app.apk --manifest AndroidManifest.xml --java build/gen build/res.zip
if [ -n "${ECJ:-}" ]; then
 java -jar "$ECJ" -proc:none -warn:none -1.8 -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d build/classes $(find build/gen src -name '*.java')
else
 javac -source 8 -target 8 -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d build/classes $(find build/gen src -name '*.java')
fi
"$tools/d8" --min-api 28 --lib "$platform" --output build $(find build/classes -name '*.class')
(cd build;zip -q app.apk classes.dex)
"$tools/zipalign" -f 4 build/app.apk build/aligned.apk
"$tools/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out build/SmartRetail-Uganda.apk build/aligned.apk
"$tools/apksigner" verify --verbose build/SmartRetail-Uganda.apk
