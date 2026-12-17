import { _electron as electron, expect, test } from '@playwright/test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { AppShellPage } from '../pages/app-shell.page';

const require = createRequire(import.meta.url);
const electronPath = require('electron') as string;
const mainEntry = fileURLToPath(new URL('../../apps/desktop/out/main/index.js', import.meta.url));

test('la fenêtre démarre et affiche la coquille', async () => {
  const app = await electron.launch({
    executablePath: electronPath,
    args: [mainEntry],
    env: { ...process.env, ASIT_HIDE_WINDOW: '1' },
  });
  try {
    const page = await app.firstWindow();
    const shell = new AppShellPage(page);
    await expect(shell.heading).toHaveText('ASIT — Architect Studio IT');
    await expect(shell.platform('Application de bureau')).toBeVisible();
    await expect(shell.main).toHaveAttribute('data-screen', 'projects');

    // Le renderer est servi par le protocole app:// et isolé de Node.
    expect(page.url()).toMatch(/^app:\/\/asit\//);
    const isolation = await page.evaluate(() => ({
      require: typeof (globalThis as { require?: unknown }).require,
      process: typeof (globalThis as { process?: unknown }).process,
      bridge: typeof (window as { asitDesktop?: { getVersion?: unknown } }).asitDesktop?.getVersion,
    }));
    expect(isolation).toEqual({ require: 'undefined', process: 'undefined', bridge: 'function' });

    // Le pont IPC renvoie la version de l'application.
    const version = await page.evaluate(() =>
      (
        window as unknown as { asitDesktop: { getVersion(): Promise<{ version: string }> } }
      ).asitDesktop.getVersion(),
    );
    expect(version.version).toBe(
      await app.evaluate(({ app: electronApp }) => electronApp.getVersion()),
    );
  } finally {
    await app.close();
  }
});
