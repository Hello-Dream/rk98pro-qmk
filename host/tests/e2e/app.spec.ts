import { expect, test } from '@playwright/test';

test('renders the shell and navigates between status, battery and appearance', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('RK98PRO', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: '键盘状态' })).toBeVisible();

  await page.getByRole('link', { name: '电量' }).first().click();
  await expect(page.getByRole('heading', { name: '电量历史' })).toBeVisible();
  await expect(page.getByRole('link', { name: '电量' }).first()).toHaveAttribute(
    'aria-current',
    'page',
  );

  await page.getByRole('link', { name: '外观' }).first().click();
  await expect(page.getByRole('heading', { name: '外观' })).toBeVisible();
  await expect(page.getByRole('link', { name: '外观' }).first()).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('compact 420x560 layout uses bottom dock without horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 420, height: 560 });
  await page.goto('/');

  const dock = page.getByRole('navigation', { name: '主导航' });
  await expect(dock).toBeVisible();
  await expect(dock.getByRole('link', { name: '状态' })).toBeVisible();
  await expect(dock.getByRole('link', { name: '电量' })).toBeVisible();
  await expect(dock.getByRole('link', { name: '外观' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '键盘状态' })).toBeVisible();

  const readOverflow = () =>
    page.evaluate(() => ({
      doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      body: document.body.scrollWidth - document.body.clientWidth,
    }));

  expect(await readOverflow()).toEqual({ doc: 0, body: 0 });

  await dock.getByRole('link', { name: '电量' }).click();
  await expect(page.getByRole('heading', { name: '电量历史' })).toBeVisible();
  expect((await readOverflow()).doc).toBeLessThanOrEqual(0);

  await dock.getByRole('link', { name: '外观' }).click();
  await expect(page.getByRole('heading', { name: '外观' })).toBeVisible();
  expect((await readOverflow()).doc).toBeLessThanOrEqual(0);
});

test('appearance preferences apply immediately and persist across reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '外观' }).first().click();

  await page.getByRole('radio', { name: '暗色' }).click();
  await page.getByRole('button', { name: '主色：橙色' }).click();
  await page.getByRole('switch', { name: '纯黑模式' }).click();

  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'orange');
  await expect(page.locator('html')).toHaveAttribute('data-pure-black', 'true');
  expect(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  ).toBe('rgb(0, 0, 0)');

  await page.reload();
  await expect(page.getByRole('heading', { name: '外观' })).toBeVisible();
  await expect(page.getByRole('radio', { name: '暗色' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByRole('button', { name: '主色：橙色' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('switch', { name: '纯黑模式' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'orange');

  await page.getByRole('link', { name: '状态' }).first().click();
  await expect(page.getByRole('heading', { name: '键盘状态' })).toBeVisible();
  const chartColor = await page
    .locator('svg.text-primary')
    .first()
    .evaluate((element) => getComputedStyle(element).color);
  expect(chartColor).toBe('rgb(251, 146, 60)');

  await page.getByRole('link', { name: '外观' }).first().click();
  await page.getByRole('radio', { name: '亮色' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.locator('html')).toHaveAttribute('data-pure-black', 'true');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(
    'rgb(0, 0, 0)',
  );
});

test('refresh error renders a Sonner toast', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '立即刷新' }).click();
  const toast = page.locator('[data-sonner-toast]');
  await expect(toast).toBeVisible();
  await expect(toast).toHaveAttribute('data-type', 'error');
});
