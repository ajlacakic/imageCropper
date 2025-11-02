FROM node:20-alpine

WORKDIR /backend

COPY package*.json ./

RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
EXPOSE 5000

CMD ["npm", "start"]
