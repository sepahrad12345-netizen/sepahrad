#!/bin/bash
# چیدن نسخه‌ی نهایی در ریشه‌ی R (اول روی کپی تمرینی، بعد از تأیید کاربر روی خود مخزن)
set -e; R=$1; N=/home/user/sepahrad/next; [ -d "$R/game/src" ] && [ -d "$R/server" ]
cp $N/src/*.js $R/game/src/; cp $N/play.html $R/game/play.html; for f in apk.mjs org.mjs package.json panel.html panel.mjs server.mjs; do cp $N/server/$f $R/server/$f; done
if [ -d $R/game/assets/n/skins ]; then mv -f $R/game/assets/n/skins/*.glb $R/game/assets/models/skins/; rmdir $R/game/assets/n/skins; fi
if [ -d $R/game/assets/n/hq ]; then mv -f $R/game/assets/n/hq/*.webp $R/game/assets/hq/skins/; rmdir $R/game/assets/n/hq; fi
python3 -I - "$R" <<'P'
import sys,re
R=sys.argv[1]
p=R+'/game/src/load.js'; s=open(p,encoding='utf8').read(); a=s.index("// فایل‌هایی که در نسخه‌ی تازه عوض شده‌اند"); b=s.index("export const glb = async url",a); s=s[:a]+s[b:]; assert s.count("url = fresh(url); ")==1; s=s.replace("url = fresh(url); ",""); open(p,'w',encoding='utf8').write(s)
p=R+'/game/src/skinhq.js'; s=open(p,encoding='utf8').read(); o="/^(f06|f10|br5)$/.test(id) ? `./assets/hq/skins/${id}_opacity_c.webp` : `./assets/n/hq/${id}_opacity_c.webp`"; assert s.count(o)==1; s=s.replace(o,"`./assets/hq/skins/${id}_opacity_c.webp`"); open(p,'w',encoding='utf8').write(s)
P
for d in $R/game/src-t[0-9]*; do if [ -f "$d/.test-build" ]; then find "$d" -maxdepth 1 -type f -delete; rmdir "$d"; fi; done; if [ -f $R/game/play2.html ]; then rm $R/game/play2.html; fi
cd $R/game; node tools/pack_start.mjs | tail -n1; node tools/stamp.mjs | tail -n1; grep -rn "assets/n/\(skins\|hq\)\|src-t[0-9]" src play.html | cut -c1-120 || true
