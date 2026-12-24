// شناسه‌ی نسخه برای به‌روز شدن خودکار گوشی‌ها. قبل از هر انتشار: node tools/stamp.mjs
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
process.chdir(path.join(path.dirname(process.argv[1]), '..')); const f = {}, add = p => { f[p] = createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0, 8); };
for (const e of fs.readdirSync('src').sort()) if (e.endsWith('.js')) add('src/' + e); add('play.html');
fs.writeFileSync('build.json', JSON.stringify({ id: createHash('md5').update(JSON.stringify(f)).digest('hex').slice(0, 10), f })); console.log('build', JSON.parse(fs.readFileSync('build.json')).id, Object.keys(f).length, 'files');
