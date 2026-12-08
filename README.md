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
3. Cliquer sur une matière pour changer son nom, son symbole ou sa couleur. Ajouter et supprimer des matières librement.
4. Cliquer sur une zone pour lui affecter une matière ou l'effacer. Cliquer sur la date pour choisir le nombre de zones de cette journée.
5. Dans **Paramètres**, choisir une, deux ou trois zones verticales par jour par défaut. Les jours personnalisés conservent leur propre réglage ; un bouton permet de revenir au format général.
6. **Disposition** permet de choisir une à trois colonnes et l'ordre des semaines. Par défaut : deux colonnes, ordre vertical. Sur les petits écrans, le nombre de colonnes s'adapte.
7. **Apparence** propose Studio, Forêt, Kawaii et Cosmos, une couleur de fond et de bordures personnalisables, quatre familles de polices, trois compagnons illustrés originaux (ourson, alien, robot) ou aucun. Désactiver les animations si souhaité. Survoler ou cliquer le compagnon pour interagir.
8. Les flèches annulent et rétablissent les modifications de ce tableau. Raccourcis : Ctrl/Cmd+Z, Ctrl/Cmd+Maj+Z, Ctrl/Cmd+Y. L'historique est conservé pendant la session, pas après rechargement.
9. Le panneau **Mes tableaux** permet de changer de projet ; l'espace personnel permet de créer, ouvrir, dupliquer, supprimer et exporter les données JSON. Le mode jour/nuit est une préférence globale.

## Stockage et confidentialité

- Une inscription signifie la création d'un profil **local**, sans mot de passe, sans authentification réelle et sans synchronisation entre appareils.
- Stockage `localStorage`, clé `learntrail.workspace.v1`. La même origine web retrouve les données ; un autre navigateur, une navigation privée ou un changement d'origine peut créer un espace distinct.
- Les mutations enregistrent automatiquement un instantané via une file de sauvegarde. Un indicateur confirme l'écriture ; les erreurs sont affichées. L'export JSON est une copie de secours lisible, pas encore un flux d'import intégré.
- Ne pas considérer le stockage local comme un coffre-fort chiffré. La suppression du profil supprime les tableaux locaux ; la suppression d'un tableau est définitive.
- Les paramètres propres au tableau, les jours personnalisés et les données de révision sont isolés par projet. Les zones masquées par une réduction du nombre de segments sont conservées et réapparaissent lorsqu'on réaugmente le nombre de segments. Les jours hors période sont également conservés. Une suppression de matière efface ses affectations, et peut être annulée dans la session.
- Une limite volontaire de 1 096 jours évite de produire un calendrier démesuré. Les semaines sont des semaines calendaires lundi–dimanche, avec des jours hors intervalle neutralisés.

## Firestore — extension future

`.env.example` contient les variables de configuration usuelles. Le projet utilise le dépôt `WorkspaceRepository` avec méthodes asynchrones. Le stockage est local par défaut. **Le SDK Firebase n'est ni installé ni appelé ; renseigner les identifiants seuls ne déclenche aucune connexion.** Pour une activation future, implémenter l'adaptateur décrit dans [ARCHITECTURE.md](ARCHITECTURE.md), ajouter Firebase Auth et configurer les règles Firestore. Aucune clé d'administration ne doit se retrouver dans une variable `VITE_*`.

## Déploiement

Après `npm run build`, servir `dist/` sur un hébergement statique. Vue Router utilise l'History API : configurer la réécriture des routes inconnues vers `index.html`. Un hébergement sous un sous-chemin nécessite de renseigner la base Vite.

## Vérifications

Les tests Node couvrent les calculs de dates inclusifs, les semaines partielles et le passage à l'heure d'été, la répartition des semaines, l'isolation des réglages et la suppression d'une matière. Le contrôle TypeScript indépendant des modules métier a été exécuté. Le build complet Vue, les tests en navigateur et la recette visuelle restent à effectuer localement après installation des dépendances ; le registre npm n'était pas joignable lors de la génération. Voir [ARCHITECTURE.md](ARCHITECTURE.md) pour la recette manuelle.

## Références techniques

- Vue 3 / TypeScript : https://vuejs.org/guide/typescript/overview.html
- Pinia : https://pinia.vuejs.org/
- Vue Router : https://router.vuejs.org/
- LocalStorage : https://developer.mozilla.org/fr/docs/Web/API/Window/localStorage
- Vite : https://vite.dev/guide/
- Firebase : https://firebase.google.com/docs/firestore
