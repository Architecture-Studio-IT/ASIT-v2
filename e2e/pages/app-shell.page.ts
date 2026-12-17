import type { Locator, Page } from '@playwright/test';

/** Page object de la coquille, partagé par les projets e2e `web` et `desktop`. */
export class AppShellPage {
  readonly heading: Locator;
  readonly main: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.main = page.getByRole('main');
  }

  platform(label: string): Locator {
    return this.page.getByText(label, { exact: true });
  }
}
