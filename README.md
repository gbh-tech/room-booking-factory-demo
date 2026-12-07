# room-booking-factory-demo
Meeting room reservation app, built live by the Odin Factory

An Express + `node:sqlite` API and a Vite vanilla-TypeScript frontend with a hash-routed shell.

## Setup

Requires Node 24 (pinned in `mise.toml`; run `mise install`, or install Node 24 yourself).

```sh
npm ci
npm run seed
```

## Scripts

- `npm run dev` – API (`tsx watch`, port 3001) and Vite dev server together; Vite proxies `/api` to the API.
- `npm run build` – typecheck (`tsc --noEmit`) and build the web app to `dist/web`.
- `npm start` – run the API, which also serves `dist/web` when it exists.
- `npm test` – Vitest unit and API tests.
- `npm run test:e2e` – Playwright end-to-end tests in Chromium (seeds `data/e2e.db`, builds and starts the app).
- `npm run seed` – replace all rooms and bookings with the demo data.

## Run with Docker

```
docker compose up --build
```

Then open http://localhost:3001. The image serves the built app with `npm start`.

The first start seeds the demo data. Bookings persist in the `room-data` volume across `docker compose restart` and `docker compose down` / `up`. To reset to fresh demo data, run `docker compose down -v`.

To pin the clock, pass `APP_NOW` from your shell: `APP_NOW=2026-12-01T10:40 docker compose up`. `APP_NOW` only shifts the seed on a fresh volume, so after changing it run `docker compose down -v` first.

## Configuration

- `APP_NOW` – fixes the current time for the seed and `/api/health`. Format: local ISO date-time, for example
  `APP_NOW=2026-12-01T10:40 npm run seed`. An invalid value stops the server and the seed with an error naming `APP_NOW`.
  Screens read the time from `/api/health` (`getServerNow()`), never from the browser clock.
- `DB_PATH` – SQLite file, default `data/rooms.db`.
- `PORT` – API port, default `3001`.

## Project layout

- `src/server/` – `config.ts` (user, hours, clock), `db.ts`, `app.ts`, `seed.ts`, `routes/` (one file per API area).
- `src/shared/types.ts` – response types shared by server and web.
- `src/web/` – `layout.ts` (header), `router.ts`, `api.ts` (fetch helpers), `pages/` (one file per screen), `styles/`.
- `tests/unit`, `tests/api` (Vitest), `tests/e2e` (Playwright).
- `factory/` – job environment scripts.

## Adding a screen

1. Replace `src/web/pages/<page>.ts`; export `render(container, params)`.
2. Read the current time with `getServerNow()` from `src/web/api.ts`.
3. Add a router file under `src/server/routes/` and register it with one `app.use` line in `src/server/app.ts`.
