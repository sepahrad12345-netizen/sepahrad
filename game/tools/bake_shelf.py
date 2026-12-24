# رنگ لبه‌ها زیر جاهای شفاف پخش می‌شود تا دور جنس‌ها از دور سیاه نشود:  python3 tools/bake_shelf.py shelves.png assets/tex/shelves.webp
import sys; from PIL import Image, ImageFilter; import numpy as np
a = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype('float32'); out = a[..., :3].copy(); known = a[..., 3] > 5; blur = lambda m, r: np.array(Image.fromarray(m.astype('float32')).filter(ImageFilter.BoxBlur(r)))
for r in (2, 4, 8, 16, 40):
    m = blur(known * 1., r) if 0 else np.array(Image.fromarray((known * 255).astype('uint8')).filter(ImageFilter.BoxBlur(r))) / 255.
    c = np.array(Image.fromarray((out * known[..., None]).clip(0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(r))).astype('float32'); n = ~known & (m > .02); out[n] = c[n] / m[n][:, None]; known |= n
Image.fromarray(np.dstack([out, a[..., 3]]).clip(0, 255).astype('uint8'), 'RGBA').save(sys.argv[2], quality=88, exact=True, method=6)
