import { EntityManager } from 'typeorm';
import { createAdmin, createTestApp, TestContext } from './helpers';

describe('Demo rejimi', () => {
  let ctx: TestContext;
  let token: string;
  const call = (method: 'get' | 'post' | 'put', path: string) => ctx.http()[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    ctx = await createTestApp();
    token = await createAdmin(ctx);
  });
  afterEach(() => delete process.env.DEMO_MODE);
  afterAll(() => ctx.close());

  it("o'qish ochiq, yozish yopiq", async () => {
    process.env.DEMO_MODE = 'true';
    await call('get', '/me').expect(200);
    const res = await call('post', '/admin/rooms').send({ name: 'Demo xona', capacity: 10 }).expect(403);
    expect(res.body.error.message).toContain('demo');
    await call('put', '/me/settings').send({ theme: 'dark' }).expect(403);
  });

  it('demo rejimida logout boshqa mehmonni chiqarib yubormaydi', async () => {
    process.env.DEMO_MODE = 'true';
    await call('post', '/auth/logout').expect(204);
    await call('get', '/me').expect(200);
  });

  it("DEMO_MODE bo'lmasa yozish oddiy ishlaydi", async () => {
    await call('post', '/admin/rooms').send({ name: 'Oddiy xona', capacity: 10 }).expect(201);
  });

  describe('sanalarni surish', () => {
    let em: EntityManager;
    let shift: (em: EntityManager, today: string) => Promise<number>;
    const joined = async () => (await em.query(`SELECT to_char(min(created_at), 'YYYY-MM-DD') AS d, count(*)::int AS n FROM users`))[0];

    beforeAll(async () => {
      em = ctx.ds.manager;
      shift = (await import('../src/demo/shift-dates')).shiftDemoDates;
      await em.query(`UPDATE users SET created_at = '2026-12-28T06:00:00Z'`);
    });

    it("demo_state bo'lmasa hech narsa o'zgarmaydi", async () => {
      expect(await shift(em, '2027-03-01')).toBe(0);
      expect((await joined()).d).toBe('2026-12-28');
    });

    it("faqat to'liq haftalarga suradi va ikkinchi marta surmaydi", async () => {
      await em.query('CREATE TABLE demo_state (anchor date NOT NULL)');
      await em.query(`INSERT INTO demo_state VALUES ('2026-12-28')`);
      expect(await shift(em, '2027-01-03')).toBe(0);
      expect(await shift(em, '2027-01-19')).toBe(21);
      expect(await shift(em, '2027-01-19')).toBe(0);
      expect((await joined()).d).toBe('2027-01-18');
    });
  });
});
