# Environnement de développement

**Docker est optionnel** : il permet de lancer le web sous Linux et Windows sans installer Node.js ni pnpm sur l'hôte.
Le développement natif fonctionne notamment sous Windows 11 (PowerShell ou git-bash). Les versions ci-dessous sont épinglées
(`.node-version`, `packageManager` du `package.json` racine, `pnpm-lock.yaml`) : ne les changez que par une décision
du journal (`docs/decisions/JOURNAL.md`).

## Lancer le web avec Docker

Installez Docker Engine avec le plugin Docker Compose sous Linux, ou démarrez Docker Desktop en mode conteneurs Linux
sous Windows. Depuis la racine du dépôt, lancez la même commande dans Bash ou PowerShell :

```console
docker compose up --build
```

Ouvrez <http://localhost:3080>. Le web fonctionne seul et garde ses données dans le navigateur. Les chemins profonds
sont servis par nginx avec un repli vers `index.html`. Si le port est occupé, copiez `.env.example` en `.env` et changez
`WEB_PORT` (par exemple `WEB_PORT=3081`), puis utilisez ce port dans le navigateur. Sous Windows, Hyper-V/WinNAT
réserve des plages de ports (visibles avec `netsh interface ipv4 show excludedportrange protocol=tcp`) : choisissez un
port hors de ces plages.

Pour lancer le web **avec l'API** :

```console
docker compose --profile api up --build
```

Vérifiez <http://localhost:3080/api/v1/health> : la réponse JSON doit indiquer `"database": "up"`. nginx transmet
les requêtes `/api/` avec leur chemin d'origine au service API, dont le port n'est pas publié. Compose configure
l'écoute de l'API sur `0.0.0.0:3000` dans le conteneur et conserve la base PGlite dans le volume nommé `api-data`.
`DATABASE_URL` (PostgreSQL serveur) n'est pas pris en charge. Electron est exclu des images.

Pour arrêter et retirer les conteneurs sans effacer le volume : `docker compose --profile api down`.
Si pnpm est déjà installé, `pnpm docker:up` démarre le web seul et `pnpm docker:down` arrête les deux services.

## Prérequis du développement natif

| Outil | Version | Installation |
|---|---|---|
| Git for Windows | récent (≥ 2.45) | <https://git-scm.com/download/win> |
| Node.js | **24.14.1** (fichier `.node-version`) | installeur officiel ou `fnm` / `nvm-windows` |
| pnpm | **12.29.0** (champ `packageManager`) | `npm install -g pnpm@12.29.0` (ou `corepack enable` dans un terminal administrateur) |
| GitHub CLI `gh` | récent | `winget install GitHub.cli`, puis `gh auth login` |

Python 3 (≥ 3.10) n'est nécessaire que pour les contrôles `scripts/ci/*.py` (journal des décisions, hygiène des PR)
et `scripts/backlog/validate_backlog.py` (plan de backlog), dont la seule dépendance, PyYAML, est épinglée dans
`requirements-dev.txt` : `python3 -m pip install -r requirements-dev.txt`.
Aucun autre service (PostgreSQL, Docker, Redis) n'est requis : la base de dev est PGlite (PostgreSQL en WASM),
persistée dans `apps/api/.data/dev-db`.

## Installation (une commande)

```powershell
git clone https://github.com/Architecture-Studio-IT/ASIT-v2.git
cd ASIT-v2
pnpm install
```

`pnpm install` installe tout le monorepo au lockfile et télécharge le binaire Electron (script `postinstall` de
`apps/desktop`, mis en cache dans `%LOCALAPPDATA%\electron\Cache`). Les scripts d'installation des autres
dépendances sont bloqués par pnpm, sauf `esbuild` (liste `allowBuilds` de `pnpm-workspace.yaml`).

Pour les tests e2e web, installez une fois le navigateur Playwright :

```powershell
pnpm --filter @asit/e2e run install-browsers
```

Variables d'environnement : copiez `.env.example` en `.env` si besoin (toutes ont une valeur par défaut). Aucun secret
ne se commite.

## Lancer l'application

| Commande | Effet |
|---|---|
| `pnpm dev` (= `pnpm dev:web`) | Web Vite seul (<http://127.0.0.1:5173>) : aucun serveur API, les données restent dans le navigateur |
| `pnpm dev:api` | API seule (<http://127.0.0.1:3000>, migrations appliquées sur PGlite), facultative |
| `pnpm dev:desktop` | Electron en développement (electron-vite), sans API |
| `pnpm build` | Compile `apps/api` (`dist/`), `apps/web` (`dist/`) et `apps/desktop` (`out/`) |
| `pnpm package:desktop` | Installeur Windows NSIS non signé dans `apps/desktop/release/` |

### Application de bureau (`pnpm dev:desktop`)

`pnpm dev:desktop` ouvre une fenêtre Electron avec le même éditeur que le web, sans API : l'écran des projets
affiche « Application de bureau ». Les projets sont enregistrés dans le `localStorage` de l'origine `app://asit`
(schéma privilégié `standard`/`secure`), dans le profil Electron (`%APPDATA%\@asit\desktop`) : ils survivent au
redémarrage. Les exports SVG et PNG ouvrent la boîte « Enregistrer sous » (dossier Téléchargements proposé). Le
renderer reste isolé (`contextIsolation`, `sandbox`) : `require` et `process` y sont indéfinis.

Variables réservées aux tests e2e (lues par le processus principal) :

| Variable | Effet |
|---|---|
| `ASIT_HIDE_WINDOW=1` | Fenêtre cachée (runner CI sans bureau) |
| `ASIT_USER_DATA_DIR` | Profil Electron isolé (donc `localStorage` isolé) |
| `ASIT_DOWNLOAD_DIR` | Exports écrits directement dans ce dossier, sans boîte de dialogue |

## Tests et qualité

| Commande | Effet |
|---|---|
| `pnpm check` | `format:check` + `lint` + `typecheck` + `test` : **à lancer avant toute PR** |
| `pnpm test` / `test:unit` / `test:int` | Vitest : tout / `*.test.ts` seuls / `*.int.test.ts` seuls |
| `pnpm test:coverage` | Idem avec couverture ; seuils bloquants : `domain` 90 %, `application` 85 %, `presenters` 80 % |
| `pnpm test:e2e:web` | Playwright (Chromium + axe) sur `apps/web` ; **requiert `pnpm build`** |
| `pnpm test:e2e:desktop` | Playwright `_electron` : coquille, persistance après redémarrage, exports SVG/PNG ; **requiert `pnpm build`** |
| `pnpm test:e2e` | Les deux e2e à la suite |
| `pnpm lint` | ESLint (règles typées) + `lint:arch` |
| `pnpm lint:arch` | dependency-cruiser : règles de dépendances de l'architecture (`.dependency-cruiser.cjs`) |
| `pnpm format` / `pnpm format:check` | Prettier écrit / vérifie |
| `pnpm typecheck` | `tsc --noEmit` de chaque paquet (Turborepo) |
| `pnpm db:generate` | Génère une migration SQL dans `apps/api/drizzle/` depuis le schéma Drizzle |
| `pnpm db:migrate` / `db:seed` / `db:reset` | Applique les migrations / charge les données de départ / recrée la base de dev |

Les règles de dépendances (« l'UI est remplaçable ») sont prouvées par `scripts/arch/arch-rules.test.ts` : chaque règle
a un import interdit qui doit être détecté. Si vous ajoutez une règle, ajoutez son cas.

## Où mettre le code

Voir `docs/technique/architecture/STACK_ET_ARCHITECTURE.md` §3 à §5. Chaque paquet expose `src/index.ts` ; les tests sont à côté du
code (`*.test.ts`, `*.int.test.ts`), les e2e dans `e2e/<web|desktop>/` avec des page objects partagés dans `e2e/pages/`.

## Intégration continue

Voir la section « Comment la CI valide un ticket » de `CLAUDE.md`. Pour reproduire la CI en local :

```powershell
pnpm install --frozen-lockfile
pnpm format:check; pnpm lint; pnpm typecheck; pnpm test:coverage
pnpm build; pnpm test:e2e
```

Les contrôles Python se lancent avec `python3 scripts/ci/test_check_ticket_hygiene.py`,
`python3 scripts/ci/check_decision_ids.py docs/decisions/JOURNAL.md` et
`python3 scripts/ci/test_check_docs.py` + `python3 scripts/ci/check_docs.py docs` (documentation) ; le backlog avec
`python3 scripts/backlog/test_validate_backlog.py` et
`python3 scripts/backlog/validate_backlog.py docs/technique/backlog/BACKLOG_MVP.yaml [--summary]`.

## Dépannage

- **`pnpm` : « Accès refusé »** depuis git-bash : un autre `pnpm` d'un dossier protégé passe devant dans le `PATH` ;
  installez pnpm avec `npm install -g pnpm@12.29.0` et placez son dossier en tête du `PATH`.
- **« Electron failed to install correctly »** : relancez `pnpm install` (le `postinstall` retélécharge le binaire) ou
  `node node_modules/.pnpm/electron@*/node_modules/electron/install.js`.
- **Port 3000, 5173 ou 4173 occupé** : arrêtez le processus (Vite et l'API refusent de changer de port, `strictPort`).
- **`pnpm install` refuse un script de build** : décidez avec `pnpm approve <paquet>` ou `pnpm approve '!<paquet>'`
  et commitez `pnpm-workspace.yaml`.
- **Runner CI sans bureau** : le service Windows du runner tourne en session 0 ; l'e2e desktop cache donc la fenêtre
  (`ASIT_HIDE_WINDOW=1`, géré par le test).
