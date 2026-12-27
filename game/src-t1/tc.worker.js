// باز کردن بافت‌های فشرده بیرون از نخ اصلی تا بازی گیر نکند
importScripts('../lib/basis/basis_transcoder.js');
let B, go; const ready = new Promise(y => { go = y; }).then(b => BASIS({ wasmBinary: b })).then(m => { m.initializeBasis(); B = m; });
importScripts('./tc.js');
onmessage = async e => { const { id, buf, fmt, wasm } = e.data; if (wasm) return go(wasm); try { await ready; const L = transcode(B, new Uint8Array(buf), fmt); postMessage({ id, L }, L.map(l => l.d.buffer)); } catch (x) { postMessage({ id, err: String(x && x.message || x) }); } };
ready.then(() => postMessage({ up: 1 }), x => postMessage({ dead: String(x) }));
