#!/usr/bin/env python3
"""Real Persian voices for the people who work in the shops: assets/sfx/v/<role>.mp3 and src/speech.js.
Source: Multilingual Spoken Words Corpus (MLCommons, CC BY 4.0), cut from Mozilla Common Voice (CC0).
Every line is one sentence that one man really read; its words are put back together in their own order and time.
Usage: python3 build_voice.py <sel.json> <win2.json> <win2.bin> <out dir> <out js> [role ...]"""
import os
for k in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS'): os.environ[k] = '1'
import io, json, subprocess, sys
import numpy as np, soundfile as sf
from multiprocessing import Pool
from scipy.signal import butter, sosfiltfilt, stft, istft, resample_poly
SR = 48000
# نام کوتاه → جمله‌ی کامل، یا [جمله، شماره‌ی کلمه‌ها]
L = {
 'hi': [['سلام این الا است', 0, 1], ['سلام آقای محمدی', 0, 1], ['سلام مالی اینجاست', 0, 1], ['سلام چندلر بینگ هستم', 0, 1]], 'wel': ['خوش آمدید'], 'go': [['بفرمایید این نسخه شماست', 0, 1], ['بفرمایید غذاتون میل کنید', 0, 1], ['بفرمایید این صورتحساب شماست', 0, 1]],
 'bye': [['خداحافظ دوست من', 0, 1], ['ممنون بحرحال خداحافظ', 2, 3]], 'ofc': [['بله البته', 1, 2]], 'got': [['بله فهمیدم', 1, 2]], 'sorry': [['ببخشید شما را منتظر گذاشتم', 0, 1]], 'next': [['بعدی لطفا', 0, 1]], 'seat': [['لطفا بنشینید', 1, 2]], 'cant': [['متاسفم نمیتوانم', 1, 2]],
 'sign': [['اینجا را امضا کنید', (0, 2, 3)]], 'none': [['شما هیچ پولی در حسابتان ندارید', (0, 1, 2, 5)]], 'day': ['روز خوبی داشته باشی'], 'eve': ['عصر دلنشینی داشته باشی'], 'luck': ['موفق باشی'], 'thx': ['خیلی ممنون', 'سپاسگزارم', ['از کمک شما متشکرم', 3, 4], ['از صبر شما متشکرم', 3, 4]], 'np': ['خواهش میکنم', 'قابلی ندارد'], 'wait': ['لطفا صبر کنید'], 'now': ['همین الان'], 'ok': ['بسیار خوب', 'خیلی خوب'],
 'calm': ['آرام باشید', 'عصبی نباش'], 'poor': ['این کارت اعتبار ندارد', 'تراکنش تأیید نشده است'], 'nvm': ['عیبی ندارد', 'اشکال ندارد'], 'out': ['تمام شده است'], 'nice': ['شما خیلی مهربان هستید'], 'joke': ['فقط شوخی کردم'],
 'rain': ['باران شدیدی میبارد'], 'wind': ['هوا بادی است'], 'cold': ['بیرون کمی سرد است'], 'sun': ['امروز هوا خوب است', 'امروز آفتابی است'], 'busy': ['امشب خیلی شلوغ است'], 'jam': ['ترافیک سنگین است'],
 'bill': ['بفرمایید این صورتحساب شماست'], 'rec': ['این رسید شماست'], 'chg': ['این بقیه پول شما است'], 'cash': ['پول شماست'], 'grat': ['مبارک باشد'], 'you': ['این برای شماست'], 'good': ['قیمت خوبی است'], 'off': ['تخفیف خورده است'], 'pick': ['چیز خوبی انتخاب کردی'], 'top': ['فوق العاده است'], 'idea': ['فکر خوبی است'],
 'fake': ['این اسکناس تقلبی است'], 'sit': ['اینجا منتظر بمانید'], 'turn': ['نوبت توست'], 'atm': ['عابر بانک آنجا است'], 'must': ['این خیلی مهم است'],
 'fit': ['درست اندازه شماست'], 'nofit': ['این سایز شما نیست'], 'name': ['شما اسم زیبایی دارید'], 'big': ['خیلی بزرگ است'], 'short': ['خیلی کوتاه است'],
 'table': ['این میز شماست'], 'soon': ['غذای شما تقریبا آماده است'], 'lunch': ['ناهار آماده است'], 'brk': ['صبحانه آماده است'], 'eat': ['بفرمایید غذاتون میل کنید'], 'ord': ['این سفارش شما است'], 'hot': ['خیلی داغ است'], 'spicy': ['خیلی تند است'], 'yum': ['خوشمزه است'], 'home': ['خانه خودتان است'], 'smoke': ['سیگار کشیدن ممنوع'],
 'stand': ['اینجا بایستید'], 'still': ['تکان نخورید'], 'fine': ['شما باید جریمه بپردازید'], 'park': ['پارکینگ ممنوع'], 'care': ['مواظب باش'], 'come': ['بیا برویم'], 'crash': ['جلوتر تصادفی وجود دارد'],
 'bp': ['فشار خون شما بسیار بالا است'], 'temp': ['دمای بدن شما طبیعی است'], 'cut': ['زخم عمیق نیست'], 'mild': ['چیز جدی نیست'], 'well': ['امیدوارم زودتر بهتر شوی'], 'rx': ['بفرمایید این نسخه شماست'], 'blood': ['باید آزمایش خون بدهید'], 'worry': ['لطفا نگران نباش', 'ناراحت نباش'], 'bless': ['عافیت باشد'], 'eyes': ['چشمهایتان قرمز شده است'],
 'batt': ['باتری خالی شده است'], 'flat': ['پنچر شده است'], 'broke': ['ماشین خراب شده است'], 'junk': ['ارزش تعمیر ندارد'], 'nofix': ['متأسفم این تعمیر نمی شود'], 'gas': ['بنزینی است'], 'drive': ['بااحتیاط رانندگی کنید'],
 'taxi': ['تاکسی شما اینجا است'], 'hurry': ['زود باشین عجله کنید'], 'slow': ['چرا اینقدر طولش دادی'], 'fired': ['شما اخراج هستید'], 'easy': ['عجله نکنيد'], 'there': ['درست آنجا است'], 'near': ['نزدیک است'], 'write': ['لطفا بنویسید'], 'same': ['همان مثل همیشه'], 'mind': ['فراموش نکن'], 'right': ['پاسخ صحیح است'], 'room': ['اتاق خیلی گرم است'], 'bored': ['خسته کننده است'], 'all': ['همه وسایل شما اینجا هستند'], 'hon': ['باعث افتخار است'], 'night': ['خوب بخوابی'], 'fun': ['خوش بگذرد'],
 # مسافر و مشتری
 'late': ['دیرم شده است'],
 'rush': ['خیلی خوب اما باید عجله کنیم'],
 'fast': ['خیلی حرکت سریع بود'],
 'slowd': ['خیلی حرکت کند بود'],
 'tfc': ['ترافیک امروز وحشتناک بود'],
 'here': ['درست اینجا'],
 'rt': ['بپیچید راست'],
 'm200': ['دویست متر دیگر ادامه بدهید'],
 'm500': ['نیم کیلومتر دیگر ادامه بدهید'],
 'nfar': ['خیلی دور نیست'],
 'tired': ['بسیار خسته هستم'],
 'keep': ['بقیهاش برای خودتان'],
 'much': ['خیلی زیاد است'],
 'view': ['این منظره قشنگی هست'],
 'warm': ['اینجا خیلی گرم است'],
 'coming': ['باشه دارم میام بیرون'],
 'thx2': ['ممنون بابت همه کمکهات'],
 'glad': ['خوشحال شدم باهات صحبت کردم'],
 'sick': ['حالت تهوع دارم'],
 'dizzy': ['احساس سرگیجه دارم'],
 'knee': ['زانویم ضرب دیده است'],
 'loud': ['صدای موسیقی خیلی بلند است'],
 'music': ['موزیک عالی است'],
 'long': ['زمان طولانی منتظر بوده ایم'],
 'wkend': ['آخر هفته خوبی داشته باشی'],
 'seven': ['هفت صبح دنبالم بیایید'],
 'letout': ['لطفا بزارید بیام بیرون'],
 'closed': ['جاده بسته است'],
 'sea': ['دریا فوق العاده است'],
 'bright': ['اینجا بسیار آفتابی است'],
 'noprob': ['اصلا مشکلی نیست باشه'],
 'nosig': ['سیگنال ندارم'],
 'crowd': ['خیلی سرم شلوغ بوده است'],
 'min15': ['فاصله پانزده دقیقه طول خواهد کشید'],
 'min20': ['تقریبا بیست دقیقه طول خواهد کشید'],
 'unfair': ['این قیمت منطقی نیست'],
 'nostart': ['ماشینم روشن نمی شود'],
 'noise': ['دوباره همون صدای عجیبه'],
 'brk2': ['این شکسته است'],
 'heater': ['بخاری کار نمی کند'],
 'bolt': ['پیچ تنظیم خراب شده است'],
 'lockb': ['قفل خراب است'],
 'worse': ['مثل اینکه خرابترش کردم'],
 'gasb': ['گاز خراب است'],
 'winb': ['پنجره باز نمی شود'],
 'nowar': ['تعمیرات شامل ضمانت نمی شود'],
 'dear': ['خوب است اما کمی گران است'],
 'wow': [['وای شام عالی بود مرسی', (0, 2, 3, 4)]],
 'early': ['خیلی زود است'],
 'noapp': ['هیچ اشتها ندارم'],
 'wrong': [['شماره فروشگاه اشتباهیه', (0, 2)]],
 'yes': [['بله بله ادامه بدید', 0, 2]],
 'fwd': ['نزدیک جلو'],
 'bwd': ['نزدیک عقب'],
 'stopw': ['توقف راه نروید'],
 'over': ['شما باید هزینه اضافه بار بپردازید'],
 'heavy': ['شما بار دستی بسیار زیادی دارید'],
 'oops': ['اوه ببخشید حواسم نبود'],
 'vthx': ['ببین خیلی ازت ممنونم'],
 'bother': ['ممنون مزاحم تون شدیم'],
 'again': ['منتظر دیدن دوباره شما هستم'],
 'noneed': ['واقعا لازم نیست'],
 'nofault': ['عیبی نداره مشکلی نیست'],
 'mustgo': ['باید بروم'],
 'sure': [['بله مطمئن باشید هستم', 0, 3]],
 'never': ['اصلا مهم نیست'],
 'hail': ['بیا برای تاکسی دست تکان دهیم'],
}
COM = 'hi wel go bye day eve luck thx np wait ok ofc got sorry calm none nvm rain wind cold sun busy joke'.split()
# هر مسئول: صدای چه کسی، و جمله‌های ویژه‌ی کار خودش
PASS = 'late rush fast slowd tfc here rt m200 m500 nfar tired keep much view warm coming thx2 glad sick dizzy knee loud music long wkend seven letout closed sea bright noprob nosig crowd min15 min20 unfair nostart noise brk2 heater bolt lockb worse gasb winb nowar dear wow early noapp wrong yes fwd bwd stopw over heavy oops vthx bother again noneed nofault mustgo sure never hail hurry slow near care drive easy jam come nice sit atm taxi broke batt flat off good fun mind bless hot ord'
ROLES = {
 'pa': (2896, PASS), 'pb': (1055, PASS), 'pc': (2645, PASS), 'pd': (6, PASS),
 'bank': (345, 'sit seat next sign turn atm fake rec cash must poor write'), 'dealer': (2981, 'grat good off top easy drive idea pick hon seat sign'), 'market': (2645, 'bill rec chg good off pick out you same'), 'rest': (2911, 'table seat soon lunch eat ord hot spicy yum home smoke bill'),
 'cafe': (1637, 'brk ord hot yum home table bill soon'), 'pizza': (2199, 'soon ord hot spicy eat yum bill'), 'clothes': (2896, 'fit nofit big short grat good off pick top name'), 'drug': (1055, 'rx mild worry well bless bill'), 'barber': (6, 'turn short grat top sit easy seat next'),
 'gym': (2896, 'top luck easy hon bored right'), 'police': (2981, 'stand still fine park care come crash write worry'), 'doctor': (2911, 'bp temp cut mild well rx blood worry bless eyes easy next seat'), 'hall': (345, 'write must turn sit grat right mind sign next'), 'boss': (1637, 'hurry slow fired now come mind right taxi jam near'),
 'garage': (2645, 'batt flat broke junk nofix easy drive grat now'), 'gas': (2199, 'gas flat drive easy jam near'), 'bike': (6, 'drive care grat easy fun'), 'kebab': (2896, 'lunch eat ord hot spicy yum bill soon home'),
}
def words(D, by, w0, pick=None):
    c, W = w0; out = []; n = {}
    for q, (a, b, t) in enumerate(W):
        n[t] = n.get(t, 0) + 1
        if pick is not None and q not in pick: continue
        e = by.get((c, t, n[t])) or by.get((c, t, 1))
        if not e: return None
        x, r = sf.read(io.BytesIO(bytes(D[e[0]:e[0] + e[1]])), dtype='float32'); x = x if x.ndim == 1 else x[:, 0]; x = np.pad(x, (0, max(0, SR - len(x)))) if r == SR else resample_poly(x, SR, r); d = b - a; i = int(round((.5 - d / 2) * SR)); out.append((a, b, x, i, int(round(d * SR))) + ((1,) if pick is not None and q and q - 1 not in pick else ()))
    return out
HP = butter(3, 75, 'hp', fs=SR, output='sos')
def join(P):
    # کلمه‌ها در اصل پشت سر هم بوده‌اند و سر و ته هر تکه حدود ۱۹ میلی‌ثانیه محو شده؛ محوِ آخرِ یکی دقیقاً روی محوِ اولِ بعدی می‌افتد و موج‌ها هم‌فاز می‌شوند
    y = None; ov = 912
    for k, (a, b, x, i, m, *_) in enumerate(P):
        x = sosfiltfilt(HP, x.astype(float)); e = np.sqrt(np.convolve(x ** 2, np.ones(48) / 48, 'same') + 1e-14); mid = np.median(e[i + 1000:i + m - 1000]) if m > 3000 else e.max(); q = np.where(e > mid * .03)[0]; q = q[(q > i - 900) & (q < i + m + 900)]; g = x[q[0]:q[-1] + 1]
        if y is None: y = g; continue
        gap = a - P[k - 1][1] if len(P[k]) < 6 else 0
        if gap > .03: y = np.concatenate([y, np.zeros(int(min(gap, .28) * SR))]); y = np.concatenate([y, g]); continue
        n = min(ov, len(g) - 300, len(y) - 300); r = y[-n - 480:]; h = g[:n]; c = np.correlate(r, h, 'valid'); w = np.sqrt(np.convolve(r ** 2, np.ones(n), 'valid') + 1e-9); c = c / w; at = len(y) - n - 480 + int(np.argmax(c[:721])); z = np.zeros(max(len(y), at + len(g))); z[:len(y)] = y; z[at:at + len(g)] += g; y = z
    return y
def clean(y, noise):
    # نویز زمینه‌ی همان ضبط کم می‌شود؛ بعد بم، وضوح و فشرده‌سازی ملایم
    f, t, Z = stft(y, SR, nperseg=1536, noverlap=1152); M = np.abs(Z); G = np.clip(1 - (noise[:, None] * 1.9 / np.maximum(M, 1e-9)) ** 1.5, .09, 1); k = np.ones(5) / 5; G = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, G); G = np.maximum(G, np.roll(G, 1, 1) * .72)
    p = np.percentile(M, 25, axis=1); r = np.array([p[i] / (np.median(np.concatenate([p[max(0, i - 14):max(0, i - 2)], p[i + 3:i + 15]])) + 1e-9) if 24 < i < 480 else 0 for i in range(len(p))]) # سوت ثابت میکروفون
    for i in np.where(r > 4)[0]: G[i - 1:i + 2] = np.minimum(G[i - 1:i + 2], .5 / r[i])
    lo = 1 + .55 / (1 + (f / 190) ** 4) * (f > 60); hi = 1 + .5 / (1 + (2600 / np.maximum(f, 1)) ** 2); cutl = 1 / np.sqrt(1 + (72 / np.maximum(f, 1)) ** 8); mud = 1 - .16 * np.exp(-((np.log2(np.maximum(f, 1) / 420)) / .5) ** 2); de = 1 / np.sqrt(1 + (f / 11500) ** 8)
    _, y = istft(Z * G * (lo * hi * cutl * mud * de)[:, None], SR, nperseg=1536, noverlap=1152); return y
def level(y):
    n = int(.012 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same') + 1e-9); a = np.exp(-1 / (.09 * SR)); p = np.percentile(e, 92); g = np.minimum(1.9, (p / np.maximum(e, p * .12)) ** .34); k = int(.02 * SR); g = np.convolve(g, np.ones(k) / k, 'same'); y = y * g; r = np.sqrt((y[np.abs(y) > np.abs(y).max() * .04] ** 2).mean()); y = y / r * .155; return np.tanh(y * 1.15) / 1.15
def room(y): # بازتاب خیلی کم دیوار و پیشخوان، تا صدا خشک و استودیویی نباشد
    out = np.concatenate([y, np.zeros(int(.16 * SR))]); rng = np.random.default_rng(7); n = int(.15 * SR); t = np.arange(n) / SR; ir = rng.normal(size=n) * np.exp(-t / .034) * (t > .006); ir = np.convolve(ir, np.ones(9) / 9, 'same'); ir /= np.sqrt((ir ** 2).sum()); w = np.fft.irfft(np.fft.rfft(out, 2 ** 18) * np.fft.rfft(ir, 2 ** 18))[:len(out)] if len(out) < 2 ** 18 else out * 0; return out + .115 * w
def load():
    sel, win, bin_ = sys.argv[1:4]; S = json.load(open(sel)); D = np.memmap(bin_, dtype=np.uint8, mode='r'); by = {(c, w, k): (p, n) for c, w, k, p, n in json.load(open(win))}; return D, by, {(s, t): (int(c), w) for c, (s, t, w) in S.items()}
def prof(D, by, T, s): # نویز زمینه‌ی ضبط همین مرد
    m = []
    for (q, t), w in T.items():
        P = words(D, by, w) if q == s else None
        if P: m.append(np.abs(stft(join(P), SR, nperseg=1536, noverlap=1152)[2]))
    M = np.concatenate(m, 1); e = M[8:220].sum(0); quiet = M[:, (e > 1e-4) & (e < np.percentile(e[e > 1e-4], 7))]; return np.median(quiet, 1) if quiet.shape[1] > 8 else M.min(1)
def one(role):
    OUT = sys.argv[4]; D, by, T = load(); spk, extra = ROLES[role]; nz = prof(D, by, T, spk); pos = int(.05 * SR); out = [np.zeros(pos)]; I = {}
    for k in dict.fromkeys(COM + extra.split()):
        for vi, v in enumerate(L[k]):
            t, pick = (v, None) if isinstance(v, str) else (v[0], v[1] if len(v) == 2 else range(v[1], v[2])); w = T.get((spk, t)); P = w and words(D, by, w, pick)
            if not P: continue
            y = clean(join(P), nz); y = level(y); f = int(.045 * SR); y[-f:] *= np.linspace(1, 0, f); y[:120] *= np.linspace(0, 1, 120); y = np.clip(room(y), -.97, .97); m = SR // 25; q = len(y) // m; e = np.sqrt((y[:q * m].reshape(q, m) ** 2).mean(1)); e = np.minimum(9, np.round(e / .26 * 9)).astype(int)
            I.setdefault(k, []).append([round(pos / SR, 3), round(len(y) / SR, 3), ''.join(map(str, e)), vi]); gap = np.zeros(int(.09 * SR)); out += [y, gap]; pos += len(y) + len(gap)
    raw = np.concatenate(out).astype(np.float32); os.makedirs(OUT, exist_ok=True); p = f'{OUT}/{role}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '56k', p], input=raw.tobytes(), check=True); print(role, spk, f'{pos / SR:.1f}s', f'{os.path.getsize(p) // 1024}KB', 'lines', sum(map(len, I.values())), 'missing', [k for k in dict.fromkeys(COM + extra.split()) if k not in I], flush=True); return role, I
def main():
    with Pool(4) as p: J = dict(p.map(one, list(sys.argv[6:] or ROLES), chunksize=1))
    if len(sys.argv) < 7: open(sys.argv[5], 'w').write('// حرف‌های مسئول مکان‌ها: جای هر جمله در assets/sfx/v/<نقش>.mp3، بلندی صدا برای تکان لب، شماره‌ی شکل جمله (ساخت: tools/build_voice.py)\nexport const SPEECH = ' + json.dumps(J, separators=(',', ':')) + ';\n')
if __name__ == '__main__': main()
