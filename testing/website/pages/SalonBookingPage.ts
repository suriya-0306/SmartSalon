import { expect, type Page } from '@playwright/test';

export class SalonBookingPage {
  constructor(private readonly page: Page) {}

  async gotoSalon() {
    await this.page.goto('/customer/salon');
    await expect(this.page.getByRole('heading', { name: 'Suriya Salon' }).first()).toBeVisible();
  }

  async selectServiceAndProceed(serviceName: string) {
    await this.page.getByRole('button', { name: new RegExp(serviceName, 'i') }).first().click();
    await this.page.getByRole('button', { name: /Book Appointment/i }).click();
    await expect(this.page).toHaveURL(/\/customer\/book/);
  }
}
