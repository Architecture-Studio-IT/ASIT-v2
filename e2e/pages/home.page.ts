import type { Locator, Page } from '@playwright/test';

/** Page object partagé par les projets e2e `web` et `desktop`. */
export class HomePage {
  readonly heading: Locator;
  readonly status: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.status = page.getByRole('status');
  }
}
