import { memo } from 'react';

/** Yulduzlar har safar bir xil joyda chiqishi uchun oddiy hisob bilan sochiladi. */
const STARS = Array.from({ length: 64 }, (_, i) => ({
  x: (i * 397 + 61) % 1440,
  y: 20 + ((i * 211 + 37) % 300),
  r: i % 3 === 0 ? 1.8 : 1.2,
  delay: `${-(i % 7) * 0.6}s`,
}));

const Tree = ({ x, scale, sway }: { x: number; scale: number; sway: string }) => (
  <g transform={`translate(${x} 640) scale(${scale})`}>
    <g className="dx-tree" style={{ animationDelay: sway }}>
      <path d="M0 0v-60" stroke="var(--tree)" strokeWidth="8" />
      <ellipse cy="-92" rx="34" ry="48" fill="var(--tree)" />
      <ellipse cx="14" cy="-80" rx="24" ry="34" fill="var(--ground)" />
    </g>
  </g>
);

const Bird = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <path className="dx-wing" d={`M${x - 11 * s} ${y - 4 * s}q${7 * s}-${5 * s} ${11 * s} ${4 * s}q${4 * s}-${9 * s} ${11 * s}-${4 * s}`} />
);

const Back = memo(() => (
  <>
    <rect y="-30" width="1440" height="730" fill="url(#dx-sky)" />
    <g fill="#fff" opacity="var(--stars)">
      {STARS.map((s, i) => (
        <circle key={i} className="dx-star" cx={s.x} cy={s.y} r={s.r} style={{ animationDelay: s.delay }} />
      ))}
    </g>
    <path className="dx-arc dx-heaven" d="M500 480Q960-270 1420 480" />
    <path className="dx-heaven" d="M640 92a46 46 0 1 0 40 68a38 38 0 1 1-40-68z" fill="#F4EBD0" opacity="var(--stars)" />
  </>
));

const Front = memo(() => (
  <>
    <g className="dx-birds dx-heaven" opacity="var(--daylight)">
      <Bird x={690} y={150} s={1} />
      <Bird x={726} y={132} s={0.8} />
      <Bird x={752} y={160} s={0.7} />
    </g>
    <g fill="#fff" opacity="var(--cloud)">
      <g className="dx-cloud">
        <ellipse cx="560" cy="250" rx="70" ry="20" />
        <ellipse cx="590" cy="232" rx="40" ry="24" />
      </g>
      <g className="dx-cloud is-slow">
        <ellipse cx="1300" cy="130" rx="86" ry="20" />
        <ellipse cx="1270" cy="112" rx="44" ry="26" />
      </g>
    </g>
    <path d="M0 760V480L174 373L363 458L546 338L644 451L770 399L885 473L1027 345L1153 456L1317 392L1485 465V760z" fill="var(--far)" />
    <path d="M0 640V545H61V570H137V586H238V587H297V552H365V607H447V605H511V576H562V543H610V620H675V607H725V568H783V554H884V530H968V592H1046V514H1211V559H1257V542H1361V620H1459V680z" fill="var(--city)" opacity=".75" />
    <rect y="638" width="1440" height="62" fill="var(--ground)" />
    <Tree x={36} scale={1.1} sway="0s" />
    <Tree x={600} scale={0.95} sway="-2s" />
    <path d="M581 640 648 482h14l67 158z" fill="#FFB860" opacity="var(--beam)" />
    <path d="M655 640V482" stroke="#1B1A2C" strokeWidth="5" />
    <circle cx="655" cy="478" r="11" fill="var(--bulb)" />
    <Tree x={1415} scale={0.8} sway="-4s" />
  </>
));

/** Bezak: hamma ma'lumot yonidagi matn va bino ichida ham bor. Ranglar ota elementdagi CSS o'zgaruvchilardan keladi. */
export function Landscape({ sun }: { sun: { x: number; y: number } }) {
  return (
    <svg className="dx-landscape" aria-hidden="true" viewBox="0 -30 1440 730" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="dx-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sky-1)" />
          <stop offset="1" stopColor="var(--sky-2)" />
        </linearGradient>
      </defs>
      <Back />
      <g className="dx-heaven" opacity="var(--daylight)" fill="var(--sun)" transform={`translate(${sun.x.toFixed(1)} ${sun.y.toFixed(1)})`}>
        <circle className="dx-halo" r="84" opacity=".2" />
        <circle className="dx-halo is-inner" r="62" opacity=".3" />
        <circle r="42" />
      </g>
      <Front />
    </svg>
  );
}
