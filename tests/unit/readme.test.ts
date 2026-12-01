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

  it('AC-RTAWDC-05: README documents docker compose up', () => {
    const readme = readFileSync('README.md', 'utf8');
    expect(readme).toContain('docker compose up');
    expect(readme).toContain('http://localhost:3001');
  });
});
