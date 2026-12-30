# Déploiement

## Docker Compose local (optionnel)

Docker est optionnel : il permet de lancer le web sous Linux et Windows sans installer Node.js ni pnpm sur l'hôte
(DEC-0058).

- Web seul : `docker compose up --build`, puis <http://localhost:3080>. Le web garde ses données dans le navigateur.
  Les chemins profonds sont servis par nginx avec un repli vers `index.html`.
- Web avec l'API : `docker compose --profile api up --build`, puis vérifier
  <http://localhost:3080/api/v1/health> (`"database": "up"`). nginx transmet les requêtes `/api/` au service API,
  dont le port n'est pas publié ; la base PGlite est conservée dans le volume nommé `api-data`.
- Arrêter et retirer les conteneurs sans effacer le volume : `docker compose --profile api down`.
- Si pnpm est déjà installé : `pnpm docker:up` (web seul) et `pnpm docker:down` (deux services).

Port occupé : copiez `.env.example` en `.env` et changez `WEB_PORT` (par exemple `WEB_PORT=3081`).
`DATABASE_URL` (PostgreSQL serveur) n'est pas pris en charge ; Electron est exclu des images.

## CD : artefacts de workflow

À chaque push sur `main`, le workflow [`cd`](../../.github/workflows/cd.yml) construit et publie comme artefacts :

| Artefact | Contenu |
|---|---|
| `web-dist-<sha>` | Fichiers statiques du web (`apps/web/dist`). |
| `api-bundle-<sha>` | Bundle de l'API, migrations SQL et manifeste (`apps/api/dist`, `apps/api/drizzle`). |
| `desktop-win-x64-<sha>` | Installeur Windows NSIS non signé (`apps/desktop/release/*.exe`). |

## Voir aussi

- [`DEV_SETUP.md`](DEV_SETUP.md) : installation, commandes et CI.
- [`desktop.md`](desktop.md) : version desktop.
- [`architecture/STACK_ET_ARCHITECTURE.md`](architecture/STACK_ET_ARCHITECTURE.md) : §2.12 et §8 (hébergement).