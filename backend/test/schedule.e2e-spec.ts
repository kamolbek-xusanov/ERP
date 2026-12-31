import { GroupsService } from '../src/groups/groups.service';
import { TestContext, adminApi, createAdmin, createTestApp, groupBody } from './helpers';

describe('Guruh va jadval', () => {
  let ctx: TestContext;
  let api: ReturnType<typeof adminApi>;
  let seq = 0;
  const uniq = (prefix: string) => `${prefix}${++seq}`;
  const statuses = (list: { status: number }[]) => list.map((r) => r.status).sort();

  beforeAll(async () => {
    ctx = await createTestApp();
    api = adminApi(ctx, await createAdmin(ctx));
  });
  afterAll(() => ctx?.close());

  it('bitta xona bir vaqtda ikki guruhga berilmaydi', async () => {
    const roomId = await api.room(uniq('Xona '), 10);
    await api.post('/groups', groupBody(await api.teacher(uniq('ustoz')), { roomId })).expect(201);
    const res = await api.post('/groups', groupBody(await api.teacher(uniq('ustoz')), { roomId })).expect(409);
    expect(res.body.error.message).toContain('band');
  });

  it('ustoz bir vaqtda ikki guruhda dars bera olmaydi', async () => {
    const teacherId = await api.teacher(uniq('ustoz'));
    await api.post('/groups', groupBody(teacherId)).expect(201);
    await api.post('/groups', groupBody(teacherId)).expect(409);
    await api.post('/groups', groupBody(teacherId, { start: '16:00' })).expect(201);
  });

  it("xona band bo'lsa, guruhdan hech narsa saqlanmaydi (tranzaksiya)", async () => {
    const roomId = await api.room(uniq('Xona '), 10);
    await api.post('/groups', groupBody(await api.teacher(uniq('ustoz')), { roomId, days: ['WED'] })).expect(201);
    const name = uniq('Yarim qolgan ');
    await api.post('/groups', groupBody(await api.teacher(uniq('ustoz')), { roomId, name })).expect(409);
    const [{ count }] = await ctx.ds.query('SELECT COUNT(*)::int AS count FROM groups WHERE name = $1', [name]);
    expect(count).toBe(0);
  });

  it("parallel so'rovlar: xona faqat bittasiga beriladi", async () => {
    const roomId = await api.room(uniq('Xona '), 10);
    const teachers = [await api.teacher(uniq('ustoz')), await api.teacher(uniq('ustoz')), await api.teacher(uniq('ustoz'))];
    const res = await Promise.all(teachers.map((t) => api.post('/groups', groupBody(t, { roomId }))));
    expect(statuses(res)).toEqual([201, 409, 409]);
  });

  it("parallel so'rovlar: ustoz faqat bitta guruhga biriktiriladi", async () => {
    const teacherId = await api.teacher(uniq('ustoz'));
    const res = await Promise.all([1, 2, 3, 4].map(() => api.post('/groups', groupBody(teacherId))));
    expect(statuses(res)).toEqual([201, 409, 409, 409]);
  });

  it("parallel so'rovlar: guruh sig'imidan oshmaydi", async () => {
    const roomId = await api.room(uniq('Xona '), 2);
    const group = await api.post('/groups', groupBody(await api.teacher(uniq('ustoz')), { roomId })).expect(201);
    const students: string[] = [];
    for (let i = 0; i < 5; i += 1) students.push(await api.student(uniq('oquvchi')));
    const res = await Promise.all(students.map((id) => api.post(`/students/${id}/enrol`, { groupId: group.body.id })));
    expect(statuses(res)).toEqual([204, 204, 409, 409, 409]);
  });

  it("o'quvchi qo'shilayotgan paytda xona sig'imini undan pastga tushirib bo'lmaydi", async () => {
    const name = uniq('Xona ');
    const roomId = await api.room(name, 2);
    const group = await api.post('/groups', groupBody(await api.teacher(uniq('ustoz')), { roomId })).expect(201);
    const students = [await api.student(uniq('oquvchi')), await api.student(uniq('oquvchi'))];
    const groups = ctx.app.get(GroupsService);

    // Ikki o'quvchi qo'shildi, lekin tranzaksiya hali yopilmadi: PUT shu payt keladi va kutishi kerak.
    let shrink: Promise<{ status: number }>;
    await ctx.ds.transaction(async (em) => {
      for (const id of students) await groups.addMemberTx(em, group.body.id, id);
      shrink = api.put(`/rooms/${roomId}`, { name, capacity: 1 }).then((r) => r);
      await new Promise((done) => setTimeout(done, 500));
    });
    expect((await shrink).status).toBe(409);
    await api.put(`/rooms/${roomId}`, { name, capacity: 3 }).expect(200);
  });

  it("noto'g'ri sana 500 emas, 422 qaytaradi", async () => {
    const res = await api.post('/groups', groupBody(await api.teacher(uniq('ustoz')), { dueDate: '2099-13-45' }));
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toHaveProperty('dueDate');
  });
});
