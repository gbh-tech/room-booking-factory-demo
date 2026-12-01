import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';

function runSeed(dbPath: string, appNow: string): string {
  return execFileSync('sh', ['docker/seed-if-missing.sh'], {
    env: { ...process.env, DB_PATH: dbPath, APP_NOW: appNow },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function countRooms(dbPath: string): number {
  const db = new DatabaseSync(dbPath);
  try {
    return (db.prepare('SELECT COUNT(*) AS n FROM rooms').get() as { n: number }).n;
  } finally {
    db.close();
  }
}

describe('docker compose', () => {
  it('AC-RTALWDC-01: compose builds the app image and publishes port 3001', () => {
    const compose = readFileSync('docker-compose.yml', 'utf8');
    expect(compose).toMatch(/^\s+build:\s*\.\s*$/m);
    expect(compose).toMatch(/"3001:3001"/);
    expect(existsSync('factory/compose.yml')).toBe(false);
    const dockerfile = readFileSync('Dockerfile', 'utf8');
    expect(dockerfile).toMatch(/^FROM node:24-bookworm-slim$/m);
    expect(dockerfile).toContain('RUN npm ci');
    expect(dockerfile).toContain('RUN npm run build');
    expect(dockerfile).toContain('EXPOSE 3001');
    expect(dockerfile).toContain('sh docker/seed-if-missing.sh && exec npm start');
  });

  it('AC-RTALWDC-02: first start seeds the demo data when the database is missing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-missing-'));
    try {
      const db = join(dir, 'rooms.db');
      runSeed(db, '2026-12-01T10:40');
      expect(countRooms(db)).toBe(6);
      expect(existsSync(`${db}.seeding`)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('AC-RTALWDC-03: an existing database is kept on restart', () => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-keep-'));
    try {
      const db = join(dir, 'rooms.db');
      runSeed(db, '2026-12-01T10:40');
      const conn = new DatabaseSync(db);
      conn.exec('DELETE FROM bookings');
      conn.close();
      runSeed(db, '2026-12-01T10:40');
      const check = new DatabaseSync(db);
      try {
        expect((check.prepare('SELECT COUNT(*) AS n FROM bookings').get() as { n: number }).n).toBe(0);
      } finally {
        check.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('AC-RTALWDC-04: APP_NOW passes through from the shell', () => {
    const compose = readFileSync('docker-compose.yml', 'utf8');
    expect(compose).toContain('APP_NOW: "${APP_NOW:-}"');
    expect(compose).toMatch(/"room-data:\/app\/data"/);
    expect(compose).toMatch(/^volumes:\s*\n\s+room-data: \{\}/m);
  });

  it('AC-RTALWDC-06: a failed first seed leaves no database behind', () => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-fail-'));
    try {
      const db = join(dir, 'rooms.db');
      let stderr = '';
      let failed = false;
      try {
        runSeed(db, 'not-a-date');
      } catch (err) {
        failed = true;
        stderr = String((err as { stderr?: string }).stderr);
      }
      expect(failed).toBe(true);
      expect(stderr).toContain('APP_NOW');
      expect(stderr).toContain('Seeding failed; no database was created');
      expect(existsSync(db)).toBe(false);
      expect(existsSync(`${db}.seeding`)).toBe(false);
      runSeed(db, '2026-12-01T10:40');
      expect(countRooms(db)).toBe(6);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
