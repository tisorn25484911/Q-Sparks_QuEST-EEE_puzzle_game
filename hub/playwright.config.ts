import { defineConfig } from '@playwright/test';
// npm run test:e2e starts a hub of its own from the finished build, with pretend mails that all say 424242. HUB_URL points to one that is running already.
const url = process.env.HUB_URL ?? 'http://localhost:3111';
export default defineConfig({
  testDir: 'tests/e2e', timeout: 240_000, workers: Number(process.env.WORKERS ?? 2), fullyParallel: true, reporter: 'list', expect: { timeout: 15_000 },
  use: { baseURL: url, channel: 'chrome', viewport: { width: 1366, height: 768 }, actionTimeout: 60_000, screenshot: 'only-on-failure', trace: 'retain-on-failure', launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] } },
  webServer: process.env.HUB_URL ? undefined : { command: 'node scripts/dev.mjs --built --port 3111 --db-port 54331 --data pg-e2e', url: `${url}/api/health`, env: { HUB_LOCAL_CODE: '424242' }, reuseExistingServer: true, timeout: 90_000, gracefulShutdown: { signal: 'SIGTERM', timeout: 8000 } }
});
