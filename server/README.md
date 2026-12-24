<div dir="rtl">

# سرور نگین‌شهر

این پوشه بازی را از روی یک سرور اجرا می‌کند. وقتی بازی از این سرور باز شود، حساب، پول، ماشین‌ها و لول هر بازیکن روی سرور ذخیره می‌شود و صدای بازیکن‌ها هم از همین‌جا رد و بدل می‌شود. اگر بازی از جای دیگری باز شود (مثلاً گیت‌هاب)، مثل قبل کار می‌کند: حساب روی خود گوشی می‌ماند و صدا ندارد.

## چه چیزی لازم است

- یک سرور مجازی (VPS) با اوبونتو ۲۴.۰۴، حداقل ۱ هسته و ۱ گیگابایت رم
- یک دامنه که رکورد A آن به آی‌پی سرور اشاره کند. مرورگر فقط روی HTTPS اجازه‌ی میکروفون می‌دهد و HTTPS دامنه می‌خواهد.

## نصب

</div>

```bash
# Node 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs git caddy

# بازی
sudo useradd -r -m -d /srv negin 2>/dev/null; sudo mkdir -p /srv && sudo chown negin /srv
sudo -u negin git clone --depth 1 -b claude/zen-dirac-69krtf https://github.com/sepahrad12345-netizen/sepahrad.git /srv/sepahrad
cd /srv/sepahrad/server && sudo -u negin npm ci --omit=dev

# اجرای همیشگی
sudo cp negin.service /etc/systemd/system/ && sudo systemctl enable --now negin

# دامنه و HTTPS: اول example.ir را در فایل عوض کن
sudo nano Caddyfile
sudo cp Caddyfile /etc/caddy/Caddyfile && sudo systemctl reload caddy
```

<div dir="rtl">

بعد `https://دامنه/api/hello` را باز کن. اگر `"negin":1` دیدی، سرور کار می‌کند و بازی روی `https://دامنه` باز می‌شود.

## کارهای روزمره

| کار | دستور |
|---|---|
| دیدن وضعیت و خطاها | `journalctl -u negin -n 50` |
| به‌روز کردن بازی | `cd /srv/sepahrad && sudo -u negin git pull && sudo systemctl restart negin` |
| عوض کردن سقف بازیکن | عدد `MAX` در `/etc/systemd/system/negin.service`، بعد `sudo systemctl daemon-reload && sudo systemctl restart negin` |

## پشتیبان

هر روز یک نسخه در `server/backup/` ساخته می‌شود و ۱۴ نسخه‌ی آخر می‌ماند. این نسخه‌ها روی همان سرورند؛ هر چند وقت یک‌بار یکی را روی کامپیوتر خودت کپی کن. برای برگرداندن:

</div>

```bash
sudo systemctl stop negin
cd /srv/sepahrad/server
sudo -u negin rm -f negin.db-wal negin.db-shm
sudo -u negin cp backup/negin-2026-01-01.db negin.db
sudo systemctl start negin
```

<div dir="rtl">

## نکته‌ها

- حساب‌هایی که قبلاً روی گوشی ساخته شده‌اند به سرور منتقل نمی‌شوند؛ همه یک‌بار از نو ثبت‌نام می‌کنند.
- مدل پژو ۲۰۷ و پارس در گیت‌هاب نیستند و باید جدا در `game/assets/models/cars/` کپی شوند.

</div>
