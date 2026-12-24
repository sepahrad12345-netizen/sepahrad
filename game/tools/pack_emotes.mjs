// node pack_emotes.mjs in.glb out.glb — فقط اسکلت و حرکت‌ها را نگه می‌دارد
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune, resample, dedup } from '@gltf-transform/functions';
const [, , a, b] = process.argv, d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(a), R = d.getRoot();
for (const n of R.listNodes()) { n.setMesh(null); n.setSkin(null); } for (const x of [...R.listMeshes(), ...R.listSkins(), ...R.listMaterials(), ...R.listTextures()]) x.dispose();
for (const an of R.listAnimations()) for (const c of an.listChannels()) { const n = c.getTargetNode()?.getName() || ''; if (c.getTargetPath() === 'scale' || c.getTargetPath() === 'translation' && !(process.env.HIP ? /^Bip01( Pelvis)?$/ : /^Bip01$/).test(n) || /Toe|Finger[0-9]{2}|Nub/.test(n) && 0) c.dispose(); }
for (const e of R.listExtensionsUsed()) e.dispose();
await d.transform(resample({ tolerance: 2e-3 }), dedup(), prune({ keepLeaves: true })); await new NodeIO().write(b, d);
