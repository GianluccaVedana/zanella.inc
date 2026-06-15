#!/bin/bash
# =============================================================
# Deploy zanella.inc — execute como root no servidor
# =============================================================
set -e

APP_DIR="/var/www/zanella"
DOMAIN="zanellainc.crescerassessoriapb.com"
DB_NAME="zanella_inc"
DB_USER="zanella_user"
DB_PASS="Zanella@2026!"   # troque se quiser
JWT_SECRET="$(openssl rand -hex 32)"

echo "=========================================="
echo " 1/7 — Atualizando sistema"
echo "=========================================="
apt-get update -y && apt-get upgrade -y

echo "=========================================="
echo " 2/7 — Instalando Node.js 20 LTS"
echo "=========================================="
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
node -v && npm -v

echo "=========================================="
echo " 3/7 — Instalando MySQL"
echo "=========================================="
apt-get install -y mysql-server
systemctl enable mysql && systemctl start mysql

# Criar banco e usuário
mysql -u root <<SQL
CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
SQL
echo "Banco criado: ${DB_NAME} / usuário: ${DB_USER}"

echo "=========================================="
echo " 4/7 — Instalando Nginx e PM2"
echo "=========================================="
apt-get install -y nginx certbot python3-certbot-nginx
npm install -g pm2

echo "=========================================="
echo " 5/7 — Clonando/atualizando repositório"
echo "=========================================="
if [ -d "$APP_DIR" ]; then
  cd "$APP_DIR" && git pull
else
  git clone https://github.com/GianluccaVedana/zanella.inc.git "$APP_DIR"
  cd "$APP_DIR"
  git checkout codespace-work
fi

cd "$APP_DIR"

# Criar .env.local
cat > .env.local <<ENV
DB_HOST=localhost
DB_PORT=3306
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASS}
DB_NAME=${DB_NAME}
JWT_SECRET=${JWT_SECRET}
NODE_ENV=production
ENV

echo "Arquivo .env.local criado."

echo "=========================================="
echo " 6/7 — Instalando dependências e build"
echo "=========================================="
npm install
node scripts/migrate-to-db.mjs
npm run build

echo "=========================================="
echo " 7/7 — Configurando PM2 e Nginx"
echo "=========================================="

# PM2
pm2 delete zanella 2>/dev/null || true
pm2 start npm --name zanella -- start -- -p 3000
pm2 save
pm2 startup systemd -u root --hp /root | tail -1 | bash

# Nginx
cat > /etc/nginx/sites-available/zanella <<NGINX
server {
    listen 80;
    server_name ${DOMAIN};

    location / {
        proxy_pass         http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade \$http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_cache_bypass \$http_upgrade;
        client_max_body_size 50M;
    }
}
NGINX

ln -sf /etc/nginx/sites-available/zanella /etc/nginx/sites-enabled/zanella
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "=========================================="
echo " SSL — Let's Encrypt"
echo "=========================================="
certbot --nginx -d ${DOMAIN} --non-interactive --agree-tos -m gianlucca_vedana@hotmail.com

echo ""
echo "=========================================="
echo " Deploy concluido!"
echo " Acesse: https://${DOMAIN}"
echo " Senha DB: ${DB_PASS}"
echo " JWT Secret: ${JWT_SECRET}"
echo "=========================================="
