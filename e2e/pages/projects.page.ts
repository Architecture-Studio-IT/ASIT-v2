import { expect, type Locator, type Page } from '@playwright/test';

/** Page object de l'écran des projets (liste, création, projet d'exemple). */
export class ProjectsPage {
  readonly list: Locator;
  readonly emptyMessage: Locator;
  readonly loadSampleButton: Locator;

  constructor(readonly page: Page) {
    this.list = page.getByRole('region', { name: 'Mes projets' });
    this.emptyMessage = this.list.getByText('Aucun projet');
    this.loadSampleButton = page.getByRole('button', { name: 'Charger le projet d’exemple' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  project(name: string): Locator {
    return this.list.getByText(name, { exact: true });
  }

  async loadSample(): Promise<void> {
    await this.loadSampleButton.click();
    await expect(this.page.getByRole('button', { name: 'Retour aux projets' })).toBeVisible();
  }

  async open(name: string): Promise<void> {
    await this.page.getByRole('button', { name: `Ouvrir « ${name} »` }).click();
    await expect(this.page.getByRole('button', { name: 'Retour aux projets' })).toBeVisible();
  }
}
