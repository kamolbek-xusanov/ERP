import { useEffect, useState } from 'react';
import { isDark, tashkentHour } from '../scene/sky';

export type ThemeChoice = 'light' | 'dark' | 'system';

/** Foydalanuvchi o'zi tanlagan mavzu. Tanlamagan bo'lsa bo'sh turadi va sayt Toshkent vaqtiga qaraydi. */
const KEY = 'eduvia:theme-choice';

export const themeChoice = (): ThemeChoice | 'auto' => (localStorage.getItem(KEY) as ThemeChoice | null) ?? 'auto';

/** Mavzu qorong'i bo'lishi kerakmi. Soatga faqat foydalanuvchi mavzu tanlamaganda qaraladi. */
export function darkAt(hour: number, choice = themeChoice()) {
  if (choice === 'auto') return isDark(hour);
  if (choice === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches;
  return choice === 'dark';
}

export function initTheme() {
  document.documentElement.dataset.theme = darkAt(tashkentHour()) ? 'dark' : 'light';
  window.dispatchEvent(new Event('eduvia:theme'));
}

export function applyTheme(choice: ThemeChoice | 'auto') {
  if (choice === 'auto') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, choice);
  initTheme();
}

/** Hozirgi (hal qilingan) tema: 'dark' yoki 'light'. Boshqa joyda o'zgarsa, yangilanadi. */
export function useResolvedTheme() {
  const read = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  const [theme, setTheme] = useState<'light' | 'dark'>(read);
  useEffect(() => {
    const on = () => setTheme(read());
    on(); // birinchi render bilan effekt orasida tema o'zgargan bo'lishi mumkin
    window.addEventListener('eduvia:theme', on);
    return () => window.removeEventListener('eduvia:theme', on);
  }, []);
  return theme;
}
