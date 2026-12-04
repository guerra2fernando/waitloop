#!/usr/bin/env bash
# Cloud-init / first-boot setup for the Waitloop origin (Ubuntu 24.04 ARM).
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y --no-install-recommends \
  ca-certificates curl git jq unzip htop fail2ban

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

systemctl enable --now docker
usermod -aG docker ubuntu

# 2 GB swap keeps the Next.js build comfortable on a 1 GB micro instance.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
sysctl -w vm.swappiness=10
echo 'vm.swappiness=10' > /etc/sysctl.d/99-waitloop.conf

# Weekly cleanup so image layers do not fill a small disk.
cat > /etc/cron.weekly/waitloop-prune <<'CRON'
#!/bin/sh
docker system prune -af --volumes=false >/dev/null 2>&1 || true
CRON
chmod +x /etc/cron.weekly/waitloop-prune

mkdir -p /opt/waitloop
chown ubuntu:ubuntu /opt/waitloop

echo "waitloop bootstrap complete"
