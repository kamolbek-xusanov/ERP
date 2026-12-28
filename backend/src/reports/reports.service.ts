import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { addDays, dayOf, diffDays, mondayKey, todayKey } from '../common/utils';

export interface Debtor {
  studentId: string;
  fullName: string;
  phone: string | null;
  groupId: string;
  groupName: string;
  charged: number;
  paid: number;
  debt: number;
  oldestDueDate: string;
  daysLate: number;
  /** Guruhdan chiqqan yoki guruhi yopilgan. */
  former: boolean;
}

const TZ = 'Asia/Tashkent';

@Injectable()
export class ReportsService {
  constructor(private readonly ds: DataSource) {}

  /**
   * Qarz = o'quvchi qo'shilgandan keyin muddati o'tgan davrlar summasi - shu guruhga to'lagan puli.
   * Muddat kuni hali qarz emas: to'lash uchun kun oxirigacha vaqt bor.
   * Guruhdan chiqqan o'quvchi faqat chiqqan kunigacha muddati o'tgan davrlar uchun qarzdor bo'lib qoladi.
   */
  async debtors(groupId?: string): Promise<Debtor[]> {
    const today = todayKey();
    const rows: (Omit<Debtor, 'debt' | 'daysLate' | 'oldestDueDate'> & { periods: { due: string; amount: number }[] })[] = await this.ds.query(
      `WITH stays AS (
         SELECT group_id, student_id, (joined_at AT TIME ZONE '${TZ}')::date AS joined, NULL::date AS left_on FROM group_members
         UNION ALL
         SELECT group_id, student_id, (joined_at AT TIME ZONE '${TZ}')::date, (left_at AT TIME ZONE '${TZ}')::date FROM group_departures
       ), charges AS (
         SELECT m.student_id, m.group_id, SUM(p.amount)::int AS charged,
                json_agg(json_build_object('due', p.due_date::text, 'amount', p.amount) ORDER BY p.due_date) AS periods
         FROM stays m
         JOIN payment_periods p ON p.group_id = m.group_id
          AND p.due_date < $1::date
          AND p.due_date >= m.joined
          AND (m.left_on IS NULL OR p.due_date < m.left_on)
         WHERE $2::uuid IS NULL OR m.group_id = $2::uuid
         GROUP BY m.student_id, m.group_id
       ), paid AS (
         SELECT student_id, group_id, SUM(amount)::int AS paid FROM payments WHERE voided_at IS NULL GROUP BY student_id, group_id
       )
       SELECT u.id AS "studentId", u.full_name AS "fullName", u.phone, g.id AS "groupId", g.name AS "groupName",
              c.charged, COALESCE(d.paid, 0) AS paid, c.periods,
              NOT (g.is_active AND EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = c.group_id AND gm.student_id = c.student_id)) AS former
       FROM charges c
       JOIN users u ON u.id = c.student_id AND u.is_active
       JOIN groups g ON g.id = c.group_id
       LEFT JOIN paid d ON d.student_id = c.student_id AND d.group_id = c.group_id
       WHERE c.charged > COALESCE(d.paid, 0)
       ORDER BY c.charged - COALESCE(d.paid, 0) DESC, u.full_name`,
      [today, groupId ?? null],
    );
    return rows.map(({ periods, ...row }) => {
      // To'langan pul eng eski davrdan boshlab yopadi; birinchi yopilmagan davr kechikishni belgilaydi.
      let left = row.paid;
      const open = periods.find((p) => (left -= p.amount) < 0);
      return { ...row, debt: row.charged - row.paid, oldestDueDate: open.due, daysLate: diffDays(open.due, today) };
    });
  }

  async dashboard() {
    const today = todayKey();
    const since = addDays(mondayKey(new Date()), -7 * 7);
    const [revenue, attendance, lessons, recentPayments, debtors, groups, [active]] = await Promise.all([
      this.ds.query(
        `SELECT to_char(m, 'YYYY-MM') AS month, COALESCE(SUM(p.amount), 0)::int AS total
         FROM generate_series(date_trunc('month', $1::date) - interval '5 months', date_trunc('month', $1::date), interval '1 month') m
         LEFT JOIN payments p ON p.voided_at IS NULL AND p.paid_at >= m AND p.paid_at < m + interval '1 month'
         GROUP BY m ORDER BY m`,
        [today],
      ),
      this.ds.query(
        `SELECT to_char(w, 'YYYY-MM-DD') AS week, COUNT(a.student_id)::int AS marks,
                ROUND(100.0 * COUNT(*) FILTER (WHERE a.present) / NULLIF(COUNT(a.student_id), 0))::int AS rate
         FROM generate_series($1::date, $2::date, interval '7 days') w
         LEFT JOIN lessons l ON (l.starts_at AT TIME ZONE '${TZ}')::date >= w AND (l.starts_at AT TIME ZONE '${TZ}')::date < w + interval '7 days'
         LEFT JOIN attendance a ON a.lesson_id = l.id
         GROUP BY w ORDER BY w`,
        [since, today],
      ),
      this.ds.query(
        `SELECT s.group_id AS "groupId", g.name AS "groupName", u.full_name AS teacher, r.name AS room,
                s.start_time AS start, s.end_time AS "end",
                (SELECT COUNT(*)::int FROM group_members m WHERE m.group_id = g.id) AS members
         FROM group_schedule s
         JOIN groups g ON g.id = s.group_id AND g.is_active
         JOIN users u ON u.id = g.teacher_id
         LEFT JOIN rooms r ON r.id = s.room_id
         WHERE s.day = $1 ORDER BY s.start_time, g.name`,
        [dayOf(new Date())],
      ),
      this.ds.query(
        `SELECT p.id, u.full_name AS "fullName", g.name AS "groupName", p.amount, p.paid_at::text AS "paidAt", p.method
         FROM payments p JOIN users u ON u.id = p.student_id JOIN groups g ON g.id = p.group_id
         WHERE p.voided_at IS NULL
         ORDER BY p.paid_at DESC, u.full_name LIMIT 6`,
      ),
      this.debtors(),
      this.ds.query(
        `SELECT g.id, g.name, g.course, u.full_name AS teacher,
                (SELECT COUNT(*)::int FROM group_members m JOIN users s ON s.id = m.student_id AND s.is_active WHERE m.group_id = g.id) AS members,
                (SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE a.present) / NULLIF(COUNT(*), 0))::int
                 FROM attendance a JOIN lessons l ON l.id = a.lesson_id WHERE l.group_id = g.id) AS attendance,
                (SELECT COALESCE(json_agg(json_build_object('start', s.start_time, 'end', s.end_time, 'room', r.name) ORDER BY s.start_time), '[]')
                 FROM group_schedule s LEFT JOIN rooms r ON r.id = s.room_id WHERE s.group_id = g.id AND s.day = $1) AS today
         FROM groups g JOIN users u ON u.id = g.teacher_id
         WHERE g.is_active ORDER BY g.created_at, g.name`,
        [dayOf(new Date())],
      ),
      this.ds.query(
        `SELECT COALESCE(array_agg(DISTINCT m.student_id::text), '{}') AS ids
         FROM group_members m JOIN groups g ON g.id = m.group_id AND g.is_active JOIN users u ON u.id = m.student_id AND u.is_active`,
      ),
    ]);
    const owing = new Set(debtors.map((d) => d.studentId));
    const owed = new Map<string, { debt: number; debtors: number }>();
    debtors.forEach((d) => {
      const sum = owed.get(d.groupId) ?? { debt: 0, debtors: 0 };
      owed.set(d.groupId, { debt: sum.debt + d.debt, debtors: sum.debtors + 1 });
    });
    return {
      groups: groups.map((g: { id: string }) => ({ ...g, ...(owed.get(g.id) ?? { debt: 0, debtors: 0 }) })),
      revenue,
      attendance,
      todayLessons: lessons,
      recentPayments,
      debts: {
        students: owing.size,
        activeStudents: active.ids.length,
        /** Hozir o'qiyotgan va hech qaysi guruhdan qarzi yo'q. */
        clear: active.ids.filter((id: string) => !owing.has(id)).length,
        total: debtors.reduce((sum, d) => sum + d.debt, 0),
        top: debtors.slice(0, 5),
      },
    };
  }
}
