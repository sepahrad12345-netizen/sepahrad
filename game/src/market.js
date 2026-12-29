// خرید از قفسه در سوپرمارکت: جنس را از همان قفسه‌ای که جلویش ایستاده‌ای برمی‌داری، می‌رود توی سبد دستت، پای صندوق حساب می‌کنی
import * as T from 'three';
import { fa } from './util.js';
import { log } from './ui.js';
import { Geo } from './geo.js';
// [نام، قیمت، انرژی، شکل، رنگ‌ها] — شکل: b بطری، c قوطی، x جعبه، g بسته، f میوه
const G = {
  cold: [['Ab Madani', 6e3, 3, 'b', 0x9fd4ee], ['Nooshabe', 14e3, 8, 'b', 0x5a1a12], ['Doogh', 12e3, 8, 'b', 0xf4f4f0], ['Sharbat Porteghal', 18e3, 12, 'c', 0xf0921c]],
  snack: [['Chips', 22e3, 10, 'g', 0xf2c21c], ['Pofak', 15e3, 8, 'g', 0xe0561c], ['Biscuit', 12e3, 10, 'x', 0x7a4a22], ['Shokolat', 25e3, 14, 'x', 0x4a1f5a]],
  dry: [['Noon Toast', 20e3, 22, 'x', 0xd9a45a], ['Panir', 28e3, 18, 'x', 0xeef2f6], ['Conserv Loobia', 32e3, 28, 'c', 0xa8281c], ['Khorma', 45e3, 30, 'x', 0x3d1d10]],
  fruit: [['Sib', 9e3, 8, 'f', 0xc3221c], ['Porteghal', 11e3, 9, 'f', 0xf08a1a], ['Moz', 16e3, 14, 'f', 0xf0cf3a]],
}, MAX = 6;
export function makeMarket(X) {
  const { P, W, sc } = X, J = () => X.JB(), tm = n => J().toman(n), cart = []; let H = null, basket = null, turn = 0, last = null, idx = 0;
  const hall = () => W.halls?.find(h => /^Supermarket/.test(h[4] || '') && P.x > h[0] && P.x < h[2] && P.z > h[1] && P.z < h[3]) || null;
  // قفسه‌ها همان جاهایی‌اند که places.js چیده؛ نزدیک‌ترین قفسه‌ای که رویت به آن است
  function spot(h) {
    const [x0, z0, x1, z1] = h, cx = (x0 + x1) / 2, L = [], s = Math.sin(P.h), c = Math.cos(P.h), add = (x, z, k) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d < 1.75 && (dx * s + dz * c) / (d || 1) > .45) L.push([d, k, x, z]); };
    for (let x = x0 + 1.3; x < x1 - 1.1; x += 1.11) add(x, z0 + .5, 'cold'); for (const [r, z] of [[0, z0 + 4.2], [1, z0 + 7.2]]) if (z < z1 - 4) for (let x = x0 + 3.2; x < x1 - 3; x += 1.02) if (Math.abs(x - cx) >= 2) add(x, z, r ? 'dry' : x < cx ? 'cold' : 'snack');
    for (let z = z0 + 3; z < z1 - 5; z += 1.02) for (const e of [x0 + .45, x1 - .45]) add(e, z + .6, e < cx ? 'dry' : 'snack'); add(cx - 5, z1 - 2.2, 'fruit'); add(cx - 5, z1 - 3.9, 'fruit'); return L.sort((a, b) => a[0] - b[0])[0] || null;
  }
  const till = h => Math.hypot(P.x - (h[0] + h[2]) / 2 - 5, P.z - (h[3] - 3)) < 2.3, sum = () => cart.reduce((a, g) => a + g[1], 0);
  const shape = (g, [, , , k, col], x, y, z, a) => { const m = new T.Matrix4().makeRotationY(a).setPosition(x, y, z), q = new Geo(); if (k === 'b') q.lathe([[.001, 0], [.032, .004], [.033, .13], [.013, .175], [.013, .2], [.001, .2]], 12, col).lathe([[.015, .195], [.015, .212], [.001, .212]], 10, 0xc8161c); else if (k === 'c') q.lathe([[.001, 0], [.032, .003], [.033, .115], [.029, .12], [.001, .12]], 14, col).lathe([[.0335, .035], [.0335, .085]], 14, 0xf4f0e6); else if (k === 'g') q.bbox(-.065, 0, -.022, .065, .17, .022, .02, col).box(-.045, .06, .0225, .045, .12, .0235, 0xffffff); else if (k === 'x') q.bbox(-.055, 0, -.03, .055, .13, .03, .006, col).box(-.04, .05, .0305, .04, .1, .0312, 0xfff6dc); else q.lathe([[.004, .004], [.032, .016], [.038, .04], [.03, .064], [.006, .068]], 14, col); g.add(q, m); };
  function build() { drop(); if (!cart.length) return; const g = new Geo(), R = 0xb3202a, w = .2, d = .135, h = .2; for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) { const y = .012 + k * .046; g.box(-w, y, s * d - .005, w, y + .03, s * d + .005, R, 1, true).box(s * w - .005, y, -d, s * w + .005, y + .03, d, R, 1, true); } for (let k = -4; k <= 4; k++) g.box(k * .047 - .004, 0, s * d - .006, k * .047 + .004, h + .02, s * d + .006, R); g.box(-w - .012, h + .015, s * d - .012, w + .012, h + .035, s * d + .012, R, 1, true).box(s * w - .012, h + .015, -d - .012, s * w + .012, h + .035, d + .012, R, 1, true); } g.box(-w, 0, -d, w, .012, d, R, 1, true); g.tube(-w, h + .02, 0, -w * .86, h + .2, 0, .006, .006, 6, 0x24272a).tube(w, h + .02, 0, w * .86, h + .2, 0, .006, .006, 6, 0x24272a).tube(-w * .86, h + .2, 0, w * .86, h + .2, 0, .009, .009, 8, 0x24272a);
    cart.forEach((q, i) => shape(g, q, -.125 + (i % 3) * .125, .014, i < 3 ? -.06 : .06, i * 1.3)); basket = new T.Mesh(g.build(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: T.DoubleSide })); basket.castShadow = true; basket.frustumCulled = false; sc.add(basket); }
  function drop() { if (!basket) return; basket.removeFromParent(); basket.geometry.dispose(); basket.material.dispose(); basket = null; }
  const clear = () => { cart.length = 0; drop(); };
  function act() {
    if (P.car || P.ride || J().job?.busy) return null; const h = H; if (!h) return null; if (cart.length && till(h)) return { t: `Hesab kon: ${fa(cart.length)} ta, ${tm(sum())}`, hot: 1, f: pay };
    const s = spot(h); if (!s) return null; const L = G[s[1]], key = Math.round(s[2]) + ',' + Math.round(s[3]); if (key !== last) { last = key; idx = Math.abs(Math.round(s[2] * 1.02) + Math.round(s[3])) % L.length; } if (cart.length >= MAX) return { t: 'Sabad pore; boro pa-ye sandogh', f: () => X.say('Sandogh kenar-e dar-e khorooji-e') };
    const g = L[(idx + turn) % L.length]; return { t: `Bardar: ${g[0]}, ${tm(g[1])}`, f: () => { cart.push(g); turn++; build(); X.snd('pop'); X.take?.(); if (cart.length === 1) X.say('Raft too sabad. Akharesh pa-ye sandogh hesab kon'); } };
  }
  function pay() { const n = sum(); if (!cart.length) return; if (!J().spend(n)) return; const names = cart.map(g => g[0]); for (const g of cart) J().feed(g[2], g[0]); J().save(); X.meal?.(cart[0][0], .6); log(`${names.join('، ')}: ${tm(n)}`, 'pay', 'Supermarket:'); clear(); X.snd('ding'); X.say('Noosh-e jan!'); X.on('eat'); }
  const v = new T.Vector3(); function update() {
    H = hall(); if (cart.length && (!H || P.car || P.ride)) { clear(); X.say('Jens-ha ro gozashti sar-e jash'); } if (!basket) return; const b = X.hand(); if (!b) return; b.getWorldPosition(v); const s = Math.sin(P.h), c = Math.cos(P.h); basket.position.set(v.x + c * .03 - s * .02, v.y - .255, v.z - s * .03 - c * .02); basket.rotation.set(Math.sin(performance.now() / 260) * .05 * Math.min(1, P.v), P.h + Math.PI / 2, 0);
  }
  return { act, update, cart, clear, get hall() { return H; } };
}
