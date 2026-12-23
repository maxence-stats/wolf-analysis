# Wolf Analysis

Tableau de bord d'analyse financière (value investing) de Wolf Academy Invest. Site statique HTML/CSS/JS, sans
framework ni compilation, avec un petit serveur local en PowerShell. L'utilisateur n'est pas développeur : lui parler
en français simple, le tutoyer.

**Ce fichier ne contient que les règles valables partout. Le détail de chaque onglet est dans `docs/` : ouvrir la
fiche du sujet AVANT de toucher au code, et seulement celle-là** (index plus bas).

## Règles absolues

### Données de l'utilisateur : zéro perte
- Ne jamais écrire, écraser, supprimer ni passer `git checkout / clean / stash` sur `data/portefeuille-ia/` et
  `data/mes-portefeuilles/` (portefeuilles, objectifs, multiples, atelier, studio, live, fiches, navigateur).
  Seule l'appli les écrit, via le serveur. Pour le live et les fiches, Claude importe par l'appli ou son API.
- Tester sur une instance jetable, jamais sur les vraies données :
  `powershell -File .claude/static-server.ps1 -Port <libre> -IaDir <tmp> -StoreDir <tmp>`
  avec des COPIES et des noms factices (`TESTCO…`), jamais un vrai nom d'entreprise.
- Le navigateur intégré est partagé avec l'utilisateur : ne jamais y effacer ni « remettre en état » ses données.
- Rien n'est supprimé pour de bon : corbeille + « ↶ Annuler ». Une disparition non déclarée dans `deleted` est refusée
  par le serveur ; ne pas contourner ce contrôle.
- Toute nouvelle rubrique localStorage contenant des données doit être ajoutée à `KEYS` (`js/stockage-fichier.js`).
- Ne pas changer le port du serveur à la main : autre port = autre origine = données du navigateur invisibles.
- Détail : `docs/donnees-sauvegardes.md`, `docs/cerveau.md`.

### Données chiffrées et vie privée
- Ne jamais ouvrir ni déchiffrer `perso.enc.json` et `fiches.enc.json`, ne jamais demander de clé, ne jamais afficher
  `wolfCoffrePc` / `wolfCoffreTel`.
- PEA, CTO, épargne et SCPI ne sortent JAMAIS en clair : ni site public, ni posts, ni shorts, ni miniatures. Seul le
  Wolf Portfolio est public. Vers le téléphone, le perso part uniquement chiffré (`docs/telephone.md`).
- Le dépôt GitHub est PUBLIC : ne rien y ajouter de personnel, ni clé, ni mot de passe.

### Données d'actions : TradingView seulement
- Cours, ratios et historiques viennent de TradingView. Jamais FMP, Yahoo, Stooq ni Google Sheet, même en secours.
- Le Google Sheet et le relais Apps Script ne servent plus à rien depuis le 2026-12-22 : ne jamais les remettre.
- Macro : séries économiques sur FRED d'abord, TradingView en secours (`docs/macro.md`).
- Licence TradingView personnelle : `data/tv-*.json` et `tv-data/raw*/` restent ignorés par git. Seules les copies
  prévues par la publication vont en ligne.
- Un chiffre manquant s'affiche comme manquant : jamais de vieux chiffre ou de chiffre faux présenté comme bon.
- Détail : `docs/donnees-tradingview.md`, `tv-data/README.md`.

### Publication
- `master` = le site en ligne (GitHub Pages). Ne pas pousser ni fusionner dans `master` sans l'accord de l'utilisateur.
- « 🌐 Publier en ligne » pousse la branche de travail ENTIÈRE sur `master` : tout commit présent part avec.
- La branche `donnees-publiques` est écrite automatiquement par le serveur : ne pas y toucher.
- Commits : seulement les fichiers du chantier, nommés un par un. Jamais `git add -A` (données et brouillons traînent).

### Valorisation
- Aucune décote ni plafond automatique sur un prix (ni « −20 % », ni 25x) : l'utilisateur met ses marges lui-même.
- Les prix justes sont les siens (Valorisation, Prix par secteur) : l'appli n'en invente pas.

## Commandes essentielles
- **Ouvrir l'appli** : raccourci Bureau « Wolf Analysis » (`Lancer Wolf Analysis.bat`), dans Chrome, jamais
  `index.html` en double-clic. Port réel : `.claude/server-port.txt` (8189 en général).
- **Prévisualiser pour Claude** : `.claude/launch.json`. Modifier `index.html` peut rouvrir un onglet `file://` périmé :
  revenir sur `http://localhost:<port>/`.
- **Après toute modification JS ou CSS** : changer le `?v=AAAAMMJJx` du fichier dans `index.html`, sinon l'utilisateur
  garde l'ancienne version.
- **Après toute modification de `.claude/static-server.ps1`** : augmenter `v` dans la réponse de `/api/ia/ping` ET dans
  `Lancer Wolf Analysis.bat` (`v.:N`), puis demander à l'utilisateur de relancer le raccourci.
- **Tests** : `tests/*.test.html`, à ouvrir via le serveur (pas de Node sur le PC).

## Règles de code
- Textes, commentaires et messages d'erreur en français ; nombres en `toLocaleString('fr-FR')` ; prix d'une action
  dans sa devise de cotation, jamais « € » en dur.
- Jamais d'échec silencieux : tout chargement a un état « en cours » et une erreur compréhensible.
- Pas de `prompt()` ni de `confirm()` : formulaire ou confirmation en deux clics dans la page.
- Tout onglet lourd passe par `deferIfHidden` (rien de dessiné tant que l'onglet est caché).
- Logos dessinés sur un canvas à exporter : chargés en CORS, sinon l'export est impossible.
- Les grands fichiers (`js/app.js` 1,3 Mo, `css/style.css` 0,5 Mo, `js/studio.js`, `js/atelier.js`) ne se lisent pas en
  entier : chercher la fonction, puis lire le passage.

## Index : si tu travailles sur X, lis…

| Sujet | Fiche |
|---|---|
| Menu de gauche, Accueil, refonte « Blocs » | `docs/cockpit.md` |
| Analyse, graphiques du cours, fiches thèse | `docs/analyse.md` |
| Valorisation, scénarios, FCF, cyclique, rachats | `docs/valorisation.md` |
| Tableau de bord MSTR / Strategy, méthode Bitcoin, mise à jour du mardi | `docs/bitcoin-mstr.md` |
| Mes portefeuilles, PEA, CTO, épargne, SCPI, taille de position | `docs/portefeuille.md` |
| Mes thèses (suivi des positions) | `docs/theses.md` |
| États des entreprises, bandeau Décision, export TradingView | `docs/pipeline.md` |
| Portefeuille IA (ChatGPT, Claude, Gemini, Grok) | `docs/portefeuille-ia.md` |
| Atelier d'analyses, import ChatGPT, écrans vidéo | `docs/atelier.md` |
| Contrat d'échange de l'Atelier (`wolf-atelier/3`) | `docs/contrat-atelier-v3.md` |
| Studio : miniatures, shorts, sommaire hebdo, parcours | `docs/studio.md` |
| Ma vidéo (fiche par vidéo), Mes pubs, écrans de pub, chapitres | `docs/pubs-videos.md` |
| Onglet 🎙 Le Live du mardi | `docs/live.md`, prompts : `docs/prompts-live-chatgpt.md` |
| Publications (posts), logo de la marque | `docs/publications.md` |
| Téléphone, site public, coffre chiffré | `docs/telephone.md` |
| Wolf Univers, classement, tier list, analyse hebdo, watchlists | `docs/screener.md` |
| Page Graphique, grille des graphiques d'une filière | `docs/graphique.md` |
| Macroéconomie | `docs/macro.md` |
| Simulateur taux et inflation | `docs/simulateur-taux.md` |
| Face à son secteur, comparaison d'entreprises, classement des familles, climat | `docs/face-secteur.md` |
| Cerveau numérique | `docs/cerveau.md` |
| Dividende, alertes, idées, revue de la semaine | `docs/autres-onglets.md` |
| Données TradingView : sources, champs, formules | `docs/donnees-tradingview.md` |
| Sauvegardes, restauration, fichiers de données | `docs/donnees-sauvegardes.md` |
| Serveur, port, raccourci | `docs/commandes.md` |
| Structure du projet, conventions de code | `docs/architecture.md` |
| Bug bizarre, cache, canvas, lenteur | `docs/pieges.md` |
| Couleurs, polices, composants | `docs/design.md` |
| Export PDF | `docs/export-pdf.md` |
| Ancien code (Sheet, FMP, Yahoo), bugs passés | `docs/historique.md` |

## Tenir cette documentation
- **150 lignes maximum ici.** Une nouveauté se note dans la fiche de son sujet, jamais dans ce fichier, sauf règle
  valable partout.
- Dans une fiche, remplacer ce qui devient faux au lieu d'empiler ; l'ancienne consigne part dans
  `docs/historique.md` avec la date et la raison.
- Un sujet = une session. Quand l'utilisateur change de sujet, lui proposer une nouvelle session.
