# Macroéconomie

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

Simulateur « Taux et inflation » : `docs/simulateur-taux.md`.

### Onglet Macroéconomie (fait, 4/4 sections)
**PLUS AUCUN GOOGLE SHEET NI RELAIS APPS SCRIPT (2026-12-22)** : fichiers Google fermés, relais retiré de l'appli (il était public et donnait
l'onglet perso). Ne jamais le remettre. **Séries économiques = FRED d'abord**
(CSV public `fredgraph.csv`, sans clé, demande de l'utilisateur : ne pas solliciter TradingView pour rien), TradingView en secours puis dernière copie ;
logique dans `tv-data/tv_history.py` (symboles `FRED:<ID>`, copie 12 h, unité FRED), côté appli `fetchFred` / `fetchNationalAccounts`. Exception :
BAMLH0A0HYM2 sur TradingView (FRED n'en donne plus que 3 ans). ETF sectoriels et taux de marché = TradingView. Macro sur PC seulement. Ce qui parle du Sheet, de BEA ou d'Apps Script ci-dessous est historique.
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
