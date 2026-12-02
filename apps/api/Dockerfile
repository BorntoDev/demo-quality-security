# syntax=docker/dockerfile:1
# Request Management API — multi-stage image
#   build   : all dependencies + compiled app (also used by `api-tools` for seed/reset)
#   runtime : production dependencies + dist only, runs as a non-root user

FROM node:24-alpine AS base
WORKDIR /app
# openssl is required by the Prisma schema engine (migrations)
RUN apk add --no-cache openssl
ENV NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false \
    PRISMA_HIDE_UPDATE_MESSAGE=true

# ---- build ------------------------------------------------------------------
FROM base AS build
COPY package.json package-lock.json prisma7.config.ts ./
COPY prisma ./prisma
# postinstall runs `prisma generate`, which needs the schema copied above
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

# ---- production dependencies ---------------------------------------------------
FROM build AS prod-deps
RUN npm prune --omit=dev

# ---- runtime ----------------------------------------------------------------
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json prisma7.config.ts ./
COPY prisma ./prisma
USER node
EXPOSE 4000
# Apply pending migrations, then start the API
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
