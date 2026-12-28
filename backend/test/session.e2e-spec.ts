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

  it("5 ta xato paroldan keyin to'g'ri parol ham vaqtincha bloklanadi", async () => {
    for (let i = 0; i < 5; i += 1) {
      await ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password: 'xato-parol' }).expect(401);
    }
    await ctx.http().post('/api/v1/auth/login').send({ login: 'admin', password: PASSWORD }).expect(429);
  });
});
