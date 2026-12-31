import { Page, expect } from '@playwright/test';

/** Demo ma'lumotdagi hisoblar (backend/src/database/seed.ts). Faqat vaqtinchalik test bazasida. */
export const ADMIN = ['admin', 'admin123'] as const;
export const TEACHER = ['dilnoza.rahimova', 'ustoz123'] as const;
export const STUDENT = ['bekzod.rahimov', 'oquvchi123'] as const;

export async function signIn(page: Page, [login, password]: readonly [string, string]) {
  await page.goto('/login');
  await page.locator('input[name=login]').fill(login);
  await page.locator('input[name=password]').fill(password);
  await page.getByRole('button', { name: 'Kirish' }).click();
  await expect(page).not.toHaveURL(/\/login$/);
}

/** Tekshirishda konsolga chiqqan xatolar ham sinovni yiqitadi. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}
