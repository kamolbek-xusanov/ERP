import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../../hooks/useUi';
import { darkAt, initTheme, themeChoice } from '../../../utils/theme';
import { DAY_END, DAY_START, tashkentHour } from '../../../scene/sky';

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
    else if (prefersReducedMotion()) pick([8.5, 10.5, 14.5, 18.5, 21].find((h) => h > now.current + 0.01) ?? 8.5);
    else run(DAY_START, DAY_END, 10_000, () => pick(DAY_END));
  }, [mode, pick, run]);

  // Kirishda kun 08:00 dan hozirgacha tez o'tadi (brauzer sessiyasida bir marta).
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

  /* Mavzu va vaqt alohida: quyosh/oy tugmasi faqat ranglarni almashtiradi, soat joyida qoladi.
     Foydalanuvchi mavzu tanlamagan bo'lsa, ranglar sahnadagi vaqtga ergashadi. */
  const [choice, setChoice] = useState(themeChoice);
  const dark = darkAt(t, choice);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.scene = dark ? 'night' : 'day';
    root.dataset.theme = dark ? 'dark' : 'light';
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

  return { t, dark, live: mode === 'live', moving: mode === 'moving', pick, togglePlay, backToNow: () => glideTo('now') };
}
