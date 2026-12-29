// GLB موتور → داده‌ی خام در فضای بدنه (فرمان در حالت صاف): هر مثلث‌بندی با نام گره
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer'; import fs from 'fs';
const [,, f, out] = process.argv; await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }); const d = await io.read(f), P = [];
const mul = (m, p, w) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i] * w);
const visit = (n, own) => { const nm = n.getName(); if (/^(body|steer|wheel_)/.test(nm)) own = nm; const M = n.getMesh(); if (M) for (const p of M.listPrimitives()) { const A = k => p.getAttribute(k), pos = A('POSITION'), nor = A('NORMAL'), col = A('COLOR_0'), mr = A('_MR'), uv = A('TEXCOORD_0'), c = pos.getCount(), w = n.getWorldMatrix(), o = { own, mat: p.getMaterial()?.getName() || '', n: c, P: [], N: [], C: [], M: [], U: [], I: [] }; for (let i = 0; i < c; i++) { o.P.push(...mul(w, pos.getElement(i, []), 1)); const q = nor ? mul(w, nor.getElement(i, []), 0) : [0, 1, 0], l = Math.hypot(...q) || 1; o.N.push(...q.map(v => v / l)); if (col) o.C.push(...col.getElement(i, []).slice(0, 3)); if (mr) o.M.push(...mr.getElement(i, [])); if (uv) o.U.push(...uv.getElement(i, [])); } o.I = p.getIndices() ? [...p.getIndices().getArray()] : Array.from({ length: c }, (_, i) => i); P.push(o); } n.listChildren().forEach(q => visit(q, own)); };
d.getRoot().listScenes().forEach(s => s.listChildren().forEach(n => visit(n, 'body')));
const nodes = {}; d.getRoot().listNodes().forEach(n => { if (n.getName()) nodes[n.getName()] = { t: n.getTranslation(), w: n.getWorldTranslation() }; });
fs.writeFileSync(out, JSON.stringify({ nodes, P })); for (const o of P) console.log(o.own, o.mat, o.n, o.I.length / 3, o.C.length ? 'col' : '', o.U.length ? 'uv' : '');
import sharp from 'sharp'; if (process.argv[4]) for (const t of d.getRoot().listTextures()) { await sharp(t.getImage()).png().toFile(process.argv[4]); console.log('img', t.getName(), t.getSize()); }
