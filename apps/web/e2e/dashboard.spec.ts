import { SECTIONS } from '@/lib/sections';
import { expect, test } from '@playwright/test';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';

// A site of two pages with the script tag, on its own port.
const SITE = 'http://localhost:8795';
const site = createServer((req, res) => {
  const known = req.url === '/pricing' || req.url?.startsWith('/?') || req.url === '/';
  res.writeHead(known ? 200 : 404, { 'content-type': 'text/html' });
  res.end(`<script defer data-site-id="acme.dev" src="http://localhost:8796/t.js"></script>
    <a href="/pricing">Pricing</a>`);
});
test.beforeAll(() => new Promise<void>((resolve) => site.listen(8795, resolve)));
test.afterAll(() => site.close());

test('the script stays under 1 KB', async ({ request }) => {
  const script = await (await request.get('/t.js')).body();
  expect(gzipSync(script).length).toBeLessThan(1000);
});

test('from signing in to seeing a visit on every screen', async ({ page, context }) => {
  await page.goto('/');
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('wrong');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Wrong password')).toBeVisible();
  await password.fill('dev');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'Save' }).click();

  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });

  await page.getByRole('link', { name: 'Add site' }).first().click();
  await page.getByLabel('Domain').fill('acme.dev');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Waiting for the first visit')).toBeVisible();

  const visitor = await context.newPage();
  const recorded = () => visitor.waitForResponse((res) => res.url().endsWith('/v1/hits'));
  await Promise.all([recorded(), visitor.goto(`${SITE}/?utm_source=newsletter`)]);
  await Promise.all([recorded(), visitor.getByRole('link', { name: 'Pricing' }).click()]);
  await Promise.all([recorded(), visitor.goBack({ waitUntil: 'commit' })]);
  await visitor.evaluate("peekaboo('signup', { plan: 'pro' })");

  await expect(page.getByText('It’s working')).toBeVisible();
  await page.getByRole('link', { name: 'Open dashboard' }).click();
  await expect(page.getByRole('button', { name: /^Visitors\s*1\b/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Pageviews\s*3\b/ })).toBeVisible();

  const shows: Record<string, string> = {
    pages: '/pricing',
    sources: 'newsletter',
    devices: 'Chrome',
    events: 'signup',
    settings: 'Installed.',
  };
  const main = page.getByRole('main');
  for (const { slug, label } of SECTIONS) {
    await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`/${slug}\\?`));
    await expect(main.getByText(shows[slug] ?? 'No cookies are used').first()).toBeVisible();
    await expect(page.getByText('This data did not load')).toBeHidden();
  }

  const keep = main.getByRole('combobox', { name: 'How long to keep visits' });
  await keep.click();
  await page.getByRole('option', { name: '12 months' }).click();
  await main.getByRole('button', { name: 'Delete older visits' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('textbox').fill('acme.dev');
  await dialog.getByRole('button', { name: 'Delete older visits' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(keep).toContainText('12 months');
  expect(problems).toEqual([]);
});
