import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('README', () => {
  it('AC-RATTAL-04: README documents setup, scripts and APP_NOW', () => {
    const readme = readFileSync('README.md', 'utf8');
    expect(readme).toContain('room-booking-factory-demo');
    for (const term of ['npm ci', 'npm run seed', 'npm run dev', 'npm run build', 'npm test', 'npm run test:e2e', 'APP_NOW']) {
      expect(readme).toContain(term);
    }
  });

  it('AC-RTALWDC-05: README documents running with Docker Compose', () => {
    const readme = readFileSync('README.md', 'utf8');
    for (const term of ['docker compose up', 'http://localhost:3001', 'docker compose down -v']) {
      expect(readme).toContain(term);
    }
  });
});
