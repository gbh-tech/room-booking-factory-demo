import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const compose = readFileSync('docker-compose.yml', 'utf8');
const dockerfile = readFileSync('Dockerfile', 'utf8');
const dockerignore = readFileSync('.dockerignore', 'utf8').split('\n').map((l) => l.trim());

function runSeed(db: string, appNow: string) {
  return execFileSync('sh', [join(process.cwd(), 'docker/seed-if-missing.sh')], {
    env: { ...process.env, DB_PATH: db, APP_NOW: appNow },
    encoding: 'utf8',
    stdio: 'pipe',
  });
}

function withDir(fn: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'compose-'));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('docker compose', () => {
  it('AC-RTALWDC-01: compose builds the app image, runs the built app and publishes port 3001', () => {
    expect(compose).not.toMatch(/^version:/m);
    const services = compose.split(/^volumes:/m)[0];
    expect(services.match(/^ {2}[\w-]+:\s*$/gm)).toEqual(['  app:']);
    expect(compose).toMatch(/build:\s*\./);
    expect(compose).toContain('"3001:3001"');
    expect(dockerfile).toContain('FROM node:24-slim');
    expect(dockerfile).toContain('RUN npm run build');
    expect(dockerfile).toContain('exec npm start');
    expect(dockerfile).not.toContain('npm run dev');
    expect(dockerfile).toContain('PORT=3001');
    for (const entry of ['node_modules', 'dist', 'data']) expect(dockerignore).toContain(entry);
    expect(dockerignore).not.toContain('docker');
    expect(dockerignore).not.toContain('docker/');
  });

  it('AC-RTALWDC-02: the start-up seed fills a missing database with the demo data', () => {
    expect(dockerfile).toContain('sh docker/seed-if-missing.sh && exec npm start');
    withDir((dir) => {
      const db = join(dir, 'data', 'rooms.db');
      const out = runSeed(db, '2026-12-01T10:40');
      expect(out).toContain('Seeded 6 rooms');
      expect(existsSync(db)).toBe(true);
      expect(existsSync(`${db}.seeding`)).toBe(false);
    });
  }, 60_000);

  it('AC-RTALWDC-03: an existing database is kept on a named volume and not reseeded', () => {
    expect(compose).toContain('room-data:/app/data');
    expect(compose).toMatch(/^volumes:\s*\n\s+room-data:/m);
    withDir((dir) => {
      const db = join(dir, 'rooms.db');
      writeFileSync(db, 'existing');
      const out = runSeed(db, '2026-12-01T10:40');
      expect(out).not.toContain('Seeded');
      expect(readFileSync(db, 'utf8')).toBe('existing');
    });
  }, 60_000);

  it('AC-RTALWDC-04: compose passes APP_NOW through', () => {
    expect(compose).toContain('APP_NOW: "${APP_NOW:-}"');
  });

  it('AC-RTALWDC-06: a failed seed leaves no database behind', () => {
    withDir((dir) => {
      const db = join(dir, 'rooms.db');
      expect(() => runSeed(db, 'not-a-date')).toThrow();
      expect(existsSync(db)).toBe(false);
      expect(existsSync(`${db}.seeding`)).toBe(false);
      expect(existsSync(`${db}.seeding-journal`)).toBe(false);
      expect(runSeed(db, '2026-12-01T10:40')).toContain('Seeded 6 rooms');
      expect(existsSync(db)).toBe(true);
    });
  }, 60_000);
});
