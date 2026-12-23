import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

test.describe('Authentication & Route Guards @smoke', () => {
  test('renders brand login page and validates empty submit', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await page.getByRole('button', { name: 'Log In' }).click();
    await expect(page.getByText('Please select a role.')).toBeVisible();
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
  });

  test('navigates between login, signup, and reset password', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Sign Up' }).click();
    await expect(page).toHaveURL(/\/signup/);
    await expect(page.getByRole('heading', { name: 'Create an Account' })).toBeVisible();

    await page.goto('/login');
    await page.getByRole('link', { name: /Reset Password/i }).click();
    await expect(page).toHaveURL(/\/reset-password/);
  });

  test('redirects unauthenticated visitors from protected routes to login', async ({ page }) => {
    await page.goto('/customer/home');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('customer login with synthetic test account reaches customer home', async ({ page }) => {
    const email = process.env.TEST_CUSTOMER_EMAIL;
    const password = process.env.TEST_CUSTOMER_PASSWORD;
    test.skip(!email || !password, 'TEST_CUSTOMER_EMAIL and TEST_CUSTOMER_PASSWORD required');

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('customer', email!, password!);

    await expect(page).toHaveURL(/\/customer\/home/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
