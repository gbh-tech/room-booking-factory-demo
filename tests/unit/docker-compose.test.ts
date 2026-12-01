import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');

describe('Docker Compose setup', () => {
  it('AC-RTALWDC-01 compose builds the app image and publishes port 3001', () => {
    const compose = read('docker-compose.yml');
    const dockerfile = read('Dockerfile');
    expect(compose).toContain('build: .');
    expect(compose).toContain('3001:3001');
    for (const term of ['node:24', 'npm ci', 'npm run build', 'npm start']) {
      expect(dockerfile).toContain(term);
    }
    const ignore = read('.dockerignore').split('\n');
    for (const entry of ['node_modules', 'data', 'dist']) {
      expect(ignore).toContain(entry);
    }
  });

  it('AC-RTALWDC-02 container seeds demo data only when the database is missing', () => {
    const cmd = read('Dockerfile').split('\n').find((l) => l.startsWith('CMD')) ?? '';
    expect(cmd).toContain('[ ! -f data/rooms.db ]');
    expect(cmd).toContain('npm run seed || { rm -f data/rooms.db; exit 1; }');
    expect(cmd).toContain('exec npm start');
  });

  it('AC-RTALWDC-03 data lives in a named volume', () => {
    const compose = read('docker-compose.yml');
    expect(compose).toMatch(/-\s*room-booking-data:\/app\/data/);
    expect(compose).toMatch(/^volumes:\n\s+room-booking-data:/m);
  });

  it('AC-RTALWDC-04 compose passes APP_NOW to the app', () => {
    expect(read('docker-compose.yml')).toContain('APP_NOW: ${APP_NOW:-}');
  });

  it('AC-RTALWDC-05 README documents docker compose up', () => {
    const readme = read('README.md');
    expect(readme).toContain('docker compose up');
    expect(readme).toContain('http://localhost:3001');
  });
});
