import { memo } from 'react';
import { DashboardGroup } from '../../../api/types';
import { LessonState } from '../../../scene/sky';
import { Text } from './text';

const INK = '#5A2A12';

/** Yoritilgan xona: doska, chiroq, ustoz va o'quvchilar (har 3 o'quvchiga bitta siluet, 5 tagacha). */
function Classroom({ members }: { members: number }) {
  const heads = members ? Math.min(5, Math.max(1, Math.round(members / 3))) : 0;
  const gap = heads === 5 ? 17 : 20;
  return (
    <svg className="dx-room" aria-hidden="true" viewBox="0 0 88 76" preserveAspectRatio="xMidYMax slice">
      <rect x="16" y="20" width="36" height="20" rx="2" fill="#8A4A1E" />
      <path className="dx-chalk" d="M21 27h18M21 33h12" stroke="#FFE3AE" strokeWidth="2" pathLength={1} />
      <path d="M68 0v10" stroke="#8A4A1E" strokeWidth="2" />
      <path d="M60 16q8-10 16 0z" fill="#8A4A1E" />
      <g className="dx-teacher" fill={INK}>
        <circle cx="68" cy="33" r="5" />
        <path d="M60 58V48q0-8 8-8t8 8v10z" />
      </g>
      {Array.from({ length: heads }, (_, i) => (
        <g key={i} transform={`translate(${44 + (i - (heads - 1) / 2) * gap} 0)`}>
          <g className="dx-pupil" fill={INK} style={{ animationDelay: `${i * -0.7}s` }}>
            <circle cy="58" r="5" />
            <path d="M-9 78q0-14 9-14t9 14z" />
          </g>
        </g>
      ))}
    </svg>
  );
}

const Curtains = () => (
  <svg className="dx-curtains" aria-hidden="true" viewBox="0 0 88 76" preserveAspectRatio="none">
    <path d="M0 0h26q-6 40-16 76H0z" />
    <path d="M88 0H62q6 40 16 76h10z" />
  </svg>
);

interface WindowProps {
  group: DashboardGroup;
  state: LessonState;
  start?: string;
  selected: boolean;
  onSelect: (id: string) => void;
  x: Text;
}

/** Vaqt surilganda faqat holati o'zgargan oynalar qayta chiziladi. */
const GroupWindow = memo(function GroupWindow({ group, state, start, selected, onSelect, x }: WindowProps) {
  const status = state === 'waiting' ? x.state.waiting(start ?? '') : x.state[state];
  return (
    <button
      type="button"
      className={`dx-window is-${state}`}
      aria-pressed={selected}
      aria-label={`${group.name}. ${status}`}
      title={`${group.name}. ${status}`}
      onClick={() => onSelect(group.id)}
    >
      {state === 'live' ? <Classroom members={group.members} /> : <Curtains />}
      {(state === 'waiting' || state === 'done') && <span className="dx-chip">{state === 'done' ? x.over : start}</span>}
    </button>
  );
});

export interface BuildingItem {
  group: DashboardGroup;
  state: LessonState;
  start?: string;
}

export function Building({ items, selectedId, onSelect, x }: { items: BuildingItem[]; selectedId?: string; onSelect: (id: string) => void; x: Text }) {
  // Qator to'lib tursin: guruh kam bo'lsa, qolgan oynalar bo'sh bezak bo'ladi.
  const total = Math.max(12, Math.ceil(items.length / 6) * 6);
  return (
    <div className="dx-building">
      <div className="dx-sign" aria-hidden="true">
        EDUVIA
      </div>
      <div className="dx-roof" aria-hidden="true" />
      <div className="dx-wall">
        <div className={`dx-windows ${items.length > 24 ? 'is-dense' : ''}`} role="group" aria-label={x.building}>
          {items.map((i) => (
            <GroupWindow key={i.group.id} group={i.group} state={i.state} start={i.start} selected={i.group.id === selectedId} onSelect={onSelect} x={x} />
          ))}
          {/* Telefonda qatorda 4 ta oyna: oxirgi qator to'lishi uchun qo'shimcha bezak oynalar */}
          {Array.from({ length: total - items.length + ((4 - (total % 4)) % 4) }, (_, i) => (
            <span key={i} className={`dx-window is-blank ${i >= total - items.length ? 'is-phone' : ''}`} aria-hidden="true">
              <Curtains />
            </span>
          ))}
        </div>
        <div className="dx-door" aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  );
}
