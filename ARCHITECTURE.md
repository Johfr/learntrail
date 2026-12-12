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
│   ├── project.ts                Fabrique de projet, segments, statistiques
│   ├── durations.ts              Durées facultatives en minutes, nettoyage et cumuls
│   └── rendering.ts              Restitution du fil au navigateur et attente d'une opportunité de rendu
├── services/
│   └── workspaceRepository.ts    Interface async et implémentation localStorage
├── stores/workspace.ts           Source de vérité, commandes CRUD, undo/redo
├── composables/useMotionVisibility.ts  Visibilité et préférence de réduction des mouvements
├── views/
│   ├── HomeView.vue              Accueil et inscription locale
│   ├── DashboardView.vue         Profil, liste des projets et CRUD
│   └── ProjectView.vue           Assemblage du tableau et des panneaux
└── components/
    ├── common/                   AppIcon, ModalDialog, DateRangePicker
    ├── layout/                   AppNavbar, AnimationMenu
    ├── planner/                  ProjectForm, WeekCard, DaySlots, DayEditor, SubjectAssignment, SubjectLegend, SubjectEditor, SettingsPanel
    └── visual/                   Mascot, ThemeScene (SVG originaux), leafTrajectory, Snowfall, SantaSleigh, SantaReindeer, SantaDust, CosmicSatellite, CosmicAstronaut
tests/planner.test.ts             Tests métier Node
tests/workspaceRepository.test.ts Migration et rechargement du stockage
tests/durations.test.ts           Durées travaillées, cumuls et nettoyage
.env.example                      Configuration future de Firebase
```

## Modèle de données

```text
Workspace (version: 2)
 ├── profile: { id, nickname } | null
 ├── dark: boolean
 ├── animationPauses?: { all, decor, companion, extras }
 └── projects: Project[]
      ├── id, title, start, end, createdAt, updatedAt
      ├── subjects: Subject[]
      │    └── id, name, symbol, color
      ├── subjectsTitle?: string (par défaut : Les matières)
      ├── days: Record<YYYY-MM-DD, Day>
      │    ├── segments?: 1 | 2 | 3
      │    ├── slots: [SubjectId[], SubjectId[], SubjectId[]] (0 à 4 matières par moment)
      │    └── durations?: [Record<SubjectId, minutes>, Record<SubjectId, minutes>, Record<SubjectId, minutes>]
      └── settings: ProjectSettings
           ├── segments, columns, order, representation
           └── appearance: theme, border, background, font, mascot, animations, toolbarPosition?
```

Les jours ne sont créés que lorsqu'une interaction les modifie. Les trois slots fixes permettent de changer de disposition sans détruire une affectation existante. Les matières sont référencées par identifiant stable : renommer, changer une couleur ou modifier un symbole met à jour tout le tableau automatiquement. Une matière supprimée est retirée de chaque slot. Chaque projet reçoit un objet de réglages neuf ; dupliquer un projet effectue une copie profonde. Les nombres de jours/semaines et la progression sont des valeurs dérivées, jamais sauvegardées en double.

La clé locale `learntrail.workspace.v1` est conservée pour retrouver les données existantes. Le dépôt accepte les versions 1 et 2 : à la lecture d'une version 1, chaque ancienne affectation devient une liste d'un identifiant et chaque `null` devient une liste vide, y compris les moments masqués et les jours hors période. Cette migration vers la version 2 reste en mémoire jusqu'à la prochaine sauvegarde ; le chargement seul n'écrit rien. Les versions inconnues restent bloquées sans écrasement.

### Édition d'une journée

`DayEditor` conserve uniquement une copie temporaire de la journée pendant l'ouverture de la popin. Les choix de format, le retour au format général et les sélections des trois moments sont enregistrés ensemble par `saveDay`, en une transaction annulable. `updateDay` vérifie les identifiants, l'absence de doublons et la limite de quatre matières dans chaque moment avant toute modification. La progression compte les moments renseignés, indépendamment du nombre de matières.

Le bloc Zones de la journée propose trois boutons illustrés : 1 zone, 2 zones et 3 zones. Chaque bouton contient sous son texte un dessin fixe du découpage en colonnes ; sa bordure et une coche indiquent la sélection, comme dans Position de la barre des paramètres. Il n'y a pas d'aperçu dynamique séparé. `DaySlots` assure le rendu du tableau : moments en colonnes, matières en lignes égales dans chaque moment. Leur ordre suit celui de la sélection. La hauteur s'adapte au nombre de matières et reste identique pour les sept jours d'une même semaine. Les modes couleur, symbole et couleur + symbole restent disponibles ; en mode combiné, le symbole est masqué dans les colonnes trop étroites. Les libellés accessibles et les noms au survol restent présents.

Valider reste désactivé tant que l'état temporaire correspond à la journée enregistrée. Aucun et Effacer cette zone vident uniquement le moment actif. Annuler, le bouton de fermeture en haut à droite et Échap ferment directement sans enregistrer. Seul un clic sur l'overlay avec des modifications ouvre une alerte distincte au-dessus de la journée, qui reste montée et visible avec ses sélections ; sans modification, ce clic ferme directement. `ModalDialog` transmet l'origine de fermeture (`button`, `overlay` ou `escape`). Revenir à la journée ferme uniquement l'alerte ; sa croix, Échap et le clic extérieur ont le même effet protecteur. Fermer sans enregistrer ferme les deux fenêtres et abandonne les changements. L'alerte se ferme avant la journée pour restituer le focus dans le bon ordre. Aucun brouillon n'est stocké dans les données persistantes : après une fermeture sans enregistrer, seules les affectations validées auparavant reviennent à la réouverture.

### Durées travaillées facultatives

Une matière sélectionnée fait apparaître un bouton Durée, par une courte transition CSS de droite à gauche. `SubjectAssignment` sépare le bouton de sélection des contrôles de durée, sans boutons imbriqués. Le bouton déroule deux sélecteurs natifs Heures (00–23) et Minutes (00–59), utilisables au clavier et sur mobile. La durée reste facultative ; Effacer ou 00:00 retire la durée sans désélectionner la matière. Les changements suivent la validation et l'annulation globales de la journée. La transition respecte la réduction des mouvements du système.

`Day.durations` est un champ optionnel compatible avec le format version 2 : chaque valeur est un entier positif en minutes, attaché à l'identifiant de la matière dans un moment précis. Les anciennes affectations restent inchangées et sans durée. Le champ n'est créé que lorsqu'une durée est saisie et disparaît lorsqu'il ne reste aucune valeur. Désélectionner une matière, vider un moment ou supprimer une matière nettoie les durées correspondantes ; la validation refuse les valeurs invalides ou sans affectation.

Ton parcours affiche uniquement les cumuls par matière, par exemple Maths : 2h15min pour 90 puis 45 minutes. Ils sont calculés à partir des journées de la période du tableau et ne sont pas stockés en double. Les moments masqués par un changement de format restent inclus, car le travail déjà saisi reste réalisé. Les jours hors période sont conservés sans entrer dans ce cumul. L'ordre suit celui des matières et le récapitulatif reste visible sur mobile. La progression des moments complétés garde son calcul existant.

L'ordre du tableau `subjects` définit l'ordre de la légende et des listes de choix de matières. `SubjectLegend` conserve un brouillon pendant le mode Réorganiser, utilisable par glisser-déposer ou au clavier. Valider applique l'ordre en une seule transaction annulable. La commande vérifie que tous les identifiants sont présents exactement une fois ; aucune affectation journalière n'est modifiée.

Les nouveaux tableaux commencent uniquement avec Révision, Exercices et Autres ; le chargement des tableaux existants conserve leurs matières. Le titre de la section est modifiable en ligne par le bouton crayon, avec validation, annulation et retour du focus. `subjectsTitle` est facultatif et propre au tableau ; les anciennes sauvegardes affichent Les matières sans migration. La modification du titre est annulable et reprise lors d'une duplication.

Le mode de suppression multiple affiche des cases à cocher natives, Annuler et Supprimer (nombre), désactivé sans sélection. Il est exclusif au mode Réorganiser. Annuler la confirmation conserve les cases cochées ; confirmer appelle `removeSubjects` en une seule transaction. `deleteSubjects` valide la sélection, parcourt les journées une seule fois et nettoie les affectations et durées des matières supprimées, y compris les moments masqués et les jours hors période. Une seule annulation restaure le lot entier. Un changement externe de liste réinitialise la sélection ; le focus revient à un bouton disponible après suppression.

`ActionTooltip` fournit aux commandes de la légende une description liée par `aria-describedby`, visible au survol et au focus clavier, masquable par Échap. Les infobulles restent dans le viewport et suivent leur ancrage lors du défilement et du redimensionnement ; elles disparaissent si ce dernier sort de l'écran. Leurs écouteurs sont libérés au démontage.

`appearance.toolbarPosition` choisit l'ordre de la barre des paramètres et des matières (`above` ou `below`). En l'absence de ce champ sur les tableaux existants, la barre reste au-dessus ; aucune migration n'est nécessaire. Les deux choix illustrés du panneau Apparence modifient un brouillon, enregistré à la validation. Le DOM suit l'ordre choisi pour conserver une navigation clavier cohérente avec l'affichage.

### Application de l'apparence

Le bouton Appliquer affiche immédiatement Application du thème… avec un loader et devient désactivé. Les options et la fermeture du panneau sont bloquées pendant cette application. Une opportunité de rendu est laissée au navigateur avant de préparer le thème ; aucun délai minimal n'est ajouté.

`ProjectView` garde les réglages à appliquer en mémoire et les utilise pour préparer l'affichage. `ThemeScene` émet `ready(theme, preparationId)` uniquement après la préparation, la mise à jour du DOM et une opportunité de rendu. À réception du signal correspondant à la demande en cours, les réglages sont enregistrés en une transaction et le panneau se ferme. Les signaux obsolètes sont ignorés. Une erreur rétablit l'apparence enregistrée, garde le panneau ouvert et permet de réessayer.

Les images clés des feuilles sont préparées de façon asynchrone, avec restitution du fil au navigateur par petits lots de calcul d'environ 8 ms, via `MessageChannel`. Cette valeur est un budget de travail, pas une durée de loader. Les ports sont fermés après chaque restitution. Les préparations et les attentes de rendu obsolètes sont annulées par `AbortController` lors d'un changement de taille, de demande ou au démontage. Une géométrie déjà préparée pour le même thème Forêt et les mêmes dimensions est réutilisée. Les autres thèmes libèrent les données des feuilles et signalent leur disponibilité après leur rendu, sans attente artificielle.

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

Le composant de semaine ne modifie pas les props : il émet `day` ou `select`. Les panneaux et l'éditeur de journée conservent leurs changements en mémoire et n'enregistrent qu'à la validation. Le store centralise les commandes. Un seul store suffit : il représente un petit espace de travail cohérent. Il est possible de le découper plus tard par responsabilité, mais cela n'apporterait pas grand-chose à cette version.

### Annulation et rétablissement

Une transaction copie l'état du projet avant modification, ignore les changements sans effet et invalide l'historique futur lors d'une nouvelle action. Quarante instantanés par projet sont conservés en mémoire. L'annulation et le rétablissement sauvegardent l'état restauré. L'historique ne survit pas au rechargement ; les créations/suppressions de projets et modifications du profil ne sont pas annulables par ces commandes. Les suppressions demandent confirmation.

### Dates et ordre des semaines

Les dates de travail sont des chaînes civiles `YYYY-MM-DD`. Les opérations utilisent UTC, afin de ne pas perdre ni dupliquer un jour aux transitions heure d'hiver/été. Les semaines commencent le lundi ; la première et la dernière peuvent contenir des cellules inactives. Pour 16 semaines sur deux colonnes en ordre vertical, la séquence affichée dans la grille CSS est 1,9,2,10,…,8,16. L'ordre est recalculé quand le nombre de colonnes responsive change.

`WeekColumns` autorise 1 à 5 colonnes de semaines, indépendamment de `Segments`, toujours limité à 1 à 3 zones journalières. Dès 1160 px, la grille utilise le choix enregistré dans `settings.columns` et le panneau Disposition propose les cinq valeurs. Sous 760 px, elle impose une colonne ; de 760 à 1159 px, deux colonnes, sans écraser le choix enregistré pour ordinateur. Le bouton Disposition est absent sur ces tailles. Un panneau de disposition ouvert se ferme si l'écran devient plus étroit, sans enregistrer son brouillon ; le focus revient à Paramètres. L'aperçu utilise `arrangeWeeks` comme la grille et garde les cases vides de fin de répartition. En ordre vertical, les longueurs des colonnes diffèrent d'au plus une semaine : 16 semaines sur 5 colonnes donnent 4/3/3/3/3 semaines, sans colonne entièrement vide. L'ordre horizontal conserve sa répartition chronologique. Dans les cartes étroites (conteneur de 260 px ou moins), les en-têtes des dates gardent le numéro du jour et masquent son abréviation pour éviter de rogner les numéros ; les libellés accessibles complets restent présents. Les anciennes valeurs de colonnes restent compatibles sans migration.

### Interface et identité

Studio utilise un vert doux et des tons papier, Forêt des collines illustrées avec arbres, buissons, herbes, nuages et feuilles, Kawaii des formes pastel, Cosmos des planètes et étoiles. Les arbres se balancent doucement avec des durées et des décalages différents, via des transformations CSS sans minuterie JavaScript. Leurs couleurs s'adaptent au mode sombre ; les arbres du centre restent discrets derrière le titre. Le menu Animations contrôle le balancement, également désactivé avec `prefers-reduced-motion`. Aucun asset réseau, aucune image photographique, aucune police distante. Les mascottes sont des SVG originaux ; respiration, saut occasionnel, sourire et réaction au survol/clic. Il ne s'agit pas d'animations squelettiques complexes ni de reproductions de personnages sous licence. La préférence système `prefers-reduced-motion` est respectée. Les composants `dialog` natifs offrent fermeture par Échap et modalité/focus natifs. L'accessibilité complète reste à vérifier en navigateur.

### Coût et suspension des animations

Cosmos monte uniquement `CosmicSatellite` et `CosmicAstronaut` comme effets supplémentaires. Le satellite traverse l'entête en 55 secondes, oscille doucement et porte une diode vert vif (#42f5a4) dont l'opacité varie sur deux secondes. L'astronaute en combinaison blanche dérive en sens inverse sur 78 secondes et effectue une rotation complète en 48 secondes. Quatre segments articulés forment son câble, fixé au port du ventre (76,86 dans le viewBox 120 × 144), avec un connecteur libre à l'autre bout. Les segments pivotent à leurs extrémités communes, avec des décalages, pour maintenir la continuité du câble pendant son ondulation.

Les dimensions utilisent `clamp` et les trajectoires suivent la largeur et la hauteur réelles du décor, sans positions desktop fixes. Les SVG restent statiques : les déplacements, rotations et mouvements du câble animent des conteneurs HTML par `transform` ; la diode utilise uniquement `opacity`. Il n'y a ni minuterie ni calcul JavaScript par image. Tous ces mouvements suivent Effets supplémentaires, la pause générale, les pauses automatiques de `ThemeScene` et la réduction des mouvements. En réduction des mouvements, les deux illustrations restent visibles à des positions fixes. Le changement de thème démonte ces composants et leurs animations ; le compagnon reste indépendant.

Le thème `forest-winter` (Forêt hiver) partage le paysage, les neuf arbres et les quatre groupes du sous-bois de Forêt. Il ajoute des couvertures de neige en SVG sur les feuillages et les buissons, une bande de neige au sol, une palette froide adaptée aux modes clair/sombre et une chute légère de neige. Le thème est sauvegardé par tableau dans le champ `appearance.theme`, sans migration des données existantes.

`Snowfall` est monté uniquement pour Forêt hiver : vingt petits éléments HTML, animés par `transform` et `opacity` en CSS, avec des cycles de 14 à 20 secondes et des décalages fixes. La hauteur du parcours suit celle du décor. Aucun calcul JavaScript par image ni minuterie supplémentaire. Effets supplémentaires pilote la neige et le traîneau, Décor de l'entête pilote les arbres et les nuages ; la pause générale, les pauses automatiques et la réduction des mouvements restent prioritaires. Le paysage enneigé reste visible quand la neige animée est désactivée. Les feuilles volantes et leur préparation sont réservées à Forêt, tandis que Forêt hiver signale sa disponibilité après sa mise à jour visuelle.

`SantaSleigh`, monté uniquement en hiver, dessine le Père Noël, huit rennes et Rufus au nez rouge en tête. L'attelage est réduit au tiers de sa taille initiale. Un seul conteneur HTML déplace l'ensemble selon une pente douce et constante : départ derrière la colline droite à 84 % de la hauteur, passage derrière l'arbre `forest-tree-12`, puis sortie par le bord gauche à 12 % de la hauteur. La traversée dure 28 secondes, suivies de 12 secondes hors écran, sans JavaScript par image. Les couches sont explicitement ordonnées : traîneau (0), collines opaques (1), nuages (2), arbres hivernaux opaques (3), neige (4). Cela évite qu'un conteneur transformé soit peint devant le SVG des collines malgré l'ordre du DOM, et que les arbres laissent voir le traîneau par transparence. Les couleurs des collines compensent la suppression de leur transparence.

`SantaReindeer` ajoute un balancement de chaque renne et un mouvement opposé des pattes avant et arrière, accentués pour rester perceptibles à petite échelle. Les pattes passent de ±18° en 1,2 seconde par demi-foulée à ±42° en 0,28 seconde. Le balancement passe de ±3 % / ±1° en 1,8 seconde à ±9 % / ±3° en 0,65 seconde, avec un léger déplacement horizontal. Les dessins SVG restent statiques ; seuls leurs petits conteneurs HTML sont animés par des transformations CSS, avec des décalages entre les rennes.

`SantaDust` dessine une légère traînée sous les pattes et sous le traîneau : trois particules par source, soit trente petits éléments HTML fixes. Un dégradé radial statique adoucit leurs contours ; seuls `transform` et `opacity` sont animés, sans filtre, minuterie ni création de particules par image. Les mouvements des rennes et les traînées suivent la même catégorie Effets supplémentaires que le passage, les pauses automatiques et la réduction des mouvements. La trajectoire reste inchangée.

Au-delà de 1440 px, le décor et l'espace réservé à l'entête atteignent 400 px. Les collines occupent toute la largeur en conservant leur hauteur complète, pour ne pas recadrer le ciel sur les écrans très larges. La lune et le soleil ont leur propre SVG positionné dans le ciel. Tous les arbres, y compris `forest-tree-01`, utilisent exclusivement les coordonnées du paysage de référence (1200 × 360), avec la même mise à l'échelle et les mêmes décalages de recadrage. L'arbre 01 est placé en `x: 376, y: 345` ; aucun placement fixe ni traitement particulier au breakpoint desktop ne subsiste.

Dans Forêt, le SVG des nuages est ancré en haut (`xMidYMin slice`) pour qu'ils restent visibles sur desktop lorsque le paysage est recadré. Les classes des arbres sont explicites et stables : `forest-tree-01`, `02`, `04` et `06` au fond ; `forest-tree-08` à `forest-tree-12` au premier plan. Les arbres `03`, `05`, `07` et `13` ont été retirés, ainsi que les groupes 1, 5 et 6 du sous-bois initial. Les identifiants restants ne sont pas renumérotés.

L'oscillation des arbres passe de −1,3° / +1,8° à −2,6° / +3,6° : amplitude doublée, avec des cycles de 6 à 9 secondes inchangés. Chaque arbre conserve explicitement sa durée et son décalage d'origine, indépendamment des suppressions dans la liste. En mode sombre, les feuillages et le sous-bois utilisent des verts vifs et saturés, avec des reflets vert lumineux et un fin contour jaune-vert. Les opacités différencient le premier plan plus éclatant du fond plus profond. Le contour garde une épaisseur constante à l'écran ; le mode clair conserve sa palette et ses opacités.

Seul le décor du thème courant est monté ; les autres thèmes ne tournent pas en arrière-plan. Le compagnon est indépendant du thème. Les premiers relevés dans Chrome ont identifié un coût de rendu des animations SVG, sans établir de fuite mémoire.

Les SVG du compagnon, des arbres et des éléments flottants sont désormais placés dans des conteneurs HTML animés par `transform`, pour éviter les recalculs et redessins répétés observés. Les douze feuilles conservent leur trajectoire : leurs images clés sont préparées au montage et au redimensionnement, puis interpolées par le navigateur, sans calcul JavaScript à chaque image. Une minuterie relance la rafale toutes les onze secondes : cinq secondes de mouvement échelonné puis six secondes de repos, pendant lesquelles les animations des feuilles sont terminées.

`useMotionVisibility` suspend les animations lorsque leur élément sort de l'écran ou que l'onglet est masqué. Le décor et le compagnon de l'entête sont également suspendus lorsqu'un panneau est ouvert ; les aperçus visibles du panneau restent interactifs. Les observateurs, écouteurs et minuteries sont libérés au démontage. Avec `prefers-reduced-motion`, les animations sont désactivées, au lieu de répéter des cycles presque instantanés.

La compilation, les sept tests métier existants et les contrôles ciblés dans Chrome sont passés : changements de thème, pauses et reprises, préférence système, réaction des compagnons et trajectoires des feuilles sur mobile et ordinateur. Les relevés courts indiquent une réduction du coût CPU et des redessins du thème Forêt. Ils ne constituent pas une mesure complète des gains sur toutes les machines.

**Optimisation future facultative :** si nécessaire, comparer plus longuement CPU, GPU et mémoire sur les thèmes disponibles, en isolant décor et compagnon. Cette campagne approfondie a été arrêtée à la demande de l'utilisateur ; elle ne bloque pas les améliorations appliquées et aucun gain chiffré définitif n'est revendiqué.

### Commandes centralisées des animations

Le bouton Animations de la navbar ouvre une liste d'interrupteurs accessibles au clavier, avec fermeture par Échap, clic extérieur ou sortie du focus. Les changements sont immédiats et sauvegardés dans `Workspace.animationPauses`, pour toutes les pages et tous les tableaux de cet espace local. L'absence de ce champ dans une ancienne sauvegarde équivaut à quatre valeurs `false` ; aucune modification des affectations ou des projets n'est nécessaire.

- `all` suspend les trois catégories sans écraser leurs choix individuels. Leurs interrupteurs sont désactivés tant que cette pause générale est active.
- `decor` suspend les arbres, nuages et autres éléments du décor, indépendamment des feuilles.
- `companion` suspend tous les compagnons, y compris les aperçus et les réactions au survol/clic.
- `extras` suspend les effets supplémentaires. Les feuilles conservent leur position et reprennent leur mouvement ; le délai entre rafales est lui aussi suspendu, sans minuterie active pendant la pause.

Le store expose `isAnimationPaused(category)` et `setAnimationPaused(key, paused)`. Toute nouvelle animation de thème doit consulter sa catégorie (`decor`, `companion` ou `extras`) et continuer de respecter `useMotionVisibility` pour les pauses automatiques et la réduction des mouvements. Aucun moteur d'animation supplémentaire n'est ajouté.

L'ancien champ `Appearance.animations` reste présent dans les données pour compatibilité, mais ne commande plus l'affichage : le menu global est désormais la seule commande utilisateur. La case retirée d'Apparence n'est pas réintroduite. Les transitions d'interface (ouverture de panneau, changement de page) ne font pas partie de ces trois catégories décoratives.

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
- Jusqu'à quatre matières par moment, en lignes égales ; une à trois colonnes pour les moments de la journée. Les symboles sont simples, dessinables à la main. Durées travaillées facultatives et cumuls par matière, sans objectif horaire ni statistiques complexes.
- L'historique n'est pas persisté. Les instantanés sont suffisants pour un petit nombre de tableaux et d'actions.
- Personnalisation via thèmes, couleurs, polices locales et compagnons intégrés. Pas d'upload d'images ni d'éditeur de thème complexe.
- Pas de librairie UI ni de framework de calendrier lourd. Pas de dépendance Firebase tant qu'un backend n'est pas réellement souhaité.
- Pas de synchronisation entre onglets concurrents : éviter d'éditer le même espace dans plusieurs onglets simultanément.
- Le schéma local en version 2 inclut la migration des anciennes affectations de la version 1. La validation à la lecture couvre l'enveloppe, pas tous les champs d'un fichier JSON modifié manuellement.
