FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.mjs ./
COPY public ./public
ENV TOUTOU_DATA=/data PORT=8080
VOLUME /data
EXPOSE 8080
CMD ["node", "server.mjs"]
