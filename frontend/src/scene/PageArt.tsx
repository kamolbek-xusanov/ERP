import { ReactNode } from 'react';

const C = { orange: '#FFB020', deep: '#F08A24', navy: '#10213F', brick: '#C9764F', cream: '#FFF3DC', blue: '#2F7BE5', sky: '#A9D3F5', teal: '#2F6B73', green: '#2E9E6B', red: '#D8483E', grey: '#C9D3E2', skin: '#F2C39B' };

const Coins = ({ x, n }: { x: number; n: number }) => (
  <g>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${x} ${150 - i * 12})`}>
        <rect x="-26" y="-12" width="52" height="11" rx="5" fill={i % 2 ? C.orange : C.deep} />
        <path d="M-14-9v5M-4-9v5M6-9v5M16-9v5" stroke={C.navy} strokeOpacity=".25" strokeWidth="2" />
      </g>
    ))}
  </g>
);

const Gear = ({ x, y, r, color, back }: { x: number; y: number; r: number; color: string; back?: boolean }) => {
  const c = 2 * Math.PI * r;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`art-spin ${back ? 'is-back' : ''}`}>
        <circle r={r} fill="none" stroke={color} strokeWidth={r * 0.42} strokeDasharray={`${c / 16} ${c / 16}`} />
        <circle r={r * 0.86} fill={color} />
        <circle r={r * 0.36} fill="var(--ground)" />
      </g>
    </g>
  );
};

const Pupil = ({ x, shirt, hair, h = 0, late = 0 }: { x: number; shirt: string; hair: string; h?: number; late?: number }) => (
  <g transform={`translate(${x} ${150 + h})`}>
    <g className="art-bob" style={{ animationDelay: `${-late}s` }}>
      <path d="M-24 0v-34a24 24 0 0 1 48 0V0z" fill={shirt} />
      <circle cy="-72" r="20" fill={C.skin} />
      <path d="M-21-72a21 21 0 0 1 42 0c-8-8-14-10-21-10s-13 2-21 10z" fill={hair} />
    </g>
  </g>
);

const Bag = ({ x, s, a, b }: { x: number; s: number; a: string; b: string }) => (
  <g transform={`translate(${x} 150) scale(${s})`}>
    <path d="M-14-92v-8a14 14 0 0 1 28 0v8" fill="none" stroke={C.navy} strokeWidth="6" />
    <path d="M-38 0v-62a34 34 0 0 1 76 0V0z" fill={a} />
    <rect x="-28" y="-44" width="56" height="36" rx="8" fill={b} />
    <path d="M-28-32h56" stroke={C.navy} strokeOpacity=".35" strokeWidth="3" />
    <rect x="-5" y="-36" width="10" height="12" rx="3" fill={C.cream} />
  </g>
);

const Books = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 150)`}>
    <rect x="-40" y="-14" width="80" height="14" rx="3" fill={C.brick} />
    <rect x="-34" y="-28" width="70" height="14" rx="3" fill={C.cream} />
    <rect x="-38" y="-42" width="72" height="14" rx="3" fill={C.blue} />
  </g>
);

const today = () => new Date(Date.now() + 5 * 3_600_000).getUTCDate();

const ART: Record<string, () => ReactNode> = {
  students: () => (
    <>
      <Books x={52} />
      <circle cx="52" cy="96" r="12" fill={C.red} />
      <path d="M52 86q2-8 9-9" stroke={C.teal} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Bag x={196} s={0.82} a={C.blue} b={C.sky} />
      <Bag x={134} s={1.12} a={C.orange} b={C.deep} />
    </>
  ),
  teachers: () => (
    <>
      <path d="M62 150 92 40M188 150 158 40" stroke={C.brick} strokeWidth="8" strokeLinecap="round" />
      <rect x="40" y="26" width="170" height="96" rx="8" fill={C.brick} />
      <rect x="48" y="34" width="154" height="80" rx="4" fill="#1F4F59" />
      <g className="art-chalk" fill="none" stroke={C.cream} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m66 92 14-36 14 36M71 80h18" />
        <path d="M112 74h18M121 65v18" />
        <path d="M148 56h14a9 9 0 0 1 0 18h-14zM148 74h17a9 9 0 0 1 0 18h-17z" />
      </g>
      <rect x="108" y="116" width="34" height="8" rx="3" fill={C.cream} />
    </>
  ),
  groups: () => (
    <>
      <Pupil x={62} shirt={C.blue} hair={C.navy} late={1.2} />
      <Pupil x={186} shirt={C.green} hair="#6B3A24" late={2.1} />
      <Pupil x={124} shirt={C.orange} hair="#3A2418" h={6} />
    </>
  ),
  rooms: () => (
    <>
      <path d="M125 30V4" stroke={C.navy} strokeWidth="4" />
      <path className="art-flag" d="M127 4h34l-8 9 8 9h-34z" fill={C.orange} />
      <rect x="28" y="52" width="194" height="98" fill={C.brick} />
      <path d="M18 54 125 22l107 32z" fill="#8A4430" />
      {[44, 82, 146, 184].map((x, i) => (
        <g key={x}>
          <rect className={i % 2 ? 'art-lamp' : 'art-lamp is-late'} x={x} y="68" width="24" height="26" rx="3" />
          <rect className={i % 2 ? 'art-lamp is-late' : 'art-lamp'} x={x} y="106" width="24" height="26" rx="3" />
        </g>
      ))}
      <rect x="111" y="100" width="28" height="50" rx="3" fill={C.navy} />
      <circle cx="132" cy="126" r="2.5" fill={C.orange} />
    </>
  ),
  payments: () => (
    <>
      <Coins x={66} n={4} />
      <Coins x={126} n={7} />
      <Coins x={186} n={3} />
      <g className="art-bob">
        <circle cx="186" cy="70" r="26" fill={C.orange} />
        <circle cx="186" cy="70" r="19" fill="none" stroke={C.deep} strokeWidth="4" />
        <text x="186" y="75" textAnchor="middle" fontSize="13" fontWeight="800" fontFamily="var(--font)" fill={C.navy}>
          so'm
        </text>
      </g>
    </>
  ),
  journal: () => (
    <>
      <path d="M125 140C98 122 62 122 34 132V46c28-10 64-10 91 8z" fill={C.cream} />
      <path d="M125 140c27-18 63-18 91-8V46c-28-10-64-10-91 8z" fill="#FFE3B0" />
      <path d="M34 132c28-10 64-10 91 8 27-18 63-18 91-8v14H34z" fill={C.brick} />
      <path d="M52 66c18-4 38-3 56 5M52 84c18-4 38-3 56 5M52 102c18-4 38-3 56 5" stroke={C.navy} strokeOpacity=".4" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="m144 74 8 8 14-16M144 100l8 8 14-16" stroke={C.green} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g className="art-write">
        <path d="m182 92 34-58 14 8-34 58-15 9z" fill={C.blue} />
        <path d="m182 92 14 8-15 9z" fill={C.navy} />
      </g>
    </>
  ),
  settings: () => (
    <>
      <Gear x={96} y={92} r={46} color={C.orange} />
      <Gear x={178} y={108} r={31} color={C.blue} back />
    </>
  ),
  lessons: () => (
    <>
      <path d="M125 116v20M92 150l33-20 33 20" stroke={C.navy} strokeWidth="7" strokeLinecap="round" fill="none" />
      <rect x="30" y="14" width="190" height="106" rx="10" fill={C.navy} />
      <rect x="39" y="23" width="172" height="88" rx="4" fill={C.cream} />
      <circle className="art-pulse" cx="125" cy="66" r="25" fill={C.orange} />
      <path d="m117 53 22 13-22 13z" fill={C.navy} />
      <path d="M50 100h150" stroke={C.grey} strokeWidth="5" strokeLinecap="round" />
      <path d="M50 100h62" stroke={C.red} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  bell: () => (
    <>
      <path d="M64 150V22h122v128" fill="none" stroke={C.brick} strokeWidth="11" strokeLinejoin="round" />
      <g className="art-swing">
        <path d="M125 22v16" stroke={C.navy} strokeWidth="6" />
        <path d="M89 104c8-10 8-22 9-36a27 27 0 0 1 54 0c1 14 1 26 9 36z" fill={C.orange} />
        <rect x="84" y="102" width="82" height="10" rx="5" fill={C.deep} />
        <circle cx="125" cy="120" r="9" fill={C.navy} />
      </g>
    </>
  ),
  trophy: () => (
    <>
      <rect x="92" y="96" width="66" height="54" fill={C.orange} />
      <rect x="28" y="116" width="64" height="34" fill={C.sky} />
      <rect x="158" y="126" width="64" height="24" fill={C.brick} />
      <g fontFamily="var(--display)" fontWeight="800" fill={C.navy} textAnchor="middle">
        <text x="125" y="134" fontSize="28">1</text>
        <text x="60" y="142" fontSize="20">2</text>
        <text x="190" y="145" fontSize="17">3</text>
      </g>
      <path d="M103 32H90c0 18 6 26 18 27M147 32h13c0 18-6 26-18 27" fill="none" stroke={C.deep} strokeWidth="6" />
      <path d="M100 24h50v22a25 25 0 0 1-50 0z" fill="#FFD066" />
      <path d="M121 70h8v14h-8zM108 84h34v12h-34z" fill={C.deep} />
      <path className="art-pulse" d="m186 40 5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill={C.cream} />
    </>
  ),
  calendar: () => (
    <>
      <path d="M78 150V20M172 150V20" stroke={C.brick} strokeWidth="8" />
      <rect x="50" y="22" width="150" height="112" rx="12" fill={C.cream} />
      <path d="M50 52V34a12 12 0 0 1 12-12h126a12 12 0 0 1 12 12v18z" fill={C.red} />
      <path d="M86 14v18M125 14v18M164 14v18" stroke={C.navy} strokeWidth="6" strokeLinecap="round" />
      <text x="125" y="114" textAnchor="middle" fontSize="58" fontWeight="800" fontFamily="var(--display)" fill={C.navy}>
        {today()}
      </text>
    </>
  ),
  chart: () => (
    <>
      {[
        [38, 40, C.sky],
        [82, 64, C.blue],
        [126, 52, C.brick],
        [170, 92, C.orange],
      ].map(([x, h, c], i) => (
        <rect key={i} className="art-grow" style={{ animationDelay: `${i * 0.09}s` }} x={x} y={150 - Number(h)} width="34" height={h} rx="4" fill={String(c)} />
      ))}
      <path d="m50 84 44-26 44 14 56-48" fill="none" stroke={C.cream} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M176 22h20v20" fill="none" stroke={C.cream} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  career: () => (
    <>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={30 + i * 46} y={126 - i * 24} width={192 - i * 46} height={24 + i * 24} fill={[C.sky, C.blue, C.brick, C.orange][i]} />
      ))}
      <path d="M196 54V4" stroke={C.navy} strokeWidth="5" strokeLinecap="round" />
      <path className="art-flag" d="M198 6h34l-8 10 8 10h-34z" fill={C.red} />
      <g transform="translate(54 126)">
        <path d="M-9-28v-6h18v6" fill="none" stroke={C.navy} strokeWidth="4" />
        <rect x="-19" y="-28" width="38" height="28" rx="5" fill={C.navy} />
        <rect x="-4" y="-18" width="8" height="7" rx="2" fill={C.orange} />
      </g>
    </>
  ),
  guides: () => (
    <>
      <path d="M125 150V12" stroke={C.brick} strokeWidth="11" strokeLinecap="round" />
      <path d="M92 24h98l18 17-18 17H92z" fill={C.orange} />
      <path d="M158 68H62L44 85l18 17h96z" fill={C.sky} />
      <path d="M108 41h68M76 85h66" stroke={C.navy} strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(152 0)">
        <Books x={38} />
      </g>
    </>
  ),
  review: () => (
    <>
      <rect x="58" y="16" width="104" height="134" rx="8" fill={C.cream} transform="rotate(-4 110 83)" />
      <path d="M78 44h58M77 62h64M78 80h40" stroke={C.navy} strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" />
      <g className="art-stamp">
        <circle cx="156" cy="104" r="35" fill={C.green} />
        <path d="m140 105 11 11 21-24" fill="none" stroke={C.cream} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  profile: () => (
    <g className="art-swing">
      <path d="M98-20 125 40 152-20" fill="none" stroke={C.blue} strokeWidth="9" />
      <rect x="66" y="36" width="118" height="106" rx="12" fill={C.cream} />
      <rect x="111" y="42" width="28" height="7" rx="3.5" fill={C.navy} />
      <circle cx="98" cy="82" r="14" fill={C.skin} />
      <path d="M76 124a22 22 0 0 1 44 0z" fill={C.orange} />
      <path d="M132 80h36M132 96h36M132 112h22" stroke={C.navy} strokeOpacity=".45" strokeWidth="6" strokeLinecap="round" />
    </g>
  ),
};

export type ArtName = keyof typeof ART;

const BY_PATH: [RegExp, ArtName][] = [
  [/^\/$/, 'students'],
  [/^\/teacher$/, 'teachers'],
  [/\/students/, 'students'],
  [/\/teachers/, 'teachers'],
  [/\/groups/, 'groups'],
  [/\/rooms/, 'rooms'],
  [/\/payments/, 'payments'],
  [/\/(audit|journal)/, 'journal'],
  [/\/settings/, 'settings'],
  [/\/profile/, 'profile'],
  [/\/lessons\/new/, 'bell'],
  [/\/exams/, 'review'],
  [/\/lessons/, 'lessons'],
  [/\/leaderboard/, 'trophy'],
  [/\/calendar/, 'calendar'],
  [/\/analytics/, 'chart'],
  [/\/career/, 'career'],
  [/\/guides/, 'guides'],
  [/\/review/, 'review'],
];
export const artFor = (path: string): ArtName => BY_PATH.find(([re]) => re.test(path))?.[1] ?? 'rooms';

/** Bo'lim buyumi. Faqat bezak: sahifa nomi yonida matn bilan ham yozilgan. */
export const PageArt = ({ name }: { name: ArtName }) => (
  <svg className="st-art" viewBox="0 0 250 156">
    <ellipse cx="125" cy="150" rx="112" ry="7" fill="var(--tree)" />
    {ART[name]()}
  </svg>
);
