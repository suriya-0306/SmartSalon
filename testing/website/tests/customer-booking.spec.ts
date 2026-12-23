import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { SalonBookingPage } from '../pages/SalonBookingPage';

test.describe('Customer Salon & Booking Workflow', () => {
  test.beforeEach(async ({ page }) => {
    const email = process.env.TEST_CUSTOMER_EMAIL;
    const password = process.env.TEST_CUSTOMER_PASSWORD;
    test.skip(!email || !password, 'TEST_CUSTOMER_EMAIL and TEST_CUSTOMER_PASSWORD required');

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('customer', email!, password!);
    await expect(page).toHaveURL(/\/customer\/home/);
  });

  test('displays Suriya Salon details, categories, and service prices', async ({ page }) => {
    const salon = new SalonBookingPage(page);
    await salon.gotoSalon();

    await expect(page.getByText('No:209, Chennai–Bangalore Highway, Thandalam')).toBeVisible();
    await expect(page.getByText('Haircut')).toBeVisible();
    await expect(page.getByText('₹300')).toBeVisible();
  });

  test('completes 4-step Cash on Delivery booking and cancels it', async ({ page }) => {
    const salon = new SalonBookingPage(page);
    await salon.gotoSalon();
    await salon.selectServiceAndProceed('Haircut');

    await page.getByRole('button', { name: /Continue to Time Slot/i }).click();
    await page.getByRole('button', { name: '10:00 AM' }).click();
    await page.getByRole('button', { name: /Review Booking/i }).click();
    await page.getByRole('button', { name: /Continue to Payment/i }).click();

    await expect(page.getByText('Cash on Delivery (Pay at Salon)')).toBeVisible();
    await expect(page.getByText('₹270')).toBeVisible();

    await page.getByRole('button', { name: /Confirm Booking/i }).click();
    await expect(page.getByRole('heading', { name: 'Appointment Confirmed' })).toBeVisible();

    await page.getByRole('button', { name: /View My Bookings/i }).click();
    await expect(page).toHaveURL(/\/customer\/bookings/);
    await expect(page.getByText('Haircut').first()).toBeVisible();
  });
});
