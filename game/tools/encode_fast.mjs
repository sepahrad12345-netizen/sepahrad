// خروجی bake_fast.py را به KTX2 (ETC1S) و دو بسته تبدیل می‌کند: boot (نصف اندازه، برای ورود سریع) و hi
// node tools/encode_fast.mjs <پوشه‌ی خام> <پوشه‌ی node_modules دارای ktx2-encoder> ؛ عکس‌ها با sharp یا پایتون خوانده می‌شوند
import fs from 'fs'; import path from 'path'; import { fork, execFileSync } from 'child_process'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const [, self, D, NM, PY = 'python3', part] = process.argv, OUT = path.join(path.dirname(self), '../assets/fast'), L = fs.readdirSync(D).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)).sort();
const Q = n => n.startsWith('city_02') ? [60, 20] : n.startsWith('props') ? [190, 60] : n.startsWith('strip') ? [200, 60] : /^t_|decal/.test(n) ? [170, 70] : [165, 40];
if (part === undefined) {
  fs.mkdirSync(D + '/k', { recursive: true }); await Promise.all([0, 1, 2, 3].map(i => new Promise((y, x) => fork(self, [D, NM, PY, i], { silent: true }).on('exit', c => c ? x(new Error('worker ' + c)) : y()))));
  const pack = (f, names, s) => { const h = {}, B = []; let o = 0; for (const n of names) { const b = fs.readFileSync(`${D}/k/${n}.${s}`), p = (4 - b.length % 4) % 4; h[n] = [o, b.length]; B.push(b, Buffer.alloc(p)); o += b.length + p; } let j = Buffer.from(JSON.stringify(h)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const u = Buffer.alloc(4); u.writeUInt32LE(j.length); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/${f}.bin`, Buffer.concat([u, j, ...B])); console.log(f, names.length, ((o + j.length) / 1e6).toFixed(2) + ' MB'); };
  pack('boot', L, 'lo'); pack('hi_city', L.filter(n => n.startsWith('city')), 'hi'); pack('hi_rest', L.filter(n => !n.startsWith('city')), 'hi');
} else {
  const { encodeToKTX2 } = await import(pathToFileURL(path.join(NM, 'ktx2-encoder/dist/node/index.js')));
  for (const [i, n] of L.entries()) if (i % 4 === +part) for (const [s, k] of [['hi', 1], ['lo', 2]]) { const kf = `${D}/k/${n}.${s}`; if (fs.existsSync(kf) && fs.statSync(kf).mtimeMs > fs.statSync(`${D}/${n}.png`).mtimeMs) continue;
    const b = execFileSync(PY, ['-I', '-c', `import sys,struct;from PIL import Image;m=Image.open(sys.argv[1]).convert('RGBA');k=int(sys.argv[2]);z=(m.width//k,m.height//k);m=m if k==1 else m.resize(z,Image.LANCZOS) if sys.argv[3]=='1' else Image.merge('RGBA',[b.resize(z,Image.LANCZOS) for b in m.split()]);sys.stdout.buffer.write(struct.pack('<II',*m.size)+m.tobytes())`, `${D}/${n}.png`, k, /^t_|decal/.test(n) ? 1 : 0], { maxBuffer: 1e9 }), w = b.readUInt32LE(0), h = b.readUInt32LE(4), data = new Uint8Array(b.subarray(8));
    fs.writeFileSync(`${D}/k/${n}.${s}`, await encodeToKTX2(data, { isUASTC: false, generateMipmap: true, qualityLevel: Q(n)[k - 1], compressionLevel: 2, isPerceptual: true, isSetKTX2SRGBTransferFunc: true, imageDecoder: async () => ({ data, width: w, height: h }) }));
  }
}
