import struct,json,os,sys
from PIL import Image
S='/home/user/alexr4/processing-variousrnd/EnvironmentMap/data/car/Texture/';D='/home/user/carsout/src/'
b=open(D+'p207.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);rest=b[20+n:]
low={f.lower():f for f in os.listdir(S)};nm=[]
for i in j['images']:
  u=i['uri'].lower();k=u[4:8] if u.startswith('207') else 'lights'
  im=Image.open(S+low[u]).convert('RGB');im.thumbnail((1024,1024));im.save(D+'207_'+k+'.png');i['uri']='207_'+k+'.png';i.pop('mimeType',None);nm.append(k);print(k,im.size,im.resize((1,1)).getpixel((0,0)))
for x,m in enumerate(j['materials']):
  p=m['pbrMetallicRoughness'];t=p.get('baseColorTexture');k=nm[j['textures'][t['index']]['source']] if t else 'plain'
  c=p.get('baseColorFactor',[1]*4);
  if k=='carc' and c[1]>.8:k='paint';p.pop('baseColorTexture')
  elif t and m.get('alphaMode')!='BLEND':p['baseColorFactor']=[1,1,1,1]
  if m.get('alphaMode')=='BLEND':k+='_blend'
  m['name']=k;p['roughnessFactor']={'head':.25,'lights':.25,'whee':.35,'engi':.55,'plaq':.4}.get(k,.75)
s=json.dumps(j).encode();s+=b' '*(-len(s)%4);o=struct.pack('<I',len(s))+b'JSON'+s+rest
open(D+'peugeot207.glb','wb').write(b[:8]+struct.pack('<I',12+len(o))+o)
from collections import Counter
for nd in j['nodes']:
  if 'mesh' in nd:print(nd.get('name'),[j['materials'][p['material']]['name'] for p in j['meshes'][nd['mesh']]['primitives']])
