FROM node:24-slim
WORKDIR /app

# devDependencies stay: `npm start` runs tsx and the build needs tsc and vite.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

EXPOSE 3001

# Seed only when the database is missing; if seeding fails, remove the half-created file and stop.
CMD ["sh", "-c", "if [ ! -f data/rooms.db ]; then npm run seed || { rm -f data/rooms.db; exit 1; }; fi; exec npm start"]
