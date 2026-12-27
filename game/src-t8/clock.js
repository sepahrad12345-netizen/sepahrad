// ساعت و هوای شهر: برای همه یکی است و از ساعت واقعی حساب می‌شود؛ فقط مدیر با امضای خودش می‌تواند جابه‌جایش کند
const DAY = [6, 18.5], A = (DAY[1] - DAY[0]) * 50, B = (24 - DAY[1] + DAY[0]) * 80, L = A + B; let off = 0;
const phase = h => h >= DAY[0] && h < DAY[1] ? (h - DAY[0]) * 50 : A + ((h - DAY[1] + 24) % 24) * 80, now = () => Date.now() / 1000;
export const cityHour = () => { const t = ((now() + off) % L + L) % L; return t < A ? DAY[0] + t / 50 : (DAY[1] + (t - A) / 80) % 24; };
export const offsetFor = h => Math.round(((phase(h) - now()) % L + L) % L), setOffset = v => { off = Number.isFinite(v) && v >= 0 && v < L ? v : 0; }, getOffset = () => off;
