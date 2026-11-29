# ChinookNotes

**ChinookNotes est l'outil de documentation du club Chinook (ÉTS).** Il sert à garder au même endroit tout ce que
l'équipe a besoin de savoir sur le véhicule : comment fonctionnent les cartes électroniques, le code embarqué, les
identifiants CAN, la télémétrie, les données de course, les bugs rencontrés et leurs correctifs. Les nouveaux membres
y trouvent un guide pour comprendre le projet, et l'équipe y garde une mémoire qui survit d'une année à l'autre.

C'est une application de bureau (Windows) dans l'esprit de Notion, mais qui fonctionne hors ligne : les notes sont
rangées dans un fichier sur l'ordinateur, sans compte ni serveur.

## Fonctionnalités

- **Pages imbriquées** : une arborescence dans la barre latérale, avec glisser-déposer pour réorganiser, icônes et couvertures.
- **Éditeur à blocs** : titres, listes, tâches, citations, callouts, blocs repliables, tableaux, code coloré, images, équations (LaTeX), alignement du texte et menu à la sélection.
- **Sommaire** : les titres de la page, au bord droit, pour aller d'une section à l'autre.
- **Bases de données** : vues Table, Kanban, Calendrier et Gantt dont les lignes sont des pages, avec filtres, tri et export CSV des lignes affichées.
- **Calendrier de l'équipe** (modèle de base) : réunions, fabrication, évènements lucratifs, compétitions, en vue mois. Double-clic sur un jour pour créer un évènement, glisser pour le déplacer ; les évènements de plusieurs jours (Date → Fin) s'étendent sur le calendrier.
- **Échéancier / diagramme de Gantt** (modèle de base) : une barre par tâche, du début à la fin, colorée selon l'équipe ou le statut. On glisse la barre pour la déplacer et ses bords pour changer les dates ; échelle jours, semaines ou mois, avec la ligne d'aujourd'hui.
- **Plusieurs pages à l'écran** : glisser une page de la barre latérale vers le bord d'un volet pour l'ouvrir à côté (gauche, droite, haut, bas), comme dans VS Code. Les séparateurs se déplacent, jusqu'à 4 volets.
- **Liens entre pages** affichés avec l'icône de la page visée.
- **Recherche** : plein texte dans toutes les pages (Ctrl + K) et recherche d'un mot dans la page ouverte (Ctrl + F).
- **Modèles de pages**, **corbeille** avec restauration, **historique** précédent / suivant (boutons de la souris, Alt + flèches).
- **Annuler / refaire** (Ctrl + Z, Ctrl + Y) les actions sur les pages, les lignes et les cellules.
- **Export** en Markdown, HTML ou PDF, et **import** d'exports Notion.
- **Apparence** : thème clair ou sombre, choix de la police, zoom (Ctrl + molette, Ctrl + + / - / 0), largeur des pages réglable, barre latérale qu'on peut cacher (Ctrl + \).
- **Raccourcis clavier** : la liste complète est dans Réglages → « Raccourcis clavier ».
- **Permissions des membres** (aperçu seulement) : l'interface des rôles existe, mais sans serveur le rôle est simulé et rien n'est enregistré ni protégé.

## Technologies

Electron + React + TipTap (éditeur) + SQLite (`better-sqlite3`).

## Où sont les données

Les notes sont stockées localement dans `notes.db`, dans le dossier de données de l'application
(`%APPDATA%\chinooknotes`). Ce fichier n'est pas dans le dépôt : **chaque installation a sa propre base**, et
récupérer le code depuis GitHub donne une application vide. Pensez à sauvegarder ce fichier si les notes comptent.

## Démarrer

```bash
npm install
npm start
```

`npm run dev` lance l'interface avec rechargement à chaud.

## Créer l'installateur Windows

```bash
npm run build
```

L'installateur est écrit dans `release/`.

## Importer une documentation Notion

Bouton ⚙ Réglages → « Outils » → « Importer… », puis choisir un dossier contenant des exports Markdown de Notion (avec leurs `.csv` pour les bases).
