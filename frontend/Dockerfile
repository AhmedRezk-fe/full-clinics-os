# CLADE frontend — Next.js 15. Multi-stage, non-root.
# NOTE: there is no package-lock.json in the repo yet, so this uses
# `npm install` (not `npm ci`). Committing a lockfile is a follow-up.
# Next.js `output: standalone` is not configured, so the run stage
# ships node_modules + .next instead of the standalone bundle.

FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/package.json ./package.json
# NOTE: no `public/` copy — the frontend has no public/ dir on main yet.
# Add `COPY --from=build /app/public ./public` here when one is added.
USER node
EXPOSE 3000
CMD ["npm", "run", "start"]
