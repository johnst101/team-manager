# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
RUN npm install -g pnpm@12
WORKDIR /app

# Full deps + Prisma config so the postinstall `prisma generate` works.
FROM base AS deps
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma7.config.ts ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm build

# Slim production image using Next.js standalone output.
FROM base AS runner
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]

# One-shot migration runner, used by the `migrate` compose service.
FROM deps AS migrate
CMD ["pnpm", "prisma", "migrate", "deploy"]
