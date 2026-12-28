import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { AdminGroup, AdminStudent, Room } from '../../api/types';
import { Button, Card, Empty, Field, FormError, Input, Meter, Modal, PageHeader, Query, Select, Table, ToggleButton } from '../../components/ui';
import { useAction, useGet } from '../../hooks/useApi';
import { norm } from '../../hooks/useSearchIndex';
import { DAY_KEYS, DAY_LABEL, fmtDate, fmtMoney, scheduleText } from '../../utils/format';

const SLOTS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];

const REFRESH = ['/admin/groups', '/admin/rooms', '/admin/dashboard', '/admin/payments', '/admin/students', '/admin/teachers', '/admin/debtors'];

interface Slot {
  days: string[];
  start: string;
  roomId: string;
}

/** Kunlar, vaqt va xona. Yangi guruhda ham, tahrirlashda ham shu maydonlar ishlaydi. */
function ScheduleFields({ value, onChange, error, exceptGroupId }: { value: Slot; onChange: (v: Slot) => void; error: Error | null; exceptGroupId?: string }) {
  const { days, start, roomId } = value;
  const rooms = useGet<Room[]>('/admin/rooms');
  const free = useGet<string[]>(days.length ? `/admin/rooms/free?days=${days.join(',')}&start=${start}${exceptGroupId ? `&exceptGroupId=${exceptGroupId}` : ''}` : null);
  const options = rooms.data?.filter((r) => !days.length || free.data?.includes(r.id));
  // Kun yoki vaqt almashib, tanlangan xona band bo'lib qolsa, u tanlovdan tushadi.
  useEffect(() => {
    if (roomId && free.data && !free.data.includes(roomId)) onChange({ ...value, roomId: '' });
  });
  return (
    <>
      <Field label="Dars vaqti (2 soat)" name="start" error={error}>
        <Select value={start} onChange={(e) => onChange({ ...value, start: e.target.value })}>
          {SLOTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Kunlar" name="days" error={error}>
        <div className="checks">
          {DAY_KEYS.map((d) => (
            <label key={d} className="check">
              <input type="checkbox" checked={days.includes(d)} onChange={() => onChange({ ...value, days: days.includes(d) ? days.filter((x) => x !== d) : [...days, d] })} />
              {DAY_LABEL[d]}
            </label>
          ))}
        </div>
      </Field>
      <Field label={days.length ? "Xona (tanlangan kunlarda bo'sh xonalar)" : 'Xona'} name="roomId" error={error}>
        <Select value={options ? roomId : ''} onChange={(e) => onChange({ ...value, roomId: e.target.value })}>
          <option value="">Onlayn (xona kerak emas)</option>
          {options?.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.capacity})
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}

const slotBody = ({ days, start, roomId }: Slot) => ({ days, start, ...(roomId ? { roomId } : {}) });

function EditModal({ group, onClose }: { group: AdminGroup; onClose: () => void }) {
  const teachers = useGet<AdminStudent[]>('/admin/teachers');
  const first = group.schedule[0];
  // Kunlarning vaqti yoki xonasi har xil bo'lsa, forma ularni bittaga keltiradi, shuning uchun bu ochiq aytiladi.
  const mixed = group.schedule.some((s) => s.start !== first.start || s.roomId !== first.roomId);
  const [change, setChange] = useState(false);
  const [slot, setSlot] = useState<Slot>({ days: group.schedule.map((s) => s.day), start: first?.start ?? '18:00', roomId: first?.roomId ?? '' });
  const m = useAction((v: Record<string, unknown>) => api.put(`/admin/groups/${group.id}`, v), REFRESH, onClose);
  const closeM = useAction(() => api.post(`/admin/groups/${group.id}/close`), REFRESH, onClose);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    m.mutate({ name: f.get('name'), course: f.get('course'), teacherId: f.get('teacherId'), ...(change ? { schedule: slotBody(slot) } : {}) });
  };
  return (
    <Modal title="Guruhni tahrirlash" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Guruh nomi" name="name" error={m.error}>
          <Input name="name" required minLength={3} defaultValue={group.name} />
        </Field>
        <Field label="Yo'nalish" name="course" error={m.error}>
          <Input name="course" required minLength={3} defaultValue={group.course} />
        </Field>
        <Field label="Ustoz" name="teacherId" error={m.error}>
          <Select key={String(!!teachers.data)} name="teacherId" required defaultValue={group.teacher.id}>
            {teachers.data
              ?.filter((t) => t.isActive !== false || t.id === group.teacher.id)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
          </Select>
        </Field>
        <p className="muted">{scheduleText(group.schedule)}</p>
        <label className="check">
          <input type="checkbox" checked={change} onChange={() => setChange(!change)} /> Jadvalni o'zgartirish
        </label>
        {change && mixed && <p className="muted">Hozir kunlarning vaqti yoki xonasi har xil. Saqlansa, hammasi bir xil bo'ladi.</p>}
        {change && <ScheduleFields value={slot} onChange={setSlot} error={m.error} exceptGroupId={group.id} />}
        <FormError error={m.error ?? closeM.error} />
        <div className="toolbar">
          <Button type="submit" loading={m.isPending} disabled={!teachers.data || (change && !slot.days.length)}>
            Saqlash
          </Button>
          <Button
            variant="danger"
            loading={closeM.isPending}
            onClick={() => confirm(`"${group.name}" guruhini yopasizmi? Xona bo'shaydi, darslar va eski qarzlar saqlanadi. Guruhni qayta ochib bo'lmaydi.`) && closeM.mutate(undefined)}
          >
            Guruhni yopish
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function CreateForm() {
  const teachers = useGet<AdminStudent[]>('/admin/teachers');
  const [slot, setSlot] = useState<Slot>({ days: [], start: '18:00', roomId: '' });
  const m = useAction((v: Record<string, unknown>) => api.post('/admin/groups', v), REFRESH);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    m.mutate(
      {
        name: f.get('name'),
        course: f.get('course'),
        teacherId: f.get('teacherId'),
        ...slotBody(slot),
        amount: Number(f.get('amount')),
        dueDate: f.get('dueDate'),
      },
      {
        onSuccess: () => {
          form.reset();
          setSlot({ ...slot, days: [], roomId: '' });
        },
      },
    );
  };

  return (
    <Card title="Guruh ochish">
      <form className="form" onSubmit={submit}>
        <div className="form-row">
          <Field label="Guruh nomi" name="name" error={m.error}>
            <Input name="name" required minLength={3} autoFocus />
          </Field>
          <Field label="Yo'nalish" name="course" error={m.error}>
            <Input name="course" required minLength={3} />
          </Field>
        </div>
        <div className="form-row">
          <Field label="Ustoz" name="teacherId" error={m.error}>
            <Select name="teacherId" required defaultValue="">
              <option value="" disabled>
                Tanlang
              </option>
              {teachers.data?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <ScheduleFields value={slot} onChange={setSlot} error={m.error} />
        <div className="form-row">
          <Field label="To'lov summasi (so'm)" name="amount" error={m.error}>
            <Input name="amount" type="number" min={10000} step={1000} required />
          </Field>
          <Field label="Birinchi to'lov sanasi" name="dueDate" error={m.error}>
            <Input name="dueDate" type="date" required min={new Date().toISOString().slice(0, 10)} />
          </Field>
        </div>
        <FormError error={m.error} />
        <Button type="submit" loading={m.isPending} disabled={!slot.days.length}>
          Guruh ochish
        </Button>
      </form>
    </Card>
  );
}

export default function AdminGroupsPage() {
  const q = useGet<AdminGroup[]>('/admin/groups');
  const [params] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AdminGroup | null>(null);
  const [filter, setFilter] = useState(params.get('q') ?? '');
  useEffect(() => setFilter(params.get('q') ?? ''), [params]);
  return (
    <>
      <PageHeader
        title="Guruhlar"
        subtitle="Jadval, to'lov rejasi va bo'sh joylar"
        actions={
          <ToggleButton open={adding} onToggle={() => setAdding(!adding)}>
            Guruh ochish
          </ToggleButton>
        }
      />
      {adding && <CreateForm />}
      {editing && <EditModal key={editing.id} group={editing} onClose={() => setEditing(null)} />}
      <Card title="Guruhlar ro'yxati">
        <div className="toolbar">
          <Input placeholder="Qidirish: guruh, yo'nalish, ustoz" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <Query q={q}>
          {(all) => {
            const groups = all.filter((g) => !filter.trim() || norm(`${g.name} ${g.course} ${g.teacher.fullName}`).includes(norm(filter)));
            return groups.length === 0 ? (
              <Empty>Guruh topilmadi.</Empty>
            ) : (
            <Table head={['Guruh', 'Ustoz', "A'zolar", 'Jadval', "Keyingi to'lov", '']}>
              {groups.map((g) => (
                <tr key={g.id}>
                  <td>
                    <strong>{g.name}</strong>
                    <div className="muted">{g.course}</div>
                  </td>
                  <td>{g.teacher.fullName}</td>
                  <td>
                    <Meter value={g.members} max={g.capacity} />
                  </td>
                  <td>{scheduleText(g.schedule)}</td>
                  <td>{g.plan ? `${fmtMoney(g.plan.amount)}, ${fmtDate(`${g.plan.dueDate}T00:00:00+05:00`)}` : '-'}</td>
                  <td>
                    <Button variant="secondary" className="btn-sm" onClick={() => setEditing(g)}>
                      Tahrirlash
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
          );
          }}
        </Query>
      </Card>
    </>
  );
}
