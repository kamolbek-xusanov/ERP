import { CSSProperties, useCallback, useMemo, useState } from 'react';
import { DashboardGroup } from '../../../api/types';
import { useGlide } from '../../../layouts/AppShell';
import { Building } from './Building';
import { Landscape } from './Landscape';
import { clockText, DAY_END, DAY_START, lessonAt, skyAt, SUNRISE, SUNSET } from '../../../scene/sky';
import { Text, useText } from './text';
import { useDayClock } from './useDayClock';

function sentence(items: { group: DashboardGroup; state: string; start?: string }[], at: string | null, x: Text) {
  const live = items.filter((i) => i.state === 'live');
  if (live.length) return x.live(live.length, live.reduce((sum, i) => sum + i.group.members, 0), at);
  const next = items.flatMap((i) => (i.state === 'waiting' && i.start ? [i.start] : [])).sort()[0];
  if (next) return x.next(next, at);
  const total = items.reduce((sum, i) => sum + i.group.today.length, 0);
  return total ? x.finished(total) : x.noLessons;
}

const TICKS = Array.from({ length: (DAY_END - DAY_START) / 2 + 1 }, (_, i) => DAY_START + i * 2);
/** Surgich yo'lagi: tun, tong, kunduz, shom va yana tun ranglari. */
const TRACK = `linear-gradient(90deg, ${Array.from({ length: 33 }, (_, i) => skyAt(DAY_START + (i / 32) * (DAY_END - DAY_START)).vars['--sky-1']).join(', ')})`;

interface Props {
  groups?: DashboardGroup[];
  onPay: () => void;
  onDebtors: (groupId: string) => void;
}

export function DayScene({ groups, onPay, onDebtors }: Props) {
  const { x, money } = useText();
  const glide = useGlide();
  const { t, live, moving, pick, togglePlay, backToNow } = useDayClock();
  const [chosen, setChosen] = useState<string>();
  const select = useCallback((id: string) => setChosen(id), []);

  const sky = skyAt(t);
  const items = useMemo(() => (groups ?? []).map((group) => ({ group, ...lessonAt(group, t) })), [groups, t]);
  // Foydalanuvchi oyna tanlamaguncha karta kunga ergashadi: hozirgi dars, bo'lmasa keyingisi.
  const current =
    items.find((i) => i.group.id === chosen) ??
    items.find((i) => i.state === 'live') ??
    items.filter((i) => i.state === 'waiting').sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''))[0] ??
    items[0];
  const time = clockText(t);

  return (
    <section className="dx-scene" style={sky.vars as CSSProperties} aria-label={x.center}>
      <Landscape t={t} around=".dx-building" cover=".dx-group" />
      <div className="dx-wrap dx-stage">
        <div className="dx-now">
          <p className="dx-clock">{time}</p>
          <h1 className="dx-say" aria-live={moving ? 'off' : 'polite'}>
            {groups ? sentence(items, live || moving ? null : time, x) : <span className="dx-skeleton" style={{ width: 300 }} />}
          </h1>
          {!live && !moving && (
            <button type="button" className="dx-back" onClick={backToNow}>
              {x.backToNow}
            </button>
          )}
          {current && (
            <article className="dx-group" key={current.group.id}>
              <header>
                <div>
                  <h2>{current.group.name}</h2>
                  <p>
                    {current.group.teacher}
                    {current.room ? `, ${current.room}` : ''}
                  </p>
                </div>
                <span className={`dx-tag is-${current.state}`}>{current.state === 'waiting' ? x.state.waiting(current.start ?? '') : x.state[current.state]}</span>
              </header>
              <dl>
                <div>
                  <dt>{x.students}</dt>
                  <dd>{current.group.members}</dd>
                </div>
                <div>
                  <dt>{x.attendance}</dt>
                  <dd>{current.group.attendance === null ? x.noMarks : `${current.group.attendance}%`}</dd>
                </div>
                <div>
                  <dt>{x.debt}</dt>
                  <dd>{current.group.debt ? money(current.group.debt) : x.noDebt}</dd>
                </div>
              </dl>
              <footer>
                <button type="button" onClick={() => glide(`/admin/groups?q=${encodeURIComponent(current.group.name)}`)}>
                  {x.toGroup}
                </button>
                {current.group.debtors > 0 && (
                  <button type="button" onClick={() => onDebtors(current.group.id)}>
                    {x.toDebtors(current.group.debtors)}
                  </button>
                )}
              </footer>
            </article>
          )}
          {groups?.length === 0 && (
            <article className="dx-group">
              <p>{x.noGroups}</p>
              <footer>
                <button type="button" onClick={() => glide('/admin/groups')}>
                  {x.openGroups}
                </button>
              </footer>
            </article>
          )}
          <button type="button" className="dx-pay is-inline" onClick={onPay}>
            {x.pay}
          </button>
        </div>
        <Building items={items} selectedId={current?.group.id} onSelect={select} x={x} />
      </div>

      <div className="dx-wrap">
        <div className="dx-player">
          <button type="button" className="dx-play" aria-label={moving ? x.stop : x.play} title={moving ? x.stop : x.play} onClick={togglePlay}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d={moving ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} />
            </svg>
          </button>
          <div className="dx-track">
            <label>
              <span className="dx-hint">
                <span>{x.drag}</span>
                <small>{x.sunTimes(clockText(SUNRISE), clockText(SUNSET))}</small>
              </span>
              <input
                type="range"
                min={DAY_START * 60}
                max={DAY_END * 60}
                step={5}
                value={Math.round(t * 60)}
                aria-valuetext={time}
                style={{ '--day': TRACK } as CSSProperties}
                onChange={(e) => pick(Number(e.target.value) / 60)}
              />
            </label>
            <div className="dx-ticks" aria-hidden="true">
              {TICKS.map((h) => (
                <span key={h}>{clockText(h)}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
