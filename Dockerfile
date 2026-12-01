FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN mkdir -p /app/data && chown node:node /app/data
ENV PORT=3001 DB_PATH=/app/data/rooms.db
EXPOSE 3001
USER node
ENTRYPOINT ["sh", "/app/docker/entrypoint.sh"]
CMD ["npm", "start"]
