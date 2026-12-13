import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Saves screenshots to docs/screens/ (not asserted) and checks axe at each width in both tones.
const widths = [375, 768, 1280] as const;
const tones = ['pale', 'dark'] as const;

for (const width of widths) {
  for (const tone of tones) {
    test(`shell at ${width}px in the ${tone} tone`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: tone === 'dark' ? 'dark' : 'light' });
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.screenshot({ path: `docs/screens/shell-${width}-${tone}.png`, fullPage: true });

      const scrollsSideways = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(scrollsSideways).toBe(false);

      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious).toEqual([]);
    });
  }
}
