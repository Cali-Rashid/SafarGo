FROM node:22.18-alpine

WORKDIR /app
ENV DATABASE_URL=postgresql://safargo:safargo-local-only@localhost:5432/safargo?schema=public
COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma7.config.ts tsconfig.json ./
RUN npm run db:generate

COPY src ./src
COPY scripts ./scripts
RUN npm run build

EXPOSE 3001
CMD ["sh", "-c", "npm run db:deploy && npm run db:seed && npm start"]
