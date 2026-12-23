# Menu de gauche et Accueil (cockpit)

Créé le 2026-12-22 d'après les maquettes validées (style 2 « Blocs »). Fichiers : `js/cockpit.js`, `css/cockpit.css`, `#ckNav` et
`#pageAccueil` dans `index.html`. Le reste de l'appli garde son ancien style : on refait une page à la fois
(suite prévue : page société, Portefeuille, Marché, YouTube).

## Menu
- **Investir** : Accueil, Entreprises (page du même nom, plus Wolf Univers, Classement, Prix par secteur, Comparaison, Atelier), l'entreprise ouverte avec son
  logo (Vue d'ensemble, Valorisation, Documents), Portefeuille (dessous : Mes thèses, `docs/theses.md`), Marché. **YouTube** : Planning, Ma vidéo et Mes pubs (`docs/pubs-videos.md`), Studio, Publications, Tier List.
  **Réserve** : Le Live (rangé ici à sa demande le 2026-12-22), Filtres, Revue de la semaine, Wolf Labo, Éditeur PDF, Idées, Alertes, Cerveau numérique. Rien n'est supprimé.
- Le cockpit YouTube s'ouvre sur « Planning » (`js/planning.js`).
- Listes `COCKPITS`, `FICHE`, `RESERVE` (js/cockpit.js). **Le menu ☰ du téléphone a sa propre liste** : `MOBILE_NAV_MANIFEST` (js/app.js),
  à modifier en même temps. Les sous-menus en haut de page restent dans `index.html` (`.page-subnav`, `NAV_GROUPS`).
- Un bouton de menu doit garder `data-page` : chaque onglet lance son chargement sur un clic délégué `[data-page="pageXxx"]`.
- `switchPage` appelle `COCKPIT.onPage`, `renderCompany` appelle `COCKPIT.onCompany`, la fin du chargement appelle `COCKPIT.ready`.
- Menu replié et Réserve ouverte : `wolfMenuReplie`, `wolfMenuReserve` (localStorage, simple affichage, hors `KEYS`).
- Choisir une entreprise dans la recherche ouvre sa fiche, sauf si une page de la fiche est déjà ouverte.

- Depuis le 2026-12-22, Prix par secteur, Wolf Univers et Classement sont des lignes du menu sous Entreprises (`sub: true` dans
  `COCKPITS`) ; la barre d'onglets du haut est masquée sur ces trois pages.

## Accueil
- **Performance = TRI (2026-12-23)** : courbe, durées et 7 jours par `MP_ENGINE.triCurve` ; indices avec le même argent aux mêmes dates, dividendes compris
  (`MP_UI._indices()`, repli sans dividendes au téléphone, écrit dans la légende). Mêmes chiffres que Portefeuille et le Bilan de l'année.
- Quatre performances toujours affichées (1 mois, 6 mois, 1 an, depuis le début) avec CAC 40 et S&P 500 (`P.perfs`, `.ck-perf`) ; un clic
  change la courbe (`curve`, repères à gauche, valeur au bout de chaque ligne). Portefeuille plus jeune que la durée : la vraie date de départ est écrite.
- Cours : la dernière copie du PC s'affiche d'abord avec sa date, puis TradingView (`loadHistoryCopy` dans `js/mes-portefeuilles.js`).
- **Portefeuille** : ouvre toujours sur le Wolf Portfolio, face au CAC 40 et au S&P 500 (en euros), sur 1 mois, 6 mois, 1 an ou depuis le début.
  Bouton « Perso » (PEA + CTO) : POURCENTAGES SEULEMENT, jamais de montant, même déverrouillé (demande du
  2026-12-22) ; noms de positions seulement dans le camembert, code entré. Absent du site public (pas de données perso). Ne jamais afficher ici le portefeuille fictif du mode verrouillé.
- **Camembert** (`cardPie`, `MP_UI.camembert`, 2026-12-22, à la place de la carte du vent) : logos et pourcentages, jamais de montant, liquidités
  comprises. Suit le bouton Wolf / Perso. Perso sans le code : aucune position, juste « Entrer mon code ». Avec le code : noms et logos (accord du
  2026-12-22, qui remplace l'interdiction de nommer les positions perso ici).
- **Où va l'argent** : 1 semaine à 1 an au choix (`FP`, `loadFlows`) ; « 2 mois » est calculé sur l'historique (serveur du PC seulement). Le « vent » reste sur 3 mois.
- **Vent** : performance 3 mois du fonds sectoriel américain (XLK…) moins celle de SPY. Plus de 1 point = dans le dos, moins de −1 = de
  face, sinon neutre. **Le vent d'une entreprise est celui de son métier** (`ventDe`, `SUB`, `SUBI` : logiciels IGV, puces SMH, banques KBE…),
  sinon celui du grand secteur (`SECT`, `INDU`). Raison : la Technologie, tirée par les puces, donnait « vent de face » à des éditeurs de
  logiciels en hausse. Repère seulement, ne change aucun prix. Les tuiles de l'Accueil restent les 11 grands secteurs (`EF.v` ; métiers dans `EF.s`).
- **À regarder** : 3 au plus. D'abord « à acheter » dans Wolf Univers avec vent dans le dos, puis une position trop chère, puis un titre qui vient
  de repartir. Seuls les prix justes de « Prix par secteur » comptent. La fiche affiche, elle, l'estimation automatique
  (médiane P/FCF) : les deux chiffres peuvent différer.
- **Résultats à venir** : `earnings_release_next_date` (scanner TradingView), positions et entreprises épinglées, 60 jours.
- Données relues au plus toutes les 5 minutes en revenant sur la page ; chaque bloc a son état « en cours » et son erreur.

## Entreprises
Fichier : `js/entreprises.js`, page `#pageEntreprises`, styles `.en-*` dans `css/cockpit.css`. Outils communs : `COCKPIT.kit`.
- Liste = Wolf Univers + positions + fiches de Prix par secteur ayant un symbole, même hors univers. Lue en une fois sur le scanner TradingView.
- **Ma liste** : triée par écart au prix juste. Filtre doré = écart négatif ET vent dans le dos, hors « Écartée ».
- **États** : « En portefeuille » vient des positions (PEA et CTO seulement si déverrouillés) et passe avant tout ; « En analyse » et
  « Écartée » sont choisis à la main (`UNIVERS_UI.setEtat`, rangés dans `wolfUnivers.etats`, déjà sauvegardé) ; « Valorisée » = prix
  juste présent ; sinon « À découvrir ».
- **Signal**, dans cet ordre : cours manquant, repart à la hausse (a changé de case cette semaine), résultats dans 21 jours, puis la case Wolf Univers.
- **Par filière** : vent de la filière = moyenne des écarts sectoriels de ses entreprises. « Scénarios inversés, à vérifier » si le
  pessimiste dépasse l'optimiste. **Comparer** : 6 sociétés au plus, ou toute une filière d'un coup (les 6
  plus loin sous mon prix) ; critères en plus au clic ; cours base 100 sur 1 à 10 ans (`BLOCS.courbes`, serveur du PC obligatoire). Choix non mémorisé.
- La saisie des prix reste dans Prix par secteur et Valorisation. Sur téléphone, État et Cours sont masqués dans le tableau.
- **« Je l'analyse »** (ligne à découvrir) : passe l'entreprise « En analyse » et ouvre sa fiche.

## Prix par secteur (`js/liste-prix.js`, refait le 2026-12-22)
- Une CARTE par entreprise (2026-12-22, à la place des lignes) : écart en grand, cours, « Mon prix juste » (réaliste), « Max pour 12 % »,
  petite réglette et rendement par an au cours actuel. Max (`maxPour`) = prix dans 5 ans ÷ (1 + taux)^5, taux et marge de Valorisation (`valoCible`), scénarios
  de la FICHE. « Mon graphique » et la barre Décision lisent ces mêmes chiffres (2026-12-23). Réglette (`reglette`, aussi dans le
  Classement) : trois repères à distance égale avec leur prix, le rond blanc est le cours. Ouverte, elle prend toute la largeur. Les 3 scénarios, la base, la note, les anciennes valorisations et les
  actions s'ouvrent au clic (`detHtml`). Filtres par secteur et « Les moins chères d'abord » (`ui.sec`). Styles `.pl-*`.
- Formulaire : devise, sous-secteur, dette et base par scénario sont repliés dans « Plus de réglages ». Données inchangées.

## Planning et avancement (`js/planning.js`, 2026-12-22)
- **Rythme de l'utilisateur** (`creneaux`) : lundi et mercredi une vidéo, samedi l'analyse hebdo (tournée vendredi soir ou samedi matin),
  1er lundi du mois « Analyse du portefeuille », deux semaines après « Portefeuille IA » (ces deux-là remplacent la vidéo du lundi), shorts
  de temps en temps. Masterclass : à ajouter plus tard dans `TYPES`, à sa demande. Créneaux calculés, enregistrés seulement s'il y touche.
- Page « Planning » (`#pageYoutube` : `#plPlan`, `#plIdees`, `#ytReste` rempli par `js/blocs.js`). Données `wolfPlanning` (corbeille `trash`).
- **Calendrier** (2026-12-22) : une ligne par semaine, lundi à dimanche, 4 semaines, flèches pour avancer. Case = miniature du Studio (`mini` = identifiant),
  sinon logo. Clic sur une vidéo = sa fiche « Ma vidéo » (`docs/pubs-videos.md`), clic sur un jour = ajouter, glisser = changer la date (`deplacer`, annulable). Sur téléphone : seulement les jours remplis.
- **Idées de vidéo** : analyse prête sans vidéo, opération récente du Wolf Portfolio (jamais PEA ni CTO), résultats proches, forte variation, zone d'achat.
- **Avancement en 6 étapes** (Accueil et fiche) : Présélection (vague 1 avec Muse), Analyse détaillée (vague 2 avec Muse), Mes prix, Décision,
  Diaporama (fabriqué par Claude, son choix ; bouton « Copier la demande »), Vidéo. Données `wolfAvancement`. Une entreprise déjà valorisée
  avant ce suivi compte les deux vagues comme faites. Vidéo « Publiée » = analyse close. « Comment ça se coche ? » (`AIDE`) l'explique dans la page :
  à changer en même temps que `etapes`.
- **Depuis ta dernière visite** : `wolfVisite` (repère de ce navigateur, pas sauvegardé), nouvelle visite après 4 h d'absence.
- La carte « Le Live du mardi » a quitté cette page (il se sert peu de la saison du Live) ; l'onglet est dans la Réserve.

## Hauts de page simples (`js/blocs.js`, 2026-12-22)
Règle : le simple en haut, le détail existant au clic. Rien n'a été supprimé. Le script lit seulement, sauf l'état d'analyse.
- **Fiche** (`#ficheTop`, onglets `#ficheTabs`) : « Graphique et chiffres » d'office / « Ma décision » (classe `f-dec` sur `#pageAnalyse`, voir `docs/analyse.md`). Quatre étapes :
  Comprendre, Valoriser (mon prix juste), Décider (fiche thèse), Présenter. Une étape se coche quand la donnée existe.
  Les prix affichés sont ceux de l'utilisateur ; l'ancien « Prix juste » calculé s'appelle « Estimation automatique ».
  L'export PDF bascule d'abord sur « Tous les chiffres » : un graphique caché sortirait vide.
- **Face à ses concurrentes** (`rivales`), dans l'ordre : corrections de l'utilisateur (« Corriger la liste », localStorage `wolfConcurrentes`, dans `KEYS`),
  puis groupes de rivales écrits dans le code (`RIVAUX` : luxe, sport, gaz, câbles…), puis même industrie TradingView et taille proche. L'industrie seule
  mélangeait Nike et le luxe ; la filière Wolf Univers seule mettait TotalEnergies face à des assureurs.
- **Étape 4 « Présenter »** : diaporama ouvert par-dessus la page (`ATELIER_UI.presenter`), sinon « Copier la demande pour Claude ». PDF = dernière fiche thèse, à l'étape Décision.
- **Mon graphique** en bougies : `docs/analyse.md`.
- **Documents financiers** (`#docTop`, `BLOCS.comptes`) : six questions (grandit, gagne, argent, solide, dividende, cher face à son passé), dernier exercice clos et 12 derniers mois
  (barre or), puis passage à la Valorisation. Alerte si le FCF par action des 12 mois s'écarte de plus de 30 à 40 % du dernier exercice. Tableaux complets dessous.
- **Portefeuille** : camembert à logos TOUT EN HAUT, Wolf comme perso (il sert à la Wolf Academy), un seul `#mpDonut` par page. `BLOCS.portefeuille()` appelé par `render()` de `mes-portefeuilles.js`. Compte verrouillé : ancien affichage flouté,
  jamais la vue simple (chiffres fictifs). « Si tout rejoint mon prix juste » retiré le
  2026-12-22 (jugé inutile). À la place : j'ai mis / j'ai gagné, gains sur 7 jours, ce mois-ci, 30 jours, cette année, une carte par position triée par gain
  en euros, et le calendrier des gains (une ligne par année, un mois par colonne). Calculs : `gains(c)` dans `mes-portefeuilles.js`, hors versements.
  Camembert sans contour noir : parts séparées par un vide.
- **Marché** (`#marcheTop`) : écart des fonds sectoriels avec le S&P 500 sur 1 mois, 3 mois, 1 an. Un clic sur un secteur
  ouvre ses métiers. Le « vent » reste toujours sur 3 mois. « Élan des secteurs : le score » (plus bas) est un autre calcul : note mêlant 1, 2 et 3 mois.
- **Programme** (`#pageYoutube`) : planning et idées (voir plus haut), puis dernier programme du Studio et plus fortes variations de la semaine.
  « J'avais raison ? » de la maquette n'y est pas : aucune donnée enregistrée pour le calculer.

## Style sur toute l'appli
- `css/cockpit.css` redéfinit les variables `:root` de `style.css` (couleurs, Manrope, ombres) : changer une couleur là, pas onglet par onglet.
- Écrans filmés, tournage et impression (`.lv-stage-wrap`, `.at-video`, `body.sd-shooting`, `#printArea`) gardent les couleurs d'origine.
- Studio : réglages fins du loup repliés (`.sd-fin`).
- Logos : un second essai après 0,7 s avant d'afficher l'initiale (`COCKPIT.kit.logo`).
- Pas de grand aplat jaune (« fait mal aux yeux », 2026-12-22) : `.ck-card.gold` = fond sombre, filet or, titre et grand chiffre en or.
