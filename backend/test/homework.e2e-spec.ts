import { TestContext, adminApi, bearer, createAdmin, createTestApp, groupBody, login } from './helpers';

describe('Vazifa topshirish', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(() => ctx?.close());

  it("bir vaqtda kelgan so'rovlardan faqat bittasi saqlanadi, qaytarilgach yana topshirish mumkin", async () => {
    const api = adminApi(ctx, await createAdmin(ctx));
    const groupId = (await api.post('/groups', groupBody(await api.teacher('ustoz.vazifa'))).expect(201)).body.id;
    const studentId = await api.student('oquvchi.vazifa', [groupId]);
    const teacher = bearer(await login(ctx, 'ustoz.vazifa'));
    const student = bearer(await login(ctx, 'oquvchi.vazifa'));

    const lessonId = (await ctx.http().post('/api/v1/teacher/lessons').set(teacher).send({ groupId, title: 'Tranzaksiyalar' }).expect(201)).body.id;
    await ctx.http().put(`/api/v1/teacher/lessons/${lessonId}/homework`).set(teacher).send({ task: 'Tranzaksiya yozib keling', steps: ['Kod'], limitHours: 24 }).expect(200);
    await ctx.http().put(`/api/v1/student/lessons/${lessonId}/rating`).set(student).send({ stars: 5 }).expect(200);

    const submit = () => ctx.http().post(`/api/v1/student/lessons/${lessonId}/homework`).set(student).send({ text: 'Mana javobim' });
    const res = await Promise.all([1, 2, 3, 4].map(submit));
    expect(res.map((r) => r.status).sort()).toEqual([201, 409, 409, 409]);
    const count = async () => (await ctx.ds.query('SELECT COUNT(*)::int AS n FROM submissions WHERE student_id = $1', [studentId]))[0].n;
    expect(await count()).toBe(1);

    await ctx.http().post(`/api/v1/teacher/lessons/${lessonId}/students/${studentId}/return`).set(teacher).send({ feedback: 'Qayta yozing' });
    await submit().expect(201);
    expect(await count()).toBe(2);
  });
});
