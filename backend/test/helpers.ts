import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { randomBytes } from 'crypto';
import { Client } from 'pg';
import request from 'supertest';
import { DataSource } from 'typeorm';

export interface TestContext {
  app: NestExpressApplication;
  ds: DataSource;
  http: () => ReturnType<typeof request>;
  close: () => Promise<void>;
}

/** Har test fayli o'zining bo'sh bazasida ishlaydi (bitta faylda bir marta chaqiriladi). Jadvallar haqiqiy migratsiyalar bilan yaratiladi. */
export async function createTestApp(): Promise<TestContext> {
  const server = process.env.TEST_DATABASE_URL;
  const name = `eduvia_test_${randomBytes(6).toString('hex')}`;
  const admin = new Client({ connectionString: server });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  const url = new URL(server);
  url.pathname = `/${name}`;
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: url.toString(),
    DB_SYNC: 'false',
    DB_SSL: 'false',
    JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
    JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
    CORS_ORIGINS: '',
  });

  // Sozlamalar import paytida o'qiladi, shuning uchun modul env'dan keyin yuklanadi.
  const { default: migrations } = await import('../src/database/data-source');
  await migrations.initialize();
  await migrations.runMigrations({ transaction: 'each' });
  await migrations.destroy();

  const { AppModule } = await import('../src/app.module');
  const { configureApp } = await import('../src/app.setup');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.listen(0, '127.0.0.1');

  return {
    app,
    ds: app.get(DataSource),
    http: () => request(app.getHttpServer()),
    close: async () => {
      await app.close();
      const client = new Client({ connectionString: server });
      await client.connect();
      await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await client.end();
    },
  };
}

export const PASSWORD = 'Parol12345';
let phone = 1000000;
export const nextPhone = () => `+998 90 ${String(++phone).replace(/^(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3')}`;

export async function createAdmin(ctx: TestContext) {
  const { hashPassword } = await import('../src/common/utils');
  const { Role } = await import('../src/common/enums');
  const { User } = await import('../src/database/entities');
  const em = ctx.ds.manager;
  await em.save(em.create(User, { role: Role.ADMIN, login: 'admin', fullName: 'Test Admin', passwordHash: await hashPassword(PASSWORD) }));
  return login(ctx, 'admin');
}

export async function login(ctx: TestContext, name: string, password = PASSWORD): Promise<string> {
  const res = await ctx.http().post('/api/v1/auth/login').send({ login: name, password }).expect(200);
  return res.body.token;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export function adminApi(ctx: TestContext, token: string) {
  const post = (path: string, body: object) => ctx.http().post(`/api/v1/admin${path}`).set(bearer(token)).send(body);
  const account = (login: string, fullName: string) => ({ login, fullName, phone: nextPhone(), password: PASSWORD });
  return {
    post,
    get: (path: string) => ctx.http().get(`/api/v1/admin${path}`).set(bearer(token)),
    put: (path: string, body: object) => ctx.http().put(`/api/v1/admin${path}`).set(bearer(token)).send(body),
    teacher: async (name: string) => (await post('/teachers', account(name, 'Test Ustoz')).expect(201)).body.id as string,
    student: async (name: string, groupIds: string[] = []) =>
      (await post('/students', { ...account(name, "Test O'quvchi"), groupIds }).expect(201)).body.id as string,
    room: async (name: string, capacity: number) => (await post('/rooms', { name, capacity }).expect(201)).body.id as string,
  };
}

export const groupBody = (teacherId: string, over: object = {}) => ({
  name: 'Backend guruhi',
  course: 'NestJS',
  teacherId,
  days: ['MON', 'WED'],
  start: '18:00',
  amount: 500000,
  dueDate: '2099-01-10',
  ...over,
});
