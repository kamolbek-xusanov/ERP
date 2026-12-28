import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../../hooks/useUi';
import { darkAt, initTheme, themeChoice } from '../../../utils/theme';
import { DAY_END, DAY_START, isDark, SUNRISE, SUNSET, tashkentHour } from '../../../scene/sky';

/** live: haqiqiy vaqt. free: foydalanuvchi surgan vaqt. moving: animatsiya ketyapti. */
type Mode = 'live' | 'free' | 'moving';

const INTRO_KEY = 'eduvia:dashboard-intro';

function introStart(): number | null {
  if (prefersReducedMotion() || sessionStorage.getItem(INTRO_KEY)) return null;
  return tashkentHour() > DAY_START + 0.5 ? DAY_START : null;
}

export function useDayClock() {
  const [mode, setMode] = useState<Mode>('live');
  const [t, setT] = useState(() => introStart() ?? tashkentHour());
  const raf = useRef(0);
  const now = useRef(t);
  now.current = t;

  const stop = useCallback(() => cancelAnimationFrame(raf.current), []);

  const goLive = useCallback(() => {
    stop();
    setMode('live');
    setT(tashkentHour());
  }, [stop]);

  const run = useCallback(
    (from: number, to: number, ms: number, done: () => void, ease = false) => {
      stop();
      setMode('moving');
      const began = performance.now();
      const frame = (at: number) => {
        const p = Math.min(1, Math.max(0, (at - began) / ms));
        if (p >= 1) return done();
        setT(from + (to - from) * (ease ? 1 - (1 - p) ** 3 : p));
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    },
    [stop],
  );

  const pick = useCallback(
    (value: number) => {
      stop();
      setMode('free');
      setT(value);
    },
    [stop],
  );

  const glideTo = useCallback(
    (value: number | 'now') => {
      const target = value === 'now' ? tashkentHour() : value;
      const done = () => (value === 'now' ? goLive() : pick(target));
      if (prefersReducedMotion()) done();
      else run(now.current, target, 1400, done, true);
    },
    [goLive, pick, run],
  );

  const togglePlay = useCallback(() => {
    if (mode === 'moving') pick(now.current);
    else if (prefersReducedMotion()) pick([SUNRISE + 0.4, 10.5, 14.5, SUNSET - 0.3, 21].find((h) => h > now.current + 0.01) ?? SUNRISE + 0.4);
    else run(DAY_START, DAY_END, 10_000, () => pick(DAY_END));
  }, [mode, pick, run]);

  // Kirishda kun tongdan hozirgacha tez o'tadi (brauzer sessiyasida bir marta).
  useEffect(() => {
    if (introStart() !== null) {
      run(DAY_START, tashkentHour(), 3200, () => {
        sessionStorage.setItem(INTRO_KEY, '1');
        goLive();
      }, true);
    }
    return stop;
  }, [run, goLive, stop]);

  useEffect(() => {
    if (mode !== 'live') return;
    const timer = window.setInterval(() => setT(tashkentHour()), 10_000);
    return () => window.clearInterval(timer);
  }, [mode]);

  /* Osmon va mavzu alohida: osmon (data-scene) doim vaqt bilan yuradi, quyosh/oy tugmasi faqat
     karta va menyularni (data-theme) almashtiradi. Mavzu tanlanmagan bo'lsa, u ham vaqtga ergashadi. */
  const night = isDark(t);
  const [choice, setChoice] = useState(themeChoice);
  const dark = darkAt(t, choice);

  useLayoutEffect(() => {
    document.documentElement.dataset.scene = night ? 'night' : 'day';
  }, [night]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    window.dispatchEvent(new Event('eduvia:theme'));
  }, [dark, choice]);

  useEffect(() => {
    const onTheme = () => setChoice(themeChoice());
    window.addEventListener('eduvia:theme', onTheme);
    return () => window.removeEventListener('eduvia:theme', onTheme);
  }, []);

  useLayoutEffect(
    () => () => {
      delete document.documentElement.dataset.scene;
      initTheme();
    },
    [],
  );

  return { t, live: mode === 'live', moving: mode === 'moving', pick, togglePlay, backToNow: () => glideTo('now') };
}
