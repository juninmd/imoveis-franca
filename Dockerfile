FROM node:24-slim AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.34.5 --activate

# Build Client
COPY client/package*.json ./client/
RUN cd client && npm install
COPY client/ ./client/
RUN cd client && npm run build

# Build Server
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
RUN pnpm install
COPY . .
RUN pnpm run build:release || pnpm exec tsc -p tsconfig.json

# Dependências de produção num estágio próprio: o runtime não leva pnpm, o cache do
# corepack (~43MB) nem a store do pnpm.
FROM node:24-slim AS prod-deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.34.5 --activate
ENV PUPPETEER_SKIP_DOWNLOAD=true
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
RUN pnpm install --prod --frozen-lockfile

FROM node:24-slim
WORKDIR /app

# Chromium do sistema para o driver 'puppet' (evita baixar/rodar um Chromium incompatível
# com a imagem slim, que não traz as libs nativas necessárias).
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    && rm -rf /var/lib/apt/lists/*
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

COPY package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules

# Copy built assets
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/client/dist ./client/dist

# The scraper visits third-party pages; keep Chromium sandboxing enabled and
# limit the impact of a compromised browser process.
USER node

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Mesmo comando do script "start" do package.json, sem passar pelo pnpm.
CMD ["node", "dist/src/index.js"]
