// زمستان صفحه‌ی ورود: برف زنده روی عکس. فقط تا وقتی صفحه‌ی ورود باز است کار می‌کند و در بازی هیچ هزینه‌ای ندارد
export function snowfall(root) {
  if (!root || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const cv = document.createElement('canvas'); cv.id = 'noel'; cv.setAttribute('aria-hidden', 'true'); root.prepend(cv);
  const x = cv.getContext('2d'), big = innerWidth > 1000, F = []; let w = 0, h = 0, k = 1, last = 0, gust = 0;
  const dot = r => { const c = document.createElement('canvas'), s = c.width = c.height = 64, q = c.getContext('2d'), g = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#fff'); g.addColorStop(r, '#fffffff0'); g.addColorStop(1, '#fff0'); q.fillStyle = g; q.fillRect(0, 0, s, s); return c; }, sharp = dot(.34), soft = dot(.05);
  const size = () => { k = Math.min(devicePixelRatio || 1, 1.5); w = root.clientWidth; h = root.clientHeight; cv.width = w * k; cv.height = h * k; }; size(); addEventListener('resize', size);
  for (let i = 0, n = big ? 190 : 80; i < n; i++) { const z = Math.random() ** 2.2; F.push({ x: Math.random(), y: Math.random(), z, r: 1 + z * (big ? 6 : 4), v: .035 + z * .13, p: Math.random() * 6.28, s: .5 + Math.random() }); }
  const step = t => {
    if (!cv.isConnected) return removeEventListener('resize', size); requestAnimationFrame(step); if (t - last < 30 || !root.offsetParent && getComputedStyle(root).position !== 'fixed') return; const dt = Math.min(.08, (t - last) / 1000); last = t; gust = Math.sin(t / 5200) * .012 + Math.sin(t / 2300) * .006; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
    for (const f of F) { f.y += f.v * dt; f.x += (gust * (1 + f.z * 2) + Math.sin(t / 900 * f.s + f.p) * .006) * dt * 2; if (f.y > 1.03) { f.y = -.03; f.x = Math.random(); } if (f.x > 1.03) f.x = -.03; else if (f.x < -.03) f.x = 1.03; const r = f.r * 1.5; x.globalAlpha = f.z > .6 ? .42 : .55 + f.z * .5; x.drawImage(f.z > .5 ? soft : sharp, f.x * w - r, f.y * h - r, r * 2, r * 2); }
  }; requestAnimationFrame(step);
}
