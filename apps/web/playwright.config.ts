import { defineConfig, devices } from '@playwright/test';

const STATE = '.wrangler/browser-test';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL: 'http://localhost:8796',
    trace: 'retain-on-failure',
    // The tracker skips automated browsers, and Playwright turns off restoring pages from memory.
    launchOptions: {
      args: ['--disable-blink-features=AutomationControlled'],
      ignoreDefaultArgs: ['--disable-back-forward-cache'],
    },
  },
  webServer: {
    cwd: '../api',
    command: [
      `rm -rf ${STATE}`,
      `pnpm exec wrangler d1 migrations apply DB --local --persist-to ${STATE}`,
      `pnpm exec wrangler dev --port 8796 --persist-to ${STATE} --env-file .dev.vars.example`,
    ].join(' && '),
    url: 'http://localhost:8796/login',
  },
});
