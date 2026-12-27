// نسخه‌ی تازه: بازی خودش می‌فهمد، فایل‌های عوض‌شده را تازه می‌گیرد و بدون از دست رفتن چیزی دوباره بالا می‌آید
import { log } from './ui.js';
const K = 'neginshahr_build', B = 'neginshahr_back', get = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } };
async function live() { try { const r = await fetch('./build.json?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return typeof j?.id === 'string' && j.f && typeof j.f === 'object' ? j : null; } catch { return null; } }
async function pull(j) { // فقط فایل‌های خود بازی، دور از حافظه‌ی مرورگر
  const old = get()?.f || {}, L = Object.keys(j.f).filter(p => /^(src\/[\w-]+\.js|play\.html)$/.test(p) && old[p] !== j.f[p]);
  const R = await Promise.all(L.map(p => fetch('./' + p, { cache: 'reload' }).then(r => r.ok && r.arrayBuffer().then(() => true), () => false))); if (R.includes(false)) return false;
  await fetch(location.href, { cache: 'reload' }).catch(() => {}); try { localStorage.setItem(K, JSON.stringify(j)); } catch { return false; } return true;
}
export const comeback = () => { try { const v = JSON.parse(sessionStorage.getItem(B)); sessionStorage.removeItem(B); return v && Date.now() - v.t < 6e5 ? v : null; } catch { return null; } };
// اگر مرورگر خودش صفحه را بست و دوباره باز کرد، بازیکن همان‌جا که بود برمی‌گردد، نه به صفحه‌ی ورود
export const mark = s => { try { sessionStorage.setItem(B, JSON.stringify({ ...s, t: Date.now() })); } catch { /* ذخیره بسته است */ } };
export const unmark = () => { try { sessionStorage.removeItem(B); } catch { /* */ } };
export function watch({ playing, busy, save, state }) {
  let next = null, warn = 0, px = 0, pz = 0, mv = 0, seen = 0, run = false, touched = false; const f = document.querySelector('#launch'); for (const n of ['pointerdown', 'focusin', 'input']) f?.addEventListener(n, () => { touched = true; }); // کسی که دست به فرم ورود زده، صفحه‌اش عوض نمی‌شود؛ بعد از ورود خبرش می‌آید
  const reload = async () => { if (run) return; run = true; if (!await pull(next)) { run = false; next = null; return; } if (playing()) { save(); try { sessionStorage.setItem(B, JSON.stringify({ ...state(), t: Date.now() })); } catch { /* دوباره وارد می‌شود */ } } location.reload(); };
  const check = async first => { if (next || run || document.hidden) return; const j = await live(); if (!j) return; const h = get(); if (!h) { if (first) try { localStorage.setItem(K, JSON.stringify(j)); } catch { /* ذخیره بسته است */ } return; } if (h.id !== j.id) { next = j; seen = performance.now(); } };
  check(true); setInterval(check, 12e4); document.addEventListener('visibilitychange', () => document.hidden || check());
  setInterval(() => { if (!next || run) return; if (!playing()) { if (!touched) reload(); return; } { const s = state(), m = s.x !== px || s.z !== pz; px = s.x; pz = s.z; if (m) mv = performance.now(); } if (busy() || performance.now() - mv < 6000 && performance.now() - seen < 9e5) { warn = 0; return; } /* وسط راه رفتن صفحه عوض نمی‌شود */ if (!warn) { warn = performance.now(); log('Noskhe jadid-e bazi amad. 15 saniye dige khodesh update mishe; hame chizet save mishe.', 'ad', 'Update:'); } else if (performance.now() - warn > 15e3) reload(); }, 1000);
  return { check, get next() { return next; } };
}
