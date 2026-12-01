FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
# Dev dependencies stay: `npm start` runs tsx and the build needs tsc and vite.
RUN npm ci
COPY . .
RUN npm run build
ENV PORT=3001
EXPOSE 3001
ENTRYPOINT ["sh", "docker/entrypoint.sh"]
CMD ["npm", "start"]
