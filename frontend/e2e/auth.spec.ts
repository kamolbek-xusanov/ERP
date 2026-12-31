import { expect, test } from '@playwright/test';
import { ADMIN, STUDENT, signIn } from './helpers';

test("noto'g'ri parolda xabar chiqadi va foydalanuvchi kirmaydi", async ({ page }) => {
  await page.goto('/login');
  await page.locator('input[name=login]').fill('admin');
  await page.locator('input[name=password]').fill('xato-parol');
  await page.getByRole('button', { name: 'Kirish' }).click();
  await expect(page.getByText("Login yoki parol noto'g'ri.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("kirmagan odam ichki sahifani ocholmaydi, o'quvchi admin sahifasiga o'tolmaydi", async ({ page }) => {
  await page.goto('/admin/payments');
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, STUDENT);
  await page.goto('/admin/payments');
  await expect(page).toHaveURL('/');
});

test("access token eskirsa, sahifa o'zi yangilaydi; chiqilgach token qolmaydi", async ({ page }) => {
  await signIn(page, ADMIN);
  const before = await page.evaluate(() => {
    localStorage.setItem('eduvia:token', 'eskirgan');
    return localStorage.getItem('eduvia:refresh');
  });
  await page.goto('/admin/rooms');
  await expect(page.getByRole('heading', { name: 'Xonalar', exact: true, level: 1 })).toBeVisible();
  const after = await page.evaluate(() => localStorage.getItem('eduvia:refresh'));
  expect(after).toBeTruthy();
  expect(after).not.toBe(before);

  await page.getByRole('button', { name: 'Chiqish' }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('eduvia:refresh'))).toBeNull();
});
