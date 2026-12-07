#!/bin/sh
# يبني تطبيق «شاشة الفصل» للشاشات الذكية ← assets/app/class-screen.apk
# الأدوات: apt-get install aapt apksigner zipalign android-sdk-platform-23 dalvik-exchange (و JDK)
# مفتاح التوقيع خارج المستودع: KEYSTORE=/path/class-screen.keystore KSPASS=... sh build/apk.sh
set -e
cd "$(dirname "$0")/.."
J=/usr/lib/android-sdk/platforms/android-23/android.jar
O=$(mktemp -d); mkdir -p "$O/gen"
aapt package -f -m -J "$O/gen" -M android/AndroidManifest.xml -S android/res -I "$J" -F "$O/base.apk"
mkdir -p "$O/cls"
javac -encoding utf-8 -source 8 -target 8 -bootclasspath "$J" -d "$O/cls" "$O"/gen/com/madarisera/classscreen/R.java android/src/com/madarisera/classscreen/*.java
dalvik-exchange --dex --output="$O/classes.dex" "$O/cls"
(cd "$O" && aapt add base.apk classes.dex >/dev/null)
zipalign -f 4 "$O/base.apk" "$O/aligned.apk"
mkdir -p assets/app
apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KSPASS" --out assets/app/class-screen.apk "$O/aligned.apk"
rm -f assets/app/class-screen.apk.idsig
apksigner verify --verbose assets/app/class-screen.apk | head -4
