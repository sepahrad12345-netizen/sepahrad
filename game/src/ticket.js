// برگه‌ی جریمه روی صفحه: مثل قبض واقعی، با شماره، مهر و خط خودکار
import { el } from './ui.js';
import { fa } from './util.js';
let box = null, tm = 0;
export function showTicket({ name, why, sum, by, lv }) {
  box?.remove(); clearTimeout(tm); const d = new Date(), no = String(Math.floor(1e6 + Math.random() * 9e6)), b = box = el('div'); b.id = 'brg'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Barge-ye Jarime'); const h = el('header'); h.append(el('b', '', 'Barge-ye Jarime'), el('small', '', 'Police Rahvar Iran 021')); const s = el('p', 'no'); s.append(el('span', '', 'Shomare'), el('b', '', no.slice(0, 3) + '-' + no.slice(3)));
  const T = el('dl'); for (const [k, v, own] of [['Nam', name, 1], ['Dalil', why], ['Mablagh', sum], ['Tarikh', d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + ', ' + fa(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'))], ['Mamoor', by, 1], ...(lv ? [['Daraje', lv]] : [])]) { const r = el('div'); const y = el('dd', '', v); if (own) y.setAttribute('translate', 'no'); r.append(el('dt', '', k), y); T.append(r); }
  const f = el('footer'); f.append(el('i', 'bar'), el('span', 'mohr', 'Pardakht shod')); b.append(h, s, T, f); const c = () => { b.classList.add('off'); setTimeout(() => b.remove(), 260); if (box === b) box = null; }; b.onclick = c; document.body.append(b); tm = setTimeout(c, 8000);
}
