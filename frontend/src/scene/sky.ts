import { DashboardGroup } from '../api/types';

/** Vaqt hamma joyda soatda: 14.5 = 14:30, Toshkent bo'yicha. */
export const DAY_START = 8;
export const DAY_END = 22;

export const tashkentHour = (now = Date.now()) => (now / 3_600_000 + 5) % 24;
const hourOf = (hhmm: string) => Number(hhmm.slice(0, 2)) + Number(hhmm.slice(3, 5)) / 60;

export const clockText = (t: number) => {
  const minutes = Math.floor(t * 60 + 1e-6) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const mix = (a: string, b: string, p: number) => {
  const x = rgb(a);
  const y = rgb(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p)).join(' ')})`;
};

/** Kun davomida osmon, tog', shahar, yer, daraxt va quyosh ranglari. Oralig'i silliq aralashtiriladi. */
const NIGHT = ['#0B1230', '#2A3263', '#1F2650', '#1A2048', '#10142F', '#0A0D22', '#F4EBD0'];
const KEYS: [number, string[]][] = [
  [0, NIGHT],
  [5.5, NIGHT],
  [8, ['#FFC48A', '#FFE9CF', '#C99A9E', '#A98394', '#4C5570', '#343D58', '#FF9A3C']],
  [10.5, ['#6FC0F2', '#DDF1FB', '#8FB1CF', '#7FA3C0', '#2F6B73', '#1F4F59', '#FFC22E']],
  [15, ['#58B2EE', '#D3ECFA', '#8FB1CF', '#7FA3C0', '#2F6B73', '#1F4F59', '#FFC22E']],
  [17.3, ['#F28A5E', '#FFD79A', '#B06A78', '#8A5470', '#40365A', '#2B2645', '#FF7038']],
  [19.3, ['#141D45', '#4A4A80', '#2C3262', '#262C5A', '#151A3A', '#0D112A', '#F4EBD0']],
  [22, NIGHT],
  [24, NIGHT],
];

export const isDark = (t: number) => t > 18.3 || t < 6.4;

/** Osmon rangi olinadigan soat. Mavzu soatga mos kelmasa ham osmon mavzuga yarashadi: tunda yorug' rejim shom, kunduzi qorong'i rejim tun bo'ladi. */
export const skyHour = (t: number, dark: boolean) => (dark ? (isDark(t) ? t : 21) : isDark(t) ? (t < 12 ? 8 : 17.3) : t);

export function skyAt(t: number) {
  const next = Math.max(1, KEYS.findIndex(([h]) => h > t));
  const [h0, a] = KEYS[next - 1];
  const [h1, b] = KEYS[next];
  const p = clamp((t - h0) / (h1 - h0));
  const color = (i: number) => mix(a[i], b[i], p);
  const night = Math.max(clamp((t - 17) / 2.3), clamp((7.4 - t) / 1.6));
  const stars = Math.max(clamp((t - 18) / 1.5), clamp((7 - t) / 1.5));
  const u = Math.min(1.1, Math.max(-0.1, (t - DAY_START) / (DAY_END - DAY_START)));
  const q = 1 - u;
  return {
    /** Kunning qancha qismi o'tgani: 0 = 08:00, 1 = 22:00. */
    progress: u,
    sun: { x: q * q * 500 + 2 * q * u * 960 + u * u * 1420, y: q * q * 480 - 2 * q * u * 270 + u * u * 480 },
    vars: {
      '--sky-1': color(0),
      '--sky-2': color(1),
      '--far': color(2),
      '--city': color(3),
      '--ground': color(4),
      '--tree': color(5),
      '--sun': color(6),
      '--stars': stars,
      '--daylight': 1 - stars,
      '--cloud': 0.8 - 0.7 * night,
      '--beam': 0.16 * night,
      '--bulb': mix('#DDE6EE', '#FFD9A0', night),
      '--wall': mix('#C9764F', '#4A2A38', night),
      '--roof': mix('#8A4430', '#2A1826', night),
      '--curtain': mix('#F3E3D3', '#3B2C48', night),
      '--glass-pane': mix('#9CC9E8', '#1E2140', night),
    },
  };
}

export type LessonState = 'none' | 'waiting' | 'live' | 'done';

/** Guruhning t paytdagi holati. Kuniga bir nechta dars bo'lsa: hozirgisi, bo'lmasa keyingisi, bo'lmasa oxirgisi. */
export function lessonAt(group: DashboardGroup, t: number): { state: LessonState; start?: string; end?: string; room?: string | null } {
  if (!group.today.length) return { state: 'none' };
  const live = group.today.find((l) => t >= hourOf(l.start) && t < hourOf(l.end));
  if (live) return { state: 'live', ...live };
  const waiting = group.today.find((l) => t < hourOf(l.start));
  if (waiting) return { state: 'waiting', ...waiting };
  return { state: 'done', ...group.today[group.today.length - 1] };
}
