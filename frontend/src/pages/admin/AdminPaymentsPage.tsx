import { FormEvent, useState } from 'react';
import { api } from '../../api/client';
import { AdminPaymentRow, AdminPayments } from '../../api/types';
import { PaymentForm } from '../../components/PaymentForm';
import { Badge, Button, Card, Empty, Field, FormError, Input, Modal, PageHeader, Pager, Query, Table, ToggleButton } from '../../components/ui';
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
      <td>
        <strong>{g.name}</strong>
      </td>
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
        <Badge tone={g.daysLeft < 0 ? 'danger' : g.daysLeft <= 5 ? 'warning' : 'neutral'}>{`${g.daysLeft} kun`}</Badge>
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

const PAGE = 20;

function VoidForm({ payment, onClose }: { payment: AdminPaymentRow; onClose: () => void }) {
  const m = useAction(
    (reason: string) => api.post(`/admin/payments/${payment.id}/void`, { reason }),
    ['/admin/payments', '/admin/dashboard', '/admin/debtors'],
    onClose,
  );
  return (
    <Modal title="To'lovni bekor qilish" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          m.mutate(String(new FormData(e.currentTarget).get('reason')));
        }}
      >
        <p>
          <strong>{payment.studentName}</strong>, {payment.groupName}, <span>{fmtMoney(payment.amount)}</span>
        </p>
        <p className="muted">To'lov tarixda qoladi, lekin hisobga kirmaydi. Buni ortga qaytarib bo'lmaydi.</p>
        <Field label="Sabab" name="reason" error={m.error}>
          <Input name="reason" required minLength={3} maxLength={300} autoFocus />
        </Field>
        <FormError error={m.error} />
        <Button type="submit" variant="danger" loading={m.isPending}>
          To'lovni bekor qilish
        </Button>
      </form>
    </Modal>
  );
}

function History() {
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<AdminPaymentRow | null>(null);
  const q = useGet<AdminPaymentRow[]>(`/admin/payments/history?page=${page}&limit=${PAGE}`);
  return (
    <Card title="Tushgan to'lovlar">
      <Query q={q}>
        {(items) =>
          items.length === 0 && page === 1 ? (
            <Empty>Hali to'lov yozilmagan.</Empty>
          ) : (
            <>
              <Table head={['Sana', "O'quvchi", 'Guruh', 'Usul', 'Summa', '']}>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td className="nowrap">{fmtDate(`${p.date}T00:00:00+05:00`)}</td>
                    <td>{p.studentName}</td>
                    <td>{p.groupName}</td>
                    <td>{p.method}</td>
                    <td className="nowrap">{p.voidedAt ? <s className="muted">{fmtMoney(p.amount)}</s> : fmtMoney(p.amount)}</td>
                    <td>
                      {p.voidedAt ? (
                        <>
                          <Badge tone="danger">Bekor qilingan</Badge>
                          <div className="muted">{p.voidReason}</div>
                        </>
                      ) : (
                        <Button variant="ghost" className="btn-sm" onClick={() => setTarget(p)}>
                          To'lovni bekor qilish
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
              <Pager page={page} onPage={setPage} hasNext={items.length >= PAGE} />
            </>
          )
        }
      </Query>
      {target && <VoidForm payment={target} onClose={() => setTarget(null)} />}
    </Card>
  );
}

export default function AdminPaymentsPage() {
  const q = useGet<AdminPayments>('/admin/payments');
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader
        title="To'lovlar"
        subtitle="To'lov rejasi, tushgan to'lovlar va eslatmalar"
        actions={
          <ToggleButton open={adding} onToggle={() => setAdding(!adding)}>
            To'lovni yozish
          </ToggleButton>
        }
      />
      <Query q={q}>
        {(d) => (
          <>
            {adding && (
              <Card title="To'lovni yozish">
                <PaymentForm groups={d.groups} />
              </Card>
            )}
            <Card title="Guruhlar to'lov rejasi">
              <Table head={['Guruh', "O'quvchilar", "Keyingi to'lov", 'Qoldi', '']}>
                {d.groups.map((g) => (
                  <PlanRow key={g.groupId} g={g} />
                ))}
              </Table>
            </Card>
            <History />
            <Card title="Yuborilgan eslatmalar">
              {d.notices.length === 0 && <Empty>Hali eslatma yuborilmagan.</Empty>}
              {d.notices.length > 0 && (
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
              )}
            </Card>
          </>
        )}
      </Query>
    </>
  );
}
