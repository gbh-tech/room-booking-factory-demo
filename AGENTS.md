# Agent notes

## Stack

Node 24 (`mise.toml`), npm, Express 5 + `node:sqlite` API (`src/server`), Vite vanilla TypeScript frontend
(`src/web`, hash routes), shared types in `src/shared`. See README.md for layout and `APP_NOW`.

Commands: `npm test` (Vitest, `tests/unit` and `tests/api`), `npm run build` (tsc + vite), `npm run test:e2e` (Playwright),
`npm run seed`. Tests that depend on dates must pass `APP_NOW` or explicit dates. Web code never reads the browser clock;
it uses `getServerNow()`. Colours live only in `src/web/styles/tokens.css`.

## Factory job environment

Jobs run the scripts in `factory/`. Change them in the same change as anything a job needs:
a new dependency manager or tool version (`mise.toml`), a new service or port (`factory/compose.yml`),
a new variable, a changed command, a new test suite. Prove the change with `factory-env validate`
and `factory-env run test`. Services get listed in `factory/compose.yml` (none yet).
Once it exists, services run on 127.0.0.1 at its ports; there is no Docker inside a job.

`factory/install.sh` runs `npm ci` and declares the browser; `factory/test.sh` runs `npm test`
(or Vitest on the files passed as arguments).
