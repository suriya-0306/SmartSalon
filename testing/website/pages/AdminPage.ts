import { expect, type Page } from '@playwright/test';

export class AdminPage {
  constructor(private readonly page: Page) {}

  async gotoDashboard() {
    await this.page.goto('/admin/dashboard');
    await expect(this.page.getByRole('heading', { name: /Admin Dashboard|Appointments/i })).toBeVisible();
  }
}
