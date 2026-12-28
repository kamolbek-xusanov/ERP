import { PASSWORD, TestContext, adminApi, bearer, createAdmin, createTestApp, login } from './helpers';

describe('Kirish va rollar', () => {
  let ctx: TestContext;
  let admin: string;
  let api: ReturnType<typeof adminApi>;
  let studentId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    admin = await createAdmin(ctx);
    api = adminApi(ctx, admin);
    studentId = await api.student('oquvchi.bir');
    await api.teacher('ustoz.bir');
  });
  afterAll(() => ctx?.close());

  it("tokensiz so'rov 401 oladi", () => ctx.http().get('/api/v1/me').expect(401));

  it("noto'g'ri parol va yo'q login bir xil xabar beradi", async () => {
    const wrong = await ctx.http().post('/api/v1/auth/login').send({ login: 'oquvchi.bir', password: 'xato-parol' }).expect(401);
    const missing = await ctx.http().post('/api/v1/auth/login').send({ login: 'bunday.yoq', password: 'xato-parol' }).expect(401);
    expect(wrong.body.error.message).toBe(missing.body.error.message);
  });

  it("o'quvchi admin va ustoz yo'llariga kira olmaydi", async () => {
    const token = await login(ctx, 'oquvchi.bir');
    await ctx.http().get('/api/v1/admin/students').set(bearer(token)).expect(403);
    await ctx.http().get('/api/v1/teacher/dashboard').set(bearer(token)).expect(403);
    await ctx.http().get('/api/v1/student/dashboard').set(bearer(token)).expect(200);
  });

  it("bazada parol faqat bcrypt xesh ko'rinishida turadi", async () => {
    const [row] = await ctx.ds.query('SELECT * FROM users WHERE id = $1', [studentId]);
    expect(row.password_hash).toMatch(/^\$2[aby]\$12\$/);
    expect(JSON.stringify(row)).not.toContain(PASSWORD);
    expect(Object.keys(row)).not.toContain('credential_enc');
  });

  it("ro'yxatlar parolni ham, xeshni ham qaytarmaydi", async () => {
    for (const path of ['/students', '/teachers']) {
      const res = await api.get(path).expect(200);
      expect(res.body.length).toBeGreaterThan(0);
      for (const row of res.body) {
        expect(row).not.toHaveProperty('password');
        expect(row).not.toHaveProperty('passwordHash');
      }
    }
  });

  it('admin parolni yangilasa, eski sessiya va eski parol ishlamaydi', async () => {
    const old = await login(ctx, 'ustoz.bir');
    const [{ id }] = (await api.get('/teachers')).body;
    await api.put(`/teachers/${id}/account`, { password: 'YangiParol1' }).expect(204);
    await ctx.http().get('/api/v1/me').set(bearer(old)).expect(401);
    await ctx.http().post('/api/v1/auth/login').send({ login: 'ustoz.bir', password: PASSWORD }).expect(401);
    await login(ctx, 'ustoz.bir', 'YangiParol1');
  });
});
