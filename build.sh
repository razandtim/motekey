#!/bin/bash
# Builds motekey.apk on Ubuntu 24.04. Needs:
#   apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java libandroid-json-java
# Signs with $KEYSTORE_FILE and $KEYSTORE_PASSWORD (alias motekey), or with a throwaway test key if they are not set.
set -euo pipefail
cd "$(dirname "$0")"
J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build motekey.apk; mkdir -p build/gen build/classes build/test

javac -d build/test -cp /usr/share/java/com.android.json.jar src/ro/razandtim/motekey/Release.java test/ReleaseTest.java
java -cp build/test:/usr/share/java/com.android.json.jar ro.razandtim.motekey.ReleaseTest
javac -d build/test src/ro/razandtim/motekey/RemoteModel.java test/RemoteModelTest.java
java -cp build/test ro.razandtim.motekey.RemoteModelTest
javac -d build/test -cp "$J" src/ro/razandtim/motekey/Buttons.java test/ButtonsTest.java
java -cp "build/test:$J" ro.razandtim.motekey.ButtonsTest
javac -d build/test src/ro/razandtim/motekey/VolumePause.java test/VolumePauseTest.java
java -cp build/test ro.razandtim.motekey.VolumePauseTest

aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -A screen -I "$J" -F build/unsigned.apk
javac -nowarn -source 8 -target 8 -bootclasspath "$J" -d build/classes $(find src build/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=build/classes.dex build/classes
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 build/unsigned.apk build/aligned.apk

if [ -z "${KEYSTORE_FILE:-}" ]; then
    echo "WARNING: signing with a throwaway test key. Do not publish this APK."
    KEYSTORE_FILE=build/test.keystore; export KEYSTORE_PASSWORD=test-only
    keytool -genkeypair -keystore "$KEYSTORE_FILE" -storepass "$KEYSTORE_PASSWORD" -alias motekey -keyalg RSA -keysize 2048 -validity 30 -dname "CN=motekey test" 2>/dev/null
fi
apksigner sign --ks "$KEYSTORE_FILE" --ks-pass env:KEYSTORE_PASSWORD --ks-key-alias motekey --out motekey.apk build/aligned.apk
apksigner verify motekey.apk
echo "Built motekey.apk"
