// نسخه‌ی ویندوز: دوربین با موس، دکمه‌های کیبورد روی خود دکمه‌ها
const $ = i => document.getElementById(i);
const CAPS = { use: 'F', menu: 'Q', bring: 'B', gunb: 'X', ammo: 'V', lockb: 'K', hand: 'Space', hornb: 'H', camb: 'C', whb: 'Z', ignb: 'R', airb: 'U', act: 'E', chatb: 'T', gpsb: 'G', qb: 'J', telb: 'P', invb: 'I', micb: 'Y' };
export const KEYS = [['W A S D', 'Harekat va ranandegi'], ['Moos', 'Doorbin'], ['Click chap', 'Mosht ya shellik'], ['Click rast', 'Neshane gereftan ba aslahe'], ['Charkh-e moos', 'Door va nazdik kardan-e doorbin'], ['Alt', 'Neshan-e moos biad ya bere'], ['Shift', 'Davidan'], ['Space', 'Paridan / tormoz dasti'], ['F', 'Savar va piade shodan'], ['E', 'Anjam-e kar'], ['R', 'Hendel zadan ya switch (negah dar)'], ['T', 'Chat'], ['Q', 'Menu'], ['M', 'Naghshe'], ['G', 'GPS'], ['P', 'Gooshi'], ['I', 'Koole poshti'], ['J', 'Mamooriat-ha'], ['Y', 'Mikrofon'], ['B', 'Mashin biar'], ['K', 'Ghofl-e mashin'], ['H', 'Boogh'], ['L', 'Cheragh'], ['C', 'Taghir-e doorbin'], ['N', 'Nitro'], ['Z', 'Tak charkh'], ['X', 'Aslahe'], ['V', 'Kheshab'], ['F11', 'Tamam safhe / panjere']];
export function makePC({ cv, playing, look, zoom, hot, aim }) {
  document.body.classList.add('pc'); const st = document.createElement('style'), big = 'body.pc #stick,body.pc #runb,body.pc #gas,body.pc #brk,body.pc #trn,body.pc #whe{display:none!important}';
  st.textContent = big + 'body.pc [data-cap]{overflow:visible}body.pc [data-cap]::after{content:attr(data-cap);position:absolute;right:-5px;bottom:-5px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:4px;background:#e9e5dc;color:#0c0c0c;font:700 11px/18px Roboto,Arial,sans-serif;letter-spacing:0;text-align:center;pointer-events:none;box-shadow:0 1px 3px #000a}body.pc #keys [data-cap]{position:relative}body.pc #place{right:200px}'; document.head.append(st);
  for (const [id, k] of Object.entries(CAPS)) $(id)?.setAttribute('data-cap', k); $('fist')?.setAttribute('data-cap', 'Click');
  const tap = id => () => { const b = $(id); if (b && !b.hidden) b.click(); }; Object.assign(hot, { KeyB: tap('bring'), KeyK: tap('lockb'), KeyU: tap('airb'), KeyY: tap('micb') });
  let want = false, mine = false, down = false; const on = () => document.pointerLockElement === cv, ui = () => !playing() || !!document.querySelector('dialog[open]') || ['chat', 'ph', 'cst', 'wdr'].some(i => $(i) && !$(i).hidden);
  const lock = () => { try { const p = cv.requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { cv.requestPointerLock()?.catch?.(() => {}); } catch { /* کاربر هنوز کلیک نکرده */ } }); } catch { /* همان */ } }, free = () => { if (on()) { mine = true; document.exitPointerLock(); } }, up = () => { if (down) { down = false; $('fist').onpointerup?.(); } };
  document.addEventListener('pointerlockchange', () => { if (!on()) { aim?.(false); if (!mine) want = false; mine = false; up(); } });
  cv.addEventListener('click', () => { if (!ui() && !on()) { want = true; lock(); } });
  addEventListener('mousemove', e => { if (on()) look(e.movementX, e.movementY); });
  addEventListener('mousedown', e => { if (on() && e.button === 2) return aim?.(true); if (!on() || e.button !== 0 || $('fist').hidden) return; down = true; $('fist').onpointerdown?.({ preventDefault() {}, pointerId: -1 }); }); addEventListener('mouseup', e => { if (e.button === 0) up(); if (e.button === 2) aim?.(false); });
  addEventListener('wheel', e => { if (!ui()) zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: true }); addEventListener('contextmenu', e => { if (e.target === cv) e.preventDefault(); });
  addEventListener('keydown', e => { if (e.key !== 'Alt') return; e.preventDefault(); if (e.repeat || ui()) return; if (on()) { want = false; free(); } else { want = true; lock(); } }); addEventListener('blur', up);
  // پنجره‌ای باز شد موس آزاد می‌شود؛ بسته شد دوباره برمی‌گردد به دوربین
  setInterval(() => { if (ui()) free(); else if (want && !on() && document.hasFocus()) lock(); }, 250);
}
