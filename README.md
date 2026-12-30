# Mise en ligne

## Supabase
1. Créez un projet sur supabase.com.
2. SQL Editor : exécutez tout `supabase.sql`.
3. Authentication > Sign In / Providers : activez **Anonymous sign-ins**.
4. Authentication > Rate Limits : montez la limite des connexions anonymes (les invités sur le même Wi-Fi partagent une adresse IP).
5. Copiez l'URL du projet et la clé **publishable** (ou **anon**) dans `config.js`. Jamais la clé secrète ni service_role.

## Vos grilles de bingo
Table Editor > `bingo_boards` : une ligne par grille. `configuration` = `{"size":3,"cells":[9 textes]}` (size 2 à 5, size × size textes).
`is_active` affiche ou masque la grille. Évitez de réordonner les cases une fois la soirée commencée : les coches suivent la position.

## GitHub Pages
1. Déposez `index.html`, `invites.html`, `invites.js`, `config.js`, `apercu.jpg` à la racine d'un dépôt.
2. Settings > Pages > Deploy from a branch > `main` / root.
3. Dans `index.html`, remplacez `https://VOTRE-SITE.netlify.app` (2 lignes) par votre adresse `https://pseudo.github.io/depot`.

## Test à deux (un navigateur normal + un autre navigateur ou appareil)
1. Les deux rejoignent avec des pseudos différents.
2. A publie une prédiction signée puis une anonyme : B les voit sans recharger, la seconde « Anonyme ».
3. B n'a ni Modifier ni Supprimer sur les cartes de A.
4. A coche des cases : la grille de B reste vide. B coche autre chose.
5. A ferme puis rouvre son navigateur (hors navigation privée) : pseudo et coches sont là.

## À savoir
- Toute personne ayant le lien peut rejoindre et lire les prédictions : partagez-le seulement dans le groupe.
- L'anonymat vaut entre invités. L'administrateur du projet Supabase voit les auteurs.
- Un texte peut trahir son auteur : l'application ne peut pas le deviner.
