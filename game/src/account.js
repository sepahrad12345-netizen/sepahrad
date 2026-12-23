// حساب‌های بازی. رمزها ذخیره نمی‌شوند؛ فقط هش نمک‌دارشان در همین مرورگر می‌ماند.
// بازی آفلاین است، پس این قفل در همین دستگاه معنی دارد؛ در نسخه‌ی آنلاین باید سرور تصمیم بگیرد.
import { SET, saveSet } from './ui.js';
const AK = 'neginshahr_acc', OLD = 'neginshahr2', SALT = 'f16570bd653b82ef12be607081f19c65', HASH = '5f98cfd5b21a8f8e49068304b1afb24b97ae47397789c5beb0db2708ebc4e96a', FA = '۰۱۲۳۴۵۶۷۸۹';
let cur = '', all = {}, vip = false; try { all = JSON.parse(localStorage.getItem(AK) || '{}'); } catch { /* ذخیره بسته است */ }
const put = () => { try { localStorage.setItem(AK, JSON.stringify(all)); return true; } catch { return false; } }, own = u => Object.hasOwn(all, u);
export const RICH = 999999999, isVip = () => vip, saveKey = () => cur && OLD + '_' + cur, last = () => SET.last || '', any = () => Object.keys(all).length > 0;
export const norm = u => u.trim().toLowerCase().replace(/[۰-۹]/g, d => FA.indexOf(d)), okUser = u => /^[a-z][a-z0-9._]{2,15}$/.test(u), taken = u => own(u) || /boss|admin|owner/.test(u);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hash(u, p, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(u + '\0' + p), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(salt.match(/../g), x => parseInt(x, 16)), iterations: 300000 }, k, 256));
}
const enter = u => { cur = u; const a = all[u]; SET.name = a.name; SET.age = a.age; SET.reg = a.reg; SET.no = a.no; SET.last = u; saveSet(); }, card = () => ({ reg: Date.now(), no: 1e7 + Math.random() * 9e7 | 0 });
export async function login(u, p) {
  if (own(u) && !all[u].vip) { if (await hash(u, p, all[u].salt) !== all[u].hash) return false; vip = false; enter(u); return true; }
  if (await hash(u, p, SALT) !== HASH) return false;
  if (!own(u)) { all[u] = { vip: 1, name: 'رییس نگین‌شهر', age: 0, ...card() }; put(); } vip = true; enter(u); return true;
}
export async function signup(u, p, name, age) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16))), first = !Object.values(all).some(a => !a.vip); all[u] = { salt, hash: await hash(u, p, salt), name, age, ...card() }; const ok = put();
  if (first) try { const s = localStorage.getItem(OLD); if (s) { localStorage.setItem(OLD + '_' + u, s); localStorage.removeItem(OLD); } } catch { /* ذخیره بسته است */ } // پیشرفت قبل از حساب‌دار شدن بازی
  vip = false; enter(u); return ok;
}
export const keepName = () => { if (own(cur)) { all[cur].name = SET.name; put(); } }, testUser = () => { cur = 'test'; };
