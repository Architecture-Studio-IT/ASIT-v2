# syntax=docker/dockerfile:1
FROM node:24.14.1-bookworm-slim AS node-base
WORKDIR /workspace

FROM node-base AS workspace
RUN npm install --global pnpm@12.29.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/ ./packages/

FROM workspace AS web-build
COPY apps/web/ ./apps/web/
RUN pnpm --filter '@asit/web...' install --frozen-lockfile
RUN pnpm --filter @asit/web run build

FROM workspace AS api-source
COPY apps/api/ ./apps/api/

FROM api-source AS api-build
RUN pnpm --filter '@asit/api...' install --frozen-lockfile
RUN pnpm --filter @asit/api run build

FROM api-source AS api-deps
RUN pnpm --filter '@asit/api...' install --frozen-lockfile --prod

FROM node-base AS api
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DEV_DB_DIR=/var/lib/asit/dev-db
COPY --from=api-deps /workspace/node_modules ./node_modules
COPY --from=api-deps /workspace/apps/api/node_modules ./apps/api/node_modules
COPY --from=api-deps /workspace/packages/contracts ./packages/contracts
COPY --from=api-deps /workspace/packages/domain ./packages/domain
COPY --from=api-build /workspace/apps/api/dist ./apps/api/dist
# The bundled entry resolves ../../drizzle from apps/api/dist/.
COPY --from=api-build /workspace/apps/api/drizzle ./apps/drizzle
RUN mkdir -p /var/lib/asit && chown node:node /var/lib/asit
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/main.mjs"]

FROM nginx:alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /workspace/apps/web/dist /usr/share/nginx/html
