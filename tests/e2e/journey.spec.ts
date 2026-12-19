import { expect, test } from '@playwright/test';

test.describe('Phase 10: main journey', () => {
  test('sample click -> review -> edit -> copy -> download markdown -> clean storage', async ({
    page,
    baseURL,
  }) => {
    const expectedOrigin = new URL(baseURL ?? 'http://localhost:4173').origin;
    const thirdPartyRequests: string[] = [];
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.origin !== expectedOrigin && url.protocol.startsWith('http')) {
        thirdPartyRequests.push(req.url());
      }
    });

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: "Let's make it clear." })).toBeVisible();

    await page.getByRole('button', { name: /A bakery website/i }).click();
    await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible();

    // Highlights and guard badge
    await expect(page.getByTestId('highlighted-text')).toContainText('5-page');
    await expect(page.getByText(/Guard: \d+ of \d+ quotes verified/)).toBeVisible();

    // Edit a brief field
    const pagesInput = page.getByLabel('Pages');
    await pagesInput.fill('Home, Menu, About, Contact');
    await expect(page.getByText('Edited by you')).toBeVisible();

    // Switch to Questions tab and copy
    await page.getByRole('tab', { name: /Questions/i }).click();
    await expect(page.getByRole('button', { name: 'Copy all questions' })).toBeVisible();

    // Download Markdown and verify its contents
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download .md' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('briefready-brief.md');
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    if (stream) {
      for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    }
    const md = Buffer.concat(chunks).toString('utf8');
    expect(md).toContain('# Draft brief');
    expect(md).toContain('Home, Menu, About, Contact');
    expect(md).toContain('Draft prepared with BriefReady. Review before sharing.');

    // Autosave is off by default: localStorage stays empty
    const storageLength = await page.evaluate(() => window.localStorage.length);
    expect(storageLength).toBe(0);

    expect(thirdPartyRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
