import { TestContext, adminApi, bearer, createAdmin, createTestApp, groupBody, login } from './helpers';

describe("To'lovlar", () => {
  let ctx: TestContext;
  let api: ReturnType<typeof adminApi>;
  let groupId: string;
  let ali: string;
  let vali: string;
  const payment = (studentId: string, over: object = {}) => ({ studentId, groupId, amount: 500000, paidAt: '2026-12-01', method: 'Naqd', ...over });

  beforeAll(async () => {
    ctx = await createTestApp();
    api = adminApi(ctx, await createAdmin(ctx));
    groupId = (await api.post('/groups', groupBody(await api.teacher('ustoz.tolov'))).expect(201)).body.id;
    ali = await api.student('ali.tolov', [groupId]);
    vali = await api.student('vali.tolov', [groupId]);
  });
  afterAll(() => ctx?.close());

  it("to'lov yoziladi va o'quvchi faqat o'zinikini ko'radi", async () => {
    await api.post('/payments', payment(ali)).expect(201);
    const mine = await ctx.http().get('/api/v1/student/payments').set(bearer(await login(ctx, 'ali.tolov'))).expect(200);
    expect(mine.body).toMatchObject({ total: 500000, count: 1 });
    const other = await ctx.http().get('/api/v1/student/payments').set(bearer(await login(ctx, 'vali.tolov'))).expect(200);
    expect(other.body).toMatchObject({ total: 0, count: 0 });
  });

  it("guruhda bo'lmagan o'quvchiga to'lov yozilmaydi", async () => {
    await api.post('/payments', payment(await api.student('begona.tolov'))).expect(409);
  });

  it("minimal summadan kam va noto'g'ri sana rad etiladi", async () => {
    await api.post('/payments', payment(vali, { amount: 5000 })).expect(422);
    await api.post('/payments', payment(vali, { paidAt: '2026-02-31' })).expect(422);
  });

  it("to'lov admin jurnaliga yoziladi", async () => {
    const logs = await api.get('/audit-logs').expect(200);
    expect(logs.body.map((l: { action: string }) => l.action)).toContain('payment.recorded');
  });

  it("bekor qilingan to'lov tarixda qoladi, lekin hisobga kirmaydi", async () => {
    const id = (await api.post('/payments', payment(vali, { amount: 900000 })).expect(201)).body.id;
    const token = await login(ctx, 'vali.tolov');
    const total = async () => (await ctx.http().get('/api/v1/student/payments').set(bearer(token)).expect(200)).body.total;
    expect(await total()).toBe(900000);
    await api.post(`/payments/${id}/void`, { reason: ' ' }).expect(422);
    const res = await Promise.all([1, 2].map(() => api.post(`/payments/${id}/void`, { reason: 'Summa xato yozilgan' })));
    expect(res.map((r) => r.status).sort()).toEqual([204, 409]);
    expect(await total()).toBe(0);

    const history = await api.get('/payments/history?limit=50').expect(200);
    expect(history.body.find((p: { id: string }) => p.id === id)).toMatchObject({ amount: 900000, voidReason: 'Summa xato yozilgan', voidedAt: expect.any(String) });
    const stats = (await api.get('/dashboard/stats').expect(200)).body;
    expect(stats.recentPayments.map((p: { id: string }) => p.id)).not.toContain(id);
    await ctx.http().post(`/api/v1/admin/payments/${id}/void`).set(bearer(token)).send({ reason: 'Menga kerak' }).expect(403);
  });

  it("o'quvchi to'lov yoza olmaydi", async () => {
    await ctx.http().post('/api/v1/admin/payments').set(bearer(await login(ctx, 'ali.tolov'))).send(payment(ali)).expect(403);
  });
});
