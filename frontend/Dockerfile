# Frontend image for the existing Vite + React MVP.
# STEP 1 uses only the `development` stage (via docker-compose.yml).
# The `production` stage is kept ready for a future static deploy.

# ---------- base ----------
FROM node:22-alpine AS base
WORKDIR /app
COPY package.json yarn.lock ./
RUN corepack enable && yarn install --frozen-lockfile

# ---------- development ----------
FROM base AS development
COPY . .
EXPOSE 5173
# --host makes the dev server reachable from outside the container.
CMD ["yarn", "dev", "--host", "0.0.0.0"]

# ---------- build ----------
FROM base AS build
COPY . .
RUN yarn build

# ---------- production ----------
FROM nginx:1.27-alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
