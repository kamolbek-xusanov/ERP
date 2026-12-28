import { useState } from 'react';
import { CalendarEvent } from '../../api/types';
import { Badge, Card, Empty, IconButton, Input, PageHeader, Query } from '../../components/ui';
import { useGet } from '../../hooks/useApi';
import { DAY_KEYS, DAY_SHORT, fmtDate } from '../../utils/format';

const LABEL: Record<string, string> = { lesson: 'Dars', exam: 'Imtihon', deadline: 'Muddat', interview: 'Suhbat' };
const TONE: Record<string, 'neutral' | 'warning' | 'danger' | 'info'> = { lesson: 'info', exam: 'warning', deadline: 'danger', interview: 'neutral' };

const today = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

function Month({ month, events }: { month: string; events: CalendarEvent[] }) {
  const [y, m] = month.split('-').map(Number);
  const byDate = new Map<string, CalendarEvent[]>();
  events.forEach((e) => byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]));
  const now = today();
  const [picked, setPicked] = useState(() => (now.startsWith(month) ? now : events[0]?.date ?? `${month}-01`));

  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const list = byDate.get(picked) ?? [];

  return (
    <div className="grid-wide">
      <Card>
        <div className="month">
          {DAY_KEYS.map((d) => (
            <span key={d} className="month-head">
              {DAY_SHORT[d]}
            </span>
          ))}
          {days.map((date, i) => {
            const own = byDate.get(date) ?? [];
            return (
              <button
                key={date}
                type="button"
                className={`month-day ${date === now ? 'is-today' : ''} ${date < now ? 'is-past' : ''}`}
                style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
                aria-pressed={date === picked}
                aria-label={`${fmtDate(`${date}T00:00:00+05:00`)}${own.length ? `: ${own.map((e) => e.title).join(', ')}` : ''}`}
                onClick={() => setPicked(date)}
              >
                <b>{i + 1}</b>
                {own.slice(0, 2).map((e) => (
                  <span key={e.id} className={`month-event is-${e.type}`}>
                    <span>{e.title}</span>
                  </span>
                ))}
                {own.length > 2 && <span className="month-more">+{own.length - 2}</span>}
              </button>
            );
          })}
        </div>
      </Card>
      <Card title={fmtDate(`${picked}T00:00:00+05:00`)}>
        {list.length === 0 ? (
          <Empty>Bu kunda hodisa yo'q.</Empty>
        ) : (
          <ul className="list">
            {list.map((e) => (
              <li key={e.id}>
                <span>
                  <Badge tone={TONE[e.type]}>{LABEL[e.type]}</Badge> {e.title}
                </span>
                <span className="muted">{e.time}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function CalendarPage() {
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const q = useGet<CalendarEvent[]>(`/student/calendar?month=${month}`);
  return (
    <>
      <PageHeader
        title="Kalendar"
        subtitle="Darslar, imtihonlar va topshirish muddatlari"
        actions={
          <>
            <IconButton icon="arrowLeft" label="Oldingi oy" onClick={() => setMonth(shiftMonth(month, -1))} />
            <Input type="month" aria-label="Oy" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            <IconButton icon="arrowRight" label="Keyingi oy" onClick={() => setMonth(shiftMonth(month, 1))} />
          </>
        }
      />
      <Query q={q}>{(events) => <Month key={month} month={month} events={events} />}</Query>
    </>
  );
}
