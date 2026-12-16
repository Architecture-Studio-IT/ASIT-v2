import { defineConfig, devices } from '@playwright/test';

const isCi = Boolean(process.env['CI']);
const webUrl = 'http://127.0.0.1:4173';

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  reporter: isCi
    ? [
        ['list'],
        // Dossier du rapport HTML : PLAYWRIGHT_HTML_OUTPUT_DIR ; fichier JUnit : PLAYWRIGHT_JUNIT_OUTPUT_FILE.
        ['html', { open: 'never' }],
        [
          'junit',
          { outputFile: process.env['PLAYWRIGHT_JUNIT_OUTPUT_FILE'] ?? 'test-results/junit.xml' },
        ],
      ]
    : [['list']],
  outputDir: 'test-results/artifacts',
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'web',
      testDir: './web',
      use: { ...devices['Desktop Chrome'], baseURL: webUrl },
    },
    {
      name: 'desktop',
      testDir: './desktop',
      fullyParallel: false,
      timeout: 60_000,
    },
  ],
  // Sert le build de apps/web (requiert `pnpm build`).
  webServer: {
    command: 'pnpm --filter @asit/web run preview',
    url: webUrl,
    reuseExistingServer: !isCi,
    timeout: 60_000,
  },
});
