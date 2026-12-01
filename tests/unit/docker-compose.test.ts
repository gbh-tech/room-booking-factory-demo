import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const compose = readFileSync('docker-compose.yml', 'utf8');
const dockerfile = readFileSync('Dockerfile', 'utf8');
const dockerignore = readFileSync('.dockerignore', 'utf8').split('\n');

function runEntrypoint(dbPath: string): string {
  return execFileSync('sh', ['docker/entrypoint.sh', 'true'], {
    env: { ...process.env, DB_PATH: dbPath, APP_NOW: '2026-12-01T10:40' },
    encoding: 'utf8',
  });
}

describe('docker compose setup', () => {
  it('AC-RTAWDC-01: compose builds the image and publishes port 3001', () => {
    expect(compose).toMatch(/build:\s*\.\s*$/m);
    expect(compose).toMatch(/["']?3001:3001["']?/);
    expect(dockerfile).toMatch(/^FROM node:24/m);
    expect(dockerfile).toContain('npm ci');
    expect(dockerfile).toContain('npm run build');
    expect(dockerfile).toContain('EXPOSE 3001');
    expect(dockerfile).toContain('ENTRYPOINT ["sh", "/app/docker/entrypoint.sh"]');
    expect(dockerfile).toContain('CMD ["npm", "start"]');
    for (const entry of ['node_modules', 'dist', 'data']) {
      expect(dockerignore).toContain(entry);
    }
  });

  it('AC-RTAWDC-02: entrypoint seeds a missing database', () => {
    const dir = mkdtempSync(join(tmpdir(), 'entry-'));
    try {
      const db = join(dir, 'rooms.db');
      expect(runEntrypoint(db)).toContain('Seeded 6 rooms');
      expect(existsSync(db)).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('AC-RTAWDC-03: entrypoint keeps an existing database and data sits in a named volume', () => {
    expect(compose).toMatch(/room-booking-data:\/app\/data/);
    expect(compose).toMatch(/DB_PATH:\s*\/app\/data\//);
    expect(compose).toMatch(/^volumes:\s*\n\s+room-booking-data:/m);
    const dir = mkdtempSync(join(tmpdir(), 'entry-'));
    try {
      const db = join(dir, 'rooms.db');
      runEntrypoint(db);
      expect(runEntrypoint(db)).not.toContain('Seeded');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('AC-RTAWDC-04: compose passes APP_NOW through', () => {
    expect(compose).toMatch(/APP_NOW:\s*\$\{APP_NOW:-\}/);
  });
});
