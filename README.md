# ChinookNotes

**ChinookNotes est l'outil de documentation du club Chinook (ÉTS).** Il sert à garder au même endroit tout ce que
l'équipe a besoin de savoir sur le véhicule : comment fonctionnent les cartes électroniques, le code embarqué, les
identifiants CAN, la télémétrie, les données de course, les bugs rencontrés et leurs correctifs. Les nouveaux membres
y trouvent un guide pour comprendre le projet, et l'équipe y garde une mémoire qui survit d'une année à l'autre.

C'est une application dans l'esprit de Notion qui tourne dans le navigateur, sur ton ordinateur (http://localhost:3000) :
les notes sont rangées dans un fichier local, sans compte ni service en ligne.

## Fonctionnalités

- **Pages imbriquées** : une arborescence dans la barre latérale, avec glisser-déposer pour réorganiser, icônes et couvertures.
- **Éditeur à blocs** : titres, listes, tâches, citations, callouts, blocs repliables, tableaux, code coloré, images, équations (LaTeX), alignement du texte et menu à la sélection.
- **Sommaire** : les titres de la page, au bord droit, pour aller d'une section à l'autre.
- **Bases de données** : vues Table, Kanban, Calendrier et Gantt dont les lignes sont des pages, avec filtres, tri et export CSV des lignes affichées. Clic droit dans la barre latérale → « Nouvelle base de données ».
- **Calendrier de l'équipe** (bouton 📅 Calendrier en haut) : réunions, fabrication, évènements lucratifs, compétitions, en vue mois. Double-clic sur un jour pour créer un évènement, glisser pour le déplacer ; les évènements de plusieurs jours (Date → Fin) s'étendent sur le calendrier.
- **Échéancier / diagramme de Gantt** (bouton 📊 Gantt en haut) : une barre par tâche, du début à la fin, colorée selon l'équipe ou le statut. On glisse la barre pour la déplacer et ses bords pour changer les dates ; échelle jours, semaines ou mois, avec la ligne d'aujourd'hui.
- **Liens entre pages** affichés avec l'icône de la page visée.
- **Recherche** : plein texte dans toutes les pages (Ctrl + K) et recherche d'un mot dans la page ouverte (Ctrl + F).
- **Corbeille** avec restauration, **historique** précédent / suivant (boutons de la souris, Alt + flèches).
- **Annuler / refaire** (Ctrl + Z, Ctrl + Y) les actions sur les pages, les lignes et les cellules.
- **Export** en Markdown, HTML ou PDF, et **import** d'exports Notion.
- **Apparence** : thème clair ou sombre, choix de la police, largeur des pages réglable, barre latérale qu'on peut cacher (Ctrl + \).
- **Raccourcis clavier** : la liste complète est dans Réglages → « Raccourcis clavier ».

## Technologies

React + TipTap (éditeur), servis par un petit serveur Node (`server.js`) + SQLite (`better-sqlite3`).

## Où sont les données

Les notes sont stockées localement dans `notes.db`, dans `%APPDATA%\chinooknotes` (le même dossier qu'utilisait
l'ancienne application de bureau ; la variable d'environnement `NOTES_DOSSIER` permet d'en choisir un autre).
Ce fichier n'est pas dans le dépôt : **chaque ordinateur a sa propre base**, et récupérer le code depuis GitHub donne
une application vide. Pensez à sauvegarder ce fichier si les notes comptent.

## Démarrer

```bash
npm install
npm start
```

Puis ouvrir http://localhost:3000. Le serveur n'écoute que sur cet ordinateur (il n'y a pas de mot de passe).
`npm run dev` lance l'interface avec rechargement à chaud (http://localhost:5173).

Les exports sont téléchargés (un `.zip` quand il y a plusieurs fichiers) ; le PDF passe par « Imprimer → Enregistrer
au format PDF ». Le zoom est celui du navigateur (Ctrl + molette).

## Importer une documentation Notion

Bouton ⚙ Réglages → « Outils » → « Importer… », puis choisir un dossier contenant des exports Markdown de Notion (avec leurs `.csv` pour les bases).
