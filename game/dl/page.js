import { CARS, CMD } from './data.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches, fa = n => n.toLocaleString('fa'), cl = v => Math.max(0, Math.min(1, v));
// روی گیت‌هاب فایل نصبی نیست؛ از سرور بازی گرفته می‌شود
const far = /github\.io$/.test(location.hostname) ? 'https://5-61-29-53.sslip.io' : ''; if (far) { for (const a of $$('.dl:not(.wn)')) a.href = far + '/iran021.apk'; for (const a of $$('.play')) a.href = far + '/play'; }
else fetch('/iran021.apk', { method: 'HEAD' }).then(r => { const n = +r.headers.get('content-length'); if (r.ok && n > 1e6) for (const e of $$('.sz')) e.textContent = fa(Math.round(n / 1e6)) + ' مگابایت'; else if (!r.ok) off(); }).catch(() => {});
function off() { for (const a of $$('.dl:not(.wn)')) { a.href = '/play'; a.querySelector('b').textContent = 'بازی در مرورگر'; a.querySelector('small').textContent = 'بدون نصب'; a.dataset.off = 1; } $('.nt').textContent = 'فایل برنامه تا چند دقیقه‌ی دیگر آماده می‌شود'; }
for (const a of $$('.dl:not(.wn)')) a.addEventListener('click', () => { if (a.dataset.off) return; $('#started').textContent = 'دانلود شروع شد. تا تمام شود این را بخوان:'; setTimeout(() => $('#install').scrollIntoView(), 700); });
// ویدیوها: همیشه خودشان پخش می‌شوند و از اول تکرار می‌شوند؛ اسکرول کاری به آن‌ها ندارد
const wide = matchMedia('(min-aspect-ratio:1/1)'), save = navigator.connection?.saveData;
function film(v, n) {
  let shown = 0, k = ''; const go = () => { if (shown && !document.hidden && v.src) v.play().catch(() => {}); else v.pause(); };
  const set = () => { const q = n + (wide.matches ? '_w' : '_t'); if (q === k) return; k = q; v.poster = q + '.webp'; if (still || save) return; v.src = q + (v.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm'); go(); };
  v.muted = true; v.addEventListener('playing', () => v.classList.add('on')); v.addEventListener('error', () => { if (/mp4/.test(v.src)) { v.src = k + '.webm'; go(); } });
  set(); wide.addEventListener('change', set); document.addEventListener('visibilitychange', go); addEventListener('pointerdown', go, { once: true }); new IntersectionObserver(e => { shown = e[0].isIntersecting; go(); }).observe(v);
}
film($('#vd'), 'drive'); film($('#vh'), 'day');
// ساعت روی ویدیو: ساعتِ واقعی همان لحظه‌ی بازی
const HR = [12.19,12.75,13.1,13.41,13.72,14.02,14.32,14.63,14.93,15.23,15.54,15.83,16.1,16.35,16.59,16.83,17.07,17.3,17.54,17.78,18.02,18.24,18.44,18.61,18.76,18.91,19.05,19.2,19.35,19.5,19.65,19.8,19.97,20.15,20.34,20.53,20.72,20.91,21.08,21.23,21.39,21.54,21.69,21.84,21.99,22.14,22.29,22.44,22.59,22.74,22.89,23.04,23.19,23.35,23.57,0.02,0.73,1.58,2.45,3.3,4.09,4.67,5.06,5.38,5.69,6.0,6.36,6.94,7.87,8.99,10.15,11.27], vh = $('#vh'); let ckT = '';
const clock = () => {
  const u = vh.duration ? vh.currentTime / vh.duration % 1 : 0, i = Math.floor(u * 72) % 72, a = HR[i]; let b = HR[(i + 1) % 72]; if (b < a - 1) b += 24; const h = (a + (b - a) * (u * 72 % 1)) % 24, m = Math.floor(h * 12) * 5, c = fa(Math.floor(m / 60)) + ':' + fa(m % 60).padStart(2, '۰');
  if (c === ckT) return; $('#ck').textContent = ckT = c; $('#cw').textContent = u > 0.514 && u < 0.792 ? 'شب بارانی' : h < 5 ? 'شب' : h < 7 ? 'طلوع' : h < 11 ? 'صبح' : h < 16 ? 'ظهر آفتابی' : h < 18 ? 'عصر' : h < 20 ? 'غروب' : 'شب';
}; clock(); setInterval(() => { if (!vh.paused) clock(); }, 90);
// دوربینِ صفحه برای شغل‌ها و نقشه
const jobs = $('#jobs'), map = $('.mp'), mt = $('.mt'), S = { j: 0, m: 0 }; let live = 0;
function frame() {
  const h = innerHeight, T = { j: cl((h - jobs.getBoundingClientRect().top) / (h + jobs.offsetHeight)), m: cl((h * 1.02 - map.getBoundingClientRect().top) / (h * .72)) };
  let d = 0; for (const k in T) { const q = T[k] - S[k]; S[k] += still ? q : q * .13; d = Math.max(d, Math.abs(q)); } live = d > .0008;
  jobs.style.setProperty('--v', S.j.toFixed(4)); mt.style.setProperty('--m', still ? 1 : (1 - (1 - S.m) ** 2).toFixed(4)); if (live) requestAnimationFrame(frame); else run = 0;
}
let run = 0; const go = () => { if (!run) { run = 1; requestAnimationFrame(frame); } }; addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); go();
// آدم‌ها: نفر وسط روشن و جلو، بغلی‌ها در تاریکی عقب
const PP = $$('.who button'), who = $('.who'); let me = 0, px = null, swiped = 0;
const pick = n => { me = n = (n + PP.length) % PP.length; PP.forEach((b, i) => { let d = i - n; if (d > PP.length / 2) d -= PP.length; if (d < -PP.length / 2) d += PP.length; b.style.setProperty('--d', d); b.style.setProperty('--a', Math.abs(d)); b.setAttribute('aria-pressed', !d); b.tabIndex = Math.abs(d) < 3 ? 0 : -1; }); $('#wn').textContent = PP[n].dataset.n; $('#wl').textContent = PP[n].dataset.l; $('#wk').textContent = fa(+PP[n].dataset.k); };
PP.forEach((b, i) => { b.onclick = () => { if (performance.now() - swiped > 350) pick(i); }; }); $('#wx').onclick = () => pick(me + 1); $('#wz').onclick = () => pick(me - 1); pick(0);
who.addEventListener('pointerdown', e => { px = e.clientX; }); who.addEventListener('pointercancel', () => { px = null; }); addEventListener('pointerup', e => { if (px === null) return; const d = e.clientX - px; px = null; if (Math.abs(d) > 36) { swiped = performance.now(); pick(me + (d > 0 ? 1 : -1)); } });
// گالری: عکس وسط بزرگ و روشن، بغلی‌ها عقب‌تر
const gal = $('.gal'), figs = $$('.gal figure'); let gr = 0; const gfix = () => { gr = 0; const c = innerWidth / 2, wide = innerWidth > 820, b = wide ? 6 : 15; for (const f of figs) { const r = f.getBoundingClientRect(), d = Math.max(-1, Math.min(1, (r.left + r.width / 2 - c) / r.width)), a = Math.abs(d); f.style.setProperty('--k', still ? 1 : (1 - a * .07).toFixed(3)); f.style.setProperty('--o', (1 - a * .55).toFixed(3)); f.style.setProperty('--x', ((b / (1 + b * 2 / 100) * 1) * (1 + d * .9) * .92).toFixed(2) + '%'); } }; gal.addEventListener('scroll', () => { gr ||= requestAnimationFrame(gfix); }, { passive: true }); addEventListener('resize', gfix); gfix();
const near = () => figs.reduce((m, f, i) => { const r = f.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - innerWidth / 2); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], jump = k => { const f = figs[Math.max(0, Math.min(figs.length - 1, near() + k))], r = f.getBoundingClientRect(); gal.scrollBy({ left: r.left + r.width / 2 - innerWidth / 2, behavior: still ? 'auto' : 'smooth' }); }; $('#px').onclick = () => jump(1); $('#pz').onclick = () => jump(-1); gal.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); jump(1); } if (e.key === 'ArrowRight') { e.preventDefault(); jump(-1); } });
// نقشه
const pins = $$('.pin'), choose = (b, mv) => { for (const p of pins) p.setAttribute('aria-pressed', p === b); $('#mn').textContent = b.textContent; $('#md').textContent = b.dataset.t; const s = b.dataset.p; $('#mi').src = 'p_' + s + '.webp'; if (mv !== 0) { const r = b.getBoundingClientRect(); map.scrollBy({ left: r.left + r.width / 2 - innerWidth / 2, behavior: mv && !still ? 'smooth' : 'auto' }); } }; for (const p of pins) p.onclick = () => choose(p, 1); choose(pins[1], innerWidth < 1100 ? undefined : 0);
// لیست قیمت و دستورها
$('#all').onclick = () => { if (!$('#tb').children.length) for (const [n, g, p] of CARS) { const r = $('#tb').insertRow(); r.insertCell().textContent = n; r.insertCell().textContent = g; r.insertCell().textContent = fa(p) + ' میلیون'; } $('#dg').showModal(); }; $('#dx').onclick = () => $('#dg').close(); $('#dg').onclick = e => { if (e.target === $('#dg')) $('#dg').close(); };
const by = new Map(CMD.map(c => [c[0], c[1]])); for (const n of ['help', 'gps', 'map', 'level', 'pay', 'lock', 'taxi', 'home', 'gang', 'trade', 'licence', 'players', 'stuck', 'fps']) if (by.has(n)) { const d = document.createElement('div'), c = document.createElement('code'), s = document.createElement('span'); c.textContent = '/' + n; s.textContent = n === 'pay' ? 'پول دادن به بازیکن کنارت' : by.get(n); d.append(s, c); $('#cm').append(d); }
// منو: بخش فعلی
const L = $$('#nav a:not(.lg):not(.g)'), secs = L.map(a => $(a.getAttribute('href'))); new IntersectionObserver(es => { for (const e of es) L[secs.indexOf(e.target)].setAttribute('aria-current', e.isIntersecting); }, { rootMargin: '-45% 0px -50% 0px' }).observe(secs[0]); const io = new IntersectionObserver(es => { for (const e of es) L[secs.indexOf(e.target)].setAttribute('aria-current', e.isIntersecting); }, { rootMargin: '-45% 0px -50% 0px' }); secs.slice(1).forEach(s => io.observe(s));
// گاراژ فقط وقتی نزدیکش شدی بارگذاری می‌شود
new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); import('./garage.js').catch(x => { console.warn(x); $('#gs').textContent = 'این مرورگر ماشین سه‌بعدی را نشان نمی‌دهد. با کروم باز کن.'; }); }, { rootMargin: '120% 0px' }).observe($('#stage'));

// چند نفر توی شهرند: از خود سرور؛ اگر جواب نداد چیزی نشان داده نمی‌شود
{ const e = $('.lv'), ask = () => fetch(far + '/api/hello', { cache: 'no-store' }).then(r => r.json()).then(d => { if (!Number.isInteger(d.on)) return; e.firstElementChild.innerHTML = d.on > 0 ? `همین الان <b>${fa(d.on)}</b> نفر توی شهرند` : 'سرور روشن است؛ اولین نفر باش'; e.hidden = false; }).catch(() => { e.hidden = true; }); ask(); setInterval(() => { if (!document.hidden) ask(); }, 30000); }
// تیزر: تا نزنی دانلود نمی‌شود
{ const v = $('#tz'), b = $('#tb0'); b.onclick = () => { if (!v.src) v.src = 'tizer.mp4'; v.controls = true; b.hidden = true; v.play().catch(() => {}); v.focus(); }; v.addEventListener('ended', () => { v.controls = false; b.hidden = false; }); new IntersectionObserver(e => { if (!e[0].isIntersecting) v.pause(); }).observe(v); }
// فابریک تا شوتی: بار اول خودش یک بار رد می‌شود
{ const c = $('.cmp'), q = $('#cp'), [l, r] = [c.querySelector('.l'), c.querySelector('.r')]; let touched = 0; const set = v => { c.style.setProperty('--c', v + '%'); l.style.opacity = v > 16 ? 1 : 0; r.style.opacity = v < 84 ? 1 : 0; }; set(still ? 50 : 88); if (still) q.value = 50; q.addEventListener('input', () => { touched = 1; set(+q.value); }); q.addEventListener('pointerdown', () => { touched = 1; });
  if (!still) new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now() + 350, f = t => { if (touched) return; const u = cl((t - t0) / 1700), k = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; q.value = 88 - 44 * k; set(88 - 44 * k); if (u < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, { threshold: .45 }).observe(c); }
// سازمان‌ها
{ const B = $$('.ol button'), I = $$('.oi img'), on = b => { for (const x of B) x.setAttribute('aria-pressed', x === b); for (const i of I) i.classList.toggle('on', i.dataset.o === b.dataset.o); }; for (const b of B) { b.onclick = () => on(b); if (matchMedia('(hover:hover)').matches) b.onpointerenter = () => on(b); } }
