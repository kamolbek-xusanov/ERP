// TEST_DATABASE_URL berilsa (masalan CI'da) o'sha server ishlatiladi.
// Berilmasa vaqtinchalik PostgreSQL ko'tariladi va test tugagach o'chiriladi.
import { mkdtemp } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const freePort = () =>
  new Promise((ok, fail) => {
    const s = createServer();
    s.once('error', fail);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

export default async function setup() {
  if (process.env.TEST_DATABASE_URL) return;
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const root = resolve('.localdb');
  mkdirSync(root + '-test', { recursive: true });
  const port = await freePort();
  const pg = new EmbeddedPostgres({
    databaseDir: join(await mkdtemp(join(root + '-test', 'run-')), 'data'),
    port,
    user: 'eduvia',
    password: 'eduvia',
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1', '-c', 'fsync=off'],
    onLog: () => undefined,
  });
  await pg.initialise();
  await pg.start();
  globalThis.__EDUVIA_PG__ = pg;
  process.env.TEST_DATABASE_URL = `postgres://eduvia:eduvia@127.0.0.1:${port}/postgres`;
}
