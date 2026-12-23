# Onglet Analyse et fiches thèse

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Plus de « prix cible −20 % » ni de plafond 25x depuis le 2026-12-20 (`docs/valorisation.md`).

### Ordre de la fiche (2026-12-23, sa demande)
Deux vues (`#ficheTabs`, `BLOCS.setMode`) : **« Graphique et chiffres »** s'ouvre d'office (une ligne de résumé, Mon graphique, la comparaison, les concurrentes, puis
Cours et régression, Valorisation, ratios, historiques) ; **« Ma décision »** regroupe le bandeau Décision, les étapes et les scénarios. Le bloc « Face à son métier »
est retiré : le fonds du secteur est un repère de la comparaison.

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
- **Mise en page** : le dessin d'abord (74 % de la hauteur de l'écran), outils en icônes à gauche, légende dessous. Agrandir / rétrécir : la CARTE entière
  passe en plein écran (`bg-grand`), donc tous les outils restent. Traits fins (1 px) pour ses prix : son choix.
- **Fonds** (bouton ◐) : noir, gris foncé, gris clair, crème, blanc ou « Ma couleur » (`CHOIX_FOND`, `V.fond` = nom ou `#rrggbb`, 2026-12-23) ; `palette()` en déduit
  textes et grille. Fond foncé : baisses en gris clair ; fond clair : baisses en noir ; hausses toujours vertes. Aucun texte sur les
  supports, résistances et lignes de prix, sauf un nom qu'il a écrit lui-même : sinon c'était illisible.
- **Couleurs des bougies** (2026-12-23) : même bouton ◐. Cinq réglages prêts et deux couleurs libres, gardés séparément pour les fonds foncés et les fonds clairs
  (`BOUGIE`, `V.bou`). Sans choix, les couleurs d'origine restent.
- **Page Graphique et liste sur le côté** : `docs/graphique.md`.
- **Tracés** : niveau, zone de support, zone de résistance (2 clics), canal parallèle (3 clics : 2 points sur une branche, 1 sur l'autre), médiane toujours
  calculée. Un clic choisit un tracé, puis on tire ses poignées ou son corps ;
  un canal en a six (quatre coins, un milieu par barre) et se prolonge à gauche (`extg`, non au départ) et à droite (`ext`, oui au départ), séparément ; petite barre pour le prix, le nom, support / résistance, prolonger. Échap, Suppr, Ctrl+Z.
- **Mesurer** (2026-12-23, sa demande, `mesure`, `peindreMesure`) : règle dans les outils, deux clics. Variation en %, en prix, jours de calendrier et nombre de bougies ;
  vert à la hausse, rouge à la baisse. TOUJOURS aimanté, même aimant éteint. Lue du plus ancien au plus récent, quel que soit l'ordre des clics. Reste affichée au zoom
  et d'une durée de bougie à l'autre ; clic suivant = nouvelle mesure, Échap l'efface. Jamais enregistrée.
- **Stylo** (2026-12-23, sa demande) : trait à main levée, sans aimant. Cinq couleurs, trois épaisseurs (`V.sty`), gomme (un trait entier à la fois), « Tout effacer », Terminé
  ou Échap. Gardé dans `wolfTraces` (`k: 'stylo'`, points en jours et en prix), donc il suit le zoom, le défilement et la durée des bougies. Outil éteint : un clic choisit
  le trait, on le tire ou Suppr. Effacé = corbeille, une ligne par jour. Le graphique ne défile pas à la souris tant que le stylo est actif (la molette zoome).
  À ne pas confondre avec le stylo d'écran (`js/stylo.js`, Alt+D), jamais enregistré.
- **Aimant** (`aimant`) : ouverture, haut, bas, clôture des bougies, et les trois branches des canaux (haut, médiane, bas). En semaine ou en mois, le jour
  exact du plus haut ou du plus bas est gardé : le tracé tombe sur la bonne bougie dans toutes les durées.
- **Données** : `wolfNiveaux` (niveaux, format inchangé) et `wolfTraces` (zones, canaux, `corbeille`), dans `KEYS`, par symbole. Une seule porte d'écriture :
  `changer`. Un tracé retiré va dans la corbeille (« Remettre » dans « Mes tracés »). Réglages d'affichage : `wolfBougies`, aussi dans `KEYS` (`mms` moyennes, `off` masqués, `aim`).
- **Prix affichés** (2026-12-23, son choix), chacun avec son œil : les ACHATS MAX des trois scénarios (corail, or plus épais, vert), son prix juste réaliste
  de Prix par secteur (or en pointillé), prix payé (cotation en euros et position visible seulement, via `heldAll`), mes niveaux, zones et canaux.
  Avant : trois prix justes et un seul achat max ; quand seule la croissance change, les trois prix justes sont identiques. Un niveau hors de 1/3 à
  3 fois le cours, ou masqué, n'étire pas l'échelle.
- **Une seule source : Prix par secteur** (2026-12-23, demande de l'utilisateur : « tout au même endroit »). `BOUGIES.achats(nom, sym, devise)` lit
  `PRIX_UI.achatsMax` (achats max des trois scénarios et prix juste, mêmes chiffres que la carte de la page). Servent aussi : la grille d'une filière et la barre
  Décision (`js/pipeline.js`) ; le parcours vidéo lit `pubItems().max`. Ne plus lire l'achat max dans Valorisation (`valoAchatMax` est retiré).
- Un réglage de Valorisation plus récent et différent, pas encore envoyé, est DIT sous le graphique (`valoNonEnvoyee`, js/app.js), jamais utilisé à la place.
  Une fiche plus récente que le réglage fait foi. Rendement visé autre que 12 % : message. Pas de fiche : « manquant » avec la raison.
- **Couleurs des moyennes** (son choix) : 20 vert, 30 jaune, 50 orange, 100 rouge, 200 violet.
- **Canal** : barre du haut rouge (résistance), barre du bas verte (support) ; fond vert si haussier, rouge si baissier, gris si neutre. **Maj enfoncée** (`droit`) : 2e point au prix du 1er, donc canal horizontal ; en tirant un coin, la barre se remet à plat. Type lu dans la pente
  (`typeCanal`), ou choisi avec l'engrenage du canal (`ty`).
- **Moyennes mobiles** 20, 30, 50, 100, 200, comptées en bougies affichées (jours, semaines ou mois) ; « 200 semaines » en plus hors de la vue semaine.
- Échelle log : un canal reste droit et parallèle dans l'échelle affichée, donc ses prix changent un peu d'une échelle à l'autre.
- Chargé seulement quand la carte approche de l'écran. PC seulement.
