import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

const compose = readFileSync('docker-compose.yml', 'utf8');
const dockerfile = readFileSync('Dockerfile', 'utf8');
const dockerignore = readFileSync('.dockerignore', 'utf8');
const entrypoint = resolve('docker/entrypoint.sh');

let dir: string;
let dbPath: string;
let log: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'entrypoint-'));
  dbPath = join(dir, 'data', 'rooms.db');
  log = join(dir, 'npm.log');
  writeFileSync(log, '');
  const bin = join(dir, 'bin');
  const fake = join(bin, 'npm');
  spawnSync('mkdir', ['-p', bin]);
  writeFileSync(
    fake,
    [
      '#!/bin/sh',
      'echo "$*" >> "$NPM_LOG"',
      'if [ "$*" = "run seed" ]; then',
      '  echo seeded > "$DB_PATH"',
      '  [ "${FAKE_SEED_FAIL:-}" = "1" ] && exit 1',
      'fi',
      'exit 0',
      '',
    ].join('\n'),
  );
  chmodSync(fake, 0o755);
});

function run(extra: Record<string, string> = {}) {
  return spawnSync('sh', [entrypoint], {
    env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, DB_PATH: dbPath, NPM_LOG: log, ...extra },
    encoding: 'utf8',
  });
}

const calls = () => readFileSync(log, 'utf8').split('\n').filter(Boolean);

describe('docker compose setup', () => {
  it('AC-RTAWDC-01 compose builds the image and publishes port 3001', () => {
    expect(compose).toMatch(/build:\s*\.\s*$/m);
    expect(compose).toMatch(/["']3001:3001["']/);
    expect(dockerfile).toMatch(/FROM node:24/);
    expect(dockerfile).toContain('npm ci');
    expect(dockerfile).toContain('npm run build');
    expect(dockerfile).toMatch(/EXPOSE 3001/);
    expect(dockerfile).not.toContain('npm run dev');
  });

  it('AC-RTAWDC-02 entrypoint seeds when the database is missing', () => {
    const r = run();
    expect(r.status).toBe(0);
    expect(calls()).toEqual(['run seed', 'start']);
    expect(existsSync(dbPath)).toBe(true);
    expect(existsSync(`${dbPath}.seeding`)).toBe(false);
  });

  it('AC-RTAWDC-03 entrypoint keeps an existing database and compose declares the data volume', () => {
    spawnSync('mkdir', ['-p', join(dir, 'data')]);
    writeFileSync(dbPath, 'booking');
    const r = run();
    expect(r.status).toBe(0);
    expect(calls()).toEqual(['start']);
    expect(readFileSync(dbPath, 'utf8')).toBe('booking');
    expect(compose).toMatch(/room-data:\/app\/data/);
    expect(compose).toMatch(/^volumes:\n\s+room-data:/m);
  });

  it('AC-RTAWDC-06 failed seed leaves no database and the next start reseeds', () => {
    const failed = run({ FAKE_SEED_FAIL: '1' });
    expect(failed.status).not.toBe(0);
    expect(calls()).toEqual(['run seed']);
    expect(existsSync(dbPath)).toBe(false);
    expect(existsSync(`${dbPath}.seeding`)).toBe(false);
    const retry = run();
    expect(retry.status).toBe(0);
    expect(calls()).toEqual(['run seed', 'run seed', 'start']);
    expect(existsSync(dbPath)).toBe(true);
  });

  it('AC-RTAWDC-04 compose passes APP_NOW with an empty default', () => {
    expect(compose).toContain('APP_NOW: ${APP_NOW:-}');
  });

  it('AC-RTAWDC-01 .dockerignore excludes build output and local data', () => {
    const lines = dockerignore.split('\n');
    for (const entry of ['node_modules', 'dist', 'data']) expect(lines).toContain(entry);
  });
});
