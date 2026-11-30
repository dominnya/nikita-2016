FROM oven/bun:1 AS base
WORKDIR /app

# --- Install dependencies ---
FROM base AS install
COPY package.json bun.lock ./
# Dependency patches (patchedDependencies in package.json) are applied during install
COPY patches patches
COPY apps/backend/package.json apps/backend/package.json
COPY apps/discord/package.json apps/discord/package.json
COPY apps/keeper/package.json apps/keeper/package.json
RUN bun install --frozen-lockfile --production --ignore-scripts

# --- Release ---
# Copies the whole install stage so per-workspace node_modules survive
FROM base AS release
COPY --from=install /app ./
COPY turbo.json tsconfig.json ./
COPY apps apps

ARG PORT=1303
ENV NODE_ENV=production
ENV PORT=$PORT
EXPOSE $PORT

CMD ["bun", "run", "start"]
