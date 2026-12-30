/**
 * Règles d'architecture (docs/technique/architecture/STACK_ET_ARCHITECTURE.md §4).
 * Lancé par `pnpm lint:arch` (inclus dans `pnpm lint` et dans la CI) ; prouvé par scripts/arch/arch-rules.test.ts.
 */
const TEST_FILE = '\\.(test|spec|bench)\\.tsx?$';
const UI = '^packages/ui-[^/]+/';
const PLATFORM = 'platform-[^/]+';
const ADAPTERS = `(client-infra|diagram-sync|importers|exporters|${PLATFORM})`;
const REACT_MODULES = '(^|/)node_modules/(react|react-dom)/';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Aucun cycle de dépendances.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment:
        'Tout import doit se résoudre ; un paquet interne non déclaré dans package.json est irrésolu (pnpm strict).',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment: 'Fichier jamais importé (hors tests, points d’entrée et configurations).',
      from: {
        orphan: true,
        pathNot: [
          TEST_FILE,
          '\\.d\\.ts$',
          '(^|/)(vite|vitest|electron\\.vite|drizzle|tsdown|playwright)\\.config\\.[cm]?[jt]s$',
          '(^|/)eslint\\.config\\.js$',
          '(^|/)\\.dependency-cruiser\\.cjs$',
          '^apps/[^/]+/src/(main|renderer/main)\\.[jt]sx?$',
          '^apps/[^/]+/src/(main|preload)/index\\.ts$',
          '^apps/api/scripts/',
          '^(e2e|scripts)/',
          '^packages/[^/]+/src/index\\.ts$',
        ],
      },
      to: {},
    },
    {
      name: 'domain-is-pure',
      severity: 'error',
      comment: 'domain n’importe rien : ni autre paquet interne, ni module npm, ni module Node.',
      from: { path: '^packages/domain/src/', pathNot: TEST_FILE },
      to: { pathNot: '^packages/domain/src/' },
    },
    {
      name: 'application-only-domain',
      severity: 'error',
      comment: 'application ne dépend que de domain.',
      from: { path: '^packages/application/src/', pathNot: TEST_FILE },
      to: { pathNot: '^packages/(application|domain)/' },
    },
    {
      name: 'presenters-headless',
      severity: 'error',
      comment: 'presenters est headless : ni React, ni UI, ni adaptateurs, ni contracts.',
      from: { path: '^packages/presenters/src/' },
      to: {
        path: [
          REACT_MODULES,
          `^packages/(ui-[^/]+|${PLATFORM}|client-infra|importers|exporters|diagram-sync|contracts)/`,
        ],
      },
    },
    {
      name: 'ui-isolation',
      severity: 'error',
      comment: 'Une UI ne dépend que de presenters et design-tokens : elle reste remplaçable.',
      from: { path: UI },
      to: {
        path: `^packages/(domain|application|contracts|${ADAPTERS})/`,
      },
    },
    {
      name: 'nobody-imports-ui',
      severity: 'error',
      comment: 'Seules les racines de composition (main.*) importent une UI.',
      from: { pathNot: [UI, '^apps/web/src/main\\.', '^apps/desktop/src/renderer/main\\.'] },
      to: { path: UI },
    },
    {
      name: 'adapters-not-upward',
      severity: 'error',
      comment: 'Les adaptateurs ne remontent pas vers presenters ni vers les UI.',
      from: { path: `^packages/${ADAPTERS}/` },
      to: { path: `^packages/(presenters|ui-[^/]+)/` },
    },
    {
      name: 'no-react-outside-ui',
      severity: 'error',
      comment: 'React n’existe que dans les UI et les racines de composition client.',
      from: { pathNot: [UI, '^apps/web/', '^apps/desktop/src/renderer/'] },
      to: { path: REACT_MODULES },
    },
    {
      name: 'api-server-only',
      severity: 'error',
      comment: 'Le serveur n’importe aucun paquet client.',
      from: { path: '^apps/api/' },
      to: {
        path: `^packages/(application|presenters|ui-[^/]+|${PLATFORM}|client-infra|importers|exporters)/`,
      },
    },
    {
      name: 'api-layers',
      severity: 'error',
      comment:
        'Les cas d’usage serveur ne connaissent ni les adaptateurs, ni HTTP, ni les bibliothèques techniques.',
      from: { path: '^apps/api/src/modules/[^/]+/use-cases/' },
      to: {
        path: [
          '^apps/api/src/modules/[^/]+/(adapters|http)/',
          '(^|/)node_modules/(drizzle-orm|fastify|better-auth)/',
        ],
      },
    },
    {
      name: 'api-modules-isolated',
      severity: 'error',
      comment: 'Les modules du serveur ne communiquent que par leur index.ts.',
      from: { path: '^apps/api/src/modules/([^/]+)/' },
      to: {
        path: '^apps/api/src/modules/[^/]+/',
        pathNot: ['^apps/api/src/modules/$1/', '^apps/api/src/modules/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'desktop-main-isolated',
      severity: 'error',
      comment: 'Le processus principal et le preload n’ont aucune logique applicative ni UI.',
      from: { path: '^apps/desktop/src/(main|preload)/' },
      to: { path: '^packages/(ui-[^/]+|presenters|application)/' },
    },
  ],
  options: {
    doNotFollow: { path: '(^|/)node_modules/' },
    exclude: {
      path: ['(^|/)(dist|out|coverage|release|test-results|playwright-report|\\.turbo|\\.data)/'],
    },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
