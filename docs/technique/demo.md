# Guide de démonstration

Démo d'ASIT en version web, environ **8 minutes**. Tout tourne en local sur votre poste : aucun compte, aucune
inscription, aucun service tiers. Ce parcours est rejoué automatiquement par `e2e/web/demo.spec.ts`.

## Prérequis

- **Node.js 24.14.1** et **pnpm 12.29.0**, installés comme indiqué dans [`DEV_SETUP.md`](DEV_SETUP.md#prérequis-du-développement-natif).
- Un navigateur récent (Chrome, Edge ou Firefox).

## Lancer l'application (≈ 3 minutes la première fois)

Depuis la racine du dépôt cloné :

```powershell
pnpm install
pnpm dev
```

Ouvrez **<http://127.0.0.1:5173>** : l'écran « Mes projets » s'affiche.

## Déroulé (≈ 8 minutes)

| # | Étape | Ce que vous faites | Ce que le public voit | Durée |
|---|---|---|---|---|
| 1 | Ouvrir l'application | Afficher <http://127.0.0.1:5173>. | La liste des projets, vide (« Aucun projet »), et le formulaire « Nouveau projet ». | 30 s |
| 2 | Charger l'exemple | Cliquer sur **Charger le projet d'exemple**. | Le schéma réseau du « Groupe Norvane » : 14 équipements, zones (Siège, DMZ, VLAN, Cloud public), liens annotés. | 1 min 30 |
| 3 | Modifier le schéma réseau | Dans la **Palette**, cliquer sur **Pare-feu**, puis dans **Propriétés** saisir le libellé « Pare-feu DMZ ». | Le nouvel élément sur le canevas ; l'indicateur passe à « Enregistré ». | 1 min 30 |
| 4 | Vue fonctionnelle | Cliquer sur l'onglet **Fonctionnel**, puis sur l'application **ERP**. | Les applications et leurs flux ; « Hébergée sur » indique « Serveur d'applications 1 ». Revenir sur l'onglet **Réseau**. | 1 min 30 |
| 5 | Enregistrer et rouvrir | Recharger la page (F5), puis cliquer sur **Ouvrir « Groupe Norvane »**. | Le projet est toujours dans la liste ; le « Pare-feu DMZ » ajouté est bien là. | 1 min 30 |
| 6 | Exporter | Cliquer sur **Exporter en SVG**, puis sur **Exporter en PNG**. | Deux fichiers téléchargés, avec cartouche (titre, vue, version, date, auteur) et légende. Les ouvrir pour les montrer. | 1 min 30 |

## Si ça ne marche pas

- **`pnpm dev` refuse de démarrer (port 5173 occupé)** : fermez l'autre instance (autre terminal, autre dépôt) puis
  relancez ; Vite ne change pas de port.
- **La liste n'est pas vide, ou un projet est « Illisible »** : ouvrez la console du navigateur (F12), exécutez
  `localStorage.clear()`, puis rechargez la page.
- **`pnpm` introuvable ou mauvaise version** : voir la section « Dépannage » de [`DEV_SETUP.md`](DEV_SETUP.md#dépannage).
- **Le téléchargement ne se lance pas** : autorisez les téléchargements multiples pour `127.0.0.1` dans le
  navigateur.

## Limites connues

- Les projets sont enregistrés **dans le navigateur** (`localStorage`) : ils ne suivent pas d'un navigateur ou d'un
  poste à l'autre, et disparaissent si l'on vide les données du site.
- **Un seul utilisateur** : pas de partage ni d'édition à plusieurs.
