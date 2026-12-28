import { FormEvent, useState } from 'react';
import { api } from '../../api/client';
import { AdminPayments } from '../../api/types';
import { PaymentForm } from '../../components/PaymentForm';
import { Badge, Button, Card, FormError, Input, PageHeader, Query, Table } from '../../components/ui';
import { useAction, useGet } from '../../hooks/useApi';
import { fmtDate, fmtDateTime, fmtMoney } from '../../utils/format';

function PlanRow({ g }: { g: AdminPayments['groups'][number] }) {
  const [edit, setEdit] = useState(false);
  const m = useAction(
    (v: { amount: number; dueDate: string }) => api.put(`/admin/groups/${g.groupId}/payment-plan`, v),
    ['/admin/payments', '/admin/dashboard', '/admin/groups'],
    () => setEdit(false),
  );
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    m.mutate({ amount: Number(f.get('amount')), dueDate: String(f.get('dueDate')) });
  };
  return (
    <tr>
      <td>{g.name}</td>
      <td>{g.members}</td>
      <td>
        {edit ? (
          <form className="toolbar" onSubmit={submit}>
            <Input name="amount" type="number" min={10000} step={1000} defaultValue={g.plan.amount} style={{ width: 130 }} required />
            <Input name="dueDate" type="date" defaultValue={g.plan.dueDate} required />
            <Button type="submit" className="btn-sm" loading={m.isPending}>
              Saqlash va yuborish
            </Button>
            <Button type="button" variant="ghost" className="btn-sm" onClick={() => setEdit(false)}>
              Bekor qilish
            </Button>
            <FormError error={m.error} />
          </form>
        ) : (
          `${fmtMoney(g.plan.amount)}, ${fmtDate(`${g.plan.dueDate}T00:00:00+05:00`)}`
        )}
      </td>
      <td>
        <Badge tone={g.daysLeft < 0 ? 'danger' : g.daysLeft <= 5 ? 'warning' : 'neutral'}>{g.daysLeft} kun</Badge>
      </td>
      <td>
        {!edit && (
          <Button variant="secondary" className="btn-sm" onClick={() => setEdit(true)}>
            O'zgartirish
          </Button>
        )}
      </td>
    </tr>
  );
}

export default function AdminPaymentsPage() {
  const q = useGet<AdminPayments>('/admin/payments');
  return (
    <>
      <PageHeader title="To'lovlar" />
      <Query q={q}>
        {(d) => (
          <>
            <Card title="Guruhlar to'lov rejasi">
              <Table head={['Guruh', "O'quvchilar", "Keyingi to'lov", 'Qoldi', '']}>
                {d.groups.map((g) => (
                  <PlanRow key={g.groupId} g={g} />
                ))}
              </Table>
            </Card>
            <Card title="To'lovni yozish">
              <PaymentForm groups={d.groups} />
            </Card>
            <Card title="Yuborilgan eslatmalar">
              <Table head={['Guruh', 'Summa', 'Sana', 'Yuborilgan', 'Qabul qiluvchi']}>
                {d.notices.map((n) => (
                  <tr key={n.id}>
                    <td>{n.groupName}</td>
                    <td>{fmtMoney(n.amount)}</td>
                    <td>{fmtDate(`${n.dueDate}T00:00:00+05:00`)}</td>
                    <td>{fmtDateTime(n.sentAt)}</td>
                    <td>{n.recipients}</td>
                  </tr>
                ))}
              </Table>
            </Card>
          </>
        )}
      </Query>
    </>
  );
}
