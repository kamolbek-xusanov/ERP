import { EntityManager } from 'typeorm';

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

/**
 * Demo ma'lumotlari eskirib qolmasligi uchun hamma sanani butun haftalarga oldinga suradi.
 * Hafta butun bo'lgani uchun dars kunlari jadvalga mos qoladi. Surilgan kunlar sonini qaytaradi.
 * `demo_state` jadvalini faqat demo seed yaratadi. U bo'lmasa, baza demo emas va hech narsa o'zgarmaydi.
 */
export async function shiftDemoDates(em: EntityManager, today: string): Promise<number> {
  const [{ found }] = await em.query(`SELECT to_regclass('public.demo_state') IS NOT NULL AS found`);
  if (!found) return 0;
  return em.transaction(async (tx) => {
    const [state] = await tx.query(`SELECT ($1::date - anchor) AS age FROM demo_state FOR UPDATE`, [today]);
    const days = Math.floor(Number(state?.age ?? 0) / 7) * 7;
    if (days <= 0) return 0;
    const columns: { table: string; column: string; type: string }[] = await tx.query(
      `SELECT c.table_name AS "table", c.column_name AS "column", c.data_type AS "type"
         FROM information_schema.columns c
         JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
        WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE' AND c.table_name <> 'demo_state'
          AND c.data_type IN ('date', 'timestamp with time zone')`,
    );
    // Sana unique kalitga kirgan jadvallar bor. Avval uzoqqa surib, keyin joyiga qaytarsak, qatorlar to'qnashmaydi.
    const FAR = 100000;
    for (const step of [days + FAR, -FAR]) {
      const tables = new Map<string, string[]>();
      for (const c of columns) {
        const col = quote(c.column);
        const value = c.type === 'date' ? `${col} + ${step}` : `${col} + interval '${step} days'`;
        tables.set(c.table, [...(tables.get(c.table) ?? []), `${col} = ${value}`]);
      }
      for (const [table, sets] of tables) await tx.query(`UPDATE ${quote(table)} SET ${sets.join(', ')}`);
    }
    await tx.query(`UPDATE demo_state SET anchor = anchor + $1::int`, [days]);
    return days;
  });
}
