import { Dashboard } from '../../api/types';

/** Bosqich yo'li: quyosh ufqdan ufqqa yuradi, keyingi bosqichga yetganda botadi. */
export function LevelPath({ d }: { d: Dashboard }) {
  const p = Math.min(1, Math.max(0, d.levelPercent / 100));
  const q = 1 - p;
  const x = q * q * 40 + 2 * q * p * 300 + p * p * 560;
  const y = q * q * 176 - 2 * q * p * 60 + p * p * 176;
  const len = 690;
  return (
    <section className="card level">
      <div className="level-text">
        <h2>Bosqich</h2>
        <div className="level-number">{d.level}</div>
        <p>
          {d.xp - d.levelFrom} / {d.levelTo - d.levelFrom} XP
        </p>
        <p className="muted">{`Keyingisigacha ${d.levelRemaining} XP`}</p>
      </div>
      <svg viewBox="0 0 600 200" role="img" aria-label={`Bosqich progressi: ${d.levelPercent}%`}>
        <path d="M0 176 90 128 170 160 270 112 360 156 450 118 600 176z" fill="var(--primary-soft)" />
        <path d="M40 176Q300-60 560 176" fill="none" stroke="var(--border-strong)" strokeWidth="3" strokeDasharray="2 11" strokeLinecap="round" />
        <path className="level-done" d={`M40 176Q${40 + 260 * p} ${176 - 236 * p} ${x} ${y}`} fill="none" stroke="var(--orange)" strokeWidth="6" strokeLinecap="round" style={{ strokeDasharray: len }} />
        <path d="M0 177h600" stroke="var(--border-strong)" strokeWidth="2" />
        <g transform={`translate(${x} ${y})`} fill="var(--orange)">
          <circle r="34" opacity=".2" />
          <circle r="25" opacity=".3" />
          <circle r="16" />
        </g>
        <g fill="var(--muted)" fontSize="15" fontWeight="700">
          <text x="40" y="197" textAnchor="middle">{d.level}</text>
          <text x="560" y="197" textAnchor="middle">{d.level + 1}</text>
        </g>
      </svg>
    </section>
  );
}
