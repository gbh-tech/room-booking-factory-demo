import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function runEntrypoint(opts: { existing?: string; failSeed?: boolean; dir?: string }) {
  const dir = opts.dir ?? mkdtempSync(join(tmpdir(), "entrypoint-"));
  if (!opts.dir) dirs.push(dir);
  const bin = join(dir, "bin");
  mkdirSync(bin, { recursive: true });
  mkdirSync(join(dir, "data"), { recursive: true });
  const log = join(dir, "npm.log");
  const dbPath = join(dir, "data", "rooms.db");
  writeFileSync(
    join(bin, "npm"),
    [
      "#!/bin/sh",
      `echo "$*" >> "${log}"`,
      'if [ "$*" = "run seed" ]; then',
      '  echo seeded > "$DB_PATH"',
      '  if [ "${FAKE_SEED_FAIL:-}" = "1" ]; then exit 1; fi',
      "fi",
      "exit 0",
      "",
    ].join("\n"),
  );
  chmodSync(join(bin, "npm"), 0o755);
  if (opts.existing !== undefined) writeFileSync(dbPath, opts.existing);
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    DB_PATH: dbPath,
  };
  if (opts.failSeed) env.FAKE_SEED_FAIL = "1";
  else delete env.FAKE_SEED_FAIL;
  const res = spawnSync("sh", [join(root, "docker/entrypoint.sh")], { env, encoding: "utf8" });
  const lines = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [];
  return { res, lines, dbPath, dir };
}

describe("docker compose setup", () => {
  it("AC-RTAWDC-01: compose builds the image and publishes port 3001", () => {
    const compose = read("docker-compose.yml");
    expect(compose).toContain("build: .");
    expect(compose).toContain("3001:3001");
    const docker = read("Dockerfile");
    expect(docker).toContain("node:24");
    expect(docker).toContain("npm ci");
    expect(docker).toContain("npm run build");
    expect(docker).toContain("EXPOSE 3001");
    expect(docker).not.toContain("npm run dev");
    const ignore = read(".dockerignore");
    for (const entry of ["node_modules", "dist", "data"]) expect(ignore).toContain(entry);
  });

  it("AC-RTAWDC-02: first start seeds then starts", () => {
    const { res, lines, dbPath } = runEntrypoint({});
    expect(res.status).toBe(0);
    expect(lines).toEqual(["run seed", "start"]);
    expect(existsSync(dbPath)).toBe(true);
    expect(existsSync(`${dbPath}.seeding`)).toBe(false);
  });

  it("AC-RTAWDC-03: existing data is kept and not reseeded", () => {
    const { res, lines, dbPath } = runEntrypoint({ existing: "my booking" });
    expect(res.status).toBe(0);
    expect(lines).toEqual(["start"]);
    expect(readFileSync(dbPath, "utf8")).toBe("my booking");
    const compose = read("docker-compose.yml");
    expect(compose).toContain("room-data:/app/data");
    expect(compose).toMatch(/^volumes:\s*\n\s+room-data:/m);
  });

  it("AC-RTAWDC-04: compose passes APP_NOW with an empty default", () => {
    expect(read("docker-compose.yml")).toContain("APP_NOW: ${APP_NOW:-}");
  });

  it("AC-RTAWDC-05: README documents running with Docker Compose", () => {
    const readme = read("README.md");
    for (const s of [
      "## Run with Docker",
      "docker compose up --build",
      "http://localhost:3001",
      "room-data",
      "docker compose down -v",
    ])
      expect(readme).toContain(s);
  });

  it("AC-RTAWDC-06: failed seed leaves no database and is retried", () => {
    const first = runEntrypoint({ failSeed: true });
    expect(first.res.status).not.toBe(0);
    expect(first.res.stderr).toContain("Seeding failed");
    expect(first.lines).toEqual(["run seed"]);
    expect(existsSync(first.dbPath)).toBe(false);
    expect(existsSync(`${first.dbPath}.seeding`)).toBe(false);

    const second = runEntrypoint({ dir: first.dir });
    expect(second.res.status).toBe(0);
    expect(second.lines).toEqual(["run seed", "run seed", "start"]);
  });
});
