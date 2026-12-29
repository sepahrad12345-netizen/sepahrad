// پوسته‌ی بازی: آیکون‌ها، گزارش گوشه‌ی صفحه، پنجره‌ی لیست، منوی چرخشی و تنظیمات
import { fa } from './util.js';
export const $ = i => document.getElementById(i);
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
// آیکون‌های یکدست ۲۴×۲۴
const I = {
  win: 'M3.500 14.500 9 4h11.500v10.500zM6.900 12.500h11.600V6h-8.300zM11.100 16h2.800v2.300h2.600L12.500 22l-4-3.700h2.600z',
  air: 'M12 1.500 17 7h-3.500v4h-3V7H7zM12 22.500 7 17h3.500v-4h3v4H17zM2 10.800h6v2.400H2zm14 0h6v2.400h-6z',
  lock: 'M7 10V7.500a5 5 0 0 1 10 0V10h.5A1.500 1.500 0 0 1 19 11.500v8a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19.500v-8A1.500 1.500 0 0 1 6.500 10zm2.200 0h5.600V7.500a2.800 2.800 0 0 0-5.600 0zM12 13.300a1.600 1.600 0 0 0-.8 3v1.900h1.600v-1.900a1.600 1.600 0 0 0-.8-3z',
  unlock: 'M7 10V6.500a5 5 0 0 1 9.700-1.700l-2.100.8A2.800 2.800 0 0 0 9.200 6.500V10h8.300a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19.500v-8A1.500 1.500 0 0 1 6.500 10zM12 13.300a1.600 1.600 0 0 0-.8 3v1.900h1.600v-1.900a1.600 1.600 0 0 0-.8-3z',
  aim: 'M11 1h2v3.100a8 8 0 0 1 6.900 6.900H23v2h-3.100a8 8 0 0 1-6.900 6.900V23h-2v-3.100A8 8 0 0 1 4.100 13H1v-2h3.100A8 8 0 0 1 11 4.100zm1 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 4.200a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600z',
  fist: 'M5 10.2V7.6c0-1 .8-1.8 1.8-1.8s1.7.8 1.7 1.8v-.9c0-1 .8-1.8 1.8-1.8s1.7.8 1.7 1.8v0c0-1 .8-1.7 1.8-1.7s1.7.8 1.7 1.7v.9c0-.9.8-1.6 1.7-1.6 1 0 1.8.8 1.8 1.8v5.4c0 2-.9 3.4-2.2 4.4V21H8.3v-3C6.300 16.900 4 15 4 12.300c0-1.300.9-2.100 2.200-2.100h5.300c1 0 1.700.7 1.700 1.600s-.7 1.600-1.700 1.600H8.800v1.300h2.900c1.700 0 3-1.300 3-2.900S13.400 8.900 11.700 8.900H6.200c-.4 0-.8.1-1.200.2z',
  run: 'M14.6 1.6a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM9 6.6l4.3-.9c.8-.2 1.5.2 1.9.9l1.5 2.7 3 .9-.5 1.9-3.8-1-1-1.6-1.3 4 3 2.6.6 5.6-2.2.3-.7-4.8-3.6-3-1.3 3.6-5.3 2.4-.9-2 4.3-2 2.5-7.4-2 .5-1.2 3-1.9-.7z',
  car: 'M6.2 5h11.6l2 5.2 1.7 1.3V18h-1.2v1.8h-2.6V18H6.3v1.8H3.7V18H2.5v-6.5l1.7-1.3zm1.4 1.9L6.4 10h11.2l-1.2-3.1zM5.6 12.4v2h3.2l-.7-2zm12.8 0h-2.5l-.7 2h3.2z',
  kick: 'M8.500 1.500h6v9.200l5.800 3.300c1.100.6 1.700 1.500 1.700 2.700v1.300H8.500zM2 20.500h20v2H2zM2.500 9.500 6 13l-1.300 1.300L2 11.600zM6.500 5l-1.300 6.500-1.800-.4z', ign: 'M11 2h2v9h-2zM7.200 4.700 8.300 6.400a6.900 6.900 0 1 0 7.400 0l1.100-1.700a8.900 8.900 0 1 1-9.600 0z',
  door: 'M4 3h9.5L20 10v9H4zm2 2v5.6h11.4L12.7 5zm8.6 8.2v1.6h3.2v-1.6zM1.5 21h21v1.5h-21z',
  cam: 'M2 7.5h11.5v9H2zm12.8 3.2L22 6.8v10.4l-7.2-3.9zM4 4h7.5v2H4z',
  horn: 'M2 9.5h3.5L20 4.8v14.4L5.5 14.5H2zm4.6 6.4 4 1.3-.7 2.8H7.3z',
  tyre: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm-1 2.4h2v4.4h-2zm0 5.8h2v2h-2z',
  light: 'M9 5c5.500 0 8 3 8 7s-2.500 7-8 7c-1.400 0-2-2.800-2-7s.6-7 2-7zM1 6.2l4.300 1v1.700L1 8zm0 4.900h4v1.700H1zm0 6.700 4.300-1v-1.700L1 16z',
  mic: 'M12 2.500a3.300 3.300 0 0 1 3.300 3.300v5.400a3.300 3.300 0 0 1-6.600 0V5.800A3.300 3.300 0 0 1 12 2.500zM5.200 10.500h2v.9a4.800 4.800 0 0 0 9.600 0v-.9h2v.9a6.800 6.800 0 0 1-5.800 6.700v2h2.800v1.900H8.200v-1.900H11v-2a6.800 6.800 0 0 1-5.800-6.700z',
  micx: 'M12 2.500a3.300 3.300 0 0 1 3.300 3.300v5.400c0 .3 0 .6-.1.900L8.700 5.600A3.300 3.300 0 0 1 12 2.500zM5.200 10.500h2v.9a4.800 4.800 0 0 0 7 4.200l1.500 1.500a6.800 6.800 0 0 1-2.700 1v2h2.800v1.900H8.200v-1.900H11v-2a6.800 6.800 0 0 1-5.800-6.700zM4.300 2.900 21.100 19.700l-1.400 1.400L2.900 4.300zM16.800 10.500h2v.9c0 1-.2 1.900-.6 2.700l-1.600-1.600.2-1.100z',
  whl: 'M6 13.500a4.300 4.300 0 1 1 0 8.600 4.300 4.300 0 0 1 0-8.600zm0 2.100a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM18 2.500a4.300 4.300 0 1 1 0 8.600 4.300 4.300 0 0 1 0-8.600zm0 2.100a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM5.600 11.900 4 8.200l1.900-.8 1.500 3.100 5.800-3.200-1.300-3.500 1.900-.7 1.500 3.900-1.100 4.600-4.900 4.200c-.7-1.800-2-3.100-3.700-3.900z',
  gem: 'M6.500 3h11L22 9 12 21.500 2 9zm1 2L5 8.500h4L10.600 5zm5.900 0L15 8.500h4L16.500 5zM5.500 10.300 10 16l-1.300-5.700zm5.200 0 1.300 6.200 1.300-6.200zm4.600 0L14 16l4.500-5.700z',
  chat: 'M3 4h18v12.500h-9L7 21v-4.500H3zm4 4.200v1.700h10V8.200zm0 3.300v1.700h6.500v-1.700z',
  pin: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600z',
  home: 'M12 3l10 8.500h-3V21h-5v-6h-4v6H5v-9.500H2z', case: 'M8.500 4h7v3H22v13H2V7h6.500zm2 2v1h3V6zM2 12.200h8v1.800h4v-1.800h8v-1.400H2z',
  quest: 'M5 3h14v18H5zm3 3.500v1.700h8V6.500zm0 4V12h8v-1.500zM8 15l1.200-1.200 1.500 1.500 3.300-3.300 1.200 1.200-4.500 4.500z',
  dance: 'M12.500 1.500a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400zM4 5.500l5.200 2h5.300L19 3.200l1.500 1.500-4.800 5.200-.7 4 3 4-1.700 5-2-.7 1.300-3.800-4.300-4L8 18.500 3.800 21l-1.200-1.700L6.300 17l2.200-5V9.500L3.300 7.300z',
  shop: 'M2 3.500h3.300l.9 3H22l-2.500 8.300H8.200l.5 1.700h10.800v2H7.200L3.900 5.500H2zM8.500 19.300a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 0 1 0-3.200zm9 0a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 0 1 0-3.200z',
  bag: 'M8.500 5a3.500 3.500 0 0 1 7 0c2.500 1 4 3.200 4 6v10h-15V11c0-2.800 1.500-5 4-6zm2 0h3a1.500 1.500 0 0 0-3 0zM7 13.500V19h10v-5.500zm4 0h2v2h-2z',
  user: 'M12 2.500a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zM3 21.500c0-5 4-8 9-8s9 3 9 8z',
  gear: 'M10.300 2h3.400l.5 2.600 1.700.7L18 3.800l2.300 2.400-1.500 2.200.7 1.600 2.500.4v3.300l-2.500.5-.7 1.600 1.500 2.200-2.300 2.300-2.200-1.500-1.600.7-.5 2.500h-3.400l-.5-2.500-1.600-.7L6 20.300 3.700 18l1.500-2.200-.7-1.600L2 13.700v-3.300l2.500-.4.7-1.600-1.500-2.200L6 3.800l2.200 1.500 1.600-.7zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z',
  play: 'M6 3.500v17L20.500 12z', edit: 'M4 16.500 15.500 5l3.500 3.500L7.500 20H4zM16.700 3.800l1.500-1.500 3.500 3.500-1.500 1.500z', city: 'M3 21V9l6-3v15zm8 0V3h6v18zm8 0V11h3v10zM5 10.500V12h2v-1.500zm0 3.500v1.500h2V14zm8-8.500V7h2V5.500zM13 9v1.500h2V9zm0 3.500V14h2v-1.500z',
  book: 'M3 4c3.500-1 6.500-.5 9 1.500C14.500 3.500 17.500 3 21 4v15c-3.500-1-6.500-.5-9 1.500C9.500 18.500 6.500 18 3 19zm2 1.700v11.600c2.200-.3 4.200 0 6 .9V7c-1.700-1.200-3.700-1.600-6-1.300z', star: 'M12 2l3 6.700 7.200.7-5.500 4.800L18.400 21 12 17.300 5.600 21l1.700-6.800L1.800 9.400 9 8.700z',
  call: 'M6.600 2 10 7.500 8 10.200a14 14 0 0 0 5.800 5.800l2.700-2 5.500 3.400-1.600 4C12 22.500 1.500 12 2.600 3.600z', food: 'M4 2h1.500v6H7V2h1.500v6H10V2h1.500v7.500c0 1.800-1 3-2.500 3.400V22H6.500v-9.100C5 12.500 4 11.300 4 9.500zM16 2c2.500 0 4 3 4 6.500 0 3-1 5-2.700 5.700V22h-2.600V2z', tag: 'M2 3.500 11.500 2 22 12.500 13 22 2.500 11.500zM7 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', siren: 'M12 6a6 6 0 0 1 6 6v5H6v-5a6 6 0 0 1 6-6zM3 19h18v3H3zM11 1h2v3h-2zM3.500 4.900 4.900 3.500 7 5.600 5.600 7zM17 5.600l2.100-2.100 1.400 1.400L18.400 7zM1 11h3v2H1zM20 11h3v2h-3z', gun: 'M1.500 6h1V4.800h1.800V6H22v4.500h-8.500l-.6 2.700c-.2 1-.9 1.500-1.900 1.500H8.200L7 20H1.800l2-8.300c.2-1-.1-1.700-1-2.200l-1.300-.7zm8 4.500-.8 2.600h1.700c.4 0 .6-.2.7-.5l.4-2.100z', cut: 'M6 2a3.500 3.500 0 0 1 3.300 4.700L12 9.400 19.500 2H22v1.500L9.300 17.300A3.500 3.500 0 1 1 7.500 15.400L10.300 12 7.500 8.600A3.500 3.500 0 1 1 6 2zm8.500 10.800L22 20.500V22h-2.500l-6.700-7zM6 4a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm0 13a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z',
  shot: 'M8.500 4h7l1.500 2.500H21a1.500 1.500 0 0 1 1.500 1.500v11a1.500 1.500 0 0 1-1.500 1.500H3A1.500 1.500 0 0 1 1.500 19V8A1.500 1.500 0 0 1 3 6.500h4zM12 8.300a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2.100a2.900 2.900 0 1 1 0 5.800 2.900 2.900 0 0 1 0-5.800z', pics: 'M5 2.500h16v15H5zm2 2v8.700l3.200-3.200 3 3 2.600-2.600 3.200 3.200V4.500zm8 1.600a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3zM1.500 7h2v12.500h14v2h-16z', flip: 'M12 4a8 8 0 0 1 7.400 5h-2.300A6 6 0 0 0 7 8.600L9.500 11H3V4.500l2.500 2.600A8 8 0 0 1 12 4zM4.600 15h2.300A6 6 0 0 0 17 15.400L14.500 13H21v6.500l-2.500-2.600A8 8 0 0 1 4.600 15z', timer: 'M9 1.500h6v2H9zM12 5a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17zm0 2.200a6.300 6.300 0 1 0 0 12.600 6.300 6.300 0 0 0 0-12.600zM11 9h2v5h-2z', bin: 'M9 2h6l1 2h5v2H3V4h5zM4.500 7.500h15L18.300 22H5.700zM9 10v9h2v-9zm4 0v9h2v-9z', down: 'M10.500 2h3v9H18l-6 6.500L6 11h4.500zM3 19.500h18V22H3z',
  coin: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2.200a7.800 7.800 0 1 0 0 15.600 7.800 7.800 0 0 0 0-15.600zM8.500 8h7l2 3L12 17l-5.500-6zm1 1.500-1 1.300h7l-1-1.300z', phone: 'M7 1.500h10v21H7zm2 3V18h6V4.500zm2 14.800v1.500h2v-1.500z', back: 'M10 4 2.500 12l7.500 8v-5h11V9H10z', key: 'M8 6a6 6 0 0 1 5.700 4H22v4h-2.500v3.500H16V14h-2.300A6 6 0 1 1 8 6zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  fuel: 'M4 3h10v8h1.500c1 0 1.500.6 1.500 1.500V17c0 1.300 2 1.300 2 0v-6.500L16.500 8l1.200-1.300L21 10v7c0 3.800-5.800 3.800-5.800 0v-4H14v8H4zm2 2v4.500h6V5z', wrench: 'M21 6.500 17.500 10l-3.300-.5L13.700 6 17 2.700A6 6 0 0 0 9.300 10L2.500 16.800a2.700 2.700 0 0 0 3.800 4L13.500 14A6 6 0 0 0 21 6.500z', x: 'M5.200 3.500 12 10.300l6.800-6.800 1.700 1.700-6.800 6.800 6.800 6.800-1.700 1.700-6.800-6.800-6.800 6.800-1.700-1.700 6.800-6.800-6.800-6.800z', heart: 'M12 21S2.500 14.500 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 14.500 12 21 12 21z',
  gas: 'M9.500 2h8.500l2 20H4L5.500 9zm0 4v2.200h2.200V6zm4 0v2.200h2.200V6zM8.500 10.500v2.200h2.200v-2.200zm4.300 0v2.200H15v-2.200zM8 15v2.200h2.200V15zm4.500 0v2.200h2.200V15zm0-11v0z', brake: 'M2 6h20l-1.800 12H3.800zm4 2.500v2h2.200v-2zm4.900 0v2h2.200v-2zm4.900 0v2H18v-2zm-9.400 4.500v2h2.200v-2zm4.500 0v2h2.200v-2zm4.500 0v2h2.200v-2z',
};
export const svg = (n, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" fill="currentColor" fill-rule="evenodd"><path d="${I[n] || I.star}"/></svg>`;
export const icons = (r = document) => r.querySelectorAll('[data-i]').forEach(e => { if (!e.dataset.done) { e.insertAdjacentHTML('afterbegin', svg(e.dataset.i, e.dataset.s || 24)); e.dataset.done = 1; } });

// ───── تنظیمات، جدا از پیشرفت بازی ─────
const SK = 'neginshahr_set'; export const SET = { name: '', gfx: 'auto', sound: 1, clock: 'cycle', sens: 1, fps: 0, ctl: 0, th: 0, lang: 'fin', vol: .7 };
try { Object.assign(SET, JSON.parse(localStorage.getItem(SK) || '{}')); } catch { /* ذخیره بسته است */ }
export const THEMES = [['Tala va Meshki', '#d1ab63'], ['Neon Banafsh', '#b07cff'], ['Abi Yakhi', '#58beff'], ['Sabz Zomorodi', '#3ed48e'], ['Ghermez-e Sport', '#ff5c5c'], ['Soorati-e Ghoroob', '#ff7ab0']];
export const theme = () => { const d = document.documentElement; if (SET.th) d.dataset.th = SET.th; else delete d.dataset.th; }; theme();
export const saveSet = () => { try { localStorage.setItem(SK, JSON.stringify(SET)); } catch { /* بدون ذخیره */ } };
export const myName = () => SET.name || 'Shahrvand';

export const bd = s => String(s).replace(/\u200e?(\/[a-z]+)/g, '\u2066$1\u2069'); // دستورها همیشه چپ‌به‌راست
// ───── گزارش بالای صفحه (مثل چت سرور) ─────
export const T = { clock: () => '' }; const hist = [];
export function log(text, kind = 'info', tag) {
  const l = el('p', 'k-' + kind), t = el('i', '', `[${fa(T.clock())}]`); l.append(t); if (tag) l.append(el('b', '', tag)); l.append(el('span', '', bd(text))); const b = $('log'); b.append(l); while (b.children.length > 40) b.firstChild.remove(); b.scrollTop = 1e6; hist.push(text); clearTimeout(log.t); b.classList.remove('old'); log.t = setTimeout(() => b.classList.add('old'), 14000);
}
export const clearLog = () => $('log').replaceChildren();

// ───── پنجره‌ی لیست: سرِ کهربایی، ردیف‌های شماره‌دار، دو دکمه‌ی پایین ─────
export function list({ title, text = '', cols, rows, back, num = 1 }) {
  $('sht').textContent = title; delete $('sht').dataset.k; $('shp').textContent = bd(text); $('shp').hidden = !text; const b = $('shi'), n = cols?.length || Math.max(1, ...rows.map(r => r.c.length)); b.style.setProperty('--n', n); b.dataset.n = n;
  $('shc').hidden = !cols; if (cols) { $('shc').style.setProperty('--n', n); $('shc').dataset.n = n; $('shc').replaceChildren(...cols.map(c => el('span', '', c))); }
  b.replaceChildren(...rows.map((r, i) => { const e = el('button', (r.k || '') + (r.dim ? ' dim' : '')); r.c.forEach((c, j) => { const s = el('span', r.t?.[j] || ''); if (!j && num) s.append(el('em', '', fa(i + 1))); if (!j && r.sw) { const w = el('i'); w.style.background = r.sw; s.append(w); } s.append(bd(c)); e.append(s); }); e.onclick = () => r.f?.(e); if (r.id) e.dataset.id = r.id; return e; })); b.scrollTop = 0;
  const k = $('shk'); k.hidden = !back; k.onclick = back || null; if (!$('dsh').open) $('dsh').showModal();
}
export const shut = () => $('dsh').open && $('dsh').close();

// ───── منوی چرخشی ─────
export function wheel(items, { back, title = 'Bastan' } = {}) {
  const n = Math.max(items.length, 6), S = 'http://www.w3.org/2000/svg', mk = (t, a, x) => { const e = document.createElementNS(S, t); for (const k in a) e.setAttribute(k, a[k]); if (x !== undefined) e.textContent = x; return e; }, g = $('whs'), pt = (r, a) => [Math.sin(a) * r, -Math.cos(a) * r].map(v => v.toFixed(2)); g.replaceChildren();
  const st = Math.PI * 2 / n, r0 = 64, r1 = 192; for (let i = 0; i < n; i++) {
    const a = (i - .5) * st + .012, b = (i + .5) * st - .012, m = i * st, it = items[i], G = mk('g', it ? { class: 'sec', role: 'button', tabindex: 0, 'aria-label': it.t } : { class: 'sec off' }); G.append(mk('path', { d: `M${pt(r0, a)}L${pt(r1, a)}A${r1} ${r1} 0 0 1 ${pt(r1, b)}L${pt(r0, b)}A${r0} ${r0} 0 0 0 ${pt(r0, a)}Z` }));
    if (it) { const [x, y] = pt(n > 8 ? 146 : 138, m).map(Number), p = mk('g', { transform: `translate(${x - 14} ${y - 24}) scale(1.17)` }); p.innerHTML = `<path class="ic" fill-rule="evenodd" d="${I[it.i] || I.star}"/>`; G.append(p, mk('text', { x, y: y + 22 }, it.t)); const go = () => { if (!it.keep) $('dwh').close(); it.f(); }; G.addEventListener('click', go); G.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); }
    g.append(G);
  }
  const c = mk('g', { class: 'mid', role: 'button', tabindex: 0, 'aria-label': back ? 'Bargasht' : 'Bastan' }), q = mk('g', { transform: 'translate(-15 -26) scale(1.25)' }); q.innerHTML = `<path d="${I[back ? 'back' : 'x']}" fill-rule="evenodd"/>`; c.append(mk('circle', { r: 56 }), q, mk('text', { y: 27 }, back ? 'Bargasht' : title)); const f = () => back ? back() : $('dwh').close(); c.addEventListener('click', f); c.addEventListener('keydown', e => { if (e.key === 'Enter') f(); }); g.append(c); if (!$('dwh').open) $('dwh').showModal();
}
