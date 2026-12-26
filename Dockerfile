FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json* .npmrc* ./
RUN npm install --include=dev --legacy-peer-deps

COPY . .
RUN npm run build \
  && mkdir -p /app/data/uploads \
  && chmod -R 777 /app/data

ENV NODE_ENV=production
ENV PORT=7860

EXPOSE 7860

CMD ["./node_modules/.bin/tsx", "server.ts"]
