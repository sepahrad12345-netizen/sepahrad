#!/bin/bash
export JAVA_TOOL_OPTIONS=
# ساخت فایل نصبی اندروید. خروجی: $1  کلید امضا: $2 (رمزش در KEYPASS)
# apt-get install -y aapt apksigner zipalign dalvik-exchange
set -e; A=$(cd "$(dirname "$0")" && pwd); G=$A/../game; OUT=$1; KEY=$2; J=/usr/lib/android-sdk/platforms/android-23/android.jar; T=$(mktemp -d); trap 'rm -rf $T' EXIT
mkdir -p $T/c $T/s $T/d $T/x/assets/www $T/gen
javac -nowarn -source 8 -target 8 -bootclasspath $J -d $T/s $(find $A/stub -name '*.java') 2>/dev/null
javac -nowarn -source 8 -target 8 -bootclasspath $J -classpath $T/s -d $T/c $(find $A/src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$T/d/classes.dex $T/c
# همه‌ی فایل‌های بازی که در فهرست‌اند؛ مدل کامل ماشین‌ها را گوشی لازم ندارد (اگر لازم شد از سرور می‌آید)
python3 - $G $T/x/assets/www <<'P'
import json,os,re,sys
g,o=sys.argv[1:3]; n=0
for p in [*json.load(open(g+'/app/files.json')),'app/files.json']:
    if re.search(r'^(showroom|character|index)\.html$|models/cars/[^.]+\.glb$|^assets/hq/|^assets/n/big/[a-z]+[0-9]*\.glb$|^assets/n/gonbad\.glb$|\.md$',p): continue
    d=os.path.join(o,p); os.makedirs(os.path.dirname(d),exist_ok=True); os.link(os.path.join(g,p),d) if os.stat(g).st_dev==os.stat(o).st_dev else __import__('shutil').copyfile(os.path.join(g,p),d); n+=1
print(n,'files')
P
aapt package -f -M $A/AndroidManifest.xml -S $A/res -A $T/x/assets -I $J --target-sdk-version 34 --min-sdk-version 24 -0 glb -0 webp -0 bin -0 woff2 -0 mp3 -0 png -F $T/a.apk
(cd $T/d && aapt add $T/a.apk classes.dex >/dev/null)
zipalign -f 4 $T/a.apk $T/b.apk
apksigner sign --ks $KEY --ks-pass env:KEYPASS --min-sdk-version 24 --out $OUT $T/b.apk; rm -f $OUT.idsig
apksigner verify --min-sdk-version 24 --print-certs $OUT | head -2; ls -l $OUT | awk '{print $5/1e6" MB"}'
