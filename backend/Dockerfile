# CLADE backend — NestJS 11 + Prisma. Multi-stage, non-root.
# NOTE: there is no package-lock.json in the repo yet, so this uses
# `npm install` (not `npm ci`). Committing a lockfile is a follow-up.
# `npx prisma generate` runs at build time and needs network access to
# download the Prisma engines — it works on GitHub Actions runners and
# on a normal machine. It is known to fail in the offline sandbox.

FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

FROM node:20-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/prisma ./prisma
USER node
EXPOSE 3001
CMD ["node", "dist/main"]
