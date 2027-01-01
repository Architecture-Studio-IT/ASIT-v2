import { _electron as electron, expect, test, type ElectronApplication } from '@playwright/test';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppShellPage } from '../pages/app-shell.page';
import { EditorPage } from '../pages/editor.page';
import { ProjectsPage } from '../pages/projects.page';

const require = createRequire(import.meta.url);
const electronPath = require('electron') as string;
const mainEntry = fileURLToPath(new URL('../../apps/desktop/out/main/index.js', import.meta.url));
/**
 * Fenêtre masquée (`ASIT_HIDE_WINDOW`), Chromium repousse l'encodage PNG de `canvas.toBlob` : environ 7 s, contre
 * 0,1 s fenêtre visible. Le délai par défaut de 5 s ne suffit donc pas.
 */
const EXPORT_TIMEOUT_MS = 20_000;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

interface DesktopDirs {
  readonly root: string;
  readonly userData: string;
  readonly downloads: string;
}

let dirs: DesktopDirs;

test.beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), 'asit-desktop-'));
  dirs = { root, userData: join(root, 'user-data'), downloads: join(root, 'downloads') };
});

test.afterEach(async () => {
  await rm(dirs.root, { recursive: true, force: true });
});

/** Lance l'application empaquetée sur un profil et un dossier d'export isolés. */
const launch = (): Promise<ElectronApplication> =>
  electron.launch({
    executablePath: electronPath,
    args: [mainEntry],
    env: {
      ...process.env,
      ASIT_HIDE_WINDOW: '1',
      ASIT_USER_DATA_DIR: dirs.userData,
      ASIT_DOWNLOAD_DIR: dirs.downloads,
    },
  });

/** Attend qu'un fichier de l'extension donnée soit entièrement écrit dans le dossier d'export. */
const exportedFile = async (extension: string): Promise<Buffer> => {
  let name: string | undefined;
  await expect
    .poll(
      async () => {
        const files = await readdir(dirs.downloads).catch(() => []);
        name = files.find((file) => file.endsWith(extension));
        return name;
      },
      { timeout: EXPORT_TIMEOUT_MS },
    )
    .toBeDefined();
  const path = join(dirs.downloads, name ?? '');
  await expect.poll(async () => (await readFile(path)).length).toBeGreaterThan(0);
  return readFile(path);
};

test('un projet créé dans la fenêtre est toujours listé après redémarrage', async () => {
  const first = await launch();
  try {
    const page = await first.firstWindow();
    await expect(new AppShellPage(page).platform('Application de bureau')).toBeVisible();
    await page.getByLabel('Nom').fill('Agence de Lyon');
    await page.getByLabel('Auteur').fill('L. Bernard');
    await page.getByRole('button', { name: 'Créer le projet' }).click();
    await page.getByRole('button', { name: 'Retour aux projets' }).click();
    await expect(new ProjectsPage(page).project('Agence de Lyon')).toBeVisible();
  } finally {
    await first.close();
  }

  const second = await launch();
  try {
    const page = await second.firstWindow();
    const shell = new AppShellPage(page);
    await expect(shell.main).toHaveAttribute('data-screen', 'projects');
    await expect(new ProjectsPage(page).project('Agence de Lyon')).toBeVisible();

    // L'isolation du renderer est conservée.
    const globals = await page.evaluate(() => ({
      require: typeof (globalThis as { require?: unknown }).require,
      process: typeof (globalThis as { process?: unknown }).process,
    }));
    expect(globals).toEqual({ require: 'undefined', process: 'undefined' });
  } finally {
    await second.close();
  }
});

test('les exports SVG et PNG du projet d’exemple sont écrits dans le dossier imposé', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await new ProjectsPage(page).loadSample();

    await page.getByRole('button', { name: 'Exporter en SVG' }).click();
    const svg = (await exportedFile('.svg')).toString('utf8');
    expect(svg).toContain('<svg');

    await page.getByRole('button', { name: 'Exporter en PNG' }).click();
    const png = await exportedFile('.png');
    expect([...png.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    await expect(page.getByRole('alert')).toHaveCount(0);
  } finally {
    await app.close();
  }
});

test('un projet d’une version future invite à mettre ASIT à jour et reste intact', async () => {
  const app = await launch();
  try {
    const projects = new ProjectsPage(await app.firstWindow());
    await expect(projects.emptyMessage).toBeVisible();
    const raw = await projects.seedFutureProject('Futur');
    await projects.expectFutureProjectRefused('Futur', raw);
  } finally {
    await app.close();
  }
});

test('copie au clavier une sélection d’un projet à l’autre', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    const editor = new EditorPage(page);
    const create = async (name: string) => {
      await page.getByLabel('Nom').fill(name);
      await page.getByRole('button', { name: 'Créer le projet' }).click();
    };
    await create('Projet source');
    for (const name of ['A', 'B']) await editor.addNode('Serveur', name);
    await editor
      .node('A')
      .locator('.react-flow__handle.source')
      .dragTo(editor.node('B').locator('.react-flow__handle.target'));
    await page.keyboard.press('Control+a');
    await expect(editor.selected).toHaveCount(2);
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    await expect(editor.networkNodes).toHaveCount(4);
    await page.keyboard.press('Control+a');
    await editor.properties.getByRole('button', { name: 'Aligner à gauche' }).click();
    await expect
      .poll(async () => {
        const nodes = await editor.networkNodes.all();
        return new Set((await Promise.all(nodes.map((n) => editor.positionOf(n)))).map((p) => p.x))
          .size;
      })
      .toBe(1);
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await expect(editor.networkNodes).toHaveCount(2);

    await editor.backButton.click();
    await create('Projet cible');
    await page.keyboard.press('Control+v');
    await expect(editor.networkNodes).toHaveCount(2);
    await expect(editor.canvas.locator('.react-flow__edge')).toHaveCount(1);
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: 'Raccourcis clavier' })).toBeVisible();
  } finally {
    await app.close();
  }
});

test('l’export SVG suit un point de connexion déplacé, comme l’éditeur', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    const editor = new EditorPage(page);
    await page.getByLabel('Nom').fill('Points de connexion');
    await page.getByRole('button', { name: 'Créer le projet' }).click();
    await editor.linkedPair();
    const before = await editor.editorLinks();
    await editor.moveSourceToRight('A');
    await expect.poll(() => editor.editorLinks()).not.toEqual(before);
    await page.getByRole('button', { name: 'Exporter en SVG' }).click();
    const svg = (await exportedFile('.svg')).toString('utf8');
    const exported = await editor.exportedLinks(svg);
    expect(exported).toHaveLength(1);
    // React Flow retire le lien le temps de remesurer la carte, plus longtemps dans une fenêtre masquée.
    await expect.poll(() => editor.editorLinks()).toEqual(exported);
  } finally {
    await app.close();
  }
});

test('un lien détourné garde son parcours à l’export et après redémarrage', async () => {
  const first = await launch();
  let detour: Awaited<ReturnType<EditorPage['editorLinks']>>;
  try {
    const page = await first.firstWindow();
    const editor = new EditorPage(page);
    await page.getByLabel('Nom').fill('Points de passage');
    await page.getByRole('button', { name: 'Créer le projet' }).click();
    await editor.detouredPair();
    await page.getByRole('button', { name: 'Exporter en SVG' }).click();
    const svg = (await exportedFile('.svg')).toString('utf8');
    detour = await editor.exportedLinks(svg);
    expect(detour).toHaveLength(1);
    await expect.poll(() => editor.editorLinks()).toEqual(detour);
    await page.keyboard.press('Control+s');
    await editor.backButton.click();
  } finally {
    await first.close();
  }

  const second = await launch();
  try {
    const page = await second.firstWindow();
    const editor = new EditorPage(page);
    await page.getByRole('button', { name: /Ouvrir/ }).click();
    await expect.poll(() => editor.editorLinks()).toEqual(detour);
    await editor.selectLink();
    await expect(editor.waypoints).toHaveCount(1);
  } finally {
    await second.close();
  }
});
