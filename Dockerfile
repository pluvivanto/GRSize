FROM node:lts-slim

RUN npm install -g web-ext

WORKDIR /app

COPY . .

ENTRYPOINT ["web-ext"]
