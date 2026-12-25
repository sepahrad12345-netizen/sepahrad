#!/bin/bash
# نصب کامل سرور نگین شهر روی اوبونتو. دوباره اجرا کردنش بی‌خطر است و چیزی را پاک نمی‌کند.
#   curl -fsSL https://sepahrad12345-netizen.github.io/sepahrad/server/install.sh | sudo bash -s -- example.ir
# بدون دامنه هم کار می‌کند: یک آدرس رایگان sslip.io از روی آی‌پی ساخته می‌شود.
set -Eeuo pipefail
trap 'printf "\n\033[1;31mNasb motevaghef shod (khat %s). Az in matn aks begir va befrest.\033[0m\n" "$LINENO" >&2' ERR
REPO=${REPO:-https://github.com/sepahrad12345-netizen/sepahrad.git}; BRANCH=${BRANCH:-claude/zen-dirac-69krtf}; DIR=/srv/sepahrad; NV=v22.24.0
step() { printf '\n\033[1;33m%s\033[0m\n' "$*"; }; die() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }
main() {
[ "$(id -u)" = 0 ] || die "Avalesh sudo bezar."
command -v apt-get >/dev/null || die "In server Ubuntu nist. Ubuntu 24.04 nasb kon."
D=${1:-}; D=${D#http*://}; D=${D%%/*}; D=${D,,}
[ -n "$D" ] || D=$(sed -n '1s/ *{.*//p' /etc/caddy/negin 2>/dev/null || true)
IP=$(curl -4fsS -m 8 https://api.ipify.org 2>/dev/null || true); [[ $IP =~ ^[0-9.]+$ ]] || IP=$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' || true)
[ -n "$D$IP" ] || die "IP-e server peyda nashod. Domain ro akhar-e dastoor benevis."
[ -n "$D" ] || D=${IP//./-}.sslip.io
[[ $D =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || die "Domain dorost nist: $D"
step "1/6  Barname-haye lazem"
export DEBIAN_FRONTEND=noninteractive; apt-get update -q; apt-get install -yq git curl ca-certificates xz-utils caddy
if ss -ltnpH '( sport = :80 or sport = :443 )' | grep -v caddy | grep -q .; then die "Ye barname-ye dige port 80 ya 443 ro gerefte (masalan apache ya nginx). Aval oon ro khamoosh kon."; fi
step "2/6  Node $NV"
if ! /opt/node/bin/node -v 2>/dev/null | grep -qx "$NV"; then
  case $(uname -m) in x86_64) A=x64 H=d97f6cf3dcda8aac8401ffc168b0e6b6debb387a10816752e40e4bc88de33fa2;; aarch64) A=arm64 H=2c80687029b236cb3db838be270e061391b6cee0bf32ac9aa303a3f15c405152;; *) die "In pardazande poshtibani nemishe.";; esac
  F=$(mktemp -d); ok=
  for U in "https://nodejs.org/dist" "https://registry.npmmirror.com/-/binary/node"; do
    if curl -fL --retry 2 -m 300 -o "$F/n.txz" "$U/$NV/node-$NV-linux-$A.tar.xz" && echo "$H  $F/n.txz" | sha256sum -c --quiet; then ok=1; break; fi
  done
  [ -n "$ok" ] || die "Node download nashod. Chand daghighe dige dobare bezan."
  rm -rf /opt/node.new; mkdir /opt/node.new; tar -xJf "$F/n.txz" -C /opt/node.new --strip-components=1 --no-same-owner; rm -rf /opt/node "$F"; mv /opt/node.new /opt/node
fi
step "3/6  Download-e bazi (chand daghighe)"
id negin >/dev/null 2>&1 || useradd -r -M -d /srv -s /usr/sbin/nologin negin
if [ ! -d $DIR/.git ]; then
  rm -rf $DIR.new; install -d -o negin -g negin $DIR.new; G() { runuser -u negin -- git -C $DIR.new "$@"; }
  G init -q; G remote add origin "$REPO"; G config core.sparseCheckout true; G sparse-checkout set game server
  for i in 1 2 3; do G fetch -q --depth 1 --filter=blob:none origin "$BRANCH" && G checkout -q -B live FETCH_HEAD && break; [ $i = 3 ] && die "Github javab nadad. Chand daghighe dige dobare bezan."; sleep 5; done
  mv $DIR.new $DIR
fi
step "4/6  Hafeze"
if [ "$(awk '/MemTotal/{print $2}' /proc/meminfo)" -lt 1900000 ] && ! swapon --show | grep -q .; then
  if fallocate -l 1G /swapfile 2>/dev/null && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile; then grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab; else rm -f /swapfile; fi
fi
step "5/6  Rah andazi"
install -m 644 $DIR/server/negin.service /etc/systemd/system/negin.service
cat > /etc/systemd/system/negin-update.service <<EOF
[Unit]
Description=Negin Shahr update
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/negin-update
EOF
cat > /etc/systemd/system/negin-update.timer <<EOF
[Unit]
Description=Negin Shahr update every 10 minutes
[Timer]
OnBootSec=5min
OnUnitActiveSec=10min
[Install]
WantedBy=timers.target
EOF
cat > /usr/local/sbin/negin-update <<EOF
#!/bin/bash
# نسخه‌ی تازه را می‌گیرد؛ اگر بالا نیامد خودش به نسخه‌ی قبلی برمی‌گردد
set -u; G() { runuser -u negin -- git -C $DIR "\$@"; }; up() { for i in \$(seq 20); do sleep 1; curl -fsS -m 3 http://127.0.0.1:8080/api/hello 2>/dev/null | grep -q negin && return 0; done; return 1; }
G fetch -q --depth 1 --filter=blob:none origin "$BRANCH" || exit 0
OLD=\$(G rev-parse HEAD); NEW=\$(G rev-parse FETCH_HEAD); [ "\$OLD" = "\$NEW" ] && exit 0; [ "\$(cat /var/lib/negin-bad 2>/dev/null)" = "\$NEW" ] && exit 0
G diff --quiet "\$OLD" "\$NEW" -- game server && exit 0
G reset -q --hard "\$NEW" || exit 1; systemctl restart negin
if up; then echo "updated \$NEW"; else echo "bad \$NEW, back to \$OLD"; echo "\$NEW" > /var/lib/negin-bad; G reset -q --hard "\$OLD"; systemctl restart negin; fi
EOF
chmod 755 /usr/local/sbin/negin-update
# آدرس‌های قبلی هم روشن می‌مانند تا لینک‌ها و برنامه‌ی نصب‌شده از کار نیفتند
O=$(sed -n 's/^\([a-z0-9.-]*\) {$/\1/p' /etc/caddy/negin 2>/dev/null || true); [ -z "$IP" ] || O="$O ${IP//./-}.sslip.io"
for d in $D $(printf '%s\n' $O | grep -vxF -- "$D" | sort -u || true); do printf '%s {\n\treverse_proxy 127.0.0.1:8080\n}\n' "$d"; done > /etc/caddy/negin.new; mv /etc/caddy/negin.new /etc/caddy/negin
# فقط Caddyfile پیش‌فرض خود اوبونتو جایگزین می‌شود؛ فایل دست‌نوشته می‌ماند و یک خط می‌گیرد
if ! grep -q '^import /etc/caddy/negin' /etc/caddy/Caddyfile 2>/dev/null; then if grep -v '^\s*#' /etc/caddy/Caddyfile 2>/dev/null | grep -q '/usr/share/caddy'; then cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.old; echo 'import /etc/caddy/negin' > /etc/caddy/Caddyfile; else echo 'import /etc/caddy/negin' >> /etc/caddy/Caddyfile; fi; fi
if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi
systemctl daemon-reload; systemctl enable -q negin negin-update.timer caddy; systemctl restart negin; systemctl start negin-update.timer; systemctl reload-or-restart caddy
step "6/6  Emtehan"
for i in $(seq 20); do curl -fsS -m 3 http://127.0.0.1:8080/api/hello 2>/dev/null | grep -q negin && break; [ "$i" = 20 ] && { journalctl -u negin -n 20 --no-pager || true; die "Server bala nayoomad. Az in matn aks begir va befrest."; }; sleep 1; done
R=$(getent ahostsv4 "$D" | awk 'NR==1{print $1}' || true)
if [ -z "$R" ]; then echo "Domain $D hanooz be jaei vasl nist. Tooye panel-e domain ye record A besaz: $IP"
elif [ -n "$IP" ] && [ "$R" != "$IP" ]; then echo "Domain $D alan be $R vasle, na $IP. Record A ro dorost kon."; fi
ok=; for i in $(seq 25); do curl -fsS -m 5 "https://$D/api/hello" 2>/dev/null | grep -q negin && { ok=1; break; }; sleep 2; done
if [ -n "$ok" ]; then printf '\n\033[1;32mTamoom shod.\033[0m\n'; else printf '\nServer rooshane, vali HTTPS hanooz amade nist. Bad az dorost shodan-e domain khodesh dorost mishe.\n'; fi
printf 'Site:   https://%s\nBazi:   https://%s/play\nPanel:  https://%s/panel\n' "$D" "$D" "$D"
}
main "$@"
