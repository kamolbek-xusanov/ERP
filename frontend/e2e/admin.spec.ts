import { expect, test } from '@playwright/test';
import { ADMIN, signIn, watchErrors } from './helpers';

test("admin xona qo'shadi va sig'imini o'zgartiradi", async ({ page }) => {
  await signIn(page, ADMIN);
  await page.goto('/admin/rooms');
  await page.locator('input[name=name]').fill('Sinov xonasi');
  await page.locator('input[name=capacity]').fill('8');
  await page.getByRole('button', { name: "Qo'shish", exact: true }).click();
  const row = page.locator('ul.list li').filter({ hasText: 'Sinov xonasi' });
  await expect(row).toContainText("(8 o'rin)");

  await row.getByRole('button', { name: "O'zgartirish" }).click();
  const form = page.locator('ul.list form');
  await form.locator('input[name=capacity]').fill('9');
  await form.getByRole('button', { name: 'Saqlash' }).click();
  await expect(row).toContainText("(9 o'rin)");
});

test("admin to'lov yozadi, keyin uni sabab bilan bekor qiladi", async ({ page }) => {
  await signIn(page, ADMIN);
  await page.goto('/admin/payments');
  await page.getByRole('button', { name: "To'lovni yozish" }).click();
  await page.locator('select[name=studentId]').selectOption({ label: 'Sardor Aliyev' });
  await expect(page.locator('select[name=groupId]')).not.toHaveValue('');
  await page.locator('input[name=amount]').fill('123000');
  await page.locator('input[name=method]').fill('Naqd sinov');
  await page.getByRole('button', { name: 'Yozish', exact: true }).click();
  await expect(page.getByText("To'lov yozildi.")).toBeVisible();

  const row = page.getByRole('row').filter({ hasText: 'Naqd sinov' });
  await row.getByRole('button', { name: "To'lovni bekor qilish" }).click();
  await page.locator('input[name=reason]').fill('Sinov uchun yozilgan');
  await page.getByRole('dialog').getByRole('button', { name: "To'lovni bekor qilish" }).click();
  await expect(row).toContainText('Bekor qilingan');
  await expect(row).toContainText('Sinov uchun yozilgan');
});

test('admin hamma sahifani xatosiz ochadi, telefonda yon tomonga surilmaydi', async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, ADMIN);
  for (const path of ['', '/students', '/teachers', '/groups', '/rooms', '/payments', '/audit', '/profile', '/settings']) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/admin${path}`);
    await expect(page.getByRole('heading').first()).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: path }).toBeLessThanOrEqual(390);
  }
  expect(errors).toEqual([]);
});
