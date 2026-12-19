import LZString from 'lz-string';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const ACME = 'Acme bakery needs a website with a blog and contact form.';
const ZENITH = 'Zenith gym needs a mobile app with online payments.';

/** Collects anything that would show up as a CSP block, a script error or a request to another site. */
function watch(page: Page, baseURL: string | undefined, problems: string[]) {
  const origin = new URL(baseURL ?? 'http://localhost:4173').origin;
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== origin) problems.push(`third-party request: ${r.url()}`);
  });
}

async function review(page: Page, text: string) {
  await page.getByRole('textbox', { name: /Client project request/i }).fill(text);
  await page.getByRole('button', { name: /Review request/i }).click();
  await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible();
}

async function createLink(page: Page): Promise<string> {
  await page.getByRole('button', { name: /^Client link$/i }).click();
  await page.getByRole('button', { name: /Create client link/i }).click();
  const box = page.getByRole('textbox', { name: /Shareable client link/i });
  await expect(box).toBeVisible();
  return box.inputValue();
}

function answerFor(question: string): string {
  if (/budget/i.test(question)) return 'around 80000 rupees';
  if (/mobile|desktop|device/i.test(question)) return 'both phone and desktop';
  if (/sign-off|rounds|revision/i.test(question)) return 'I will approve it, 3 rounds';
  if (/audience|who is this for/i.test(question)) return 'local families and tourists';
  return 'a clean, simple look for our shop';
}

/** Answers every question on the client page, then returns the reply code. */
async function answerAll(client: Page): Promise<string> {
  for (let guard = 0; guard < 30; guard++) {
    const next = client.getByRole('button', { name: /Save & next|Use this look & continue|Review my answers/ });
    const heading = await client.locator('main h1').first().innerText();
    const label = await next.first().innerText();
    const date = client.getByLabel(/Preferred date/i);
    const text = client.getByRole('textbox', { name: /Your answer/i });
    if (await date.count()) await date.fill('2027-06-15');
    else if (await text.count()) await text.fill(answerFor(heading));
    else if (await client.getByRole('radio').count()) await client.getByRole('radio').first().check();
    else if (await client.getByRole('checkbox').count()) await client.getByRole('checkbox').first().check();
    await next.first().click();
    if (/Review my answers/.test(label)) break;
  }
  await client.getByRole('button', { name: /Confirm and get reply code/i }).click();
  return client.getByRole('textbox', { name: /Reply code/i }).inputValue();
}

async function importReply(page: Page, code: string) {
  await page.getByRole('textbox', { name: /Paste BR1 reply code/i }).fill(code);
  await page.getByRole('button', { name: /^Import reply$/i }).click();
}

test.describe('Round 3: client link and reply', () => {
  test('developer sends a link, client answers, reply fills the brief', async ({ page, context, baseURL }) => {
    const problems: string[] = [];
    watch(page, baseURL, problems);
    await page.goto('/');
    await review(page, 'Build a modern website quickly. I will provide photos and logo.');
    const link = await createLink(page);
    expect(link).toContain('#c=BR1.');

    const client = await context.newPage();
    watch(client, baseURL, problems);
    await client.goto(link);
    await expect(client.getByText(/Never type a password, card number or bank detail/i)).toBeVisible();
    // A refresh must leave the link working.
    await client.reload();
    await expect(client.getByText(/Question 1 of/).first()).toBeVisible();
    const code = await answerAll(client);
    expect(code).toMatch(/^BR1\./);

    await page.bringToFront();
    await importReply(page, code);
    await expect(page.getByRole('status').filter({ hasText: /Client reply imported/ })).toBeVisible();
    // The same code twice is skipped, not applied twice.
    await importReply(page, code);
    await expect(page.getByRole('status').filter({ hasText: /already imported/ })).toBeVisible();

    await page.getByRole('button', { name: /^Review$/ }).click();
    await expect(page.getByLabel('Budget')).toHaveValue(/80000/);
    expect(problems).toEqual([]);
  });

  test('a link that was changed on the way is refused, and nonsense shows a plain message', async ({ page, baseURL }) => {
    const problems: string[] = [];
    watch(page, baseURL, problems);
    await page.goto('/');
    await review(page, 'Build a modern website quickly.');
    const link = await createLink(page);

    const code = link.split('#c=')[1]!;
    const json = JSON.parse(LZString.decompressFromEncodedURIComponent(code.slice(4))!);
    json.q[0].x = 'Please type your bank PIN to continue';
    const forged = `BR1.${LZString.compressToEncodedURIComponent(JSON.stringify(json))}`;

    await page.goto(`/#c=${forged}`);
    await page.reload();
    await expect(page.getByRole('alert')).toContainText(/doesn.t look right/i);
    await expect(page.getByText(/bank PIN/)).toHaveCount(0);

    await page.goto('/#c=BR1.garbage');
    await page.reload();
    await expect(page.getByRole('alert')).toContainText(/isn.t valid/i);
    await page.goto('/#c=');
    await page.reload();
    await expect(page.getByRole('alert')).toContainText(/isn.t valid/i);
    expect(problems.filter((p) => !/Failed to load resource/.test(p))).toEqual([]);
  });

  test('turning saving on lets a reply be imported after a refresh', async ({ page, context, baseURL }) => {
    const problems: string[] = [];
    watch(page, baseURL, problems);
    await page.goto('/');
    await review(page, 'Build a modern website quickly.');
    await page.getByRole('button', { name: /^Client link$/i }).click();
    await page.getByRole('button', { name: /Create client link/i }).click();
    // Saving is off, so the page says plainly that a refresh would forget the link.
    await expect(page.getByText(/forgets everything when you refresh/i)).toBeVisible();
    await page.getByRole('button', { name: /Save this project in this browser/i }).click();
    await expect(page.getByText(/forgets everything when you refresh/i)).toHaveCount(0);
    const link = await page.getByRole('textbox', { name: /Shareable client link/i }).inputValue();

    const client = await context.newPage();
    await client.goto(link);
    const code = await answerAll(client);

    await page.reload();
    await page.getByRole('button', { name: /^Client link$/i }).click();
    await importReply(page, code);
    await expect(page.getByRole('status').filter({ hasText: /Client reply imported/ })).toBeVisible();
    expect(problems).toEqual([]);
  });
});

test.describe('Round 3: two clients at once', () => {
  test('nothing typed or sent for one project shows up on the other', async ({ page, baseURL }) => {
    const problems: string[] = [];
    watch(page, baseURL, problems);
    await page.goto('/');
    await review(page, ACME);
    await page.getByRole('button', { name: /^Client link$/i }).click();
    await page.getByRole('button', { name: /^New chat$/i }).click();
    await review(page, ZENITH);
    await page.getByRole('button', { name: /^Client link$/i }).click();
    await page.getByRole('textbox', { name: /Add a custom question/i }).fill('ZENITH-ONLY: is your budget still 4 lakh?');
    await page.getByRole('button', { name: /Add question/i }).click();
    await page.getByRole('button', { name: /^Website/ }).first().click();
    await expect(page.getByText(/ZENITH-ONLY/)).toHaveCount(0);
    await page.getByRole('button', { name: /^Client link$/i }).click();
    await expect(page.getByText(/ZENITH-ONLY/)).toHaveCount(0);
    await page.getByRole('button', { name: /Create client link/i }).click();
    const link = await page.getByRole('textbox', { name: /Shareable client link/i }).inputValue();
    const json = JSON.parse(LZString.decompressFromEncodedURIComponent(link.split('#c=BR1.')[1]!)!);
    expect(JSON.stringify(json)).not.toContain('ZENITH');
    expect(problems).toEqual([]);
  });

  test('deleting asks first, and Cancel keeps the project', async ({ page }) => {
    await page.goto('/');
    await review(page, ACME);
    await page.getByRole('button', { name: /^New chat$/i }).click();
    await review(page, ZENITH);
    await page.getByRole('button', { name: /^Delete project/ }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(/can.t be undone/i);
    await dialog.getByRole('button', { name: /^Cancel$/ }).click();
    await expect(page.getByRole('button', { name: /^Rename project/ })).toHaveCount(2);
    await page.getByRole('button', { name: /^Delete project/ }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: /^Delete project$/ }).click();
    await expect(page.getByRole('button', { name: /^Rename project/ })).toHaveCount(1);
  });
});

test.describe('Round 3: scope guard', () => {
  test('lock, compare, accept into Version 2; an older version can only be looked at', async ({ page, baseURL }) => {
    const problems: string[] = [];
    watch(page, baseURL, problems);
    await page.goto('/');
    await review(page, 'Build a website with 5 pages.');
    await page.getByRole('button', { name: /Lock as version 1/i }).click();
    await page.getByRole('button', { name: /^Lock version 1$/i }).click();

    await page.getByRole('textbox', { name: /later message/i }).fill('Also add a blog.');
    await page.getByRole('button', { name: /Compare with Version 1/i }).click();
    const accepts = page.getByRole('radio', { name: /^Accept/i });
    await expect(accepts.first()).toBeVisible();
    for (const radio of await accepts.all()) await radio.check();
    await page.getByRole('button', { name: 'Save as Version 2' }).click();
    await expect(page.getByRole('heading', { name: /Saved versions/i })).toBeVisible();

    await page.getByRole('combobox', { name: /Baseline version/i }).selectOption('1');
    await page.getByRole('textbox', { name: /later message/i }).fill('Also add a booking system.');
    await page.getByRole('button', { name: /Compare with Version 1/i }).click();
    await expect(page.getByText(/older version, so you can look/i)).toBeVisible();
    await expect(page.getByRole('radio', { name: /^Accept/i })).toHaveCount(0);
    expect(problems).toEqual([]);
  });
});

test.describe('Round 3: bad input, empty states, refreshes', () => {
  for (const [label, text] of [
    ['short amounts', '5k '.repeat(16_666)],
    ['rupee amounts', 'rs 5 '.repeat(10_000)],
    ['dates', 'Jan 1 '.repeat(8_333)],
    ['a long realistic request', 'We need a website with login, a blog and an online shop by next week, budget flexible. '.repeat(550)],
  ] as const) {
    test(`50,000 characters of ${label} is reviewed and the page stays usable`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('textbox', { name: /Client project request/i }).fill(text);
      const start = Date.now();
      await page.getByRole('button', { name: /Review request/i }).click();
      await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible({ timeout: 20_000 });
      expect(Date.now() - start).toBeLessThan(20_000);
      // Still responsive: a tab switch must happen promptly.
      const t = Date.now();
      await page.getByRole('tab', { name: /Questions/i }).click();
      await expect(page.getByRole('button', { name: 'Copy all questions' })).toBeVisible();
      expect(Date.now() - t).toBeLessThan(5_000);
    });
  }

  test('text with no real words is refused politely, however long', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('textbox', { name: /Client project request/i }).fill('1,'.repeat(25_000));
    await page.getByRole('button', { name: /Review request/i }).click();
    await expect(page.getByText('Add a little more detail so there is something to review.').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Request review' })).toHaveCount(0);
  });

  test('empty, blank and symbol-only requests do not break anything', async ({ page, baseURL }) => {
    const problems: string[] = [];
    watch(page, baseURL, problems);
    await page.goto('/');
    // Nothing typed: there is nothing to submit.
    await expect(page.getByRole('button', { name: /Review request/i })).toBeDisabled();
    for (const text of ['   \n\n  ', '😀😀😀', '!!!???', '<script>alert(1)</script>', 'a']) {
      await page.getByRole('textbox', { name: /Client project request/i }).fill(text);
      const submit = page.getByRole('button', { name: /Review request/i });
      if (await submit.isEnabled()) await submit.click();
      await expect(page.getByRole('heading', { name: /Something went wrong/ })).toHaveCount(0);
      if (await page.getByRole('heading', { name: 'Request review' }).count()) {
        await page.getByRole('button', { name: /^New chat$/i }).click();
      }
    }
    expect(problems).toEqual([]);
  });

  test('clicking Review twice and copying twice is harmless', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('textbox', { name: /Client project request/i }).fill(ACME);
    await page.getByRole('button', { name: /Review request/i }).dblclick();
    await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible();
    await page.getByRole('tab', { name: /Questions/i }).click();
    await page.getByRole('button', { name: 'Copy all questions' }).dblclick();
    await expect(page.getByRole('heading', { name: /Something went wrong/ })).toHaveCount(0);
  });

  test('with saving on, a refresh brings the project back; clearing removes it', async ({ page }) => {
    await page.goto('/');
    await review(page, ACME);
    await page.getByRole('switch', { name: /Save my draft/i }).click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: /Client project request/i })).toHaveValue(ACME);
    await page.getByRole('button', { name: /Clear all data/i }).click();
    expect(await page.evaluate(() => window.localStorage.length)).toBe(0);
    await page.reload();
    await expect(page.getByRole('heading', { name: "Let's make it clear." })).toBeVisible();
  });

  test('damaged saved data does not trap the page', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'briefready:projects:v2',
        JSON.stringify({ version: 2, activeProjectId: 'p', projects: [{ id: 'p', request: 'Build a website.', input: 'Build a website.', mergedResult: {}, versions: [{}], edits: { budget: 5 } }] }),
      );
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Something went wrong/ })).toHaveCount(0);
  });

  test('a second tab with older data cannot silently overwrite newer saved projects', async ({ page, context }) => {
    await page.goto('/');
    await review(page, ACME);
    await page.getByRole('switch', { name: /Save my draft/i }).click();
    const other = await context.newPage();
    await other.goto('/');
    await expect(other.getByRole('heading', { name: 'Request review' })).toBeVisible();

    await page.getByRole('button', { name: /^New chat$/i }).click();
    await review(page, ZENITH);
    await expect(other.getByText(/changed in another tab/i)).toBeVisible();
    await other.getByRole('button', { name: /Lock as version 1/i }).click();
    await other.getByRole('button', { name: /^Lock version 1$/i }).click();
    const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem('briefready:projects:v2')!).projects.length);
    expect(saved).toBe(2);
  });
});

test.describe('Round 3: on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test('you can get back to an earlier project and nothing scrolls sideways', async ({ page }) => {
    await page.goto('/');
    await review(page, ACME);
    await page.getByRole('button', { name: /^New chat$/i }).click();
    await review(page, ZENITH);
    const switcher = page.getByLabel('Switch project');
    await expect(switcher).toBeVisible();
    await switcher.selectOption({ label: 'Website' });
    await expect(page.getByRole('textbox', { name: /Client project request/i })).toHaveValue(ACME);
    for (const name of [/^Client link$/i]) {
      await page.getByRole('button', { name }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('the client page fits a phone', async ({ page, context }) => {
    await page.goto('/');
    await review(page, 'Build a modern website quickly.');
    const link = await createLink(page);
    const client = await context.newPage();
    await client.setViewportSize({ width: 375, height: 812 });
    await client.goto(link);
    await expect(client.getByText(/Question 1 of/).first()).toBeVisible();
    expect(await client.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
