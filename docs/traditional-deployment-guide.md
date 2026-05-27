# Beat Loop 传统部署手册

本文档说明 Beat Loop 不使用 Docker 时的生产部署方式。

推荐方案：

- `client` 和 `admin` 在本地或 CI 打包成 `dist`，上传到服务器，由 Nginx 托管。
- `server` 虽然是 TypeScript 编写，但生产环境推荐先编译成 JavaScript，再用 PM2 运行 `server/dist/index.js`。
- Nginx 负责静态资源、域名、HTTPS、`/api` 和 `/samples` 反向代理。
- MySQL 负责持久化用户、历史记录、模型、风格、鼓型和 one-shot 数据。

推荐部署结构：

```text
Nginx :80/:443
├── /        -> client/dist
├── /admin   -> admin/dist
├── /api     -> http://127.0.0.1:3001
└── /samples -> http://127.0.0.1:3001

PM2
└── Node 后端 server/dist/index.js

MySQL
└── beat_inspiration 数据库
```

## 1. 正确运行方式

### 前端和后台

前端和后台是 Vite 应用，生产环境不需要 Node 进程运行它们。

正确方式：

```bash
npm run build -w client
npm run build -w admin
```

然后把下面两个目录上传到服务器：

```text
client/dist
admin/dist
```

由 Nginx 直接访问这些静态文件。

### 后端

后端源码是 TypeScript。PM2 可以通过 `tsx`、`ts-node` 等方式直接运行 TS，但生产环境不推荐这样做。

不推荐生产直接运行 TS 的原因：

- 启动链路更复杂，依赖 `tsx` 或 `ts-node`。
- 运行时需要现场转译，排障更绕。
- TypeScript 类型错误可能被拖到线上启动时才暴露。
- 资源占用和冷启动都不如直接运行编译后的 JS 稳定。

推荐生产方式：

```bash
npm run build -w server
pm2 start "node --import ./server/dist/preload.js ./server/dist/index.js" --name beat-server
```

也就是说：

```text
开发环境：tsx 运行 server/src/index.ts
生产环境：node 运行 server/dist/index.js
```

## 2. 服务器配置建议

最低配置：

```text
CPU: 2 核
内存: 2G
硬盘: 40G
系统: Ubuntu 22.04 / Ubuntu 24.04
```

2G 内存可以运行项目，但如果在服务器上构建，建议开启 2G swap：

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

如需开机自动启用 swap，编辑 `/etc/fstab`：

```bash
sudo nano /etc/fstab
```

追加：

```text
/swapfile none swap sw 0 0
```

如果你选择本地打包后上传，服务器压力会小很多，swap 仍然建议保留。

## 3. 安装基础环境

```bash
sudo apt update
sudo apt install -y nginx mysql-server git curl build-essential
```

安装 Node.js 20：

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

安装 PM2：

```bash
sudo npm i -g pm2
```

检查版本：

```bash
node -v
npm -v
pm2 -v
nginx -v
mysql --version
```

## 4. 服务器目录规划

建议项目目录：

```bash
/var/www/beat-inspiration
```

建议目录结构：

```text
/var/www/beat-inspiration
├── server
│   ├── dist
│   ├── public
│   ├── package.json
│   └── .env.production
├── client
│   └── dist
├── admin
│   └── dist
├── package.json
├── package-lock.json
└── sql
```

服务器上可以保留完整仓库，也可以只上传运行所需文件。第一次部署建议保留完整仓库，方便排障和更新。

## 5. 获取代码

方式一：服务器直接拉代码。

```bash
cd /var/www
sudo git clone 你的仓库地址 beat-inspiration
sudo chown -R $USER:$USER /var/www/beat-inspiration
cd /var/www/beat-inspiration
npm install
```

方式二：本地打包后上传。

本地执行：

```bash
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
```

上传时至少需要这些内容：

```text
package.json
package-lock.json
server/package.json
server/dist
server/public
server/.env.production
client/dist
admin/dist
sql
```

上传后在服务器安装生产依赖：

```bash
cd /var/www/beat-inspiration
npm install --omit=dev
```

注意：如果服务器也要执行构建，就不要 `--omit=dev`，因为 TypeScript、Vite 等构建依赖在 devDependencies 中。

## 6. 初始化数据库

进入 MySQL：

```bash
sudo mysql
```

创建数据库和用户：

```sql
CREATE DATABASE beat_inspiration CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'beat_user'@'localhost' IDENTIFIED BY '请替换为强密码';
GRANT ALL PRIVILEGES ON beat_inspiration.* TO 'beat_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

退出 MySQL 交互窗口后，回到系统终端再导入项目 SQL：

```bash
mysql -u beat_user -p beat_inspiration < sql/beat_inspiration.sql
```

注意：这条命令不是 SQL 语句，不能在 `mysql>` 提示符里面执行。如果你还在 MySQL 里，先执行：

```sql
EXIT;
```

也可以留在 MySQL 交互窗口里使用 `SOURCE` 导入，但要写服务器上的绝对路径：

```sql
SOURCE /var/www/beat-inspiration/sql/beat_inspiration.sql;
```

说明：

- 后端启动时会自动创建一部分表，但生产环境仍建议先导入完整 SQL。
- 后台风格、鼓型、模型等数据依赖数据库，缺数据会影响生成和管理功能。

## 7. 配置后端环境变量

后端生产环境默认读取：

```text
server/.env.production
```

创建文件：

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

JWT_SECRET=请替换为很长的随机字符串
ADMIN_KEY=请替换为后台管理密钥

DEBUG_SAVE_PROMPTS=false

SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

生产环境必须修改：

- `DB_PASSWORD`
- `JWT_SECRET`
- `ADMIN_KEY`
- `CORS_ORIGIN`

`DEBUG_SAVE_PROMPTS` 建议设为 `false`，避免线上持续写入调试 prompt、JSON 和 MIDI 文件。

## 8. 构建项目

### 方案 A：本地构建后上传

这是 2 核 2G 服务器更推荐的方式。

本地执行：

```bash
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
```

然后上传：

```text
server/dist
client/dist
admin/dist
```

同时确保服务器上有：

```text
server/public
server/.env.production
package.json
package-lock.json
server/package.json
```

服务器上执行：

```bash
npm install --omit=dev
```

### 方案 B：服务器构建

服务器上执行：

```bash
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
```

构建产物：

```text
server/dist
client/dist
admin/dist
```

线上不要运行：

```bash
npm run dev
```

开发模式会启动 watcher 和 Vite dev server，占用更多内存，也不适合公网生产访问。

## 9. 使用 PM2 启动后端

在项目根目录执行：

```bash
pm2 start "node --import ./server/dist/preload.js ./server/dist/index.js" --name beat-server
```

这里使用 `--import ./server/dist/preload.js` 是因为项目通过 `preload.ts` 加载 `.env.production` 和 `.env.local`。

保存 PM2 进程列表：

```bash
pm2 save
```

设置开机自启：

```bash
pm2 startup
```

执行 `pm2 startup` 后，终端会输出一条需要复制执行的 `sudo` 命令。复制并执行即可。

检查后端状态：

```bash
pm2 status
pm2 logs beat-server
curl http://127.0.0.1:3001/api/health
```

正常应返回：

```json
{"status":"ok","version":"0.1.0"}
```

### Node 崩溃后的行为

如果 Node 后端因为普通运行时错误退出，PM2 会自动重启。

但如果是以下问题，PM2 会反复重启失败，服务仍然不可用：

- `.env.production` 配置错误。
- 数据库连接失败。
- 端口 `3001` 被占用。
- `server/dist` 不存在。
- 代码启动阶段直接抛错。
- 内存不足导致系统杀进程。

排查：

```bash
pm2 logs beat-server
pm2 describe beat-server
```

## 10. 配置 Nginx

创建站点配置：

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

## 11. 配置 HTTPS

安装 Certbot：

```bash
sudo apt install -y certbot python3-certbot-nginx
```

申请证书：

```bash
sudo certbot --nginx -d 你的域名
```

检查自动续期：

```bash
sudo certbot renew --dry-run
```

HTTPS 配好后，把 `server/.env.production` 中的 `CORS_ORIGIN` 改为 HTTPS 域名：

```env
CORS_ORIGIN=https://你的域名
```

重启后端：

```bash
pm2 restart beat-server
```

## 12. 上线验证清单

逐项检查：

- 访问 `https://你的域名`，前台可以打开。
- 访问 `https://你的域名/admin/`，后台可以打开。
- 访问 `https://你的域名/api/health`，返回 `ok`。
- 前台可以获取风格列表。
- 后台可以登录。
- 模型配置可用。
- 可以生成 Beat。
- 可以预览音频。
- 可以下载 MIDI。
- 刷新前台页面不 404。
- 刷新后台页面不 404。

如果预览没有声音，重点检查：

- `/samples/` 是否被 Nginx 正确代理到后端。
- `server/public/samples` 是否存在样本文件。
- 浏览器 Network 中 sample 文件是否 200。

## 13. 更新发布流程

如果本次更新包含数据库字段变更，先备份数据库，再执行对应的 `sql/*.sql` 迁移文件。例如风格选择器配置字段：

```bash
mysql -u beat_user -p beat_inspiration < sql/add_style_discovery_fields.sql
mysql -u beat_user -p beat_inspiration < sql/seed_style_discovery.sql
```

如果提示某个字段已存在，说明服务启动迁移或之前手工迁移已经执行过，可以忽略已存在字段对应的报错。

### 方式 A：本地构建后上传

本地执行：

```bash
git pull
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
```

上传更新这些目录：

```text
server/dist
client/dist
admin/dist
```

如果后端依赖发生变化，还要上传：

```text
package.json
package-lock.json
server/package.json
```

并在服务器执行：

```bash
cd /var/www/beat-inspiration
npm install --omit=dev
pm2 restart beat-server
```

前端和后台是静态文件，上传新的 `dist` 后 Nginx 通常不需要重启。

### 方式 B：服务器拉代码并构建

服务器执行：

```bash
cd /var/www/beat-inspiration
git pull
npm install
npm run build -w server
npm run build -w client
npm run build -w admin
pm2 restart beat-server
```

验证：

```bash
curl http://127.0.0.1:3001/api/health
pm2 status
```

## 14. 常用运维命令

查看后端状态：

```bash
pm2 status
```

查看后端日志：

```bash
pm2 logs beat-server
```

重启后端：

```bash
pm2 restart beat-server
```

清理 PM2 日志：

```bash
pm2 flush
```

检查 Nginx 配置：

```bash
sudo nginx -t
```

重载 Nginx：

```bash
sudo systemctl reload nginx
```

查看 Nginx 错误日志：

```bash
sudo tail -n 100 /var/log/nginx/error.log
```

查看磁盘：

```bash
df -h
```

查看内存：

```bash
free -h
```

## 15. 数据库备份

建议至少每天备份一次数据库。

手动备份：

```bash
mkdir -p ~/backups/beat-inspiration
mysqldump -u beat_user -p beat_inspiration > ~/backups/beat-inspiration/beat_inspiration_$(date +%F_%H-%M-%S).sql
```

恢复备份：

```bash
mysql -u beat_user -p beat_inspiration < 备份文件.sql
```

注意：

- 备份文件不要只放在同一台服务器上。
- 可以定期下载到本地，或同步到对象存储。

## 16. 资源和安全注意事项

2 核 2G / 40G 服务器需要注意：

- 不要在线上运行 `npm run dev`。
- 后端生产环境运行 `server/dist/index.js`，不要直接跑 `server/src/index.ts`。
- 前端和后台尽量本地构建后上传，降低服务器内存压力。
- 服务器构建失败或内存不足时，先开启 swap。
- MySQL 建议使用轻量配置，避免占用过多内存。
- PM2 和 Nginx 日志要定期清理。
- `server/public/samples` 和用户上传文件会占用硬盘，需要定期检查。
- AI 生成接口可能耗时较长，Nginx 代理超时不要设太短。
- 后台管理密钥和 JWT 密钥必须使用强随机值。
- 数据库账号不要使用 root 连接业务服务。
- 服务器安全组只开放必要端口：`22`、`80`、`443`。

## 17. 常见问题

### PM2 能不能直接运行 TypeScript

技术上可以，例如用 `tsx`：

```bash
pm2 start "npx tsx --import ./server/src/preload.ts server/src/index.ts" --name beat-server
```

但这只适合临时调试，不推荐生产使用。

生产推荐：

```bash
npm run build -w server
pm2 start "node --import ./server/dist/preload.js ./server/dist/index.js" --name beat-server
```

### 前台能打开，但生成失败

检查：

```bash
curl http://127.0.0.1:3001/api/health
pm2 logs beat-server
```

常见原因：

- 后端没启动。
- 数据库连接失败。
- 模型配置不可用。
- AI 接口 key 或 endpoint 错误。
- Nginx `/api/` 代理配置错误。

### 访问 `/admin` 跳到前台

`/admin` 和 `/admin/` 在 Nginx 里不是同一个匹配。需要给不带尾斜杠的 `/admin` 增加跳转：

```nginx
location = /admin {
    return 301 /admin/;
}
```

同时后台应用生产构建必须按 `/admin/` 子路径构建，本地开发仍使用 `/`：

```ts
// admin/vite.config.ts
base: mode === 'production' ? '/admin/' : '/'
```

React Router 的 basename 使用 Vite 的 `BASE_URL` 自动推导：

```tsx
const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;
<BrowserRouter basename={routerBasename}>
```

修改后重新构建并上传 `admin/dist`：

```bash
npm run build -w admin
```

### 后台刷新后 404

检查 Nginx 的 `/admin/` 配置：

```nginx
location = /admin {
    return 301 /admin/;
}

location /admin/ {
    alias /var/www/beat-inspiration/admin/dist/;
    try_files $uri $uri/ /admin/index.html;
}
```

### 预览音频加载失败

检查：

- `/samples/` 是否代理到 `http://127.0.0.1:3001/samples/`。
- `server/public/samples` 是否存在音频文件。
- 浏览器 Network 是否有 404 或 500。

### PM2 一直重启

查看日志：

```bash
pm2 logs beat-server
```

常见原因：

- `.env.production` 不存在或变量错误。
- MySQL 没启动。
- 数据库账号密码错误。
- `server/dist` 不存在，说明还没有构建后端。
- 端口 `3001` 被占用。

### 访问接口很慢或 504

生成 Beat 依赖 AI 接口，可能耗时较长。检查 Nginx 是否设置：

```nginx
proxy_read_timeout 180s;
proxy_send_timeout 180s;
```

同时检查 AI provider 的接口响应速度和模型 token 限制。
