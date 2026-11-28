import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };

describe('project scripts', () => {
  it('AC-RATTAL-01: install, seed and test commands are defined and the seed command succeeds', () => {
    expect(existsSync('package-lock.json')).toBe(true);
    expect(pkg.scripts.seed).toBe('tsx src/server/seed.ts');
    expect(pkg.scripts.test).toBe('vitest run');
    const dir = mkdtempSync(join(tmpdir(), 'seed-'));
    try {
      const out = execFileSync('npx', ['tsx', 'src/server/seed.ts'], {
        env: { ...process.env, DB_PATH: join(dir, 'rooms.db'), APP_NOW: '2026-12-01T10:40' },
        encoding: 'utf8',
      });
      expect(out).toContain('Seeded 6 rooms');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('AC-RATTAL-06: build and end-to-end commands are defined and the typecheck is clean', () => {
    expect(pkg.scripts.build).toBe('tsc --noEmit && vite build');
    expect(pkg.scripts['test:e2e']).toBe('playwright test');
    expect(existsSync('playwright.config.ts')).toBe(true);
    execFileSync('npx', ['tsc', '--noEmit'], { encoding: 'utf8' });
    const outDir = mkdtempSync(join(tmpdir(), 'build-'));
    try {
      execFileSync('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir'], { encoding: 'utf8' });
      expect(existsSync(join(outDir, 'index.html'))).toBe(true);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  }, 120_000);
});
