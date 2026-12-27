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

test('Help shows the one-click install and offline panel with release artifact links', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page.getByRole('heading', { name: /One-click install & offline use/i })).toBeVisible();
  await expect(page.getByText(/Offline cache:/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download offline HTML', exact: true })).toHaveAttribute(
    'href',
    /releases\/latest\/download\/Chronicle\.html$/,
  );
  await expect(page.getByRole('link', { name: 'SHA256SUMS.txt', exact: true })).toHaveAttribute(
    'href',
    /releases\/latest\/download\/SHA256SUMS\.txt$/,
  );
  await expect(page.getByRole('link', { name: 'Open live web app', exact: true })).toHaveAttribute(
    'href',
    'https://purysho.github.io/Chronicle/',
  );
  await expect(page.getByRole('link', { name: 'Open in GitHub Desktop', exact: true })).toBeVisible();

  // Desktop installers for Windows, macOS and Linux link to the same Release contract.
  for (const filename of [
    'Chronicle-Setup.exe',
    'Chronicle-mac-arm64.dmg',
    'Chronicle-mac-x64.dmg',
    'Chronicle-linux-x64.AppImage',
    'Chronicle-linux-x64.deb',
  ]) {
    await expect(page.locator(`a[href$="/releases/latest/download/${filename}"]`).first()).toBeVisible();
  }
  await expect(page.getByText(/They are unsigned/i)).toBeVisible();
});

test('registers the offline service worker and serves the PWA manifest with PNG icons', async ({ page }) => {
  await page.goto('/');
  const state = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'unsupported';
    const timeout = new Promise((resolve) => setTimeout(() => resolve('timeout'), 8000));
    const ready = navigator.serviceWorker.ready.then((reg) => (reg.active ? 'active' : 'registered'));
    return Promise.race([ready, timeout]);
  });
  expect(state).toBe('active');

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toContain('manifest.webmanifest');
  const res = await page.request.get('/manifest.webmanifest');
  expect(res.ok()).toBeTruthy();
  const manifest = await res.json();
  expect(manifest.icons.some((icon) => icon.src.endsWith('icon-192.png'))).toBe(true);
  expect(manifest.icons.some((icon) => icon.src.endsWith('icon-512.png'))).toBe(true);

  for (const asset of ['/icons/icon-192.png', '/icons/icon-512.png', '/icons/social-preview.png', '/sw.js']) {
    const r = await page.request.get(asset);
    expect(r.ok(), `${asset} should be served`).toBeTruthy();
  }
});
