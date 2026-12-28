import { memo, useLayoutEffect, useRef, useState } from 'react';
import { onArc, skyAt } from '../../../scene/sky';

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

interface Path {
  left: number;
  right: number;
  top: number;
  horizon: number;
}

/** CSS animatsiya (transform) o'lchovga ta'sir qilmasligi uchun offset* bilan hisoblanadi. */
function boxIn(root: HTMLElement, selector: string) {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) return null;
  let left = 0;
  let top = 0;
  for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) {
    left += n.offsetLeft;
    top += n.offsetTop;
  }
  return { left, top, right: left + el.offsetWidth };
}

const SVG = { viewBox: '0 -30 1440 730', preserveAspectRatio: 'xMidYMax slice' };

/**
 * Osmon, quyosh va oy yo'li, tog' va shahar. Quyosh `around` elementning chap yonida tog' ortidan chiqadi,
 * ustidan o'tib, o'ng yonida botadi. Tor ekranda yon joy yo'q: u `cover` kartasi ortidan chiqib, ortiga botadi.
 */
export function Landscape({ t, around, cover, gap = 44 }: { t: number; around: string; cover: string; gap?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState<Path>();

  useLayoutEffect(() => {
    const scene = box.current?.parentElement;
    if (!scene) return;
    const measure = () => {
      const w = scene.offsetWidth;
      const h = scene.offsetHeight;
      // Panel yopishqoq (sticky): offsetTop sahifa surilganda o'zgaradi, ekrandagi o'rni esa o'zgarmaydi.
      const ceiling = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
      const target = boxIn(scene, around);
      const card = boxIn(scene, cover);
      if (target && w - target.right > 90) {
        const scale = Math.max(w / 1440, h / 730);
        setPath({ left: target.left - gap, right: target.right + Math.min(84, (w - target.right) / 2), top: ceiling + 66, horizon: h - 250 * scale });
      } else setPath({ left: w * (w > 700 ? 0.62 : 0.76), right: Math.min(w * 0.88, (card?.right ?? w) - 60), top: ceiling + 48, horizon: (card?.top ?? h / 2) + 40 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(scene);
    return () => ro.disconnect();
  }, [around, cover, gap]);

  const at = (u: number) => {
    const { left, right, top, horizon } = path as Path;
    const { x, h } = onArc(u);
    return { x: left + (right - left) * x, y: horizon - h * (horizon - top) };
  };
  const move = (u: number) => {
    const { x, y } = at(u);
    return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` };
  };
  const { sun, moon } = skyAt(t);
  const up = (u: number) => u > -0.08 && u < 1.08;

  return (
    <div className="dx-landscape" aria-hidden="true" ref={box}>
      <svg {...SVG}>
        <defs>
          <linearGradient id="dx-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-1)" />
            <stop offset="1" stopColor="var(--sky-2)" />
          </linearGradient>
        </defs>
        <Back />
      </svg>
      {path && (
        <>
          <svg className="dx-heaven">
            <path
              className="dx-arc"
              d={`M${Array.from({ length: 49 }, (_, i) => {
                const { x, y } = at(i / 48);
                return `${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join('L')}`}
            />
          </svg>
          {up(sun) && <span className="dx-sun" style={move(sun)} />}
          {up(moon) && (
            <span className="dx-moon" style={move(moon)}>
              <svg viewBox="0 0 60 60">
                <path d="M34 6a25 25 0 1 0 21 37A22 22 0 1 1 34 6z" fill="#F4EBD0" />
              </svg>
            </span>
          )}
        </>
      )}
      <svg {...SVG}>
        <Front />
      </svg>
    </div>
  );
}
