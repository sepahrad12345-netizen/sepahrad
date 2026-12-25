#!/bin/bash
# ساخت فایل نصبی ویندوز. $1 خروجی  $2 فایل electron-…-win32-x64.zip  $3 پوشه‌ی node_modules که resedit دارد
# apt-get install -y nsis
set -e; A=$(cd "$(dirname "$0")" && pwd); G=$A/../game; OUT=$1; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; X=$T/app
mkdir "$X"; unzip -q "$2" -d "$X"; rm "$X/resources/default_app.asar"; mv "$X/electron.exe" "$X/Negin Shahr.exe"; find "$X/locales" -type f ! -name 'en-US.pak' ! -name 'fa.pak' -delete
R=$X/resources/app; mkdir -p "$R/www"; cp "$A/main.js" "$A/package.json" "$R/"
python3 - "$G" "$R/www" "$T/rm.nsh" "$X" "$T/icon.ico" <<'P'
import json,os,re,sys,shutil
from PIL import Image
g,o,rm,x,ico=sys.argv[1:]; n=0
for p in [*json.load(open(g+'/app/files.json')),'app/files.json']:
    if re.search(r'^(showroom|character|index)\.html$|\.md$|^dl/',p): continue
    d=os.path.join(o,p); os.makedirs(os.path.dirname(d),exist_ok=True); shutil.copyfile(os.path.join(g,p),d); n+=1
with open(rm,'w') as f:
    for d,_,fs in os.walk(x,topdown=False):
        r=os.path.relpath(d,x).replace('/','\\')
        for q in fs: f.write('Delete "$INSTDIR\\%s"\n'%(q if r=='.' else r+'\\'+q))
        if r!='.': f.write('RMDir "$INSTDIR\\%s"\n'%r)
Image.open(g+'/app/icon-512.png').convert('RGBA').save(ico,sizes=[(s,s) for s in (16,24,32,48,64,128,256)])
print(n,'files')
P
NODE_PATH=$3 node - "$X/Negin Shahr.exe" "$T/icon.ico" <<'N'
const fs = require('fs'), [, , exe, ico] = process.argv; (async () => { const P = await import(require.resolve('pe-library')), R = await import(require.resolve('resedit'));
  const pe = P.NtExecutable.from(fs.readFileSync(exe)), res = P.NtExecutableResource.from(pe), g = R.Resource.IconGroupEntry.fromEntries(res.entries)[0], ic = R.Data.IconFile.from(fs.readFileSync(ico));
  R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, ic.icons.map(i => i.data)); const v = R.Resource.VersionInfo.fromEntries(res.entries)[0], l = v.getAllLanguagesForStringValues()[0];
  v.setStringValues(l, { ProductName: 'Negin Shahr', FileDescription: 'Negin Shahr', InternalName: 'Negin Shahr', OriginalFilename: 'Negin Shahr.exe', CompanyName: 'Negin Shahr' }); v.setFileVersion(1, 0, 0, 0, l.lang); v.setProductVersion(1, 0, 0, 0, l.lang); v.outputToResourceEntries(res.entries); res.outputResource(pe); fs.writeFileSync(exe, Buffer.from(pe.generate())); })().catch(e => { console.error(e); process.exit(1); });
N
makensis -V2 -DOUT="$OUT" -DAPP="$X" -DICO="$T/icon.ico" -DRM="$T/rm.nsh" "$A/setup.nsi"; ls -l "$OUT" | awk '{print $5/1e6" MB"}'
