# Screener : Wolf Univers, classement, tier list

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Secteur, Watchlist et Listes TradingView sont retirés de la navigation depuis le 2026-12-21 (code gardé).

### Screener → « 🌐 Wolf Univers » (fait, 2026-12-21 ; d'abord appelé « Mon univers »)
`#pageUnivers`, `js/univers.js` (`window.UNIVERS_UI`), CSS `.un-*` en fin de style.css. Maquette validée (page « Version 3 ») :
https://claude.ai/artifact/EjqrC72kQh1njm6jDcPWdo. Univers = watchlist TradingView « Wolf Univers Moteurs Ancres » (172 valeurs,
15 filières), relevée par Claude dans `data/tv-univers.json` (git-ignoré, `familles[{titre, court, symbols}]` ; copie publique `data/public/tv-univers.json` lue par le téléphone, familles seulement : la réécrire en même temps) ; « mets à jour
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
**Navigation : remplacée le 2026-12-22 par le menu de gauche, voir `docs/cockpit.md`.** Avant : **navigation simplifiée (2026-12-21)** : Screener = Wolf Univers (ouvert par défaut), Classement, Comparaison, Tier List, Filtres ;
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

### Onglet Secteur (fait, fonctionnel)
- 11 secteurs GICS + bucket "Autre / non classé"
- Regroupement automatique des entreprises par secteur (normalisation par mots-clés
  depuis le champ `secteur` déjà présent dans les données, pas besoin d'un onglet
  Google Sheet séparé)
- Logos cliquables → ramènent sur l'onglet Analyse avec l'entreprise sélectionnée
  (délégation d'événements sur `data-nom`, pas d'attribut `onclick` inline — voir
  "Bugs corrigés" ci-dessous)
