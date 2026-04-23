FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

COPY package.json ./
COPY tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/package.json

RUN npm install

COPY apps/api ./apps/api

RUN npm run prisma:generate -w apps/api \
  && npm run build -w apps/api

EXPOSE 4000
CMD ["sh", "-c", "npm run prisma:migrate -w apps/api && npm run prisma:seed -w apps/api && npm run start -w apps/api"]

