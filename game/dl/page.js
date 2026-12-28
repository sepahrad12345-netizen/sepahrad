import { CARS, CMD } from './data.js';
const APK = [...document.querySelectorAll('a[href="/iran021.apk"]')], $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches, fa = n => n.toLocaleString('fa'), cl = v => Math.max(0, Math.min(1, v));
// روی گیت‌هاب فایل نصبی نیست؛ از سرور بازی گرفته می‌شود
const far = /github\.io$/.test(location.hostname) ? 'https://5-61-29-53.sslip.io' : ''; if (far) { for (const a of APK) a.href = far + '/iran021.apk'; for (const a of $$('.play')) a.href = far + '/play'; }
else fetch('/iran021.apk', { method: 'HEAD' }).then(r => { const n = +r.headers.get('content-length'); if (r.ok && n > 1e6) for (const e of $$('.sz')) e.textContent = fa(Math.round(n / 1e6)) + ' مگابایت'; else if (!r.ok) off(); }).catch(() => {});
function off() { for (const a of APK) { a.href = 'install.html'; a.dataset.off = 1; const e = a.querySelector('small'); if (e) e.textContent = 'فایل چند دقیقه‌ی دیگر آماده است'; } }
for (const a of APK) a.addEventListener('click', () => { if (a.dataset.off) return; const s = $('#started'); if (s) s.textContent = 'دانلود شروع شد. تا تمام شود مرحله‌ها را بخوان:'; else setTimeout(() => { location.href = 'install.html'; }, 1200); });
document.documentElement.classList.add('js');
// منوی گوشی
{ const b = $('#mb'), m = $('#ml'); b.onclick = () => b.setAttribute('aria-expanded', m.classList.toggle('o')); addEventListener('keydown', e => { if (e.key === 'Escape') { m.classList.remove('o'); b.setAttribute('aria-expanded', false); } }); }
// هر بخش وقتی دیده شد حرکت خودش را می‌کند
{ const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -22% 0px' }); for (const s of $$('[data-m]')) io.observe(s); }
// اسلایدهای صفحه‌ی اول
if ($('#hero')) {
  const H = $('#hero'), L = $$('.sl'), B = $$('.dt button'); let n = 0, t = 0;
  // عکس‌ها به نوبت می‌آیند و اسلاید تا رسیدن عکس بعدی عوض نمی‌شود
  const ready = i => [...L[i].querySelectorAll('img')].every(m => m.classList.contains('ok')), go = i => { const s = L[i]; if (s.dataset.go) return; s.dataset.go = 1; for (const e of s.querySelectorAll('[data-srcset]')) { e.srcset = e.dataset.srcset; if (e.dataset.src) e.src = e.dataset.src; } }, chain = () => { for (let i = 0; i < L.length; i++) { go(i); if (!ready(i)) return; } };
  for (const m of $$('#hero img')) { let c = 0; const f = () => { if (m.naturalWidth) { m.classList.add('ok'); chain(); } }; // خطای دانلود: با نشانی تازه دوباره، و بعد از سه بار عکس معمولی به‌جای عکس مخصوص گوشی
    const bad = () => { if (c++ > 6) return; setTimeout(() => { const P = m.parentNode; if (c === 4) for (const e of P.querySelectorAll('source')) e.remove(); for (const e of [...P.querySelectorAll('source'), m]) if (e.srcset) e.srcset = e.srcset.replace(/\.webp(\?r=\d+)?/g, '.webp?r=' + c); }, 1200 * c); };
    m.addEventListener('load', f); m.addEventListener('error', bad); if (m.complete && m.getAttribute('src')) (m.naturalWidth ? f : bad)(); }
  const tick = () => { const k = (n + 1) % L.length; if (document.hidden || H.matches(':focus-within')) show(n); else if (ready(k)) show(k); else { chain(); t = setTimeout(tick, 800); } };
  const show = k => { H.classList.remove('mv'); n = (k + L.length) % L.length; L.forEach((s, i) => { s.classList.toggle('on', i === n); s.inert = i !== n; B[i].setAttribute('aria-pressed', i === n); }); go(n); clearTimeout(t); if (!still) t = setTimeout(tick, 7000); };
  B.forEach((b, i) => { b.onclick = () => show(i); }); show(0); let x = null; H.addEventListener('pointerdown', e => { x = e.clientX; }); addEventListener('pointerup', e => { if (x === null) return; const d = e.clientX - x; x = null; if (Math.abs(d) > 50) show(n + (d > 0 ? 1 : -1)); });
  if (!still && matchMedia('(hover:hover)').matches) H.addEventListener('pointermove', e => { H.classList.add('mv'); H.style.setProperty('--px', (e.clientX / innerWidth * 2 - 1).toFixed(3)); }, { passive: true });
}
if ($('#jobs') || $('.mp')) {
// دوربینِ صفحه برای شغل‌ها و نقشه
const jobs = $('#jobs'), map = $('.mp'), mt = $('.mt'), S = { j: 0, m: 0 }; let live = 0;
function frame() {
  const h = innerHeight, T = { j: jobs ? cl((h - jobs.getBoundingClientRect().top) / (h + jobs.offsetHeight)) : 0, m: map ? cl((h * 1.02 - map.getBoundingClientRect().top) / (h * .72)) : 0 };
  let d = 0; for (const k in T) { const q = T[k] - S[k]; S[k] += still ? q : q * .13; d = Math.max(d, Math.abs(q)); } live = d > .0008;
  jobs?.style.setProperty('--v', S.j.toFixed(4)); mt?.style.setProperty('--m', still ? 1 : (1 - (1 - S.m) ** 2).toFixed(4)); if (live) requestAnimationFrame(frame); else run = 0;
}
let run = 0; const go = () => { if (!run) { run = 1; requestAnimationFrame(frame); } }; addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); go();
}
if ($('.who')) {
// آدم‌ها: نفر وسط روشن و جلو، بغلی‌ها در تاریکی عقب
const PP = $$('.who button'), who = $('.who'); let me = 0, px = null, swiped = 0;
const pick = n => { me = n = (n + PP.length) % PP.length; PP.forEach((b, i) => { let d = i - n; if (d > PP.length / 2) d -= PP.length; if (d < -PP.length / 2) d += PP.length; b.style.setProperty('--d', d); b.style.setProperty('--a', Math.abs(d)); b.setAttribute('aria-pressed', !d); b.tabIndex = Math.abs(d) < 3 ? 0 : -1; }); $('#wn').textContent = PP[n].dataset.n; $('#wl').textContent = PP[n].dataset.l; $('#wk').textContent = fa(+PP[n].dataset.k); };
PP.forEach((b, i) => { b.onclick = () => { if (performance.now() - swiped > 350) pick(i); }; }); $('#wx').onclick = () => pick(me + 1); $('#wz').onclick = () => pick(me - 1); pick(0);
who.addEventListener('pointerdown', e => { px = e.clientX; }); who.addEventListener('pointercancel', () => { px = null; }); addEventListener('pointerup', e => { if (px === null) return; const d = e.clientX - px; px = null; if (Math.abs(d) > 36) { swiped = performance.now(); pick(me + (d > 0 ? 1 : -1)); } });
}
if ($('.gal')) {
// گالری: عکس وسط بزرگ و روشن، بغلی‌ها عقب‌تر
const gal = $('.gal'), figs = $$('.gal figure'); let gr = 0; const gfix = () => { gr = 0; const c = innerWidth / 2, wide = innerWidth > 820, b = wide ? 6 : 15; for (const f of figs) { const r = f.getBoundingClientRect(), d = Math.max(-1, Math.min(1, (r.left + r.width / 2 - c) / r.width)), a = Math.abs(d); f.style.setProperty('--k', still ? 1 : (1 - a * .07).toFixed(3)); f.style.setProperty('--o', (1 - a * .55).toFixed(3)); f.style.setProperty('--x', ((b / (1 + b * 2 / 100) * 1) * (1 + d * .9) * .92).toFixed(2) + '%'); } }; gal.addEventListener('scroll', () => { gr ||= requestAnimationFrame(gfix); }, { passive: true }); addEventListener('resize', gfix); gfix();
const near = () => figs.reduce((m, f, i) => { const r = f.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - innerWidth / 2); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], jump = k => { const f = figs[Math.max(0, Math.min(figs.length - 1, near() + k))], r = f.getBoundingClientRect(); gal.scrollBy({ left: r.left + r.width / 2 - innerWidth / 2, behavior: still ? 'auto' : 'smooth' }); }; $('#px').onclick = () => jump(1); $('#pz').onclick = () => jump(-1); gal.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); jump(1); } if (e.key === 'ArrowRight') { e.preventDefault(); jump(-1); } });
}
if ($('.mp')) {
const map = $('.mp');
// نقشه
const pins = $$('.pin'), choose = (b, mv) => { for (const p of pins) p.setAttribute('aria-pressed', p === b); $('#mn').textContent = b.textContent; $('#md').textContent = b.dataset.t; const s = b.dataset.p; $('#mi').src = 'p_' + s + '.webp'; if (mv !== 0) { const r = b.getBoundingClientRect(); map.scrollBy({ left: r.left + r.width / 2 - innerWidth / 2, behavior: mv && !still ? 'smooth' : 'auto' }); } }; for (const p of pins) p.onclick = () => choose(p, 1); choose(pins[1], innerWidth < 1100 ? undefined : 0);
}
if ($('#all')) {
// لیست قیمت و دستورها
$('#all').onclick = () => { if (!$('#tb').children.length) for (const [n, g, p] of CARS) { const r = $('#tb').insertRow(); r.insertCell().textContent = n; r.insertCell().textContent = g; r.insertCell().textContent = fa(p) + ' میلیون'; } $('#dg').showModal(); }; $('#dx').onclick = () => $('#dg').close(); $('#dg').onclick = e => { if (e.target === $('#dg')) $('#dg').close(); };
}
if ($('#cm')) {
const by = new Map(CMD.map(c => [c[0], c[1]])); for (const n of ['help', 'gps', 'map', 'level', 'pay', 'lock', 'taxi', 'home', 'gang', 'trade', 'licence', 'players', 'stuck', 'fps']) if (by.has(n)) { const d = document.createElement('div'), c = document.createElement('code'), s = document.createElement('span'); c.textContent = '/' + n; s.textContent = n === 'pay' ? 'پول دادن به بازیکن کنارت' : by.get(n); d.append(s, c); $('#cm').append(d); }
}
if ($('#stage')) {
// گاراژ فقط وقتی نزدیکش شدی بارگذاری می‌شود
new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); import('./garage.js').catch(x => { console.warn(x); $('#gs').textContent = 'این مرورگر ماشین سه‌بعدی را نشان نمی‌دهد. با کروم باز کن.'; }); }, { rootMargin: '120% 0px' }).observe($('#stage'));
}
// چند نفر توی شهرند: از خود سرور؛ اگر جواب نداد چیزی نشان داده نمی‌شود
if ($('.lv')) { const e = $('.lv'), ask = () => fetch(far + '/api/hello', { cache: 'no-store' }).then(r => r.json()).then(d => { if (!Number.isInteger(d.on)) return; e.firstElementChild.innerHTML = d.on > 0 ? `همین الان <b>${fa(d.on)}</b> نفر توی شهرند` : 'سرور روشن است؛ اولین نفر باش'; e.hidden = false; }).catch(() => { e.hidden = true; }); ask(); setInterval(() => { if (!document.hidden) ask(); }, 30000); }
// تیزر: تا نزنی دانلود نمی‌شود
if ($('#tz')) { const v = $('#tz'), b = $('#tb0'); b.onclick = () => { if (!v.src) v.src = 'tizer.mp4'; v.controls = true; b.hidden = true; v.play().catch(() => {}); v.focus(); }; v.addEventListener('ended', () => { v.controls = false; b.hidden = false; }); new IntersectionObserver(e => { if (!e[0].isIntersecting) v.pause(); }).observe(v); }
// سازمان‌ها
if ($('.ol')) { const B = $$('.ol button'), I = $$('.oi img'), on = b => { for (const x of B) x.setAttribute('aria-pressed', x === b); for (const i of I) i.classList.toggle('on', i.dataset.o === b.dataset.o); }; for (const b of B) { b.onclick = () => on(b); if (matchMedia('(hover:hover)').matches) b.onpointerenter = () => on(b); } }

// آموزش نصب: گوشی خودش حدس زده می‌شود
if ($('.tb')) { const B = $$('.tb button'), on = b => { for (const x of B) { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = x !== b; } }; for (const b of B) b.onclick = () => on(b); $('.tb').onkeydown = e => { const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (d) { const b = B[(B.indexOf(document.activeElement) + d + B.length) % B.length]; on(b); b.focus(); } }; const u = navigator.userAgent; on($(/windows/i.test(u) ? '#t_win' : /xiaomi|redmi|poco|\b(mi|2\d{6,}\w+) /i.test(u) ? '#t_xi' : /huawei|honor/i.test(u) ? '#t_hu' : /android/i.test(u) && !/sm-|samsung/i.test(u) ? '#t_an' : '#t_sam')); }
// بازیابی: متن آماده برای مدیر
if ($('#rb')) $('#rb').onclick = async () => { const u = $('#ru').value.trim(), m = $('#rm'); if (!u) { m.textContent = 'اول نام کاربری‌ات را بنویس.'; $('#ru').focus(); return; } const t = 'سلام. رمز حسابم در ایران ۰۲۱ یادم رفته. نام کاربری: ' + u; try { await navigator.clipboard.writeText(t); m.textContent = 'کپی شد. حالا برای مدیر بفرست.'; } catch { m.textContent = t; } };
// کارت‌ها با موس کج می‌شوند و نور دنبالش می‌آید؛ نوار تابلو با سرعت اسکرول تند می‌شود
if (!still && matchMedia('(hover:hover)').matches) for (const c of $$('[data-tilt], .gd a')) { c.dataset.tilt = ''; c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--rx', (x * 2 - 1).toFixed(2)); c.style.setProperty('--ry', (y * 2 - 1).toFixed(2)); c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%'); }); c.addEventListener('pointerleave', () => { for (const k of ['--rx', '--ry', '--my']) c.style.removeProperty(k); }); }
if (!still && $('.rs')) { let y = scrollY, k = 0, on = 0; const A = $('.rs div').getAnimations()[0], f = () => { k *= .92; if (A) A.playbackRate = 1 + k; if (k > .02) requestAnimationFrame(f); else on = 0; }; addEventListener('scroll', () => { k = Math.min(9, k + Math.abs(scrollY - y) / 90); y = scrollY; if (!on) { on = 1; requestAnimationFrame(f); } }, { passive: true }); }
