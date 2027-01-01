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

  /** Ajoute au stockage un projet d'une version future du format, recharge, et rend son contenu brut. */
  async seedFutureProject(name: string): Promise<string> {
    const raw = JSON.stringify({ schemaVersion: 999, id: 'futur', inconnu: { nouveau: true } });
    await this.page.evaluate(
      ([projectName, content]) => {
        const summary = { id: 'futur', name: projectName, updatedAt: '2026-12-01T10:00:00.000Z' };
        localStorage.setItem('asit.projects.index', JSON.stringify([summary]));
        localStorage.setItem('asit.project.futur', content);
      },
      [name, raw] as const,
    );
    await this.page.reload();
    return raw;
  }

  /** Le projet futur est listé, non ouvrable, signalé, et son contenu stocké est intact. */
  async expectFutureProjectRefused(name: string, raw: string): Promise<void> {
    await expect(this.page.getByRole('alert')).toContainText('Mettez ASIT à jour');
    await expect(this.project(name)).toBeVisible();
    await expect(this.list.getByText('Mise à jour d’ASIT requise')).toBeVisible();
    await expect(this.page.getByRole('button', { name: `Ouvrir « ${name} »` })).toBeDisabled();
    expect(await this.page.evaluate(() => localStorage.getItem('asit.project.futur'))).toBe(raw);
  }

  async open(name: string): Promise<void> {
    await this.page.getByRole('button', { name: `Ouvrir « ${name} »` }).click();
    await expect(this.page.getByRole('button', { name: 'Retour aux projets' })).toBeVisible();
  }
}
