FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV DB_PATH=/app/data/rooms.db PORT=3001
EXPOSE 3001
ENTRYPOINT ["sh", "docker/entrypoint.sh"]
CMD ["npm", "start"]
