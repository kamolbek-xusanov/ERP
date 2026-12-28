import { PASSWORD, TestContext, bearer, createAdmin, createTestApp } from './helpers';

describe('Parolni almashtirish', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
    await createAdmin(ctx);
  });
  afterAll(() => ctx?.close());

  it("parol almashsa boshqa qurilma chiqib ketadi, shu qurilma yangi token bilan qoladi", async () => {
    const sign = (password: string) => ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password });
    const other = (await sign(PASSWORD).expect(200)).body;
    const mine = (await sign(PASSWORD).expect(200)).body;
    const change = (token: string, current: string, next: string) => ctx.http().post('/api/v1/me/password').set(bearer(token)).send({ current, next });
    await change(mine.token, 'xato-parol1', 'YangiParol1').expect(422);
    await ctx.http().get('/api/v1/me').set(bearer(other.token)).expect(200);

    const { body } = await change(mine.token, PASSWORD, 'YangiParol1').expect(200);
    await ctx.http().get('/api/v1/me').set(bearer(other.token)).expect(401);
    await ctx.http().post('/api/v1/auth/refresh').send({ refreshToken: other.refreshToken }).expect(401);
    await ctx.http().get('/api/v1/me').set(bearer(body.token)).expect(200);
    await ctx.http().post('/api/v1/auth/refresh').send({ refreshToken: body.refreshToken }).expect(200);
    await sign(PASSWORD).expect(401);
    await sign('YangiParol1').expect(200);
  });
});
