# Atelier d’analyses

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Contrat d’échange en vigueur : `docs/contrat-atelier-v3.md` (`wolf-atelier/3`) ; l’ancien est `docs/contrat-atelier-v2.md`.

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

## Diaporama sans l'Atelier (2026-12-22)
L'utilisateur n'aime pas l'Atelier mais veut le diaporama animé pour chaque entreprise. `ATELIER_UI.presenter(nom)` ouvre les écrans par-dessus la page
(flèches, plein écran, notes à dire, Échap) sans créer de dossier ni changer celui ouvert. Appelé par la fiche et Prix par secteur ; « Ouvrir le dossier » a
disparu. Fabrication : skill `wolf-diapo-entreprise` (`~/.claude/skills`).
Images : le serveur (v32, `Find-SameMedia`) rend le nom d'un fichier identique déjà rangé au lieu d'en écrire un autre. Avant, chaque nouveau navigateur
renvoyait toutes les images du Cerveau (277 Mo de fichiers en trop, non supprimés).
