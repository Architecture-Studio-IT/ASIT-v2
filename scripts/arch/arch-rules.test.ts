import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const configPath = join(repoRoot, '.dependency-cruiser.cjs');
const depcruiseBin = fileURLToPath(
  new URL('./node_modules/dependency-cruiser/bin/dependency-cruiser.mjs', import.meta.url),
);

type Violation = { rule: string; from: string; to: string };

/** Lance le CLI (code de sortie ≠ 0 en cas de violation « error ») et relit le rapport JSON. */
const cruise = (
  cwd: string,
  targets: string[],
): { status: number | null; violations: Violation[] } => {
  const existing = targets.filter((target) => existsSync(join(cwd, target)));
  const base = [depcruiseBin, '--config', configPath];
  const text = spawnSync(process.execPath, [...base, ...existing], { cwd, encoding: 'utf8' });
  const run = spawnSync(process.execPath, [...base, '--output-type', 'json', ...existing], {
    cwd,
    encoding: 'utf8',
  });
  const report = JSON.parse(run.stdout) as {
    summary: {
      violations: { rule: { name: string; severity: string }; from: string; to: string }[];
    };
  };
  const violations = report.summary.violations
    .filter((v) => v.rule.severity === 'error')
    .map((v) => ({ rule: v.rule.name, from: v.from, to: v.to }));
  return { status: text.status, violations };
};

const sandboxes: string[] = [];

/** Crée un mini dépôt jetable (fichiers donnés + faux react) et le passe à dependency-cruiser. */
const cruiseFixture = (files: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), 'asit-arch-'));
  sandboxes.push(dir);
  cpSync(join(repoRoot, 'tsconfig.base.json'), join(dir, 'tsconfig.base.json'));
  const all: Record<string, string> = {
    'node_modules/react/package.json': '{"name":"react","version":"0.0.0","main":"index.js"}',
    'node_modules/react/index.js': 'module.exports = {};',
    ...files,
  };
  for (const [relative, content] of Object.entries(all)) {
    const target = join(dir, relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return cruise(dir, ['packages', 'apps']);
};

afterAll(() => {
  for (const dir of sandboxes) rmSync(dir, { recursive: true, force: true });
});

const DOMAIN = { 'packages/domain/src/index.ts': 'export const answer = 42;\n' };

const forbidden: { name: string; rule: string; files: Record<string, string> }[] = [
  {
    name: 'une UI importe domain',
    rule: 'ui-isolation',
    files: {
      ...DOMAIN,
      'packages/ui-react/src/bad.ts':
        "import { answer } from '../../domain/src/index';\nexport const a = answer;\n",
    },
  },
  {
    name: 'une UI importe domain par un import de type seulement',
    rule: 'ui-isolation',
    files: {
      ...DOMAIN,
      'packages/ui-react/src/bad.ts':
        "import type { answer } from '../../domain/src/index';\nexport type A = typeof answer;\n",
    },
  },
  {
    name: 'domain importe un module Node',
    rule: 'domain-is-pure',
    files: {
      'packages/domain/src/io.ts':
        "import { readFileSync } from 'node:fs';\nexport const read = readFileSync;\n",
    },
  },
  {
    name: 'domain importe un autre paquet interne',
    rule: 'domain-is-pure',
    files: {
      'packages/application/src/index.ts': 'export const port = 1;\n',
      'packages/domain/src/bad.ts':
        "import { port } from '../../application/src/index';\nexport const p = port;\n",
    },
  },
  {
    name: 'application importe un adaptateur',
    rule: 'application-only-domain',
    files: {
      'packages/importers/src/index.ts': 'export const csv = 1;\n',
      'packages/application/src/bad.ts':
        "import { csv } from '../../importers/src/index';\nexport const c = csv;\n",
    },
  },
  {
    name: 'presenters importe React',
    rule: 'presenters-headless',
    files: {
      'packages/presenters/src/bad.ts':
        "import * as react from 'react';\nexport const r = react;\n",
    },
  },
  {
    name: 'un paquet hors UI importe React',
    rule: 'no-react-outside-ui',
    files: {
      'packages/exporters/src/bad.ts': "import * as react from 'react';\nexport const r = react;\n",
    },
  },
  {
    name: 'un adaptateur importe presenters',
    rule: 'adapters-not-upward',
    files: {
      'packages/presenters/src/index.ts': 'export const vm = 1;\n',
      'packages/client-infra/src/bad.ts':
        "import { vm } from '../../presenters/src/index';\nexport const v = vm;\n",
    },
  },
  {
    name: 'un fichier autre que main.* importe une UI',
    rule: 'nobody-imports-ui',
    files: {
      'packages/ui-react/src/index.ts': 'export const ui = 1;\n',
      'apps/web/src/other.ts':
        "import { ui } from '../../../packages/ui-react/src/index';\nexport const u = ui;\n",
    },
  },
  {
    name: 'le serveur importe un paquet client',
    rule: 'api-server-only',
    files: {
      'packages/application/src/index.ts': 'export const uc = 1;\n',
      'apps/api/src/bad.ts':
        "import { uc } from '../../../packages/application/src/index';\nexport const u = uc;\n",
    },
  },
  {
    name: 'un module serveur importe un fichier interne d’un autre module',
    rule: 'api-modules-isolated',
    files: {
      'apps/api/src/modules/projects/index.ts': 'export const publicApi = 1;\n',
      'apps/api/src/modules/projects/internal.ts': 'export const secret = 1;\n',
      'apps/api/src/modules/diagrams/bad.ts':
        "import { secret } from '../projects/internal';\nexport const s = secret;\n",
    },
  },
  {
    name: 'un cas d’usage serveur importe un adaptateur',
    rule: 'api-layers',
    files: {
      'apps/api/src/modules/projects/adapters/repo.ts': 'export const repo = 1;\n',
      'apps/api/src/modules/projects/use-cases/bad.ts':
        "import { repo } from '../adapters/repo';\nexport const r = repo;\n",
    },
  },
  {
    name: 'le processus principal desktop importe application',
    rule: 'desktop-main-isolated',
    files: {
      'packages/application/src/index.ts': 'export const uc = 1;\n',
      'apps/desktop/src/main/bad.ts':
        "import { uc } from '../../../../packages/application/src/index';\nexport const u = uc;\n",
    },
  },
  {
    name: 'un import ne se résout pas (paquet interne non déclaré)',
    rule: 'not-to-unresolvable',
    files: {
      'packages/presenters/src/bad.ts':
        "import { x } from '@asit/non-declare';\nexport const y = x;\n",
    },
  },
  {
    name: 'deux fichiers s’importent mutuellement',
    rule: 'no-circular',
    files: {
      'packages/domain/src/a.ts': "import { b } from './b';\nexport const a = (): unknown => b;\n",
      'packages/domain/src/b.ts': "import { a } from './a';\nexport const b = (): unknown => a;\n",
    },
  },
];

describe('règles d’architecture : un import interdit est détecté', () => {
  it.each(forbidden)('$name → $rule', ({ rule, files }) => {
    const { status, violations } = cruiseFixture(files);
    expect(violations.map((v) => v.rule)).toContain(rule);
    expect(status).not.toBe(0);
  });
});

describe('règles d’architecture : les imports autorisés ne sont pas signalés', () => {
  it('accepte le découpage en couches prévu', () => {
    const { status, violations } = cruiseFixture({
      'packages/domain/src/index.ts': 'export const answer = 42;\n',
      'packages/application/src/index.ts':
        "import { answer } from '../../domain/src/index';\nexport const uc = answer;\n",
      'packages/presenters/src/index.ts':
        "import { uc } from '../../application/src/index';\nexport const vm = uc;\n",
      'packages/client-infra/src/index.ts':
        "import { uc } from '../../application/src/index';\nexport const gw = uc;\n",
      'packages/ui-react/src/index.ts':
        "import * as react from 'react';\nimport { vm } from '../../presenters/src/index';\nexport const ui = [react, vm];\n",
      'apps/web/src/main.ts':
        "import { ui } from '../../../packages/ui-react/src/index';\nimport { gw } from '../../../packages/client-infra/src/index';\nexport const run = [ui, gw];\n",
      'apps/api/src/modules/projects/index.ts': 'export const publicApi = 1;\n',
      'apps/api/src/modules/diagrams/use-case.ts':
        "import { publicApi } from '../projects/index';\nexport const d = publicApi;\n",
    });
    expect(violations).toEqual([]);
    expect(status).toBe(0);
  });
});

describe('règles d’architecture : le dépôt respecte ses propres règles', () => {
  it('aucune violation sur apps, packages, e2e et scripts', () => {
    const { status, violations } = cruise(repoRoot, ['apps', 'packages', 'e2e', 'scripts']);
    expect(violations).toEqual([]);
    expect(status).toBe(0);
  });

  it('résout les imports entre paquets du workspace vers packages/ (sinon les règles seraient aveugles)', () => {
    const run = spawnSync(
      process.execPath,
      [
        depcruiseBin,
        '--config',
        configPath,
        '--output-type',
        'json',
        'packages/presenters/src/home',
      ],
      { cwd: repoRoot, encoding: 'utf8' },
    );
    const report = JSON.parse(run.stdout) as {
      modules: { dependencies: { resolved: string }[] }[];
    };
    const resolved = report.modules.flatMap((m) => m.dependencies.map((d) => d.resolved));
    expect(resolved).toContain('packages/application/src/index.ts');
  });
});
