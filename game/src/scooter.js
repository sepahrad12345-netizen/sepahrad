// اسکوتر شهری «Click 200»: مدل دست‌ساز بازی؛ بدنه‌ی پلاستیکی، کف تخت، رینگ آلیاژی. جلو به سمت z+
import * as T from 'three';
import { Geo } from './geo.js';
import { Part, YZ, axle, fender, solidMat } from './bike.js';
import { loft, rbox } from './moto.js';
const R = .275, RZ = -.62, FZ = .63, O = [0, .82, .4], RUB = [.93, 0], MET = [.22, .92], ALU = [.4, .8], PLA = [.6, 0], SKIN = [.74, 0], PNT = [.22, .15, 1], DK = 0x15171a, AL = 0x8f9498;
const M4 = () => new T.Matrix4(), SGN = [1, -1], up = Q => Q.map(([y, w, a, b, e]) => [y, w, -b, -a, e]), V = (Q, m) => loft(up(Q), m).rotateX(-Math.PI / 2); // مقطع‌ها روی محور عمودی
function wheel(lo, f) { const P = new Part(), n = lo ? 18 : 48, w = f ? .045 : .052; P.from(new T.TorusGeometry(R - .05, .05, lo ? 6 : 14, n).scale(1, 1, w / .05), 0x131416, RUB, YZ);
  for (const s of SGN) P.from(new T.TorusGeometry(R - .085, .011, 6, n), 0x232629, ALU, M4().makeRotationY(Math.PI / 2).setPosition(s * .028, 0, 0)); P.from(new T.CylinderGeometry(R - .08, R - .08, .06, n, 1, true), 0x232629, ALU, M4().makeRotationZ(Math.PI / 2));
  for (let k = 0; k < 6; k++) { const a = k * 1.0472; for (const s of SGN) P.pipe([[s * .02, Math.cos(a) * .03, Math.sin(a) * .03], [s * .022, Math.cos(a + s * .13) * (R - .085), Math.sin(a + s * .13) * (R - .085)]], .0095, 0x2a2d31, ALU, lo ? 4 : 7); } P.put(new Geo().lathe([[.01, -.06], [.05, -.055], [.055, 0], [.05, .055], [.01, .06]], lo ? 8 : 20, AL), ALU, axle(0, 0, 0)); if (f && !lo) P.from(new T.RingGeometry(.062, .108, 36), 0xb9bec2, MET, M4().makeRotationY(Math.PI / 2).setPosition(.052, 0, 0)).from(new T.RingGeometry(.062, .108, 36), 0xb9bec2, MET, M4().makeRotationY(-Math.PI / 2).setPosition(.05, 0, 0)); return P; }
function frame(lo) {
  const P = new Part(), m = lo ? 10 : 30, s = lo ? 5 : 10, B = (x0, y0, z0, x1, y1, z1, c, p, X = M4()) => P.put(new Geo().box(x0, y0, z0, x1, y1, z1, c, 1, true), p, X);
  // سپر جلو و تونل وسط
  P.from(V([[.3, .1, .3, .4, 3], [.36, .15, .27, .44, 3], [.48, .185, .29, .47, 2.8], [.62, .2, .32, .52, 2.6], [.74, .185, .34, .55, 2.5], [.83, .15, .34, .54, 2.4], [.9, .09, .35, .47, 2.4], [.92, .02, .38, .43]], m), 0xffffff, PNT);
  P.from(V([[.33, .13, .24, .3, 4], [.5, .165, .26, .33, 4], [.7, .165, .3, .36, 4], [.86, .1, .33, .38, 4]], m), 0x1b1d20, PLA);
  P.from(loft([[-.12, .15, .26, .36, 4], [.05, .15, .25, .345, 5], [.2, .15, .25, .345, 5], [.31, .11, .27, .37, 4]], m), 0x1a1c1f, PLA); for (let k = 0; k < (lo ? 0 : 5); k++) B(-.13, .345, -.05 + k * .06, .13, .35, -.02 + k * .06, 0x0e0f10, RUB);
  for (const x of SGN) P.from(loft([[-.16, .006, .27, .33, 3], [0, .014, .24, .33, 3], [.24, .014, .24, .33, 3], [.36, .006, .28, .34, 3]], lo ? 8 : 16).translate(x * .155, 0, 0), 0xffffff, PNT);
  // بدنه‌ی زیر زین تا دم
  P.from(loft([[-.1, .1, .36, .66, 3], [-.16, .142, .37, .73, 3], [-.32, .165, .42, .765, 3], [-.52, .165, .5, .78, 2.8], [-.7, .14, .58, .795, 2.6], [-.86, .095, .665, .81, 2.4], [-.95, .045, .72, .81, 2.4]], m), 0xffffff, PNT);
  for (const x of SGN) P.from(loft([[-.24, .004, .5, .58, 3], [-.45, .01, .52, .63, 3], [-.7, .01, .61, .68, 3], [-.82, .003, .67, .7, 3]], 10).translate(x * .163, 0, 0), 0x17191c, PLA);
  P.from(loft([[-.1, .05, .72, .765, 3], [-.15, .12, .72, .79, 3], [-.34, .148, .74, .795, 3], [-.48, .15, .755, .82, 3], [-.66, .13, .775, .855, 3], [-.8, .085, .79, .85, 3], [-.83, .03, .8, .83]], m), 0x161719, SKIN); if (!lo) for (const z of [-.44, -.2]) P.pipe([[-.142, .765, z], [-.08, .803 + (z < -.4 ? .02 : 0), z], [0, .806 + (z < -.4 ? .021 : 0), z], [.08, .803 + (z < -.4 ? .02 : 0), z], [.142, .765, z]], .0024, 0x0c0d0e, SKIN, 4, 14);
  P.pipe([[.12, .8, -.62], [.135, .85, -.76], [.07, .87, -.9], [-.07, .87, -.9], [-.135, .85, -.76], [-.12, .8, -.62]], .013, 0x3b3f44, ALU, s, lo ? 8 : 26);
  // چراغ عقب، گلگیر، پلاک
  P.from(rbox(.15, .055, .05, .018, 2).translate(0, .73, -.945), 0xb01015, [.14, 0]); for (const x of SGN) P.from(rbox(.05, .035, .05, .014, 2).translate(x * .095, .715, -.905), 0xd9780f, [.18, 0]); P.pipe([[0, .7, -.86], [0, .56, -.95], [0, .47, -.98]], .022, DK, PLA, s); B(-.09, .43, -1.0, .09, .545, -.99, 0xf1f1ec, [.4, 0]); P.put(fender(P, -1.6, .3, R + .035, .065, lo), PLA, M4().setPosition(0, R, RZ));
  // موتور و جعبه‌ی CVT سمت چپ، اگزوز سمت راست
  P.from(rbox(.2, .19, .26, .05, lo ? 1 : 3).translate(0, .21, -.26), 0x6e7377, ALU); P.from(loft([[-.7, .03, .2, .35, 4], [-.62, .036, .17, .38, 4], [-.4, .038, .18, .36, 4], [-.2, .036, .17, .37, 4], [-.12, .026, .2, .34, 4]], lo ? 10 : 22).translate(.125, 0, 0), 0x7f8488, ALU); if (!lo) for (let k = 0; k < 6; k++) B(.162, .24, -.28 - k * .035, .166, .31, -.268 - k * .035, 0x55595d, ALU);
  P.pipe([[-.05, .25, -.12], [-.1, .2, -.2], [-.13, .2, -.36]], .017, 0x4a4d50, MET, s, lo ? 4 : 12); P.from(loft([[-.86, .035, .28, .37, 3], [-.82, .05, .25, .39, 3], [-.55, .055, .2, .345, 3], [-.4, .045, .175, .29, 3], [-.34, .02, .19, .24, 3]], lo ? 10 : 24).translate(-.165, 0, 0), 0x202327, [.45, .6]); P.from(loft([[-.76, .006, .275, .35, 3], [-.58, .008, .235, .325, 3], [-.46, .005, .215, .28, 3]], 10).translate(-.222, 0, 0), 0x8d9296, MET);
  for (const x of [1]) { P.pipe([[x * .17, .36, RZ + .03], [x * .15, .62, -.52]], .02, 0x2a2d31, PLA, s); } P.pipe([[.07, .19, -.08], [.17, .17, -.06]], .012, DK, PLA, s); return P;
}
function steer(lo) { // مبدأ: لوله‌ی فرمان
  const P = new Part(), s = lo ? 5 : 11, m = lo ? 8 : 22, q = (x, y, z) => [x - O[0], y - O[1], z - O[2]], G = M4().setPosition(-O[0], -O[1], -O[2]);
  P.pipe([q(0, .98, .33), q(0, .42, .57)], .024, DK, PLA, s); for (const x of SGN) P.pipe([q(x * .075, .5, .54), q(x * .075, .27, .63)], .021, 0x33373b, ALU, s); P.pipe([q(-.075, .47, .55), q(.075, .47, .55)], .022, DK, PLA, s);
  P.from(V([[.95, .1, .24, .4, 2.6], [.99, .13, .22, .43, 2.6], [1.04, .11, .23, .41, 2.6], [1.075, .05, .27, .37, 2.6]], m), 0xffffff, PNT, G); P.from(rbox(.14, .012, .09, .02, 2), 0x0b0c0e, [.12, .1], G.clone().multiply(M4().makeRotationX(-.35).setPosition(0, 1.066, .285)));
  for (const x of SGN) { P.pipe([q(x * .1, 1.0, .3), q(x * .24, 1.01, .27)], .02, 0x1a1c1f, PLA, s).pipe([q(x * .24, 1.01, .27), q(x * .36, 1.0, .22)], .0175, 0x101113, RUB, s); if (!lo) P.pipe([q(x * .22, 1.0, .3), q(x * .26, .99, .32), q(x * .36, .975, .27)], .0055, 0x9da2a6, MET, 6); P.pipe([q(x * .2, 1.03, .28), q(x * .26, 1.13, .29), q(x * .28, 1.18, .28)], .0055, DK, PLA, lo ? 4 : 8, 8); P.from(rbox(.12, .016, .075, .028, lo ? 1 : 3).rotateX(Math.PI / 2), 0x141517, PLA, M4().makeRotationY(-x * .15).setPosition(...q(x * .3, 1.22, .28))); P.from(rbox(.108, .003, .063, .025, 2).rotateX(-Math.PI / 2), 0xbfd0da, [.04, 1], M4().makeRotationY(-x * .15).setPosition(...q(x * .3, 1.22, .27))); }
  P.put(fender(P, -.9, 1.15, R + .03, .062, lo), PNT, M4().setPosition(...q(0, R, FZ))); return P;
}
const lamp = lo => { const P = new Part(); P.from(rbox(.19, .085, .06, .035, lo ? 1 : 3).rotateX(-.3).translate(0, .68, .515), 0xf4f7fb, [.08, 0]); for (const x of SGN) P.from(rbox(.075, .035, .05, .015, 2).rotateY(x * .5).translate(x * .13, .775, .5), 0xe58a1a, [.18, 0]); P.from(rbox(.08, .03, .02, .01, 1).translate(0, .84, .525), 0x0e0f11, PLA); return P; };
let KIT; export function scootKit(fix) {
  if (KIT) return KIT; const mat = fix(solidMat()), mesh = P => { const o = new T.Mesh(P.build(), mat); o.castShadow = o.receiveShadow = true; return o; };
  const make = lo => { const root = new T.Group(), body = new T.Group(), st = new T.Group(), wf = new T.Group(), wr = new T.Group(); body.name = 'body'; const F = frame(lo), L = lamp(lo); F.g.add(L.g, M4()); F.r.push(...L.r); body.add(mesh(F)); st.name = 'steer'; st.position.set(...O); st.add(mesh(steer(lo))); wf.name = 'wheel_fl'; wf.position.set(0, R - O[1], FZ - O[2]); wf.add(mesh(wheel(lo, 1))); st.add(wf); wr.name = 'wheel_rl'; wr.position.set(0, R, RZ); wr.add(mesh(wheel(lo, 0))); body.add(st, wr); root.add(body); return root; };
  return KIT = { root: make(0), lod: make(1), wheels: [], bb: new T.Box3(new T.Vector3(-.36, 0, -1), new T.Vector3(.36, 1.26, .93)) };
}
