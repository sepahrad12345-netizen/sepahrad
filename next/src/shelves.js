// قفسه و یخچال از چند متر به بعد: طبقه و بدنه‌ی واقعی، و جنس‌ها با عکس دقیق مدل کامل (tools/bake_shelf.html)
import * as T from 'three';
import { Geo } from './geo.js'; import { CAP } from './load.js';
import { texture } from './props.js';
const A = {"shelf.f":[6,6,462,276],"shelf.b":[468,6,924,276],"shelf2.f":[930,6,1386,276],"shelf2.b":[1392,6,1848,276],"shelf.s":[1854,6,1992,276],"shelf3.f":[6,282,462,552],"shelf3.b":[468,282,924,552],"partshelf.f":[930,282,1380,614],"partshelf.b":[1386,282,1836,614],"partshelf.s":[1842,282,1917,614],"medshelf.f":[6,620,456,983],"fridge.f":[462,620,792,968],"shoeshelf.f":[798,620,1098,920],"shelf3.s":[1104,620,1242,890],"shelf2.s":[1248,620,1386,890]};
const solid = (g, ...b) => { const n = g.u.length; g.box(...b); for (let i = n; i < g.u.length; i += 2) { g.u[i] = 2024 / 2048; g.u[i + 1] = 1000 / 1024; } return g; };
const uv = (k, y0 = 0, y1 = 1) => { const [a, t, b, m] = A[k], h = m - t; return [a / 2048, (m - h * y0) / 1024, b / 2048, (m - h * y1) / 1024]; };
const front = (g, k, w, y0, y1, z, r) => g.quad([-w, y0, z], [w, y0, z], [w, y1, z], [-w, y1, z], uv(k, ...(r || [])));
const back = (g, k, w, h, z) => g.quad([w, 0, z], [-w, 0, z], [-w, h, z], [w, h, z], uv(k));
const side = (g, k, x, d, h) => g.quad([x, 0, d], [x, 0, -d], [x, h, -d], [x, h, d], uv(k));
const gondola = n => { const g = new Geo(); solid(g, -1.52, 0, -.38, 1.52, .11, .38, 0x242628); solid(g, -1.52, .11, -.03, 1.52, 1.8, .03, 0x7d7b77); for (const y of [.153, .553, .953, 1.353]) solid(g, -1.52, y - .035, -.38, 1.52, y, .38, 0xe2e0da, 1, true); for (const x of [-1.5, -.5, .5, 1.5]) solid(g, x - .02, .11, -.045, x + .02, 1.8, .045, 0xa9bfab); for (const x of [-1.32, 1.32]) side(g, n + '.s', x, .461, 1.8); back(front(g, n + '.f', 1.52, 0, 1.8, .385), n + '.b', 1.52, 1.8, -.385); return g; };
const MADE = {
  shelf: () => gondola('shelf'), shelf2: () => gondola('shelf2'), shelf3: () => gondola('shelf3'),
  fridge: () => { const g = new Geo(); solid(g, -1.1, 0, -.36, 1.1, .16, .34, 0x232527); solid(g, -1.1, .16, -.36, 1.1, 2, .34, 0xe4e4e0); solid(g, -1.1, 2, -.36, 1.1, 2.32, .34, 0x173c82); return front(g, 'fridge.f', 1.1, 0, 2.32, .345); },
  shoeshelf: () => front(solid(new Geo(), -1, 0, -.2, 1, 2, .1, 0xe6e5df), 'shoeshelf.f', 1, 0, 2, .105),
  medshelf: () => { const g = new Geo(), y = .753; solid(g, -1.5, 0, -.35, 1.5, y, .225, 0xe8e6de); solid(g, -1.5, y, -.35, 1.5, 2.33, 0, 0xe4e4df); solid(g, -1.5, 2.33, -.35, 1.5, 2.42, 0, 0x10603f); front(g, 'medshelf.f', 1.5, 0, y, .23, [0, y / 2.42]); return front(g, 'medshelf.f', 1.5, y, 2.42, .005, [y / 2.42, 1]); },
  partshelf: () => { const g = new Geo(); for (const y of [.14, .587, 1.047, 1.48, 1.94]) solid(g, -1.5, y - .03, -.2, 1.5, y, .2, 0xa6a9a8, 1, true); for (const x of [-1.38, 1.38]) side(g, 'partshelf.s', x, .25, 2.215); return back(front(g, 'partshelf.f', 1.5, 0, 2.215, .205), 'partshelf.b', 1.5, 2.215, -.205); },
};
export async function shelves(aniso) { const map = await texture('tex/shelves.webp', { aniso, flip: false, clamp: true, max: CAP.weak ? 1024 : 4096 }), mat = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .8, alphaTest: .4, side: T.DoubleSide }); return { mat, geo: Object.fromEntries(Object.entries(MADE).map(([n, f]) => [n, f().build()])) }; }
