# Onglet Analyse et fiches thèse

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Plus de « prix cible −20 % » ni de plafond 25x depuis le 2026-12-20 (`docs/valorisation.md`).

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

### Fiches thèse du loup dans Analyse › Vue d'ensemble (fait, 2026-11-15)
Bloc « 📄 Mes fiches thèse » sous les graphiques Cours & régression / Valorisation (`#fichesThese`, `js/fiches-these.js`, CSS `.ft-*`,
appelé par `renderCompany` ; d'abord dans l'onglet Valorisation, déplacé à la demande de l'utilisateur) : dernière fiche en grand
(aperçus des 2 pages, verdict, cours, 3 prix justes, décision, « 📄 Ouvrir le PDF »), versions précédentes, puces des autres entreprises.
Données = store `fiches` (`data/mes-portefeuilles/fiches.json`, serveur v=24 : un `items.<id>` ne disparaît pas sans `deleted`), PDF et
PNG dans `atelier-media`. Remplies par le skill `wolf-fiche-these` (`generer_fiche.py` les envoie à chaque génération). Corbeille `trash`.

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

## Mon graphique en bougies (`js/bougies.js`, 2026-12-22)
- Dans la fiche (`#bgSlot`, monté par `drawFiche` de blocs.js). Dessin : Lightweight Charts, bibliothèque gratuite de TradingView. Le widget gratuit
  ne sait ni afficher ses propres prix ni ouvrir toutes les actions européennes. Cours : `/api/tv/history?…&ohlc=1`, regroupés en semaine ou mois.
- Lignes : trois prix de Prix par secteur, prix payé (cotation en euros et position visible seulement, via `heldAll`), niveaux posés à la main.
- Niveaux : `wolfNiveaux` (dans `KEYS`), par symbole. Réglages d'affichage : `wolfBougies`. Un niveau hors de 1/3 à 3 fois le cours n'étire pas l'échelle.
- Chargé seulement quand la carte approche de l'écran. PC seulement.
