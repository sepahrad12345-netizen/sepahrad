#!/bin/bash
# چیدن نسخه‌ی نهایی در ریشه‌ی R (اول روی کپی تمرینی، بعد از تأیید کاربر روی خود مخزن)
set -e; R=$1; N=/home/user/sepahrad/next; [ -d "$R/game/src" ] && [ -d "$R/server" ]
cp $N/src/*.js $R/game/src/; cp $N/play.html $R/game/play.html; for f in apk.mjs org.mjs package.json panel.html panel.mjs server.mjs; do cp $N/server/$f $R/server/$f; done
if [ -d $R/game/assets/n/skins ]; then mv -f $R/game/assets/n/skins/*.glb $R/game/assets/models/skins/; rmdir $R/game/assets/n/skins; fi
if [ -d $R/game/assets/n/hq ]; then mv -f $R/game/assets/n/hq/*.webp $R/game/assets/hq/skins/; rmdir $R/game/assets/n/hq; fi
if [ -d $R/game/assets/n/tex ]; then mv -f $R/game/assets/n/tex/*.webp $R/game/assets/tex/; rmdir $R/game/assets/n/tex; fi
python3 -I - "$R" <<'P'
import sys,re
R=sys.argv[1]
p=R+'/game/src/load.js'; s=open(p,encoding='utf8').read(); a=s.index("// فایل‌هایی که در نسخه‌ی تازه عوض شده‌اند"); b=s.index("export const glb = async url",a); s=s[:a]+s[b:]; assert s.count("url = fresh(url); ")==1; s=s.replace("url = fresh(url); ",""); open(p,'w',encoding='utf8').write(s)
p=R+'/game/src/skinhq.js'; s=open(p,encoding='utf8').read(); o="/^(f06|f10|br5)$/.test(id) ? `./assets/hq/skins/${id}_opacity_c.webp` : `./assets/n/hq/${id}_opacity_c.webp`"; assert s.count(o)==1; s=s.replace(o,"`./assets/hq/skins/${id}_opacity_c.webp`"); open(p,'w',encoding='utf8').write(s)
# نماهای تازه سر جای اصلی، و لایه‌های تازه داخل همان بسته‌های گوشی
p=R+'/game/src/props.js'; s=open(p,encoding='utf8').read(); o="FACE.test(f) ? 'n/' + f :"; assert s.count(o)==1; s=s.replace(o,"FACE.test(f) ? f :"); open(p,'w',encoding='utf8').write(s)
p=R+'/game/src/fast.js'; s=open(p,encoding='utf8').read()
for o,n in [(", m = get(U('assets/fast/more_lo.bin')).catch(() => null);",";"),("upload(add(pack(await b), await m), 2)","upload(pack(await b), 2)"),("upload(add(pack(await get(U(`assets/fast/${f}.bin`))), await get(U(`assets/fast/more_${f === 'hi_rest' ? 'hi' : 'city'}.bin`)).catch(() => null)), 1, slow)","upload(pack(await get(U(`assets/fast/${f}.bin`))), 1, slow)")]: assert s.count(o)==1,o; s=s.replace(o,n)
open(p,'w',encoding='utf8').write(s)
import os,json,struct
F=R+'/game/assets/fast/'
def rd(f): b=open(F+f,'rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); return {k:b[4+n+o:4+n+o+l] for k,(o,l) in h.items()}
for m,t in (('more_lo','boot'),('more_city','hi_city'),('more_hi','hi_rest')):
    if not os.path.exists(F+m+'.bin'): continue
    q=rd(t+'.bin'); q.update(rd(m+'.bin')); h={}; B=[]; o=0
    for k,b in q.items(): h[k]=[o,len(b)]; b+=b'\0'*((4-len(b)%4)%4); B.append(b); o+=len(b)
    j=json.dumps(h,separators=(',',':')).encode(); j+=b' '*((4-len(j)%4)%4); open(F+t+'.bin','wb').write(struct.pack('<I',len(j))+j+b''.join(B)); os.remove(F+m+'.bin'); print(t,len(q),round(o/1e6,2),'MB')
P
for d in $R/game/src-t[0-9]*; do if [ -f "$d/.test-build" ]; then find "$d" -maxdepth 1 -type f -delete; rmdir "$d"; fi; done; if [ -f $R/game/play2.html ]; then rm $R/game/play2.html; fi
cd $R/game; node tools/pack_start.mjs | tail -n1; node tools/stamp.mjs | tail -n1; grep -rn "assets/n/\(skins\|hq\|tex\)\|more_\|src-t[0-9]" src play.html | cut -c1-120 || true
