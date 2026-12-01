FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV DB_PATH=/app/data/rooms.db PORT=3001
EXPOSE 3001
CMD ["sh", "-c", "sh docker/seed-if-missing.sh && exec npm start"]
