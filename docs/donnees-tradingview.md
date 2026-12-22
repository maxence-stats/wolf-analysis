# Données d’actions : TradingView

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Depuis le 2026-12-22, le Google Sheet ne sert plus à RIEN (ni portefeuilles, ni macro).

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

## Comptes annuels sur 20 ans (2026-12-22, serveur v32)
`GET /api/tv/fundamentals?symbol=EURONEXT:TTE` → `tv-data/tv_fundamentals.py`, même websocket public que `tv_history.py`, cache 24 h dans
`cache-prix/<SYM>-comptes.json` (dernière copie rendue avec `stale: true` si TradingView ne répond pas). Il donne ce que l'adresse
« scanner » renvoie vide : OCF, FCF, actif net, EBITDA et bénéfice par action, P/OCF, P/B, EV/EBITDA, PER, cours de fin d'exercice, ventes par
métier et par région. Index 0 = dernier exercice, années dans `fiscal_period_fy_h`. Montants dans la devise du titre principal (Unilever :
livres, alors que l'appli affiche des pence) : n'utiliser que des croissances et des multiples, ou afficher la devise.
