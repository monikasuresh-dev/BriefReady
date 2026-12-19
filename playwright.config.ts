import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PW_PORT || 4173);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Optional: point PW_CHROMIUM_PATH at an installed Chromium to skip "playwright install".
        launchOptions: {
          executablePath: process.env.PW_CHROMIUM_PATH || undefined,
        },
      },
    },
  ],
  // Tests run against the production build, because the CSP exists only there.
  webServer: {
    command: `pnpm build && pnpm exec vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    // Never reuse: a different app already on this port would be tested instead of this build.
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
