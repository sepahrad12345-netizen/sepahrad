// کد شارژ: مدیر در سایت می‌سازد و امضا می‌کند، بازی فقط امضا را می‌سنجد
// حساب‌ها روی همین دستگاه‌اند، پس «یک بار مصرف» هم روی همین دستگاه سنجیده می‌شود
const PUB = 'BNBF2/vbhnL40KXOiHaj6RRh2Do7EtG9+LEsOEtI6q+gaAaTXKIt6l+SjXaCmz5G1Iwd8DCkJlIfYY+/7rBwHvo=', USED = 'neginshahr_codes';
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
import { active, api, token } from './online.js';
const WHY = { half: 'Code kamel nist. Kol-e code ro az site copy kon.', bad: 'In code dorost nist.', other: 'In code baraye ye hesab-e digast.', used: 'In code ghablan estefade shode.' };
export async function redeem(text, user) {
  if (active()) { const r = await api('redeem', { t: token(), code: text }).catch(() => ({})); return r.n ? { n: r.n } : { e: WHY[r.e] || 'Server javab nadad; dobare bezan.' }; } // خروجی: { n } یا { e: متن خطا }
  const m = /NG-([\w-]{104})/.exec(text.replace(/\s+/g, '')); if (!m) return { e: 'Code kamel nist. Kol-e code ro az site copy kon.' };
  const b = raw(m[1]), body = b.slice(0, 14), id = [...body].map(x => x.toString(16).padStart(2, '0')).join(''); let used; try { used = JSON.parse(localStorage.getItem(USED) || '[]'); } catch { return { e: 'Moroorgar ejaze zakhire nemide; code estefade nashod.' }; }
  const k = await crypto.subtle.importKey('raw', raw(PUB), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, b.slice(14), body)) return { e: 'In code dorost nist.' };
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user))); if (h.slice(0, 4).some((x, i) => x !== body[i])) return { e: 'In code baraye ye hesab-e digast.' };
  if (used.includes(id)) return { e: 'In code ghablan estefade shode.' }; try { localStorage.setItem(USED, JSON.stringify([...used, id])); } catch { return { e: 'Moroorgar ejaze zakhire nemide; code estefade nashod.' }; }
  return { n: new DataView(body.buffer).getUint32(4) * 1000 };
}
