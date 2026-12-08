# Règles de collaboration — Learntrail

## Analyser avant de modifier

- Examiner le projet et les composants concernés avant de proposer des changements.
- Fournir un retour sur l'existant, la faisabilité, les impacts nécessaires et les points à clarifier, puis une conclusion.
- Pendant cette phase, ne pas coder ni modifier le fonctionnement de l'application.
- Attendre le « go » explicite de l'utilisateur avant toute implémentation.
- La création de ce fichier de règles est expressément autorisée pendant l'analyse.

## Respecter strictement le scope

- Se limiter aux demandes formulées et au périmètre validé par l'utilisateur.
- Ne pas ajouter de fonctionnalités, de refonte, de dépendances ou de nettoyage sans lien nécessaire avec la demande.
- Identifier les adaptations indispensables à une demande et les expliquer avant le « go ».
- Si une ambiguïté affecte le comportement attendu, poser une question ciblée plutôt que décider à la place de l'utilisateur.
- Après le « go », réaliser les actions nécessaires dans le périmètre autorisé, sans redemander une autorisation à chaque étape.
- Si un nouveau besoin impose d'élargir ce périmètre, l'expliquer et attendre l'accord sur cet élargissement.

## Qualité de l'implémentation après accord

- Respecter les bonnes pratiques et l'architecture existante lorsque celle-ci convient au besoin.
- Privilégier un code clair, lisible par un humain, maintenable et performant.
- Un code clair, lisible et performant est préférable à un code performant incompréhensible.
- Prendre en compte la scalabilité sans introduire d'abstractions ou de complexité inutiles.
- Employer des noms explicites, des responsabilités bien délimitées et des composants réutilisables lorsque cela sert le besoin.
- Préserver les données existantes ; prévoir une migration compatible si le format de stockage doit évoluer.
- Respecter l'accessibilité et le comportement sur les tailles d'écran concernées.
- Vérifier les comportements modifiés avec des contrôles adaptés au changement.

## Communication et restitution

- Distinguer les constats vérifiés, les recommandations et les questions ouvertes.
- Expliquer les impacts et les limites sans présenter une hypothèse comme un fait.
- Indiquer ce qui a été vérifié et ce qui reste à vérifier.
- Pendant la phase actuelle, livrer uniquement l'analyse et ce fichier ; attendre le « go » pour les modifications envisagées.
