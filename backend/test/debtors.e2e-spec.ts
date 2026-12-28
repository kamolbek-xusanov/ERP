import { TestContext, adminApi, bearer, createAdmin, createTestApp, groupBody, login } from './helpers';

const day = (offset: number) => new Date(Date.now() + 5 * 3600000 + offset * 86400000).toISOString().slice(0, 10);

describe('Qarzdorlar va statistika', () => {
  let ctx: TestContext;
  let api: ReturnType<typeof adminApi>;
  let groupId: string;
  let ali: string;
  let vali: string;
  const pay = (studentId: string, amount: number) => api.post('/payments', { studentId, groupId, amount, paidAt: day(0), method: 'Naqd' }).expect(201);
  const debtors = async () => (await api.get(`/debtors?groupId=${groupId}`).expect(200)).body;
  /** Vaqtni kutmaslik uchun joriy davrni o'tmishga suramiz. */
  const expireCurrent = async (daysAgo: number) => {
    await ctx.ds.query('UPDATE payment_periods SET due_date = $1 WHERE group_id = $2 AND due_date >= $3', [day(-daysAgo), groupId, day(0)]);
    await ctx.ds.query('UPDATE payment_plans SET due_date = $1 WHERE group_id = $2', [day(-daysAgo), groupId]);
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    api = adminApi(ctx, await createAdmin(ctx));
    groupId = (await api.post('/groups', groupBody(await api.teacher('ustoz.qarz'), { dueDate: day(10) })).expect(201)).body.id;
    ali = await api.student('ali.qarz', [groupId]);
    vali = await api.student('vali.qarz', [groupId]);
    await ctx.ds.query('UPDATE group_members SET joined_at = $1', [day(-90)]);
  });
  afterAll(() => ctx?.close());

  it("muddat kelmaguncha qarz yo'q", async () => {
    expect(await debtors()).toEqual([]);
  });

  it("muddati kelmagan rejani tuzatish ikkinchi to'lovni yaratmaydi", async () => {
    await api.put(`/groups/${groupId}/payment-plan`, { amount: 400000, dueDate: day(12) }).expect(200);
    const rows = await ctx.ds.query('SELECT amount FROM payment_periods WHERE group_id = $1', [groupId]);
    expect(rows).toEqual([{ amount: 400000 }]);
  });

  it("muddat o'tgach faqat to'lamagan yoki kam to'lagan ko'rinadi", async () => {
    await pay(ali, 400000);
    await pay(vali, 150000);
    await expireCurrent(35);
    expect(await debtors()).toEqual([expect.objectContaining({ studentId: vali, charged: 400000, paid: 150000, debt: 250000, daysLate: 35 })]);
  });

  it("yangi davr ochilsa eski qarz yo'qolmaydi, ikkinchi davr qo'shiladi", async () => {
    await api.put(`/groups/${groupId}/payment-plan`, { amount: 400000, dueDate: day(5) }).expect(200);
    expect(await debtors()).toHaveLength(1);
    await expireCurrent(3);
    const list = await debtors();
    expect(list.map((d) => [d.studentId, d.debt, d.daysLate])).toEqual([
      [vali, 650000, 35],
      [ali, 400000, 3],
    ]);
  });

  it("keyin qo'shilgan o'quvchidan o'tgan davr so'ralmaydi", async () => {
    const yangi = await api.student('yangi.qarz', [groupId]);
    expect((await debtors()).map((d: { studentId: string }) => d.studentId)).not.toContain(yangi);
  });

  it("dashboard raqamlari to'lov va qarz bilan mos", async () => {
    const { body } = await api.get('/dashboard/stats').expect(200);
    expect(body.revenue).toHaveLength(6);
    expect(body.revenue[5]).toEqual({ month: day(0).slice(0, 7), total: 550000 });
    expect(body.attendance).toHaveLength(8);
    expect(body.debts).toMatchObject({ students: 2, total: 1050000 });
  });

  it("har bir guruh o'z a'zolari, qarzi va bugungi darsi bilan chiqadi", async () => {
    const today = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][new Date(Date.now() + 5 * 3600000).getUTCDay()];
    const other = ['MON', 'TUE', 'WED'].find((d) => d !== today);
    const teacher = await api.teacher('ustoz.bino');
    const make = async (name: string, day: string) =>
      (await api.post('/groups', groupBody(teacher, { name, days: [day], start: '14:00' })).expect(201)).body.id;
    const withLesson = await make('Bugun darsi bor', today);
    const without = await make("Bugun darsi yo'q", other);

    const { body } = await api.get('/dashboard/stats').expect(200);
    const group = (id: string) => body.groups.find((g: { id: string }) => g.id === id);
    expect(group(groupId)).toMatchObject({ members: 3, debt: 1050000, debtors: 2, attendance: null });
    expect(group(withLesson)).toMatchObject({ teacher: 'Test Ustoz', members: 0, debt: 0, debtors: 0, today: [{ start: '14:00', end: '16:00' }] });
    expect(group(without).today).toEqual([]);
    expect(body.debts.activeStudents).toBe(3);
  });

  it("o'quvchi qarzdorlar ro'yxatini ko'ra olmaydi", async () => {
    await ctx.http().get('/api/v1/admin/debtors').set(bearer(await login(ctx, 'ali.qarz'))).expect(403);
  });
});
