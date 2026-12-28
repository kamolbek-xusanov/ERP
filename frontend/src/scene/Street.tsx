import { CSSProperties, memo, useEffect, useLayoutEffect, useState } from 'react';
import { initTheme, themeChoice } from '../utils/theme';
import { ArtName, PageArt } from './PageArt';
import { isDark, onArc, skyAt, tashkentHour } from './sky';
import './street.css';

const STARS = Array.from({ length: 46 }, (_, i) => ({ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 23 + 7) % 68}%`, delay: `${-(i % 7) * 0.6}s`, big: i % 4 === 0 }));

/** Shahar uylari har safar bir xil chiqishi uchun oddiy hisob bilan teriladi. */
const HOUSES = Array.from({ length: 34 }, (_, i) => {
  const h = 40 + ((i * 53) % 66);
  return { x: -120 + i * 72, w: 54 + ((i * 29) % 26), h, windows: Array.from({ length: Math.floor(h / 26) }, (_v, k) => (i * 7 + k * 5) % 3 > 0) };
});
const TREES = Array.from({ length: 13 }, (_, i) => ({ x: -60 + i * 196 + ((i * 47) % 60), s: 0.55 + ((i * 31) % 30) / 100 }));

const Hills = memo(() => <path d="M-200 230V120L-40 60L120 128L300 34L430 112L560 70L700 130L860 40L1010 118L1160 66L1330 132L1500 48L1640 120L1800 70L1980 230z" fill="var(--far)" />);

const City = memo(() => (
  <g>
    {HOUSES.map((h, i) => (
      <g key={i}>
        <rect x={h.x} y={230 - h.h} width={h.w} height={h.h} fill="var(--city)" />
        {h.windows.map((lit, k) => lit && <rect key={k} className="st-window" x={h.x + 12 + (k % 2) * 20} y={230 - h.h + 12 + k * 22} width="10" height="12" rx="1.5" />)}
      </g>
    ))}
  </g>
));

const Trees = memo(() => (
  <g>
    {TREES.map((t, i) => (
      <g key={i} transform={`translate(${t.x} 232) scale(${t.s})`}>
        <path d="M0 0v-46" stroke="var(--tree)" strokeWidth="8" />
        <ellipse cy="-72" rx="30" ry="42" fill="var(--tree)" />
      </g>
    ))}
  </g>
));

const layer = (stop: number, step: number): CSSProperties => ({ transform: `translateX(${-Math.min(stop, 10) * step}px)` });

/**
 * Sahifa tepasidagi "Eduvia ko'chasi". Har bo'lim ko'chadagi bitta bekat: menyuda bo'lim
 * almashganda manzara suriladi va shu bo'limning buyumi chiqadi. Quyosh va oy Toshkent vaqti bilan yuradi, mavzu ularga ta'sir qilmaydi.
 */
export function Street({ stop, art }: { stop: number; art: ArtName }) {
  const [t, setT] = useState(() => tashkentHour());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setT(tashkentHour());
      if (themeChoice() === 'auto') initTheme();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Sarlavha osmon ustida turadi, shuning uchun uning rangi mavzuga emas, osmonga qaraydi.
  const night = isDark(t);
  useLayoutEffect(() => {
    document.documentElement.dataset.sky = night ? 'night' : 'day';
    return () => {
      delete document.documentElement.dataset.sky;
    };
  }, [night]);

  const { sun, moon, vars } = skyAt(t);
  const place = (u: number) => {
    const { x, h } = onArc(u);
    return { '--u': x, '--h': h } as CSSProperties;
  };
  const up = (u: number) => u > -0.08 && u < 1.08;
  return (
    <div className={`street ${night ? 'is-night' : ''}`} aria-hidden="true" data-no-i18n style={vars as CSSProperties}>
      <div className="st-stars">
        {STARS.map((s, i) => (
          <i key={i} className={`st-star ${s.big ? 'is-big' : ''} ${parseInt(s.left) < 48 ? 'is-left' : ''}`} style={{ left: s.left, top: s.top, animationDelay: s.delay }} />
        ))}
      </div>
      {up(moon) && (
        <svg className="st-moon" viewBox="0 0 60 60" style={place(moon)}>
          <path d="M34 6a25 25 0 1 0 21 37A22 22 0 1 1 34 6z" fill="#F4EBD0" />
        </svg>
      )}
      {up(sun) && <i className="st-sun" style={place(sun)} />}
      <i className="st-cloud" />
      <i className="st-cloud is-far" />
      <svg className="st-land" viewBox="0 0 1440 230" preserveAspectRatio="xMidYMax slice">
        <g className="st-layer" style={layer(stop, 10)}>
          <g className="st-hills">
            <Hills />
          </g>
        </g>
      </svg>
      <svg className="st-land is-town" viewBox="0 0 1440 230" preserveAspectRatio="xMidYMax slice">
        <g className="st-layer" style={layer(stop, 36)}>
          <City />
        </g>
        <g className="st-layer" style={layer(stop, 62)}>
          <Trees />
        </g>
      </svg>
      <div className="st-ground" />
      <PageArt key={art} name={art} />
    </div>
  );
}
