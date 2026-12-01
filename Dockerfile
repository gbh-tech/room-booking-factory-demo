FROM node:24-bookworm-slim
WORKDIR /app
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY package.json package-lock.json ./
# Dev dependencies are needed: the build runs tsc and vite, and npm start runs tsx.
RUN npm ci
COPY . .
RUN npm run build
ENV DB_PATH=/app/data/rooms.db
EXPOSE 3001
CMD ["sh", "-c", "sh docker/seed-if-missing.sh && exec npm start"]
