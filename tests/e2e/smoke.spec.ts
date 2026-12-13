import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the built site loads locally, with its CSP, and makes no cross-origin request', async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL ?? 'http://localhost').origin;
  const foreignRequests: string[] = [];
  const consoleProblems: string[] = [];

  page.on('request', (request) => {
    const url = request.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) return;
    if (new URL(url).origin !== origin) foreignRequests.push(url);
  });
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') consoleProblems.push(message.text());
  });
  page.on('pageerror', (error) => consoleProblems.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: "Let's make it clear." })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const loadedFonts = await page.evaluate(() =>
    [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family),
  );
  for (const family of ['Fraunces', 'DM Sans', 'JetBrains Mono']) {
    expect(loadedFonts.some((name) => name.includes(family))).toBe(true);
  }

  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("default-src 'self'");

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);

  expect(foreignRequests).toEqual([]);
  expect(consoleProblems).toEqual([]);
});
