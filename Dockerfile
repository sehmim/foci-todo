# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY e2e/package.json e2e/

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM base AS runtime
ENV NODE_ENV=production
RUN pnpm install --frozen-lockfile --prod --filter "@todo/backend..."
COPY shared/src shared/src
COPY backend/src backend/src
COPY --from=build /app/frontend/dist frontend/dist
RUN mkdir -p backend/data && chown node:node backend/data
USER node
WORKDIR /app/backend
EXPOSE 3000
VOLUME /app/backend/data
HEALTHCHECK --interval=10s --timeout=3s CMD wget -qO- "http://localhost:${PORT:-3000}/api/health" || exit 1
CMD ["node", "--import", "tsx", "src/server.ts"]
