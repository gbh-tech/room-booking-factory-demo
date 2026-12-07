FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
# Dev dependencies are needed: `npm start` runs tsx and the build needs tsc and vite.
RUN npm ci
COPY . .
RUN npm run build
ENV DB_PATH=/app/data/rooms.db PORT=3001
EXPOSE 3001
ENTRYPOINT ["sh", "/app/docker/entrypoint.sh"]
