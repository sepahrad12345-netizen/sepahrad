// درهای واقعی: پوسته‌ی در از خود مدل ماشین بریده می‌شود، دور لولا می‌چرخد و رویه‌ی داخلی و لبه دارد
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smooth } from './util.js';
import { SEATS } from './seats.js';
// چندضلعی در از پهلو [z, y] به متر، نقطه‌ی اول پایین لولا؛ f در جلو، r در عقب، k: نوع باز شدن (u بال مرغی، s قیچی، c لولای عقب، p کشویی)
export const DOORS = {
  peugeot405: { f: [[.83, .26], [.83, .94], [.28, 1.37], [-.13, 1.39], [-.14, .26]], r: [[-.15, .26], [-.14, 1.39], [-.62, 1.38], [-.85, 1.33], [-1.17, 1.02], [-1.15, .8], [-1, .55], [-.88, .26]] },
  samand: { f: [[.93, .31], [.93, .92], [.3, 1.37], [-.19, 1.39], [-.14, .85], [-.13, .31]], r: [[-.14, .31], [-.15, .85], [-.2, 1.39], [-.75, 1.39], [-.98, 1.35], [-1.18, 1.12], [-1.15, .88], [-.96, .6], [-.91, .31]] },
  peugeot206: { f: [[.68, .26], [.7, .93], [.2, 1.25], [-.55, 1.27], [-.6, .84], [-.58, .26]] },
  peykan: { f: [[.9, .27], [.9, .97], [.37, 1.38], [-.1, 1.39], [-.09, .95], [-.09, .27]], r: [[-.1, .27], [-.1, .95], [-.11, 1.39], [-.73, 1.37], [-1.02, .97], [-1, .72], [-.88, .5], [-.74, .27]] },
  r5: { f: [[.71, .3], [.71, .88], [.52, .93], [.15, 1.3], [-.4, 1.31], [-.43, .9], [-.43, .3]] },
  zamyad: { f: [[1, .36], [1, 1], [.68, 1.46], [0, 1.5], [-.01, 1], [-.01, .36]] },
  xantia: { f: [[.84, .27], [.86, .9], [.13, 1.33], [-.33, 1.37], [-.26, .9], [-.25, .27]], r: [[-.26, .27], [-.27, .9], [-.34, 1.37], [-.82, 1.35], [-1.2, 1.08], [-1.39, .95], [-1.37, .7], [-1.2, .55], [-1.13, .4], [-1.12, .27]] },
  saina: { f: [[.93, .3], [.93, .92], [.42, 1.32], [-.12, 1.38], [-.09, .92], [-.08, .3]], r: [[-.09, .3], [-.1, .92], [-.13, 1.38], [-.7, 1.35], [-1.02, 1.18], [-1.09, 1.0], [-1.0, .78], [-.8, .58], [-.68, .3]] },
  l90: { f: [[.84, .27], [.83, 1.02], [.32, 1.46], [-.2, 1.49], [-.12, .85], [-.12, .27]], r: [[-.13, .27], [-.13, .85], [-.21, 1.49], [-.76, 1.48], [-1.02, 1.28], [-1.06, 1], [-.97, .62], [-.91, .27]] },
  pride: { f: [[.88, .28], [.86, .92], [.36, 1.34], [-.2, 1.36], [-.15, .9], [-.15, .28]], r: [[-.16, .28], [-.16, .9], [-.21, 1.36], [-.95, 1.35], [-1.26, .96], [-1.15, .75], [-.86, .55], [-.73, .28]] },
  peugeot207: { f: [[.77, .28], [.77, .97], [.2, 1.37], [-.52, 1.39], [-.58, .98], [-.57, .55], [-.46, .29]] },
  pars: { f: [[.81, .3], [.81, .92], [.28, 1.35], [-.29, 1.37], [-.21, .9], [-.15, .7], [-.15, .3]], r: [[-.16, .3], [-.16, .7], [-.22, .9], [-.3, 1.37], [-.75, 1.36], [-.9, 1.3], [-1.14, 1], [-1.12, .8], [-.98, .55], [-.88, .3]] },
  cielo: { f: [[.86, .31], [.84, .92], [.25, 1.32], [-.21, 1.33], [-.2, .31]], r: [[-.21, .31], [-.22, 1.33], [-.95, 1.33], [-1.08, .95], [-1, .65], [-.9, .31]] },
  duster: { f: [[.86, .42], [.86, 1.04], [.35, 1.46], [-.21, 1.49], [-.14, 1], [-.14, .42]], r: [[-.15, .42], [-.15, 1], [-.22, 1.49], [-.9, 1.5], [-.96, 1.1], [-.92, .76], [-.76, .42]] },
  camry: { f: [[1, .28], [.99, .94], [.42, 1.35], [-.21, 1.38], [-.16, .95], [-.16, .28]], r: [[-.17, .28], [-.17, .95], [-.22, 1.38], [-.7, 1.37], [-.92, 1.29], [-1.2, 1.02], [-1.15, .75], [-1, .52], [-.91, .28]] },
  e30: { f: [[.81, .27], [.8, .85], [.36, 1.28], [-.44, 1.3], [-.4, .85], [-.33, .27]] },
  e34: { f: [[.93, .28], [.91, .87], [.35, 1.31], [-.23, 1.33], [-.17, .9], [-.17, .28]], r: [[-.18, .28], [-.18, .9], [-.24, 1.33], [-.85, 1.31], [-1.14, .97], [-1.14, .84], [-.96, .56], [-.82, .28]] },
  e90: { f: [[.92, .28], [.9, .92], [.3, 1.32], [-.36, 1.36], [-.3, .95], [-.3, .28]], r: [[-.31, .28], [-.31, .95], [-.37, 1.36], [-.95, 1.31], [-1.23, 1.08], [-1.2, .95], [-.96, .62], [-.85, .28]] },
  x5: { f: [[.92, .42], [.92, 1.1], [.32, 1.6], [-.25, 1.65], [-.16, 1.1], [-.15, .42]], r: [[-.16, .42], [-.17, 1.1], [-.26, 1.65], [-1, 1.65], [-1.2, 1.48], [-1.28, 1.15], [-1.02, .75], [-.92, .42]] },
  benz190: { f: [[.9, .3], [.89, .86], [.38, 1.29], [-.2, 1.32], [-.15, .86], [-.15, .3]], r: [[-.16, .3], [-.16, .86], [-.21, 1.32], [-.82, 1.3], [-1.14, .92], [-1.1, .8], [-.94, .58], [-.86, .3]] },
  gclass: { f: [[.88, .43], [.88, 1.22], [.57, 1.8], [-.06, 1.8], [-.06, .43]], r: [[-.08, .43], [-.08, 1.8], [-.93, 1.8], [-.95, 1.05], [-.9, .82], [-.76, .43]] },
  amggt: { hw: .87, f: [[.42, .27], [.42, .75], [.3, .86], [-.02, .92], [-.28, 1.16], [-.6, 1.18], [-.8, 1.12], [-.79, .92], [-.86, .75], [-.78, .5], [-.65, .27]] },
  megane: { f: [[.92, .28], [.93, .95], [.36, 1.34], [-.2, 1.4], [-.08, .75], [-.06, .28]], r: [[-.07, .28], [-.09, .75], [-.21, 1.4], [-.76, 1.39], [-1.1, 1.25], [-1.16, .95], [-1, .6], [-.9, .3]] },
  golf: { f: [[.8, .31], [.8, .95], [.3, 1.33], [-.35, 1.38], [-.28, .95], [-.28, .31]], r: [[-.29, .31], [-.29, .95], [-.36, 1.38], [-1.12, 1.36], [-1.3, 1.2], [-1.32, 1.02], [-.97, .58], [-.8, .31]] },
  lada: { f: [[.9, .32], [.88, .91], [.62, 1.29], [-.03, 1.3], [-.03, .32]], r: [[-.04, .32], [-.04, 1.3], [-.9, 1.29], [-1, .93], [-.9, .6], [-.76, .32]] },
  picanto: { f: [[.82, .31], [.8, .97], [.22, 1.42], [-.38, 1.44], [-.3, 1], [-.3, .31]], r: [[-.31, .31], [-.31, 1], [-.39, 1.44], [-1.05, 1.43], [-1.22, 1.3], [-1.24, 1.1], [-.98, .65], [-.86, .33]] },
  prius: { f: [[.89, .3], [.89, .97], [.42, 1.31], [.1, 1.4], [-.28, 1.43], [-.2, .97], [-.2, .3]], r: [[-.21, .3], [-.21, .97], [-.29, 1.43], [-.75, 1.42], [-1.12, 1.31], [-1.2, 1], [-1, .62], [-.9, .32]] },
  lexus: { f: [[1.03, .28], [1.02, .95], [.4, 1.32], [-.24, 1.37], [-.11, .9], [-.1, .28]], r: [[-.11, .28], [-.12, .9], [-.25, 1.37], [-.85, 1.35], [-1.15, 1.25], [-1.33, 1.04], [-.98, .6], [-.86, .28]] },
  a6: { f: [[.95, .28], [.93, .96], [.33, 1.31], [-.27, 1.36], [-.13, .95], [-.12, .28]], r: [[-.13, .28], [-.14, .95], [-.28, 1.36], [-.85, 1.35], [-1.12, 1.25], [-1.25, 1], [-1.02, .58], [-.9, .28]] },
  eclass: { f: [[.95, .28], [.93, .96], [.37, 1.31], [-.23, 1.36], [-.15, .95], [-.15, .28]], r: [[-.16, .28], [-.16, .95], [-.24, 1.36], [-.9, 1.34], [-1.18, 1.14], [-1.2, .98], [-.95, .62], [-.87, .28]] },
  gullwing: { k: 'u', f: [[.35, .56], [.4, .7], [.35, .88], [.08, 1.16], [-.6, 1.17], [-.58, .9], [-.48, .62], [-.38, .54]] },
  hilux: { f: [[1.04, .47], [1.05, 1.18], [.62, 1.58], [.15, 1.6], [.17, .47]], r: [[.16, .47], [.14, 1.6], [-.65, 1.58], [-.72, 1.1], [-.7, .7], [-.55, .47]] },
  tucson: { f: [[.75, .43], [.78, 1.1], [.22, 1.5], [-.35, 1.54], [-.24, 1.1], [-.24, .43]], r: [[-.25, .43], [-.25, 1.1], [-.36, 1.54], [-1.05, 1.52], [-1.24, 1.25], [-1.02, .82], [-.92, .45]] },
  sportage: { f: [[.85, .42], [.85, 1.05], [.32, 1.49], [-.3, 1.56], [-.22, 1.1], [-.22, .42]], r: [[-.23, .42], [-.23, 1.1], [-.31, 1.56], [-1.1, 1.54], [-1.28, 1.48], [-1.35, 1.22], [-.98, .72], [-.9, .45]] },
  x3: { f: [[.91, .36], [.89, 1.1], [.23, 1.53], [-.37, 1.57], [-.26, 1.1], [-.26, .36]], r: [[-.27, .36], [-.27, 1.1], [-.38, 1.57], [-1, 1.57], [-1.2, 1.2], [-1.02, .68], [-.91, .36]] },
  q7: { f: [[.98, .4], [.98, 1.12], [.44, 1.56], [-.26, 1.63], [-.1, 1.1], [-.1, .4]], r: [[-.11, .4], [-.11, 1.1], [-.27, 1.63], [-1.05, 1.61], [-1.15, 1.25], [-1.1, .84], [-1, .44]] },
  cullinan: { k: 'c', f: [[1.02, .42], [1.02, 1.18], [.42, 1.6], [-.25, 1.67], [-.24, .42]], r: [[-.25, .42], [-.26, 1.67], [-1, 1.66], [-1.05, 1.2], [-1.05, .75], [-1, .42]] },
  porsche911: { f: [[.7, .34], [.68, .88], [.17, 1.19], [-.4, 1.19], [-.45, .85], [-.44, .55], [-.3, .35]] },
  r34: { f: [[.84, .29], [.83, .9], [.21, 1.24], [-.33, 1.27], [-.48, .92], [-.48, .29]] },
  supra: { f: [[.6, .3], [.57, .86], [.03, 1.19], [-.4, 1.21], [-.62, 1.13], [-.64, .85], [-.58, .3]] },
  mustang: { f: [[.79, .3], [.77, .93], [.09, 1.27], [-.44, 1.29], [-.48, .95], [-.46, .3]] },
  challenger: { f: [[.88, .3], [.86, .94], [.34, 1.29], [-.55, 1.32], [-.53, .95], [-.52, .3]] },
  azera: { f: [[1, .33], [1, .97], [.66, 1.08], [.22, 1.39], [-.17, 1.41], [-.1, .33]], r: [[-.11, .33], [-.18, 1.41], [-.7, 1.39], [-.97, 1.27], [-1.08, 1.05], [-1.08, .75], [-.97, .55], [-.92, .33]] },
  jacj3: { f: [[.73, .27], [.73, .97], [.5, 1.02], [.06, 1.31], [-.3, 1.37], [-.27, .27]], r: [[-.28, .27], [-.31, 1.37], [-.85, 1.34], [-1.15, 1.12], [-1.1, .85], [-.98, .6], [-.88, .27]] },
  p406: { f: [[.93, .3], [.93, .93], [.33, 1.3], [-.28, 1.36], [-.17, .3]], r: [[-.18, .3], [-.29, 1.36], [-.9, 1.32], [-1.2, 1], [-1.1, .75], [-.95, .5], [-.9, .3]] },
  rav4: { f: [[.9, .48], [.9, 1.15], [.23, 1.55], [-.24, 1.58], [-.19, .48]], r: [[-.2, .48], [-.25, 1.58], [-1.1, 1.56], [-1.25, 1.2], [-1.15, .85], [-1, .7], [-.9, .48]] },
  xtrail: { f: [[.93, .4], [.93, 1.13], [.23, 1.53], [-.23, 1.58], [-.17, .4]], r: [[-.18, .4], [-.24, 1.58], [-1, 1.56], [-1.15, 1.2], [-1.05, .85], [-.92, .65], [-.88, .4]] },
  carnival: { f: [[1.07, .28], [1.07, 1.02], [.6, 1.48], [.04, 1.54], [.04, .28]], r: [[.03, .28], [.03, 1.54], [-.87, 1.54], [-.9, 1], [-.93, .6], [-.93, .28]] },
  frontier: { f: [[1.12, .56], [1.15, 1.25], [.68, 1.65], [.02, 1.71], [-.02, .56]], r: [[-.03, .56], [.01, 1.71], [-.78, 1.71], [-.87, 1.3], [-.78, .56]] },
  aventador: { k: 's', f: [[.87, .2], [.86, .62], [.1, .99], [-.36, .98], [-.4, .75], [-.42, .5], [-.38, .3], [-.3, .2]] },
  titan: { f: [[1.7, .78], [2.06, 1.12], [2.06, 1.28], [1.84, 1.78], [1.08, 1.78], [1.05, .72], [1.52, .74]] },
  sprinter: { f: [[1.47, .5], [1.47, 1.55], [1.02, 2.07], [.62, 2.08], [.63, 1.2], [.72, .5]] },
  p3008: { f: [[.84, .44], [.86, 1.11], [.27, 1.5], [-.25, 1.55], [-.22, 1.09], [-.19, .46]], r: [[-.2, .46], [-.23, 1.09], [-.26, 1.55], [-1.12, 1.5], [-1.23, 1.24], [-1.15, .94], [-1.03, .81], [-.9, .5]] },
  elantra: { f: [[.98, .25], [.97, .86], [.44, 1.32], [-.2, 1.36], [-.13, 1.01], [-.12, .3]], r: [[-.13, .3], [-.14, 1.01], [-.21, 1.36], [-.97, 1.28], [-1.2, 1], [-1.19, .88], [-.93, .53], [-.78, .32]] },
  e39: { f: [[.91, .32], [.94, .71], [.85, .93], [.42, 1.33], [-.3, 1.37], [-.19, .93], [-.17, .32]], r: [[-.18, .32], [-.2, .93], [-.31, 1.37], [-1.08, 1.33], [-1.27, 1.08], [-1.25, .93], [-.99, .6], [-.87, .32]] },
  cruiser: { f: [[.98, .5], [1, 1.18], [.57, 1.68], [-.13, 1.74], [-.07, 1.22], [-.13, .47]], r: [[-.14, .47], [-.08, 1.22], [-.14, 1.74], [-1, 1.76], [-1.13, 1.26], [-1.12, .98], [-.86, .79], [-.78, .48]] },
  rrsport: { f: [[.92, .3], [.93, 1.06], [.88, 1.16], [.26, 1.62], [-.38, 1.64], [-.26, 1.19], [-.21, .32]], r: [[-.22, .32], [-.27, 1.19], [-.39, 1.64], [-1.13, 1.61], [-1.34, 1.14], [-1.28, .8], [-1, .64], [-.92, .32]] },
  cayenne: { f: [[.87, .39], [.87, 1.08], [.33, 1.5], [-.37, 1.54], [-.26, 1.1], [-.21, .39]], r: [[-.22, .39], [-.27, 1.1], [-.38, 1.54], [-1.13, 1.45], [-1.34, 1.08], [-1.3, .84], [-1.04, .65], [-.94, .39]] },
  panamera: { f: [[.91, .23], [.91, .94], [.33, 1.29], [-.34, 1.34], [-.25, .98], [-.17, .23]], r: [[-.18, .23], [-.26, .98], [-.35, 1.34], [-1.08, 1.3], [-1.25, 1], [-1.18, .77], [-1.02, .53], [-.97, .23]] },
  g63: { f: [[.82, .57], [.84, 1.23], [.57, 1.83], [-.15, 1.84], [-.15, .57]], r: [[-.22, .57], [-.22, 1.84], [-.99, 1.84], [-.99, .9], [-.8, .57]] },
  maybach: { f: [[1.1, .45], [1.08, 1.19], [.48, 1.63], [-.13, 1.7], [-.04, 1.23], [-.03, .44]], r: [[-.04, .44], [-.05, 1.23], [-.14, 1.7], [-1.05, 1.7], [-1.17, 1.3], [-1.15, .95], [-.97, .78], [-.94, .44]] },
  m4: { f: [[.88, .37], [.9, .87], [.79, .96], [.27, 1.27], [-.55, 1.32], [-.42, 1], [-.52, .79], [-.37, .36]] },
  gtr: { f: [[.7, .23], [.77, .8], [.74, .88], [.13, 1.25], [-.54, 1.19], [-.51, .99], [-.54, .84], [-.34, .23]] },
  gt3: { f: [[.66, .3], [.71, .71], [.57, .87], [.05, 1.19], [-.58, 1.21], [-.51, .91], [-.58, .8], [-.47, .5], [-.3, .3]] },
  f8: { f: [[.69, .19], [.7, .61], [.66, .79], [.13, 1.11], [-.52, 1.09], [-.5, .83], [-.58, .61], [-.45, .29]] },
  chiron: { f: [[.82, .23], [.85, .67], [.82, .82], [.27, 1.06], [-.41, 1.06], [-.34, .8], [-.08, .23]] },
  m3e92: { f: [[.85, .22], [.88, .55], [.86, .71], [.79, .83], [.49, 1.03], [.23, 1.17], [.02, 1.24], [-.53, 1.24], [-.44, .89], [-.505, .77], [-.5, .62], [-.43, .43], [-.36, .31], [-.26, .265]] },
  cls500: { f: [[.888, .755], [.843, .9], [.52, 1.1], [.305, 1.21], [.02, 1.28], [-.22, 1.31], [-.29, 1.305], [-.228, .98], [-.213, .88], [-.21, .6], [-.24, .39], [-.265, .27], [.79, .27], [.8, .33], [.893, .5]], r: [[-.216, .6], [-.218, .88], [-.233, .98], [-.296, 1.305], [-.5, 1.285], [-.74, 1.235], [-.92, 1.195], [-1.08, 1.11], [-1.24, 1.01], [-1.265, .95], [-1.25, .91], [-1.05, .7], [-.945, .6], [-.84, .41], [-.78, .27], [-.271, .27], [-.245, .39]] },
  s500: { f: [[1.036, .73], [1.02, .84], [.97, .9], [.61, 1.16], [.45, 1.245], [.26, 1.315], [.07, 1.355], [-.12, 1.37], [-.19, 1.365], [-.125, .976], [-.105, .84], [-.1, .27], [.995, .27], [1.038, .55]], r: [[-.105, .27], [-.11, .84], [-.13, .976], [-.195, 1.365], [-.5, 1.37], [-.72, 1.345], [-.98, 1.28], [-1.17, 1.17], [-1.36, .99], [-1.355, .91], [-1.29, .8], [-1.17, .72], [-1.065, .625], [-.99, .505], [-.945, .27]] },
  bus: { k: 'p', f: [[5, .45], [5, 2.4], [4.08, 2.4], [4.08, .45]] }
};
const inside = (P, z, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && z < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const onEdge = (P, z, y) => { for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[j], [c, d] = P[i], l = Math.hypot(c - a, d - b); if (!l) continue; const t = ((z - a) * (c - a) + (y - b) * (d - b)) / l; if (t > -2e-3 && t < l + 2e-3 && Math.abs((z - a) * (d - b) - (y - b) * (c - a)) / l < 1.5e-3) return 1; } return 0; };
const belt = P => { const m = P.map(p => p[1]).sort((a, b) => a - b), top = m.at(-1); return P.reduce((a, p) => p[1] < top - .22 && p[1] > a ? p[1] : a, 0); };
const HOLLOW = new Set('xantia zamyad peugeot405 cielo e30 e34 e90 gclass sportage porsche911 r34 supra challenger aventador cls500'.split(' ')); // مدل‌هایی که داخلشان خالی است
const SHARED = new WeakMap(), PARAM = new Map();
// فضای مدل در حالت آرام: گروه fix وارونِ جای بدنه است
const relTo = (o, b) => { const m = new T.Matrix4(); for (let q = o; q && q !== b; q = q.parent) { q.updateMatrix(); m.premultiply(q.matrix); } const f = b.getObjectByName('fix'); if (f) { f.updateMatrix(); m.premultiply(f.matrix.clone().invert()); } return m; };
// درهای یک مدل: مستطیل دور، پهنای بدنه و جای دستگیره
function param(id, body) {
  let R = PARAM.get(id); if (R) return R; const D = DOORS[id]; if (!D) return null; R = []; let hw = 0; const v = new T.Vector3(), F = D.f, b0 = belt(F), z0 = Math.min(...F.map(p => p[0])), z1 = Math.max(...F.map(p => p[0]));
  const each = f => body.traverse(o => { if (!o.isMesh || !/^(solid|paint)$/.test(o.material.name)) return; const M = relTo(o, body), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) f(v.fromBufferAttribute(p, i).applyMatrix4(M)); });
  each(v => { if (v.z > z0 && v.z < z1 && v.y > b0 - .42 && v.y < b0 - .18) hw = Math.max(hw, Math.abs(v.x)); }); hw = D.hw || Math.min(hw || .85, 1.27); const S = SEATS[id];
  for (const [n, P] of [['f', F], ['r', D.r]]) if (P) for (const s of [1, -1]) { if (D.k === 'p' && s > 0) continue; const zs = P.map(p => p[0]), ys = P.map(p => p[1]), q = { n, s, P, k: n === 'r' && D.k === 'c' ? 'c' : D.k === 'c' ? '' : D.k || '', z0: Math.min(...zs), z1: Math.max(...zs), y0: Math.min(...ys), y1: Math.max(...ys), b: belt(P), hw }; const zh = q.k === 'c' ? q.z1 - .12 : Math.min(...P.map((p, i) => { const [a, b] = P[(i + 1) % P.length], y = q.b - .13; return (p[1] > y) !== (b > y) ? p[0] + (a - p[0]) * (y - p[1]) / (b - p[1]) : 9; })) + .13; q.hz = zh; q.hy = q.b - .13; q.piv = q.k === 'u' ? [hw * .42 * s, q.y1 + .02, 0] : q.k === 'c' ? [s * (hw - .03), 0, q.z0] : q.k === 's' ? [s * (hw - .06), P[1][1] - .08, q.z1 - .06] : [s * (hw - .03), 0, P[0][0] > q.z1 - .3 ? P[0][0] : q.z1 - .3]; R.push(q); }
  R.S = S; R.hollow = !!S && HOLLOW.has(id); PARAM.set(id, R); return R;
}
const LIM = { '': 1.12, c: 1.12, u: 1.35, s: 1.05, p: 1 };
// بریدن یک هندسه: باقیمانده‌ی بدنه (همان بافر با ایندکس تازه) + تکه‌ی لب‌ها + هندسه‌ی هر در
function slice(o, body, R) {
  const g = o.geometry, C = SHARED.get(g); if (C) return C; const M = relTo(o, body), N3 = new T.Matrix3().getNormalMatrix(M), A = g.attributes, ix = g.index, n = ix ? ix.count : A.position.count, X = new Float32Array(A.position.count * 3), v = new T.Vector3(), flip = M.determinant() < 0; for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); X[i * 3] = v.x; X[i * 3 + 1] = v.y; X[i * 3 + 2] = v.z; }
  const names = Object.keys(A).filter(k => k !== 'position' && k !== 'normal' && k !== 'tangent'), sizes = names.map(k => A[k].itemSize), keep = [], solid = /^(solid|paint)$/.test(o.material.name), GET = ['getX', 'getY', 'getZ', 'getW'];
  const vert = i => { const w = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]; if (A.normal) v.fromBufferAttribute(A.normal, i).applyMatrix3(N3).normalize(); else v.set(0, 1, 0); w.push(v.x, v.y, v.z); names.forEach((k, q) => { for (let j = 0; j < sizes[q]; j++) w.push(A[k][GET[j]](i)); }); return w; }, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const out = R.map(() => []), rest = [], rimD = R.map(() => []), rimB = [], lim = (r, y) => r.hw * (r.k === 'u' ? .3 : y < r.b ? .8 : .8 - .27 * clamp((y - r.b) / (r.y1 - r.b), 0, 1));
  let any = 0; for (let i = 0; i < n; i += 3) {
    const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2, xa = X[a * 3], xb = X[b * 3], xc = X[c * 3], ya = X[a * 3 + 1], yb = X[b * 3 + 1], yc = X[c * 3 + 1], za = X[a * 3 + 2], zb = X[b * 3 + 2], zc = X[c * 3 + 2], cx = (xa + xb + xc) / 3, cy = (ya + yb + yc) / 3, y0 = Math.min(ya, yb, yc), y1 = Math.max(ya, yb, yc), z0 = Math.min(za, zb, zc), z1 = Math.max(za, zb, zc); let hit = 0;
    const H = R.filter(r => cx * r.s > 0 && y1 > r.y0 && y0 < r.y1 && z1 > r.z0 && z0 < r.z1 + .16); if (H.length && Math.abs(cx) > .3) for (const r of H) {
      if (r.n === 'f' && r.k !== 'p' && r.k !== 'u' && Math.min(Math.abs(xa), Math.abs(xb), Math.abs(xc)) > r.hw * .95 && cy > r.b - .1 && (za + zb + zc) / 3 > r.z1 - .75) { out[R.indexOf(r)].push([vert(a), vert(b), vert(c)]); hit = 1; break; } // آینه با در می‌چرخد
      if (z0 > r.z1 || Math.max(Math.abs(xa), Math.abs(xb), Math.abs(xc)) < lim(r, cy)) continue; hit = 2; break;
    }
    if (!hit) { keep.push(a, b, c); continue; } any = 1; if (hit === 1) continue; let L = [[vert(a), vert(b), vert(c)]];
    for (const r of H) for (let e = 0, f = r.P.length - 1; e < r.P.length; f = e++) { const [az, ay] = r.P[f], [bz, by] = r.P[e], ez = bz - az, ey = by - ay; if (Math.max(az, bz) < z0 || Math.min(az, bz) > z1 || Math.max(ay, by) < y0 || Math.min(ay, by) > y1) continue; const Q = []; for (const t of L) { const d = t.map(w => { const q = (w[2] - az) * ey - (w[1] - ay) * ez; return Math.abs(q) < 1e-5 ? 0 : q; }); if (d.every(q => q >= 0) || d.every(q => q <= 0)) { Q.push(t); continue; } const p = [], m = []; for (let k = 0; k < 3; k++) { const l = (k + 1) % 3; if (d[k] >= 0) p.push(t[k]); if (d[k] <= 0) m.push(t[k]); if (d[k] * d[l] < 0) { const w = mix(t[k], t[l], d[k] / (d[k] - d[l])); p.push(w); m.push(w); } } for (const w of [p, m]) for (let k = 1; k + 1 < w.length; k++) Q.push([w[0], w[k], w[k + 1]]); } L = Q; }
    for (const t of L) { const z = (t[0][2] + t[1][2] + t[2][2]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3, x = Math.abs(t[0][0] + t[1][0] + t[2][0]) / 3, k = R.findIndex(r => H.includes(r) && x > lim(r, y) && inside(r.P, z, y)); if (k < 0) rest.push(t); else out[k].push(t); if (!solid) continue;
      for (let q = 0; q < 3; q++) { const p = t[q], w = t[(q + 1) % 3]; for (const r of H) if ((k < 0 || R[k] === r) && Math.min(Math.abs(p[0]), Math.abs(w[0])) > lim(r, (p[1] + w[1]) / 2) && onEdge(r.P, p[2], p[1]) && onEdge(r.P, w[2], w[1]) && Math.hypot(p[1] - w[1], p[2] - w[2]) > 1e-4) { (k < 0 ? rimB : rimD[k]).push([p, w, r.s]); break; } } } }
  if (!any) { const c = { none: 1 }; SHARED.set(g, c); return c; }
  const make = (S, piv) => { const c = S.length * 3, G = new T.BufferGeometry(), p = new Float32Array(c * 3), m = new Float32Array(c * 3), E = names.map((k, i) => new Float32Array(c * sizes[i])); let i = 0; for (const t0 of S) { const t = flip ? [t0[0], t0[2], t0[1]] : t0; for (const w of t) { p[i * 3] = w[0] - piv[0]; p[i * 3 + 1] = w[1] - piv[1]; p[i * 3 + 2] = w[2] - piv[2]; m.set(w.slice(3, 6), i * 3); let o = 6; E.forEach((e, q) => { for (let j = 0; j < sizes[q]; j++) e[i * sizes[q] + j] = w[o++]; }); i++; } } G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.BufferAttribute(m, 3)); names.forEach((k, q) => G.setAttribute(k, new T.BufferAttribute(E[q], sizes[q]))); return G; };
  const hole = new T.BufferGeometry(); for (const k in A) hole.setAttribute(k, A[k]); hole.setIndex(new T.BufferAttribute(A.position.count > 65535 ? new Uint32Array(keep) : new Uint16Array(keep), 1)); hole.boundingSphere = g.boundingSphere; hole.boundingBox = g.boundingBox;
  const cu = names.indexOf('color'), mr = names.indexOf('_mr'), off = q => 6 + sizes.slice(0, q).reduce((a, b) => a + b, 0), dye = (w, x, nn) => { const c = w.slice(); c[0] = x; c[3] = nn[0]; c[4] = nn[1]; c[5] = nn[2]; return c; };
  const band = (E, th, flipN) => { const S = []; for (const [a, b, s] of E) { const ia = a[0] - s * th, ib = b[0] - s * th; let ny = -(b[2] - a[2]), nz = b[1] - a[1]; const l = Math.hypot(ny, nz) || 1; ny /= l; nz /= l; const k = flipN; S.push([dye(a, a[0], [0, ny * k, nz * k]), dye(b, b[0], [0, ny * k, nz * k]), dye(b, ib, [0, ny * k, nz * k])], [dye(a, a[0], [0, ny * k, nz * k]), dye(b, ib, [0, ny * k, nz * k]), dye(a, ia, [0, ny * k, nz * k])]); } return S; };
  const res = { hole, frame: rest.length || rimB.length ? make([...rest, ...band(rimB, .09, 1)], [0, 0, 0]) : null, doors: R.map((r, k) => out[k].length ? make([...out[k], ...band(rimD[k], .045, 1)], r.piv) : null), inner: null };
  if (solid) res.inner = R.map((r, k) => { const S = []; for (const t of out[k]) { const nx = (t[0][3] + t[1][3] + t[2][3]) * r.s; if (nx < .5 || Math.min(...t.map(w => Math.abs(w[0]))) > r.hw * 1.03) continue; const q = t.map(w => { const c = w.slice(); c[0] -= r.s * (.045 + .025 * smooth(r.b, r.b - .12, c[1]) * smooth(r.y0, r.y0 + .1, c[1])); c[3] *= -1; c[4] *= -.4; c[5] *= -.4; return c; }); S.push([q[0], q[2], q[1]]); } return S.length ? make(S, r.piv) : null; });
  SHARED.set(g, res); return res;
}
let TRIM, LEA, CHR; const mats = () => { TRIM ||= new T.MeshStandardMaterial({ color: 0x24262a, roughness: .82, side: T.DoubleSide }); LEA ||= new T.MeshStandardMaterial({ color: 0x3a3733, roughness: .7 }); CHR ||= new T.MeshStandardMaterial({ color: 0xb9bdc1, roughness: .3, metalness: .9 }); };
// گیره و جادستی و بلندگو روی رویه‌ی داخلی
let ARM, PULL, SPK; const kitIn = r => { mats(); ARM ||= new T.CapsuleGeometry(.028, .34, 4, 10).rotateX(Math.PI / 2); PULL ||= new T.CapsuleGeometry(.009, .085, 3, 8).rotateX(Math.PI / 2); SPK ||= new T.CylinderGeometry(.075, .082, .014, 22).rotateZ(Math.PI / 2); const g = new T.Group(), x = r.s * (r.hw - .105) - r.piv[0], a = new T.Mesh(ARM, LEA), p = new T.Mesh(PULL, CHR), s = new T.Mesh(SPK, LEA), z = (r.z0 + r.z1) / 2; a.position.set(x, r.b - .2 - r.piv[1], z - r.piv[2]); a.scale.set(1.25, .8, 1); p.position.set(x + r.s * .02, r.b - .1 - r.piv[1], z + (r.z1 - r.z0) * .16 - r.piv[2]); s.position.set(x - r.s * .035, r.y0 + .16 - r.piv[1], r.z1 - .28 - r.piv[2]); g.add(a, p); if (r.z1 - r.z0 > .7) g.add(s); return g; };
// اتاق ساده و تمیز برای مدل‌هایی که داخلشان خالی است: صندلی، داشبورد، فرمان، کف
const rb = (w, h, d, x, y, z, rx = 0, r = .05) => { const s = new T.Shape(), a = w / 2 - .012, b = h / 2 - .012; r = Math.min(r, b, a); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return new T.ExtrudeGeometry(s, { depth: d - .024, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -d / 2 + .012).applyMatrix4(new T.Matrix4().makeRotationX(rx).setPosition(x, y, z)); };
const ROOMS = new Map();
function room(id, R) {
  let q = ROOMS.get(id); if (q) return q; const [sx, cy, hz, roof, fl, wy, wz] = R.S, w = R[0].hw * 2 - .2, back = R.some(r => r.n === 'r') || hz < .15, z0 = back ? hz - 1.25 : hz - .5, z1 = wz + .5, A = [], B = [];
  B.push(rb(w, .05, z1 - z0, 0, fl - .03, (z0 + z1) / 2), rb(w, .24, .36, 0, wy - .07, wz + .32, -.12, .08), rb(w, wy - fl, .05, 0, (wy + fl) / 2 - .06, z1 - .03), rb(w, cy + .5 - fl, .05, 0, (cy + .5 + fl) / 2, z0 + .02, -.12), rb(.2, .2, wz - hz + .5, 0, fl + .12, (wz + hz) / 2 + .1), rb(.3, .1, .05, sx, wy + .05, wz + .15, -.3), rb(.026, .16, .026, .02, fl + .26, hz + .42, -.15), new T.TorusGeometry(.175, .014, 8, 30).toNonIndexed().rotateX(-.42).translate(sx, wy, wz), rb(.33, .035, .03, sx, wy, wz, -.42), rb(.05, .05, .24, sx, wy - .05, wz + .12, .3));
  for (const s of [1, -1]) A.push(rb(.49, .15, .5, s * sx, cy - .03, hz + .12, -.08), rb(.47, Math.min(.58, roof - cy - .22), .13, s * sx, cy + .29, hz - .21, -.2, .1), rb(.25, .15, .085, s * sx, Math.min(cy + .69, roof - .12), hz - .3, -.2, .05));
  if (back) { A.push(rb(w - .06, .15, .46, 0, cy - .03, hz - .78, -.06), rb(w - .06, .5, .13, 0, cy + .26, hz - 1.08, -.22, .1)); for (const s of [1, -1]) A.push(rb(.24, .13, .08, s * sx, Math.min(cy + .58, roof - .14), hz - 1.17, -.2, .05)); }
  ROOMS.set(id, q = [mergeGeometries(A), mergeGeometries(B)]); return q;
}
export class Doors {
  constructor(o) { // o: Car
    this.o = o; this.model = o.model; this.a = {}; this.gone = {}; this.on = 0; const b = this.body = o.model.getObjectByName('body'); this.fix = b?.getObjectByName('fix') || b; this.R = b && param(o.c.id, b);
  }
  get ok() { return !!this.R && this.model === this.o.model; }
  door(seat, side) { if (side && this.R[0].k !== 'p') return this.R.find(r => r.n === (seat > 1 && this.R.some(q => q.n === 'r') ? 'r' : 'f') && r.s === side); const n = seat > 1 && this.R.some(r => r.n === 'r') ? 'r' : 'f', s = this.R[0].k === 'p' ? -1 : seat === 0 || seat === 2 ? 1 : -1; return this.R.find(r => r.n === n && r.s === s) || this.R[0]; }
  open() { // جدا کردن درها از بدنه
    if (this.on || !this.R) return; this.on = 1; this.o.dmg?.base(); const L = []; this.body.traverse(o => { if (o.isMesh && o.name !== 'plate' && !o.userData.dr && !o.userData.bone) L.push(o); }); this.swap = []; this.G = new Map(); for (const r of this.R) { const g = new T.Group(); g.position.set(...r.piv); g.userData.piv = r.piv; g.name = 'door'; this.G.set(r, g); }
    for (const o of L) { const c = slice(o, this.body, this.R); if (c.none) continue; this.swap.push([o, o.geometry]); o.geometry = c.hole; const add = (g, m, p) => { const q = new T.Mesh(g, m); q.userData.dr = 1; q.renderOrder = o.renderOrder; q.castShadow = o.castShadow; q.receiveShadow = o.receiveShadow; q.visible = o.visible; p.add(q); return q; }; if (c.frame) this.swap.push([add(c.frame, o.material, this.fix), null]); this.R.forEach((r, i) => { const g = this.G.get(r); if (c.doors[i]) add(c.doors[i], o.material, g); if (c.inner?.[i]) { mats(); add(c.inner[i], TRIM, g); } }); }
    if (this.R.hollow) { mats(); room(this.o.c.id, this.R).forEach((g, i) => { const q = new T.Mesh(g, i ? TRIM : LEA); q.userData.dr = 1; this.fix.add(q); this.swap.push([q, null]); }); }
    for (const [r, g] of this.G) { if (r.k !== 'p') { const k = kitIn(r); k.traverse(q => { q.userData.dr = 1; }); g.add(k); } this.fix.add(g); if (this.gone[r.n + r.s]) g.visible = false; } this.o.dmg?.sync(); this.turn();
  }
  shut() { if (!this.on || Object.keys(this.gone).length) return; this.on = 0; this.o.dmg?.base(); for (const [o, g] of this.swap) g ? o.geometry = g : o.removeFromParent(); for (const g of this.G.values()) g.removeFromParent(); this.swap = []; this.o.dmg?.sync(); }
  set(r, k) { this.a[r.n + r.s] = k; if (k > .001) this.open(); this.turn(); }
  turn() { if (!this.on) return; let up = 0; for (const [r, g] of this.G) { const k = this.a[r.n + r.s] || 0, a = k * LIM[r.k]; if (k > .001) up = 1; g.position.set(...r.piv); g.rotation.set(0, 0, 0); if (r.k === 'u') g.rotation.z = r.s * a; else if (r.k === 's') { g.rotation.x = a; g.position.x += r.s * .1 * k; } else if (r.k === 'c') g.rotation.y = r.s * a; else if (r.k === 'p') { g.position.x += r.s * .09 * smooth(0, .25, k); g.position.z -= .92 * smooth(.2, 1, k); } else g.rotation.y = -r.s * a; } if (!up) this.shut(); }
  // جای دستگیره در فضای بدنه؛ in_: دستگیره‌ی داخل
  grip(r, v, in_ = 0) { const x = r.s * (r.hw - (in_ ? .17 : -.012)) - r.piv[0], y = (in_ ? r.b - .15 : r.hy) - r.piv[1], z = (in_ ? (r.z0 + r.z1) / 2 - .05 : r.hz) - r.piv[2], g = this.G?.get(r); if (this.on && g) { g.updateMatrix(); return v.set(x, y, z).applyMatrix4(g.matrix); } return v.set(x + r.piv[0], y + r.piv[1], z + r.piv[2]); }
}
export const doorsOf = o => { if (o.bike || o.c.bike || !DOORS[o.c.id]) return null; if (o.dr?.ok) return o.dr; const old = o.dr; o.dr = new Doors(o); if (old) { o.dr.a = old.a; o.dr.gone = old.gone; if (Object.values(old.a).some(k => k > .001) || Object.keys(old.gone).length) o.dr.open(); } return o.dr.R ? o.dr : null; };
