# Beat Loop 部署流程

非 Docker 部署：`client/dist` 和 `admin/dist` 由 Nginx 托管，后端用 PM2 运行 `server/dist/index.js`，数据库使用 MySQL。

## 1. 环境准备

```bash
sudo apt update
sudo apt install -y nginx mysql-server git curl build-essential

curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm i -g pm2
```

项目目录示例：

```bash
/var/www/beat-inspiration
```

## 2. 获取代码

```bash
cd /var/www
sudo git clone 你的仓库地址 beat-inspiration
sudo chown -R $USER:$USER /var/www/beat-inspiration
cd /var/www/beat-inspiration
npm install
```

## 3. 初始化数据库

```bash
sudo mysql
```

```sql
CREATE DATABASE beat_inspiration CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'beat_user'@'localhost' IDENTIFIED BY '';
GRANT ALL PRIVILEGES ON beat_inspiration.* TO 'beat_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

如果有初始化 SQL：

```bash
mysql -u beat_user -p beat_inspiration < sql/beat_inspiration.sql
```

## 4. 配置后端环境变量

创建：

```bash
nano server/.env.production
```

示例：

```env
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://你的域名

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=beat_user
DB_PASSWORD=请替换为强密码
DB_NAME=beat_inspiration

JWT_SECRET=请替换为长随机字符串
ADMIN_KEY=请替换为后台管理密钥
DEBUG_SAVE_PROMPTS=false

SMTP_HOST=
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

## 5. 构建

服务器构建：

```bash
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
```

低配服务器也可以本地构建后上传：

```text
server/dist
client/dist
admin/dist
server/public
server/.env.production
package.json
package-lock.json
server/package.json
```

服务器只运行生产依赖时：

```bash
npm install --omit=dev
```

## 6. 启动后端

```bash
NODE_ENV=production pm2 start server/dist/index.js \
  --name beat-server \
  --interpreter node \
  --node-args="--import ./server/dist/preload.js"
pm2 save
pm2 startup
```

检查：

```bash
pm2 status
pm2 logs beat-server
NODE_ENV=production node --import ./server/dist/preload.js -p "process.env.DB_USER"
curl http://127.0.0.1:3001/api/health
```

## 7. 配置 Nginx

创建配置：

```bash
sudo nano /etc/nginx/sites-available/beat-inspiration
```

示例：

```nginx
server {
    listen 80;
    server_name 你的域名;

    client_max_body_size 20m;

    root /var/www/beat-inspiration/client/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location = /admin {
        return 301 /admin/;
    }

    location /admin/ {
        alias /var/www/beat-inspiration/admin/dist/;
        try_files $uri $uri/ /admin/index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3001/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 180s;
        proxy_send_timeout 180s;
    }

    location /samples/ {
        proxy_pass http://127.0.0.1:3001/samples/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

启用：

```bash
sudo ln -s /etc/nginx/sites-available/beat-inspiration /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

如果默认站点冲突：

```bash
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

## 8. 配置 HTTPS

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 你的域名
sudo certbot renew --dry-run
```

HTTPS 配好后确认：

```env
CORS_ORIGIN=https://你的域名
```

然后重启后端：

```bash
NODE_ENV=production pm2 restart beat-server --update-env
```

## 9. 上线检查

```bash
curl https://你的域名/api/health
pm2 status
sudo nginx -t
```

浏览器检查：

- `https://你的域名`
- `https://你的域名/admin/`
- 前台能生成、预览、下载 MIDI
- 后台能登录和保存配置
- 刷新前台/后台页面不 404

## 10. 更新部署

### 服务器直接更新

```bash
cd /var/www/beat-inspiration
git pull
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
NODE_ENV=production pm2 restart beat-server --update-env
```

检查：

```bash
curl http://127.0.0.1:3001/api/health
pm2 status
```

### 本地构建后上传

本地：

```bash
git pull
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
```

上传覆盖：

```text
server/dist
client/dist
admin/dist
```

如果依赖变了，同时上传：

```text
package.json
package-lock.json
server/package.json
```

服务器：

```bash
cd /var/www/beat-inspiration
npm install --omit=dev
NODE_ENV=production pm2 restart beat-server --update-env
```

## 11. 常用命令

```bash
pm2 status
pm2 logs beat-server
NODE_ENV=production pm2 restart beat-server --update-env
pm2 flush

sudo nginx -t
sudo systemctl reload nginx
sudo tail -n 100 /var/log/nginx/error.log

mysqldump -u beat_user -p beat_inspiration > beat_inspiration_$(date +%F_%H-%M-%S).sql
```

## 12. 注意事项

- 生产环境不要运行 `npm run dev`。
- 后端生产运行 `server/dist/index.js`，不要直接跑 `server/src/index.ts`。
- 更新前建议备份数据库。
- PM2 启动和重启必须带 `NODE_ENV=production`，否则后端会按默认 development 去找 `.env.development`。
- 修改 `.env.production` 后需要 `NODE_ENV=production pm2 restart beat-server --update-env`。
- 前端和后台只是静态文件，上传新 `dist` 后通常不需要重启 Nginx。
- 如果接口超时，优先检查 PM2 日志、AI 接口配置和 Nginx `proxy_read_timeout`。
