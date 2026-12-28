import { FormEvent, useMemo, useState } from 'react';
import { api } from '../api/client';
import { AdminPayments, AdminStudent } from '../api/types';
import { useAction, useGet } from '../hooks/useApi';
import { Button, Field, FormError, Input, Select } from './ui';

export interface PaymentPreset {
  studentId: string;
  groupId: string;
  /** Guruhdan chiqqan yoki guruhi yopilgan qarzdor uchun: bunday guruh oddiy ro'yxatda bo'lmaydi. */
  groupName?: string;
  amount: number;
}

const tashkentToday = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);

/** O'quvchi to'lovini yozish. To'lovlar sahifasida ham, bosh sahifadagi oynada ham shu forma ishlaydi. */
export function PaymentForm({ groups, preset, onSaved }: { groups: AdminPayments['groups']; preset?: PaymentPreset; onSaved?: () => void }) {
  const students = useGet<AdminStudent[]>('/admin/students?limit=1000');
  const m = useAction((v: Record<string, unknown>) => api.post('/admin/payments', v), ['/admin/payments', '/admin/dashboard', '/admin/debtors']);
  const [studentId, setStudentId] = useState(preset?.studentId ?? '');
  const [groupId, setGroupId] = useState(preset?.groupId ?? '');
  const [done, setDone] = useState(false);

  // To'lov faqat o'quvchi a'zo bo'lgan guruhga yoziladi, shuning uchun qolgan guruhlar ko'rsatilmaydi.
  const own = useMemo(() => {
    const ids = new Set(students.data?.find((s) => s.id === studentId)?.groups.map((g) => g.id));
    const list = (ids.size ? groups.filter((g) => ids.has(g.groupId)) : groups).map((g) => ({ groupId: g.groupId, name: g.name }));
    const owed = preset?.groupName && preset.studentId === studentId && !list.some((g) => g.groupId === preset.groupId);
    return owed ? [{ groupId: preset.groupId, name: preset.groupName as string }, ...list] : list;
  }, [students.data, studentId, groups, preset]);

  const chooseStudent = (id: string) => {
    const mine = students.data?.find((s) => s.id === id)?.groups ?? [];
    setStudentId(id);
    setGroupId(mine.length === 1 ? mine[0].id : mine.some((g) => g.id === groupId) ? groupId : '');
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setDone(false);
    m.mutate(
      {
        studentId,
        groupId,
        amount: Number(f.get('amount')),
        paidAt: f.get('paidAt'),
        method: f.get('method'),
        description: f.get('description'),
      },
      {
        onSuccess: () => {
          setDone(true);
          form.reset();
          setStudentId('');
          setGroupId('');
          onSaved?.();
        },
      },
    );
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="form-row">
        <Field label="O'quvchi" name="studentId" error={m.error}>
          <Select name="studentId" required value={students.data ? studentId : ''} onChange={(e) => chooseStudent(e.target.value)}>
            <option value="" disabled>
              {students.isLoading ? 'Yuklanmoqda...' : 'Tanlang'}
            </option>
            {students.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Guruh" name="groupId" error={m.error}>
          <Select name="groupId" required value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="" disabled>
              Tanlang
            </option>
            {own.map((g) => (
              <option key={g.groupId} value={g.groupId}>
                {g.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="form-row">
        <Field label="Summa" name="amount" error={m.error}>
          <Input name="amount" type="number" min={10000} step="any" defaultValue={preset?.amount} required />
        </Field>
        <Field label="Sana" name="paidAt" error={m.error}>
          <Input name="paidAt" type="date" required defaultValue={tashkentToday()} />
        </Field>
        <Field label="Usul" name="method" error={m.error}>
          <Input name="method" placeholder="Uzcard •• 8600" required />
        </Field>
      </div>
      <Field label="Izoh" name="description" error={m.error}>
        <Input name="description" placeholder="Standart to'lov - noyabr" />
      </Field>
      <FormError error={m.error ?? students.error} />
      {done && <div className="success-box">To'lov yozildi.</div>}
      <Button type="submit" loading={m.isPending}>
        Yozish
      </Button>
    </form>
  );
}
