// زبان: متن‌های بازی پینگلیش نوشته شده‌اند؛ در حالت فارسی همان متن‌ها همان لحظه‌ای که روی صفحه می‌آیند به خط فارسی برمی‌گردند
import { VER } from './ver.js';
let D = null, P = null, ob = null, on = false; const ZW = '\u200c', FD = '۰۱۲۳۴۵۶۷۸۹', was = new WeakMap(), memo = new Map(), WORD = /[A-Za-z][A-Za-z']*(?:-[A-Za-z]+)*/g;
const SUF = { haye: ZW + 'های', ha: ZW + 'ها', e: '', et: 'ت', esh: 'ش', am: 'م', i: 'ی' };
function one(k) {
  if (Object.hasOwn(D.w, k)) return D.w[k]; const j = k.lastIndexOf('-'); if (j < 1) return null; const t = one(k.slice(0, j)), s = k.slice(j + 1); if (t === null) return null;
  if (s === 'ye') return t + (/[او]$/.test(t) ? 'ی' : ZW + 'ی'); if (s === 'i' && t.endsWith('ه')) return t + ZW + 'ای'; return Object.hasOwn(SUF, s) ? t + SUF[s] : null;
}
export function tr(s) {
  if (!on || !D || !s || !/[A-Za-z]{2}|\bE\b/.test(s)) return s; let r = memo.get(s); if (r !== undefined) return r; let o = '', i = 0, hit = 0; const n = s.length;
  while (i < n) { const c = s[i]; if (c === '/' && /[a-z]/.test(s[i + 1] || '')) { const m = /^\/[a-z_]+/.exec(s.slice(i))[0]; o += m; i += m.length; continue; } if (!/[A-Za-z]/.test(c)) { o += c; i++; continue; } // دستورها همان که هستند می‌مانند
    WORD.lastIndex = i; const m = WORD.exec(s), w = m[0], L = P.get(w.toLowerCase()); let d = 0; if (L) for (const [k, v] of L) if (s.startsWith(k, i) && !/[A-Za-z]/.test(s[i + k.length] || '')) { o += v; i += k.length; d = hit = 1; break; } if (d) continue; const t = one(w.toLowerCase()); if (t !== null) { o += t; hit++; } else o += w; i += w.length; }
  r = hit ? o.replace(/\d+(?![\d]*[a-zA-Z])/g, x => x.replace(/\d/g, q => FD[q])).replace(/\?/g, '؟').replace(/,(?=\s)/g, '،').replace(/;/g, '؛') : s; if (memo.size > 4000) memo.clear(); memo.set(s, r); return r;
}
const skip = e => e && (e.closest?.('.k-say,.pl,.bub,script,style,[contenteditable],[translate=no]')); // حرف خود بازیکن‌ها دست نمی‌خورد
const text = n => { if (skip(n.parentElement)) return; const a = n.data, b = tr(a); if (b !== a) { was.set(n, [a, b]); n.data = b; } }, ATT = ['aria-label', 'placeholder', 'alt'];
const attr = e => { for (const k of ATT) { const a = e.getAttribute(k); if (!a) continue; const b = tr(a); if (b !== a) { (was.get(e) || was.set(e, {}).get(e))[k] = [a, b]; e.setAttribute(k, b); } } };
const all = r => { if (r.nodeType === 3) return text(r); if (r.nodeType !== 1) return; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n = r; do { n.nodeType === 3 ? text(n) : attr(n); } while ((n = w.nextNode())); };
const back = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n = w.currentNode; do { const q = was.get(n); if (!q) continue; if (n.nodeType === 3) { if (n.data === q[1]) n.data = q[0]; } else for (const k in q) if (n.getAttribute(k) === q[k][1]) n.setAttribute(k, q[k][0]); } while ((n = w.nextNode())); };
export async function setLang(v) {
  const fa = v === 'fa'; if (fa === on) return; document.documentElement.classList.toggle('fa', fa); if (!fa) { on = false; ob?.disconnect(); back(); return; }
  if (!D) try { D = await (await fetch(new URL('../assets/fa.json', import.meta.url).href + '?v=' + (VER?.fa || 1))).json(); P = new Map(); for (const [k, x] of Object.entries(D.s)) { const m = /[A-Za-z][A-Za-z']*(?:-[A-Za-z]+)*/.exec(k); if (!m || m.index) continue; const w = m[0].toLowerCase(); (P.get(w) || P.set(w, []).get(w)).push([k, x]); } for (const l of P.values()) l.sort((a, b) => b[0].length - a[0].length); } catch { document.documentElement.classList.remove('fa'); return; }
  on = true; all(document.body); ob ||= new MutationObserver(L => { for (const m of L) if (m.type === 'childList') m.addedNodes.forEach(all); else if (m.type === 'characterData') text(m.target); else attr(m.target); }); ob.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATT });
}
