import { useEffect, useState } from 'react';
import { AdminDashboard, DashboardStats, Debtor } from '../../../api/types';
import { Icon } from '../../../components/icons';
import { prefersReducedMotion } from '../../../hooks/useUi';
import { useGlide } from '../../../layouts/AppShell';
import { useText } from './text';

/** Raqam 0 dan haqiqiy qiymatgacha bir marta "sanab" chiqadi. */
function useCountUp(value: number) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  useEffect(() => {
    if (prefersReducedMotion()) return setShown(value);
    let raf = 0;
    const began = performance.now();
    const frame = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - began) / 1100));
      setShown(p === 1 ? value : value * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return shown;
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

export function DebtCard({ debts, onOpen }: { debts: DashboardStats['debts']; onOpen: () => void }) {
  const { x, millions, amount } = useText();
  const shown = useCountUp(debts.total);
  const big = debts.total >= 1_000_000;
  const clear = Math.max(0, debts.activeStudents - debts.students);
  return (
    <section className="dx-card dx-debt">
      <h2>{x.overdue}</h2>
      <p className="dx-total" aria-label={`${amount(debts.total)} ${x.sum}`}>
        {big ? millions(shown) : amount(Math.round(shown))}
      </p>
      <p className="dx-unit">
        {big ? x.million : x.sum}, {debts.students ? x.overdueStudents(debts.students) : x.nobodyOwes.toLowerCase()}
      </p>
      <div className="dx-ratio" aria-hidden="true">
        {debts.students > 0 && <span style={{ flex: debts.students }} />}
        {clear > 0 && <span className="is-clear" style={{ flex: clear }} />}
      </div>
      <p className="dx-ratio-text">
        <span>{x.owing(debts.students)}</span>
        <span>{x.clear(clear)}</span>
      </p>
      <button type="button" className="dx-cta" onClick={onOpen} disabled={!debts.students}>
        {debts.students ? x.showDebtors : x.noDebtors}
      </button>
    </section>
  );
}

export function TopDebtors({ rows, onPay }: { rows: Debtor[]; onPay: (d: Debtor) => void }) {
  const { x, amount } = useText();
  return (
    <section className="dx-card">
      <h2>{x.biggest}</h2>
      {rows.length === 0 && <p className="dx-empty">{x.noDebtors}</p>}
      <ul className="dx-list">
        {rows.map((d) => (
          <li key={d.studentId + d.groupId}>
            <button type="button" className="dx-row" onClick={() => onPay(d)} title={x.payFor(d.fullName)}>
              <span className="dx-face" aria-hidden="true">
                {initials(d.fullName)}
              </span>
              <span className="dx-who">
                <strong>{d.fullName}</strong>
                <span>{d.groupName}</span>
              </span>
              <span className="dx-late">
                <strong className="dx-sum">{amount(d.debt)}</strong>
                <span>{x.late(d.daysLate)}</span>
              </span>
              <Icon name="chevronRight" size={16} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Revenue({ rows }: { rows: DashboardStats['revenue'] }) {
  const { x, month, money, millions } = useText();
  const [hover, setHover] = useState<number>();
  // Markaz ochilishidan oldingi bo'sh oylar ko'rsatilmaydi, lekin kamida oxirgi 3 oy turadi.
  const first = rows.findIndex((r) => r.total > 0);
  const shown = rows.slice(first === -1 ? rows.length : Math.min(first, rows.length - 3));
  const max = Math.max(...shown.map((r) => r.total), 1);
  if (!shown.length) return <p className="dx-empty">{x.noRevenue}</p>;
  const best = shown.reduce((a, b) => (b.total > a.total ? b : a));
  const active = hover === undefined ? undefined : shown[hover];
  return (
    <>
      <p className="dx-detail">{active ? `${month(active.month)}: ${money(active.total)}` : x.best(month(best.month))}</p>
      <div className="dx-bars" onMouseLeave={() => setHover(undefined)}>
        {shown.map((r, i) => (
          <button
            key={r.month}
            type="button"
            className={r === best ? 'is-best' : ''}
            aria-label={`${month(r.month)}: ${money(r.total)}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(undefined)}
            onClick={() => setHover(i)}
          >
            <strong>{millions(r.total)}</strong>
            <span className="dx-bar" style={{ height: Math.max(3, Math.round((r.total / max) * 86)), animationDelay: `${0.2 + i * 0.1}s` }} />
            <span>{month(r.month)}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Attendance({ rows }: { rows: DashboardStats['attendance'] }) {
  const { x, date } = useText();
  const [hover, setHover] = useState<number>();
  const first = rows.findIndex((r) => r.rate !== null);
  if (first === -1) return <p className="dx-empty">{x.noAttendance}</p>;
  // Bu hafta hali belgilanmagan bo'lsa, grafik oxirida bo'sh joy qolmaydi.
  let end = rows.length;
  while (rows[end - 1].rate === null) end -= 1;
  const weeks = rows.slice(Math.max(0, Math.min(first, end - 3)), end);
  const step = 360 / weeks.length;
  const known = weeks.flatMap((w, i) => (w.rate === null ? [] : [{ ...w, rate: w.rate, i, cx: step * (i + 0.5) }]));
  const rates = known.map((k) => k.rate);
  const low = Math.min(...rates);
  const span = Math.max(4, Math.max(...rates) - low);
  const y = (rate: number) => 74 - ((rate - low) / span) * 38;
  const active = known.find((k) => k.i === hover);
  const last = known[known.length - 1];
  const labelled = (i: number) => weeks.length <= 5 || i === known[0].i || i === last.i || i === hover;
  return (
    <>
      <p className="dx-detail">{active ? `${x.weekOf(date(active.week))}: ${active.rate}%, ${x.marks(active.marks)}` : `${x.weekOf(date(last.week))}: ${last.rate}%`}</p>
      <svg
        className="dx-line"
        viewBox="0 0 360 122"
        role="img"
        aria-label={`${x.attendance}: ${known.map((k) => `${date(k.week)} ${k.rate}%`).join(', ')}`}
        onMouseLeave={() => setHover(undefined)}
      >
        <path className="dx-axis" d="M0 96H360" />
        <path className="dx-path" pathLength={1} d={known.map((k, i) => `${i ? 'L' : 'M'}${k.cx} ${y(k.rate)}`).join('')} />
        {known.map((k) => (
          <g key={k.week}>
            <circle cx={k.cx} cy={y(k.rate)} r={k.i === hover ? 7 : 5.5} />
            {labelled(k.i) && (
              <text className="is-value" x={k.cx} y={y(k.rate) - 14}>
                {k.rate}%
              </text>
            )}
          </g>
        ))}
        {weeks.map((w, i) => (
          <g key={w.week}>
            {(weeks.length <= 5 || i % 2 === (weeks.length - 1) % 2) && (
              <text x={step * (i + 0.5)} y="116">
                {date(w.week)}
              </text>
            )}
            <rect x={step * i} width={step} height="122" fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
          </g>
        ))}
      </svg>
    </>
  );
}

export function Trends({ stats }: { stats: DashboardStats }) {
  const { x } = useText();
  return (
    <section className="dx-card dx-trends">
      <div>
        <h2>{x.revenue}</h2>
        <Revenue rows={stats.revenue} />
      </div>
      <div>
        <h2>{x.attendance}</h2>
        <Attendance rows={stats.attendance} />
      </div>
    </section>
  );
}

export function CenterCard({ d }: { d: AdminDashboard }) {
  const { x, amount } = useText();
  const glide = useGlide();
  const rows = [
    { to: '/admin/students', icon: 'student', label: x.figures.students, value: d.studentsCount },
    { to: '/admin/teachers', icon: 'teacher', label: x.figures.teachers, value: d.teachersCount },
    { to: '/admin/groups', icon: 'groups', label: x.figures.groups, value: d.groupsCount },
    { to: '/admin/rooms', icon: 'door', label: x.figures.rooms, value: d.freeSlotsToday },
  ] as const;
  return (
    <section className="dx-card dx-center">
      <h2>{x.center}</h2>
      <div className="dx-figures">
        {rows.map((r) => (
          <button key={r.to} type="button" onClick={() => glide(r.to)}>
            <Icon name={r.icon} size={20} />
            <strong>{amount(r.value)}</strong>
            <span>{r.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function UpcomingCard({ d }: { d: AdminDashboard }) {
  const { x, money, date } = useText();
  const notice = d.lastNotices[0];
  return (
    <section className="dx-card">
      <h2>{x.upcoming}</h2>
      {d.upcomingPayments.length === 0 && <p className="dx-empty">{x.noUpcoming}</p>}
      <ul className="dx-list">
        {d.upcomingPayments.map((p) => (
          <li key={p.groupId} className="dx-row">
            <span className="dx-who">
              <strong>{p.groupName}</strong>
              <span>
                {date(p.dueDate)}, {x.daysLeft(p.daysLeft)}
              </span>
            </span>
            <strong className="dx-sum">{money(p.amount)}</strong>
          </li>
        ))}
      </ul>
      <p className="dx-foot">{notice ? x.lastNotice(notice.groupName, date(new Date(Date.parse(notice.sentAt) + 5 * 3_600_000).toISOString()), notice.recipients) : x.noNotice}</p>
    </section>
  );
}

export function RecentCard({ rows }: { rows: DashboardStats['recentPayments'] }) {
  const { x, amount, date } = useText();
  return (
    <section className="dx-card">
      <h2>{x.recent}</h2>
      {rows.length === 0 && <p className="dx-empty">{x.noRecent}</p>}
      <ul className="dx-list">
        {rows.slice(0, 5).map((p) => (
          <li key={p.id} className="dx-row">
            <span className="dx-who">
              <strong>{p.fullName}</strong>
              <span>
                {p.groupName}, {date(p.paidAt)}
              </span>
            </span>
            <strong className="dx-sum is-in">+{amount(p.amount)}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
