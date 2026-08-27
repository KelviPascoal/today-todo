# Multi-stage build for the NestJS backend.
#
#   development  -> hot-reload dev server (used by docker-compose.yml)
#   build        -> compiles TypeScript + generates Prisma Client
#   production   -> slim runtime image, prod deps only
#
# Build the production image with:  docker build --target production ./backend

# ---------- base ----------
FROM node:22-alpine AS base
WORKDIR /app
# openssl is required by Prisma's query engine on Alpine.
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./

# ---------- development ----------
FROM base AS development
ENV NODE_ENV=development
RUN npm ci
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

# ---------- build ----------
FROM base AS build
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build
# Drop dev dependencies for the runtime image.
RUN npm prune --omit=dev

# ---------- production ----------
FROM node:22-alpine AS production
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY package.json ./
EXPOSE 3000
# `migrate deploy` is safe to run on every boot: it only applies pending migrations.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
