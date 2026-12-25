// شناسه‌ی نسخه برای به‌روز شدن خودکار گوشی‌ها. قبل از هر انتشار: node tools/stamp.mjs
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
process.chdir(path.join(path.dirname(process.argv[1]), '..')); const f = {}, add = p => { f[p] = createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0, 8); };
for (const e of fs.readdirSync('src').sort()) if (e.endsWith('.js')) add('src/' + e); add('play.html');
fs.writeFileSync('build.json', JSON.stringify({ id: createHash('md5').update(JSON.stringify(f)).digest('hex').slice(0, 10), f })); console.log('build', JSON.parse(fs.readFileSync('build.json')).id, Object.keys(f).length, 'files');

// فهرست همه‌ی فایل‌ها برای برنامه‌ی اندروید: هر فایلی که با سرور یکی باشد از خود گوشی خوانده می‌شود
const all = {}, walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const p = (d === '.' ? '' : d + '/') + e.name; if (e.isDirectory()) { if (!/^(tools|dl|\.)/.test(p)) walk(p); } else if (/\.(js|html|glb|webp|bin|woff2|wasm|mp3|png|txt|json)$/.test(p) && !/^(build|app\/files|app\/manifest)\.json$|(peugeot207|pars)\./.test(p)) all[p] = createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0, 8); } };
walk('.'); fs.writeFileSync('app/files.json', JSON.stringify(all));
