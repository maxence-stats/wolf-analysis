# Historique : consignes périmées

> Archivé le 2026-12-22. Ne plus appliquer. Gardé pour comprendre l’ancien code et ne pas refaire les mêmes erreurs.

> **Raison :** Le Google Sheet ne sert plus à rien (actions = TradingView depuis le 2026-10-27, portefeuilles = fichier local depuis le 2026-11-08, macro = FRED et TradingView depuis le 2026-12-22).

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

> **Raison :** Le Google Sheet ne sert plus à rien (actions = TradingView depuis le 2026-10-27, portefeuilles = fichier local depuis le 2026-11-08, macro = FRED et TradingView depuis le 2026-12-22).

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

> **Raison :** Pages lues dans le Sheet, remplacées par « Mes portefeuilles » le 2026-11-08 (code gardé, inactif).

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

> **Raison :** Pages lues dans le Sheet, remplacées par « Mes portefeuilles » le 2026-11-08 (code gardé, inactif).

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

> **Raison :** Pages lues dans le Sheet, remplacées par « Mes portefeuilles » le 2026-11-08 (code gardé, inactif).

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

> **Raison :** Pages lues dans le Sheet, remplacées par « Mes portefeuilles » le 2026-11-08 (code gardé, inactif).

### Portefeuille Perso — mise en page côte à côte + logos sur les donuts (fait)
PEA et CTO affichés **côte à côte** (`.perso-accounts-row`, grid 2 colonnes, empile sous
1100px) plutôt qu'empilés — demande explicite pour comparer directement les deux
comptes. Donuts PEA/CTO réutilisent désormais `portfolioSegmentLogosPlugin()` (même
plugin Chart.js custom que le donut Wolf Portfolio, générique — juste besoin de
`dataset._logos` et d'un préchargement via `loadImageCached()`), avec repli
lettre/emoji pour les positions hors univers suivi, cohérent avec le reste du site.

> **Raison :** Yahoo, Stooq et le Sheet sont remplacés par TradingView depuis le 2026-11-13.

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

> **Raison :** L’ancien Classement est masqué, remplacé le 2026-12-21 par le Classement du Wolf Univers.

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

> **Raison :** Lecture du Sheet macro, abandonnée le 2026-12-22.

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

> **Raison :** Bugs déjà corrigés.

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

> **Raison :** Demandes jamais commencées : à relire avant de les proposer de nouveau.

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

## Valorisation à deux tableaux (remplacée le 2026-12-22)
Raison : « c'est un peu 2 fois la même chose ». Remplacée par trois cartes complètes (`docs/valorisation.md`). Ancienne consigne :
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

## Ancien Portefeuille Dividende (remplacé le 2026-12-23)
Raison : le bouton d'ajout était dans l'ancien Classement masqué, donc la page restait vide ; écran jugé trop chargé.

#### Onglet Portefeuille Dividende (fait, fonctionnel)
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

#### Portefeuille Dividende — simulateur de croissance (fait)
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

