import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { AdminPage } from '../pages/AdminPage';

test.describe('Admin & Responsive Layout @smoke', () => {
  test('login page has no horizontal overflow on desktop and mobile viewports', async ({ page }) => {
    await page.goto('/login');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });

  test('admin login accesses admin dashboard', async ({ page }) => {
    const email = process.env.TEST_ADMIN_EMAIL;
    const password = process.env.TEST_ADMIN_PASSWORD;
    test.skip(!email || !password, 'TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD required');

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('admin', email!, password!);

    const adminPage = new AdminPage(page);
    await adminPage.gotoDashboard();
  });
});
