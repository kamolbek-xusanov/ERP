import { TestContext, adminApi, bearer, createAdmin, createTestApp, groupBody, login } from './helpers';

const day = (offset: number) => new Date(Date.now() + 5 * 3600000 + offset * 86400000).toISOString().slice(0, 10);

describe("Guruhdan chiqish, guruhni tahrirlash va yopish", () => {
  let ctx: TestContext;
  let token: string;
  let api: ReturnType<typeof adminApi>;
  let seq = 0;
  const uniq = (prefix: string) => `${prefix}${++seq}`;
  const remove = (studentId: string, groupId: string) => ctx.http().delete(`/api/v1/admin/students/${studentId}/groups/${groupId}`).set(bearer(token));
  const debtors = async (groupId: string) => (await api.get(`/debtors?groupId=${groupId}`).expect(200)).body;
  const pay = (studentId: string, groupId: string, amount: number) => api.post('/payments', { studentId, groupId, amount, paidAt: day(0), method: 'Naqd' });
  const newGroup = async (over: object = {}) => {
    const teacherId = await api.teacher(uniq('ustoz.g'));
    const { body } = await api.post('/groups', groupBody(teacherId, { dueDate: day(10), ...over })).expect(201);
    return { id: body.id as string, teacherId };
  };
  /** 60 kun oldin qo'shilgan o'quvchi va 30 kun oldin muddati o'tgan 500 000 so'mlik davr. */
  const withDebt = async () => {
    const group = await newGroup();
    const studentId = await api.student(uniq('oquvchi.g'), [group.id]);
    await ctx.ds.query('UPDATE group_members SET joined_at = $1 WHERE group_id = $2', [day(-60), group.id]);
    await ctx.ds.query('INSERT INTO payment_periods (group_id, due_date, amount) VALUES ($1, $2, 500000)', [group.id, day(-30)]);
    return { ...group, studentId };
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    token = await createAdmin(ctx);
    api = adminApi(ctx, token);
  });
  afterAll(() => ctx?.close());

  it("guruhdan chiqqan o'quvchining qarzi qoladi va uni to'lash mumkin", async () => {
    const g = await withDebt();
    await remove(g.studentId, g.id).expect(204);
    expect(await debtors(g.id)).toEqual([expect.objectContaining({ studentId: g.studentId, debt: 500000, former: true })]);
    await pay(g.studentId, g.id, 500000).expect(201);
    expect(await debtors(g.id)).toEqual([]);
  });

  it("chiqqandan keyingi davr uchun pul so'ralmaydi, qayta qo'shilsa eski davr ikki marta sanalmaydi", async () => {
    const g = await withDebt();
    await remove(g.studentId, g.id).expect(204);
    await ctx.ds.query('UPDATE group_departures SET left_at = $1 WHERE group_id = $2', [day(-20), g.id]);
    await ctx.ds.query('INSERT INTO payment_periods (group_id, due_date, amount) VALUES ($1, $2, 700000)', [g.id, day(-10)]);
    expect(await debtors(g.id)).toMatchObject([{ debt: 500000 }]);
    await api.post(`/students/${g.studentId}/enrol`, { groupId: g.id }).expect(204);
    expect(await debtors(g.id)).toMatchObject([{ debt: 500000, former: false }]);
  });

  it("hech qachon a'zo bo'lmagan o'quvchiga to'lov yozilmaydi", async () => {
    const g = await newGroup();
    await pay(await api.student(uniq('begona.g')), g.id, 500000).expect(409);
  });

  it("guruh nomi va ustozi o'zgaradi, jadval berilmasa o'z joyida qoladi", async () => {
    const g = await newGroup();
    const teacherId = await api.teacher(uniq('ustoz.g'));
    const res = await api.put(`/groups/${g.id}`, { name: 'Yangi nom', course: 'Express', teacherId }).expect(200);
    expect(res.body).toMatchObject({ name: 'Yangi nom', course: 'Express', teacher: { id: teacherId } });
    expect(res.body.schedule.map((s: { day: string; start: string }) => `${s.day} ${s.start}`)).toEqual(['MON 18:00', 'WED 18:00']);
  });

  it("jadval o'zgarganda guruh o'zi bilan emas, boshqalar bilan to'qnashadi va xatoda eskisi saqlanadi", async () => {
    const roomId = await api.room(uniq('Xona g'), 10);
    const a = await newGroup({ roomId });
    const b = await newGroup({ roomId, start: '16:00' });
    const edit = (g: { id: string; teacherId: string }, schedule: object, teacherId = g.teacherId) =>
      api.put(`/groups/${g.id}`, { name: 'Tahrir', course: 'NestJS', teacherId, schedule });
    await edit(a, { days: ['MON', 'FRI'], start: '18:00', roomId }).expect(200);
    await edit(b, { days: ['FRI'], start: '18:00', roomId }).expect(409);
    await edit(b, { days: ['FRI'], start: '18:00' }, a.teacherId).expect(409);
    await api.put(`/groups/${b.id}`, { name: 'Tahrir', course: 'NestJS', teacherId: 'xato' }).expect(422);
    const rows = await ctx.ds.query('SELECT day, start_time, room_id FROM group_schedule WHERE group_id = $1 ORDER BY day', [b.id]);
    expect(rows).toEqual([
      { day: 'MON', start_time: '16:00', room_id: roomId },
      { day: 'WED', start_time: '16:00', room_id: roomId },
    ]);
    const free = async (except = '') => (await api.get(`/rooms/free?days=FRI&start=18:00${except}`).expect(200)).body;
    expect(await free()).not.toContain(roomId);
    expect(await free(`&exceptGroupId=${a.id}`)).toContain(roomId);
  });

  it("o'quvchilar sig'maydigan xonaga ko'chirib bo'lmaydi", async () => {
    const g = await newGroup();
    await api.student(uniq('oquvchi.g'), [g.id]);
    await api.student(uniq('oquvchi.g'), [g.id]);
    const roomId = await api.room(uniq('Kichik g'), 1);
    const res = await api.put(`/groups/${g.id}`, { name: 'Tahrir', course: 'NestJS', teacherId: g.teacherId, schedule: { days: ['MON'], start: '18:00', roomId } });
    expect(res.status).toBe(409);
  });

  it("guruh yopilsa eski qarz qoladi, xona bo'shaydi va guruhda boshqa amal bajarilmaydi", async () => {
    const roomId = await api.room(uniq('Xona g'), 10);
    const g = await withDebt();
    await api.put(`/groups/${g.id}`, { name: 'Yopiladigan', course: 'NestJS', teacherId: g.teacherId, schedule: { days: ['TUE'], start: '10:00', roomId } }).expect(200);
    await api.post(`/groups/${g.id}/close`, {}).expect(204);

    expect(await debtors(g.id)).toMatchObject([{ debt: 500000, former: true }]);
    const periods = await ctx.ds.query('SELECT due_date::text AS due FROM payment_periods WHERE group_id = $1', [g.id]);
    expect(periods).toEqual([{ due: day(-30) }]);
    expect((await api.get('/groups').expect(200)).body.map((x: { id: string }) => x.id)).not.toContain(g.id);
    await newGroup({ days: ['TUE'], start: '10:00', roomId });

    await api.post(`/groups/${g.id}/close`, {}).expect(409);
    await api.put(`/groups/${g.id}/payment-plan`, { amount: 500000, dueDate: day(5) }).expect(409);
    await api.post(`/students/${await api.student(uniq('oquvchi.g'))}/enrol`, { groupId: g.id }).expect(409);
    const [{ login: teacher }] = await ctx.ds.query('SELECT login FROM users WHERE id = $1', [g.teacherId]);
    await ctx.http().post('/api/v1/teacher/lessons').set(bearer(await login(ctx, teacher))).send({ groupId: g.id, title: 'Yopiq dars' }).expect(409);
    await pay(g.studentId, g.id, 500000).expect(201);
    expect(await debtors(g.id)).toEqual([]);
  });
});
