// یک فایل KTX2 را به همه‌ی اندازه‌هایش (mip) باز می‌کند؛ هم در worker و هم در صفحه استفاده می‌شود
function transcode(B, u8, fmt) {
  const k = new B.KTX2File(u8), L = []; try {
    if (!k.isValid() || !k.startTranscoding()) throw new Error('ktx2'); const n = k.getLevels(); for (let l = 0; l < n; l++) { const i = k.getImageLevelInfo(l, 0, 0), d = new Uint8Array(k.getImageTranscodedSizeInBytes(l, 0, 0, fmt)); if (!k.transcodeImage(d, l, 0, 0, fmt, 0, -1, -1)) throw new Error('transcode'); L.push({ w: i.origWidth, h: i.origHeight, d }); } return L;
  } finally { k.close(); k.delete(); }
}
globalThis.transcode = transcode;
