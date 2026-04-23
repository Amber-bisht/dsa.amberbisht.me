FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl docker-cli

COPY package.json ./
COPY tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/worker/package.json ./apps/worker/package.json

RUN npm install

COPY apps/api/prisma ./apps/api/prisma
COPY apps/worker ./apps/worker

RUN npx prisma generate --schema apps/api/prisma/schema.prisma \
  && npm run build -w apps/worker

CMD ["npm", "run", "start", "-w", "apps/worker"]

