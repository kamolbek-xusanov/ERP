// Brauzer testlari uchun API: bo'sh vaqtinchalik baza, migratsiyalar, demo ma'lumot, so'ng server.
// Oldin `npm run build` kerak. TEST_DATABASE_URL berilsa (masalan CI'da) o'sha server ishlatiladi.
// Haqiqiy .env dagi bazaga tegmaydi: DATABASE_URL shu yerda almashtiriladi.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = join(root, '.localdb-test');
mkdirSync(base, { recursive: true });
const dir = mkdtempSync(join(base, 'browser-'));

let server = process.env.TEST_DATABASE_URL;
let local = null;
if (!server) {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const port = Number(process.env.E2E_DB_PORT ?? 5434);
  local = new EmbeddedPostgres({
    databaseDir: join(dir, 'data'),
    port,
    user: 'eduvia',
    password: 'eduvia',
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1', '-c', 'fsync=off'],
    onLog: () => undefined,
  });
  await local.initialise();
  await local.start();
  server = `postgres://eduvia:eduvia@127.0.0.1:${port}/postgres`;
}

const name = `eduvia_browser_${randomBytes(6).toString('hex')}`;
const admin = new pg.Client({ connectionString: server });
await admin.connect();
await admin.query(`CREATE DATABASE ${name}`);
await admin.end();
const url = new URL(server);
url.pathname = `/${name}`;

const env = {
  ...process.env,
  NODE_ENV: 'test',
  PORT: process.env.E2E_API_PORT ?? '3100',
  DATABASE_URL: url.toString(),
  DB_SYNC: 'false',
  DB_SSL: 'false',
  JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
  JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
  CORS_ORIGINS: process.env.E2E_WEB_ORIGIN ?? 'http://localhost:5174',
  UPLOAD_DIR: join(dir, 'uploads'),
};
const node = (...args) => {
  const { status } = spawnSync(process.execPath, args, { cwd: root, env, stdio: ['ignore', 'ignore', 'inherit'] });
  if (status !== 0) throw new Error(`${args.join(' ')} xato bilan tugadi`);
};

let api;
const stop = async (code) => {
  api?.kill();
  await local?.stop();
  process.exit(code);
};
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

try {
  node('node_modules/typeorm/cli.js', 'migration:run', '-d', 'dist/database/data-source.js');
  node('dist/database/seed.js');
  api = spawn(process.execPath, ['dist/main.js'], { cwd: root, env, stdio: 'inherit' });
  api.on('exit', (code) => stop(code ?? 0));
} catch (err) {
  console.error(err);
  await stop(1);
}
