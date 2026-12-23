# proflesage.fr

Site publié sur l'hébergement OVH par l'intégration Git (déploiement automatique à chaque envoi sur `main`).

- `index.html` : page d'accueil
- `flashcards/` : appli flashcards (version élèves), allégée par `outils/alleger_flashcards.py` : `index.html` sans les gros fichiers, `a/` images WebP + polices (cache d'un an), `sw.js` (hors connexion après une visite), `lots.json` + `couv/` (liste des lots et couvertures lues par la rubrique Entraînements du Laboratoire, produites par `outils/lots_flashcards.js`)
- `histoire-du-francais/` : frise de l’histoire du français (ATILF, CC BY-NC-SA 4.0), six pages HAL réunies en une bande et découpées en tuiles WebP (`frise/`), défilement horizontal
- `mots/` : « Les mots nouveaux », le vocabulaire de la classe (version élèves, copie de la page Claude)
- `labo/` : Laboratoire de la langue (`index.html`), espace professeur et tableau de bord (`prof.html`), serveur PHP (`api/index.php`). Les gros scripts et styles des deux pages sont dans `labo/a/` (noms à empreinte, gardés un an par le navigateur, anciens fichiers supprimés à chaque construction). Construits par `laboratoire/src/build_ovh.py DOSSIER_DU_SITE [--flashcards]`. Les données des élèves sont dans `labo-donnees/`, à côté de `www/` (jamais dans le dépôt). `labo/api/config.php` est écrit à la publication à partir du secret GitHub `PROF_MDP`.
- `polices/` : police OpenDyslexic du mode Dys (fichiers à empreinte, cache d'un an), lue par l'accueil et les mots nouveaux ; téléchargée seulement quand le mode Dys est activé (avant le 23/12/2026, elle était recopiée en base64 dans chaque page : 260 Ko de plus à chaque visite)
- `.htaccess` : https, compression

Contenus sous licence CC BY-NC-SA 4.0.

## Mettre à jour les flashcards

1. `python3 build_ovh.py DOSSIER_DU_SITE --flashcards` (dans `laboratoire/src`) : version élève + connexion au Laboratoire + allègement (nécessite Pillow).
3. Valider `flashcards/` en entier (les anciens fichiers de `a/` sont supprimés par le script), puis envoyer sur `main`.

## Site brouillon (proflesage.fr/brouillon/)

- La branche `brouillon` est publiée automatiquement dans `www/brouillon/` (workflow `deploy-brouillon.yml`) ; `main` reste le vrai site.
- `outils/brouillon.py` prépare la copie : adresses du site préfixées par `/brouillon`, stockage du navigateur séparé (clés `brouillon:…`), bandeau « Brouillon », accès réservé (`entree.php`, mot de passe enseignant du Laboratoire, cookie de 60 jours), `labo/api/config.php` avec un dossier de données de test `labo-donnees-brouillon/` à côté de `www/`.
- Les modifications vont d'abord sur `brouillon`. Pour publier : fusionner `brouillon` dans `main` (commit de fusion, pas « squash »), puis `main` dans `brouillon` si `main` a changé entre-temps.
