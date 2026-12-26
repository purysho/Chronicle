import { expect, test } from '@playwright/test';

test('loads Teacher Studio with both technical-preview packs', async ({ page }) => {
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Teacher Studio', exact: true })).toBeVisible();
  await expect(page.getByText('British parliamentary suffrage')).toBeVisible();
  await expect(page.getByText('US constitutional founding, 1777–1791')).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('freezes enquiry and opens Student Player with Lens Evidence Desk', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Freeze & validate revision' }).click();
  await expect(page.getByText(/Frozen assignment validated/i)).toBeVisible();
  await page.getByRole('button', { name: 'Open Student Player' }).click();
  await expect(page.getByRole('heading', { name: 'Lens Evidence Desk', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Check chronology order' }).click();
  await expect(page.getByText('Scoped check feedback')).toBeVisible();
});

test('opens Classroom Mode and manually reveals guidance', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Classroom', exact: true }).click();
  await expect(page.getByText(/Classroom Projector Mode/i)).toBeVisible();
  await page.getByRole('button', { name: 'Reveal scaffold / key hint' }).click();
  await expect(page.getByText(/Revealed guidance:/i)).toBeVisible();
});

test('Private Pack Author rejects invalid year zero', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Author', exact: true }).click();
  await page.locator('#auth-ea-year').fill('0');
  await page.getByRole('button', { name: 'Validate & add to catalogue' }).click();
  await expect(page.getByText(/Validation failed/i)).toBeVisible();
});

test('opens Coverage manifest and shows pack review status and diagnostic rules', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Coverage', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Coverage manifest & limitations', exact: true })).toBeVisible();
  await expect(page.getByText('British parliamentary suffrage')).toBeVisible();
  await expect(page.getByText('CH-R01')).toBeVisible();
});
