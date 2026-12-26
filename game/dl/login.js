// ورود با حساب خود بازی؛ رمز هیچ‌جا نگه داشته نمی‌شود، فقط کلید ورودی که سرور می‌دهد
const $ = s => document.querySelector(s), TK = 'neginshahr_tok', BK = 'neginshahr_back', far = /github\.io$/.test(location.hostname), fa = n => Math.round(+n || 0).toLocaleString('fa');
const dig = s => s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), get = () => { try { return localStorage.getItem(TK); } catch { return null; } }, put = t => { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch { /* ذخیره بسته است */ } };
const api = async (k, o) => { const r = await fetch('/api/' + k, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(15000) }); return r.json(); };
const WHY = { wrong: 'نام کاربری یا رمز درست نیست.', slow: 'زیاد امتحان کردی. چند دقیقه‌ی دیگر دوباره بزن.', busy: 'سرور شلوغ است. چند ثانیه‌ی دیگر دوباره بزن.', taken: 'این نام کاربری گرفته شده. یکی دیگر بنویس.', bad: 'یکی از خانه‌ها درست نیست. دوباره نگاهشان کن.', ban: 'این حساب مسدود شده است.' };
let up = false, me = null;
const mode = v => { up = v; $('#l_in').setAttribute('aria-selected', !v); $('#l_up').setAttribute('aria-selected', v); $('#lx').hidden = !v; $('#lr').hidden = v; $('#ls b').textContent = v ? 'ساخت حساب' : 'ورود به حساب'; $('#lw').autocomplete = v ? 'new-password' : 'current-password'; fail(''); };
const fail = (t, id) => { $('#le').textContent = t; for (const i of document.querySelectorAll('#lf input')) i.setAttribute('aria-invalid', i.id === id); if (id) $('#' + id).focus(); };
const card = a => { me = a; const s = a.state || { money: 500000, lv: 1 }; $('#lo').hidden = true; $('#lc').hidden = false; $('#ch').textContent = 'سلام ' + a.name; $('#cl').textContent = fa(s.lv || 1); $('#cm2').textContent = fa(s.money) + ' تومان'; $('#cb2').textContent = fa(s.bank) + ' تومان'; $('#cr').textContent = fa(Object.keys(s.cars || {}).length); };
$('#l_in').onclick = () => mode(false); $('#l_up').onclick = () => mode(true);
$('.ey').onclick = e => { const b = e.currentTarget, on = $('#lw').type === 'password'; $('#lw').type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'پنهان' : 'نمایش'; };
$('#lf').onsubmit = async e => {
  e.preventDefault(); const u = dig($('#lu').value.trim().toLowerCase()), p = $('#lw').value, name = $('#ln2').value.trim(), age = +dig($('#la').value.trim());
  if (!/^[a-z][a-z0-9._]{2,15}$/.test(u)) return fail('نام کاربری باید با حرف انگلیسی شروع شود و ۳ تا ۱۶ حرف باشد.', 'lu');
  if (up ? p.length < 6 : !p) return fail(up ? 'رمز باید حداقل ۶ حرف باشد.' : 'رمزت را بنویس.', 'lw');
  if (up && !/^[\p{L}\u200c ]{4,26}$/u.test(name)) return fail('اسم باید ۴ تا ۲۶ حرف باشد، بدون عدد و علامت.', 'ln2');
  if (up && !(Number.isInteger(age) && age >= 7 && age <= 99)) return fail('سن باید بین ۷ تا ۹۹ باشد.', 'la');
  fail(''); const b = $('#ls'); b.disabled = true;
  try { const r = await api(up ? 'signup' : 'login', up ? { u, p, name, age } : { u, p }); if (r.t) { $('#lw').value = ''; put(r.vip ? null : r.t); card(r); } else fail(WHY[r.e] || 'سرور جواب نداد. دوباره امتحان کن.', r.e === 'wrong' ? 'lw' : r.e === 'taken' ? 'lu' : ''); }
  catch { fail('به سرور وصل نشد. اینترنت را بررسی کن و دوباره بزن.'); } finally { b.disabled = false; }
};
// بازی با این نشانه خودش وارد همین حساب می‌شود؛ مدیر باید رمز را داخل بازی هم بزند
$('#cg').onclick = () => { if (me && !me.vip) try { sessionStorage.setItem(BK, JSON.stringify({ u: me.u, t: Date.now() })); } catch { /* ذخیره بسته است */ } };
$('#cx').onclick = () => { put(null); me = null; $('#lc').hidden = true; $('#lo').hidden = false; mode(false); $('#lu').focus(); };
if (far) { $('#lo').hidden = true; $('#lz').hidden = false; $('#lg2').href = 'https://5-61-29-53.sslip.io/login.html'; }
else { const t = get(); if (t) api('resume', { t }).then(r => { if (r.t) card(r); else if (r.e === 'auth') put(null); }).catch(() => {}); }
