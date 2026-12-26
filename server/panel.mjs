// پنل رئیس: وضعیت سرور، بازیکن‌ها، رمز تازه، پشتیبان. فقط با حساب رئیس باز می‌شود و جدا از ورود بازی است.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto';
const CARS = /^(peugeot207|pars)(\.(near|mid|lod))?\.glb$/, SEEN = 12 * 36e5;
export function makePanel(X) {
  const { db, ROOT, HERE, BK, MAX, Q, START, byUser, now } = X, T = new Map(), carDir = path.join(ROOT, 'assets/models/cars'), t0 = now();
  const D = { n: db.prepare('SELECT count(*) n, coalesce(sum(reg>?),0) d FROM acc WHERE vip=0'), find: db.prepare("SELECT * FROM acc WHERE u LIKE ? ESCAPE '!' OR name LIKE ? ESCAPE '!' ORDER BY at DESC LIMIT 40"), pass: db.prepare('UPDATE acc SET salt=?,hash=? WHERE u=?'), state: db.prepare('UPDATE acc SET state=?,rev=rev+1 WHERE u=?'), mine: db.prepare('SELECT at,k,v FROM log WHERE u=? ORDER BY at DESC LIMIT 25'), all: db.prepare('SELECT at,u,k,v FROM log ORDER BY at DESC LIMIT 60') };
  const parse = a => { try { return a.state ? JSON.parse(a.state) : START; } catch { return START; } }, row = a => { const s = parse(a); return { u: a.u, name: a.name, age: a.age, reg: a.reg, at: a.at, vip: a.vip, ban: a.ban > now() ? a.ban : 0, on: !!byUser(a.u), money: Math.round(s.money || 0), bank: Math.round(s.bank || 0), lv: s.lv || 1, cars: Object.keys(s.cars || {}).length, homes: (s.homes || []).length }; };
  const who = q => { const t = q.headers['x-panel'], e = typeof t === 'string' && t.length === 48 && T.get(X.sha(t)); return e && e > now(); };
  // حساب باز را می‌بندد تا گوشی بازیکن نسخه‌ی قدیمی را رویش ننویسد
  const shut = (u, code) => { Q.drop.run(u); byUser(u)?.ws.close(code); }, pick = u => { const a = typeof u === 'string' && Q.acc.get(u); return a && !a.vip ? a : null; };
  const backups = () => { try { return fs.readdirSync(BK).filter(n => /^negin-\d{4}-\d\d-\d\d\.db$/.test(n)).sort().reverse(); } catch { return []; } };
  const API = {
    stat() { const n = D.n.get(now() - 864e5), d = fs.statfsSync(HERE); let build = '', upd = 0; try { build = JSON.parse(fs.readFileSync(path.join(ROOT, 'build.json'), 'utf8')).id || ''; upd = fs.statSync(path.join(ROOT, 'build.json')).mtimeMs; } catch { /* */ }
      const mem = fs.existsSync('/proc/meminfo') ? +/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))?.[1] * 1024 : os.freemem();
      return { max: MAX, accs: n.n, fresh: n.d, up: now() - t0, mem: [os.totalmem() - mem, os.totalmem()], disk: [(d.blocks - d.bavail) * d.bsize, d.blocks * d.bsize], load: os.loadavg()[0] / os.cpus().length, net: X.traffic(), build: String(build), upd, cars: ['peugeot207', 'pars'].every(c => fs.existsSync(path.join(carDir, c + '.glb'))), bk: backups()[0]?.slice(6, 16) || '', on: [...X.C().values()].map(c => ({ u: c.u, name: c.acc.name, lv: c.acc.lv, at: c.at, vip: c.acc.vip })) }; },
    find({ q }) { const s = '%' + String(q || '').trim().slice(0, 30).replace(/[!%_]/g, '!$&') + '%'; return { L: D.find.all(s, s).map(row) }; },
    one({ u }) { const a = typeof u === 'string' && Q.acc.get(u); return a ? { a: row(a), L: D.mine.all(u), org: X.org.of(u) } : { e: 'none' }; },
    orgs() { return { L: X.org.list() }; },
    lead({ u, o }) { return pick(u) ? X.org.setLead(o, u, 'panel') : { e: 'none' }; },
    unorg({ u }) { return X.org.drop(u, 'panel'); },
    logs() { return { L: D.all.all() }; },
    async reset({ u }) { const a = pick(u); if (!a) return { e: 'none' }; const p = Array.from(crypto.randomBytes(8), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''), salt = crypto.randomBytes(16).toString('hex'), h = (await X.heavy(() => X.scrypt(p, Buffer.from(salt, 'hex'), 32))).toString('hex'); D.pass.run(salt, h, u); shut(u, 4005); X.note(u, 'reset', 'panel'); return { p }; },
    ban({ u, d }) { if (!pick(u) || !Number.isInteger(d) || d < 0 || d > 3650) return { e: 'none' }; Q.ban.run(d ? now() + d * 864e5 : 0, u); if (d) byUser(u)?.ws.close(4003); X.note(u, 'ban', d + ' day'); return { ok: 1 }; },
    give({ u, n }) { const a = pick(u); if (!a || !Number.isInteger(n) || Math.abs(n) > 1e10 || !n) return { e: 'none' }; if (byUser(u)) return { e: 'on' }; const s = { ...parse(a) }; s.money = Math.max(0, Math.round(s.money || 0) + n); Q.drop.run(u); D.state.run(JSON.stringify(s), u); X.note(u, 'give', n); return { money: s.money }; },
    out(_, q) { T.delete(X.sha(q.headers['x-panel'])); return { ok: 1 }; },
  };
  const raw = (q, max) => new Promise((ok, no) => { const L = []; let n = 0; q.on('data', d => { if ((n += d.length) > max) { no({ s: 413, e: 'big' }); q.destroy(); } else L.push(d); }); q.on('end', () => ok(Buffer.concat(L))); q.on('error', no); });
  // بسته‌ی ماشین‌ها: چهار بایت طول فهرست، فهرست، بعد فایل‌ها پشت سر هم
  async function cars(q) { const b = await raw(q, 12e6); let L; try { const n = b.readUInt32LE(0); if (n > 4000) throw 0; L = JSON.parse(b.subarray(4, 4 + n)); let i = 4 + n; L = L.map(([f, s]) => { const d = b.subarray(i, i += s); if (!CARS.test(f) || d.length !== s || d.toString('latin1', 0, 4) !== 'glTF') throw 0; return [f, d]; }); if (!L.length || i !== b.length) throw 0; } catch { return { e: 'file' }; } for (const [f, d] of L) { const p = path.join(carDir, f); fs.writeFileSync(p + '.tmp', d); fs.renameSync(p + '.tmp', p); } X.note('panel', 'cars', L.length); return { n: L.length }; }
  function dump(r) { const f = path.join(BK, 'now-' + crypto.randomBytes(4).toString('hex') + '.tmp'); fs.mkdirSync(BK, { recursive: true, mode: 0o700 }); db.prepare('VACUUM INTO ?').run(f); const b = fs.readFileSync(f); fs.rmSync(f); X.note('panel', 'backup', b.length); r.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'content-length': b.length }); r.end(b); }
  return async (q, r, p) => {
    if (p === '/panel') { const b = fs.readFileSync(path.join(HERE, 'panel.html')); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'", 'content-length': b.length }); return r.end(b); }
    const k = p.slice(11), ip = X.ipOf(q); if (q.method !== 'POST') return X.end(r, 404); if (q.headers.origin && new URL(q.headers.origin).host !== q.headers.host) return X.end(r, 403);
    if (k === 'login') { const { u, p: w } = await X.body(q); if (typeof u !== 'string' || typeof w !== 'string' || u.length > 20 || w.length > 100) return X.end(r, 200, { e: 'wrong' }); if (!X.rate('pan' + ip, 10, 6e5)) return X.end(r, 200, { e: 'slow' }); if (!await X.heavy(() => X.boss(u, w))) { X.note('panel', 'wrong', ip); return X.end(r, 200, { e: 'wrong' }); } for (const [x, e] of T) if (e < now()) T.delete(x); const t = crypto.randomBytes(24).toString('hex'); T.set(X.sha(t), now() + SEEN); X.note('panel', 'login', ip); return X.end(r, 200, { t }); }
    if (!who(q)) return X.end(r, 401, { e: 'auth' }); if (k === 'cars') return X.end(r, 200, await cars(q)); if (k === 'dump') return dump(r); if (!Object.hasOwn(API, k)) return X.end(r, 404); X.end(r, 200, await API[k](await X.body(q), q));
  };
}
