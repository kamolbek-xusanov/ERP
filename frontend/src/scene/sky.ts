import { DashboardGroup } from '../api/types';

/** Vaqt hamma joyda soatda: 14.5 = 14:30, Toshkent bo'yicha. */
export const tashkentHour = (now = Date.now()) => (now / 3_600_000 + 5) % 24;

/** Toshkentda quyosh chiqishi va botishi (NOAA formulasi, xatosi 1-2 daqiqa). Internet kerak emas. */
export function sunTimes(now = Date.now()) {
  const local = new Date(now + 5 * 3_600_000);
  const day = (Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - Date.UTC(local.getUTCFullYear(), 0, 1)) / 86_400_000;
  const b = ((2 * Math.PI) / 365) * day;
  const { sin, cos, tan, acos } = Math;
  const equation = 229.18 * (0.000075 + 0.001868 * cos(b) - 0.032077 * sin(b) - 0.014615 * cos(2 * b) - 0.040849 * sin(2 * b));
  const tilt = 0.006918 - 0.399912 * cos(b) + 0.070257 * sin(b) - 0.006758 * cos(2 * b) + 0.000907 * sin(2 * b) - 0.002697 * cos(3 * b) + 0.00148 * sin(3 * b);
  const rad = Math.PI / 180;
  const lat = 41.31 * rad;
  const half = acos(cos(90.833 * rad) / (cos(lat) * cos(tilt)) - tan(lat) * tan(tilt)) / rad;
  const noon = 720 - 4 * 69.28 - equation + 300;
  return { rise: (noon - 4 * half) / 60, set: (noon + 4 * half) / 60 };
}

export const { rise: SUNRISE, set: SUNSET } = sunTimes();

/** Surgich quyosh chiqishidan oldin boshlanadi: qishda 06:00, yozda 04:00. */
export const DAY_START = Math.min(6, 2 * Math.floor((SUNRISE - 0.6) / 2));
export const DAY_END = 22;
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

/** Kun davomida osmon (tepa, past), tog', shahar, yer, daraxt va quyosh ranglari. Oralig'i silliq aralashtiriladi. */
const NIGHT = ['#0B1230', '#2A3263', '#1F2650', '#1A2048', '#10142F', '#0A0D22', '#FF7038'];
const GLOW = ['#2B2A5E', '#7A3F6A', '#40386A', '#342F5E', '#1C1E42', '#131532', '#FF6A3A'];
const DAWN = ['#FFB07A', '#FFE3C0', '#C99A9E', '#A98394', '#4C5570', '#343D58', '#FF8A3C'];
const DAY = ['#6FC0F2', '#DDF1FB', '#8FB1CF', '#7FA3C0', '#2F6B73', '#1F4F59', '#FFC22E'];
const NOON = ['#58B2EE', '#D3ECFA', '#8FB1CF', '#7FA3C0', '#2F6B73', '#1F4F59', '#FFC22E'];
const DUSK = ['#F79C70', '#FFDCA4', '#CF98A0', '#8A5470', '#40365A', '#2B2645', '#FF6A35'];
const KEYS: [number, string[]][] = [
  [0, NIGHT],
  [SUNRISE - 1.4, NIGHT],
  [SUNRISE - 0.3, GLOW],
  [SUNRISE, DAWN],
  [SUNRISE + 2, DAY],
  [SUNSET - 2, NOON],
  [SUNSET - 0.5, DUSK],
  [SUNSET, DUSK],
  [SUNSET + 0.3, GLOW],
  [SUNSET + 2, NIGHT],
  [24, NIGHT],
];

/** Tashqarida qorong'imi: sahna ustidagi yozuv rangi va avtomatik mavzu shunga qaraydi. */
export const isDark = (t: number) => t > SUNSET + 0.13 || t < SUNRISE - 0.13;

/** Yo'l nuqtasi: x chapdan o'ngga, h balandlik (ikkalasi 0..1). Ufqdan tik ko'tariladi, tepada uzoqroq turadi. */
export const onArc = (u: number) => {
  const s = Math.sin(Math.PI * u);
  return { x: (1 - Math.cos(Math.PI * clamp(u))) / 2, h: Math.sign(s) * Math.abs(s) ** 0.6 };
};

export function skyAt(t: number) {
  const next = Math.max(1, KEYS.findIndex(([h]) => h > t));
  const [h0, a] = KEYS[next - 1];
  const [h1, b] = KEYS[next];
  const p = clamp((t - h0) / (h1 - h0));
  const color = (i: number) => mix(a[i], b[i], p);
  const night = Math.max(clamp((t - SUNSET + 0.3) / 1.6), clamp((SUNRISE + 0.4 - t) / 1.4));
  const stars = Math.max(clamp((t - SUNSET - 0.3) / 1.2), clamp((SUNRISE - 0.3 - t) / 1.1));
  const moonrise = SUNSET + 0.4;
  return {
    /** Quyosh va oy yo'lining qancha qismi o'tgani: 0 = chiqish, 0.5 = eng tepada, 1 = botish. */
    sun: (t - SUNRISE) / (SUNSET - SUNRISE),
    moon: ((t < 12 ? t + 24 : t) - moonrise) / (24 + SUNRISE - 0.4 - moonrise),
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
