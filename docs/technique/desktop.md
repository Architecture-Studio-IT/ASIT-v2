# Version desktop (Electron)

L'application de bureau est la version **prioritaire** du projet (DEC-0060, DEC-0061) : elle fonctionne sans aucun
serveur public ASIT, les données restent sur le poste ou dans le réseau de l'organisation.

## Démarrer

- Développement : `pnpm dev:desktop` (electron-vite) ouvre une fenêtre Electron avec le même éditeur que le web,
  sans API. L'écran des projets affiche « Application de bureau ».
- Production : `pnpm build` compile, puis `pnpm package:desktop` produit l'installeur Windows NSIS
  (non signé) dans `apps/desktop/release/`.

## Données et stockage

Les projets sont enregistrés dans le `localStorage` de l'origine `app://asit` (schéma privilégié
`standard`/`secure`), dans le profil Electron (`%APPDATA%\@asit\desktop`) : ils survivent au redémarrage.
Le stockage passe par le port `ProjectRepository` (`packages/application/src/ports.ts`), implémenté par
`packages/client-infra/src/key-value-project.repository.ts` (DEC-0044).

## Exports

Les exports SVG et PNG ouvrent la boîte « Enregistrer sous » (dossier Téléchargements proposé) :
`apps/desktop/src/main/downloads.ts` gère `session.on('will-download')`.

## Isolation du renderer

Le renderer reste isolé (`contextIsolation`, `sandbox`) : `require` et `process` y sont indéfinis.
L'API IPC est à liste fermée et validée par Zod (`packages/contracts/src/ipc/`), avec un preload
(`apps/desktop/src/preload/index.ts`).

## Variables réservées aux tests e2e

Lues par le processus principal (`apps/desktop/src/main/index.ts`) :

| Variable | Effet |
|---|---|
| `ASIT_HIDE_WINDOW=1` | Fenêtre cachée (runner CI sans bureau). |
| `ASIT_USER_DATA_DIR` | Profil Electron isolé (donc `localStorage` isolé). |
| `ASIT_DOWNLOAD_DIR` | Exports écrits directement dans ce dossier, sans boîte de dialogue. |

## Différences admises avec le web

DEC-0061 liste les seules différences admises : catalogue (données de démonstration et Icecat sur le web, machines
créées ou importées sur le desktop), connexion à une CMDB (desktop, comptes Organisation), stockage (serveur du site
sur le web, poste ou infrastructure de l'organisation sur le desktop), collaboration (serveur du site sur le web,
pair à pair ou serveur interne sur le desktop), présentation et téléchargement (web seulement).

## Voir aussi

- [`DEV_SETUP.md`](DEV_SETUP.md) : installation et commandes.
- [`architecture/STACK_ET_ARCHITECTURE.md`](architecture/STACK_ET_ARCHITECTURE.md) : architecture hexagonale.
- Fiches de [`features/`](../features/).