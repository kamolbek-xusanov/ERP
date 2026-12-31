import { expect, test } from '@playwright/test';
import { STUDENT, TEACHER, signIn, watchErrors } from './helpers';

const PAGES = [
  { who: "o'quvchi", account: STUDENT, paths: ['/', '/groups', '/lessons', '/leaderboard', '/calendar', '/analytics', '/payments', '/career', '/guides', '/profile', '/settings'] },
  { who: 'ustoz', account: TEACHER, paths: ['/teacher', '/teacher/groups', '/teacher/lessons', '/teacher/lessons/new', '/teacher/journal', '/teacher/review', '/teacher/profile', '/teacher/settings'] },
];

for (const { who, account, paths } of PAGES) {
  test(`${who} hamma sahifani xatosiz ochadi`, async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, account);
    for (const path of paths) {
      await page.goto(path);
      await expect(page).toHaveURL(path);
      await expect(page.getByRole('heading').first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}
