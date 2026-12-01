import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const TIMEOUT = 60_000;
const compose = () => readFileSync('docker-compose.yml', 'utf8');

function entrypoint(db: string, appNow: string) {
  const result = spawnSync('sh', ['docker/entrypoint.sh', 'node', '-e', "console.log('started')"], {
    env: { ...process.env, DB_PATH: db, APP_NOW: appNow },
    encoding: 'utf8',
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

function withTempDb(fn: (db: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'room-booking-'));
  try {
    fn(join(dir, 'rooms.db'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('docker compose', () => {
  it('AC-RTAWDC-01: compose builds the Node 24 image and serves the built app on 3001', () => {
    const dockerfile = readFileSync('Dockerfile', 'utf8');
    for (const term of ['build: .', '3001:3001']) expect(compose()).toContain(term);
    for (const term of ['node:24', 'npm ci', 'npm run build', 'npm start']) expect(dockerfile).toContain(term);
  }, TIMEOUT);

  it('AC-RTAWDC-02: first start seeds the demo data', () => {
    withTempDb((db) => {
      const run = entrypoint(db, '2026-12-01T10:40');
      expect(run.status).toBe(0);
      expect(run.output).toContain('Seeded 6 rooms');
      expect(run.output).toContain('started');
      expect(existsSync(db)).toBe(true);
      expect(existsSync(`${db}.seeding`)).toBe(false);
    });
  }, TIMEOUT);

  it('AC-RTAWDC-03: a later start keeps the existing data in the named volume', () => {
    withTempDb((db) => {
      entrypoint(db, '2026-12-01T10:40');
      const run = entrypoint(db, '2026-12-01T10:40');
      expect(run.output).toContain('started');
      expect(run.output).not.toContain('Seeded');
      expect(compose()).toContain('room-booking-data:/app/data');
      expect(compose()).toMatch(/^volumes:\n\s+room-booking-data:/m);
    });
  }, TIMEOUT);

  it('AC-RTAWDC-04: compose passes APP_NOW through with an empty default', () => {
    expect(compose()).toContain('APP_NOW: ${APP_NOW:-}');
  }, TIMEOUT);

  it('AC-RTAWDC-05: a failed first seed leaves no database behind', () => {
    withTempDb((db) => {
      const failed = entrypoint(db, 'not-a-time');
      expect(failed.status).not.toBe(0);
      expect(failed.output).not.toContain('started');
      expect(existsSync(db)).toBe(false);
      expect(existsSync(`${db}.seeding`)).toBe(false);
      const retry = entrypoint(db, '2026-12-01T10:40');
      expect(retry.output).toContain('Seeded 6 rooms');
      expect(retry.output).toContain('started');
    });
  }, TIMEOUT);
});
