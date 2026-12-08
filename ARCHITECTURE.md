# Architecture — Learntrail

## Intention

Un outil d'apprentissage visuel, personnel, généraliste et léger. Trois routes, une seule source de vérité persistante, des composants Vue réutilisables et des fonctions métier testables indépendamment de Vue. Pas de framework UI, pas de backend obligatoire, pas de gestion multiutilisateur fictive.

## Structure

```text
src/
├── App.vue                       Hydratation, mode jour/nuit, transition de route
├── main.ts                       Bootstrap Vue, Pinia et Router
├── router.ts                     Accueil / espace / projet
├── assets/main.css               Tokens visuels, thèmes, responsive, animations
├── types/planner.ts              Entités et contrats métier
├── utils/
│   ├── dates.ts                  UTC, bornes inclusives, semaines et répartition
│   └── project.ts                Fabrique de projet, segments, statistiques
├── services/
│   └── workspaceRepository.ts    Interface async et implémentation localStorage
├── stores/workspace.ts           Source de vérité, commandes CRUD, undo/redo
├── views/
│   ├── HomeView.vue              Accueil et inscription locale
│   ├── DashboardView.vue         Profil, liste des projets et CRUD
│   └── ProjectView.vue           Assemblage du tableau et des panneaux
└── components/
    ├── common/                   AppIcon, ModalDialog, DateRangePicker
    ├── layout/                   AppNavbar
    ├── planner/                  ProjectForm, WeekCard, SubjectEditor, SettingsPanel
    └── visual/                   Mascot, ThemeScene (SVG originaux)
tests/planner.test.ts             Tests métier Node
.env.example                      Configuration future de Firebase
```

## Modèle de données

```text
Workspace (version: 1)
 ├── profile: { id, nickname } | null
 ├── dark: boolean
 └── projects: Project[]
      ├── id, title, start, end, createdAt, updatedAt
      ├── subjects: Subject[]
      │    └── id, name, symbol, color
      ├── days: Record<YYYY-MM-DD, Day>
      │    ├── segments?: 1 | 2 | 3
      │    └── slots: [SubjectId|null, SubjectId|null, SubjectId|null]
      └── settings: ProjectSettings
           ├── segments, columns, order, representation
           └── appearance: theme, border, background, font, mascot, animations
```

Les jours ne sont créés que lorsqu'une interaction les modifie. Les trois slots fixes permettent de changer de disposition sans détruire une affectation existante. Les matières sont référencées par identifiant stable : renommer, changer une couleur ou modifier un symbole met à jour tout le tableau automatiquement. Une matière supprimée est retirée de chaque slot. Chaque projet reçoit un objet de réglages neuf ; dupliquer un projet effectue une copie profonde. Les nombres de jours/semaines et la progression sont des valeurs dérivées, jamais sauvegardées en double.

## Flux des actions

```text
Vue (intention utilisateur)
  → commande Pinia (validation, transaction)
  → modèle réactif + historique local au tableau
  → recalcul des vues via computed
  → snapshot JSON + file de sauvegarde ordonnée
  → WorkspaceRepository
  → localStorage
```

Le composant de semaine ne modifie pas les props : il émet `day` ou `select`. Les panneaux produisent des brouillons et n'enregistrent qu'à la validation, sauf les interactions journalières explicites. Le store centralise les commandes. Un seul store suffit : il représente un petit espace de travail cohérent. Il est possible de le découper plus tard par responsabilité, mais cela n'apporterait pas grand-chose à cette version.

### Annulation et rétablissement

Une transaction copie l'état du projet avant modification, ignore les changements sans effet et invalide l'historique futur lors d'une nouvelle action. Quarante instantanés par projet sont conservés en mémoire. L'annulation et le rétablissement sauvegardent l'état restauré. L'historique ne survit pas au rechargement ; les créations/suppressions de projets et modifications du profil ne sont pas annulables par ces commandes. Les suppressions demandent confirmation.

### Dates et ordre des semaines

Les dates de travail sont des chaînes civiles `YYYY-MM-DD`. Les opérations utilisent UTC, afin de ne pas perdre ni dupliquer un jour aux transitions heure d'hiver/été. Les semaines commencent le lundi ; la première et la dernière peuvent contenir des cellules inactives. Pour 16 semaines sur deux colonnes en ordre vertical, la séquence affichée dans la grille CSS est 1,9,2,10,…,8,16. L'ordre est recalculé quand le nombre de colonnes responsive change.

### Interface et identité

Studio utilise un vert doux et des tons papier, Forêt des collines illustrées avec nuages et feuilles animés, Kawaii des formes pastel, Cosmos des planètes et étoiles. Aucun asset réseau, aucune image photographique, aucune police distante. Les mascottes sont des SVG originaux ; respiration, saut occasionnel, sourire et réaction au survol/clic. Il ne s'agit pas d'animations squelettiques complexes ni de reproductions de personnages sous licence. L'utilisateur peut désactiver les animations ; `prefers-reduced-motion` est respecté. Les composants `dialog` natifs offrent fermeture par Échap et modalité/focus natifs. L'accessibilité complète reste à vérifier en navigateur.

## Préparer une connexion Firestore

La séparation `WorkspaceRepository` évite de faire dépendre les composants du SDK. L'interface `load/save/clear` est déjà asynchrone ; la file de sauvegarde préserve l'ordre des mutations. Les variables de configuration client sont préparées dans `.env.example`, mais aucun accès distant n'est implémenté ou activé. Le driver refuse explicitement les valeurs autres que `local` plutôt que de simuler une connexion.

Étapes d'intégration, au moment où le besoin apparaît :

1. `npm install firebase`, créer `src/services/firebase.ts` pour l'initialisation unique, valider les variables et initialiser Firebase uniquement dans le driver distant.
2. Ajouter une authentification Firebase Auth explicite. Le pseudo local n'est pas une identité sécurisée. Utiliser l'UID Firebase pour les chemins Firestore et non le pseudo.
3. Implémenter `FirestoreWorkspaceRepository` avec le même contrat async. Pour rester simple, utiliser un document utilisateur contenant le profil/préférences et des documents de projet indépendants ; éviter le plafond Firestore d'un document unique. Les changements de plusieurs documents doivent être cohérents, via batch lorsque nécessaire.
4. Choisir le dépôt dans `createRepository()` quand `VITE_STORAGE_DRIVER=firestore` **et** que les paramètres sont valides. Attendre la résolution de l'authentification avant l'hydratation du store.
5. Configurer des règles Firestore qui restreignent l'accès à l'utilisateur authentifié propriétaire de chaque chemin. Tester avec Firebase Emulator Suite. Ne pas utiliser des règles publiques.
6. Proposer une migration locale → cloud explicite, sans écrasement silencieux. Traiter les erreurs de synchronisation, les conflits multiappareils et la déconnexion à ce moment-là. Ces sujets ne sont pas simulés dans cette version.

## Recette fonctionnelle avant publication

- `npm install`, `npm run build`, `npm run dev`.
- Créer un profil et un projet du 07/12/2026 au 28/03/2027 ; vérifier 112 jours et 16 semaines, S1–S8 à gauche, S9–S16 à droite sur une largeur desktop adaptée.
- Affecter plusieurs matières aux zones d'une journée, passer cette journée de 2 à 3, puis à 1 et de nouveau à 3 : vérifier la réapparition des affectations masquées.
- Modifier le format général, vérifier que les exceptions journalières ne changent pas. Annuler puis rétablir les actions.
- Renommer une matière, changer sa couleur, la supprimer, annuler. Vérifier la répercussion sur toutes ses zones.
- Modifier la période, réduire puis réélargir : vérifier les anciennes affectations.
- Créer un second projet, personnaliser ses réglages et son thème, revenir au premier. Recharger la page ; vérifier la persistance.
- Dupliquer, modifier la copie, supprimer la copie. Tester l'export, le changement de pseudo et la suppression confirmée du profil.
- Tester les largeurs 360, 768, 1280 et 1920 px, clavier, focus, Échap, mode nuit et réduction des animations. Vérifier en particulier la lisibilité des trois zones sur mobile.
- Tester un stockage local plein ou indisponible : la sauvegarde doit afficher une erreur, sans fausse confirmation. Le chargement de données locales incompatibles bloque leur écrasement automatique.

## Compromis volontaires

- Profil local unique. Pas de vraie connexion ou de mots de passe avant Firebase Auth.
- Une matière par zone, une à trois zones égales verticales. Les symboles sont simples, dessinables à la main. Pas de notation chiffrée, de durée d'étude ou de statistiques complexes.
- L'historique n'est pas persisté. Les instantanés sont suffisants pour un petit nombre de tableaux et d'actions.
- Personnalisation via thèmes, couleurs, polices locales et compagnons intégrés. Pas d'upload d'images ni d'éditeur de thème complexe.
- Pas de librairie UI ni de framework de calendrier lourd. Pas de dépendance Firebase tant qu'un backend n'est pas réellement souhaité.
- Pas de synchronisation entre onglets concurrents : éviter d'éditer le même espace dans plusieurs onglets simultanément.
- Le schéma versionné local est prêt à accueillir une migration explicite. La validation à la lecture couvre l'enveloppe, pas tous les champs d'un fichier JSON modifié manuellement.
