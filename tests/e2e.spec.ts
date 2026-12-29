import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Keep browser tests independent of the public exchange-rate service.
  await page.route('https://open.er-api.com/v6/latest/USD', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*' },
      json: { rates: { USD: 1, INR: 83, EUR: 0.92, GBP: 0.79 } },
    }),
  );
  await page.goto('/');
});

test.describe('OmniCost critical workflows', () => {
  test('dashboard loads its resource grid and analytics', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Platform Observability Overview' })).toBeVisible();
    await expect(page.getByText('Worker Stream: Live (2s)', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Live Resource Observability' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Resource Asset Name' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Vendor Spend Velocity & Budget Thresholds' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'LLM Token Distribution & Prompt Caching' })).toBeVisible();

    // The generator's first cloud resource has a stable name; financial values are randomized.
    await page.getByPlaceholder('Search 5,000+ resources by name, vendor, cost center...').fill('aws-ec2-compute-node-1');
    await expect(page.getByText('aws-ec2-compute-node-1', { exact: true })).toBeVisible();
  });

  test('sidebar can open token analytics and return to the dashboard', async ({ page }) => {
    await page.getByRole('button', { name: 'Token Intelligence', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Token Intelligence & Analytics' })).toBeVisible();

    await page.getByRole('button', { name: 'Platform Overview', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Platform Observability Overview' })).toBeVisible();
  });
});

test('reject unrelated data and preview a corrected import before applying it', async ({ page }) => {
  await page.getByText('Import Data', { exact: true }).first().click();
  const file = page.locator('input[type=file][accept=".json,.csv"]');
  const upload = (csv: string) => file.setInputFiles({
    name: 'usage.csv', mimeType: 'text/csv', buffer: Buffer.from(csv),
  });
  await upload('foo,bar\nx,y');
  const apply = page.getByRole('button', { name: /Import Dataset/ });
  await expect(apply).toBeDisabled();
  await upload('name,hourlyCost\nexample-instance,0.25');
  await expect(page.getByText(/example-instance.*180.00/)).toBeVisible();
  await apply.click();
  await expect(page.getByText("Imported snapshot · simulation paused")).toBeVisible();
  await expect(page.getByText('example-instance', { exact: true }).first()).toBeVisible();
});
