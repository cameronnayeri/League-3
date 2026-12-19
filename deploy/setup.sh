#!/bin/bash
# Run once, as root, on a new Ubuntu server:
#   curl -fsSL https://raw.githubusercontent.com/cameronnayeri/League-3/main/deploy/setup.sh | bash
# With your own domain:  ... | DOMAIN=play.example.com bash
# Safe to run again, for example to change the domain.
setup() {
  set -e; export DEBIAN_FRONTEND=noninteractive
  local repo="${REPO:-https://github.com/cameronnayeri/League-3}"
  export HOME="${HOME:-/root}"
  # a new server may still be updating itself, so wait for it and try a few times
  local i; for i in 1 2 3 4 5; do apt-get -o DPkg::Lock::Timeout=300 update -q && apt-get -o DPkg::Lock::Timeout=300 install -yq docker.io git curl && break; [ "$i" = 5 ] && { echo 'Ubuntu could not install Docker'; exit 1; }; sleep 15; done
  systemctl enable -q --now docker
  if [ ! -f /swapfile ]; then fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab || true; fi
  mkdir -p /opt/moba/branches /opt/moba/state /opt/moba/caddy
  local ip domain secure; ip="$(curl -fs4 --max-time 10 https://api.ipify.org || hostname -I | awk '{print $1}')"
  if [ -n "$DOMAIN" ]; then domain="$DOMAIN"; secure=1
  elif [ -f /opt/moba/config ]; then . /opt/moba/config; domain="$SITE"; secure="$SECURE"; repo="$REPO"
  else domain="${ip//./-}.sslip.io"; secure=0; fi
  printf 'REPO=%q\nSITE=%q\nSECURE=%q\n' "$repo" "$domain" "$secure" > /opt/moba/config
  if [ -d /opt/moba/tools ]; then git -C /opt/moba/tools fetch -q --depth 1 origin HEAD && git -C /opt/moba/tools reset -q --hard FETCH_HEAD; else git clone -q --depth 1 "$repo" /opt/moba/tools; fi
  printf '#!/bin/bash\nexec bash /opt/moba/tools/deploy/moba "$@"\n' > /usr/local/bin/moba; chmod +x /usr/local/bin/moba
  printf '[Unit]\nDescription=Bring every branch of the game up to date\nAfter=docker.service network-online.target\nWants=network-online.target\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/moba sync\nTimeoutStartSec=900\n' > /etc/systemd/system/moba.service
  printf '[Unit]\nDescription=Look for new commits\n[Timer]\nOnBootSec=20\nOnUnitInactiveSec=30\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/moba.timer
  docker rm -f moba >/dev/null 2>&1 || true   # from the first version of this setup
  moba sync; systemctl daemon-reload; systemctl enable -q --now moba.timer; moba status
}
setup
