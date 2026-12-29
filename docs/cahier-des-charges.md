# Cooky, version foyer unique

Cahier des charges et plan de réalisation, décidés le 29 décembre 2026.
Maquette de référence : https://claude.ai/artifact/EdKCb8F8RbhWJ3cxDAw84x

## 1. Objectif

Cooky a été pensé pour plusieurs familles. Dans les faits, un seul foyer s'en sert, avec deux comptes.
La nouvelle version retire tout ce qui servait au multi-utilisateur, et refait l'interface en parallèle.

## 2. Principes

1. **Un foyer, deux comptes.** Tout est commun, sauf le journal alimentaire et le compte (nom, mot de passe).
2. **Une seule règle d'accès :** être membre du foyer. Un membre lit et modifie tout ce qui est commun.
3. **Tout est produit.** Une recette et la liste de courses ne contiennent que des produits de la base. Un produit absent se crée sur place, avec son rayon.
4. **Claude remplace les imports.** Les recettes venant d'un lien, d'un texte, d'un PDF, d'une photo ou d'une dictée passent par le connecteur.
5. **Le téléphone d'abord,** avec une présentation dense et peu de gestes.

## 3. Comptes et accès

- Pas de page d'inscription, et création de compte bloquée côté serveur.
- Un nouveau compte se crée directement en base.
- Conservés : connexion, « Mot de passe oublié », changement de mot de passe dans le profil.
- Un compte sans profil n'a accès à rien, même s'il existe.
- Supprimés : familles, invitations, Cookiers, partages, copies de recettes, notifications, rôles, administration.

## 4. Écrans

| Écran | Contenu |
|---|---|
| **Recettes** | Recherche par nom ou ingrédient, type, de saison, régime, difficulté, tags, origine. Grille ou liste. |
| **Fiche recette** | Ingrédients selon le nombre de personnes, préparation, bases d'abord, ajout aux courses, planification, PDF. |
| **Édition d'une recette** | Une page : infos, bases, ingrédients (produits), étapes et titres, photo, tags. Réordonner par glisser-déposer. |
| **Semaine** | Un plat par jour et un midi pour toute la semaine. |
| **Courses** | Mode magasin (cocher) et mode édition (quantités, unités, retrait). |
| **Produits** | Tous les produits : rayon, unité, mois de saison, essentiel, toujours à la maison. Création, modification, fusion de doublons. |
| **Journal** | Repas du jour, semaine et mois, historique par produit, export. Privé. |
| **Rayons** | Ordre des rayons dans le magasin et rayons alimentaires, communs au foyer. |
| **Profil** | Nom, mot de passe, déconnexion. |

Menu : Recettes, Semaine, Courses, Produits, Journal. Secondaire : Rayons, Profil.

Supprimés : Inspiration, Listes et favoris (les tags les remplacent), Produits globaux, Produits de saison et Essentiels comme pages séparées, Semaine type, Cookiers, administration, tous les imports de recette.

### Semaine

- Sept jours, **un seul plat par jour**, sans matin ni midi ni soir.
- Un **midi unique pour toute la semaine**, sans jour, présenté dans un bandeau à part.
- Un jour contient une recette, ou un choix rapide : Parents, Amis, Boulot, Sortir, Autre. « Autre » demande un texte. La liste est écrite dans le code.
- Le midi contient une recette, un raccourci (Soupe, Wraps, Tartines, Salade) ou un texte.
- Après un choix, l'écran passe à la prochaine case vide.
- Les ingrédients des recettes de la semaine s'ajoutent aux courses en une fois. Le nombre de personnes se règle à ce moment : 4 par défaut pour un jour, 10 pour le midi. La liste des ingrédients s'affiche ensuite, et ce qui est déjà à la maison se décoche avant l'ajout.
- Le bouton « Aux courses » d'une fiche recette ouvre la même liste, pour le nombre de personnes choisi sur la fiche.
- Un produit « toujours à la maison » y est décoché d'office, et se recoche au besoin. Le connecteur le laisse de côté.

### Recettes et produits

- Un ingrédient est toujours un produit, avec une quantité et une unité facultatives.
- La saisie comprend « 200 g farine » et propose les produits existants, au singulier comme au pluriel.
- Si le produit n'existe pas : « Créer », puis nom et rayon.
- Un rayon est alimentaire ou non. Une recette n'accepte et ne propose que des produits d'un rayon alimentaire. Un rayon dont un produit sert dans une recette reste alimentaire.
- Renommer un produit le renomme partout.
- L'enregistrement d'une recette se fait en une seule transaction : tout passe, ou rien ne change.

### Bases d'une recette

- Une recette peut en contenir d'autres, ses **bases** : une pâte à pizza, un pesto. Le type « Base » est fait pour elles ; il apparaît dans les recettes, mais n'est pas proposé dans la semaine. Une autre recette, comme un houmous, peut aussi servir de base.
- **Un seul niveau** : une base n'en contient pas d'autres.
- Une base dit ce qu'elle donne (« 4 pâtons »), et la recette ce qu'il en faut. Sans unité propre, on compte en portions. Les quantités suivent le nombre de personnes.
- La fiche montre d'abord les bases, dans l'ordre choisi pour cette recette, puis la recette. Chaque bloc a sa propre numérotation et une base se replie.
- Des **titres** sans numéro peuvent séparer les étapes (« La veille »).
- Les temps des bases s'ajoutent à ceux de la recette. Les longs repos ne sont pas comptés, ils s'écrivent dans les étapes. Le régime, la saison, la recherche, le journal et le PDF tiennent compte des bases.
- Une base peut être liée à un **produit tout fait**. À l'ajout aux courses, depuis une fiche ou depuis la semaine, on choisit alors « Maison » (ses ingrédients) ou « Acheté » (le produit). « Maison » par défaut, puis l'application retient le dernier choix, sur chaque appareil.
- Le produit tout fait s'achète par nombre entier, sauf au poids ou au volume.
- Une base utilisée ne se supprime pas : l'application nomme les recettes concernées.

### Courses

- Même règle : uniquement des produits.
- Ajouter un produit déjà dans la liste, avec la même unité, augmente sa quantité.

### Interface

La refonte visuelle fait partie du même chantier et suit la maquette.

- Palette verte, mascotte cookie comme logo, titres en Bricolage Grotesque et textes en Figtree.
- Mobile : barre de navigation en bas, listes denses, actions à portée de pouce, panneaux qui montent du bas.
- Web : menu latéral, contenu sur plusieurs colonnes, mêmes composants.
- Les écrans absents de la maquette (Produits, Journal, Rayons, Profil, connexion, édition mobile) suivent le même style et se valident directement dans l'application.

### Mode app

Cooky s'installe sur l'écran d'accueil du Samsung et de l'iPhone, sans store, sans compte payant et sans expiration.

- Icône mascotte, nom « Cooky », pas de barre d'adresse ; l'heure et la batterie restent visibles.
- Une seule fenêtre, séparée du navigateur.
- À la réouverture, l'app revient au dernier écran : Recettes, Semaine (en cours), Courses, Produits, Journal ou Rayons.
- Une recette se rouvre pendant 4 heures, ensuite l'app ouvre la liste des recettes. Une modification en cours ne se rouvre pas.
- Chaque téléphone retient son propre écran.
- Sur Android, un appui long sur l'icône propose Courses, Semaine et Recettes.
- Installation : sur Android, supprimer l'ancien raccourci, puis Chrome, menu, « Installer l'application ». Sur iPhone, Safari, Partager, « Sur l'écran d'accueil ».
- Hors périmètre : fonctionnement sans réseau, notifications, widgets.
- Les icônes se redessinent avec `node scripts/app-icons.mjs`.

## 5. Base de données

De 31 tables à 18, puis 19 avec les bases d'une recette.

**Conservées :** profiles, recipes, ingredients, steps, recipe_tags, tags, origins, units, aisles, shopping_products, product_seasons, essential_products, shopping_list_items, journal_meals, journal_meal_items, product_merges.

**Nouvelles :**
- `planned_dishes` : une ligne par date. Une recette, ou un choix rapide, ou un texte.
- `weekly_lunches` : une ligne par semaine (le lundi). Une recette ou un texte.
- `recipe_bases` : une base contenue dans une recette, sa quantité et sa position.

**Colonnes ajoutées pour les bases :** `yield_quantity`, `yield_unit`, `ready_product_id`, `ready_quantity` et `ready_unit_id` des recettes ; `is_title` des étapes ; `is_measured` des unités (poids et volumes).

**Supprimées :** families, family_members, family_invitations, cookiers, recipe_shares, list_shares, recipe_favorites, recipe_lists, recipe_list_items, notifications, product_global_requests, user_roles, user_aisle_orders, meal_plans, typical_week_meals.

**Colonnes supprimées :** `family_id` partout ; `user_id` des produits, courses et essentiels ; `copied_from_id` et `view_count` des recettes ; `name` des ingrédients et des articles de courses (le nom vient du produit) ; `aisle_id` des articles ; préférences de repas du profil.

**Contraintes :** produit obligatoire dans une recette et dans les courses ; nom de produit unique sans tenir compte des majuscules ; un plat par date ; `owner_id` d'une recette devient `created_by`, simple information, qui n'efface plus la recette avec le compte.

## 6. Connecteur Claude

- Les notions « perso, famille, global » disparaissent.
- Une recette n'est acceptée que si tous ses ingrédients sont des produits. Sinon, la réponse nomme les manquants et propose les plus proches.
- La fusion garde son aperçu et sa double confirmation.
- Nouveau : lire et remplir la semaine.
- Il lit et écrit les bases, les titres et le produit tout fait. Avant d'ajouter la semaine aux courses, il demande pour chaque base concernée si elle est faite ou achetée.
- Toujours impossible : supprimer une recette, lire le journal, toucher aux comptes.

## 7. Reprise des données

- 58 recettes : les 51 du foyer et 7 venant d'autres comptes (5 de Mapi, 1 d'Evilo, 1 de Mgad).
- Non reprises : « HTG » (Test) et « Gratin de pâtes champignons poireaux » (copie de Mapi).
- 29 ingrédients sans produit sont reliés à un produit existant ou à un produit créé.
- Les produits des autres comptes sont repris s'ils servent dans une recette reprise ou dans des données du foyer.
- Les produits de même nom sont fusionnés.
- Le planning passé devient un plat par date. Le 17 juin 2026, qui en a deux, devient « Riz au safran et moutabal ».
- Le journal est repris tel quel.

## 8. Plan

1. **Base locale** : copie de la base dans Docker, séparée de la vraie.
2. **Migration** : données, puis schéma et droits, rejouable sur la copie.
3. **Application** : retrait du multi-utilisateur, puis nouveaux écrans.
4. **Connecteur** : adaptation et tests.
5. **Tests en local** par Claude, puis par Benoit.
6. **Mise en ligne**, sur accord : sauvegarde, fermeture des inscriptions, migration, application et connecteur ensemble. Faite le 29 décembre 2026.
7. **Suppression des autres comptes**, sur accord explicite. Seule étape irréversible, après la mise en ligne. Faite le 29 décembre 2026, avec le retrait des sept anciennes fonctions.
8. **Bases de recettes** : développement, puis découpage des recettes existantes en huit bases. Mis en ligne le 29 décembre 2026.

Clés devenues inutiles, retirées de Supabase le 29 décembre 2026 : ElevenLabs, Firecrawl, Gemini et mot de passe d'administration.

## 9. Recette de fin

- Un membre voit et modifie les données communes ; un compte sans profil ne voit rien.
- Personne ne lit le journal d'un autre, et une application connectée n'y accède pas.
- Impossible d'enregistrer un ingrédient ou un article sans produit.
- Impossible d'avoir deux plats à la même date.
- Une erreur pendant l'enregistrement d'une recette ne perd aucun ingrédient.
- Les 58 recettes gardent leurs ingrédients, étapes, tags et photos.
