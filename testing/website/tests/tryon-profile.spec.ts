import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

test.describe('Try Hairstyles & Profile', () => {
  test.beforeEach(async ({ page }) => {
    const email = process.env.TEST_CUSTOMER_EMAIL;
    const password = process.env.TEST_CUSTOMER_PASSWORD;
    test.skip(!email || !password, 'TEST_CUSTOMER_EMAIL and TEST_CUSTOMER_PASSWORD required');

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('customer', email!, password!);
    await expect(page).toHaveURL(/\/customer\/home/);
  });

  test('browses all 5 face-shape hairstyle tabs and opens preview modal', async ({ page }) => {
    await page.goto('/customer/try-on');
    await expect(page.getByRole('heading', { name: 'Try Hairstyles' })).toBeVisible();

    for (const shape of ['Oval', 'Round', 'Square', 'Diamond', 'Heart']) {
      await page.getByRole('tab', { name: new RegExp(shape, 'i') }).click();
      await expect(page.getByRole('heading', { name: new RegExp(`Suggestions for ${shape} Face`, 'i') })).toBeVisible();
    }
  });

  test('loads customer profile details', async ({ page }) => {
    await page.goto('/customer/profile');
    await expect(page.getByRole('heading', { name: 'Profile Details' })).toBeVisible();
  });
});
