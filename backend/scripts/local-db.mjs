// PostgreSQL o'rnatilmagan kompyuterda lokal baza. Docker kerak emas.
// Ishga tushirish: npm run db:local   To'xtatish: Ctrl+C
// Ma'lumotlar .localdb papkasida saqlanadi (git'ga kirmaydi). Faqat ishlab chiqish uchun.
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const port = Number(process.env.LOCAL_DB_PORT ?? 5433);
const databaseDir = resolve(dirname(fileURLToPath(import.meta.url)), '../.localdb');

const pg = new EmbeddedPostgres({
  databaseDir,
  port,
  user: 'eduvia',
  password: 'eduvia',
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
  onLog: () => undefined,
});

const fresh = !existsSync(resolve(databaseDir, 'PG_VERSION'));
if (fresh) await pg.initialise();
await pg.start();
if (fresh) await pg.createDatabase('eduvia');
console.log(`Baza tayyor: postgres://eduvia:eduvia@localhost:${port}/eduvia`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
