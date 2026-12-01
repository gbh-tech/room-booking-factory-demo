import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const compose = () => readFileSync('docker-compose.yml', 'utf8');
const dockerfile = () => readFileSync('Dockerfile', 'utf8');

const runEntrypoint = (dbPath: string, appNow: string) =>
  execFileSync('sh', ['docker/entrypoint.sh', 'true'], {
    encoding: 'utf8',
    stdio: 'pipe',
    env: { ...process.env, DB_PATH: dbPath, APP_NOW: appNow },
  });

describe('docker compose', () => {
  it('AC-RTALWDC-01 compose builds the app image, runs the built app and publishes port 3001', () => {
    expect(compose()).toContain('build: .');
    expect(compose()).toContain('"3001:3001"');
    expect(dockerfile()).toContain('npm run build');
    expect(dockerfile()).toContain('CMD ["npm", "start"]');
    expect(dockerfile()).not.toContain('npm run dev');
  });

  it('AC-RTALWDC-02 entrypoint seeds the demo data when the database is missing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'entrypoint-'));
    const db = join(dir, 'rooms.db');
    try {
      const out = runEntrypoint(db, '2026-12-01T10:40');
      expect(out).toContain('Seeded 6 rooms');
      expect(existsSync(db)).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('AC-RTALWDC-03 entrypoint keeps an existing database and compose stores it in a named volume', () => {
    const dir = mkdtempSync(join(tmpdir(), 'entrypoint-'));
    const db = join(dir, 'rooms.db');
    try {
      runEntrypoint(db, '2026-12-01T10:40');
      const out = runEntrypoint(db, '2026-12-01T10:40');
      expect(out).not.toContain('Seeded');
      expect(compose()).toContain('room-data:/app/data');
      expect(compose()).toMatch(/^volumes:\n {2}room-data:/m);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('AC-RTALWDC-04 compose passes APP_NOW to the app', () => {
    expect(compose()).toContain('APP_NOW: ${APP_NOW:-}');
  });

  it('AC-RTALWDC-06 a failed seed leaves no database behind', () => {
    const dir = mkdtempSync(join(tmpdir(), 'entrypoint-'));
    const db = join(dir, 'rooms.db');
    try {
      expect(() => runEntrypoint(db, 'not-a-time')).toThrow();
      expect(existsSync(db)).toBe(false);
      expect(existsSync(`${db}.seeding`)).toBe(false);
      expect(runEntrypoint(db, '2026-12-01T10:40')).toContain('Seeded 6 rooms');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
