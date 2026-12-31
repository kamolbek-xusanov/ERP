import { PASSWORD, TestContext, bearer, createAdmin, createTestApp, login } from './helpers';

describe('Sessiya', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
    await createAdmin(ctx);
  });
  afterAll(() => ctx?.close());

  it('refresh yangi token beradi, logout hammasini bekor qiladi', async () => {
    const { body } = await ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password: PASSWORD }).expect(200);
    const next = await ctx.http().post('/api/v1/auth/refresh').send({ refreshToken: body.refreshToken }).expect(200);
    await ctx.http().get('/api/v1/me').set(bearer(next.body.token)).expect(200);
    await ctx.http().post('/api/v1/auth/logout').set(bearer(next.body.token)).expect(204);
    await ctx.http().get('/api/v1/me').set(bearer(next.body.token)).expect(401);
    await ctx.http().post('/api/v1/auth/refresh').send({ refreshToken: next.body.refreshToken }).expect(401);
  });

  it("access token refresh o'rnida ishlamaydi", async () => {
    const token = await login(ctx, 'admin');
    await ctx.http().post('/api/v1/auth/refresh').send({ refreshToken: token }).expect(401);
  });

  it("refresh token bir martalik: eski nusxasi qayta ishlatilsa, hamma sessiya yopiladi", async () => {
    const { body } = await ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password: PASSWORD }).expect(200);
    const refresh = (refreshToken: string) => ctx.http().post('/api/v1/auth/refresh').send({ refreshToken });
    const next = await refresh(body.refreshToken).expect(200);
    await ctx.ds.query("UPDATE refresh_tokens SET used_at = now() - interval '5 minutes' WHERE used_at IS NOT NULL");

    await refresh(body.refreshToken).expect(401);
    await ctx.http().get('/api/v1/me').set(bearer(next.body.token)).expect(401);
    await refresh(next.body.refreshToken).expect(401);
  });

  it('ikki varaq bir vaqtda yangilasa, ikkalasi ham tizimda qoladi', async () => {
    const { body } = await ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password: PASSWORD }).expect(200);
    const res = await Promise.all([1, 2, 3].map(() => ctx.http().post('/api/v1/auth/refresh').send({ refreshToken: body.refreshToken })));
    expect(res.map((r) => r.status)).toEqual([200, 200, 200]);
    for (const r of res) await ctx.http().get('/api/v1/me').set(bearer(r.body.token)).expect(200);
  });

  it("5 ta xato paroldan keyin to'g'ri parol ham vaqtincha bloklanadi", async () => {
    for (let i = 0; i < 5; i += 1) {
      await ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password: 'xato-parol' }).expect(401);
    }
    await ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password: PASSWORD }).expect(429);
  });
});
