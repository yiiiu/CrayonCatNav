# 自托管部署（Docker Compose）

三个容器：`db`（postgres:17）、`app`（Next.js，启动时依次迁移、seed，首次启动时构建）、`cron`（按原 vercel.json 的 UTC 时间调用 /api/cron/*）。

## 首次部署

```bash
git clone https://github.com/yiiiu/CrayonCatNav.git && cd CrayonCatNav
cp .env.example.compose .env   # 填写；POSTGRES_PASSWORD 只用字母数字
```

### 不迁移旧数据（全新）

在 `.env` 中填写 `SEED_ADMIN_EMAIL` 和 `SEED_ADMIN_PASSWORD`，然后执行：

```bash
docker compose up -d --build
docker compose logs -f app     # 看到 next start 就绪（首次构建 1–3 分钟）
```

### 从 Neon 迁移

1. Neon 需要可用（额度用尽时要先升级，或者等下个账期）。从 Vercel 的 Neon 页面复制 `DATABASE_URL_UNPOOLED`。
2. 把 Vercel 环境变量里的 `AGENT_ENCRYPTION_KEY` 原样抄进 `.env`，否则后台保存的模型 Key 无法解密。

```bash
export NEON_URL='postgresql://...'
docker run --rm -v "$PWD:/out" postgres:17-alpine \
  pg_dump "$NEON_URL" -Fc --no-owner --no-acl -f /out/crayon.dump
docker compose up -d db
docker compose exec -T db pg_restore -U crayon -d crayon --no-owner --no-acl --clean --if-exists < crayon.dump
docker compose up -d --build
```

pg_dump 的版本要不低于 Neon 上的 Postgres 版本；如果 Neon 是 18，就把这里和 compose 里的镜像都换成 `postgres:18-alpine`。

## 反向代理（Caddy 示例）

```
www.crayoncat.online {
  reverse_proxy 127.0.0.1:3000
}
crayoncat.online {
  redir https://www.crayoncat.online{uri} permanent
}
```

## 日常

- 更新：`git pull && docker compose up -d --build`
- 备份：`docker compose exec -T db pg_dump -U crayon -Fc crayon > backups/crayon-$(date +%F).dump`
- 定时任务日志：`docker compose logs cron`
- 后台「定时采集」开关和每天次数仍然有效；cron 容器每天在 01/05/09/13 UTC 触发采集，在 02/06/10/14 UTC 触发审核。

## 注意

- 只跑一个 app 实例，缓存在进程内存里。
- 单次采集最长约 5 分钟；cron 的 wget 超时设为 330 秒。
