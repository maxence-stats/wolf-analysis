# Wolf Analysis — Contexte projet

Tableau de bord d'analyse financière (value investing) pour Wolf Academy Invest.
Site statique (HTML/CSS/JS vanilla, pas de framework, pas de backend) qui se
connecte en direct à un Google Sheet publié comme source de données.

## Comment ouvrir l'appli (IMPORTANT — ne plus ouvrir `index.html` directement)

L'utilisateur ouvrait `index.html` en double-clic (`file://`), ce qui l'exposait de façon
répétée et à répétition à des versions périmées en cache (voir "Cache navigateur
agressif" dans Pièges techniques) — `file://` n'a aucun mécanisme HTTP de cache-control,
donc aucun fix embarqué dans la page elle-même ne peut garantir un contenu frais. Fix
définitif : un raccourci Bureau **« Wolf Analysis »** (créé via PowerShell/WScript.Shell,
pointe vers `Lancer Wolf Analysis.bat` à la racine du dépôt) lance un petit serveur HTTP
local (`.claude/static-server.ps1`, port préféré 8189, démarré en arrière-plan s'il ne
tourne pas déjà — vérifié par un test de connexion TCP avant de le relancer) puis ouvre
`http://localhost:<port>/` dans **Google Chrome** (demande de l'utilisateur, 2026-11-21 : jamais Edge ; repli sur le
navigateur par défaut si Chrome est absent). Le bouton « 🌐 Publier en ligne » pousse sur `master` (`push origin HEAD:master`,
serveur v=25) : c'est `master` que GitHub Pages sert au téléphone, quelle que soit la branche de travail. Le serveur envoie
`Cache-Control: no-cache, no-store, must-revalidate` sur CHAQUE réponse : une version
périmée devient structurellement impossible tant que ce raccourci est utilisé.
**L'utilisateur doit désormais toujours utiliser ce raccourci, plus jamais `index.html`
en direct.** Si le raccourci Bureau disparaît, le recréer avec le même script
PowerShell (`WshShell.CreateShortcut`, cible = `Lancer Wolf Analysis.bat`).
**Port auto-réparant (ne plus coder un port en dur "en espérant qu'il tienne") :**
Windows exclut périodiquement certaines plages de ports (réservées dynamiquement,
notamment par Hyper-V/WSL NAT — vérifiable via `netsh interface ipv4 show
excludedportrange protocol=tcp`), ce qui a déjà rendu 3 ports fixes successifs
injoignables (8091 le 2026-09-01, 8137 le 2026-09-05, 8189 le 2026-09-06 — même
symptôme à chaque fois : le raccourci "ne fonctionne plus" car `HttpListener.Start()`
lève une exception silencieuse dans une fenêtre cachée). `static-server.ps1` tente
maintenant son port préféré (8189) puis, si le bind échoue, demande à l'OS un port
libre garanti (`TcpListener` sur le port 0) et bascule dessus automatiquement — le
port RÉELLEMENT utilisé est toujours écrit dans `.claude/server-port.txt`, relu par
`Lancer Wolf Analysis.bat` avant d'ouvrir le navigateur. Si ce bug se reproduit encore
(port 8189 à son tour exclu), **le raccourci de l'utilisateur continuera de
fonctionner tout seul** grâce à ce mécanisme, sans qu'un nouveau port soit codé en dur
par Claude. Seul `.claude/launch.json` (utilisé par l'outil de prévisualisation
navigateur de Claude, qui a besoin d'un port fixe connu à l'avance) devra être bumpé
manuellement si son port déclaré (8189) devient exclu un jour — cas rare et sans
impact pour l'utilisateur, qui passe toujours par le `.bat` auto-réparant.

## RÈGLE ABSOLUE (2026-10-27) — données d'actions = TRADINGVIEW, jamais le Google Sheet

L'utilisateur paie un abonnement TradingView et a interdit de prendre les données d'actions (cours, ratios, valorisation,
onglet Analyse...) sur le Google Sheet, jugé périmé. **Le Sheet ne sert plus que pour les transactions des portefeuilles**
(Wolf Portfolio, Perso PEA/CTO) et la macro. Le chargement de l'onglet Analyse lit `data/tv-analyse.json`
(`loadTvAnalyse()` dans `js/app.js`, appelé depuis `loadAllDataFromAppsScript()` ; `handleCsvRows()` ne sert plus à rien pour les
entreprises). Détails, sources, formules et procédure de mise à jour hebdomadaire : **`tv-data/README.md`**.
- **PLUS AUCUN FMP NULLE PART (2026-11-13)** — l'appli ne lit plus aucun fichier FMP (`fmp-symbols.json`, `ranking-summary.json`,
  `documents-*.json`, `prices-*.json`, `events-*`, `fx-*`, `bench-*`, `symbols-meta.json`, `labo-sample-ko.json`, `logos-manifest.json`) ;
  `fmpSymbols` reste vide, `fmpDisplayName(nom)` renvoie `nom` (nom gardé car appelé partout), `ensureDocumentsRealData` ne fait rien,
  la route serveur `/api/ia/refresh` (script FMP) renvoie 410. Les anciennes sections qui parlent de FMP plus bas sont HISTORIQUES.
  - **Univers élargi** (Classement, Filtres, Secteur « tout l'univers », Comparaison, Watchlist) = scanner public TradingView appelé
    depuis le navigateur (`loadRankingSummary()` → `rankingSummaryData`, mêmes noms de champs ; `tvSectorToGics()` range les 20 secteurs
    TradingView dans les 11 GICS ; `TV_COUNTRY_CODES` pour le filtre PEA) : actions US + Europe > 2 Md$, cotation principale (~2 600)
    + les entreprises suivies. Sans équivalent TradingView : CAGR 10 ans (remplacés par 5 ans), médiane P/FCF hors entreprises suivies.
    `tvUniverseRelink()` recale les noms quand `companies` est chargé. Clic sur une entreprise non suivie = fiche TradingView à la volée.
  - **Documents financiers** refaits : « Historique annuel » (séries TradingView de la fiche) + « 12 derniers mois » (snapshot en direct).
    Onglet **Revenus masqué** (TradingView ne publie pas la répartition géographique / par activité).
  - **Wolf Labo** : bougies `/api/tv/history?...&adj=1&ohlc=1` (option `--ohlc` de `tv_history.py`, serveur v=22).
  - **Portefeuille IA** : cours TradingView (ajustés des divisions), divisions déduites de l'écart cours réel / cours ajusté, change
    `FX_IDC:EUR<CCY>`, S&P `SP:SPX`, cours en direct `/api/tv/snapshot`, recherche `/api/tv/search?all=1`. Les anciens symboles du journal
    (« AIR.PA », « ADBE ») sont traduits à la lecture (`tvOf`, mémo localStorage `wolfIaTvMap`) — le fichier n'est JAMAIS réécrit.
- Les lignes TradingView portent `tvSource:true` : `applyFmpRatioOverrides()` ne les écrase jamais (`isTvCompany()`).
- **Temps réel** : à CHAQUE affichage d'une entreprise (`renderCompany` -> `tvLiveRefresh`, 1 fois/30 s/entreprise), cours et ratios
  ACTUELS sont relus sur TradingView via le serveur local, y compris pour les entreprises de la base FMP (symbole TradingView trouvé
  par recherche de nom puis mémorisé dans `localStorage wolfTvSymbolMap`) ; prix juste/cible/écart recalculés avec la médiane P/FCF de la fiche.
- **Valorisation par multiples (2026-11-07)** : dans l'onglet **VALORISATION** (PAS Analyse — l'utilisateur l'a exigé),
  boutons « Valoriser avec l'EV/EBITDA » / « … le P/B » à côté de FCF/OCF/PER. **EV/EBITDA (refait le 2026-11-08, méthode de
  l'utilisateur)** : base = EBITDA 12 MOIS par action (plus la moyenne 5 ans, qui sous-estimait la projection) ; valeur actuelle =
  EBITDA/action × multiple − dette nette/action ; 5 ans = EBITDA×(1+CAGR)^5 × multiple − dette nette FUTURE/action (champ par
  scénario, vide = dette actuelle, sauvée dans l'objectif) ; cartes : prix théorique actuel / 5 ans / potentiel total / rendement
  annualisé (pas de « −20 % »). Moteur unique `VALO_MULTIPLES.evEbitdaScenario` (computeScenario y délègue quand on lui passe
  `{actuelle, future}` via `evDetteArg()`). Calculatrice (EV/EBITDA + calcul libre) sous les scénarios.
  **EV/EBITDA historique** : saisi année par année (plage libre, relevé dans l'appli TradingView car ni l'EV ni la trésorerie
  historiques ne sont dans le scanner public), stocké dans `data/mes-portefeuilles/multiples.json` (serveur). Moyennes 5/10/15/20 ans ;
  scénarios par défaut : pessimiste = plus basse des moyennes, réaliste = MÉDIANE DES MOYENNES (pas la médiane des années, qui
  peut tomber sous le pessimiste quand le multiple monte), optimiste = plus haute (`evHistoryStats`). EBITDA/action = EBITDA 12 mois
  TradingView ÷ actions (vérifié Schneider : 9 311 M€ / 588,8 M = 15,81 €, identique au connecteur TradingView).
  **EV/EBITDA actuel (TTM)** = champ scanner `enterprise_value_ebitda_current` (EV du jour ÷ EBITDA 12 mois, identique à l'appli
  TradingView : Schneider 16,27x) — PAS `enterprise_value_ebitda_ttm` (16,00x, mélange deux taux de change), gardé en repli.
  Affiché dans la tuile du résumé, dans le tableau historique (écart vs réaliste) et en bouton « Actuel » des scénarios. Ping v=10. P/B : projette l'actif
  net par action (`multiplesValoInputs()`, `renderMultiplesSummaryTiles()`, `renderMultiplesHistory()` dans app.js ;
  moteur pur `js/valo-multiples.js`, tests `tests/valo-multiples.test.html` à ouvrir via le serveur). Données TradingView
  EN DIRECT uniquement (jamais FMP) via `/api/tv/snapshot` (`row.tvMultiples`).
  **FCF normalisé (2026-11-11, méthode FCF)** : bloc `#voFcfNorm` sous l'historique (`renderFcfNorm`) : FCF par action de chaque
  exercice relevé sur TradingView (`loadFcfTv` : free_cash_flow_fy_h × BPA ÷ résultat net, 20 ans), corrections de l'utilisateur
  (en or) gardées SEULES dans multiples.json clé `fcf[nom].years` (enregistrement automatique), médiane / médiane 10 ans / moyennes
  5-20 ans (années négatives comprises, `VALO_MULTIPLES.fcfNormStats`), « Utiliser » = `applyFcfOverride` sur les 3 scénarios.
  **« 🎯 Envoyer dans Prix par secteur » (2026-11-11)** : bouton à côté de « Enregistrer cet objectif » ; `PRIX_UI.upsertFromValo`
  met à jour la fiche de l'entreprise (ou la crée, secteur repris de l'onglet Analyse) avec la base actuelle (FCF/OCF/BPA/EBITDA/
  actif net par action, y compris FCF normalisé ou corrigé), multiples et croissances des 3 scénarios, dette nette/action pour
  l'EV/EBITDA. L'ancienne valorisation va dans `it.history` (30), bouton 🕘 sur la ligne. Il n'existe PAS d'« EBITDA normalisé »
  (l'EV/EBITDA prend l'EBITDA 12 mois par action, corrigeable à la main ; seul l'EV/EBITDA historique se saisit par année). Le multiple MOYEN historique n'existe pas
  en série dans le scanner public : l'utilisateur le relève dans l'appli TradingView et le colle dans la 4e tuile (un
  nombre ou la liste des valeurs annuelles, moyenne automatique), localStorage `wolfMultiplesHisto` ; à défaut, multiple
  actuel. Seul un objectif enregistré avec la MÊME méthode est rechargé en EV/EBITDA ou P/B. **Devise vérifiée** : les séries `_fy_h` sont DÉJÀ
  dans la devise de cotation (livres, pas pence : ×100 pour GBX), les champs `_ttm/_fq` en devise « fondamentale »
  (convertis par `TV_MONEY_FIELDS`). Le scanner n'a PAS d'historique des fonds propres, de la trésorerie ni des multiples.
- Entreprise hors liste : suggestions et ratios actuels via le serveur local (`/api/tv/search`, `/api/tv/snapshot`, ping v=7),
  fiche mise en cache (`localStorage wolfTvOnDemand`). **Après modif de `static-server.ps1` l'utilisateur relance le raccourci.**
- Données TradingView git-ignorées (`data/tv-*.json`, `tv-data/raw*/`) : licence personnelle, dépôt public.

## Structure du projet

```
wolf-analysis/
├── index.html      # Structure de la page, contenu des 6 onglets (Analyse / Secteur /
│                   # Valorisation / Classement / Watchlist / Cerveau)
├── css/
│   └── style.css    # Design system complet (tokens, layout, composants)
├── js/
│   └── app.js        # Chargement des données, rendu, graphiques, interactions
└── data/
    ├── objectifs.json  # Socle des objectifs de valorisation (onglet Valorisation)
    ├── watchlist.json  # Socle des 4 listes de suivi (onglet Watchlist)
    └── cerveau.json    # Socle des chaînes de valeur + fiches entités (onglet Cerveau)
```
Les 3 fichiers `data/*.json` valent `{}` par défaut et sont mis à jour par Claude (commit
+ push) quand l'utilisateur exporte depuis le site et transmet le fichier en conversation —
voir "Conventions de code" pour le pattern général de persistance sans backend.

Le HTML référence les fichiers externes via :
```html
<link rel="stylesheet" href="css/style.css">
<script src="js/app.js"></script>
```

Dépendances CDN (chargées directement dans `index.html` / dynamiquement par `app.js`, pas de npm) :
- **Chart.js 4.4.4** — chargé dynamiquement avec repli sur 3 CDN (cdnjs → jsdelivr → unpkg), voir section "Pièges techniques"
- **PapaParse 5.4.1** (cdnjs) — parsing CSV
- **Widget TradingView** (`embed-widget-advanced-chart.js`, injecté dynamiquement) —
  cours de bourse sur l'onglet Analyse, voir "Cours de bourse"
- **Google Fonts** : Space Grotesk (titres/marque), Plus Jakarta Sans (corps, chiffres,
  labels — voir "Design system", remplace Inter + JetBrains Mono depuis la 2e passe DA)

Aucun framework, aucun bundler, aucun `npm install` requis. Le site s'ouvre tel quel
dans un navigateur, ou se déploie sur n'importe quel hébergement statique.

## Source de données — Google Sheet

- **Fichier** : Google Sheet de l'utilisateur, ID réel `1V4NaDx7PvnJkPMtddGgW23Hjn0jon1g0UjoC4o6FchM`
- **Onglet** : "DATA BASE 20 ans", `gid = 1880505297`
- **Publication** : le fichier doit être publié sur le web (`Fichier → Partager → Publier sur le web`,
  onglet précis, format CSV) — sans ça, les deux méthodes de chargement échouent.
- **Structure** : toutes les entreprises sont empilées dans le même onglet (une ligne par
  année et par entreprise), identifiées par la colonne `NOM` (A). Le JS regroupe les lignes
  par entreprise et les trie par année croissante.
- **Mapping des colonnes** (0-indexé, A=0) — objet `COL` dans `app.js` :

| Champ | Colonne | Index |
|---|---|---|
| nom | A | 0 |
| annee | B | 1 |
| lienImage (logo) | C | 2 |
| ticker | D | 3 |
| secteur | E | 4 |
| sousSecteur | F | 5 |
| prixActuel | H | 7 |
| prixJuste | I | 8 |
| prixCible | J | 9 |
| ecartValeur (juste vs cible) | K | 10 |
| pFcf | N | 13 |
| dividende | U | 20 |
| rendementDiv | V | 21 |
| cagrDiv5 | W | 22 |
| cagrDiv10 | X | 23 |
| cagrDiv20 | Y | 24 |
| payoutRatio | AA | 26 |
| fcfpeg | AJ | 35 |
| fcfParAction | AM | 38 |
| cagrFcf5 | AN | 39 |
| cagrFcf10 | AO | 40 |
| cagrFcf20 | AP | 41 |
| medianePFCF | AQ | 42 |
| ca | AS | 44 |
| cagrCA5 | AT | 45 |
| cagrCA10 | AU | 46 |
| cagrCA20 | AV | 47 |
| margeOp | AW | 48 |
| roic | AX | 49 |
| cash | BA | 52 |
| cashInvesti | BB | 53 |
| actions (nb en circulation) | BC | 54 |
| cagrActions | BD | 55 |
| detteOCF (dette nette / OCF) | BG | 58 |
| medianePFCF20 (médiane P/FCF, 20 ans) | BH | 59 |

**IMPORTANT** : `ecartValeur` (colonne K) = `(Prix Juste / Prix Cible) - 1`, PAS l'écart
entre prix actuel et prix juste. C'est un écart méthodologique (marge de sécurité entre
juste valeur et prix cible d'achat), confirmé par l'utilisateur.

## Chargement des données — architecture (leçons apprises, ne pas régresser)

Deux méthodes tentées **en parallèle** (pas séquentiellement — bug corrigé en prod) :

1. **`fetch()` sur le CSV publié** : `https://docs.google.com/spreadsheets/d/e/{PUBLISHED_ID}/pub?gid={GID}&single=true&output=csv`
   — méthode standard, fonctionne une fois le site hébergé sur un vrai domaine.
2. **Balise `<script>` JSONP sur l'endpoint gviz** : `https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:json&gid={GID}&headers=1`
   — contourne les restrictions CORS que Chrome applique aux requêtes `fetch()` depuis un
   fichier ouvert en `file://` local (cas de test en local avant hébergement).

Un flag partagé `loadSettled` empêche les deux méthodes de se marcher dessus ; un
`setTimeout` de secours (9s) affiche un message d'erreur explicite si aucune des deux
n'a abouti. **Ne pas revenir à un chargement séquentiel** (bug déjà rencontré : la 2e
méthode n'était jamais tentée si la 1re restait bloquée indéfiniment).

`PUBLISHED_ID` (pour la méthode CSV) et `SHEET_ID` (pour gviz) sont deux identifiants
différents du même fichier — les deux sont codés en dur en haut de `app.js`.

## Pièges techniques déjà rencontrés (ne pas reproduire)

1. **Chart.js chargé statiquement dans `<head>` = point de défaillance unique.**
   Un bloqueur de pub/extension navigateur peut bloquer `cdnjs.cloudflare.com`, et si
   `Chart.defaults...` s'exécute en top-level avant que la lib soit chargée, ça plante
   silencieusement TOUT le script (y compris le chargement des données), sans aucune
   erreur visible → écran de chargement infini. Fix en place : `ensureChartJs()` charge
   dynamiquement Chart.js avec repli sur 3 CDN, et `loadData()` n'est appelé qu'après
   confirmation du chargement.
2. **`file://` vs requêtes réseau.** Ouvrir le fichier en local (double-clic) restreint
   fortement `fetch()` cross-origin dans Chrome (peut hang indéfiniment sans jamais
   résoudre/rejeter, y compris avec `AbortController`). D'où la double méthode ci-dessus.
   Une fois le site vraiment hébergé (http/https), `fetch()` seul suffira, mais garder le
   repli gviz ne coûte rien et sécurise les tests locaux.
3. **Cours de bourse via fetch Yahoo Finance/Stooq.** Solution active (voir "Cours de
   bourse" plus bas) — a brièvement été remplacée par un widget TradingView, revenue en
   arrière suite à une limitation de données bloquante (voir point 8). **Yahoo Finance
   sous-échantillonne silencieusement `range=max`** — même avec `interval=1d`, l'API
   renvoie sans prévenir des points mensuels sur un très long historique. Fix en place :
   timestamps explicites `period1`/`period2` (jamais `range=`) + rééchantillonnage manuel
   côté client (`resampleWeekly()`).
4. **Cache navigateur agressif sur `<script src="js/app.js">`/`<link href="css/style.css">`.**
   Le navigateur de l'utilisateur (pas seulement en `file://` — vu aussi sur un vrai
   hébergement/serveur) peut continuer à servir une version en cache de `app.js`/
   `style.css` après une mise à jour, même après un rechargement normal (F5, re-navigation,
   nouvel onglet) — seul un hard refresh (Ctrl+Shift+R) ou un `fetch()` direct de l'URL
   renvoie le contenu à jour. Symptôme trompeur : l'utilisateur rapporte qu'une fonctionnalité
   "ne marche pas"/"n'est pas à jour" alors que le code est correct et fonctionne dans un
   test frais — vécu à répétition (Classement vide, Comparaison muette, Analyse encore sur
   Sheet, Documents financiers manquants, toggle bougie/courbe absent : les 5 étaient déjà
   corrigés, juste jamais vus par l'utilisateur à cause du cache). **Fix permanent en place,
   ne pas revenir à un cache-bust temporaire retiré avant commit** : `index.html` référence
   `js/app.js?v=AAAAMMJJx` et `css/style.css?v=AAAAMMJJx` avec une chaîne de version
   littérale. **Règle impérative : à CHAQUE commit qui touche `js/app.js` OU
   `css/style.css`, incrémenter cette chaîne de version dans `index.html` (les deux tags)**
   — sinon le fix ne sert à rien, le navigateur continuera de recycler l'ancienne URL. Le
   serveur de test local (`.claude/static-server.ps1`) envoie aussi `Cache-Control:
   no-cache, no-store, must-revalidate` sur toute réponse, en complément (n'aide que les
   tests via ce serveur, pas l'hébergement réel de l'utilisateur — d'où le paramètre `?v=`
   qui, lui, fonctionne partout).
5. **Cascade CSS et ordre des règles.** Une classe utilitaire réutilisant un sélecteur
   générique déjà stylé plus loin dans le fichier (ex. `.objectifs-export` combinée à
   `.zoom-btn`, qui fixe `width:26px` bien après dans `style.css`) peut se faire écraser
   silencieusement : à spécificité égale, c'est la règle déclarée en dernier dans le
   fichier qui gagne, pas l'ordre des classes dans l'attribut `class`. Vu en pratique sur
   le bouton « Exporter » de l'onglet Valorisation (resté coincé à 26px de large). Fix :
   composer un sélecteur plus spécifique (`.objectifs-actions .objectifs-export`) plutôt
   que de compter sur l'ordre d'apparition dans le fichier.
6. **Accentuation incohérente dans les colonnes texte du Sheet.** La colonne `secteur`
   est saisie à la main, donc pas garantie cohérente : "Materiaux" (Air Liquide) vs
   "Matériaux" (Verallia) selon la ligne, alors que c'est censé être le même secteur.
   `normalizeSector()` comparait des mots-clés sans accent contre du texte parfois
   accentué → certaines entreprises finissaient dans "Autre / non classé" au lieu de leur
   vrai secteur. Fix : `stripAccents()` (normalisation Unicode NFD + suppression des
   diacritiques) appliquée des deux côtés de la comparaison avant `includes()`. **Tout
   nouveau matching de texte libre venant du Sheet devrait passer par `stripAccents()`**
   plutôt que supposer une saisie homogène.
7. **`window.prompt()`/`confirm()` ne sont pas fiables pour un flux critique.** Dans
   certains contextes navigateur (fenêtres sans chrome, PWA, extensions de sécurité,
   environnements automatisés/CDP), `prompt()` **lève une exception** au lieu de
   retourner `null` — un clic qui l'appelle plante silencieusement (rien ne se passe côté
   utilisateur, aucune erreur visible sans ouvrir la console). Vu sur le bouton
   « + Nouvelle chaîne de valeur » du Cerveau numérique (deux `prompt()` en cascade) :
   l'utilisateur ne pouvait ni créer de chaîne ni, par conséquent, progresser dans la
   navigation. **Ne plus utiliser `prompt()`/`confirm()` pour des flux applicatifs** —
   préférer un petit formulaire en ligne ou une modale custom (voir `cerveauNewChain`
   dans `app.js` pour le pattern retenu : formulaire inline avec boutons Créer/Annuler).
8. *(historique, essai abandonné)* **Le widget TradingView "Advanced Chart" (embed
   public/anonyme) ne dessert pas les données Euronext Paris**, même pour des symboles
   pourtant valides et retrouvés par sa propre recherche de symbole (`EURONEXT:TTE`,
   `EURONEXT:AI` confirmés inexistants pour le widget alors qu'ils existent bien sur
   tradingview.com et dans sa recherche interne). Message renvoyé par le widget :
   *« Ce symbole n'existe pas »* + notification *« Symbole disponible uniquement sur
   TradingView »* — un message de restriction de licence de données, pas une erreur de
   mapping. Confirmé **indépendamment de l'hébergement** (reproduit à la fois en `file://`
   et servi en HTTP réel sur `localhost`, donc pas lié au problème `page-uri`/référent).
   `NASDAQ:MSFT` fonctionne sans erreur dans le même widget — la restriction semble
   spécifique aux bourses non-américaines. **Un compte TradingView (même Pro) ne change
   rien** : ce widget d'embed n'a aucun mécanisme d'authentification dans sa configuration
   (pas de champ identifiants) et ne partage pas la session du site principal
   tradingview.com — impossible à résoudre côté utilisateur. Comme la majorité du
   portefeuille est européenne, **décision prise avec l'utilisateur : retour au fetch
   Yahoo Finance/Stooq** (point 3 ci-dessus), qui couvre toutes les bourses du
   portefeuille. Ne pas réintroduire le widget TradingView pour le cours de bourse
   principal sans un moyen de contourner cette limitation de données.
9. **Deux chargements gviz simultanés se marchent dessus.** L'API Google Visualization
   utilise par défaut un point d'entrée global unique (`google.visualization.Query.
   setResponse`) — si un deuxième `<script>` gviz (ex. Portfolio) réassigne ce handler
   pendant qu'un premier chargement (ex. données principales) est encore en vol, la
   réponse du premier finit traitée par le mauvais code (constaté : données du
   portefeuille polluées par celles de "DATA BASE 20 ans"). Fix : passer un
   `responseHandler` dédié dans l'URL (`tqx=out:json;responseHandler:NOM_FONCTION`)
   pour chaque source gviz supplémentaire, jamais réutiliser le handler par défaut
   dès qu'il y a plus d'une source de données gviz sur la page.
10. **Ne jamais coder en dur un numéro de ligne pour parser un onglet Google Sheet en
    mise en page "tableau de bord"** (plusieurs blocs de données avec leurs propres
    lignes de titre/espacement, contrairement à une simple table plate comme
    "DATA BASE 20 ans"). Vu sur l'onglet "Wolf portefeuille" (voir "Onglet
    Portfolio") : le bloc actifs, le bloc résumé et le bloc mensuel partagent la même
    ligne d'en-tête mais démarrent leurs données à des lignes différentes — et **CSV
    et gviz ne renvoient même pas les mêmes lignes vides pour le même fichier** (gviz
    compresse certains blancs, CSV les garde). Un index codé en dur (`i === 1`, etc.)
    peut sembler fonctionner sur un premier test puis renvoyer n'importe quoi en
    pratique. Toujours parser par **reconnaissance de contenu** (ignorer les libellés
    d'en-tête connus, chercher la première valeur qui parse comme un nombre) plutôt
    que par position.
11. **Ne jamais faire confiance à une description verbale de la mise en page d'un
    Sheet — toujours lire le CSV publié directement avant d'écrire le parsing.**
    L'utilisateur avait décrit l'onglet historique de prix comme « colonne A = toutes
    les dates, colonnes B/D/F/H = clôtures ». En lisant le CSV réel (`curl` sur l'URL
    publiée), la structure était différente : chaque entreprise a sa **propre** paire
    [colonne date, colonne clôture], sans axe de dates partagé — les historiques
    démarrent à des dates différentes selon l'entreprise (Ferrari en 2016, TotalEnergies
    en 2006), donc utiliser la colonne A comme axe commun aurait décalé les prix des
    entreprises à historique plus court de plusieurs années. Coder le parsing sur la
    description verbale sans vérifier aurait produit des graphiques silencieusement
    faux (pas d'erreur, juste des données mal alignées) — un bug bien plus difficile à
    repérer qu'un crash. Vérifier la structure réelle avant d'écrire le code de
    parsing est plus rapide que de découvrir le problème après coup.
12. **`destroyCharts()` vide `chartInstances` en bloc (`chartInstances = {}`), donc
    l'ordre d'appel compte pour tout graphique créé de façon synchrone.** Avant
    l'ajout de la source de prix Sheet (synchrone), `loadStockChart()` était toujours
    asynchrone (attente d'un fetch Yahoo/Stooq) et se terminait donc forcément
    **après** `destroyCharts()` dans `renderCompany()` — l'ordre d'appel dans le code
    source n'avait jamais d'importance en pratique. Rendre le chemin Sheet synchrone
    (pas d'attente réseau) a révélé le bug : le graphique boursier se créait, puis
    `destroyCharts()` (appelé juste après dans `renderCompany()`) l'effaçait
    silencieusement sans rien recréer à la place — `stockFull` restait correctement
    peuplé, mais `chartInstances.stock` disparaissait. Fix : `loadStockChart()` est
    maintenant appelé **après** `destroyCharts()` dans `renderCompany()`. Piège à
    surveiller pour tout futur chemin de chargement qui deviendrait synchrone.
13. **Un `<canvas>` Chart.js qui a dessiné une image cross-origin sans `crossOrigin`
    devient "tainté" : `canvas.toDataURL()` lève `SecurityError`, capture impossible.**
    Rencontré en implémentant l'export PDF du donut Portfolio : ses logos de position
    sont dessinés volontairement **sans** `crossOrigin='anonymous'` (voir point sur
    `portfolioImageCache` plus bas — l'exiger casserait le chargement de tout logo dont
    l'hébergeur ne renvoie pas d'en-tête CORS, ex. Air Liquide), ce qui rend ce canvas
    précis illisible en pixels. Pas de contournement possible sur ce canvas-là sans
    réintroduire le bug Air Liquide. Fix : pour l'export PDF uniquement,
    `buildPortfolioExportChartImg()` reconstruit un graphique **jetable hors-écran**,
    sans les logos de POSITION custom (juste les segments + légende Chart.js standard)
    — mais **avec le logo Wolf au centre** : contrairement aux logos de position
    (CORS non garanti selon l'hébergeur de chaque entreprise), le logo Wolf est
    hébergé sur postimg.cc qui envoie bien `Access-Control-Allow-Origin` (vérifié),
    donc le charger avec `crossOrigin='anonymous'` sur CE canvas jetable ne le tainte
    pas. Le donut affiché à l'écran n'est pas touché. Les 3 graphiques camembert de
    l'Analyse développée n'ont pas ce problème (aucune image externe dessinée dessus),
    `chartCanvasToImgHtml()` marche directement sur leur canvas réel.
14. **Toujours lire le CSV réel d'un nouvel onglet Sheet colonne par colonne avant de
    coder le mapping — même quand l'utilisateur donne des lettres de colonne précises.**
    Pour le graphique "Cycle de Marché", l'utilisateur avait indiqué la colonne K pour
    le ratio Technologie ; en inspectant le CSV réel, K contenait en fait `XLK/100`
    (le prix brut de l'ETF, pas un ratio) — la vraie colonne "vs S&P 500" nommée
    `Technologie` était O, exactement le même schéma que les colonnes Santé/Finance/
    Industrie que l'utilisateur avait lui-même correctement identifiées par leur nom de
    secteur (pas par calcul). Confirmé en comparant les valeurs (`O ≈ K/N` sur
    plusieurs lignes). Un mapping non vérifié aurait donné un graphique silencieusement
    faux (pas d'erreur, juste une mauvaise colonne) — même famille de piège que le
    point 11, mais ici l'erreur venait de la dictée de l'utilisateur, pas d'une
    supposition de Claude : vérifier reste la bonne pratique par défaut, quelle que
    soit la source de l'information sur la structure d'un Sheet.

15. **Démarrage lent (corrigé le 2026-11-15) : ne jamais dessiner un onglet caché au démarrage.** Le serveur local
    (`static-server.ps1`) traite UNE demande à la fois (`GetContext()` en boucle) : chaque appel TradingView (snapshot,
    `tv_history.py`) met en file tout le reste, même `app.js`. Et des `<img>` dans un onglet `display:none` sont quand même
    téléchargées : l'onglet Filtres sans filtre affichait les ~2 600 logos de l'univers TradingView à chaque démarrage
    (mesuré : 2 797 images, 183+ requêtes TradingView en 15 s ; après : 15 images, 2 requêtes, tableau de bord 0,9 s au lieu
    de 1,6 s). En place : `deferIfHidden(elId, fn)` en tête de `renderScreenerGrid / renderSectorView / renderTierList /
    renderWatchlist / renderClassement` (rendu fait par `switchPage` à l'ouverture) ; univers TradingView chargé 1,5 s APRÈS
    le premier affichage ; plus de relecture de toutes les fiches à la demande au démarrage ; `loadTvWeeklyPrices` mémorisé
    10 min. **Tout nouvel onglet lourd doit utiliser `deferIfHidden`.** EXCEPTION voulue par l'utilisateur : **Mes portefeuilles
    est préchargé** 0,8 s après le premier affichage (`MP_UI.preload()` : fichier + cours de tous les titres, une seule lecture
    en vol partagée avec `onShow`) — mesuré : onglet affiché en 0,02 s au lieu de ~8 s (cours après ~14 s) auparavant.

## Design system

Thème sombre inspiré de Finary (captures fournies par l'utilisateur : page marketing +
mockup de tableau de bord/téléphone), mais adapté à un site dense en données (9 graphiques
+ 8 cartes de ratios sur un seul écran, contre les écrans aérés de Finary).

**Historique de la DA — ne pas régresser vers la v1.** Une première passe (dégradés
discrets ~10% d'opacité, cartes bordées + ombre marquée, typo restée en JetBrains Mono)
a été jugée **insuffisante** par l'utilisateur (« on n'y est pas du tout »), pas de
demi-mesure. Décisions explicites prises pour la v2 (à ne pas re-discuter sans raison) :
- Typo des chiffres/labels **changée** vers une police ronde (pas gardée en monospace,
  malgré l'identité "terminal" documentée à l'origine — l'utilisateur a tranché en faveur
  de Finary).
- Fond dégradé **beaucoup plus marqué/saturé** (pas discret).
- Cartes **aplaties** (quasi sans bordure), pas bordées+ombrées comme avant.
- Densité de l'information **inchangée** (juste un nouvel habillage visuel, pas un
  espacement à la Finary qui ajouterait du défilement).

**Couleurs** (`:root` dans `style.css`) :
- `--bg: #0D1013` (fond, pas noir pur)
- `--panel: #151A1F`, `--panel-2: #1B2128` (cartes)
- `--hair: #262E36` (bordures structurelles restantes : nav, inputs, petites puces —
  **plus utilisée pour les grandes cartes**, voir `--card-border`)
- `--text: #E9EBEE`, `--text-dim: #8B93A0`, `--text-faint: #5C6470`
- `--gold: #D9A441` (accent principal — dividendes, énergie, signal), `--gold-2: #F0C877`
  (variante claire, utilisée dans les dégradés des boutons)
- `--blue: #4A9FE0` (accent secondaire — séries de données des graphiques, voir "Palette
  graphiques" ci-dessous)
- `--violet: #8B7FE8` (accent décoratif — désormais la couleur **dominante** du dégradé
  de fond, en haut à droite, gros blob saturé façon Finary ; jamais utilisé pour du
  sens/de la donnée)
- `--green: #4FD1A5` (positif/sous-valorisé) — `--red: #E5636B` (négatif/survalorisé)
- `--card-bg` : dégradé `panel-2 → panel`, appliqué sur toutes les grandes cartes (header,
  gauge, ratio-card, chart-card, sector-box, scenario-card, objectifs-card, zoom-panel,
  écrans loading/error)
- `--card-border` : `1px solid rgba(255,255,255,0.05)` — quasi invisible, remplace
  `1px solid var(--hair)` sur les grandes cartes (style Finary "plat", séparation par le
  ton du fond plutôt que par un trait visible). Les petits éléments (puces `.tag`,
  `.chart-badge`, boutons `.zoom-btn`/`.range-buttons button`, `.search-input`) gardent
  `var(--hair)`, ils ont besoin de se détacher visuellement à cette taille.
- `--shadow-card` : très légère (`0 1px 2px rgba(0,0,0,0.25)`) à l'état statique —
  `--shadow-card-hover` : plus prononcée, seulement au survol (`ratio-card`, `chart-card`)

**Fond de page** — dégradé volontairement voyant (pas un accent discret) :
```css
background:
  radial-gradient(1500px 950px at 80% -12%, rgba(139,127,232,0.38), transparent 62%),
  radial-gradient(1100px 750px at 8% -4%, rgba(74,159,224,0.22), transparent 58%),
  radial-gradient(1000px 600px at 55% 105%, rgba(217,164,65,0.10), transparent 60%),
  var(--bg);
```
Violet dominant en haut à droite, bleu en haut à gauche, touche d'or en bas — à ajuster
en intensité si retour utilisateur, mais **ne pas revenir à des opacités ~0.07-0.10**
(c'était la v1, explicitement rejetée).

**Typographie** :
- `Space Grotesk` (700/600) — titres/marque uniquement (`--font-display`)
- `Plus Jakarta Sans` — **tout le reste** : corps de texte, chiffres, labels, badges
  (`--font-body` et `--font-mono` pointent tous les deux vers cette police ; les deux
  variables sont conservées pour ne pas casser les usages existants dans `style.css`,
  mais elles sont désormais identiques). Remplace Inter + JetBrains Mono. Chart.js
  (`Chart.defaults.font.family`) et le texte SVG de la jauge (`drawGauge()`) suivent le
  même changement — **si on ajoute un nouveau texte dessiné en Canvas/SVG, utiliser
  `'Plus Jakarta Sans', sans-serif'`, pas `JetBrains Mono`**.

**Composants clés** :
- Barre de marque : logo Wolf Analysis (ombre douce dorée) + titre **en blanc uni**
  (`var(--text)`, pas de dégradé — testé en dégradé or puis explicitement retiré,
  « c'est moche »). Pas de sous-titre sous le titre (l'ancien « Onglet Analyse » a été
  retiré, redondant avec les onglets juste en dessous) — **ne pas réintroduire `.brand-sub`**.
- Barre de recherche avec autocomplétion (remplace une ancienne liste d'onglets par
  entreprise, retirée car pas scalable avec beaucoup d'entreprises)
- Jauge de valorisation (SVG généré en JS) : positionne Prix Cible / Prix Juste / Prix
  Actuel sur une échelle colorée (zones vert/or/rouge) ; le badge de verdict a une légère
  lueur colorée assortie
- Cartes de ratios clés (grille 4 colonnes desktop, 2 mobile), plates (voir `--card-border`)
- Cartes de graphiques (Chart.js) : grille 3 colonnes desktop, bouton zoom (modale) sur
  chacune, badges CAGR sur 4 d'entre elles (lueur assortie pos/neg)
- Quadrillage des graphiques : **vertical retiré, seul l'horizontal conservé** (demande
  explicite, `grid:{display:false}` sur l'axe X, `baseGrid` conservé sur l'axe Y)
- Boutons principaux (Mettre à jour, plage temporelle active) : dégradé or + ombre-lueur
  au survol, au lieu d'un aplat uni
- Modale de zoom : fond flouté (`backdrop-filter:blur`) derrière le panneau, pour un effet
  "verre" plus premium qu'un simple overlay sombre. Pied de modale (`.zoom-footer`) aligné
  **à droite**, logo agrandi à 28px (au lieu de 16px centré comme au départ) — demande
  explicite pour renforcer l'image de marque sur les graphiques agrandis/partagés.
  Panneau agrandi (`min(1400px,96vw)`, `94vh`) suite à un retour utilisateur ("trop
  petit"). Sélecteur de plage 5/10/20/Max (`#zoomRangeRow`) + CAGR (`#zoomCagrRow`) sur
  les 8 graphiques historiques, voir `openZoom()`/`sliceChartConfigByYears()` dans app.js.
- Cartes de scénario (onglet Valorisation) : plates comme les autres cartes, mais
  **gardent** une bordure supérieure colorée de 3px par sémantique (vert Optimiste / bleu
  Réaliste / rouge Pessimiste, réutilisant `--green`/`--blue`/`--red` existants) — c'est
  un marqueur sémantique volontaire, pas une "bordure" au sens Finary à retirer. Sliders
  natifs `<input type=range>` stylés au thème.

## Fonctionnalités — état actuel

### Onglet Analyse (fait, fonctionnel)
- **Refonte v3 (2026-11-13, maquette « Analyse v3 » de https://claude.ai/artifact/PFPaha6LoET5dQJABiD8j9)** : `js/analyse-v3.js`
  (`ANALYSE_V3.render(nom)`, appelé par `renderCompany`), CSS `.av3-*` en fin de style.css. Sous les ratios, deux graphiques séparés :
  « Cours & régression linéaire » (clôtures hebdo TradingView `loadTvWeeklyPrices` + cours en direct, régression calculée sur la
  période affichée, ±1σ ±2σ, position en σ, moy. 200/30 sem. en option, 1a→Max, 10a par défaut) et « Valorisation » (scénarios SAISIS
  dans Prix par secteur via `PRIX_UI.pubItems()`, repli sur le prix juste de la fiche avec un avertissement ; dégradé rouge→jaune→vert ;
  verdict ±15 % comme le short Valorisation). La jauge est MASQUÉE (remplacée, code gardé pour exports). Graphiques historiques :
  traits fins + survol multi-séries (`thinHistoricalConfig`), 3 par ligne. Réglages : localStorage `wolfAnalyseV3` (confort).
- **Plus aucun FMP dans l'onglet Analyse (2026-11-13)** : cours de bourse = clôtures hebdo TradingView seules (chandeliers FMP +
  Yahoo et replis Sheet/Yahoo/Stooq retirés, `loadStockChartCandle` inactif), sans régression par défaut (bouton retiré, la
  régression est dans « Cours & régression » qui a MM200 / MM100 / MM50) ; historique sans `mergeTvWithFmpHistory` ; recherche
  limitée aux fiches TradingView + recherche TradingView (plus la base FMP élargie). Cartes changées faute d'historique public
  TradingView : « Marges brute, EBITDA & nette » (+ ROIC et marge op. ACTUELS en badges), « BPA », « P/FCF vs PER »,
  « Dette / EBITDA », « EBITDA & résultat net ». Traits 2,25 px / barres larges, et nettement plus épais en grand (`renderZoomChart`).
  Plus de FMP nulle part depuis le 2026-11-13 (voir la RÈGLE ABSOLUE en tête).
- Header entreprise (logo, nom, ticker, secteur/sous-secteur, prix actuel)
- Jauge de valorisation + verdict (Survalorisée / Équitable / Zone d'achat)
- 8 ratios clés (prix juste, prix cible, écart, rendement dividende, rendement estimé
  5 ans, FCFPEG, médiane P/FCF, payout ratio). FCFPEG en couleur : vert si < 1, orange
  si 1–1,10, rouge si > 1,10 (classe `.warn` = `--gold`, ajoutée pour ce cas).
- Alerte de prix par seuil, programmable sous le prix actuel (voir "Onglet Alertes")
- Graphique cours de bourse hebdomadaire + moyenne mobile 200 semaines + sélecteur de
  plage (1a/2a/3a/5a/10a/20a/Max) — Yahoo Finance en source principale, repli automatique
  sur Stooq (voir "Cours de bourse" ci-dessous)
- 8 graphiques historiques : Dividende (barres) + Payout ratio (courbe), CA (courbe),
  Marge op.+ROIC (courbes), FCF/action (barres), P/FCF (barres) + Médiane P/FCF (courbe),
  Actions en circulation (courbe), Dette/OCF (barres), Trésorerie+investissements (barres)
- Badges CAGR sur 4 graphiques (Div 10a, CA 10a, FCF 10a, Actions 20a)
- Zoom modal réutilisable sur les 9 graphiques (dont le cours de bourse), avec mention
  "Données fournies par Wolf Analysis" + logo en pied de modale (branding)
- Recherche d'entreprise avec autocomplétion

### Tableaux de bord sur mesure — MSTR (fait, 2026-12-05)
Sous-onglet « 📟 Tableau de bord » d'Analyse (`#pageTableauBord`, `js/tableau-de-bord.js` = `window.TDB`, CSS `.tdb-*`), bouton visible
SEULEMENT si l'entreprise affichée a un tableau de bord (registre `DASHBOARDS`, détection par symbole TradingView ; `TDB.onCompany` appelé
par `renderCompany`). Premier : Strategy (on tape MSTR → fiche TradingView NASDAQ:MSTR). Choix de l'utilisateur : « la vraie NAV, pas de
trucs bizarres » → **NAV nette = BTC × prix + trésorerie − dette convertible − préférentielles (nominal, STRE en € au taux du jour) ÷ actions
de BASE** ; mNAV Strategy (EV ÷ BTC) et simple (capi ÷ BTC) affichées à côté ; cascade de l'effet des préférentielles ; BTC point mort ;
scénarios prix du BTC × multiple de l'actif net (localStorage `wolfTdbMstr`, dans `KEYS`; valeurs proposées par Claude le 2026-12-05 avec leur justification sous chaque carte : 30 000 $ × 0,9 / 60 000 $ × 1,15 / 100 000 $ × 1,4 ; changer `DEF_V` dans le code remet tout le monde sur de nouvelles valeurs par défaut) ; graphiques BTC détenus / sats par action,
cours vs valeur des BTC par action (multiple brut, depuis 2021), achats par mois ; tables préférentielles / convertibles / 129 achats.
**Données** : `data/tableaux-de-bord/mstr.json`, relevé par Claude sur strategy.com (données Next.js `/_next/data/<build>/en/{ledger,debt,
credit/risk,shares}.json`, lues DANS LE NAVIGATEUR : le terminal reçoit 403). « mets à jour MSTR » = relire ces pages et réécrire le fichier.
Cours en direct TradingView (NASDAQ:MSTR, BITSTAMP:BTCUSD, FX_IDC:EURUSD, NASDAQ:STRC/STRF/STRK/STRD). BTC : `from=2018` car
`tv_history.py` compte 0,75 barre par jour (crypto 7 j/7). Atelier : dossier « Strategy » rangé Finance › Trésorerie Bitcoin.

**Déplacé dans l'onglet VALORISATION (2026-12-05, 2e version, demande de l'utilisateur)** : méthode « ₿ Bitcoin » (`#vvBtcBtn`, visible pour MSTR
seulement, choisie d'office à l'ouverture de MSTR ; une autre entreprise retrouve sa méthode), rendu dans `#valoBtcRoot` (la page passe en
`.vv-btc-mode`, le reste de l'onglet est masqué) ; `renderValorisation` et `setValorisationMetric` sont enveloppés par `hookValo()` de
tableau-de-bord.js. Le bouton 📟 d'Analyse est masqué. Contenu : le calcul pas à pas (BTC par action × prix du BTC en direct + trésorerie −
dette − préférentielles = actif net), les 3 multiples à ne pas mélanger (cours ÷ actif net = celui des scénarios ; mNAV de Strategy = valeur
d'entreprise ÷ BTC, celui que publie strategy.com ; capitalisation ÷ BTC = multiple BRUT qui oublie la dette, ≈ 0,76× le 05/12 — à ne pas
présenter comme « l'action vaut moins que ses bitcoins »), indicateurs, scénarios en phrases, graphiques agrandissables (⤢) : cours + scénarios,
historique du multiple brut avec moyenne / médiane / plus haut / plus bas (seul historique possible : la dette n'est pas publiée semaine par
semaine), BTC détenus et sats par action, achats (points au prix payé, taille = volume, ventes en rouge, trait or = prix de revient moyen,
barres = BTC achetés par mois), ce qui passe avant l'action en barres. Le tableau des 129 achats et les tableaux de dette ont été retirés
(« je préfère un graphique »).
**Bitcoin par action (2026-12-16)** : le graphique à deux axes (BTC détenus + sats par action, jugé « bizarre ») est remplacé par
« Combien de bitcoin dans une action » à 3 vues : En satoshis (sats par action DILUÉE, plus haut et aujourd'hui marqués), En % par an
(BTC Yield de chaque année recalculé, l'année en cours depuis le 1er janvier : −6,7 % au 14/12, identique à strategy.com), BTC détenus ;
sous le graphique, l'explication chiffrée de la baisse depuis le plus haut (BTC vs actions). Le basic du 2025-06-30 publié par strategy.com
(261,3 M = classe A seule) est mis à null. L'appli ne peut PAS lire strategy.com elle-même (CORS, et le terminal reçoit 403) : la mise à
jour passe toujours par Claude dans le navigateur (`__NEXT_DATA__.buildId` puis `/_next/data/<build>/en/ledger.json` → `bitcoinData`,
signe d'une vente déduit de la baisse de `btc_holdings` ; `debt.json` → `mstrStats` = bilan du jour : cash, pref, actions, parts de chaque préférentielle).
**D'où vient l'argent (2026-12-16)** : graphique `tdbFinCanvas` (`drawFin`, par mois / trimestre) : barres empilées = argent levé par titre (MSTR, STRC,
STRF, STRK, STRD, STRE, convertibles, ventes de bitcoin), en dessous = rachats de STRC, trait vert = argent mis dans le bitcoin ; synthèse sur 3 mois.
Données = mstr.json `financement` (80 déclarations 8-K, janv. 2025 → 14/12/2026, format décrit dans `financementSource`), relevées par Claude :
URL du PDF = `sec.url` de chaque ligne du ledger ; WebFetch enregistre le PDF, puis Read (pages 2-4 : « ATM Update », « Repurchase », « USD Reserve »).
Injecter pdf.js dans une page est refusé. Une semaine sans achat de BTC n'a pas toujours de 8-K dans le ledger : pas couverte.

### Onglet Wolf Portfolio (fait, fonctionnel)
Lit un **deuxième onglet du même Google Sheet publié** : "Wolf portefeuille"
(`PORTFOLIO_GID = "58524400"`, même `PUBLISHED_ID`/`SHEET_ID` que les données
principales, seul le gid change). Chargement séquentiel **après** les données
principales (`loadPortfolioData()` appelé en fin de `handleCsvRows()`), avec son
propre `responseHandler` gviz dédié (voir "Pièges techniques" point 9 — collision
avec le chargement principal sinon).

- **Mapping des colonnes** (`PCOL` dans `app.js`) : `V/W/X/Y` = actif / valorisation /
  investi / performance (une ligne par actif, dont "Cash") ; `AA/AD/AG/AJ/AM` = capital
  investi / valorisation totale / gains € / gains % / cash disponible (valeurs uniques
  du portefeuille, pas une par actif) ; `AP/AR/AT/AU` = mois / valorisation mensuelle /
  rendement mensuel / rendement total cumulé du portefeuille ; `AV/AW/AX` = performance
  mensuelle / performance totale cumulée / valorisation mensuelle du S&P 500 (`AQ`/`AS`
  vides, non utilisées). Le portefeuille a démarré en mars 2026.
- **Parsing par reconnaissance de contenu, jamais par position** (voir "Pièges
  techniques" point 10) : `handlePortfolioRows()` ignore les libellés d'en-tête connus
  ("ACTIF", "MOIS") et prend la première ligne où `capitalInvesti` parse comme un
  nombre pour les valeurs uniques du résumé.
- **Composition** : donut Chart.js agrandi (`height:560px` desktop, palette dédiée
  `PORTFOLIO_COLORS`, tons or/bleu uniquement — jamais de violet, réservé au décoratif,
  voir "Design system") + liste des positions triée par poids décroissant, avec logo
  (`portfolioEntityLogo()`, correspondance par nom avec `companies`, repli sur une
  initiale sinon, même pattern que `cerveauEntityCard()`), pourcentage du portefeuille
  et performance individuelle. **Logo Wolf Analysis au centre + logo de chaque position
  directement sur son segment** : deux plugins Chart.js custom
  (`portfolioCenterImagePlugin()`, `portfolioSegmentLogosPlugin()`, hooks
  `afterDatasetsDraw` — **pas `afterDraw`** : le plugin `tooltip` de Chart.js dessine
  aussi sur `afterDraw`, et s'exécute après les plugins custom passés dans
  `plugins:[]` — un logo dessiné sur `afterDraw` recouvrait donc l'infobulle au survol,
  la rendant illisible. `afterDatasetsDraw` est une phase distincte du cycle de rendu,
  garantie par Chart.js pour s'exécuter avant `afterDraw` quel que soit l'ordre
  d'enregistrement des plugins — fixe l'ordre de superposition demandé : segments +
  logo central en arrière-plan, logos de segment par-dessus, infobulle toujours au
  sommet. Un essai précédent avec `tooltip.position:'nearest'`/`caretPadding` était
  insuffisant, ce n'est pas un problème de position mais de phase de dessin),
  images préchargées et mises en cache (`loadImageCached()`/`portfolioImageCache`) —
  **surtout pas de `img.crossOrigin='anonymous'`** ici : ces logos ne sont jamais relus
  depuis le canvas (pas de `toDataURL`/`getImageData`), et l'exiger ferait échouer le
  chargement de tout logo dont l'hébergeur ne renvoie pas d'en-tête CORS (constaté avec
  le logo Air Liquide). Segment trop fin (< 2% du portefeuille) : pas de logo dessiné,
  pour éviter un rendu illisible.
- **Graphique Wolf Portfolio vs S&P 500** : courbes de rendement cumulé (`AU` vs `AW`)
  par mois, en filtrant les mois futurs pré-remplis dans le Sheet sans données
  (`rendementTotal`/`spxPerfTotale` tous les deux `null`). À côté, un second graphique
  en courbes pour la performance **mensuelle** (`AT` vs `AV`, même filtrage des mois
  vides), `renderPortfolioVsSpxMonthly()`.
- **Zoom sur le donut** (`openPortfolioZoom()`) : ne passe pas par le système générique
  `chartConfigs`/`openZoom()` (conçu pour les graphiques historiques avec plage/CAGR,
  pas pour un donut avec plugins custom) — réutilise juste `#zoomModal` directement.
  `buildPortfolioDonutConfig()` reconstruit une config Chart.js indépendante à chaque
  appel (normal + zoom) : réutiliser le même objet `options` entre deux instances
  Chart.js vivantes fait planter la seconde (Chart.js le mute en interne pour résoudre
  les valeurs scriptables comme `cutout`) — piège constaté en test, cf. CHANGELOG.

### Regroupement de la navigation "Portefeuille" (fait, fonctionnel)
Les 3 onglets liés au portefeuille (Wolf Portfolio, Dividende, Perso — voir plus bas)
sont regroupés sous un seul bouton `💼 Portefeuille` dans la nav principale
(`data-page="pagePortfolio" data-group="portfolio"`) plutôt que 3 boutons distincts —
demande explicite de l'utilisateur ("on rajoute quand même pas mal d'onglets"). Une
seconde barre `#portfolioSubnav` (`.page-subnav`/`.page-subnav-btn`, sous la nav
principale) liste les 3 sous-onglets et n'est visible que quand une des 3 pages est
active. `switchPage(pageId)` a été étendu (pas réécrit) : `PORTFOLIO_GROUP_PAGES =
['pagePortfolio','pageDividende','pagePerso']`, le bouton principal reste actif si
`pageId` appartient à ce tableau, et la sous-barre s'affiche/se met à jour en
conséquence. **Aucun déplacement de DOM, aucune page renommée** : chaque page garde
son id d'origine et son contenu/logique de rendu propre, seul l'habillage de la nav a
changé — donc rien à re-brancher ailleurs.

### Onglet Portefeuille Perso — PEA & CTO (fait, fonctionnel)
Portefeuille personnel réel de l'utilisateur (distinct du Wolf Portfolio, qui est le
portefeuille "modèle" de Wolf Academy), sourcé depuis un **second Google Sheet
entièrement différent** (pas un onglet du fichier principal) : `PERSO_PUBLISHED_ID`/
`PERSO_SHEET_ID`/`PERSO_GID` dédiés dans `app.js`, chargement CSV+gviz dédié
(`loadPersoData()`, ne réutilise pas `loadSheetDual()` qui est câblée sur le fichier
principal). Deux comptes sur le même onglet, côte à côte sur les mêmes lignes : PEA
(Crédit Agricole, colonnes B à R) et CTO (Saxo, colonnes U à AL), chacun avec un
sous-bloc évolution mensuelle + un sous-bloc positions.
- **Mapping vérifié colonne par colonne sur le CSV réel avant d'écrire le parsing**
  (voir "Pièges techniques" points 11/14 — jamais coder un mapping sur une description
  verbale, même quand l'utilisateur donne des lettres de colonne précises) : `PEA_COL`/
  `CTO_COL` dans `app.js`. **Piège trouvé en vérifiant** : le sous-bloc positions du CTO
  démarre **une ligne plus bas** que celui du PEA (son titre "CTO - Saxo" occupe la
  ligne où le PEA a déjà ses en-têtes de colonnes) — les lettres de colonnes dictées
  étaient exactes, seul le décalage de ligne ne l'était pas. `parsePersoBlock(rows,
  col)` parse **par reconnaissance de contenu** (ligne de position valide = nom non
  vide, différent de "Action", ET valorisation numérique — exclut aussi le titre de
  bloc qui partage la colonne mais n'a jamais de valorisation en face), donc insensible
  à ce genre de décalage de ligne, voir "Pièges techniques" point 10.
- **Capital investi / gains : dérivés des positions (`valeurAchat`/`perfEur`, déjà
  calculés par le Sheet), jamais d'une somme des versements mensuels.** Premier essai
  (somme de la colonne "Versement") donnait une performance PEA de +297%, manifestement
  fausse — cause : le journal mensuel ne remonte pas jusqu'au tout premier apport
  (`valeurApresFlux` de mars dépassait déjà largement le seul versement de mars,
  preuve d'un capital déjà présent avant le début du suivi mensuel). `persoAccountStats()`
  somme donc `valeurAchat`/`perfEur` sur les positions (hors CASH, qui n'a pas de coût
  d'acquisition), cohérent avec le reste du projet ("lire les colonnes déjà calculées,
  pas recalculer soi-même").
- **Composition** : donut Chart.js **standard** (pas les plugins de logos custom du
  Wolf Portfolio — inutile ici, un donut par compte suffit et les logos figurent déjà
  dans la liste de positions juste à côté) + liste de positions réutilisant **telle
  quelle** la CSS `.portfolio-holding-*` du Wolf Portfolio (aucune nouvelle règle CSS
  nécessaire), logo résolu via `companyLogoUrl()` avec repli initiale/💶 pour les
  positions hors univers suivi (S&P Global, Mastercard, Booking, Domino's, PepsiCo —
  absentes de "DATA BASE 20 ans", comportement attendu, pas un bug).
- **Comparaison PEA/CTO** (`#persoCompareGrid`, en tête de page) : valorisation
  actuelle, performance, poids dans le total des deux comptes, capital investi —
  côte à côte via `.portfolio-compare-grid` (déjà existante). Sous cette comparaison,
  chaque compte a sa **propre section complète** (résumé 4 tuiles, composition,
  graphique vs CAC 40) pour la vue individuelle.
- **Évolution vs CAC 40** : utilise directement `valeurPart`/`valeurPartCac40` (deux
  indices déjà rebasés base 100 par le Sheet), **pas un recalcul de rendement cumulé**
  contrairement au Wolf Portfolio (qui, lui, compare des % de rendement cumulé
  `AT`/`AW` — ce Sheet-ci n'a pas de colonne équivalente pour le CAC 40, seulement
  l'indice base 100). Filtré sur les mois où les deux valeurs existent (exclut les
  mois futurs pré-remplis en `#N/A` dans le Sheet, `parseNum()` les traite déjà comme
  `null`).
- **Aucune persistance locale/export** : contrairement à Watchlist/Idées/Objectifs,
  cet onglet est en lecture seule depuis le Sheet (comme le Wolf Portfolio), pas de
  `localStorage` ni de `data/perso.json`.

### Onglet « Mes portefeuilles » — PEA, CTO, PEA + CTO, Wolf Portfolio (fait, 2026-11-08)
Remplace la saisie des transactions dans le Google Sheet (l'utilisateur ne veut plus s'en servir pour ses portefeuilles).
Sous-onglet « 📒 Mes portefeuilles » de 💼 Portefeuille (`#pageMesPortefeuilles`, `js/mes-portefeuilles.js`, CSS `.mp-*`).
Les anciennes pages Sheet (Wolf Portfolio, Perso) sont conservées telles quelles pour l'instant.
- **Données = un FICHIER** `data/mes-portefeuilles/portefeuilles.json` (git-ignoré : données perso, dépôt public), écrit par
  le serveur (`POST /api/store/save?name=portefeuilles`, lu par `GET /api/store/load`), mêmes protections que le Portefeuille IA :
  révision/409, écriture atomique, copies datées `backups/` (1/10 min, 300), copie dans `Documents\Wolf Analysis -
  sauvegardes\mes-portefeuilles`, refus de toute opération disparue non déclarée dans `deleted`. Le GET direct du dossier est
  interdit (403). **Règle absolue : ne jamais écrire/écraser ce fichier à la main ni le tester en vrai** — instance jetable
  `static-server.ps1 -Port <libre> -IaDir <tmp> -StoreDir <tmp>` sur une COPIE. `multiples.json` (même dossier) = EV/EBITDA saisis.
- **Modèle** : `{version, revision, config:{wolfRatio:0.70, debut, cac:'EURONEXT:PX1', spx:'SP:SPX'}, symbols:{'BOURSE:SYM':{nom,ccy}},
  accounts:{pea|cto|wolf:{label, ops:[...]}}}`. Op : `{id, date, type, symbol?, qty?, px? (devise de cotation), ccy?, fx? (€ pour
  1 unité, comme le « taux de change » Saxo), fee? €, eur (effet signé sur les liquidités, AUTORITAIRE), note?, linkedTo?}`.
  Types : DEPOT, RETRAIT, INIT (position au début du suivi : `eur` = valeur à cette date = flux externe, `pruEur` facultatif),
  BUY, SELL, DIV (net reçu), FRAIS, ATTRIB (actions gratuites).
- **Cours** : TradingView uniquement, clôtures quotidiennes **non ajustées** via `GET /api/tv/history?symbols=&from=`
  (`tv-data/tv_history.py`, websocket public, cache `cache-prix/` 30 min, `fresh=1` pour forcer). Non ajusté car les quantités
  réelles sont rejouées (une attribution ou un split est une opération). Change `FX_IDC:EUR<CCY>`, GBX ÷ 100.
- **Calculs** (`window.MP_ENGINE`, tests `tests/mes-portefeuilles.test.html`) : TWR = Modified Dietz par mois chaîné (apport pondéré
  depuis le début de sa journée) ; TRI = XIRR (ramené à la période) ; CAC 40 et S&P 500 converti en € sur les mêmes bornes ;
  statistiques = une POSITION = une transaction (première entrée → sortie complète, dividendes inclus) : % gagnantes, gain moyen,
  perte moyenne, durées, ratio gain/perte, espérance ; option « inclure les positions ouvertes ». Filtre par année.
- **Wolf Portfolio = copie à 70 %** (`config.wolfRatio`) : tout achat/vente saisi en PEA/CTO propose « Reproduire sur le Wolf
  Portfolio » (quantité × 0,70, fractionnée ; vente totale perso = vente totale Wolf). La copie porte `linkedTo` et est supprimée
  avec l'original. Le Wolf est public ; PEA/CTO restent derrière le même verrou que l'onglet Perso (`persoUnlocked`).
- **Interface (refonte du 2026-11-08 après retour « pas ergonomique, moche »)** : 4 cartes de comptes cliquables en tête (PEA /
  CTO / PEA + CTO / Wolf, valeur + performance), boutons rapides « Achat / Vente / Dividende / Versement / Autre… », puis grilles
  2 colonnes : graphique vs indices | indicateurs ; positions avec LOGOS | camembert de répartition ; mois par mois (avec les
  opérations du mois en pastilles à logos) | statistiques (anneau % gagnantes) ; journal groupé par mois. Saisie dans une FENÊTRE :
  type en pastilles, formulaire à gauche, récapitulatif en direct à droite (montant, PRU, plus-value réalisée, copie Wolf).
  Recherche de titres `/api/tv/search?all=1` (actions ET ETF, avec `logoid`). Logos = `symbols[sym].logoid` TradingView
  (`s3-symbol-logo.tradingview.com/<logoid>--big.svg`). Un cours manquant affiche un bandeau d'alerte (jamais de chiffre faux muet).
- **Historique TradingView : UNE seule connexion websocket** pour tous les symboles (6 connexions parallèles = 429 Too Many
  Requests, constaté) ; repli sur le dernier cache connu. Serveur ping v=9.
- `INIT.achatDate` = vraie date du premier achat (durée de détention dans les statistiques).
- **Verrou (2026-11-08)** : sans le code de l'onglet Perso (`persoUnlocked`), PEA / CTO / PEA + CTO affichent un portefeuille
  FICTIF (`fakeOps()` : titres publics, quantités rondes) avec tous les montants en euros FLOUTÉS (`.mp-locked`, `.mp-blur`) ;
  les vrais chiffres ne sont pas calculés, saisie et suppression désactivées. Le Wolf Portfolio reste réel. « 🔒 Verrouiller »
  pour revenir au mode fictif. Navigation : 💼 ouvre directement « Mes portefeuilles » ; les anciennes pages Sheet
  « Wolf Portfolio » et « Perso (PEA/CTO) » sont retirées de la navigation (code conservé, inactif). Le Google Sheet ne sert
  plus que pour la Macroéconomie.
- **Périodes et agrandir (2026-11-08)** : barre « 1 mois / 3 mois / 6 mois / Cette année / Depuis le début / Année… /
  Période… (du … au …) » (`ui.period`, `periodRange()`) appliquée aux cartes de comptes, au graphique, aux indicateurs, au mois
  par mois, aux statistiques (positions clôturées dans la période) et au journal. Moteur `periodRows(ops, S, {from, to, step})` :
  pas quotidien (jours ouvrés) ≤ 62 jours, hebdomadaire ≤ 200 jours, mensuel au-delà. Bouton ⤢ sur le graphique et le camembert
  (`openZoom()`, fenêtre plein écran, graphique recréé APRÈS la mise en page sinon Chart.js le dessine petit dans un coin).
  Camembert : logos des titres en bulles autour de l'anneau (plugins d'app.js `portfolioSegmentLogosPlugin`,
  `portfolioCenterImagePlugin`), loup au centre pour le Wolf, grandes et petites lignes ALTERNÉES (sinon logos qui se
  chevauchent), logo « € » en SVG data URI pour les liquidités.
- **Ajouts du 2026-11-11** : « ✏ » sur chaque opération (pas sur une copie Wolf) = même fenêtre préremplie, même `id`/`createdAt`,
  `editedAt` ; la copie Wolf liée suit (même rapport de quantité). Périodes 1/2/3/5 ans (barre et fenêtre agrandie). Section « Analyse de
  données » (`analysisHtml`) : PEA vs CTO, pays (préfixe de bourse), secteur (snapshot TradingView, mémo `wolfMpSectors`), durée de
  détention, avec % gagnantes, espérance, facteur de profit, payoff, durées. Épargne LDDS / Livret A / épargne de précaution (`D.epargne.entries`, champ `precaution` ajouté le 2026-11-12, soldes saisis à
  la main, 5e carte, floutée si verrouillé). Tête de loup `data/wolf-tete.png` au centre du camembert Wolf (`wolfHeadPlugin`).
  **Vérification des performances (11/11)** : moteur juste ; le PEA a des liquidités NÉGATIVES (≈ −487 € en février-mars 2026) =
  liquidités de départ manquantes, ce qui gonfle sa performance d'environ 2 points ; à corriger avec le vrai solde donné par l'utilisateur.
  Images à partager : maquettes https://claude.ai/artifact/NqZ8fsJmhEqTzsz1VVtoY1 en attente de validation (pas encore codées).
- **Sauvegardes renforcées (2026-11-11, serveur v=17, `js/sauvegardes.js`)** — demande de l'utilisateur : « aucune de mes infos ne
  doit se supprimer, peu importe le problème ». En plus de l'existant : copies datées élaguées en gardant TOUJOURS la dernière de chaque
  jour (`Prune-StoreBackups`) ; copie à part jamais élaguée avant une restauration (en-tête `X-Wolf-Restore: 1`) ou si un fichier perd
  plus de 40 % de sa taille (`Save-SpecialCopy`, « avant-reduction ») ; fichier principal illisible = mis de côté (« corrompu ») et
  remplacé automatiquement par la dernière copie valide à la lecture ; copie Documents gardée 3 ans ; `POST /api/store/rescue` = fichier
  de SECOURS (dossier `secours/`, sans contrôle de révision) écrit par `window.wolfRescue()` quand un enregistrement est refusé
  (atelier, portefeuilles, prix, objectifs, multiples) ; `GET /api/store/backups` + `GET /api/store/backup` + panneau « 🛟 Sauvegardes »
  (liste, résumé de chaque copie, « Revenir à cette copie » en 2 clics). Limite restante : tout est sur le disque C: (OneDrive présent
  mais vide, D: vide). **Copie hors du PC (2026-11-14) : Google Drive pour ordinateur synchronise `Documents\Wolf Analysis - sauvegardes`**
  (portefeuilles, objectifs, multiples, atelier + images, studio, prix, Portefeuille IA). Ce qui ne vit que dans le navigateur
  **Données du navigateur dans un fichier (2026-11-14, serveur v=23, `js/stockage-fichier.js`, chargé AVANT app.js)** : les rubriques
  localStorage de Watchlist, Tier list, Alertes, Idées, Revue, Dividende, Construction, Concurrents, scores, Wolf Labo, réglages Valorisation,
  achats IA en attente… (liste `KEYS`) sont recopiées dans le store `navigateur` (`data/mes-portefeuilles/navigateur.json`,
  `{version, revision, keys:{rubrique:{v: texte localStorage, at: ms}}}`), donc aussi dans Documents → Google Drive. `Storage.prototype.setItem`
  est intercepté (envoi 1,5 s après). Au démarrage, une rubrique plus récente dans le fichier (autre navigateur / port / navigateur vidé)
  est remise dans localStorage puis la page se recharge UNE fois. Le plus récent gagne, rubrique par rubrique (`wolfFichierSyncMeta`).
  Le serveur refuse toute rubrique disparue non déclarée. Toute NOUVELLE rubrique localStorage de données utilisateur doit être ajoutée à `KEYS`.
  Seul le Cerveau numérique (IndexedDB, non utilisé pour l'instant) reste hors fichier.
- Cash PEA vérifié (11/11) : 8 352,22 € = solde réel donné par l'utilisateur, au centime. Le cash négatif de février à mai vient du
  départ au 01/01/2026 (2,16 € déduits) : il manque des liquidités de départ ET autant de sortie plus tard (ou un versement est daté
  trop tard) ; relevé du 31/12/2025 demandé à l'utilisateur. Rien n'a été modifié.
- **SCPI (2026-11-12)** : 6e carte « 🏢 SCPI » (fenêtre `scpiModalHtml`/`wireScpi`, CSS `.sc-*`), données dans le MÊME fichier
  `portefeuilles.json`, clé `D.scpi = {items:[{id, nom, societe?, commission? (% frais de sortie → valeur de retrait), achats:[{id,date,
  parts,prix,frais?}], prix:[{id,date d'effet,prix,note?}] (revalorisations), revenus:[{id,mois:'AAAA-MM',eur net}]}], trash:[]}`.
  Valeur = parts × dernier prix de part en vigueur ; performance globale = (valeur + revenus − investi) ÷ investi ; TRI = `E.xirr` ;
  rendement 12 mois sur l'investi et sur la valeur ; tableau par année + barres empilées des revenus mensuels. « Revenus du mois » =
  un champ par SCPI, tout enregistré d'un coup ; un mois déjà saisi est corrigé (ancien montant dans `trash`). Tout retrait → `trash`
  + « ↶ Annuler ». Floutée/inaccessible sans le code Perso. Le patrimoine de la carte Épargne inclut les SCPI.
- **« Mon patrimoine » (2026-11-12)** : en tête, 2 cartes seulement : 🐺 Wolf Portfolio (en évidence) et 🏛 Mon patrimoine
  (`ui.acc = 'patri'`, vue par défaut). Dans le patrimoine, barre `.mp-subacc` : Vue d'ensemble / PEA / CTO / PEA + CTO / Épargne
  (fenêtre) / SCPI (fenêtre). Vue d'ensemble (`patriData`, `patrimoineHtml`, CSS `.pt-*`), REFAITE le même jour (« moche ») :
  carte héros = « Patrimoine net » en très grand + 4 classes (Actions = titres PEA + CTO, Liquidités = cash NON investi du PEA et du
  CTO — demande de l'utilisateur : le cash des enveloppes compte comme du cash dans la synthèse —, Épargne = dernier relevé, Immobilier = SCPI) à gauche, MOSAÏQUE à droite (une colonne par classe, largeur = poids ; une tuile par enveloppe, hauteur = poids ;
  tuile réduite à « nom + % » ou à un trait si trop petite) ; 4 chiffres « à retenir » (disponible rapidement = liquidités + livrets,
  investi en actions, plus grosse ligne, revenus passifs par mois) ; tableau Composition « Par classe / Par enveloppe / Ligne par ligne »
  (gardé : l'utilisateur l'aime). Barre empilée, 5 tuiles à bordure colorée et double anneau RETIRÉS (jugés moches). Pas de courbe
  d'évolution : l'épargne n'a pas d'historique (un seul relevé). Hors Wolf Portfolio. Verrouillé = rien d'affiché.
- **📐 Taille de position selon le stop (2026-11-15, `js/taille-position.js`, CSS `.tp-*` / `.mp-sz-*`)** : repris du prototype
  https://claude.ai/artifact/GKJC757RZ512EwxyPPucUi (moteur `window.RISK_ENGINE` identique + risque FIXE en € par position et
  PLAFOND investi par position ; 23 tests `tests/taille-position.test.html`, via le serveur). Taille = perte acceptée ÷ distance au
  stop, arrondie à la baisse, jamais au-dessus du plafond (ce qui est déjà investi sur la ligne compte). Deux accès : (1) bloc
  repliable dans la fenêtre d'ACHAT de tous les comptes (stop en prix ou %, perte acceptée, plafond ; « Utiliser N » remplit la
  quantité ; le stop est gardé sur l'opération `op.stop` en devise de cotation ; perte/plafond retenus par compte dans
  `D.sizing.quick[compte]`) ; (2) bouton « 📐 Taille de position » en tête de Mes portefeuilles = calculateur complet en fenêtre
  (entrées multiples, stop par entrée ou commun, glissement, gap, change TradingView, frais, risque du portefeuille, « Partir d'une
  ligne détenue », « ↗ Saisir cet achat »), positions rangées dans `D.sizing.calc` du MÊME fichier (positions supprimées gardées
  dans `D.sizing.calc.trash`). Verrouillé (code Perso absent) : seules les lignes Wolf proposées, rien d'enregistré. `save()` est
  désormais en file d'attente (`saveChain`) pour que deux enregistrements ne partent jamais de la même révision.
  **Mode simple par défaut (2026-12-20)** : 3 champs (prix d'entrée, stop = dernier plus bas, budget de risque en €, 100 € par
  défaut = 3 entrées × 100 € = 300 € = 1 % de 30 000 €), nombre d'actions et montant en gros ; « Réglages avancés » replié
  (plafond 6 000 €, glissement 0,5 %, gap 10 %, marge de change 0 — le moteur l'applique aussi aux titres en € —, frais 0,1 %,
  taille du portefeuille, devise / taux) ; « Mode complet → » = l'ancien calculateur (`settings.view`). Formules inchangées.
  **Choix de l'action** (mode simple) : recherche `/api/tv/search?all=1`, puis cours, devise (GBX -> GBP ÷ 100), logo et change
  EUR<CCY> lus en direct sur le scanner public TradingView depuis le navigateur ; « ↗ Saisir cet achat » ouvre la fenêtre d'achat
  PRÉREMPLIE (action même non suivie, devise, quantité, prix, stop), rien n'est enregistré avant validation. **« 🛡 Mon risque en ce
  moment »** : lignes détenues (PEA, CTO, Wolf ; Wolf seul si verrouillé) au cours en direct (relu chaque minute), stop par action
  saisi dans le tableau = `D.sizing.stops[sym]` (unités de cotation, effacé = null), sinon dernier `op.stop` d'un achat ; risque =
  valeur au cours − valeur au stop, total PEA + CTO (le Wolf, copie à 70 %, n'y est pas ajouté), lignes sans stop signalées.
  Un portefeuille TRADING (swing) a été envisagé puis ABANDONNÉ par l'utilisateur le 2026-11-15 : ne pas le recréer sans demande.
- **Performance expliquée (2026-12-16, après « 17 %, c'est bizarre »)** : le calcul était juste (pertes comprises) mais mal lu.
  « Performance » = TWR (1 € placé au départ, comme un indice) : PEA + CTO 2026 = +17,5 % car le PEA (≈ 8 k€) a fait +18 % au 1er
  semestre et les ≈ 12 k€ versés en juillet-août n'ont rien gagné ensuite. Ajouts : sous « Plus-value », « soit X % de l'argent versé »
  (valeur de départ + versements), REMPLACÉ le même jour par un bandeau en tête « J'ai mis → J'ai aujourd'hui = J'ai gagné (€ et %) »
  (`.mp-simple`, mis = valeur de départ + versements − retraits ; l'utilisateur veut CE chiffre en gros, le reste en dessous). Les cases
  TWR, TRI et « vs CAC / S&P » (écarts de TWR, incompris) sont RETIRÉES du bloc : à la place « Si j'avais mis le même argent, aux mêmes dates,
  dans un indice » (`E.sameMoneyIndex` : départ + chaque versement achète l'indice le jour même) en € et %, + « je fais mieux / moins bien de X € ».
  PEA + CTO 2026 : moi +1 955 € (+7,6 %), CAC 40 −790 € (−3,1 %), S&P 500 en € +1 296 € (+5,0 %). Le graphique est passé en GAIN EN € (« Mon gain face au même argent placé dans les indices », `E.gainCurves`) et les cartes de comptes en % de gain réel : plus aucun TWR affiché dans Mes portefeuilles (moteur gardé : Studio / Publications s'en servent) ; carte « D'où vient ma plus-value » (`E.lineBilan` / `bilanHtml`) = chaque titre de la période,
  gagnant ou perdant, total = plus-value au centime (vérifié : 1 955 € sur 25 lignes) ; gain fait AVANT le suivi sur une position de
  départ avec `pruEur` affiché à part, non compté (ASML : +322 €). Données à corriger par l'utilisateur : essais SRD (−232,49 € le 03/08,
  CTO) saisis en RETRAIT au lieu de FRAIS (une perte), et liquidités de départ du PEA manquantes.
- **Corbeille** : une opération supprimée part dans `D.trash` (même fichier) avec sa copie Wolf ; « ↶ Annuler » juste après,
  ou « ↶ Restaurer » depuis la corbeille sous le journal (`restore(group)`).
- **Copie MENSUELLE** (serveur v=11, `Ensure-MonthlySnapshot`) : au premier accès de chaque mois (démarrage, lecture ou
  enregistrement), `<dossier>\mensuel\<nom>-AAAA-MM.json` est figé AVANT toute modification du mois, pour portefeuilles,
  multiples, objectifs et le Portefeuille IA, dans le projet ET dans `Documents\Wolf Analysis - sauvegardes`. Jamais purgé.
- **Objectifs de valorisation dans un FICHIER** (`data/mes-portefeuilles/objectifs.json`, nom de store `objectifs`) : objectifs
  enregistrés + réglages en cours des curseurs (`courant[nom][metric]`, sauvés 1,5 s après chaque modification via
  `markScenarioEdited()`, repris en priorité à la réouverture) + corbeille `supprimes` (« ↶ Annuler »). localStorage n'est plus
  qu'une copie ; au chargement tout ce que le navigateur avait est fusionné dans le fichier (`dedupeObjectifs`).
- **EV/EBITDA historique automatique : IMPOSSIBLE en anonyme** (vérifié 2026-11-08) : l'indicateur TradingView
  `STD;Fund_enterprise_value_ebitda_fy` existe mais le websocket anonyme refuse toute étude (« study_limit_exceeded ») ; ni le
  scanner public ni le connecteur MCP n'exposent l'EV ou la trésorerie historiques (seulement EBITDA, dette totale, BPA, résultat).
  Seule piste exacte : utiliser la session TradingView de l'utilisateur (cookie `sessionid` stocké localement) — non fait,
  nécessite son accord.
- **Import initial (2026-11-08)** : CTO depuis le relevé Saxo (86 opérations, liquidités = 2 038,46 € au centime ; essais SRD à
  découvert Saint-Gobain / Dassault Systèmes / Dassault Aviation exclus à la demande de l'utilisateur, leur résultat net
  −232,49 € passé en un RETRAIT daté du 03/08) ; PEA depuis captures Crédit Agricole + positions au 01/01/2026 valorisées au
  31/12/2025 (vente Stoxx 600 du 28/08 comptée comme un versement de 711,03 €, à la demande de l'utilisateur ; liquidités de
  départ 695,22 € DÉDUITES du Sheet, à vérifier) ; Wolf depuis le journal du Sheet (cash 6 936,05 € vs 6 933,12 € au Sheet).

### Onglet « 🗂 Atelier d'analyses » — cartes mentales interactives (fait, 2026-11-10)
**REFONTE DU 2026-11-11 : la carte mentale est remplacée par un espace en CARTES** (demande de l'utilisateur, maquette validée :
https://claude.ai/artifact/6VQhFtrUpir9Za5pbkWY9n). Dossier = sections (`v.sections[{id,titre,hint,color,collapsed,cards:[ids]}]`) +
cartes (`v.cards{id:{type,size:'s'|'v'|'h',collapsed,titre,…}}`), `v.kind='cards'`. 10 types : texte, image, citation, kpi, donut,
barres, courbes, comparatif, concurrent (« Entreprise »), source (PDF/site, fichiers via /api/atelier/media, PDF accepté, serveur v=14).
Données séparées de la présentation : une carte se LIE à `tv:<champ>` (historique companies[nom], table `TVF`) ou `f:<id>` (« 📊 Données »
du dossier, `doc.facts`). Vues : Grille et Organigramme (pieuvre des deux côtés, les cartes d'une section sortent en éventail). Bouton
agrandir sur chaque carte (fond flouté, ← →, Échap) avec vue enrichie (historique, statistiques, tableau). Édition dans un panneau à
droite ; bibliothèque « Ajouter une carte » ; menu ⋯ (modifier, dupliquer, format, déplacer vers une section, replier, corbeille) ;
glisser-déposer ; poignée de format. Les anciennes versions carte mentale sont converties au chargement (`migrateVersion`), leurs
`v.nodes` restent dans le fichier. ATTENTION : margeOp et roic n'ont qu'UNE année dans data/tv-analyse.json (pas d'historique).
**Ajouts du 2026-11-11 (2e passe)** : cartes SANS étiquette de type ni titre imposé (titre facultatif, boutons au survol) ;
chiffres TradingView FIGÉS par version (`v.tvData = {at, sym, self:{rows,devise}, others:{nomNormalisé:{rows,devise,logo}}, prices:{dates,closes,ccy}}`,
relevé automatique à l'ouverture d'un dossier d'entreprise sans relevé, « ↻ Actualiser » ; `getSeries(name|null, key)` lit le relevé,
sinon le direct) ; entreprises hors des 88 = chiffres ACTUELS du snapshot TradingView ; logos TradingView (`tvLogo`). Nouvelles cartes :
`bourse` (clôtures hebdo TradingView, périodes 1a/5a/10a/Max), `geo` (carte du monde `data/geo/monde.json`, Natural Earth 110m
projeté, zones = pays ou régions `ZONES`, le plus précis l'emporte), `profil` (dirigeant), `these` (7 questions, phase départ/finale)
et `thesecmp` (côte à côte + verdict). Image par adresse internet : `POST /api/atelier/fetch` (serveur v=15, adresses locales refusées).
TradingView ne publie PAS la répartition du CA par région (vérifié dans le catalogue du scanner) : saisie manuelle.
**Historique 20 ans (2026-11-11, serveur v=16)** : `/api/tv/snapshot` renvoie aussi les séries annuelles `total_revenue_fy_h`,
`earnings_per_share_diluted_fy_h`, `dps_common_stock_prim_issue_fy_h`, `free_cash_flow_fy_h`, `net_income_fy_h` (indice 0 = exercice
`fiscal_period_fy`, déjà en devise de cotation, ajustées des attributions). `rowsFromHistory()` en tire ca, BPA, dividende, résultat net, FCF,
FCF/action (= FCF × BPA ÷ résultat net) et `margeNette` ; `mergeRows()` complète sans jamais remplacer une valeur existante ;
`addYearEndPrices()` ajoute le cours de fin d'année et en déduit PER, P/FCF, rendement, payout des années passées. Cours de l'Atelier et du
graphique de l'onglet Analyse = clôtures AJUSTÉES (`/api/tv/history?...&adj=1`, `tv_history.py --adjust splits`, cache `-adj`) ; Mes
portefeuilles garde les cours NON ajustés. Un relevé sans `hv:2` est refait une fois à l'ouverture. Nouvelle carte `overlay`
(« Graphique superposé ») : cours hebdo (axe gauche) + chiffres annuels au dernier point de chaque année (axe droit), option base 100.
Cartes barres/courbes TradingView : sélecteur 5 / 10 / 20 ans / Max sur la carte et en grand (`yrsSeg`, `c.years`, 99 = tout).
**Concurrents en 12 mois glissants (2026-11-11, serveur v=19)** : `ttmFromSnap()` (marge op./nette, ROIC du dernier trimestre,
croissance du CA sur 12 mois, PER, P/FCF, rendement, dette nette/OCF) gardé dans le relevé (`tvData.self.ttm`, `others[n].ttm`, `hv:3`) ;
carte Entreprise et comparatif lisent le TTM d'abord (comparatif : « Période des chiffres » 12 mois / dernier exercice) ; PER et P/FCF
jamais remplacés par une vieille valeur annuelle (`TTM_ONLY`) ; carte Entreprise : chiffres corrigeables à la main (`c.over[clé]`,
marqués ✎) ; une entreprise ajoutée après le relevé est relevée seule (`captureOne`). Fondamentaux parfois publiés en USD par
TradingView (ex. Prysmian) : convertis en devise de cotation par `tvFetchSnapshot` (normal).
**Parcours (remplace l'Organigramme, 2026-11-11)** : vue « Parcours » = ligne d'étapes de gauche à droite (sections avec cartes,
sans « Actualités » ni « Sources »), une étape à la fois avec ses cartes, « ← / → » (boutons et flèches du clavier). `renderTour`,
`tourGo`. L'ancien code d'organigramme reste mais n'est plus affiché.
**Δ % et chaîne de valeur (2026-11-11, 3e passe)** : cartes barres / courbes : bouton « Δ % d'une année à l'autre » (`c.yoy`,
aussi dans l'éditeur) = étiquettes vertes/rouges au-dessus de chaque barre (`yoyPlugin`, verticales si la barre est étroite), variation
dans l'infobulle (+ points pour les séries en %), ligne « ↳ évolution » dans le tableau de la vue agrandie. Base négative : rapportée à
sa valeur absolue. Nouvelle carte `vchain` (« Chaîne de valeur ») : maillons de gauche à droite, logos TradingView, entreprise du dossier
en or, bandeau de la chaîne globale (`c.parent`). Chaînes prêtes dans `CHAINES` (`cables` = sous-chaîne de Prysmian/Nexans/NKT,
`electrification` = chaîne globale ; symboles et logoid vérifiés le 11/11) ; aussi importable depuis un dossier « Chaîne de valeur »
de l'Atelier (`vcFromDoc`). Remplie toute seule à la création d'un dossier ou à l'ajout de la carte si l'entreprise y figure
(`vcChainFor`). Importer sur une carte déjà remplie = NOUVELLE carte (rien d'écrasé). « ＋ Cartes Entreprise » (vue agrandie) crée
les cartes concurrents d'un maillon dans la section « Concurrence » (avec `sym`, utilisé par `captureTv`). Modèles de dossier
`chaine-cables` et `chaine-electrification` dans `BUILTIN`. **Deux vues choisies par l'utilisateur** (maquette
https://claude.ai/artifact/FrPPWmmqRoepe2tbtmrf2X) : « Flux » (style C, par défaut sur la carte, `c.view`) et « <entreprise> au centre »
(style B, par défaut dans la vue agrandie, `c.bigView`), bascule par boutons ; les tuiles (style A) ont été écartées. Prysmian / Nexans /
NKT figurent aussi dans « Pose & installation » (elles posent leurs câbles sous-marins avec leurs navires).
**Sous-segments (2026-11-11)** : bouton « ＋ Sous-segment » sur chaque section principale = bloc imbriqué avec SES cartes
(`s.parent` = id de la section mère, sections toujours à plat dans `v.sections`, `isSub` / `subsOf` / `mainsOf` / `orderedSections`).
Un seul niveau. ↑↓ parmi les frères ; mère mise à la corbeille = ses sous-segments s'affichent comme sections normales (rien de
masqué) et se rattachent de nouveau si elle est restaurée. Parcours, « Déplacer vers » et modèles (`sub: true`) en tiennent compte.
Carte Entreprise : images (fichier, Ctrl+V, adresse) — la première remplit l'espace libre de l'aperçu, toutes en vue agrandie.
**Comparatif REFAIT (2026-11-12, demande de l'utilisateur)** : entreprises EN LIGNES (colonne de gauche, logos), ratios EN
COLONNES ; cases VIDES à remplir directement dans le tableau (carte et vue agrandie), les chiffres TradingView pré-remplis étaient
« complètement faux » pour lui. Valeurs = texte saisi dans `c.vals[nom normalisé][clé]` (rangées par NOM, plus par position) ;
anciennes corrections `c.over` reprises une fois (`cmpMigrate`). Coller un tableau (Word / Google Docs / Excel, tabulations) dans
une case remplit à partir de celle-ci (`cmpPaste`). Ratios libres `c.custom [{k, l, u, dir}]` (« ＋ Ratio libre » dans l'éditeur).
TradingView seulement sur option `c.auto` (cases grises « à vérifier », désactivé par défaut). Meilleure / moins bonne valeur par
COLONNE. Les flèches du clavier ne changent plus de carte quand on tape dans une case (vue agrandie).
Panneau « Modifier » : bloc « Valeurs du tableau » (`cmpEditorValues`, une fiche par entreprise, un champ par ratio, `data-cmpv`,
collage d'un tableau accepté) — l'utilisateur ne trouvait pas où modifier les chiffres.
**Carte « Cours comparés » (`multicours`, 2026-11-12)** : plusieurs cours superposés (`c.cols` comme le comparatif, '@self' = le
dossier ; à la création : le dossier + les cartes Entreprise de la même section, 5 au plus, `withConc` false). Vue « Base 100 » (chaque
cours dans sa devise) ou « Écart au plus haut » (recul vs plus haut glissant depuis le début de la période), périodes 6 mois → Max
(`MC_RANGES`). Tableau : évolution, depuis le plus haut, depuis le plus bas (dates en vue agrandie) + phrase « baisse générale /
propre à … / partielle / pas de baisse » (seuil −10 %, `mcVerdict`). Cours TradingView hebdo ajustés FIGÉS dans la carte (`c.px`),
relus par « ↻ » ou tout seuls pour une entreprise ajoutée (`mcAuto`, une fois par liste). Symbole : carte Entreprise, puis carte
Chaîne de valeur (symboles vérifiés : la recherche TradingView donnait GETTEX:NKT au lieu d'OMXCOP:NKT), puis recherche.
**Import d'une analyse ChatGPT (2026-11-14, branche `atelier/import-chatgpt`)** : contrat d'échange **`docs/contrat-atelier-v2.md`**
(`wolf-atelier/2.1` : lots JSON à 7 blocs meta / sources / donnees / hypotheses / affirmations / presentation / notes). Module PUR
**`js/atelier-paquet.js`** (`window.ATELIER_PAQUET` : `merge`, `check`, `convert`, `valoCompute`, `pontCompute`, chargé AVANT atelier.js ;
tests `tests/atelier-paquet.test.html`, 23 cas, à ouvrir via le serveur — pas de Node sur le PC). Bouton **« 📥 Importer »** d'un dossier :
choisir tous les lots .json (ou coller un lot) → rapport de contrôle (erreurs bloquantes / points à corriger plus tard, mauvais dossier =
bloquant) → **NOUVELLE version** « Import ChatGPT — date » (rien n'est remplacé, la version précédente reste dans la liste). Option :
reprendre les cartes image / profil / source / multicours de la version actuelle dans une section « Repris de la version précédente ».
La version garde tout le paquet dans **`v.reg`** (sources, données, hypothèses, affirmations, notes) ; cartes converties : `chiffre` → kpi
lié `r:<id>` (resolveBind), barres/courbes en mode manuel avec `c.refs` et `c.ruptures` (rupture = pas de Δ % ni de CAGR), donut / geo /
comparatif remplis depuis le registre, `auto` → bourse / barres TV / multicours / vchain. Nouveaux types (`TYPES`, cat 'Import', hors
bibliothèque) : `valorisation` (modules A et B, curseurs = copie de travail `c.work`, « ↺ » revient à ChatGPT, formules affichées, marge de
sécurité = (P_max − cours) ÷ P_max, cours = relevé TradingView de la version, avertissement dénominateur FCF comptable vs normalisé),
`acquisition` (pont : « incomplet » sans valeur tant qu'une entrée manque, bouton « calculer quand même »), `risque`, `marche`, `chronologie`,
`decision` (prix d'entrée `valo:…` suit les curseurs), `score`. Pastilles d'origine sur chaque chiffre (CG / Document / Hyp. + statut,
infobulle : source, page, définition, périmètre, formule). « 🗒 À dire » ouvre les notes dans une fenêtre séparée (prompteur), jamais dans
la page filmée. Contrôles des paquets reçus : `docs/controle-prysmian-*.md`. Restent à faire (contrat §5 et §7) : figer une version pour une
vidéo (lecture seule), actualisation qui crée une version avec écarts, paquet `mise_a_jour`, matrices risques / marchés, export PNG d'une carte.
Testé le 2026-11-14 sur instance jetable (`-StoreDir` sur une COPIE d'atelier.json) avec les 5 lots Prysmian : 71 cartes, valorisation
identique au calcul à la main (prix d'entrée réaliste 63,73 € au cours de 107,65 €), ancienne version intacte.
**Contrat v3 et écrans de la vidéo (2026-11-14, même branche)** : le premier import v2.1 a été jugé inexploitable par l'utilisateur
(« pas de mise en page, mal rangé, chiffres avant le métier, pas d'images »). Désormais **ChatGPT fournit le fond, l'appli fait la
forme** : contrat **`docs/contrat-atelier-v3.md`** (`wolf-atelier/3`) = données avec `pole`, blocs `marches / risques / acquisitions /
chronologie / valorisation / decision / score`, et **`recit.chapitres[].messages[]`** (un message = un écran : `phrase` ≤ 10 mots,
`explication` ≤ 3 phrases, `donnees` ≤ 3 (6 pour répartition / comparaison), `visuel` parmi image / chiffre / evolution / repartition /
comparaison / echelle_prix / liste / schema, `image_voulue` = DESCRIPTION, jamais de lien, `a_dire`). Maquette validée :
https://claude.ai/artifact/MQmec4EXTTTFty1ExG27RQ (une idée par écran, le métier avant les chiffres, sources en petit, chiffre et unité
jamais coupés). Code : `convertV3`, `screenModel`, `messageOf` dans atelier-paquet.js ; carte **`ecran`** (1600×900 mis à l'échelle,
`scrHtml` / `fitScreens`, ResizeObserver si le cadre n'a pas encore de taille), vue **« 🎬 Écrans »** (`renderEcrans`, ← → espace,
« ⛶ Plein écran », clic = suivant), prompteur synchronisé (`openPrompteur` / `updatePrompteur` : note de l'écran affiché + suivant),
section « Données détaillées (hors vidéo) » repliée (valorisation interactive, risques, acquisitions, marchés, décision, score).
**Images** : JAMAIS celles de l'utilisateur pour un dossier importé (décision de l'utilisateur) ; Claude les cherche lui-même sur les
sources officielles et les livre en paquet `{"contrat":"wolf-atelier/3","type":"images","images":[{message, url, page, credit}]}`, importé
par le même bouton (« Ajouter les images à cette version » : téléchargées par /api/atelier/fetch, posées sur l'écran visé) ; sans image,
pictogramme (`PICTOS` / `pictoFor`) + « Image à trouver : … » (masqué en mode vidéo). Contrôles v3 dans `check()`. Tests : 31 cas dans
`tests/atelier-paquet.test.html`. Testé sur instance jetable avec un paquet v3 d'essai tiré des lots Prysmian.
**Écrans jamais vides (2026-11-14, après « tu m'as fait de la merde »)** : le paquet ChatGPT Prysmian v3 avait 39 écrans sur 41
SANS explication et des schémas / listes sans donnée → écrans vides ou répétés. Règle : Claude CONTRÔLE ÉCRAN PAR ÉCRAN (planches
photographiées par Edge sans fenêtre) avant de dire que c'est fait, complète le récit lui-même (chiffres du paquet + recherches
sourcées) et cherche les images lui-même (prysmian.com : le serveur les télécharge sans blocage). Champs facultatifs d'un message,
lus par `scrBlocks` (atelier.js) : `risques:[ids]`, `marches:[ids]`, `acquisition:id`, `score:true`, `valo_modules:true`,
`valo_rendement:true` (rendement annuel en achetant au cours), `etapes:[…]` (schéma, l'explication reste affichée), `libelles:{id:nom}`.
`chiffre` affiche toutes ses données en tuiles. Un paquet `type:"images"` n'exige plus `meta.entreprise`. Édition complétée Prysmian
(lots 1-5 + images + script `enrich.py`) : `Téléchargements\Prysmian_Atelier_v3_complete_par_Claude\` ; version « Import ChatGPT + Claude ».
**Retours sur le diaporama Prysmian (2026-11-15)** : (1) **intercalaires automatiques** : `ecranList()` insère un écran virtuel
`{inter:true, chap}` avant chaque chapitre (fond uni sombre, numéro géant, titre, « Métier n sur N » pour un pôle, frise des
chapitres — `interHtml`), rien d'écrit dans le fichier, bouton « Intercalaires » (`v.scrInter = false` pour les retirer).
(2) **Écran `echelle_prix` = cours de l'action + les 3 prix maximum** (`scrValoChart`, SVG) : MODULE B par défaut (croissance
réaliste, multiple bas / central / haut : 52 / 64 / 76 € pour Prysmian — le module A 45 / 64 / 80 € était affiché à tort),
`valo_module:"A"` sinon ; cours du JOUR DU TOURNAGE (`loadLive` : `/api/tv/history …&fresh=1` + snapshot, en mémoire seulement,
repris aussi par `coursNow()`), texte sous le graphique et note du prompteur CALCULÉS (`valoSentence`), le texte du paquet est ignoré.
Pas besoin de redonner une trame à ChatGPT : le contrat v3 §4 dit ce que l'appli fait seule.
**Écrans « documentaire » (2026-12-22, demande de l'utilisateur : diaporama « trop scolaire, on s'emmerde »)** : 9 visuels de plus
(`accroche`, `tampons`, `refus`, `journee`, `histoire`, `peage`, `portrait`, `prix_valo`, `verdict`) repris des maquettes Bureau Veritas
validées (https://claude.ai/artifact/RC4uq2c3Pi45axwiLAQ3V4), code `DOCU` / `docuHtml` dans atelier.js, CSS `.dk-*` en fin de style.css,
champs décrits au contrat v3 §4 bis. `prix_valo` (cours + 3 prix + barre en dégradé de l'appli) et `verdict` lisent MES PRIX de l'onglet
Valorisation via `window.valoTargetsFor(nom)` (app.js : réglages en cours, sinon dernier objectif ; colonne retenue ; achat max comme ses
tableaux ; FCF / OCF / PER seulement) et se redessinent à l'événement `wolf:valo` (envoyé par `markScenarioEdited` et le rendement visé).
Clés `{cours}` `{realiste}` `{achat}` `{ecart}` `{r}`… remplacées dans les textes et le prompteur. Paquet `images` : `f` = fichier déjà
rangé, plusieurs images par écran dans l'ordre. Version « Import Claude (documentaire) — 22/12/2026 » de Bureau Veritas (9 écrans) ;
paquet dans `Téléchargements\BureauVeritas_Atelier_documentaire\`.
Le texte ci-dessous décrit l'ancienne carte mentale (historique).

Nouvel onglet principal (`#pageAtelier`, `js/atelier.js`, CSS `.at-*` en fin de `style.css`), À CÔTÉ du Cerveau numérique (qui
reste intact, décision de l'utilisateur). Répertoire visuel de toutes les analyses, pensé pour les vidéos YouTube.
- **Un dossier = une carte mentale** (logo au centre, branches qui se déplient avec animation, caméra zoom/déplacement). Trois
  types : `entreprise`, `chaine` (chaîne de valeur d'un secteur : un nœud peut pointer vers un dossier d'entreprise, `node.link`,
  et le dossier garde `chaine:{doc,node}` pour son fil d'Ariane), `libre`. Rangement : secteur GICS > sous-secteur > dossiers.
- **Deux mises en page par version** : `pieuvre` (rangement automatique, `autoLayout`) ou `libre` (`node.x/y`, glisser un nœud
  déplace sa branche). **Versions** : copie complète datée (`doc.versions[]`, `doc.cur`). **Modèles** : `D.templates` (structure
  sans contenu) + modèles intégrés `BUILTIN` (trame Wolf d'analyse, chaîne à 4 maillons, vide).
- **Fiche d'un nœud** (plein écran, animée depuis le nœud) : blocs `texte`, `image`, `actu` (datée, source), `tv` (chiffres
  TradingView en direct via `tvFetchSnapshot`, dernier relevé gardé dans le bloc), `graph` (historique de `companies[...]`).
  Images : fichier, Ctrl+V, glisser-déposer. Bloc pleine largeur ou moitié.
- **Mode vidéo** (`ui.video`) : page en plein écran sans habillage, lecture seule, clic = déplier / ouvrir la fiche, F = vue
  d'ensemble. L'utilisateur a choisi « clic libre seulement » (pas de parcours enregistré).
- **Données = un FICHIER** `data/mes-portefeuilles/atelier.json` (nom de store `atelier`, git-ignoré), mêmes protections que
  Mes portefeuilles (révision/409, écriture atomique, copies datées, copie Documents, copie mensuelle) + le serveur refuse toute
  disparition de `docs.<id>` non déclarée dans `deleted`. Enregistrement automatique 0,7 s après chaque modification, état
  affiché (« 💾 Enregistré à … »). **Rien n'est supprimé pour de bon** : nœuds, blocs, versions, dessins et dossiers vont dans
  `D.trash` (corbeille + « ↶ Annuler »). **Images = fichiers séparés** `data/mes-portefeuilles/atelier-media/`
  (`POST/GET /api/atelier/media`, noms générés par le serveur, JAMAIS supprimées, copiées aussi dans Documents).
  **Règle absolue : ne jamais écrire ce fichier à la main ; tests sur instance jetable `-StoreDir <tmp>` avec des noms factices.**
- **Stylo d'écran** (`js/stylo.js`, toutes les pages) : bouton ✏️ en bas à gauche ou Alt+D ; stylo, surligneur, laser (s'efface
  seul), « 🖱 Cliquer dessous », C = effacer, Ctrl+Z, Échap. Éphémère. Les dessins GARDÉS avec une carte = bouton « 🖌 Dessin »
  de l'Atelier (`version.strokes`, coordonnées de la carte).
- **Serveur v=12** : `/api/atelier/media`, store `atelier` (corps ≤ 12 Mo), **cache TradingView** : chaque réponse de
  `/api/tv/snapshot` est gardée dans `data/mes-portefeuilles/cache-tv/` ; `cached=1` = réponse immédiate du cache ; si TradingView
  ne répond pas (2 essais) la dernière réponse connue revient avec `stale:true`. `/api/tv/memo` = fichier des fiches à la demande
  et des symboles trouvés (`wolfTvOnDemand`, `wolfTvSymbolMap` ne dépendent plus du port). Côté appli (`tvLiveRefresh`) : cache
  affiché tout de suite, puis direct ; l'état est écrit à côté du nom (« en direct à … », « chiffres gardés du … », ou l'erreur).
- **Divers du 2026-11-10** : le déverrouillage PEA/CTO n'est plus mémorisé (reverrouillé et flouté à chaque ouverture) ; la
  calculatrice EV/EBITDA n'apparaît que pour la méthode EV/EBITDA (le calcul libre reste) ; garde-fou responsive global
  (`:where(#dashboard …) :where(*){min-width:0}` en fin de `style.css`, spécificité nulle) qui supprime les débordements
  horizontaux des grilles (Analyse à ~900 px, scénarios à ~620 px).

### Site public, appli téléphone, Google Sheet (2026-11-11)
- **Démarrage sans Google Sheet** : `loadAllDataFromAppsScript()` ne lit plus que `loadTvAnalyse()` (data/tv-analyse.json, sinon
  data/public/tv-analyse.json). Le Google Sheet (relais Apps Script) ne sert plus QU'À la Macroéconomie et n'est lu qu'à la
  première ouverture d'une page Macro (`ensureMacroData()` dans `switchPage`, avec FRED et les ETF sectoriels). Les onglets
  Sheet « WOLF Portefeuille » et « SYNTHESE PORTEFEUILLE » ne sont plus lus.
- **Onglet Analyse en ligne** : la publication ajoute `data/public/prices/<SYMBOLE>.json` (clôtures hebdo TradingView depuis 2006,
  `tv-data/publish_prices.py`) et `data/public/logos.json` (logos TradingView) ; `loadTvWeeklyPrices()` (app.js) sert le graphique
  boursier (serveur local sur le PC, copie publiée en ligne). Logos ronds : `drawLogoInCircle()` (TradingView = remplit le rond,
  autres = entiers dans le cercle) + règles CSS « LOGOS RONDS » en fin de style.css.
- **Site public** (GitHub Pages) = lecture seule de copies dans `data/public/` (versionnées), faites par le bouton
  « 🌐 Publier en ligne » (`js/publier.js`, serveur v=13 `/api/publish/file` + `/api/publish/go`, qui fait `git commit` +
  `git push` de `data/public` seulement) : Wolf Portfolio SEUL (`MP_UI.publicSnapshot`, jamais PEA/CTO), Atelier (sans
  corbeille) + images citées, Prix par secteur (`js/liste-prix.js`), données Analyse. Sans serveur local, `mes-portefeuilles.js`,
  `atelier.js`, `liste-prix.js` passent en `RO` (lecture seule). Appli installable : `manifest.webmanifest`, `icons/`, pas de
  service worker ; la page se recharge seule si `index.html` annonce une nouvelle version (`js/publier.js` : vérifié à l'ouverture, au retour sur l'appli et toutes les 10 min ; rechargement sur une adresse neuve `?maj=…` car GitHub Pages garde la page 10 min en cache, une seule tentative par version et par 2 min, message « ✔ Appli mise à jour »).

- **Téléphone à jour tout seul (2026-12-02, serveur v=27)** : avant, rien ne partait sans clic sur « 🌐 Publier en ligne ». Maintenant
  `autoPublish()` (js/publier.js) envoie le Wolf Portfolio SEUL (`MP_UI.publicSnapshotQuiet`, fichier relu, jamais PEA/CTO, revérifié par le
  serveur) 15 s après chaque enregistrement (événement `wolf:saved`), à l'ouverture sur le PC s'il a changé, et toutes les 6 h. Cible :
  branche `donnees-publiques` (un seul commit remplacé, `Handle-PublishAuto`, index git temporaire : ni master ni le code touchés). Le site
  en ligne lit `wolfPublicCopy()` (app.js) = la plus récente de cette branche (cache GitHub 5 min) et de `data/public/`, puis relit les cours
  EN DIRECT sur le scanner TradingView (`livePricesRO`, `tvRawSnapshot` quand `TV_ONLINE`), aussi à chaque retour sur l'appli. Prix par
  secteur (`AUTO_PRIX = false`), Atelier et historiques de l'onglet Analyse : toujours au clic. Le correctif a été mis sur master SEUL
  (sans Le Live), puis master fusionné dans la branche de travail pour que « Publier en ligne » continue de passer.

- **Perso et shorts sur le téléphone (2026-12-19, serveur v=28)** : (1) **PEA / CTO / épargne / SCPI** partent vers le téléphone
  CHIFFRÉS (`js/coffre.js` = `WOLF_COFFRE` : AES-GCM 256 bits). **Pas de phrase secrète** (refusée par l'utilisateur : « 4242 et c'est fini ») :
  le PC tire une clé ALÉATOIRE (`newKey`, localStorage `wolfCoffrePc`, `kind:'cle'`, PAS dans `KEYS`) et la donne au téléphone UNE fois par un
  lien `https://maxence-stats.github.io/wolf-analysis/#cle=<id>.<clé>` (après le « # » : jamais envoyé au serveur ; `readLink` la range dans
  `wolfCoffreTel` puis efface le « # », aussi sur `hashchange`). Bouton « 📱 Perso sur le téléphone » de Mes portefeuilles (code Perso requis) :
  lien, « 📋 Copier », « ✉ Par mail », « Nouvelle clé » (l'ancien lien ne sert plus), « Arrêter l'envoi ». Téléphone : carte « Mon patrimoine »
  + verrou, code **4242** (simple cache-écran ; la clé, elle, est impossible à deviner — 4242 seul se casserait en quelques secondes),
  reverrouillé à chaque ouverture, lecture seule, copie déchiffrée en mémoire seulement (`mergePerso`). `autoPublish` envoie `perso.enc.json`
  (`MP_UI.persoSnapshotQuiet` puis `seal`), ou `{off:true}` si désactivé ; le serveur REFUSE tout `perso.enc.json` qui contient autre chose que les champs du coffre.
  (2) **Studio sur téléphone** : le websocket TradingView refuse tout autre site (vérifié) → le PC envoie les clôtures HEBDO ajustées
  d'un univers de titres (`priceUniverse` : Analyse, `data/tv-watchlists.json`, Prix par secteur, Wolf, Studio, Tier list, indices et
  matières premières ; JAMAIS les titres seulement en PEA/CTO), relues en arrière-plan (`/api/publish/autoprices` → processus
  `publish_prices.py --symbols-file --no-logos`, par paquets de 120, toutes les 20 h) dans `publication-auto/prices/`, envoyées sur
  `donnees-publiques` avec `studio.json` (miniatures + programmes) et `stk/<clé>.png` (loups des shorts). `js/telephone.js` répond en
  ligne à `/api/tv/history?…&adj=1` (cours publiés + cours du moment du scanner) et `/api/tv/search` (scanner, actions/ETF/indices).
  Studio en ligne (`PHONE`) : réglages des shorts dans localStorage `wolfStudioTel`, caméra avant, bouton « 📱 Plein écran pour filmer »
  (`enterShoot` : aperçu plein écran, ◀ ⏺ ▶ ✕ et prompteur en surimpression NON filmés ; TRÉPIED : écran gardé allumé (Wake Lock), compte à rebours 3 / 5 / 10 s (`⏱`, localStorage `wolfStudioCd`), télécommande Bluetooth = volume +/−, Entrée, lecture/pause : 1er appui = enregistrer, puis étape suivante ; toucher l'image = étape suivante), à la fin « 📤 Enregistrer / partager »
  (`navigator.share`). Testé le 2026-12-19 (simulation téléphone) : 13 modèles sur 15 OK ; « Fiche thèse » reste PC seulement (aperçus
  non publiés : ils montrent le verdict) — CORRIGÉ le 2026-12-21 (serveur v=29) : `fiches.enc.json` = fiches + 2 aperçus JPEG 720 px, CHIFFRÉS avec la clé du perso (`fichesCopy` dans publier.js, lu par `FICHES_UI.load` hors PC) ; rien ne part sans « 📱 Perso sur le téléphone ». Un titre hors univers n'a pas de cours sur le téléphone (message explicite).
  **Clé du coffre partagée (2026-12-21)** : `wolfCoffrePc` est dans `KEYS` (store `navigateur`), donc commune à tous les navigateurs / profils du PC. Un navigateur SANS clé n'envoie plus rien (avant : il remplaçait perso et fiches du téléphone par une copie vide « arrêtée ») ; seul « Arrêter l'envoi » (`{kind:'stop'}`) retire la copie en ligne. Nouvelle fiche thèse = envoyée seule au prochain passage de l'envoi automatique (≤ 30 min, appli ouverte sur le PC).

### Logo, paniers, publications (2026-11-11)
- **Logo unique = tête de loup `data/wolf-tete.png`** (fournie par l'utilisateur, « garde celui-ci pour tout le site ») : barre de
  marque, pieds de zoom, exports, `WOLF_LOGO_URL`, icônes de l'appli (`icons/`, fond #0D1013). Plus de logo postimg.
- **Paniers d'export 🧺 masqués** (CSS en fin de style.css, code conservé) : les publications passeront par un onglet dédié.
- **Onglet « 📣 Publications » (fait, 2026-11-11, `js/publications.js`, CSS `.pb-*`, page `#pagePublications`)** : 15 modèles
  (Portefeuille : transaction, récap semaine/mois, composition, bilan des positions, dividende versé, publication des résultats,
  performance d'une action ; Entreprises : valorisation, classement comparatif, duel 1 000 €, historique d'un chiffre ; Agenda :
  résultats à venir, verdict, bonnes affaires du secteur, carte de l'Atelier). Posts DESSINÉS sur canvas (PNG 1080 px, carré
  1080 / portrait 1350 / story 1920), blocs à hauteur connue répartis par `compose()` (une liste perd des lignes si ça déborde).
  **Style VALIDÉ le 2026-11-11 (maquette https://claude.ai/artifact/BJeSzekJZektRW5WmngoaG)** : titres Anton en capitales SANS
  ACCENTS (`up()`), surlignage or (sous-titre), logos en grand (tuile arrondie ou rond + anneau or, badges 1-2-3), gros chiffres
  Anton, fond uni #121418 à quadrillage léger, signature DISCRÈTE en bas (tête de loup + « Wolf Academy Invest », sans pastille).
  Rejeté : Roboto Slab / Lora / JetBrains Mono, petites étiquettes espacées, filets (« trop Claude Code »). Récap = barres Wolf vs
  CAC 40 vs S&P 500 + logos des opérations. Logos TradingView chargés en CORS (jamais d'image sans CORS : sinon export impossible).
  **Ajouts (2026-11-11, suite)** : PLUS de quadrillage ; 4 thèmes au choix (`THEMES` : Nuit, Blanc, Beige, Or — surlignage inversé
  noir/or sur fond clair, `setTheme()`) ; TOUS les textes et chiffres d'un post sont modifiables (`P.t(clé, libellé, valeur)` dans
  chaque bloc, panneau « ✏ Modifier les textes et chiffres », corrections dans `ui.opts.ov`, effacées si on change de donnée) ;
  `P.info` = encadré de vérification (source des chiffres ; pour les résultats : « à vérifier sur le communiqué » + chiffres bruts) ;
  Valorisation : source AU CHOIX, « Prix par secteur » (ta simulation : pessimiste / réaliste / optimiste, `PRIX_UI.pubItems().sc`)
  ou « Fiche Analyse » ; Performance d'une action affiche le logo. Thème par défaut : BEIGE (choix de l'utilisateur).
  **Règles de l'utilisateur (2026-11-11)** : Transaction = performance en % + dates d'achat et de vente (durée), JAMAIS de montant
  en euros ni de « % par an » ; les posts « Prix par secteur » (ex-« bonnes affaires ») et Valorisation prennent les chiffres SAISIS
  dans Prix par secteur, scénario CHOISI par l'utilisateur, entreprises cochées par lui (rien d'estimé par l'appli ; `P.info`
  détaille base × multiple) ; Résultats à venir sans BPA attendu. `compose()` garantit qu'aucun bloc ne passe sous la signature
  (blocs réductibles via `shrink()`, vérifié sur 16 cas × 3 formats avec `canvas._layout`).
  WOLF PORTFOLIO SEULEMENT (jamais PEA/CTO). Boutons « 📤 » : journal et mois par mois du Wolf (mes-portefeuilles), tag
  « 📤 Publier » de l'onglet Analyse, menu ⋯ d'une carte de l'Atelier, en-tête de secteur de Prix par secteur ->
  `WOLF_PUB.open(modèle, réglages)`. Réglages gardés par modèle (localStorage `wolfPubPrefs`, simple confort).
  Données exposées pour ça : `PRIX_UI.pubItems()`, `ATELIER_UI.tvRowsFor`. Serveur v=18 : snapshot + champs résultats. TradingView donne `earnings_release_next_date`, `earnings_per_share_forecast_next_fq`,
  `revenue_forecast_next_fq`, et après publication `eps_surprise_percent_fq` (verdict « Battu / Manqué » possible).

### Onglet « 🎬 Studio » — miniatures YouTube + short Wolf Portfolio (fait, 2026-11-12)
`#pageStudio`, `js/studio.js`, CSS `.sd-*` en fin de style.css. Validé sur maquettes : miniatures
https://claude.ai/artifact/B4bfYADeVQL6G83Q4kJ6WX (17 modèles, 45 mises en page), short https://claude.ai/artifact/Gg5cj3sSavP5FRYf14QgSL.
- **Miniatures (1280×720)** : style des miniatures de l'utilisateur = encadrés JAUNE `#EEFF41` texte noir, titres Anton blancs à contour
  noir, logos en tuiles blanches, loup à droite. Textes SANS ACCENTS (`up()`), 5 mots max, coin bas droit libre (durée YouTube, case
  « Zone de la durée »), aperçus à 360 px et 168 px. Chiffres CALCULÉS (cours TradingView `/api/tv/history` hebdo depuis 2016 : baisse
  depuis le plus haut, duel, « si tu avais investi » ; rendements `dividends_yield_current` ; Wolf via `MP_ENGINE` : composition, valeur,
  gain, performance mois / année / depuis le début vs CAC / S&P) mais champs « calculé, modifiable » (vide = calcul). Tier list = `tierListStore`.
  Logos : recherche TradingView `/api/tv/search?all=1` (toute action ou ETF) + logos IA (`data/ai-logos/`) + « € ». PNG téléchargé ;
  « 💾 Enregistrer » = bibliothèque (`items`, aperçu JPEG 320 px), corbeille + restauration.
- **Loups** = banque de l'utilisateur `Bureau\Wolf Academy\IMAGE DE MARQUE ET TAMPLATE\BANQUE DIMAGES` (633 images), LUE seulement par le
  serveur : `GET /api/studio/wolves` (liste), `GET /api/studio/wolf?f=<chemin relatif>&s=t|f` (versions allégées 384 / 1280 px en cache
  `data/mes-portefeuilles/studio-cache/`, nom décodé en UTF-8 depuis l'URL brute : `QueryString` abîme les accents). 28 poses nommées
  (`POSES` dans studio.js, choisies avec l'utilisateur : pointe, loupe, jumelles, stop, boxe…). « Mes images » = upload `/api/atelier/media`.
  « Taille du loup » réduit le loup (l'utilisateur préfère le loup coupé à une bande noire : réglage manuel seulement).
- **Short** (1080×1920) : 7 scènes (accroche, Wolf vs indices, depuis le début, opération de la semaine, top & flop, composition, fin),
  cochables, ordonnables, durée et texte du prompteur par scène ; webcam en bulle / écran partagé / sans ; thèmes Beige / Nuit / Or ;
  semaine en cours ou précédente. « ⏺ Enregistrer » : 3-2-1 puis `canvas.captureStream(30)` + micro (`getUserMedia`) → `MediaRecorder`
  (MP4 si le navigateur sait, sinon WebM) → fichier téléchargé. Ne JAMAIS appeler `view()` pendant l'enregistrement (le canvas filmé
  serait remplacé). Pas de ffmpeg sur le PC (vérifié) : la conversion WebM → MP4 éventuelle reste à faire.
- **Données = FICHIER** `data/mes-portefeuilles/studio.json` (store `studio`, serveur v=20) : `{items:{id:{tpl,state,title,preview,…}},
  custom:[images ajoutées], short:{réglages}, trash:[]}` ; le serveur refuse toute disparition d'`items.<id>` non déclarée dans `deleted`.
  Panneau « 🛟 Sauvegardes » : store « studio » ajouté. Testé sur instance jetable (`-StoreDir`, copie de portefeuilles.json) le 2026-11-12.
- **Suite du 2026-11-12** : loups cadrés par le HAUT (banque en 3:2, plus haute que le 16:9 : oreilles entières), réglage « Position du
  loup » ; galerie des modèles SOUS l'éditeur (aperçus) ; favoris de la banque (`D.fav` dans studio.json, ☆ au survol).
  **2e banque (serveur v=21)** : `Bureau\Wolf Academy\BANQUE VISUELS CHATGPT` (602 images) servie avec le préfixe `VISUELS/` ; un PNG
  à canal alpha est mis en cache en PNG (transparence gardée). Stickers = loups détourés (9 expressions + 23 emojis, table `STK`).
  PowerShell ne distingue pas `$WolfBank` de `$wolfBank` : tester un paramètre avec `$PSBoundParameters.ContainsKey`.
- **Shorts = 6 modèles** (`FMT` dans le module SHORT) : Récap de la semaine (l'ancien, réglages à la racine de `D.short`), Écran partagé
  (`getDisplayMedia`, écran en haut + webcam dessous, zoom ×1,5-3 sur une zone), Je t'explique (points révélés un par un), Action qui
  chute (plus haut / chute / pourquoi / opportunité ?), Valorisation (les 3 scénarios SAISIS dans Prix par secteur, posés un par un sur
  une échelle face au cours, puis étape « Sur le graphique » : cours TradingView hebdo + 3 lignes de scénarios + zone d'achat < 80 % du réaliste, période `p.gyrs`), Mon achat / ma vente (opération du Wolf, jamais PEA/CTO). Réglages par modèle dans `D.short.fx[modèle]`.
  **Avance à la main** (case par modèle) : chaque étape joue son animation puis RESTE affichée ; → / PageDown / clic sur l'aperçu =
  suivante, ← = précédente. **Espace = FIGER l'écran (animations), l'enregistrement continue** (webcam et voix) — demande explicite :
  ce n'est PAS une pause de l'enregistrement. Rien de ce qui est hors du canvas n'est filmé. Texte de publication YouTube / Facebook
  avec hashtags généré par modèle. `STUDIO_UI._short._seek(i, p)` rend une étape figée (tests).
- **Refonte du 2026-11-13 (demande : « tout comparer au cours »)** : Valorisation = intro, puis étapes SUR LE GRAPHIQUE (`drawValoChart`) :
  cours (2 ans par défaut), pessimiste / réaliste / optimiste en lignes pointillées + dégradé rouge → jaune → vert qui grandit, verdict
  (« Trop chère ? » si cours ≥ +15 % du réaliste, « En solde ? » ≤ −15 %, sinon « Au juste prix ? », modifiable `p.verdictT`) avec
  « +49 % au-dessus de mon prix juste ». Achat/Vente (`drawTransChart`) : point d'achat puis de vente sur le cours hebdo (période
  détenue en vert / rouge, prix RÉELLEMENT payés `op.px`), performance sous le graphique, page « Le bilan » facultative. Sans cours :
  anciennes pages. `history()` garde les dates (`histD`). Miniature **« Analyse hebdo »** (`hebdoW`, 1re de la galerie) : loup au
  casque DORÉ si le Wolf monte cette semaine, ROUGE s'il baisse (`poseOf`, réglage « Ambiance »), semaine, performance vs CAC 40,
  logos = opérations de la semaine (`wolfFacts().week/wk/weekOps`). Jusqu'à 6 entreprises (mise en page C en grille).
  **2026-11-14** : le champ Entreprises de l'Analyse hebdo = 6 CASES numérotées (champ `L` avec option `{slots:1}`, une recherche
  par case) + « ⇩ Remplir avec le Sommaire hebdo » (`{fromProg:1}`, programme + watchlist/portefeuille). 3 modèles nourris par le
  programme du Sommaire hebdo (`t.prog`, `progOf`/`progItems`/`progOps`, champ de type `prog` = choix du programme, vide = le plus
  récent ; étiquettes en pastilles `tagChip`) : « Au programme » (grille / Watchlist | Portefeuille / question + « ? »), « Mes
  mouvements de la semaine » (lignes étiquetées Achetée / Vendue / Renforcée / Allégée, logos cochés / barrés), « X actions à la loupe ».
- **6 nouveaux shorts (2026-11-13)**, tracés dans `DRAW2` : Résultats trimestriels (snapshot TradingView FRAIS : `earnings_release_date`,
  `earnings_per_share_fq` / `_forecast_fq`, `revenue_fq` / `_forecast_fq`, chaque chiffre corrigeable à la main `p.epsA…` via `resV`,
  tampon Battu / Manqué / Conforme à ±1 %, réaction du cours depuis la publication), Duel (base 100, couronne), Dividende (rendement,
  `dps_common_stock_prim_issue_fy_h` en barres, hausse annuelle, années sans baisse, revenu pour X €), Si tu avais investi, Mon
  portefeuille en 30 s (Wolf seul, aucun montant en €), Garde ou poubelle (`p.items` ≤ 8 : verdict garde / poubelle / surveille /
  renforce, raison, nom modifiable ; tampon, la carte tombe dans la poubelle, récap, « Si je ne devais en garder qu'une » + couronne).
  `pp.nomA` = nom affiché raccourci. Recherche d'entreprise par champ (`coPick(label, clé)`, clé `add` = ajouter à la liste).
- **2026-11-15** : bulle webcam des shorts À DROITE par défaut (`bubble()`, réglage « Place de la bulle » `cfg.bpos` : droite / droite plus haut /
  centre / gauche) car en bas à gauche YouTube écrit titre et chaîne par-dessus. Short **« 📣 Nouvelle vidéo »** (`annonce`) : ta tête en bulle EN
  HAUT, une miniature ENREGISTRÉE du Studio (choix `p.item`, redessinée en grand via `prep`/`render`, repli sur l'aperçu), flèche qui bouge sous la
  miniature + « Clique sur la vidéo ». Miniature **« Entreprise à la une »** (`focus`, 3 versions : logo géant / grand rond `discLogo` / nom géant).
  **« Mes mouvements de la semaine » refait** : 2 logos « Je vends → J'achète » (`sell`/`buy`, vides = étiquettes du programme, `progOpt`),
  flèche pleine `blockArrow`. Croix « barré » plus fine (0,055). Erreur à éviter : versions D / E logo au centre, flèche de C refaite.
  Toutes les miniatures : « Loup vers la droite » (`st.wx`, px) et « Filtre de couleur » (`st.flt` r/R/v/V, mode `screen` : le fond se colore,
  le loup blanc reste clair). Les modèles ne s'adressent plus par indice (`TP(id)`).
- **Miniature « À contre-courant » (2026-11-28, `id: 'contre'`, maquettes https://claude.ai/artifact/2jUPiwSMBoWXSTXz3asgXd :
  S1 + T1-T4 retenues)** : fond = image de l'utilisateur `data/studio/a-contre-courant.webp` (loup qui rame à contre-courant), PAS la
  banque de loups (option `ownBg` d'un modèle : `render` l'appelle à la place de `bg()`, le panneau « Loup » est masqué). Panneau
  sombre incliné à gauche + liseré de couleur (jaune / or / orange), texte SANS contour et jamais sur le loup (`accBg`, `accTag`,
  `accTitle`, `accMid`, `accFoot`). Champs : épisode, nom de série, titre sur 3 lignes (la 3e en couleur), accroche, 4 entreprises
  max, secteur, petite ligne. Mises en page : A titre seul (S1), B logo + secteur, C secteur + 4 logos, D question + logo (vide =
  baisse depuis le plus haut calculée), E match final 2 logos. L'utilisateur trouvait le texte trop gros sur les essais V1-V6 : rester
  autour de 84-104 px pour le titre.
- **Flou des logos + nouvelles mises en page (2026-12-06, maquettes https://claude.ai/artifact/NeMgSVhZ6qYRr5DR7WGEDt)** : `tile()` floute
  un logo marqué `it.hid` (ou `o.hid`) et pose un gros « ? » blanc ; bouton « Flouter » sur chaque logo des champs Entreprises de tous les
  modèles (`hidBtn`, `data-sd-hid`). « X actions à la loupe » (`progCount`) : cases d'entreprises (vides = programme), champ « Flouter » par
  position (`s.blur`, `loupeItems`), mises en page C (titre sur une ligne + 2 × 2 géant), D (titre géant + rangée, 3 conseillé : 4 déborde
  sur le loup), E (gros chiffre jaune, titre agrandi). « Entreprise à la une » : D logo XXL penché, E logo sous une loupe dessinée
  (`loupeLogo`) avec 4 textes, F chiffre choc (vide = baisse depuis le plus haut, période `yrs`), G tampon verdict (`stampBox`, champ `tp`).
- **🎞 Parcours vidéo (2026-12-06, 4e onglet du Studio, module `PARC`, CSS `.pc-*`)** : on choisit une miniature ENREGISTRÉE ; ses
  entreprises (champs Entreprises, ou programme du Sommaire pour « X actions à la loupe », `itemsOf`) deviennent les étapes d'une scène
  1600×900 à montrer en vidéo : cartes numérotées reliées par un trait qui se remplit, logos floutés + « ? », découverte une par une
  (→ / Espace / clic sur la scène = suivante, ← = recacher, clic sur une carte = la montrer), nom en grand en bas, ⛶ plein écran.
  Bouton « 🎞 Parcours vidéo » à côté de « Télécharger le PNG » d'une miniature enregistrée. Seuls le titre affiché et l'option « partir de
  la miniature » (logos non floutés déjà découverts) sont gardés, dans `items.<id>.parc` de studio.json.
  « ⇤ Masquer le choix » cache la colonne des miniatures (localStorage `wolfStudioParcSide`) : flèches au clavier sans plein écran.
  Pas d'« ACTION n » (ni sous les cartes cachées ni en bas) ; noms sous les cartes plus petits, 2 lignes au plus.
- **Nom affiché modifiable** (2026-12-06) : dans les champs Entreprises, le nom d'un logo est une case à modifier (« Hermès » au lieu de
  « Hermès International SA ») ; gardé dans `it.alias`, que `nameOf` lit en premier (miniatures, shorts, parcours). Vide = nom TradingView.
- **Short « 📄 Fiche thèse » (2026-11-15, `FMT.fiche`, `LOAD.fiche`, `DRAW2.fiche`)** : pub d'une fiche thèse (store `fiches`,
  maquette validée https://claude.ai/artifact/RMcsgjLGNBi2PBckEkGd8V). On CHOISIT la fiche (`p.id`) ; tout le reste est automatique et
  identique pour toutes les entreprises (aucun texte propre à une entreprise écrit en dur) : 4 étapes = graphique (logo, nom, capitalisation
  `market_cap_basic`, cours hebdo TradingView, plus haut, tampon de la chute) / « J'ai épluché ses rapports annuels · free cash flow · Vraie
  opportunité ? » / les 2 aperçus de la fiche qui grossissent, rétrécissent et se balancent avec une lueur (verdict JAMAIS montré, pas de
  « mon avis tranché ») + « Gratuite + newsletter » + flèche « Lien juste en dessous » / « Tu as déjà eu X en portefeuille ? Oui / Non ».
  Textes modifiables (case vidée = texte par défaut). 1re ouverture = webcam « Écran partagé (toi en haut) ». Thèmes Beige / Nuit / Or.
  Mouvements continus sur l'horloge `tw` (tourne même quand l'étape est finie en mode à la main ; `tt`, lui, s'arrête). Texte YouTube avec
  les 3 liens (Discord, fiche `p.url`, kit).
- **Sommaire de l'analyse hebdo (2026-11-13, onglet « 🗓 Sommaire hebdo » du Studio, module `PROG`)** : maquette validée
  https://claude.ai/artifact/PFPaha6LoET5dQJABiD8j9 (artboard Sommaire-Hebdo). Image 1920×1080 SANS loup en fond : titre « Au programme »,
  semaine, deux rectangles arrondis « Ma watchlist » / « Mon portefeuille », 10 entreprises au plus chacun, étiquette facultative
  (`PROG.TAGS` : Achetée, Vendue, Renforcée, Allégée, Résultats, Dividende, Valorisation, Sous surveillance, Nouveau), thèmes Nuit / Beige / Or.
  Propositions : onglet Watchlist (`watchlistStore`) et Wolf Portfolio (`wolfFacts`). Programmes gardés dans studio.json `D.progs` (aperçu
  JPEG, corbeille `D.progTrash`). « En faire un short » ouvre le modèle de short `programme` (une entreprise de plus à chaque →).
  Maquettes de la suite (à coder) : Macro A v3 (graphiques actuels gardés en grand + rotation des flux 1m/3m/6m/1a), Analyse v3 (8 ratios,
  graphique cours + régression ±1σ ±2σ, graphique valorisation à zones, 8 historiques 3 par ligne), Valorisation (validée).

### Onglet « 🎙 Le Live » — live YouTube du mardi « Le Loup à contre-courant » (fait, 2026-11-22)
`#pageLive`, `js/live.js` (`window.LIVE_UI`), CSS `.lv-*` en fin de style.css, loups `data/live/loup_*.png`. Maquette validée :
https://claude.ai/artifact/LcSq6vTYCVsppyiqGp6dcb. Une SAISON = une NICHE boudée (pas un grand secteur : « chariots élévateurs », pas
« l'industrie »), 4 mardis, 1 entreprise par mardi, match final, gagnante couronnée puis suivie (« J'avais raison ? », perf vs S&P 500).
- **Faits préparés, jugement en direct** : ChatGPT fait les recherches CHAQUE SEMAINE avec les prompts de `docs/prompts-live-chatgpt.md`
  (SAISON avant le mardi 1, LIVE chaque semaine ; l'onglet les copie avec l'industrie / l'entreprise déjà remplies : il lit les 2 premiers
  blocs ``` du fichier, ne pas en ajouter avant eux). Réponse = JSON contrat `wolf-live/1` (type saison ou entreprise), collé dans
  « 📥 Importer » (`parseDossier` tolère ```json et texte autour ; `checkDossier` signale sans refuser : sources vides, liens, dates).
  Ancien dossier gardé dans `it.oldDossiers`. ChatGPT ne fournit JAMAIS cours ni ratios du jour.
- **Radar à contre-courant** : scanner public TradingView depuis le navigateur (US + Europe, > 2 Md$, cotation principale), médiane par
  `industry` (≥ 6 sociétés) : 1 an, sous le plus haut 1 an, 3 mois.
- **Mode live** : scène 1600×900 mise à l'échelle (`#lvStageWrap`), 9 étapes + verdict (← → / Échap), stylo d'écran Alt+D par-dessus.
  Graphiques SVG maison (cours hebdo TradingView `loadTvWeeklyPricesRaw`, régression ±1σ ±2σ, MM 200 semaines), cours `tvFetchSnapshot`.
  Valorisation « en gros » : type d'entreprise -> méthode (FCF / BPA moyen 5 ans × PER / EBITDA moyen 5 ans × EV/EBITDA − dette / P/B),
  le chat fixe le multiple pessimiste, le loup le réaliste ; base et dette par action vérifiées en mode préparation (`it.prep`).
  **Wolf Score = grille du skill wolf-analyse** (constante `WS`, 27 critères, « ? » = moitié), rempli à l'étape 9 seulement, preuves du
  dossier en rappel ; notes proposées et verdict de ChatGPT cachés jusqu'au bouton « Révéler ». Prompteur = fenêtre à part (`a_dire`).
- **Données = FICHIER** `data/mes-portefeuilles/live.json` (store `live`, serveur v=26) : `items.<id>` = saisons (`kind:'saison'`, `order`,
  `dossier`, `winner:{id,date,cours}`) et entreprises (`kind:'entreprise'`, `dossier`, `prep`, `extraits`, `live` = tout ce qui est coché
  en direct) ; disparition d'un item refusée sans `deleted` ; corbeille `trash` + « ↶ Annuler ». Testé le 2026-11-22 sur instance jetable
  (`-StoreDir` temporaire, noms factices TESTCO).
- **Visuels (2026-11-22)** : ChatGPT ne fait que DÉCRIRE les images (`visuels_a_trouver`, jamais de lien) ; Claude les trouve sur les
  sites officiels avec le skill **`wolf-live-images`** (~/.claude/skills), les envoie au serveur (`POST /api/atelier/media`, en-tête
  Origin du port local), écrit `dossier-complet-<date>.json` dans `Desktop\Wolf Academy\LIVE\<saison>\<entreprise>\` et **l'IMPORTE LUI-MÊME**
  par l'import de l'appli (navigateur intégré, décision de l'utilisateur 2026-11-22 : « moi j'ai rien à faire ») ; « 📂 Choisir un fichier »
  importe désormais tout de suite (avant, il fallait aussi cliquer « Importer » : un import de K+S s'était perdu ainsi). `it.images = [{id, f, quoi, etape ('metier' ou n°), credit, page}]` ; `f` doit
  être un nom de fichier rangé par le serveur (une adresse internet est ignorée). Écran « Ce qu'elle fait » (id `'metier'`, après le
  pari d'entrée : mosaïque des 4 premières images `metier`), bouton « 🖼 Visuels (n) » + visionneuse sur les autres étapes, section
  « 🖼 Les visuels » en préparation (fichiers, Ctrl+V, adresse via /api/atelier/fetch ; retirer = `imagesTrash`). Les étapes gardent
  leur numéro (le prompt s'y réfère), l'affichage numérote par position (11 écrans).
- **Étape 5 = valorisation de l'onglet VALORISATION (2026-11-22, demande de l'utilisateur)** : `valoFromTab` lit
  `objectifsFile.courant[nom][méthode]` (sinon le dernier objectif enregistré), méthode la plus récemment réglée par défaut,
  pastilles pour changer (`live.valoMeth`) ; prix = base × multiple (EV/EBITDA : − dette nette TradingView par action) pour
  pessimiste / réaliste / optimiste. « Refaire en direct » (`live.valoLive`) revient au calcul du live (multiples du chat / du loup).
  Rien n'est écrit dans l'onglet Valorisation. Écrans d'ouverture : `branches` (grand secteur, `GRANDS_SECTEURS` : Chimie = 7
  branches fixes), `secteur` (niches du dossier SAISON), `chaine` (chaîne de valeur), logos TradingView par nom (`coChip`).
- **Écran « Comment c'est fabriqué » (id `'process'`, 2026-11-22, demande de l'utilisateur)** : juste après « Ce qu'elle fait »,
  le procédé de fabrication en 3 à 6 cartes (photo, numéro, titre, 2 phrases simples, flèches) + un chiffre clé + un encart + la bulle
  du loup. Données = `it.process` (paquet `{"contrat":"wolf-live/1","type":"process", entreprise, sym, titre, sous_titre,
  etapes:[{titre, texte, f, credit, page}], chiffre:{label, valeur, texte}, encart:{titre, texte, f}, bulle, a_dire:[…], sources}`),
  importé par « 📥 Importer » de l'entreprise (ancien procédé gardé dans `it.oldProcess`) ; repli sur `dossier.etape_process`. Images
  `etape:'process'`, `a_dire` au prompteur. Claude cherche les photos sur le site officiel, les envoie au serveur et IMPORTE le paquet
  lui-même (« explique le procédé de X dans le live »). Fait pour K+S (kpluss.com) : paquet dans `Desktop\Wolf Academy\LIVE\…\K+S\`.
- **Skill `prompt-live` (2026-11-22, ~/.claude/skills)** : dès que l'utilisateur donne le dossier ChatGPT d'une entreprise, Claude
  importe, PUIS finit la recherche lui-même (sans qu'on le demande) : rapport annuel + site officiel → paquet `{"type":"complement",
  metier, produits, produits_a_dire, process}` importé par « 📥 Importer ». Écrans : **« Ce qu'elle fait »** enrichi (`it.metierPlus` :
  2-3 pôles avec part du CA, sous-familles en %, place dans le monde, régions ; sinon l'ancienne mosaïque), **« Ce qu'elle vend »**
  (id `'produits'`, `it.produits` : 8 cartes photo + marques + usage + clients, `fit:"contain"` pour les paquets), puis « Comment c'est
  fabriqué ». Réimport : ancienne version dans `it.old`, anciens visuels produits/procédé dans `imagesTrash`. Wikimedia : téléchargé par
  le NAVIGATEUR (le terminal reçoit 429). Images ≤ 1600 px. Fait pour K+S (`complement-K+S-2026-11-22.json`).
- **Capitalisation boursière en EUROS partout (2026-11-23, demande de l'utilisateur)** : `capOf(sym)` / `capTxt(sym)` / `capFmt` dans
  live.js lisent `market_cap_basic` sur le scanner public TradingView avec `price_conversion: {to_currency:'eur'}` (TradingView convertit
  lui-même, vérifié : K+S 2,2 Md€, Yara 9,1 Md€, Nutrien 27,9 Md€), par lots, cache localStorage `wolfLiveCaps` 12 h (simple cache, pas
  dans `KEYS`). Affichée sur : cartes des entreprises de la saison, candidates, puces des écrans d'ouverture (`coChip` ; symbole trouvé
  par la recherche TradingView et mémorisé dans `wolfLiveCoSyms`, ou celui des entreprises de la saison), tuile « Capitalisation » du
  pari d'entrée, puces du Radar (même lecture du scanner). Rien à saisir.
- **Cours EN DIRECT (2026-11-23)** : avant, le live affichait le dernier relevé GARDÉ (`tvFetchSnapshot(sym, true)` = cache du
  serveur, parfois de la veille : 12,44 € au lieu de 11,85 €). Maintenant `tvLive(sym)` relit TradingView sans cache après le premier
  affichage, remplace la dernière clôture hebdo par le cours du moment, et `armLiveTick()` rafraîchit toutes les 60 s les écrans à
  cours (`LIVE_STEPS` = pari d'entrée, combien elle vaut, quand entrer, verdict) ; témoin « ● cours en direct · HH:MM » en tête de
  scène (`liveStamp`). « Cours du jour » du mode préparation aussi en direct.
- **Écran « Ses acquisitions » (id `'acquisitions'`, 2026-11-23)** : après « Comment c'est fabriqué ». 3-5 cartes chronologiques
  (ACHAT vert / VENTE rouge / EN COURS or / FUSION bleu : année, nom, montant, ce que c'est, ce que c'est devenu, photo ou année
  en grand) + chiffre clé + stratégie + bulle du loup. Données = `it.acquisitions` (paquet `complement`, clé `acquisitions`, skill
  prompt-live) ; repli sur le bloc `acquisitions.operations` du dossier ChatGPT. Le prompt LIVE de `docs/prompts-live-chatgpt.md`
  demande désormais `metier_detail` (activités en % du CA, marques grand public, parts de marché, régions) et `acquisitions`.
  K+S : Morton Salt 2009, Potash One 2011, vente du sel des Amériques 2021 (3,2 Md$), Qemetica 2026 (350-380 M€, ≈ 7× EBITDA).
- **Rentabilité, solidité, management (2026-11-23, `js/solidite.js` = `window.SOLIDITE`)** : TradingView (scanner public appelé depuis
  le navigateur, aucun changement du serveur) donne en valeur ACTUELLE le ROIC (`return_on_invested_capital_fq`), les marges, le quick
  ratio (`quick_ratio_fq`), la dette / fonds propres (`debt_to_equity_fq`), la rotation des actifs (`asset_turnover_current`) ; en
  HISTORIQUE annuel seulement CA, marge brute, EBITDA, résultat, BPA, dividende, FCF, dette totale, total de l'actif (aucune série
  `_fq_h`, pas d'historique du quick ratio, des fonds propres ni du ROIC : vérifié). Déduits : marges par année, rotation (CA ÷ actif),
  actions en circulation (résultat ÷ BPA dilué), payout (dividende ÷ BPA). (1) Onglet Analyse : bloc « Rentabilité & solidité
  financière » sous les ratios clés (`#solidGrid`, 6 cartes vert / or / rouge, valeur de l'exercice rappelée si elle s'écarte du
  12 mois). (2) Le Live, 3 écrans après « Ses acquisitions » : `management` (« Qui la dirige, qui la possède » : 4 dirigeants avec
  photo officielle, parcours, achats d'actions déclarés ; actionnariat en anneau, pays, gros porteurs — `it.management`), `solidite`
  (« Rentable et solide ? » : 6 tuiles + « L'évolution » au choix : séries TradingView + `it.ratiosHist` relevé par Claude dans les
  rapports annuels) et `histo` (« Ses chiffres dans le temps » : CA, actions en circulation, dividende + payout, 10 / 20 ans / Max).
  `management` et `ratios_historiques` arrivent par le paquet « complement » (skill prompt-live, étapes 5 ter / 5 quater). Fait pour
  K+S (`management-K+S-2026-11-23.json`). K+S : TradingView mélange 12 mois très positifs et exercice 2025 très négatif (dépréciation).
- **Saison réorganisée + chapitre « Comprendre » (2026-11-24, maquette https://claude.ai/artifact/VS6byzs87Q3VdssjsfVuQN)** :
  page de la saison = les entreprises TOUT EN HAUT, puis « Le grand secteur » aux branches CLIQUABLES (`branchHtml`, `sectorOf` ; la
  branche de la saison ouvre les sous-niches de `dossier.niches_etudiees`, chaque entreprise a un « ＋ » qui l'ajoute à la saison,
  symbole repris des candidates sinon recherche TradingView ; plus de limite de 4 mardis ; `s.branche` force la branche), puis le
  chapitre « Comprendre le secteur » : écrans COMMUNS à toute la saison, lancés en plein écran avant le live de son choix (`openComp`,
  `ui.comp`, ← → / Échap / prompteur `a_dire`). Données = `s.comprendre` (paquet Claude `{"contrat":"wolf-live/1","type":"comprendre",
  branche, titre, sources, ecrans}` importé depuis la page de la saison ; ancien chapitre gardé dans `s.oldComprendre`). Moteur générique
  (`cpBloc`) : blocs texte / chiffre / flux / nutriments / schema (`plante`, `evaporite`) / image / graphe (séries annuelles, base 100,
  marques) / perf (performance 1 an EN DIRECT des entreprises de la saison, scanner TradingView) / signaux (feu vert-orange-rouge, valeur
  relue EN DIRECT par `/api/tv/history` si `sym`, règle `{sens, vert, rouge}`). `**mot**` = en or. Fait pour la chimie agricole
  (8 écrans sourcés : plante, N-P-K, formation de la potasse, azote et gaz, phosphate et bétail, cycle Banque mondiale 2000-2026,
  hauts et bas, signaux maïs CBOT:ZC1! / TTF ICEENDEX:TFM1! / urée CBOT:UFV1!) : paquet dans `Desktop\Wolf Academy\LIVE\Engrais
  mineraux - azote potasse phosphates\comprendre-chimie-agricole-2026-11-24.json`. Pour une autre saison : « prépare le chapitre
  Comprendre de la saison » → Claude cherche, écrit le paquet et l'importe lui-même.
- **Type de valorisation « Trésorerie bitcoin » (2026-12-05)** : `TYPES_VALO.tresorerie_btc` (étape 5) = NAV nette par action (`TDB.navNow(sym)` de js/tableau-de-bord.js, MSTR seulement : BTC × prix du moment + trésorerie − dette − préférentielles ÷ actions de base) × P/NAV (0,9 / 1,15). Saison « Trésoreries Bitcoin » avec Strategy (dossier et complément écrits par Claude, sans ChatGPT : `Desktop\Wolf Academy\LIVE\Tresoreries Bitcoin\Strategy\`). Pour une société sans produit photographiable, les cartes produits sont des fiches graphiques maison (dites comme telles).
  **Écrans bitcoin (2026-12-05, maquette https://claude.ai/artifact/TrRRmHTPjPgHnjeCX27jEG)** : pour une société connue de `TDB.has(sym)` (MSTR), « Rentable et solide ? » devient « Solide face au bitcoin ? » (`btcSolidHtml` : P/NAV, mNAV, levier, BTC où l'actif net vaut 0, années de charges couvertes, BTC Yield, prix de revient vs BTC, prochaine échéance + « qui est payé en premier »), « Ses chiffres dans le temps » = BTC détenus, actions de base, satoshis par action, achats par an (`btcHistoHtml`), et l'étape 5 de type `tresorerie_btc` = actif net par action, prix d'entrée à −10/−15/−20 %, tableau BTC 30-200 k$ × multiple 0,7-2×, chat/loup (pas de 0,05) et objectif x5-x7 (`btcValoHtml`). Tout au prix du BTC du moment (`TDB.navNow` renvoie `c` = `calc()`, `data`, `navAt(P)`). Style plus sobre `.lv-sober` / `.lv-btc-*` (titres 44 px). Saison « Trésoreries Bitcoin » : dossier SAISON écrit par Claude (chaîne de valeur, branches, 6 candidates).
- **Live SOBRE (2026-12-05, demande de l'utilisateur : « trop gros, trop flash », « arrête ces conneries avec le chat, le loup »)** : plus AUCUN loup ni bulle sur les écrans (`bubble()` renvoie '', CSS `#lvStageWrap .lv-wolf{display:none}`), plus de question au public : étape « Devine le chiffre » retirée de `STEPS`, panneau « Le chat note aussi » retiré, « Le pari d'entrée » devient « En un coup d'œil », chat/loup -> Pessimiste/Réaliste (valorisation, verdict « Mon avis »). Bloc CSS « Le Live : version SOBRE » en fin de style.css (titres 44 px, chiffres en Plus Jakarta Sans). Pas de fausse image (cartes « ticker » faites maison) : une carte produit / procédé sans photo n'a plus de cadre vide (classe `noimg`). Chapitre Comprendre « Trésoreries bitcoin » (6 écrans) : `Desktop\Wolf Academy\LIVE\Tresoreries Bitcoin\comprendre-tresoreries-bitcoin-2026-12-05.json`.
- **Écrans plus visuels (2026-12-05, maquettes validées https://claude.ai/artifact/TrRRmHTPjPgHnjeCX27jEG)** : « Pourquoi c'est bas » = tableau 2 × 2
  secteur / propre à la société × ça peut passer / ça peut rester + idées reçues tamponnées FAUX (`pourquoiHtml`) ; « Le fossé » = barres
  `it.fosseChiffres` (paquet complement `fosse_chiffres`) ou preuves + liste des 7 fossés (`fosseHtml`) ; « Ce qui peut la faire remonter » = frise
  (`cataHtml`) ; « Le risque n°1 » = grand encart (thermomètre du bitcoin pour une trésorerie bitcoin) + les autres en petit (`risqueHtml`) ;
  « Qui la dirige » avec `management.votes {capital, votes, texte}` = grande photo + barres capital / votes (`mgmtVotesHtml`) ; « Comment c'est
  fabriqué » d'une trésorerie bitcoin = schéma investisseurs → société → coffre (`btcMachineHtml`, photos = `process.etapes[0..1].f`) ; « Ce qu'elle
  vend » + `produits_file` = ordre de paiement à côté des cartes. **Combien elle vaut (trésorerie bitcoin) = le graphique de l'appli** (demande de
  l'utilisateur) : cours hebdo + 3 lignes et dégradé des scénarios du Tableau de bord MSTR (`TDB.navNow().scen`, `btcScen`), le verdict les reprend ;
  l'ancienne matrice BTC × multiple reste derrière « Tableau bitcoin × multiple » (`ui.btcMx`). Images officielles Strategy (bannières STRC/STRF/
  STRK/STRD/STRE, Nasdaq, Saylor) : `complement-Strategy-2026-12-05-visuel.json`.
- **Loups du live** : un loup par écran (`LOUP_SLOTS`, helper `wolf(rôle)`), fichiers `data/live/loups/<rôle>.png` générés par
  l'utilisateur avec ChatGPT (`docs/prompts-loups-live.md`) et rangés par Claude (« range les loups du live », skill `wolf-live-images`) ;
  fichier absent = repli automatique sur les 4 loups des fiches thèse (`data/live/loup_*.png`).

### Onglet Portefeuille IA (fait, 2026-09-19)
Sous-onglet de « 💼 Portefeuille » : 4 portefeuilles simulés (ChatGPT, Claude, Gemini, Grok, logos
dans `data/ai-logos/`), 10 000 € chacun, l'utilisateur y enregistre à la main les achats/ventes que
chaque IA propose (routine hebdo, ~100 €), n'importe quelle entreprise des ~2 300 de la base FMP.
Tout est valorisé en EUROS, dividendes crédités au cash, comparaison des 4 IA + S&P 500 converti en €.
Code : `js/portefeuille-ia.js` (chargé après `app.js`, expose `window.IA_ENGINE` = moteur pur testable,
`window.IA_UI`), CSS préfixé `.ia-` en fin de `style.css`, page `#pagePortefeuilleIA`.

- **Source de vérité = un FICHIER** `data/portefeuille-ia/portefeuilles.json`, écrit par le serveur
  local (`POST /api/ia/save` dans `.claude/static-server.ps1`) — **jamais localStorage/IndexedDB**
  (cloisonnés par origine/port : c'est l'incident VINCI). **Anti-perte** : le serveur refuse toute
  sauvegarde qui ferait disparaître un `id` d'opération SAUF si le client le déclare dans `deleted:[ids]`
  (suppression voulue par l'utilisateur, « 🗑 Supprimer » en 2 clics) ; toute suppression force une copie
  datée dans `backups/`. Un onglet périmé ou un bug ne peut donc pas effacer d'opérations. Suppression
  refusée côté client si d'autres opérations en dépendent (ex. vente ultérieure).
  Contrôle de concurrence par `revision`/`baseRevision` (409 si un autre onglet a écrit), écriture
  atomique, copie datée dans `backups/` (1 / 10 min, 300 conservées). Si le serveur est injoignable
  (page ouverte en `file://`, ancien serveur non redémarré) : bandeau rouge et achats/ventes/
  actualisation désactivés — jamais de données seulement en mémoire. **Après toute modif de
  `static-server.ps1`, l'utilisateur doit fermer le serveur et relancer le raccourci** (il tourne
  en fenêtre cachée avec l'ancien script tant qu'il n'est pas redémarré).
- **Endpoints** (`Test-WriteGuards` : POST, `Content-Type: application/json`, en-tête `X-Wolf-IA: 1`,
  `Origin` = `http://localhost:<port>`, corps ≤ 2 Mo, UTF-8 strict) : `GET /api/ia/ping`,
  `POST /api/ia/save`, `POST /api/ia/refresh` (lance `fmp-database/refresh_portfolio_ia.py`, progression
  dans `refresh-status.json`, 409 si déjà en cours, 429 si fini depuis < 60 s). Le GET est durci
  (chemin canonique sous la racine, `.git`/`fmp-database/data`/`.sqlite`/`.env` refusés) et
  `/data/portefeuille-ia/*` est TOUJOURS servi depuis le dossier de l'instance (`-IaDir`).
  **Tests : instance jetable `powershell -File .claude/static-server.ps1 -Port <libre> -IaDir <dossier
  temporaire>`** (n'écrit pas `server-port.txt`), données synthétiques, jamais le vrai dossier.
- **Modèle** : `{version:1, revision, config:{capitalInitial, montantHebdo, dateDepart, strategie},
  portfolios:{chatgpt|claude|gemini|grok:{label, modele, trades:[{id,type:'BUY'|'SELL',date,symbol,nom,
  eur,qty,px,ccy,fx,source:'live'|'cloture'|'manuel',note,fee?,createdAt,void?,all?}]}}}`. Type
  `DIV` (dividende saisi à la main) : `{id,type:'DIV',date,symbol,nom,qty,perShare,ccy,fx,eur,refEx?,note}`.
  **Frais** (`fee`, € par opération, défaut = `config.fraisFixes` + `config.fraisPct` % du montant,
  modifiable dans le formulaire) : achat = débité EN PLUS du montant et inclus dans le prix de revient ;
  vente = déduit du produit. `eur` est
  autoritaire ; `qty = eur·fx/px` (6 décimales) ; `px` en devise de BASE (livres, pas pence) ; `fx` =
  unités de `ccy` pour 1 €. `all:true` = vente de toute la position (pas de reliquat d'arrondi).
  **Les dividendes ne sont PAS stockés** : dérivés à chaque calcul du calendrier FMP (quantité
  détenue à la clôture de la veille de l'ex-date, change à la date de paiement ; écart > 25 % du
  cours = ignoré et listé « à vérifier »).
- **Conventions de données (vérifiées, ne pas régresser)** : `data/prices-*.json` = cours ajustés des
  SPLITS mais pas des dividendes, en devise de cotation native (pence pour `.L`) → les quantités sont
  ramenées en « actions courantes » (× splits POSTÉRIEURS à l'opération) ; un cours FMP passé saisi
  dans un achat est reconverti en unités de l'époque (`× splitFactorAfter`). **La devise de cotation
  vient de `profile.currency` (`data/symbols-meta.json`, champs `c` base + `d` diviseur de sous-unité),
  JAMAIS du suffixe du ticker** (CPG.L, J36.SI, KAP.IL cotent en USD) **ni de `documents-*.json`**
  (devise de reporting). Change = `data/fx-{CCY}.json` (unités de CCY pour 1 €).
- **Données dérivées de FMP, git-ignorées** (CGU, dépôt public) : `data/symbols-meta.json`,
  `data/events-*.json` (dividendes + splits), `data/fx-*.json`, `data/bench-sp500.json`, générées par
  `fmp-database/export_symbols_meta.py`, `export_events.py --batch`, `export_fx.py`,
  `export_benchmarks.py`. Le bouton « Actualiser les données » ne rafraîchit que les titres détenus
  (`refresh_portfolio_ia.py`, met à jour la BASE SQLite puis ré-exporte les JSON, jamais l'inverse,
  comme `refresh_prices_only.py` ; une réponse FMP vide/en erreur ne remplace rien). Nécessite
  `FMP_API_KEY` visible par le serveur. `portefeuilles.json` et `data/ai-logos/` sont, eux, versionnés
  (journal d'opérations : visible publiquement si commité — à ignorer dans `.gitignore` sinon).
- **Cours en direct** : Yahoo via les relais CORS (`fetchWithRetry`), lit `meta.regularMarketPrice/
  currency/regularMarketTime` ; attente max 8 s puis repli sur la dernière clôture du fichier
  (badge « clôture du JJ/MM ») puis saisie manuelle. Un cours live à plus de 40 % de la dernière
  clôture (split probable) est ignoré avec avertissement. Change live `EUR{CCY}=X`, repli fichier.
- **Hypothèses de calcul** : 0 frais, dividendes bruts (pas de retenue à la source), actions
  fractionnaires, pas de versement après le départ, cash jamais négatif (validé chronologiquement
  avant chaque enregistrement, y compris pour une annulation).
- **SIMPLICITÉ (décision de l'utilisateur, ne pas re-complexifier) : AUCUN dividende.** Ni pour les IA
  ni pour le S&P 500 (indice de cours distribuant `^GSPC`, `data/bench-sp500.json`). `config.dividendes`
  est FORCÉ à `false` au chargement (`iaLoad`) : le moteur ignore le calendrier FMP et les entrées `DIV`
  (code dormant conservé : `makeDiv`, `pendingDividends`, mode `auto`/`manuel` — l'utilisateur a jugé la
  saisie manuelle pénible et le calcul automatique risqué). Les dividendes font sous-estimer les
  performances (surtout banques/valeurs à rendement) mais la comparaison reste équitable. Un ancien
  `bench-sp500tr.json` (^SP500TR) est exporté mais non utilisé.
- **5e PORTEFEUILLE « S&P 500 » (clé `sp500`, `SP_KEY`)** : un VRAI portefeuille alimenté à la main, comme
  les 4 IA (mêmes formulaires, frais, modifier/supprimer, performance sur l'argent investi), sur un ETF
  DISTRIBUANT (`SPY`, `SP_SYMBOL`, données ajoutées par `fmp-database/add_ia_symbol.py SPY`) : les
  dividendes ne sont pas comptés. Bouton « + Verser 1 000 € (SPY) » (`config.sp500Mensuel`, défaut 1 000 ;
  l'ancien défaut 100 est corrigé en mémoire au chargement) ; pastille « ✔/✖ S&P 500 (ce mois-ci) » dans le
  comparatif. Remplace l'ancien S&P « calculé » (`sp500Dca`, code dormant). Tant qu'il n'a rien investi, la
  courbe montre l'indice `^GSPC` en repère. Le fichier peut n'avoir que 4 portefeuilles (le 5e est créé en
  mémoire, écrit au premier enregistrement) : le serveur EXIGE les 4 IA et ACCEPTE `sp500` en plus
  (`$iaRequiredKeys`/`$iaAllowedKeys`, ping v=5). Pour ajouter un autre ETF au sélecteur : `python
  add_ia_symbol.py SYMBOLE` (profil + cours + dividendes + splits + `symbols-meta.json`).
- **Enregistrer les 4 achats d'un COUP, sans les saisir d'un coup** (décision de l'utilisateur : un formulaire
  unique à 4 lignes a été REFUSÉ) : chaque IA se remplit dans SON onglet comme d'habitude ; le bouton « Mettre
  de côté » (à côté de « Enregistrer l'achat ») valide l'achat sans l'écrire (`submitForm(true)`, un brouillon
  par portefeuille dans `ui.drafts`, gardé en localStorage `wolfIaAchatsEnAttente` = simple confort,
  PAS dans le fichier de données) ; une barre « 📥 N achats en attente » (`draftsBarHtml`) propose
  « Enregistrer les N achats d'un coup » (`commitDrafts`) = UN `iaSave`, TOUT OU RIEN (chaque portefeuille
  validé avant toute écriture). « ✕ » retire un brouillon.
- **Origine des courbes = lundi de la semaine de la PREMIÈRE transaction** (les 5 portefeuilles), ou lundi
  de la semaine en cours sans transaction (JAMAIS un « aperçu » sur des mois passés : jugé faux).
- **PERFORMANCE = SUR L'ARGENT INVESTI, JAMAIS SUR LA RÉSERVE DE CASH** (décision de l'utilisateur : sur
  12 000 € de réserve, un achat de 100 € donnait des pourcentages absurdes). `config.capitalInitial`
  (défaut 12 000 €) n'est qu'une RÉSERVE qui finance les achats (éditable à tout moment). Formule :
  `perfInv = (valeur des positions + produit net des ventes − argent investi cumulé) / argent investi
  cumulé`, frais inclus (`computeMetrics`: `investedTotal`, `proceeds`, `gainInv`, `perfInv`). Courbes =
  cette même performance cumulée en % (`buildSeries` renvoie aussi `.pos/.inv/.proc`), classement trié
  dessus. S&P de référence : même formule (`sp500Dca` : `pos`/`contrib`, MÊMES frais que les IA,
  `config.sp500Mensuel` défaut 1 000 €/mois = budget mensuel de l'utilisateur, plafonné par la réserve).
  Défauts pour une NOUVELLE installation : réserve 12 000 €, frais 1 % (`fraisPct`), S&P 1 000 €/mois ;
  un fichier existant garde ses propres valeurs (réglages ⚙, jamais modifiés d'office : les données de
  l'utilisateur ne sont pas réécrites par une mise à jour).
- **Miniature YouTube** (bouton « 🖼 Miniature YouTube », `buildThumbnail(dark)`/`exportThumbnail()`) : visuel COMPACT
  2000x1200 à poser dans un COIN d'une miniature (décision de l'utilisateur : il ne prend pas toute la place) — une seule
  courbe (4 IA, pas de S&P), sans axes ni date ni tableau, courbes épaisses + gros logos + gros pourcentages lisibles réduits.
  PNG à fond transparent (aperçu sur damier) ou panneau sombre arrondi. Même plage que le Comparatif.
- **Frais** : voir modèle ; un achat démarre à -frais € de P&L (attendu : un frais de 1,70 € avait été
  pris pour un bug « perdu 1,70 € dès l'achat »).
- **Modifier / supprimer** : « ✏ Modifier » sur un ACHAT (formulaire prérempli, même `id`, même `createdAt`,
  validé sur tout le journal ; les ventes ne se modifient pas : supprimer puis refaire), « 🗑 Supprimer »
  en 2 clics (voir anti-perte).
- **Sauvegardes (l'utilisateur exige zéro perte, y compris lors des mises à jour de l'appli)** :
  1) fichier principal `data/portefeuille-ia/portefeuilles.json` ; 2) copies datées `backups/` (≤ 1/10 min,
  300 conservées, TOUJOURS une avant suppression) ; 3) copie HORS projet `Documents\Wolf Analysis -
  sauvegardes\portefeuille-ia\` (`portefeuilles-derniere.json` à chaque enregistrement + une par jour,
  300 jours) écrite par le serveur (paramètre `-ExtBackupDir` pour tester) ; 4) bouton « 💾 Sauvegarde »
  de l'onglet (chemins + téléchargement d'une copie .json). **Règle absolue pour Claude : ne jamais
  écrire, écraser, supprimer ni `git checkout/clean/stash` dans `data/portefeuille-ia/` ; tests
  uniquement sur copie dans un dossier jetable (`-IaDir`).**
- **Prix d'un achat « aujourd'hui »** : direct via le serveur ; si indisponible et dernière clôture du
  fichier FMP > 4 jours, le prix N'EST PAS prérempli (saisie obligatoire) — un prix périmé faisait
  afficher -10 % sur un achat neuf (constaté). Jamais de repli silencieux sur un vieux cours.
- **Pertinence par achat** (`analyzePurchases`) : chaque achat valorisé « comme s'il était détenu »
  au cours actuel (hors dividendes), écart avec le même montant placé dans l'indice le même jour
  (« pt / achat vs S&P »), performance moyenne / pondérée / médiane, achats gagnants, durée de
  détention, lignes rachetées. « + Renforcer » sur une ligne = nouvel achat séparé (deux
  transactions dans l'historique, deux lots dans l'analyse). Suppression = « 🗑 Supprimer » en 2 clics
  (définitive, sauvegardée dans backups/). Les anciennes opérations `void:true` restent lisibles.
- **Cours en direct** : `GET /api/ia/quote?symbol=` (le serveur interroge Yahoo lui-même, ~100-400 ms,
  symbole validé par regex) ; repli sur les relais CORS gratuits du navigateur. Les fichiers
  `prices-*.json` datent de la dernière ingestion FMP (souvent 1 à 2 semaines) : après un achat sur
  un titre dont la dernière clôture a plus de 5 jours, l'actualisation des titres détenus est
  lancée automatiquement. `GET /api/ia/ping` renvoie `v` (version du serveur) : le lanceur
  `Lancer Wolf Analysis.bat` compare et REMPLACE un serveur périmé (sinon il ne relançait rien
  quand le port répondait déjà). **Incrémenter `v` (ping + `v.:N` dans le .bat) à chaque changement du serveur** (v=5 : portefeuille sp500 facultatif). v=8 (2026-11-08) : /api/store/*, /api/tv/history.
- Le moteur a été vérifié à la main sur cas synthétiques (100 € d'une action à 200 $ à 1,10 → 0,55 ;
  GBp ÷ 100 ; split 10:1 après achat ; dividende ex-date/veille/change de paiement ; achat le jour de
  l'ex-date sans dividende ; vente partielle PRU inchangé ; vente totale après split ; cash
  insuffisant ; annulation refusée si une vente en dépend). À rejouer si le moteur change
  (`window.IA_ENGINE.replay/valueNow/buildSeries`, sans DOM).

### Onglet Secteur (fait, fonctionnel)
- 11 secteurs GICS + bucket "Autre / non classé"
- Regroupement automatique des entreprises par secteur (normalisation par mots-clés
  depuis le champ `secteur` déjà présent dans les données, pas besoin d'un onglet
  Google Sheet séparé)
- Logos cliquables → ramènent sur l'onglet Analyse avec l'entreprise sélectionnée
  (délégation d'événements sur `data-nom`, pas d'attribut `onclick` inline — voir
  "Bugs corrigés" ci-dessous)

### Onglet Valorisation (fait, fonctionnel)
- **Refonte v3 (2026-11-13, maquette « Analyse-Valo » de https://claude.ai/artifact/PFPaha6LoET5dQJABiD8j9)**, tout l'existant gardé :
  en-tête Anton (logo, « VALORISATION », nom · cours) avec les méthodes en pastilles FCF / OCF / PER / EV/EBITDA / P/B (`#valoMetricToggle`
  déplacé dans `.vv-head`) ; cartes dans l'ordre Pessimiste / Réaliste (JAUNE #F2C43D) / Optimiste (CSS `order`, `SCENARIOS` inchangé),
  titres Anton, bloc « PRIX JUSTE » en grand + « −26 % vs le cours » (`vo-<clé>-vsCours`) ; graphique « Où peut aller le cours dans
  5 ans » (`renderValoFan`, cours hebdo TradingView 1/3/5/10 ans puis trajectoire à rendement constant jusqu'au prix estimé 5 ans de
  chaque scénario, dégradé, redessiné à chaque curseur via `scheduleValoFan` et à l'ouverture de l'onglet dans `switchPage`) ; boutons
  « 🎯 Envoyer dans Prix par secteur » / « 💾 Enregistrer cet objectif » (relais des boutons existants) / « 🎬 Faire le short
  Valorisation » (`STUDIO_UI.openShort('valo', {nom})`). **Plus de FMP** : tuiles DCF retirées, historique de la métrique et médianes
  depuis l'historique TradingView (`renderValoMetricHistory`), OCF = valeur actuelle seulement (pas d'historique public).
Simulations scénarisées pour estimer un prix cible à 5 ans, sur le modèle
« Prix Juste = FCF × Médiane P/FCF ». Aucun nouvel appel réseau : tout se base sur des
champs déjà présents dans `companies` (aucune nouvelle colonne `COL` nécessaire).

- **Données sources** (toutes déjà mappées) : `fcfParAction` (FCF actuel, colonne AM),
  `cagrFcf10` (colonne AO), `medianePFCF` (10 ans, colonne AQ), `medianePFCF20` (20 ans,
  colonne BH — affichée en 4e tuile du résumé à titre informatif, n'entre dans aucune
  formule), `prixActuel` par année (colonne H, déjà présent pour chaque ligne de `hist`
  — c'est la même donnée que le prix actuel affiché sur l'onglet Analyse, réutilisée
  telle quelle comme historique annuel de prix, **pas de nouvel appel réseau sur cet
  onglet**).
- **Formules** (`computeScenario()` dans `app.js`) :
  - `Prix Juste Sim.` = FCF actuel × Médiane P/FCF
  - `Prix Cible (-20%)` = Prix Juste Sim. × 0,8
  - `Prix Est. (5a)` = FCF actuel × (1 + CAGR FCF)^5 × Médiane P/FCF
  - `Rendement (5a)` = (Prix Est. 5a / Prix actuel)^(1/5) − 1
- **3 scénarios** (Optimiste vert / Réaliste bleu / Pessimiste rouge, mêmes tokens
  sémantiques que le reste du site) : `CAGR FCF Prévu` et `Médiane FCF` sont des sliders
  **librement ajustables par l'utilisateur** en temps réel (recalcul instantané des 4
  résultats + du graphique). Valeurs par défaut à la sélection d'une entreprise : Réaliste
  = valeurs historiques exactes, Optimiste = historique +5 points de CAGR / +3x de
  multiple, Pessimiste = historique −5 points / −3x — **ce ne sont que des points de
  départ**, l'utilisateur reconfigure ces curseurs pour chaque entreprise (confirmé
  explicitement, ne pas essayer de deviner de "meilleurs" écarts par défaut).
- **Graphique par scénario** : historique de prix annuel (courbe bleue) + ligne pointillée
  horizontale « Prix juste » (or) + ligne pointillée horizontale « Prix est. (5a) »
  (couleur du scénario) + « Ligne projection » en tirets (couleur du scénario, du dernier
  point historique jusqu'au point de projection à horizon+5 ans, labellisé `AAAA (Est.)`).
  **Bouton agrandir (⤢)** sur chaque carte de scénario, ouvre une modale dédiée
  `#scenarioZoomModal` — **pas** le système générique `#zoomModal`/`chartConfigs`
  (celui-ci ne pousse qu'un canvas isolé, insuffisant ici puisque l'utilisateur doit
  garder accès aux sliders CAGR/multiple, au FCF, au prix juste, à la médiane P/FCF
  10/20 ans en zoomant). `openScenarioZoom(key)` **déplace la carte `.scenario-card`
  existante dans le DOM** (`body.appendChild`) plutôt que de reconstruire un rendu
  séparé : sliders, résultats et canvas restent le même élément vivant, donc toujours
  synchronisés sans dupliquer la logique de rendu. `closeScenarioZoom()` la replace à
  sa position d'origine (`_zoomHome` retient le parent + le sibling suivant). Le
  `scenarioChart.resize()` est appelé après chaque déplacement (Chart.js ne détecte pas
  seul un changement de conteneur). La médiane P/FCF 10/20 ans (normalement seulement
  dans les tuiles de résumé au-dessus de la grille, invisibles une fois zoomé en plein
  écran) est dupliquée dans un bloc `.scenario-fcf-history`, présent dans le HTML de la
  carte mais `display:none` par CSS sauf sous `.scenario-card-zoomed`. **Tuile « Prix
  actuel »** ajoutée en premier dans le résumé (`#voPrixActuel`, donnée déjà en
  mémoire, aucun nouvel appel réseau).
- **Historique des objectifs** : fiche par entreprise où l'utilisateur peut enregistrer
  (bouton « Enregistrer cet objectif ») un instantané daté des 3 scénarios (CAGR + multiple
  de chacun). Chaque entrée a un bouton **« ↻ Charger »** (`applyObjectif(nom, idx)`) qui
  réapplique ses valeurs aux sliders des 3 scénarios et recalcule tout instantanément —
  demandé explicitement pour éviter de resaisir les curseurs à la main à chaque
  reconnexion. Persistance en `localStorage` (`wolfAnalysisObjectifs`), **pas d'écriture
  vers le Google Sheet** (source en lecture seule, décision explicite de l'utilisateur).
  Au chargement, `loadObjectifsBaseline()` essaie de `fetch('data/objectifs.json')` (socle
  committé dans le dépôt, `{}` par défaut — échec silencieux si absent/bloqué, non
  bloquant) puis fusionne avec le `localStorage` local. Bouton « Exporter » télécharge tout
  le store en JSON : **le flux de synchronisation multi-appareils passe par l'utilisateur
  et Claude**, pas par une écriture automatique — l'utilisateur exporte depuis le site,
  transmet le fichier en conversation, et Claude l'intègre dans `data/objectifs.json`
  (commit + push), qui redevient alors le socle chargé par tous les appareils au prochain
  fetch. **Ne pas implémenter d'écriture directe vers Google Sheets ou GitHub depuis le
  navigateur** (nécessiterait d'exposer des identifiants côté client — refusé
  explicitement après discussion des options avec l'utilisateur, voir aussi la contrainte
  "pas de backend" du projet).

### Rachats d'actions et deux colonnes de scénarios (fait, 2026-12-20)
- **Rachats / dilution** : graphique « Actions en circulation » de l'onglet Analyse = courbe du nombre d'actions + barres de la
  variation de chaque année en % (vert = rachats, rouge = émissions, axe de droite) ; bilan 5 / 10 / 15 / 20 ans sous le graphique
  (`#sharesBilan`, `sharesChangeStats` / `sharesBilanHtml`). Même bilan dans Valorisation (`#voShares`, `renderValoShares`) avec la
  phrase « à FCF total égal, les rachats font monter le FCF par action d'environ X %/an » (5 ans). Données : `actions` TradingView.
- **FCF par action, évolution (2026-12-20)** : étiquettes vertes / rouges au-dessus de chaque barre = variation vs l'année
  précédente (plugin Chart.js `yoyLabels`, actif via `options.plugins.yoyLabels.enabled`, base négative = valeur absolue) ; bilan
  `#fcfBilan` (`fcfChangeStats` / `fcfBilanHtml`) : croissance moyenne par an (taux composé) et total sur 5 / 10 / 15 / 20 ans, années
  en hausse, « n.c. » si FCF négatif à un bout. La DERNIÈRE ligne de l'historique (année en cours) = 12 derniers mois, pas un
  exercice clos : le bilan s'arrête au dernier exercice clos (mêmes chiffres que les pastilles CAGR), les 12 mois sont montrés à part.
  Actions en circulation : la moyenne par an passe en grand dans chaque tuile, avec le nombre d'années de rachat / d'émission.
- **PLUS AUCUN « prix cible −20 % » NI PLAFOND 25x (2026-12-20, demande de l'utilisateur)** : il met ses marges lui-même
  (croissance / multiple prudents, champ « Marge de sécurité » 0 % par défaut appliqué au seul prix d'achat max). Retirés : calcul
  `computeScenario` (plus de `prixCible`), cartes, comparaison, exports PDF, carte « Prix cible » d'Analyse (« Écart de valeur » = cours
  vs prix juste), ligne du graphique du cours, jauge (prix juste + cours), zone d'achat < 80 % du short Valorisation, post Valorisation,
  décotes −10/−15/−20 % du Live (MSTR). Prix juste de la fiche = FCF/action × médiane P/FCF 10 ans SANS plafond (`loadTvAnalyse` recalcule
  les fichiers préparés avant ; `build_tv_analyse.py` corrigé) ; bouton « 🧢 Plafonner à 25x » du Classement désactivé par défaut.
  Ne réintroduire aucune décote automatique sur un prix.
- **Deux colonnes de scénarios** (`#valoCols`, au-dessus des cartes) : 1 · « Mes 3 croissances » (les 3 cartes) ; 2 · « Ma thèse
  réaliste × 3 multiples » (croissance, base, rachats du réaliste ; multiples bas / central / haut modifiables, ↺ = réaliste ∓ 3x,
  2x en EV/EBITDA, 20 % en P/B). Case à cocher par colonne, la 2 cochée d'office ; la colonne retenue (`valoRetainedCol` : la 2 dès
  qu'elle est cochée ou si aucune ne l'est) sert au graphique « Où peut aller le cours », à « Envoyer dans Prix par secteur »
  (`retainedScenarioValues`) et à l'objectif enregistré. Gardé dans objectifs.json : `courant[nom][méthode].trio` et `objectif.trio`.
- **Écran COMPACT (2026-12-20, maquette validée)** : en haut, ligne de réglages `.valo-summary` (prix, FCF actuel modifiable,
  CAGR, médianes, `#voMultNow` = multiple actuel, `#voTgtR` rendement visé, `#voTgtM` marge), puis `#valoCols` = les 2 tableaux
  MODIFIABLES (croissances `data-vc-cagr`, multiple commun `data-vc-shared`, bas / haut `data-vc-mult`) avec prix 5 ans, rendement
  hors dividendes, achat max (÷ (1+r)^5 × (1 − marge)). UN SEUL multiple pour les 3 croissances (`enforceSharedMultiple`, réaliste
  gardé pour un ancien objectif) = multiple central de la colonne 2 (`valoTrio.central` forcé) ; bas / haut = central ∓5x par
  défaut (EV/EBITDA : plus basse / plus haute des moyennes historiques, sinon ∓2x ; P/B ∓20 %), ils suivent quand le central bouge.
  Les tableaux écrivent dans les champs (cachés) des cartes et déclenchent leur `input` : chemin de calcul inchangé (vérifié
  Hermès au centime). Cartes = sections repliées « Détails et réglages » (`vs-collapsed`) : FCF propre, rachats, dette EV, prix
  si le multiple s'appliquait aujourd'hui, petit graphique. Blocs historiques déplacés sous le graphique et les boutons.
- **Devise** : prix des actions dans leur devise de cotation partout dans Analyse / Valorisation (`pxSym`, `fmtPx`), jamais « € » en dur.
- **Règles de la méthode FCF (2026-12-20, demandées par l'utilisateur après revue par un autre assistant)** : formule inchangée
  P5 = FCF/action × (1+g)^5 × multiple, rendement = (P5 ÷ cours)^(1/5) − 1, hors dividendes (mention affichée). Défauts d'une entreprise
  JAMAIS réglée (`fcfDefaultScenario`, aussi pour Comparaison et le résumé Analyse) : même multiple pour les 3 = médiane P/FCF 10 ans ;
  croissance réaliste = CAGR FCF/action 10 ans × 2/3 bornée 0-15 %, optimiste +3 pts, pessimiste −4 pts (plancher 0 %). « Prix juste »
  devient « Prix si le multiple s'appliquait aujourd'hui » quand le multiple s'écarte de plus de 0,5x du multiple actuel (cours ÷ FCF,
  affiché dessous). Avertissement de double comptage sous « Rachat d'actions suppl. ». Une seule marge visible : marge réglable > 0
  -> « Avec ma marge », sinon « Prix cible (−20 %) » (`applyValoMarginVisibility`). Cyclique : dette nette NON retirée par défaut ;
  case « Retirer aussi la dette nette » gardée pour les sociétés IFRS dont le FCF est avant intérêts.

### Méthode cyclique : FCF normalisé ajusté au CA actuel (fait, 2026-11-22, méthode de l'utilisateur)
**Durée au choix (2026-11-22)** : 7 / 10 / 15 / 20 ans / tout (boutons du bloc, 10 ans par défaut — 7 ans ne couvrait pas un cycle complet),
gardée par entreprise dans `multiples.json` `fcf[nom].cyclicYears` ; le cache garde les chiffres TradingView BRUTS et le calcul se refait.
Le Live utilise 10 ans. Le texte ci-dessous dit « 7 » pour l'ancienne valeur fixe.
FCF normalisé = (Σ FCF 7 exercices ÷ Σ CA 7 exercices) × CA 12 mois ; × multiple = valeur d'entreprise ; − dette nette ; ÷ actions.
Moteur pur `VALO_MULTIPLES.cyclicFcf7` / `cyclicPrice` (js/valo-multiples.js), données TradingView (`free_cash_flow_fy_h`,
`total_revenue_fy_h` — un RAPPORT, donc la devise des séries annuelles importe peu —, `total_revenue_ttm`, `net_debt_fq`,
`total_shares_outstanding_fundamental`). Onglet Valorisation (méthode FCF) : bloc `#voCyclic` (`renderCyclic`) sous le FCF normalisé,
tableau des 7 exercices + étapes du calcul ; « Utiliser dans les 3 scénarios » = FCF normalisé par action ET dette nette par action
déduite (`multiples.json` fcf[nom].cyclic.active, lue par `cyclicDetteFor` -> `activeValoDetteNetteParAction`) ; ↺ d'une carte ou l'autre
« Utiliser » l'abandonne. Dette nette par action corrigeable (`fcf[nom].cyclicDettePS`) : TradingView compte les crédits clients des
groupes à banque intégrée (Renault : 176 €/action) -> avertissement quand la dette dépasse la valeur d'entreprise. Même calcul dans
🎙 Le Live, étape 5, type « Cyclique » (`TYPES_VALO.cyclique.auto`, dette corrigeable en préparation).

### Fiches thèse du loup dans Analyse › Vue d'ensemble (fait, 2026-11-15)
Bloc « 📄 Mes fiches thèse » sous les graphiques Cours & régression / Valorisation (`#fichesThese`, `js/fiches-these.js`, CSS `.ft-*`,
appelé par `renderCompany` ; d'abord dans l'onglet Valorisation, déplacé à la demande de l'utilisateur) : dernière fiche en grand
(aperçus des 2 pages, verdict, cours, 3 prix justes, décision, « 📄 Ouvrir le PDF »), versions précédentes, puces des autres entreprises.
Données = store `fiches` (`data/mes-portefeuilles/fiches.json`, serveur v=24 : un `items.<id>` ne disparaît pas sans `deleted`), PDF et
PNG dans `atelier-media`. Remplies par le skill `wolf-fiche-these` (`generer_fiche.py` les envoie à chaque génération). Corbeille `trash`.

### Onglet Classement (fait, fonctionnel)
Deux cartes, chacune divisée en **2 colonnes** pour ne pas s'étirer inutilement en
hauteur (`renderClassement()`, 4 conteneurs DOM au total) — aucune donnée nouvelle
(tout déjà mappé) :
- Meilleur rendement du dividende : `rendementDiv` (colonne V), tri décroissant, coupé
  en 2 colonnes de longueur égale (`classementDivLeft`/`classementDivRight`, numérotation
  continue 1..N — un pur découpage visuel de la même liste, pas deux classements
  distincts).
- Meilleure opportunité de valorisation : `ecartValeur` (colonne K), **séparée en deux
  groupes distincts** selon le signe plutôt qu'une seule liste triée mêlant les deux —
  `classementValoSous` (ecartValeur < 0, sous-valorisées, tri croissant = la plus
  intéressante en premier) et `classementValoSurvalo` (ecartValeur ≥ 0, survalorisées,
  tri croissant = la moins chère en premier). Sémantique inchangée : négatif =
  sous-valorisé = plus intéressant, positif = survalorisé — donnée par l'utilisateur
  pour ce classement précis ; distincte de la lecture "marge de sécurité" documentée
  plus haut pour la carte "Écart de valeur" de l'onglet Analyse, qui elle reste
  inchangée. Les deux widgets affichent la même donnée brute mais avec une intention de
  lecture différente — ne pas essayer d'unifier sans en reparler avec l'utilisateur.
`renderClassement()` reconstruit les deux listes à chaque chargement de données. Clic sur
une ligne → `goToAnalyse(nom)`.
- **Filtre secteur** : sélecteur `#classementSecteurFilter` (peuplé une fois via
  `populateClassementSecteurFilter()`, réutilise `GICS_SECTORS` + "Autre / non classé"),
  restreint les deux listes au secteur choisi via `normalizeSector()` sur `latest.secteur`
  de chaque entreprise. "Tous les secteurs" (valeur vide) = comportement d'origine.

### Onglet Portefeuille Dividende (fait, fonctionnel)
Portefeuille personnel centré dividende, construit exclusivement depuis la liste
"Meilleur rendement du dividende" de l'onglet Classement — bouton `+`
(`classementRowHtml(...,showAddBtn)`, `data-action="dividend-add"`) qui ajoute
l'entreprise à `dividendPortfolioStore.positions[nom]` (montant investi en €, 1000€
par défaut, **saisie en montant, pas en nombre d'actions** — décision explicite de
l'utilisateur). Le bouton devient une coche verte (`.classement-add-btn.active`) une
fois la position ajoutée. Persistance identique aux autres onglets : `localStorage`
(`wolfAnalysisDividendPortfolio`) + socle `data/dividende.json` + bouton Exporter
(JSON). Aucune nouvelle colonne `COL`/nouvel appel réseau : tout dérive de
`rendementDiv`/`cagrDiv5`/`cagrDiv10`/`cagrDiv20`, déjà mappés.
- **Résumé** (`renderDividendPortfolio()`, 4 tuiles) : capital investi total,
  dividendes annuels estimés (`Σ montant × rendementDiv/100`), rendement moyen
  **pondéré par le capital investi** (pas une simple moyenne des rendements), CAGR
  dividende moyen à 10 ans pondéré de la même façon (fenêtre 10 ans choisie comme la
  plus représentative, cohérente avec le reste du site).
- **Calculateur d'objectif** (`#dividendeGoalInput`/`#dividendeGoalResult`) :
  `montant nécessaire = objectif € / (rendement moyen pondéré / 100)`, recalcul en
  direct (`input` event), en gardant la répartition actuelle du portefeuille comme
  hypothèse (pas de proposition de nouvelle répartition).
- **Graphique de projection** (`chartDividendeProjection`, Chart.js) : dividende
  annuel total composé sur 10 ans au CAGR moyen pondéré (`montant × (1+cagr)^n`) — une
  seule courbe, pas de scénarios multiples (contrairement à l'onglet Valorisation).
- **Liste des positions** (`#dividendeList`) : logo, montant investi (`<input
  type=number>`, `change` → recalcul immédiat de tout le module), poids dans le
  portefeuille, rendement, dividende annuel, CAGR 5/10/20 ans, bouton de retrait
  (`✕`, `dividende-remove`).
- **Rafraîchissement** : `renderDividendPortfolio()` est appelé à la fois au
  chargement initial des données (`handleCsvRows()`, comme `renderClassement()`/
  `renderWatchlist()`) et immédiatement après un ajout depuis le Classement — les
  deux sont nécessaires : sans le premier, la page reste vide tant qu'aucune
  interaction n'a eu lieu après le chargement (les positions dépendent de
  `companies`, peuplé de façon asynchrone) ; sans le second, ajouter une position
  depuis le Classement ne se reflète pas tant qu'on n'a pas changé de page et qu'un
  autre événement n'a pas redéclenché un rendu.

### Screener → « 📋 Listes TradingView » (fait, 2026-11-13)
`#pageTvListes`, `js/tv-listes.js`, CSS `.tl-*`. Les watchlists TradingView de l'utilisateur (21 listes, relevées par Claude avec le
connecteur `mcp-watchlist-list-watchlists`) sont figées dans `data/tv-watchlists.json` (git-ignoré). **Pour les mettre à jour :
l'utilisateur demande « mets à jour mes watchlists TradingView » → Claude relit les listes et réécrit ce fichier.** « Wolf Alpha
Moats » (~600 lignes, beaucoup de symboles mal formés) n'est pas recopiée (note dans le fichier) ; « Radar PEA - test étage 1 » (vide)
non plus. Lignes `###…` = titres de section. Chiffres EN DIRECT par le scanner public TradingView appelé depuis le navigateur
(`POST https://scanner.tradingview.com/global/scan` en `text/plain` = pas de pré-vérification CORS, localhost accepté ; aucun
changement du serveur) : cours, jour, depuis le 1er janvier, 1 an, PER, P/FCF, rendement, capitalisation, secteur, logo. Tri, filtre.
Clic : fiche Analyse si suivie (ticker = symbole), sinon fiche TradingView à la volée (`selectTvCompany`). Introuvables dans le
scanner : FRED:VIXCLS, ICEEUR:IBE1!.

### Screener → « 🌐 Wolf Univers » (fait, 2026-12-21 ; d'abord appelé « Mon univers »)
`#pageUnivers`, `js/univers.js` (`window.UNIVERS_UI`), CSS `.un-*` en fin de style.css. Maquette validée (page « Version 3 ») :
https://claude.ai/artifact/EjqrC72kQh1njm6jDcPWdo. Univers = watchlist TradingView « Wolf Univers Moteurs Ancres » (172 valeurs,
15 filières), relevée par Claude dans `data/tv-univers.json` (git-ignoré, `familles[{titre, court, symbols}]`) ; « mets à jour
l'univers » = relire la watchlist (connecteur) et réécrire ce fichier. La watchlist TradingView n'est JAMAIS modifiée. **Ajouts hors watchlist (2026-12-21)** : 11 entreprises ajoutées à la main (Microsoft, Bureau Veritas, Marsh McLennan = NYSE:MRSH, Aon, WTW, Rentokil, Chubb, Palo Alto, Equinix, Cintas, Compass), listées dans `ajoutsManuels` du fichier (183 au total) : à GARDER quand l'univers est relu depuis TradingView.
Une ligne par filière, 4 cases dans l'ordre voulu : À acheter (sous mon prix juste −5 % ET pas en baisse) · Juste prix (−5 % à +10 %)
· Je surveille (sous mon prix juste mais baissière) · Trop chère (> +10 %). Prix juste = celui de l'utilisateur seulement : Prix par
secteur (`PRIX_UI.pubItems`, réaliste) puis Valorisation (`objectifsFile.courant`, base × multiple réaliste, − dette nette en EV/EBITDA) ;
sans prix juste = bande « À valoriser » de la filière. Tendance = cours vs `SMA30|1W` et pente (`SMA30[1]|1W`) du scanner public.
TradingView sert seulement aux cours, logos, semaine (`Perf.W`), 1 an, plus haut 52 sem. Clic sur un logo = fiche : ★ épingler, case
forcée à la main (✎), « Ouvrir l'analyse », « Faire / Revoir ma valorisation ». Choix dans localStorage `wolfUnivers` (dans `KEYS`).
« Seulement ce qui m'intéresse » = À acheter + Je surveille. Taille des logos selon le nombre par case (l / m / s), 2 colonnes
sous 1 100 px, 1 sous 600 px.
**Carte de chaleur** (bouton « 🔥 Carte de chaleur », `U.view`) : filières triées de la plus forte à la plus faible, une case par
entreprise colorée selon Semaine / 1 mois / 3 mois / 1 an (`U.hp`), à parts égales, face au CAC 40 et au S&P 500. Exports dessinés sur canvas
(`drawHeat`, treemap `squarify`, logos TradingView chargés en CORS) : « ⬇ Image vidéo » 1920×1080, « ⬇ Image short » 1080×1920 (JPEG),
« ⬇ PDF » = carte + tableau des 4 cases (`exportSectionAsPdf`). Maquettes « Mon ETF Wolf » et « Ma semaine » jugées moches : à refaire.
**Guide PDF à offrir (lead magnet, 2026-12-21)** : bouton « 📘 Guide PDF à offrir » (`drawLeadPages`, `exportLead`) = 18 pages A4
dessinées sur canvas (couverture, les 15 filières, une page par filière : logo, nom, symbole, pays, capitalisation en € du scanner, page
« Et maintenant ? » avec liens Discord / fiches cliquables), imprimées pleine page (`@page un-lead`). AUCUN prix juste ni case dedans.
Descriptions des filières : `LEAD_DESC`. Cases mémorisées chaque semaine (`U.hist`, 8 semaines, `recordWeek`) → `UNIVERS_UI.changes()`.
**Short « 📘 Guide Wolf Univers »** (Studio, `FMT.univers`) : carte de chaleur, liste des filières, pages du guide (dessin de la fiche
thèse réutilisé) + « lien juste en dessous », « Quelle filière te tente ? ». Lien du guide à coller dans ses réglages (`p.url`).
**🎥 Studio › Analyse hebdo** (`js/analyse-hebdo.js`, CSS `.hb-*`) : déroulé de la vidéo construit depuis le Sommaire hebdo choisi : sommaire
plein écran → Taux et cycle → Rotation sectorielle (celle de l'utilisateur, inchangée) → Wolf Univers (carte de chaleur) → Wolf Portfolio →
une séquence par entreprise (portefeuille puis watchlist) → conclusion. Durée visée (15 min par défaut), temps restant partagé entre les
entreprises, ce qu'il y a à dire calculé (Wolf Univers, écart au prix juste), notes. « 🎬 Lancer le tournage » = barre en bas sur tous les
onglets (◀ ▶, Alt+← →, Page préc./suiv. ; boutons Cycle / Taux / Crédit, Rotation / Classement / Flux, Vue d'ensemble / Valorisation),
chrono par séquence. Suggestions « À mettre au programme » (changements de case, « À acheter ») → `PROG.addTo`. Réglages : localStorage
`wolfHebdo` (dans `KEYS`). Le tournage n'écrit rien (la vue de Wolf Univers n'est pas mémorisée : `setView`).
**Navigation simplifiée (2026-12-21)** : Screener = Wolf Univers (ouvert par défaut), Classement, Comparaison, Tier List, Filtres ;
Secteur, Watchlist et Listes TradingView retirés de la navigation (code gardé). Cerveau numérique, Alertes et Idées rangés dans « ⋯ Autres »
(groupe `autres`, `#autresSubnav`). La Rotation sectorielle de Macroéconomie reste telle quelle (demande de l'utilisateur).

### Screener → Classement du Wolf Univers (fait, 2026-12-21)
`js/classement-univers.js` (`window.CLASSEMENT_UNIVERS`, CSS `.clu-*`, racine `#cluRoot`, relu par `switchPage`). Limité aux entreprises de
`data/tv-univers.json` ; l'ancien Classement (~2 600 du scanner) est MASQUÉ (`hidden`), code gardé. Deux cartes :
- **Dividendes** (scanner public TradingView) : rendement, croissance du dividende 5 ans (`dps_common_stock_prim_issue_fy_h`), hausses
  d'affilée (`continuous_dividend_growth`), part du bénéfice versée (12 mois, sinon exercice, sinon rendement × PER ; « perte » si PER ≤ 0),
  verdict Solide (≤ 70 % versé, ≥ +3 %/an sur 5 ans, ≥ 5 hausses) / Fragile (> 90 % versé ou dividende en baisse) / À surveiller. Foncières
  (`industry` REIT) : part versée non jugée. Tri Rendement / Croissance / Hausses, filtre Tous / ≥ 2 % / Solides, filière.
- **Valorisation** = cours face aux OBJECTIFS DE PRIX de l'onglet Valorisation (choix de l'utilisateur, PAS les fiches thèse) : réglages
  en cours (`objectifsFile.courant`, méthode la plus récente), sinon dernier objectif enregistré ; scénario réaliste, prix juste = base ×
  multiple ; base corrigée par l'utilisateur (`r.fcf`, `valorisationFcfOverrides`), sinon déduite du ratio du jour (FCF/action = cours ÷ P/FCF,
  vérifié LVMH 30,43 € → 548 €) ; EV/EBITDA en rapports (sans souci de devise). Sous le prix juste en ROUGE, au-dessus en VERT (convention
  de l'ancien Classement). Sans objectif = liste « à valoriser » (clic = onglet Valorisation).

### Tier list — logos refaits (2026-11-13)
Logos = ronds TradingView (`s3-symbol-logo.tradingview.com/<logoid>--big.svg`, remplissent le rond, servis avec CORS : la miniature
PNG/JPEG reste exportable) : `tierLogoUrl(nom)` lit `tierListLogos` (localStorage `wolfTierListLogos`, {nom:{sym,logoid}}) ;
`resolveTierLogos()` (appelé par `renderTierList`) remplit les manquants : entreprises suivies = scanner public par leur symbole
(un appel), autres = `/api/tv/search` par le nom (serveur local). Recherche de la Tier list : entreprises suivies + TradingView en
direct (plus la base FMP) ; « Parcourir par secteur » = entreprises suivies. Cartes 58 px, lettres de tier en Anton (écran et miniature).

### Onglet Watchlist (fait, fonctionnel)
4 colonnes (Liste d'achat / Idée du moment / À surveiller / À analyser) + un "pool" en
haut avec toutes les entreprises non classées. Glisser-déposer HTML5 natif
(`draggable="true"`, `dragstart`/`dragover`/`drop`) : une entreprise appartient à 0 ou 1
liste à la fois — la déplacer d'une liste à l'autre la retire automatiquement de
l'ancienne (`moveToWatchlist(nom, listKey)`, `listKey=null` = retour au pool). Clic sur
un logo (hors drag) → `goToAnalyse(nom)`. Persistance identique au pattern de l'onglet
Valorisation : `localStorage` (`wolfAnalysisWatchlist`) + `data/watchlist.json` en socle
+ bouton Exporter (JSON) + bouton **Exporter PDF** (`exportWatchlistAsPdf()`, les 4
listes en tableaux, voir "Export PDF" plus bas). Recherche (`#watchlistSearch`) filtre
le pool en direct (`applyWatchlistSearchFilter()`, `stripAccents()`) pour trouver une
entreprise sans scroller.

### Onglet Alertes de prix (fait, fonctionnel)
Widget sous le prix actuel de l'onglet Analyse (`#priceAlertWidget`,
`renderPriceAlertWidget()`) pour programmer un ou **plusieurs** seuils par entreprise —
`alertesStore[nom]` est un tableau (`[{id, seuil, direction}, ...]`), pas un objet
unique (ancien format à un seul seuil migré automatiquement au chargement par
`migrateAlertesFormat()`, sans perte). Formulaire inline (pas de `prompt()`, voir
"Pièges techniques" point 7). Direction (`up`/`down`) déduite une fois à la création
selon que le seuil est au-dessus ou en dessous du prix du moment (`addAlerte()`), pour
rester cohérente même si le prix oscille ensuite. Onglet dédié
(`#alertesList`, `renderAlertesTab()`) liste toutes les alertes programmées, mise en
évidence visuelle (bordure/lueur or) si le seuil est atteint. **Pas de notification ni
d'email** (décision explicite avec l'utilisateur : une vraie alerte en arrière-plan
nécessiterait un backend planifié, hors périmètre actuel — voir "Demandé, non
commencé"). Persistance : `localStorage` (`wolfAnalysisAlertes`) + `data/alertes.json` +
bouton Exporter.

### Onglet Idées de développement (fait, fonctionnel)
Bloc-notes à 3 priorités fixes (`IDEES_CATS` : urgent / bientôt / plus_tard), case à
cocher par idée (`item.done`), bouton « + Ajouter » à côté de chaque champ (pas
seulement Entrée — leçon retenue après un retour utilisateur : un champ texte sans
bouton visible n'est pas assez découvrable). Persistance identique aux autres onglets :
`localStorage` (`wolfAnalysisIdees`) + `data/idees.json` + bouton Exporter (JSON, inclut
aussi l'archive sous la clé `archive`) + bouton **Exporter PDF**
(`exportIdeesAsPdf()`).
- **Archivage mensuel automatique** (`checkAndArchiveIdeesIfNewMonth()`, appelé à
  chaque chargement de `loadIdeesBaseline()`) : pas de vrai cron possible sans backend
  (site 100% statique — même limite que les alertes de prix, voir "Onglet Alertes de
  prix"), donc le déclenchement se fait **à l'ouverture du site** : le mois courant
  (`YYYY-MM`) est comparé au dernier mois connu (`localStorage`,
  `wolfAnalysisIdeesLastMonth`) ; si un nouveau mois a commencé et que la liste active
  contient au moins une idée, un instantané daté est ajouté à `ideesArchive`
  (`localStorage` séparé `wolfAnalysisIdeesArchive`, fusionné avec `data/idees.json` au
  chargement via la clé `archive`) — **la liste active n'est jamais vidée**, elle
  continue d'évoluer normalement. Rien n'est archivé au tout premier lancement (pas de
  mois précédent à figer) ni si la liste était vide ce mois-là. Consultation en lecture
  seule via une rangée de pastilles mensuelles sous les 3 colonnes actives
  (`ideesArchiveViewHtml()`), un clic affiche/masque le contenu du mois choisi.

### Onglet Revue de la semaine (fait, fonctionnel)
Fiches de synthèse d'opportunités de sous-valorisation façon revue de presse
financière (entreprise, source/analyste, objectif de cours, 3 points clés sur les
fondamentaux), groupées par semaine (`revueWeekKey()`, numéro de semaine approximatif
— pas besoin de conformité ISO 8601 stricte, juste un regroupement visuel lisible).
Logo résolu automatiquement via `companyLogoUrl()` si l'entreprise saisie correspond à
une entreprise suivie, sinon repli sur une initiale (même pattern que
`portfolioEntityLogo()`/`cerveauEntityCard()`). Formulaire d'ajout inline (nom, source,
objectif, textarea "un point par ligne" limité aux 3 premières lignes non vides) —
pas de `prompt()`, voir "Pièges techniques" point 7. Persistance identique aux autres
onglets : `localStorage` (`wolfAnalysisRevue`) + `data/revue.json` (fusion par `id`,
pas par simple concaténation) + bouton Exporter (JSON).
- **Pas d'automatisation Gemini/RSS côté client** (décision explicite après discussion
  des options avec l'utilisateur) : un vrai scraping+synthèse programmé "chaque
  vendredi soir" nécessiterait un cron, impossible sur un site 100% statique sans
  backend (même limite que les alertes de prix et l'archivage mensuel des idées).
  **Déclenchement manuel en conversation** à la place : l'utilisateur demande "fais la
  revue de la semaine" (ou équivalent) directement à Claude, qui recherche/synthétise
  et met à jour `data/revue.json` (commit + push) — même flux de synchronisation que
  les objectifs de valorisation. L'utilisateur peut aussi ajouter/retirer des fiches
  lui-même directement depuis l'onglet à tout moment, indépendamment de ce flux.

### Cerveau numérique — architecture anti-perte de données (incident du 2026-09-06)
**Contexte** : un après-midi entier a été perdu à tort à croire la fiche VINCI
détruite. Cause réelle, en cascade : (1) un bug dans la fusion socle/local
(`mergeAnalysesGapFill`) ajoutait une version quasi vide en fin de tableau, et
`openAnalyse()` ouvre toujours la DERNIÈRE version par défaut — la vraie fiche
existait, juste masquée ; (2) **changer le port du serveur local change l'origine
(`http://localhost:PORT`), et IndexedDB est strictement partitionné PAR ORIGINE** —
un changement de port (8091→8137→8189, à chaque fois pour contourner une plage de
ports exclue par Windows) a rendu tout le travail accumulé sur l'ancienne origine
invisible depuis la nouvelle, alors qu'il n'a jamais été supprimé (retrouvé intact
via lecture directe des fichiers LevelDB du profil Edge). **Le port du serveur local
ne doit plus JAMAIS être changé à la légère** — voir `.claude/static-server.ps1`
(port préféré 8189 + repli automatique sur un port libre choisi par l'OS si exclu,
écrit dans `.claude/server-port.txt`, relu par `Lancer Wolf Analysis.bat`) : ce
mécanisme rend le raccourci de l'utilisateur auto-réparant précisément pour ne plus
jamais avoir à re-choisir un port manuellement.

**Architecture de sécurité mise en place suite à cet incident** (demande explicite de
l'utilisateur : "que ça ne se reproduise jamais... plusieurs systèmes de backup") —
plusieurs couches indépendantes, aucune n'étant le seul rempart :
1. **Sauvegardes locales à générations multiples** (`backupThenWrite()`, appelée par
   `persistCerveauData()` ET au chargement dans `loadCerveauData()`) — avant CHAQUE
   écriture de la clé `'state'`, l'ancienne valeur est d'abord recopiée sous une clé
   datée `backup-<horodatage ISO>` dans le MÊME object store IndexedDB. Jusqu'à
   `CERVEAU_BACKUP_MAX_GENERATIONS` (40) générations conservées, les plus anciennes
   purgées automatiquement (purge de la sauvegarde, jamais des données réelles).
   Restauration via `restaurerSauvegardeCerveau(key)` + un sélecteur dans la vue
   racine du Cerveau numérique (`listCerveauBackups()`, affiche pour chaque
   génération le nombre de fiches/chaînes pour reconnaître laquelle choisir, jamais
   à l'aveugle).
2. **Sauvegarde sur disque, indépendante du navigateur** (`setupCerveauDiskBackup()`/
   `writeCerveauDiskBackup()`, File System Access API — Chrome/Edge uniquement) —
   bouton "🔒 Sauvegarde sur disque" : l'utilisateur choisit un fichier `.json` une
   fois, le handle est persisté dans IndexedDB, et CHAQUE sauvegarde écrit aussi
   silencieusement l'état complet dans ce vrai fichier. Protège spécifiquement contre
   la classe de bug "changement d'origine" ci-dessus, puisqu'un fichier disque ne
   dépend d'aucune origine navigateur. Écriture best-effort (jamais de popup de
   permission intrusif à chaque sauvegarde ; si la permission a expiré, l'écriture
   est silencieusement ignorée cette fois-ci, l'utilisateur peut recliquer le bouton).
3. **Fusion socle/local strictement gap-fill, jamais par ajout de version** — le bug
   d'origine dans `mergeAnalysesGapFill()` est corrigé : une version du socle dont
   l'id ne correspond à AUCUNE version locale existante n'est plus jamais ajoutée au
   tableau (elle est ignorée) tant que l'entité existe déjà localement ; seul un
   gap-fill champ par champ sur une version DÉJÀ présente (même id) est appliqué.
   Seule une entité totalement absente en local adopte le socle tel quel.
4. **Déduplication des entités par variante de casse** (`mergeCaseVariantAnalyses()`,
   appelée à chaque chargement) — empêche la fragmentation type "VINCI" / "Vinci"
   observée pendant l'incident (recherche/sélection ayant créé une fiche quasi vide
   sous une casse différente de la vraie). Fusionne vers le nom exact du Sheet
   (`companies`) si connu, sinon vers la plus remplie ; ne retire une clé doublon
   qu'après avoir confirmé qu'elle est totalement vide — si les deux variantes ont du
   contenu propre non fusionnable automatiquement, les deux sont conservées intactes.
5. **Indicateur de sauvegarde visible en temps réel** (`updateCerveauSaveStatusLabel()`,
   "💾 Sauvegardé à HH:MM:SS") — affiché à la fois dans la vue racine du Cerveau
   numérique et dans l'en-tête de la fiche Analyse développée elle-même, mis à jour à
   chaque sauvegarde (bouton "Enregistrer" ET autosave continu existant,
   `scheduleAnalyseAutosave()`, 1,5s après la dernière frappe) — pour que l'utilisateur
   ait une confirmation immédiate sans avoir à re-cliquer "Enregistrer" par doute.

**Règle impérative pour toute future session** : ne jamais tester une fonctionnalité
en manipulant directement `cerveauData`/`saveAnalyseVersion()`/`persistCerveauData()`
dans le navigateur partagé avec l'utilisateur (voir mémoire `feedback-shared-browser-pane`)
— utiliser exclusivement des noms d'entité synthétiques et manifestement factices
(ex. `TESTCO_SAFETY_CHECK`), jamais un nom d'entreprise réel, même pour "annuler" un
test ensuite : un `revert` basé sur un état supposé plutôt que vérifié en direct est
exactement ce qui a déclenché cet incident.

### Onglet Cerveau numérique (fait, fonctionnel)
Base de connaissances visuelle : 11 secteurs GICS (+ "Autre") navigables → chaînes de
valeur créées librement par l'utilisateur (nom + phases personnalisées, ex. Amont/
Transformation/Distribution/Services) → entreprises assignées par phase (texte libre,
pas forcément des entreprises suivies dans le Sheet) → fiche par entité avec entrées
datées (texte + images uploadées/collées + croquis à main levée).

- **11 secteurs pré-structurés** au sens navigation seulement : les containers existent
  dès le départ (réutilise `GICS_SECTORS`), mais les chaînes de valeur et leurs phases à
  l'intérieur sont **vides et créées par l'utilisateur** — pas de taxonomie GICS
  fabriquée automatiquement (décision explicite, l'utilisateur a le domaine d'expertise,
  pas Claude).
- **Stockage IndexedDB** (`wolfAnalysisCerveau`, un seul object store `state`, tout l'état
  imbriqué dans un seul enregistrement `'state'`) — **pas `localStorage`**, volontairement,
  car les images en base64 dépasseraient vite son quota (~5-10 Mo). `persistCerveauData()`
  réécrit l'objet entier à chaque changement (`structuredClone` interne d'IndexedDB, pas
  de coût de sérialisation JSON comme localStorage). `data/cerveau.json` sert de socle
  optionnel (même pattern que les autres onglets), fusionné au chargement puis complété
  par IndexedDB. Bouton « Exporter » sur la vue "Secteurs" (niveau racine).
- **Modèle de données** : `cerveauData = { chains: { [secteurKey]: [{id, nom, phases:
  [{nom, entreprises:[{nom,image,legende},...], blocsLibres:[{image,texte},...]}]}] },
  notes: { [nomEntite]: [{date, texte, images: [dataURL,...], sketches:[dataURL,...]}] },
  analyses: { [nomEntite]: [{id, label, dateCreated, dateModified, sections:{...},
  revenusPays:[], revenusSecteurs:[], actionnariat:[], concurrents:[]}, ...] } }`. Les
  clés de `notes`/`analyses` sont des noms libres (pas forcément dans `companies`) —
  `cerveauEntityCard()` affiche le vrai logo si l'entité correspond à une entreprise
  suivie, sinon une initiale. **`ph.entreprises` a changé de forme** : anciennement un
  tableau de noms (string), désormais un tableau d'objets `{nom, image, legende}` pour
  porter une image de couverture par entreprise (voir plus bas) — `migrateCerveauChains()`
  convertit automatiquement toute ancienne entrée string au premier chargement, sans
  perte (même logique que `migrateAlertesFormat()`).
- **Cartes entreprise illustrées dans les 4 phases** (`cerveauEntityCard()`,
  `renderCerveauPhases()`) : chaque entreprise ajoutée à une phase est une carte avec
  sa propre image de couverture (upload fichier **ou** URL collée, éditée directement
  sur place — clic sur la zone image, sans ouvrir de fenêtre), une légende courte
  (`<input>` toujours visible, sauvegarde au blur), et un bouton **« 📇 Ouvrir la fiche »**
  net et libellé (remplace l'ancienne puce texte+logo minuscule qui servait à la fois de
  zone cliquable ET de seul accès à la fiche — peu découvrable et peu lisible). Cliquer
  sur le nom ouvre aussi la fiche (raccourci, en plus du bouton). Bouton ✕ dédié pour
  retirer l'entreprise de la phase. **Zone libre par phase** (`ph.blocsLibres`, bouton
  « + Bloc libre (image / texte) ») : mêmes mécaniques d'image que les cartes entreprise,
  plus un `<textarea>`, pour du contenu qui n'est pas rattaché à une entreprise précise —
  permet de composer visuellement la phase (image + note) sans forcément passer par une
  entité suivie. Champ « Ajouter une entreprise » : `<input list="cerveauCompanyList">`
  avec une `<datalist>` peuplée des entreprises déjà suivies (logo garanti si on
  sélectionne une suggestion), tout en gardant la saisie 100% libre pour une entreprise
  hors Sheet. Toutes les zones image (cartes ET blocs libres) partagent un seul
  `<input type=file>` caché (`#cerveauImageFileInput`) réutilisé via
  `cerveauImagePickerTarget` (référence directe à l'objet `{image}` en cours d'édition,
  posée juste avant `.click()` sur l'input cachée) — même famille de pattern que
  `draggedImageRef` pour le glisser-déposer des images de l'Analyse développée.
- **Taille libre et réorganisation (v2, refonte complète)** — remplace l'ancien système
  de 4 tailles fixes (M/L/XL/XXL + boutons 1/2/3/4), jugé trop rigide et prenant trop de
  place à l'écran (retour explicite de l'utilisateur). Chaque carte entreprise et bloc
  libre a désormais `width`/`imgHeight` en px (au lieu d'un champ `taille`), réglables
  **librement à la souris** via une poignée de redimensionnement en bas à droite de la
  zone image (`.cec-resize-handle`, `wireCerveauResize()`) : un seul geste de glisser
  pilote largeur de la carte ET hauteur de l'image simultanément (comme un
  redimensionnement de fenêtre classique), arrondi à 10px pendant le glisser pour un
  alignement propre entre cartes (« grille invisible », pas de lignes de grille
  affichées) et borné à la largeur du conteneur de phase (`CERVEAU_MIN_WIDTH`,
  `CERVEAU_MIN_IMG_HEIGHT`). Migration automatique (`migrateCerveauChains()`) :
  toute ancienne entrée `taille` (y compris l'ancienne petite taille `S`) est convertie
  une seule fois en `width`/`imgHeight` via `CERVEAU_TAILLE_DEFAULTS`, puis le champ
  `taille` est supprimé — aucune notion de taille fixe ensuite.
  - **Texte des blocs libres rendu optionnel** : si `bloc.texte` est vide, un simple
    bouton « + Texte » remplace le textarea (au lieu d'un champ vide qui prenait de la
    place) — l'image peut alors occuper toute la carte. Cliquer dessus révèle un
    textarea avec sélecteur de style et focus automatique (`bloc._editingText`, flag
    transitoire non persisté).
  - **3 styles de texte au choix** (`CERVEAU_TEXT_STYLES` : Titre / Sous-titre / Corps,
    champ `bloc.style`, défaut `'corps'`) — police/graisse dédiées par style
    (`.cec-free-text-titre/-soustitre/-corps`), boutons de sélection
    (`cerveauTextStyleButtonsHtml()`), répercutées dans l'export PDF
    (`.print-cec-text-titre/-soustitre/-corps`, sinon le style choisi à l'écran se
    perdait à l'impression).
  - **Textarea auto-adaptative** (`autoGrowTextarea()`, appelée à chaque rendu et à
    chaque frappe) : `resize:none;overflow:hidden`, hauteur recalculée via
    `scrollHeight` — plus jamais de troncature ni de barre de défilement interne,
    tout le texte reste visible quelle que soit sa longueur (demande explicite : « le
    texte ne doit pas être coupé, je dois tout voir »).
  - **Glisser-déposer entièrement réécrit en souris** (`wireCerveauBlockDrag()`,
    `mousedown`/`mousemove`/`mouseup` + `document.elementFromPoint()`) à la place du
    drag-and-drop HTML5 natif (`draggable`/`dragstart`/`dragover`/`drop`) utilisé
    avant. **Cause racine identifiée** du problème rapporté (« des fois ça remplace un
    autre bloc, d'autres fois non ») : la cible de dépôt visée était la LISTE
    (`.cerveau-entity-list`/`.cerveau-freeblock-list`) elle-même, un conteneur flex ne
    faisant que quelques pixels de haut quand elle est vide ou peu remplie — un dépôt
    visant cette zone très fine ratait fréquemment sa cible (confirmé en reproduisant
    le bug : `document.elementFromPoint()` à l'endroit du dépôt retombait sur le
    conteneur de PHASE, pas sur la liste). Fix : la carte de phase entière
    (`.cerveau-phase`) sert maintenant de zone de dépôt valide, la liste du bon type
    étant retrouvée à l'intérieur (`findDropList()`) — beaucoup plus tolérant. La
    position d'insertion est aussi recalculée intégralement à partir de l'ordre RÉEL du
    DOM au moment du relâchement (jamais d'un index mis en cache avant un retrait de
    tableau, qui décalait les index suivants et causait des insertions décalées).
    Fonctionne à la fois pour réordonner DANS une phase et pour déplacer **entre deux
    phases différentes** de la même chaîne (ex. Amont → Transformation) — seule
    contrainte inchangée : jamais de glisser entre les deux types (carte entreprise vs
    bloc libre, formes de données différentes). Le geste s'initie depuis le corps de la
    carte (`.cec-body`, en-tête hors boutons) — exclu explicitement des champs, boutons,
    liens, poignée de redimensionnement et zone image, qui gardent leurs propres
    interactions (clic, focus, redimensionnement) sans déclencher un déplacement.
- **Fiche entité** (`openFiche(nom)` / modale `#ficheModal`) : journal append-only (une
  nouvelle entrée par sauvegarde, jamais d'édition rétroactive — même logique que
  l'historique des objectifs). Éditeur : `<textarea>` + upload d'images (`<input
  type=file multiple>`, converties en data URL via `FileReader`) + croquis à main levée
  (`<canvas>` avec dessin souris/tactile, couleur au choix, bouton Effacer) sauvegardé en
  PNG data URL à l'enregistrement de l'entrée.
- **Navigation interne** : état `cerveauView` (`{level:'secteurs'}` /
  `{level:'chaines', secteur, creatingChain?}` / `{level:'phases', secteur, chainId}`), un
  seul `renderCerveau()` qui redessine `#cerveauContent` selon le niveau, fil d'Ariane
  cliquable.
- **Création de chaîne** : formulaire en ligne (nom + phases, boutons Créer/Annuler),
  affiché quand `cerveauView.creatingChain === true`. **Ne pas revenir à `prompt()`** pour
  cette interaction — voir "Pièges techniques" point 7 (crash silencieux constaté).
- **Analyse développée** (`openAnalyse(nom)` / modale `#analyseModal`, distincte de
  `#ficheModal`) : trame fixe de blocs texte+images répartie en 3 groupes affichés dans
  cet ordre — `CERVEAU_ANALYSE_SECTIONS_TOP` (présentation), puis 2 graphiques revenus
  côte à côte + concurrents, puis `CERVEAU_ANALYSE_SECTIONS_MID` (marché, moat, secteurs
  d'activité, perspectives, risques), puis le graphique actionnariat, puis
  `CERVEAU_ANALYSE_SECTIONS_BOTTOM` (ratios, conclusion — **toujours en dernier**).
  Revenus et concurrents remontés en haut de la fiche à la demande explicite de
  l'utilisateur (« je ne veux pas à la fin, juste avant la conclusion » — l'ordre
  précédent, hérité de la conception initiale, ne convenait pas pour un usage vidéo où
  ces infos doivent apparaître tôt).
  - **3 graphiques camembert Chart.js** (`revenusPays`, `revenusSecteurs`,
    `actionnariat`), tous rendus par le même composant `analyseChartSectionHtml(key,
    rows)` (remplace l'ancien `analyseRevenusHtml()` dédié). **Saisie en valeurs
    brutes, jamais en pourcentage** : chaque ligne est `{label, valeur}` (ex. montant
    en Md€ par secteur), l'app calcule `total` et le `pct` de chaque ligne à
    l'affichage uniquement — le graphique Chart.js reçoit directement les `valeur`
    brutes (Chart.js proportionne lui-même les parts du camembert, pas besoin de
    pré-calculer un pourcentage). Demande explicite : l'utilisateur dispose des
    montants bruts, pas des pourcentages, « c'est à nous de le calculer ».
  - **Mise en page 2 colonnes** pour revenus pays/secteur (`.analyse-charts-row`,
    `grid-template-columns:1fr 1fr`, empile en 1 colonne sous 1100px) — graphique
    dominant, tableau de saisie compact en dessous (`.analyse-chart-table`, hauteur
    plafonnée avec scroll interne). Actionnariat reste seul (pas de mise en 2 colonnes,
    pas de graphique jumeau).
  - **Bouton agrandir (⤢)** sur chaque graphique (`data-chart-zoom="${key}"` →
    `openAnalyseChartZoom(key)`) : réutilise `#zoomModal` (pas le système générique
    `chartConfigs`/`openZoom` conçu pour les 8 graphiques historiques — celui-ci vide
    juste `#zoomRangeRow`/`#zoomCagrRow` et pousse une config Chart.js construite à la
    volée à partir des `rows` du bloc). `#zoomModal` a un `z-index:1000` (contre `999`
    pour `#analyseModal`/`#ficheModal`) précisément pour pouvoir s'ouvrir imbriqué
    par-dessus la modale Analyse développée.
  - **Suppression d'une fiche** (`#analyseDeleteBtn` → `deleteAnalyseVersion()`) :
    confirmation en **2 clics** inline (1er clic → le bouton devient « ⚠️ Confirmer la
    suppression ? », 2e clic → suppression réelle), **jamais `confirm()` natif** (voir
    "Pièges techniques" point 7). Supprime uniquement la version courante de
    `cerveauData.analyses[nom]` ; s'il en reste, bascule sur la dernière restante,
    sinon ferme la modale. `analyseDeleteConfirming` est remis à `false` (et le texte
    du bouton restauré) à chaque `renderAnalyse()`, pour ne jamais rester coincé en
    état "confirmation en attente" après un changement de version/section.
  - **Images par bloc** (`analyseImagesHtml()`/`wireAnalyseImageEvents()`, partagé
    entre les sections fixes et chaque concurrent via `ownerAttr` = `data-key` ou
    `data-competitor`, résolu par `analyseImagesArrayFromEl()`) : upload fichier **ou**
    ajout par **URL collée** (logo d'entreprise typiquement, sans avoir besoin de le
    télécharger d'abord). Vignettes à `260×180px` (`object-fit:cover`) — volontairement
    grandes pour rester lisibles à l'écran dans un contexte de vidéo YouTube (demande
    explicite). **Glisser-déposer pour réordonner** les images au sein d'un même bloc
    (`draggedImageRef = {arr, idx}` retient la référence directe du tableau source posé
    au `dragstart`, le `drop` sur une autre vignette fait un `splice` sortie/insertion
    dans ce même tableau — pas de réordonnancement inter-blocs, le `drop` est ignoré si
    la vignette cible n'appartient pas au même tableau que la source). **Zoom sur une
    image** : clic sur une vignette → `openImageZoom(src)`, lightbox légère et
    indépendante (`#imageZoomModal`, pas liée à `#zoomModal`/Chart.js).
  - **Contrairement au journal (`notes`, append-only), c'est une fiche qu'on modifie
    sur place** — mais dupliquable (`duplicateAnalyseVersion()`, clone profond via
    `JSON.parse(JSON.stringify())`) pour garder plusieurs versions datées sans jamais
    écraser une version existante (demande explicite : l'entreprise évolue, l'ancienne
    analyse doit rester consultable, et si erreur de saisie l'utilisateur veut pouvoir
    supprimer une version plutôt que la corriger à la main). Sauvegarde explicite
    (bouton, pas d'auto-save à chaque frappe) : les champs texte/listes modifient
    l'objet `v` en mémoire directement au fil de la saisie, `saveAnalyseVersion()`
    persiste sur IndexedDB. Deux points d'entrée : bouton 📊 dans `#ficheModal`
    (`openAnalyseFromFiche()`) et tag « 📊 Analyse développée » dans l'en-tête de
    l'onglet Analyse (`#openAnalyseTag`, pour l'entreprise actuellement affichée).

### Images du Cerveau numérique et du Wolf Labo rangées en FICHIERS (2026-11-12)
Demande de l'utilisateur : une image ajoutée doit rester même si l'original (Téléchargements) est supprimé, sans dépendre du
navigateur. Module « IMAGES RANGÉES EN FICHIERS » dans app.js (`scheduleImageFiles`, `runImageFiles`, `wolfMediaStore`,
`wolfMediaUpload`, `collectImageRefs`), appelé après `persistCerveauData()` / `persistWolfLaboExperiments()` et au chargement :
toute image en data URL (n'importe où dans l'état) et tout lien internet dans un champ image (`image`, `src`, `images[]`) est copié
par le serveur dans `data/mes-portefeuilles/atelier-media/` (mêmes routes que l'Atelier, jamais supprimé, copie Documents), puis la
donnée garde l'adresse RELATIVE `/api/atelier/media?f=…` (jamais le port). Lien d'origine gardé dans `<clé>Origine` (objets).
Liens internet téléchargés par le NAVIGATEUR (fetch CORS) puis envoyés : le serveur, vu comme un robot, est refusé par Wikimedia
(429 « robot policy », constaté) — `/api/atelier/fetch` ne sert qu'en secours. Pas de doublon : empreinte SHA-256 → fichier
(localStorage `wolfMediaHashes`). Rien n'est remplacé avant confirmation du serveur ; échec = image laissée telle quelle (SVG refusé
par le serveur : reste un lien). Testé sur instance jetable : 3 images du socle + 50 logos sur 52 rangés, 0 fichier en plus au
rechargement. Conséquence : l'« Exporter » JSON du Cerveau contient des adresses de fichiers, plus les images elles-mêmes.

### Export PDF (fait, fonctionnel)
Bouton « 🖨 Exporter PDF » sur 5 cibles : Idées de développement, Watchlist,
composition Wolf Portfolio, fiche Analyse développée, chaîne de valeur du Cerveau
numérique. **Choix technique explicite : `window.print()` + une feuille `@media print`
dédiée, pas de librairie externe** (jsPDF/html2canvas auraient ajouté une dépendance
CDN de plus — le site a déjà dû contourner ce genre de fragilité pour Chart.js, voir
"Pièges techniques" point 1 — pour un gain marginal, `window.print()` fait déjà tout le
travail nativement). **Ne pas réintroduire de librairie PDF sans en rediscuter.**

- **Mécanisme partagé** (`exportSectionAsPdf(title, subtitle, bodyHtml)`) : construit
  le HTML imprimable dans une zone dédiée `#printArea` (toujours `display:none` à
  l'écran) avec un en-tête brandé (logo Wolf Analysis + titre + date), puis appelle
  `window.print()`. La feuille `@media print` (fin de `style.css`) masque tout LE RESTE
  de la page (`body > *:not(#printArea)`) et n'affiche que `#printArea` — le navigateur
  propose « Enregistrer en PDF » nativement dans sa boîte de dialogue d'impression, pas
  besoin d'un vrai clic "télécharger" séparé. Classes utilitaires partagées :
  `.print-section` (bloc avec titre `<h3>`), `.print-img-row`/`.print-chart-img`
  (images), `.print-table` (tableaux). **Habillage sombre + or reprenant le design
  system de l'app** (fond `var(--bg)`, cartes `var(--panel-2)`, titres en or,
  `Space Grotesk`) plutôt qu'un style blanc générique — demande explicite ("ça doit
  ressembler fortement à l'application"). `*{print-color-adjust:exact}` force
  l'impression des fonds de couleur (sans quoi certains navigateurs les ignorent par
  défaut pour économiser l'encre) — la case « graphismes d'arrière-plan » de la boîte
  de dialogue d'impression doit rester cochée côté utilisateur, hors de portée du CSS.
  **Piège confirmé (2026-09-06)** : dans la boîte de dialogue d'impression, la
  **destination** doit être « Enregistrer au format PDF » (le générateur PDF natif du
  navigateur), PAS « Microsoft Print to PDF » (un pilote d'impression Windows séparé,
  au niveau OS) — ce dernier gère mal les mises en page complexes de ce projet (taille
  de page personnalisée via `@page`, polices web, images en data URL) et produit un
  PDF quasi vide, symptôme identique à un vrai bug de rendu. Si l'utilisateur rapporte
  un export "vide" alors que l'aperçu écran est correct, vérifier ce point AVANT de
  chercher un bug dans le code — poser la question de la destination choisie en premier.
- **Graphiques Chart.js capturés en image** (`chartCanvasToImgHtml(canvasId)`, via
  `canvas.toDataURL('image/png')`) — un `<canvas>` ne peut pas être déplacé/cloné dans
  `#printArea` sans perdre son rendu (Chart.js dessine sur un contexte précis).
  Fonctionne directement sur les 3 graphiques camembert de l'Analyse développée (aucune
  image externe dessinée dessus, jamais tainté). **Ne fonctionne PAS sur le donut
  Portfolio** (tainté par les logos de position dessinés sans `crossOrigin`, voir
  "Pièges techniques" point 13) — `buildPortfolioExportChartImg()` reconstruit à la
  place un donut jetable hors-écran, sans les plugins de logos custom, uniquement pour
  cet export.
- **JSON reste le format de synchronisation multi-appareils** (voir "Conventions de
  code") — le PDF est un format de lecture/partage en plus, jamais un remplacement :
  ne pas faire dépendre `data/*.json` d'un export PDF.
- **Photos loup en JPEG, jamais en PNG** (`data/wolf-slides/*.jpg` + `data/
  cover-hero-wolf.jpg`) — constaté le 2026-09-08 : ces 15 photos étaient en PNG
  (~2 Mo chacune, ~30 Mo au total) alors que c'est du contenu photographique (portrait
  IA généré, texture/dégradés continus) où le PNG compresse très mal. Un diaporama
  complet (jusqu'à 15 photos en full-bleed) produisait un PDF de 30-50 Mo, très lent à
  charger — y compris/surtout sur mobile. Reconverties en JPEG qualité 85
  (`Pillow`, `img.save(path, 'JPEG', quality=85, optimize=True)`) : ~200 Ko chacune,
  ~10x plus léger, aucune perte visible (vérifié côte à côte). Le code n'a pas eu
  besoin de changer pour `data/wolf-slides/*` (la résolution `WOLF_SLIDES_EXTS =
  ['.png','.jpg','.jpeg']` essaie déjà les trois extensions) — seule la constante
  `WOLF_COVER_HERO_URL` (codée en dur) a dû être mise à jour. **Toute future photo
  ajoutée dans `data/wolf-slides/` ou remplaçant `cover-hero-wolf` doit être déposée
  directement en JPEG**, jamais en PNG brut.
- **Logo de l'entreprise concernée** (`companyLogoUrl(nom)`, résolution dynamique par
  nom comme `portfolioEntityLogo()` — jamais mise en cache en dur, donc apparaît
  automatiquement dès qu'une entreprise est ajoutée au Sheet, sans changement de code) :
  affiché en plus du logo Wolf Analysis dans l'en-tête de l'export Analyse développée
  (`exportSectionAsPdf(..., entityLogoUrl)`, 4e paramètre optionnel) et à côté du nom de
  chaque entité suivie dans l'export Chaîne de valeur (`printCerveauEntityHtml()`).
  Absent silencieusement (pas de logo cassé affiché) si l'entreprise n'est pas suivie.

### Palette graphiques (fait)
`THEME` expose `blue` (`css.getPropertyValue('--blue').trim()`) en plus de `gold`. Les
9 graphiques Chart.js (dont le cours de bourse) utilisent uniquement or/bleu pour leurs
séries de données. Vert/rouge restent réservés au sémantique positif/négatif : badges
CAGR (classes CSS `.pos`/`.neg`) et jauge de valorisation (marqueurs CIBLE/JUSTE/ACTUEL).

### Cours de bourse — historique Sheet dédié (source principale) + repli Yahoo/Stooq (fait)
**Source principale : onglet Google Sheet dédié** (`PRICE_HISTORY_GID = "1420785203"`,
même fichier/`PUBLISHED_ID` que le reste, chargé en parallèle du Portfolio via son
propre `responseHandler` gviz `__handlePriceHistoryGviz` — voir "Pièges techniques"
point 9, 3e source gviz simultanée sur la page). L'utilisateur y a saisi lui-même 20 ans
de clôtures hebdomadaires par entreprise pour contourner le manque de fiabilité du
relais CORS Yahoo/Stooq (voir plus bas). **Mise en page réelle du Sheet (différente de
sa description verbale initiale, vérifiée directement par lecture du CSV publié avant
d'écrire le parsing — voir "Pièges techniques" point 10)** : row1 = nom d'entreprise
dans les colonnes **paires** 0-indexées (A, C, E…), row2 = libellés "Date,Close" sans
intérêt, row3+ = données. **Chaque entreprise a sa propre paire [colonne date, colonne
clôture]** juste avant sa colonne de clôture — **pas d'axe de dates partagé en colonne
A** comme décrit verbalement au départ : les historiques démarrent à des dates
différentes selon l'entreprise (ex. Ferrari démarre en 2016, TotalEnergies en 2006),
donc `handlePriceHistoryRows()` apparie toujours une clôture à la date de **sa propre**
colonne, jamais à une colonne de référence commune. Correspondance avec `companies` par
nom (`findPriceHistoryForCompany()`, `stripAccents()` + `trim()` + casse insensible,
même pattern que `portfolioEntityLogo()`) — les 20 entreprises du Sheet correspondent
toutes exactement aux entreprises suivies (vérifié en test), mais si un nom ne matche
pas, l'entreprise bascule simplement sur le repli Yahoo/Stooq ci-dessous, sans erreur.
`fetchPriceHistorySeries(nom)` repasse les points par `resampleWeekly()` (même fonction
que le chemin Yahoo) par sécurité/cohérence, même si la cadence est déjà hebdomadaire.

**Repli automatique : Yahoo Finance + Stooq**, inchangés, utilisés uniquement pour une
entreprise absente du Sheet dédié. `loadStockChart(ticker, nom)` tente d'abord la
source Sheet (via `nom`) ; si absente, `fetchYahooWeekly()` — qui malgré son nom
récupère du **quotidien** via `period1`/`period2` explicites (pas `range=max`, voir
"Pièges techniques" point 3) puis rééchantillonne en hebdomadaire côté client
(`resampleWeekly()`). Mapping `mapTickerToYahoo` : `.PA` Paris, pas de suffixe
Nasdaq/NYSE, `.L` Londres, `.DE` Francfort, `.AS` Amsterdam, `.MC` Madrid, `.MI` Milan,
`.SW` Suisse, `.T` Tokyo. En cas d'échec, repli sur `fetchStooqWeekly()` (mapping
`mapTickerToStooq`). La source active et le symbole utilisé sont affichés sous le
graphique (`#stockSourceNote`). En cas d'échec des trois sources, message d'erreur
explicite et actionnable dans `#stockStatus` (jamais d'échec silencieux). Sélecteur de
plage (1a/2a/3a/5a/10a/20a/Max, `#rangeButtons`) recalcule l'affichage sans refaire de
fetch. **Canal de régression linéaire** (`computeRegressionChannel()`) superposé au
graphique : moyenne ± 1/2 écarts-types calculés sur les 20 dernières années de clôtures
hebdo (ou tout l'historique dispo si plus court), indépendant du sélecteur de plage —
sur une plage plus courte on ne voit qu'un extrait du même canal. **Palette du
graphique boursier** (`renderStockChart()`, révisée 2 fois de suite en cours de
session — pas les couleurs sémantiques habituelles pos/neg du reste du site, ce sont
des repères visuels/statistiques) : **v2 (actuelle)** — clôture hebdo en **jaune**
(`THEME.yellow`), moyenne mobile **200 semaines** en **blanc** (`THEME.white`,
`borderWidth:2.5`), moyenne mobile **30 semaines** (`computeSMA(closes,30)`) en
**violet fin** (`THEME.violet` — seule exception au design system, où le violet est
autrement "jamais utilisé pour de la donnée", décidée explicitement par l'utilisateur
pour cette ligne précise), **±2σ et la ligne de régression centrale en rouge
pointillé**, **±1σ en bleu pointillé** (inchangé depuis la v1). Corrigé deux fois de
suite sur demande explicite de l'utilisateur (v1 : clôture blanc/SMA200 jaune, toutes
les bandes bleu pointillé et médiane rouge plein → v2 : clôture jaune/SMA200 blanc,
±2σ et médiane passés en rouge pointillé) — **si l'utilisateur redemande encore un
changement de couleur sur ce graphique, vérifier d'abord la palette actuelle en lisant
`renderStockChart()` plutôt que de supposer, l'historique montre que les couleurs ont
déjà tourné deux fois**.

**Piège confirmé — ni Yahoo ni Stooq n'ont de CORS.** Aucun des deux endpoints
n'envoie `Access-Control-Allow-Origin` (vérifié directement), donc un `fetch()` direct
depuis un navigateur est **toujours** bloqué, quel que soit l'hébergement — pas un
problème de `file://`. Fix en place : relais via `corsProxyUrls()`, qui renvoie
**plusieurs** proxies (allorigins.win puis corsproxy.io) essayés en séquence par
`fetchWithRetry()` (12s chacun). **Chaque relais pris isolément reste instable** —
confirmé par tests répétés en conditions réelles (parfois <1s, parfois 15-40s ou échec
pur), mais rarement les deux en même temps : essayer plusieurs proxies en chaîne est
la vraie amélioration de fiabilité, pas juste augmenter le délai sur un seul. Si un
échec total malgré la chaîne se reproduit souvent, ajouter un 3e proxy à
`corsProxyUrls()` est plus simple que de tout réécrire. Piste alternative si le besoin
de fiabilité totale se confirme un jour : **Twelve Data** (`api.twelvedata.com`), qui
envoie `Access-Control-Allow-Origin: *` en direct (vérifié, y compris pour du Euronext
Paris), donc plus besoin de proxy du tout — nécessite une clé API gratuite (inscription
~10s, sans CB) à obtenir par l'utilisateur. **Maintenant secondaire depuis l'ajout du
Sheet dédié** : ne concerne plus que les entreprises hors de cet onglet.

*(Historique : un widget TradingView a brièvement remplacé cette solution, abandonné
suite à une limitation de données bloquante pour les bourses non-américaines — voir
"Pièges techniques" point 8. Ne pas le réintroduire pour le cours de bourse principal
sans un moyen de contourner cette limitation.)*

### Cours de bourse — indicateurs activables/désactivables (fait)
`stockIndicators = {regression, sma200, sma30, prixJusteCible}` (état global) + rangée
de boutons `#stockIndicatorToggles` sous les boutons de plage — demande explicite pour
alléger un graphique qui peut afficher beaucoup d'informations à la fois.
`buildStockChartConfig()` construit `datasets` conditionnellement selon ce flag plutôt
que de toujours pousser les 8 séries. `prixJusteCible` (nouveau, défaut désactivé)
ajoute 2 lignes horizontales constantes (`latest.prixJuste`/`latest.prixCible`, mêmes
couleurs sémantiques que la jauge de valorisation : or/vert) — les 3 indicateurs
existants (régression, SMA200, SMA30) restent activés par défaut, comportement inchangé
tant qu'on ne touche pas aux boutons.

### Portefeuille Dividende — simulateur de croissance (fait)
Remplace l'ancien graphique de projection fixe (10 ans, capital = somme des positions
réelles) par un simulateur interactif : capital de départ, versement mensuel, rendement
moyen et croissance du dividende sont 4 champs éditables (`#dividendeSimCapital/
-Monthly/-Yield/-Cagr`), pré-remplis une seule fois depuis les positions réelles puis
laissés libres (`dividendSimTouched`, évite qu'un re-rendu du portefeuille n'écrase une
saisie utilisateur). Horizon 5/10/15/20 ans (`dividendSimHorizon`). Modèle
(`computeDividendSimSeries()`) : `capital(t) = capital0 + versementMensuel×12×t`
(accumulation simple, aucune hypothèse de plus-value boursière) ; `dividende(t) =
capital(t) × rendement% × (1+croissance%)^t`. Mise en page 2 colonnes
(`.dividende-main-row` : positions à gauche, simulateur à droite — demande explicite),
zoom dédié (`openDividendeSimZoom()`/`#dividendeSimZoomModal`, même pattern de
déplacement de nœud DOM que `openScenarioZoom()`) affichant les mêmes contrôles +
résultats (montant investi/dividendes/croissance à l'horizon choisi) en plein écran.

### Portefeuille Perso — mise en page côte à côte + logos sur les donuts (fait)
PEA et CTO affichés **côte à côte** (`.perso-accounts-row`, grid 2 colonnes, empile sous
1100px) plutôt qu'empilés — demande explicite pour comparer directement les deux
comptes. Donuts PEA/CTO réutilisent désormais `portfolioSegmentLogosPlugin()` (même
plugin Chart.js custom que le donut Wolf Portfolio, générique — juste besoin de
`dataset._logos` et d'un préchargement via `loadImageCached()`), avec repli
lettre/emoji pour les positions hors univers suivi, cohérent avec le reste du site.

### Macro : correction du parsing "Force relative sectorielle" (fait)
Bug trouvé en test (remonté par l'utilisateur : les lignes "1 moi"/"2 mois"/"3 mois" et
"Classement" avaient disparu du tableau ET le graphique Classement sectoriel ne
s'affichait plus) : `handleMacroPowerRows()` utilisait des indices de ligne FIXES
(`rows[12]`, boucle `15..24`), une exception documentée au principe habituel de
reconnaissance de contenu (voir "Pièges techniques" point 10). Cette exception s'est
révélée fausse : **CSV et gviz ne compressent pas les lignes vides de la même façon
sur ce fichier**, donc l'indice fixe pointait vers une ligne différente selon la
méthode de chargement ayant gagné la course — confirmé en comparant les deux sources
en direct (le CSV donnait les bonnes lignes à l'indice attendu, gviz non). Remplacé par
une reconnaissance de contenu : `headerRowIdx` = première ligne dont une cellule
Q..AA se termine par `"(%)"`, `catRow` = la ligne juste au-dessus (l'adjacence relative
survit à la compression différentielle des lignes vides), `dataRows` = toute ligne avec
un libellé en colonne P ET au moins une valeur numérique en Q..AA. Robuste à tout futur
décalage de ligne dans ce fichier, contrairement à l'ancien code.

### Export PDF multi-graphiques — cause racine des graphiques manquants (fait)
Bug remonté deux fois (page Analyse complète ET page Macro complète : les blocs de
texte/tableaux sortaient mais pas les images de graphique). Deux causes réelles
trouvées et corrigées ensemble :
1. **`window.print()` appelé de façon synchrone** juste après avoir inséré des
   `<img src="data:...">` dans le DOM — `exportSectionAsPdf()` attend maintenant que
   toutes les images du bloc à imprimer aient chargé (`img.complete`/évènements
   `load`/`error`, avec un filet de sécurité de 4s) avant d'appeler `window.print()`.
   Un export à une seule image avait presque toujours le temps de rattraper (d'où
   l'impression que ça marchait), pas un export cumulant 9 images ou plus.
2. **`chart.resize()` sans argument** (dans `chartToHiResDataUrl()`) redimensionne le
   canvas sur la taille COURANTE connue du conteneur — dépend d'un cycle de mesure
   (ResizeObserver) qui n'a pas toujours eu l'occasion de tourner, pouvant laisser un
   canvas à 0×0 (`toBase64Image()` renvoie alors l'image cassée `"data:,"`) sans aucune
   erreur visible. Fix : lire la taille RÉELLE du conteneur via
   `getBoundingClientRect()` et la passer explicitement à `resize(w, h)` ; si le canvas
   reste malgré tout à 0×0, l'image est omise proprement (`chartsHtml`/`chartHtml`
   filtrent les URL nulles) plutôt que d'embarquer une image cassée.

### Cerveau numérique — texte riche, blocs compacts, lien, zoom de phase (fait)
- **Gras via sélection** (remplace le style figé par bloc) : la zone de texte
  (`.cec-free-text`) est passée de `<textarea>` à `contenteditable`, stockée en
  `tb.texteHtml` (au lieu de `tb.texte` en clair) — migration automatique
  (`migrateCerveauChains()`, texte existant simplement échappé en HTML, sans perte).
  Bouton "G" dédié (`data-action="free-bold"`) applique `document.execCommand('bold')`
  sur la sélection courante (`mousedown+preventDefault` avant le `click`, sinon la
  sélection est perdue avant que la commande ne s'exécute) — permet de mélanger
  titre/texte normal DANS un seul bloc plutôt que d'empiler plusieurs blocs de styles
  différents. Bénéfice secondaire : un `contenteditable` sans hauteur fixée épouse
  nativement son contenu, `autoGrowTextarea()` n'est plus utilisé pour cette zone.
- **Bloc compact pour un titre court** : la colonne de contrôles latérale (icônes de
  style + bouton gras + stepper de taille + suppression) était assez haute pour forcer
  tout le bloc à ~120px même pour un titre d'une ligne (flex row, la hauteur suit le
  plus grand enfant) — chaque contrôle réduit (`.cec-style-mini` 20×18→16×14,
  `.cec-size-btn` 20×14→16×11, gaps resserrés), suffisant pour qu'un titre court reste
  visuellement bas (confirmé en test).
- **Lien cliquable indépendant de l'image** (`bloc.lien`, bouton "+ Lien") : chip
  `<a href target=_blank>` affichée sous le texte, distincte de "l'image ajoutée par
  URL" (bouton 🔗 sur la zone image elle-même, déjà existant — confirmé toujours
  fonctionnel en test, contrairement à ce que l'utilisateur pensait, probablement un
  cache navigateur sur une ancienne version de `app.js`).
- **Suppression individuelle d'un bloc texte** : déjà correctement implémentée
  (`data-action="free-text-delete"` ne retire que le `textBlock` ciblé, testé en
  isolant avant/après) — même remarque que ci-dessus sur un possible souci de cache.
- **Warning permanent contre la suppression de données** : commentaire fort au-dessus
  de `persistCerveauData()` (voir aussi mémoire long-terme dédiée) — aucune migration
  future ne doit purger `cerveauData`, seule une action utilisateur explicite le peut.
- **Zoom plein écran par phase** (Amont/Transformation/...), usage vidéo YouTube :
  `cerveauZoomedPhase` (index ou `null`), CSS pur (`position:fixed`+backdrop) plutôt que
  déplacement de nœud DOM comme `openScenarioZoom()` — choix délibéré, `renderCerveauPhases()`
  reconstruit tout son HTML (`box.innerHTML = ...`) à quasi chaque interaction (ajouter
  une entreprise, éditer un texte...), ce qui aurait cassé une référence DOM déplacée.
  Un flag relu à chaque rendu survit intact à ces reconstructions fréquentes.

### Bugs corrigés
- **Onglet Secteur inerte** : les boutons `.page-nav-btn` (Analyse/Secteur) n'avaient
  aucun `addEventListener('click', ...)` — `switchPage()` existait mais n'était jamais
  appelée. Corrigé en bas de `app.js` juste avant `initSearch()`.
- **HTML cassé sur les logos du regroupement sectoriel** : `onclick="goToAnalyse(${JSON.stringify(c.nom)})"`
  imbriquait des guillemets doubles dans un attribut HTML lui-même délimité par des
  guillemets doubles, cassant le parsing dès qu'un nom d'entreprise contenait un
  caractère spécial. Remplacé par un attribut `data-nom` + délégation d'événements
  (`initSectorGrid()`), plus robuste (fonctionne aussi avec des noms du type « L'Oréal »).
- **(historique) Moyenne mobile 200 semaines jamais franchie par le cours** : les données
  Yahoo Finance récupérées étaient mensuelles et non hebdomadaires — la "SMA 200" était
  donc lissée sur ~17 ans au lieu de ~4 ans. Point sans objet depuis le passage au widget
  TradingView (code retiré), conservé pour mémoire (voir "Pièges techniques" point 3).
- **Bouton « Exporter » de l'onglet Valorisation trop étroit** : `.zoom-btn` (règle
  déclarée plus loin dans `style.css`) écrasait le `width:auto` de `.objectifs-export` à
  spécificité CSS égale (voir "Pièges techniques" point 5). Corrigé en spécifiant
  `.objectifs-actions .objectifs-export`.
- **Verallia mal classée dans l'onglet Secteur** (finissait dans "Autre / non classé" au
  lieu de "Matériaux") : accentuation incohérente dans la colonne `secteur` du Sheet
  ("Materiaux" vs "Matériaux" selon la ligne, voir "Pièges techniques" point 6). Corrigé
  avec `stripAccents()` dans `normalizeSector()`.
- **Cerveau numérique : impossible de créer une chaîne de valeur / impression d'être
  bloqué sans retour arrière possible** : `prompt()` levait une exception dans certains
  contextes navigateur au lieu de retourner une valeur (voir "Pièges techniques" point 7),
  plantant le clic avant toute création — la navigation retour fonctionnait en réalité
  très bien (testé indépendamment), mais l'utilisateur n'avait jamais rien à voir puisque
  la création elle-même échouait silencieusement. Corrigé en remplaçant les deux
  `prompt()` par un formulaire en ligne (nom + phases, boutons Créer/Annuler).
- **Bouton « 📊 » de la fiche journal (Cerveau numérique) ouvrait toujours l'Analyse
  développée de « null »** au lieu de la bonne entreprise (`openAnalyseFromFiche()`
  appelait `closeFiche()` — qui remet `ficheEntite` à `null` — **avant** de lire
  `ficheEntite` comme argument de `openAnalyse()`). Symptôme décrit par l'utilisateur
  comme intermittent (« des fois ça ne marche pas ») alors qu'en réalité ce point
  d'entrée précis échouait **systématiquement** ; l'autre point d'entrée (tag
  « 📊 Analyse développée » sur l'onglet Analyse, qui passe le nom directement sans
  passer par `closeFiche()`) fonctionnait normalement, d'où l'impression d'aléatoire.
  Corrigé en capturant le nom dans une variable locale avant l'appel à `closeFiche()`.
- **Sélecteur d'entreprise (Cerveau, champ « Ajouter une entreprise ») n'ajoutait rien
  au clic sur une suggestion** : seul `keydown Enter` déclenchait l'ajout — cliquer une
  option de la `<datalist>` avec la souris ne déclenche pas d'événement clavier, donc
  le champ se remplissait sans que rien ne se passe. Corrigé en ajoutant un listener
  `input` qui soumet automatiquement dès que la valeur correspond exactement à une
  entreprise suivie (donc bien une suggestion choisie, pas juste une frappe en cours).

### Onglet Macroéconomie (fait, 4/4 sections)
**Refonte v3 de « Secteur » (2026-11-13, maquette « Macro A v3 » de https://claude.ai/artifact/PFPaha6LoET5dQJABiD8j9)** :
`js/macro-tv.js` (`MACRO_TV.load()`, appelé par `loadMacroSectorData()` depuis `ensureMacroData()` et « Mettre à jour »), CSS `.mx-*`.
- **ETF sectoriels et taux = TradingView** (`/api/tv/history`, AMEX:XLK…XLC + AMEX:SPY depuis 1998, TVC:US10Y / US02Y / FR10Y /
  DE10Y) au lieu du Google Sheet ; le Sheet (et l'ancien Yahoo via Apps Script) ne sert plus que de REPLI (site en ligne sans serveur,
  ou TradingView injoignable : bandeau `#mxStatus`). Remplit les variables d'app.js (`sectorEtfData`, `macroRotationData`,
  `macroCycleData`, `macroPowerData`) : les 4 graphiques, le tableau et « Taux vs Actions/Secteurs » restent ceux d'app.js.
- Calculs repris du Sheet (vérifié : perf. 3 ans des 11 ETF identiques au centième) : rotation = (ETF/ETF₀)/(SPY/SPY₀) hebdo sur
  3 ans ; cycle = Σ base 100 (XLK+XLF+XLI) / Σ base 100 (XLV+XLP+XLU), base = début des 3 dernières années, EMA 20 sem., écart-type
  glissant 20 sem. (historique depuis 1999 maintenant) ; tableau = perf. 1/2/3/6 mois, 1/2/3 ans (clôtures quotidiennes, mois
  calendaires), Classement 0,5/0,3/0,2. Les lignes « Power 1 ans / 3 mois » du Sheet (formule inconnue, non retrouvée) deviennent
  « Force vs S&P 1 an / 3 mois » = perf. du secteur − perf. du SPY (points). Les perf. 1 mois diffèrent un peu du Sheet (référence de date).
- Ajouts : verdict du loup (`#mxVerdict`, z = (ratio − EMA)/σ : ≤ −2 « Il se met à l'abri », ≤ −1 « Il devient prudent », < 1 « Il
  observe », < 2 « Il passe à l'attaque », sinon « Il chasse en meute » ; loup aux jumelles de la banque via `/api/studio/wolf`) ;
  flèches ▲▼ de la semaine sur le Classement (`window.macroRankArrow`) ; « Rotation des flux » (x = 100 × rs / moyenne de rs sur
  4/13/26/52 sem., y = 100 × x / x d'il y a L/4 sem., traînée de 5 sem., 4 zones, « ▶ rejouer ») ; « Les flux de la semaine »
  (changements de place + bascule du ratio vs sa moyenne) ; « Taux à 10 ans » (US 10 ans, variation 1 mois, 10a−2a, taux réel =
  10 ans − CPI FRED, OAT − Bund).
3 sources sur le même Sheet publié, gids dédiés, chargées en parallèle du reste
(`loadMacroCycleData()`/`loadMacroRotationData()`/`loadMacroPowerData()`, tous les
trois via `loadSheetDual()` — factory générique CSV+gviz+responseHandler dédié,
introduite ici pour ne pas réécrire 3 fois de plus le boilerplate déjà dupliqué pour
Portfolio/historique de prix). `colToIdx('AB')` convertit une lettre de colonne Sheet
en index 0-based, utilisé partout dans ce module plutôt que des indices en dur.
**Mise en page en 2 colonnes** (`.macro-charts-row`, grid 2 colonnes, empile en 1 sous
1100px) pour que 2 graphiques tiennent côte à côte, demandé explicitement ("prennent la
moitié de la page").

- **Cycle de Marché — Offensif vs Défensif** (`MACRO_CYCLE_GID = "1014329874"`) :
  ratio (Technologie + Finance + Industrie) / (Santé + Conso. de base + Services
  publics), **déjà calculé dans le Sheet** (colonnes AV=ratio, AW=EMA20, AX=écart-type,
  AY/AZ=±2σ, BA/BB=±1σ, BD/BE=flags Euphorie/Panique) — lu tel quel, aucun recalcul
  côté app. Colonne date G, commune à tout l'onglet (vérifiée alignée pour toutes les
  entreprises avant d'écrire le parsing). **Piège trouvé et corrigé** : la colonne
  Technologie donnée par l'utilisateur (K) contenait en réalité le prix brut XLK/100,
  pas un ratio — la vraie colonne (nommée `Technologie`, même schéma que les autres
  secteurs) est O (voir "Pièges techniques" point 14). Sélecteur de plage 5/10/20 ans/
  Max (`#macroCycleRangeButtons`, même pattern que le cours de bourse), badge Euphorie/
  Panique/Neutre basé sur les 2 dernières colonnes flag, bouton zoom dédié
  (`openMacroCycleZoom()`, réutilise `#zoomModal` avec une config reconstruite —
  pas de sliders ici contrairement au zoom scénario, donc pas besoin de déplacer un
  élément DOM vivant). Couleurs : ratio brut blanc, EMA20 rouge, **±2σ rouge pointillé**
  (bleu pointillé à l'origine, changé sur demande explicite — même révision que le
  graphique boursier), ±1σ bleu pointillé inchangé.
- **Rotation Sectorielle GICS vs S&P 500** (`MACRO_ROTATION_GID = "1706659327"`) :
  11 secteurs déjà exprimés en ratio rebasé (~1.00 au début de la fenêtre disponible
  sur cet onglet, ~3 ans d'historique) — **pas de série S&P 500 séparée à tracer**,
  chaque secteur est déjà "vs S&P 500" ; une ligne de repère horizontale à 1.00 sert de
  référence visuelle (confirmé par la capture de référence de l'utilisateur : sa
  légende ne liste que les 11 secteurs, pas de S&P 500). **Sélecteur de plage 1/2/3 ans**
  (`#macroRotationRangeButtons`, `macroRotationRange`, même pattern de découpage par
  date que le cours de bourse) — volontairement plus court que les autres sélecteurs du
  site (5/10/20 ans), l'onglet source n'a que ~3 ans d'historique. Bouton zoom
  (`openMacroRotationZoom()`), même pattern que ci-dessus.
- **Poids relatif des secteurs** (camembert, `buildMacroWeightChartConfig()`) :
  dérivé de `macroRotationData`, prend la **dernière valeur connue** de ratio de
  chaque secteur (recule dans la série si la toute dernière ligne a un trou) et la
  normalise en %. **Approximation volontairement affichée comme telle** (sous-titre
  explicite) : ce n'est pas une vraie pondération de capitalisation boursière, juste
  une lecture rapide de qui pèse le plus dans le mouvement récent — les ratios sont
  rebasés à 1.00 au début de la fenêtre, pas une mesure de taille absolue.
- **Classement sectoriel** (barres triées, `buildMacroRankingChartConfig()`) : reprend
  directement la ligne **"Classement" déjà calculée dans le Sheet** (pondération
  1/2/3 mois à 0,5/0,3/0,2, formule confirmée par l'utilisateur via capture d'écran de
  sa formule Sheet) — aucun recalcul, triée du secteur le plus performant au moins
  performant, mêmes couleurs par seuil que le tableau de force relative
  (`macroPowerColorHex()`, version hex de `macroPowerColorClass()` pour les barres
  Chart.js qui ont besoin d'une couleur directe et non d'une classe CSS).
- **Tableau de force relative sectorielle** (`MACRO_POWER_GID = "30985186"`, onglet
  "Dashboard cycle") : **seul tableau de tout le projet dont le parsing utilise des
  positions de ligne fixes** (lignes 12 à 24, colonnes P à AA) plutôt qu'une
  reconnaissance de contenu — exception volontaire au principe habituel (voir "Pièges
  techniques" point 10) car ce n'est pas un onglet "tableau de bord" à plusieurs blocs
  avec espacements variables comme Wolf Portfolio, juste un unique petit bloc à mise en
  page stable, vérifiée directement sur le CSV réel avant d'écrire le code. Ligne 12 =
  catégorie (Sensible/Défensif/Cyclique, affichée en sous-texte sous chaque en-tête de
  colonne), ligne 14 = noms de secteur (lus depuis le Sheet, pas codés en dur), lignes
  15-24 = les 10 mesures (Classement, Power 1 an, Power 3 mois, puis performance
  1/2/3/6 mois et 1/2/3 ans) × 11 secteurs. **Coloration automatique** par seuil sur
  chaque cellule (`macroPowerColorClass()`) : < -3% rouge vif (`.mp-red-strong`), entre
  -3% et 0% rouge clair (`.mp-red-light`), entre 0% et 5.5% vert clair
  (`.mp-green-light`), ≥ 5.5% vert vif (`.mp-green-strong`) — seuils donnés
  explicitement par l'utilisateur. Tableau scrollable horizontalement (`overflow-x`),
  première colonne (libellés de ligne) fixée en `position:sticky`.
- **Indicateurs macroéconomiques US** (PIB, consommation, investissement, dépenses
  publiques, balance commerciale, taux à 10/2 ans, spread, inflation, taux réel) — 100%
  automatisé, clés API fournies par l'utilisateur (BEA + FRED, voir section suivante).

#### Indicateurs macro US : BEA (direct) + FRED (via relais CORS) — implémenté
Décision prise avec l'utilisateur après vérification technique (`curl` sur les deux API,
présence ou non de l'en-tête `Access-Control-Allow-Origin`) : **API BEA en appel direct**
(`apps.bea.gov/api/data`, `Access-Control-Allow-Origin:*` confirmé), **API FRED via le
relais CORS déjà en place** (`fetchWithRetry()`/`corsProxyUrls()` — n'envoie aucun
en-tête CORS, même comportement que Yahoo Finance/Stooq). Les 2 clés (gratuites, faible
privilège, aucun risque financier en cas d'exposition côté client contrairement à une
clé payante) sont codées en dur dans `app.js` (`BEA_API_KEY`, `FRED_API_KEY`) — ce
n'est pas un problème pour ce projet ("pas de backend" assumé partout ailleurs).

**Mapping des tables/lignes BEA, vérifié valeur par valeur contre le Sheet avant
d'écrire le code** (même discipline que pour la colonne Technologie du Cycle de
Marché, voir "Pièges techniques" point 14) :
- `T10101` (Percent Change From Preceding Period), ligne 2 = Personal consumption
  expenditures (colonne Sheet "C (%)"), ligne 7 = Gross private domestic investment
  ("I (%)"), ligne 22 = Government consumption expenditures and gross investment
  ("G (%)"). Valeurs confirmées identiques ou très proches de celles déjà saisies dans
  le Sheet (petits écarts normaux dus aux révisions trimestrielles/annuelles du BEA
  entre la saisie manuelle et l'appel API).
- `T10105` (Current Dollars, niveaux), ligne 1 = PIB nominal (colonne Sheet "PIB"),
  **valeurs identiques à la décimale près** au Sheet une fois divisées par 1000
  (`UNIT_MULT=6` ⇒ la valeur brute est en millions, donc `/1000` pour l'exprimer en
  milliards). Ligne 15 = Net exports of goods and services — **piège trouvé** : la
  colonne Sheet "X-M Billions of Dollars" n'est PAS le niveau de cette ligne malgré son
  nom, c'est la **variation trimestre sur trimestre** de ce niveau (vérifié : la
  différence entre deux trimestres consécutifs de la ligne 15 correspond exactement aux
  valeurs déjà présentes dans le Sheet, alors que le niveau brut ne correspond à rien
  — un niveau positif de +144 Md$ serait d'ailleurs impossible, les USA sont
  structurellement en déficit commercial). D'où `trade = netEx(trimestre) -
  netEx(trimestre précédent)` dans le code, pas la valeur brute de la ligne.
- FRED : `DGS10`/`DGS2` (taux 10/2 ans quotidiens) lus à la **dernière valeur connue
  avant ou à la fin du trimestre** (`fredValueAtOrBefore()`, pas une moyenne).
  `CPIAUCSL` avec `units=pc1` (FRED calcule lui-même la variation sur un an, pas besoin
  de le faire côté client). **Spread (10-2) et taux réel (10 ans − inflation) sont
  calculés côté client** par simple soustraction, pas des séries FRED séparées —
  vérifié que cela correspond exactement aux colonnes K/M déjà présentes dans le Sheet
  (ex. `4,21 - 2,5 = 1,71`, valeur du Sheet).
- **Historique complet fetché** (`Year=X` côté BEA, `observation_start=2006-01-01` côté
  FRED — même fenêtre de 20 ans que le reste du site), pas seulement le dernier
  trimestre. **Cache `localStorage` de 24h** (`wolfAnalysisMacroFundamentals`,
  `MACRO_FUND_CACHE_MS`) pour éviter de re-fetcher à chaque visite dans la même
  journée — au-delà, re-fetch automatique au chargement de l'app (pas besoin d'action
  de l'utilisateur). Le tableau affiché ne montre que les 12 derniers trimestres
  (`recent = macroFundamentalsData.slice(-12)`), lisible sans scroll excessif — la
  donnée complète reste en mémoire/cache si besoin d'aller plus loin un jour.
  **Pas besoin du système d'export/sync via `data/*.json`** utilisé pour les autres
  onglets (Idées, Watchlist...), puisque la source de vérité est directement l'API, pas
  une saisie de l'utilisateur — en cas d'échec (clé invalide, API en panne, relais CORS
  down), `renderMacroFundamentalsError()` affiche un message explicite au lieu d'un
  tableau vide silencieux.

### Demandé, non commencé — nécessite une décision d'architecture
1. **Onglet Superinvestors (13F)** — pas d'API gratuite fiable et accessible en CORS
   pour les données 13F de la SEC. Options : API payante (WhaleWisdom...), ou compilation
   manuelle périodique par Claude dans le Sheet (même schéma que les données actuelles :
   Sheet = source de vérité, le site ne fait qu'afficher).
2. **Onglet Résumé Hebdo / "Revue de la semaine"** — la partie affichage est **faite**
   (voir "Onglet Revue de la semaine"), mais la collecte web + synthèse automatisée
   reste **manuelle en conversation**, pas un vrai cron : impossible côté client pur sur
   un site 100% statique. Piste explorée avec l'utilisateur : script GitHub Actions
   programmé (clé API en secret GitHub, jamais exposée côté client, écrit
   `data/revue.json`) — non retenue pour l'instant, l'utilisateur a choisi le
   déclenchement manuel en conversation plutôt que de mettre en place cette
   infrastructure. À reconsidérer si le besoin d'automatisation réelle se confirme.
3. **Onglet "Résultats" (calendrier des publications)** — demandé, pas commencé.
   Finnhub (API gratuite envisagée) **vérifié techniquement** : CORS OK en direct
   (pas besoin de relais proxy), mais le **calendrier de résultats en plan gratuit ne
   couvre que les valeurs américaines** — Euronext (donc la majorité du portefeuille,
   très majoritairement européen) nécessite un abonnement payant. Décision : basculer
   sur le pattern habituel du projet, un **nouvel onglet Google Sheet dédié** (saisie
   manuelle des dates de publication, comme l'historique de prix ou le Cycle de
   Marché) plutôt qu'un abonnement payant pour une fonctionnalité secondaire — en
   attente que l'utilisateur crée cet onglet Sheet et communique son gid.

## Conventions de code

- Tous les textes UI, commentaires de code et messages d'erreur sont **en français**.
- Formatage des nombres : `toLocaleString('fr-FR', ...)` partout (virgule décimale,
  espace milliers).
- Gestion d'erreur : jamais d'échec silencieux — toute source de données externe
  (Sheet, Stooq) doit avoir un état "chargement" / "erreur" visible à l'utilisateur avec
  un message actionnable, pas juste une page qui reste bloquée.
- `chartInstances` (objet global) garde une référence à chaque instance Chart.js active,
  détruite avant recréation (`destroyCharts()`) pour éviter les fuites mémoire au
  changement d'entreprise.
- `chartConfigs` (objet global) garde la config brute de chaque graphique pour alimenter
  la modale de zoom (`openZoom(key, title)` / `cloneChartConfig()` clone les datasets
  pour ne pas partager la même référence entre le graphique normal et sa version zoomée).
- `scenarioCharts` (objet global séparé, onglet Valorisation) suit le même principe de
  destruction avant recréation que `chartInstances`, mais **volontairement pas relié à
  `chartConfigs`/`openZoom`** : les graphiques de scénario n'ont pas de bouton zoom
  (non demandé, cohérent avec la capture de référence fournie par l'utilisateur).
- Pattern général pour toute donnée que l'utilisateur voudrait "garder en mémoire durablement,
  disponible sur tous ses appareils" sans backend : `localStorage` (données texte/JSON légères
  — objectifs, watchlist) ou **IndexedDB** (données lourdes avec images en base64 — cerveau
  numérique, `localStorage` saturerait vite son quota ~5-10 Mo) pour l'usage immédiat sur
  l'appareil courant + un bouton d'export JSON + un fichier socle dans `data/` que Claude
  met à jour (commit + push) quand l'utilisateur transmet l'export en conversation. Ne pas
  proposer d'écriture directe vers Google Sheets ou GitHub depuis le navigateur (identifiants
  exposés côté client) sans en discuter explicitement avec l'utilisateur au préalable.
