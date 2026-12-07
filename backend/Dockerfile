FROM node:20-alpine AS base

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate

FROM base AS development

COPY . .

EXPOSE 3000

CMD ["npm", "run", "start:dev"]

FROM base AS build

COPY . .
RUN npm run build

FROM node:20-alpine AS production

WORKDIR /app

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package*.json ./
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/src ./src

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
