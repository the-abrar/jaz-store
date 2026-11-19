# Stage 1: deps + prisma generate
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package.json
COPY pnpm-lock.yaml pnpm-lock.yaml
COPY pnpm-workspace.yaml pnpm-workspace.yaml
RUN corepack enable && pnpm install --frozen-lockfile

# Prisma needs the schema at generate time
COPY api/prisma ./api/prisma
RUN pnpm --filter @jaz-store/api prisma generate

# Stage 2: build
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @jaz-store/api build

# Stage 3: run (non-root)
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/api/dist ./api/dist
COPY --from=builder /app/api/prisma ./api/prisma
USER nestjs
EXPOSE 4000
CMD ["node", "api/dist/main"]
