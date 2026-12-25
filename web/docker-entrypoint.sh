#!/bin/sh
# 启动顺序：迁移 → 种子（只补缺）→ 首次构建 → 启动
set -e
cd /app

echo "[entrypoint] prisma migrate deploy"
pnpm exec prisma migrate deploy

echo "[entrypoint] prisma db seed"
pnpm exec prisma db seed

# 站点地址会写进构建产物；地址变化后重新构建（重建容器时 .next 会清空，也会重新构建）
STAMP="site=${NEXT_PUBLIC_SITE_URL}"
if [ ! -f .next/BUILD_ID ] || [ "$(cat .next/.stamp 2>/dev/null)" != "$STAMP" ]; then
  echo "[entrypoint] next build（首次约 1–3 分钟）"
  pnpm exec next build
  echo "$STAMP" > .next/.stamp
fi

echo "[entrypoint] next start"
exec pnpm exec next start -H 0.0.0.0 -p "${PORT:-3000}"
