FROM node:20

WORKDIR /app

COPY package*.json .

RUN npm install

COPY . .

RUN DATABASE_URL="!23" npx prisma generate

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
