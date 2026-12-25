# 蜡笔猫导航：自托管镜像（docker compose 使用）
# 构建期不连数据库：next build 需要读库预渲染，放到容器启动时（见 docker-entrypoint.sh）。
FROM node:22-alpine

RUN apk add --no-cache libc6-compat \
 && corepack enable

WORKDIR /app

# 先装依赖（利用缓存）。postinstall 会跑 prisma generate，所以 schema 要先进来。
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma
RUN corepack install && pnpm install --frozen-lockfile

COPY . .
RUN pnpm exec prisma generate

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000

EXPOSE 3000
ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
