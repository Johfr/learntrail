# Learntrail — Chaque jour compte

Un calendrier personnel pour suivre un apprentissage, une pratique ou tout objectif sur une période libre. Aucun domaine d'étude n'est imposé. Application Vue 3 / TypeScript, en français, sans backend actif et sans service externe requis à l'exécution.

## Démarrage

Prérequis : Node.js 22 ou supérieur et npm.

```bash
npm install
npm run dev
```

Ouvrir l'URL imprimée par Vite (habituellement `http://localhost:5173`). La configuration locale par défaut fonctionne sans `.env`. Pour préparer une configuration future, copier `.env.example` vers `.env.local`.

```bash
npm run test     # tests métier, sans installation de dépendances avec Node 22
npm run build    # vérification TypeScript des SFC puis compilation Vite
npm run preview  # aperçu du build de production
```

Le dépôt ne contient pas `node_modules`, de build compilé ni de lockfile : générer ce dernier via `npm install` et le commiter dans le dépôt de développement. Le registre npm était inaccessible dans l'environnement de création ; voir « Vérifications ».

## Parcours

1. Sur l'accueil, cliquer sur **S'inscrire** ou **Créer mon premier tableau**.
2. Saisir un pseudo, un objectif, puis sélectionner les deux bornes dans le calendrier (deux mois, survol de la plage, navigation mensuelle). Les deux dates sont incluses. Une courte animation accompagne la création.
3. Cliquer sur une matière pour changer son nom, son symbole ou sa couleur. Pour changer l'ordre, cliquer sur **Réorganiser** à côté d'**Ajouter**, glisser-déposer les matières, puis cliquer sur **Valider**. Au clavier, utiliser Tab pour choisir une matière, les flèches pour la déplacer, Début ou Fin pour l'envoyer aux extrémités. L'ordre validé est sauvegardé, repris dans la liste des matières de la journée et annulable via l'historique. Ajouter et supprimer des matières librement.
4. Cliquer sur une zone ou sur la date pour organiser la journée. Dans **Zones de la journée**, choisir **1 zone**, **2 zones** ou **3 zones** : chaque bouton montre directement son découpage fixe en colonnes. Choisir jusqu'à quatre matières par moment (matin, après-midi, soir) ; elles s'affichent en lignes égales dans la colonne du moment. Passer d'un moment à l'autre, puis **Valider** toute la journée ou **Annuler**. Le bouton de fermeture en haut à droite et Échap annulent directement, sans alerte. Aucun et Effacer cette zone vident seulement le moment actif. Seul un clic sur l'overlay avec des modifications ouvre une alerte au-dessus de la journée : **Revenir à la journée** conserve les sélections en cours, **Fermer sans enregistrer** les abandonne et ferme les deux fenêtres. Aucun changement n'est enregistré avant validation ; une fermeture sans enregistrer ne conserve pas de brouillon récupérable.
5. Dans **Paramètres**, choisir une, deux ou trois zones verticales par jour par défaut. Les jours personnalisés conservent leur propre réglage ; un bouton permet de revenir au format général.
6. Sur ordinateur (dès 1160 px), **Disposition** permet de choisir une à cinq colonnes pour les semaines et leur ordre. Par défaut : deux colonnes, ordre vertical. Sur mobile (sous 760 px), l'affichage reste à une colonne ; sur tablette (760 à 1159 px), à deux colonnes. Le bouton Disposition est masqué sur ces tailles, tandis que le choix pour ordinateur reste mémorisé.
7. **Apparence** permet de placer la barre des paramètres au-dessus ou en dessous des matières avec deux boutons illustrés ; le choix prend effet avec **Appliquer à ce tableau**. Ce panneau propose aussi Studio, Forêt, Forêt hiver, Kawaii et Cosmos, une couleur de fond et de bordures personnalisables, quatre familles de polices, trois compagnons illustrés originaux (ourson, alien, robot) ou aucun. Forêt hiver (`forest-winter`) reprend le paysage de Forêt avec de la neige au sol, sur les feuillages et une chute douce de flocons, en clair comme en sombre. Survoler ou cliquer le compagnon pour interagir. La préférence système de réduction des animations est respectée.
8. Les flèches annulent et rétablissent les modifications de ce tableau. Raccourcis : Ctrl/Cmd+Z, Ctrl/Cmd+Maj+Z, Ctrl/Cmd+Y. L'historique est conservé pendant la session, pas après rechargement.
9. Le panneau **Mes tableaux** permet de changer de projet ; l'espace personnel permet de créer, ouvrir, dupliquer, supprimer et exporter les données JSON. Le mode jour/nuit est une préférence globale.

Une matière sélectionnée propose un bouton **Durée** à droite : choisir les heures et les minutes du temps réellement travaillé, puis valider la journée. Cette durée est facultative ; **Effacer** retire seulement la durée. L'encart **Ton parcours** affiche le cumul par matière, par exemple **Maths : 2h15min** pour 1h30 puis 45 minutes. Les cumuls concernent la période du tableau et restent visibles sur mobile.

Dans **Apparence**, le bouton affiche **Application du thème…** pendant la préparation réelle. Il reste bloqué et le panneau reste ouvert jusqu'à ce que le thème soit prêt, puis les réglages sont enregistrés et le panneau se ferme. Aucune attente fixe n'est imposée. En cas d'erreur, le panneau permet de réessayer.

Le bouton **Animations** dans la navbar permet de mettre en pause le décor de l'entête, le compagnon (y compris ses réactions) et les effets supplémentaires comme les feuilles ou la neige. **Tout mettre en pause** conserve les choix individuels pour la reprise. Ces réglages sont immédiats et enregistrés pour tous les tableaux ; la réduction des mouvements du système reste prioritaire.

## Stockage et confidentialité

- Une inscription signifie la création d'un profil **local**, sans mot de passe, sans authentification réelle et sans synchronisation entre appareils.
- Stockage `localStorage`, clé `learntrail.workspace.v1`. Le contenu utilise le format version 2 ; les anciennes affectations en version 1 sont reprises automatiquement sans perte. La même origine web retrouve les données ; un autre navigateur, une navigation privée ou un changement d'origine peut créer un espace distinct.
- Les mutations enregistrent automatiquement un instantané via une file de sauvegarde. Un indicateur confirme l'écriture ; les erreurs sont affichées. L'export JSON est une copie de secours lisible, pas encore un flux d'import intégré.
- Ne pas considérer le stockage local comme un coffre-fort chiffré. La suppression du profil supprime les tableaux locaux ; la suppression d'un tableau est définitive.
- Les paramètres propres au tableau, les jours personnalisés et les données de révision sont isolés par projet. Les zones masquées par une réduction du nombre de segments sont conservées et réapparaissent lorsqu'on réaugmente le nombre de segments. Les jours hors période sont également conservés. Une suppression de matière efface ses affectations, et peut être annulée dans la session.
- Une limite volontaire de 1 096 jours évite de produire un calendrier démesuré. Les semaines sont des semaines calendaires lundi–dimanche, avec des jours hors intervalle neutralisés.

## Firestore — extension future

`.env.example` contient les variables de configuration usuelles. Le projet utilise le dépôt `WorkspaceRepository` avec méthodes asynchrones. Le stockage est local par défaut. **Le SDK Firebase n'est ni installé ni appelé ; renseigner les identifiants seuls ne déclenche aucune connexion.** Pour une activation future, implémenter l'adaptateur décrit dans [ARCHITECTURE.md](ARCHITECTURE.md), ajouter Firebase Auth et configurer les règles Firestore. Aucune clé d'administration ne doit se retrouver dans une variable `VITE_*`.

## Déploiement

Après `npm run build`, servir `dist/` sur un hébergement statique. Vue Router utilise l'History API : configurer la réécriture des routes inconnues vers `index.html`. Un hébergement sous un sous-chemin nécessite de renseigner la base Vite.

## Vérifications

Les tests Node et la compilation Vue/TypeScript couvrent notamment les anciennes affectations, les sélections multiples, leur limite, les durées travaillées, les cumuls et la progression. Les contrôles ciblés dans Chrome couvrent l'édition de journée, les alertes, l'annulation, les choix illustrés et les animations. Un profilage plus poussé des performances reste possible à l'avenir ; il n'est pas requis pour les optimisations actuelles. Voir [ARCHITECTURE.md](ARCHITECTURE.md) pour leurs détails et la recette manuelle avant publication.

## Références techniques

- Vue 3 / TypeScript : https://vuejs.org/guide/typescript/overview.html
- Pinia : https://pinia.vuejs.org/
- Vue Router : https://router.vuejs.org/
- LocalStorage : https://developer.mozilla.org/fr/docs/Web/API/Window/localStorage
- Vite : https://vite.dev/guide/
- Firebase : https://firebase.google.com/docs/firestore
