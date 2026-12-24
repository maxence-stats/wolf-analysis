# Studio : miniatures, shorts, sommaire hebdo

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Le module « Analyse hebdo » est décrit dans `docs/screener.md` (Wolf Univers).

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

## Date de publication (2026-12-22)
À l'enregistrement d'une miniature, « Date de publication » (facultatif) la place au planning : `PLANNING.lierMini(id, titre, date)`. Elle prend
l'emplacement libre de ce jour, sinon crée une vidéo. Vider la date délie la miniature sans retirer la vidéo. `STUDIO_UI.minis()` et `openMini(id)`
servent au calendrier.

## Les écrans du tournage (`js/parcours-video.js`, CSS `.pv-*`, 2026-12-23)
Page `pageVideo` : la fiche de la vidéo, les genres, les pubs et les chapitres sont dans `docs/pubs-videos.md`. Ici, les écrans.
- Hebdo : la liste EST le Sommaire hebdo du Studio (`STUDIO_UI.prog` : `list`, `addTo`, `oter`, `nouveau`, `semaine`, `max`). Une entreprise du
  Wolf Portfolio va dans la colonne « port », les autres dans « watch ». Les autres genres ont leur liste, rangée dans la vidéo.
- localStorage `wolfVideos` (dans `KEYS`) : `{type, co[], dia[], ordre[], off{}, suite{}}` = type choisi, listes, ordre, séquences retirées,
  entreprises de la semaine prochaine rangées par sommaire (`suite[idSommaire]`, 6 au plus).
- « Il manque : … » est calculé par entreprise (prix, thèse, diaporama). Retrait avec « ↶ Annuler ».
- **Ordre des séquences** (son choix du 2026-12-23) : hebdo = Au programme → Le marché → Les flux → Wolf Univers → Wolf Portfolio → entreprises →
  Conclusion ; entreprises = Au programme → entreprises → Conclusion ; diaporama = L'accroche → Diaporama → Valorisation → Graphique → Conclusion.
- **Au programme = l'image du Sommaire du Studio** (`PROG.render` sur un canvas), jamais une autre mise en page. Pour « J'analyse des entreprises » :
  même image avec une seule grande case (`p.seul`).
- **Les flux** : écart de chaque fonds sectoriel américain avec le S&P 500 (semaine, 1 mois, 3 mois), grosses barres sur toute la largeur, logos des
  entreprises de Wolf Univers du secteur. Rien d'autre : « Rotation des flux » et « Les flux de la semaine » retirés de l'écran le 2026-12-23 (« dégueulasse »),
  ils restent sur la page Secteur. Wolf Univers reprend la phrase (jonction).
- **Blocs empruntés** : `emprunter(el, hote)` déplace un vrai bloc de l'appli dans l'écran, `rendre()` le remet à sa place. `rendre()` passe
  AVANT tout changement d'écran, sinon le bloc est détruit avec l'écran.
- **Wolf Portfolio** : la semaine (7 jours, chaque action en euros, mes mouvements), puis la vraie page Portefeuille (`MP_UI.video(true)`).
- **Conclusion** : hebdo = seulement les entreprises qu'IL a choisies pour la semaine prochaine, rien par défaut. Entreprises et diaporama = cours,
  mon prix juste, écart ; jamais de « semaine prochaine », aucun avis inventé.
- **Rapidité** : `avance()` lit d'avance bougies, marché, fonds et portefeuille dès l'ouverture de la page (graphiques d'abord : le serveur lit
  les historiques un par un).
- **Tournage** plein écran (`#pv`) : ← → enchaînent
  (écran par écran dans une séquence Diaporama), ↑ ↓ changent de valeur dans Le marché, 1 à 5 = Graphique, Chiffres, Prix, Analyse,
  Diaporama, Échap quitte (ou lâche d'abord l'outil de dessin en cours). En quittant : « Reprendre à… ».
- Le marché : matières premières et indices de la Liste de surveillance, CAC 40 et S&P 500 toujours là. `FRED:VIXCLS` n'a pas de bougies : `TVC:VIX`.
- **Wolf Portfolio seulement** : jamais PEA, CTO ni épargne. Les montants du Wolf (public) sont affichés. S&P 500 en euros dans cette comparaison, en points dans Le marché.
- Réutilise, sans copie : la carte `BOUGIES` (une seule dans l'appli), `ATELIER_UI.presenter(noms, hote)`, `PRIX_UI`, `SOLIDITE`, `GRAPHIQUE_UI.surveillance()`.
  Analyse = Mes thèses et fiche du loup ; un champ vide s'affiche « À écrire ».
- Tests : `VIDEO_UI._test`. Sur une instance jetable, « Envoyé au téléphone » s'affiche mais rien ne part (`$testInstance`).

## 🎥 Tournage avec prompteur (`js/tournage.js`, CSS `.tn-*`, 2026-12-23)
Onglet du Studio, demande : tourner en face caméra au téléphone (short 9:16) ou à l'ordinateur (masterclass 16:9), texte défilant contre l'objectif.
- **Filmé = la caméra seule** (canvas 1080×1920 ou 1920×1080). Prompteur, boutons et repères YouTube ne sont jamais dans la vidéo. Effet miroir à
  l'écran seulement. Aucune animation au tournage : elles se posent au montage grâce à la feuille de montage.
- **Encart (maquette A validée le 2026-12-24)** : le texte est sur un encart noir OPAQUE collé à la caméra (43 % de l'écran, réglable), phrase à lire en
  jaune ; l'image de la caméra est réduite EN DESSOUS, jamais cachée. L'ancien bandeau transparent était illisible devant un mur blanc.
- **Texte** : une phrase = un bloc, la ligne à lire est tout en haut. Vitesse en mots par minute (`blockDur`), réglable en tournant. Toucher le texte =
  arrêter / relancer, glisser = avancer / reculer. « Refaire » ramène au début de la phrase et note le raté, l'enregistrement continue.
- **Consignes entre crochets** : `[pause 2]` ralentit le texte pendant 2 s ; `[caméra arrière]`, `[loup : …]`, `[image : …]`, `[texte : …]` sont affichées en
  bleu. `[caméra arrière]` est un rappel, la caméra ne se retourne pas toute seule.
- **Retourner la caméra en filmant** : image et son = deux flux séparés, une seule vidéo. Le téléphone ferme une caméra avant d'ouvrir l'autre :
  dernière image figée un court instant, notée « couper ici ».
- **Feuille de montage** : moment exact de chaque phrase, consigne, raté et changement de caméra (`D.prises[id]`, 30 au plus).
- Short = `WOLF_MP4` (vrai MP4) ; horizontal = `MediaRecorder` (longues prises, sans tout garder en mémoire vive).
- **Mes scripts** (demande du 2026-12-24 : préparer à l'avance, puis juste lire) : rangement automatique (`etat`) en « À tourner », « Idées » (pas de texte) et
  « Déjà tournés » (une prise existe) ; changement à la main dans `D.suivi[id]` (`fait` / `refaire`), propre à chaque appareil. 🎥 sur chaque ligne = tourner tout de suite.
  Écran de tournage : `📄 titre ▾` ou « Script suivant » change de script sans fermer la caméra (`swap`, même format seulement). « ✔ Script enregistré » = état réel (`saved`).
- **Données** : `D.scripts` de studio.json ; supprimé = marqué `del` (corbeille). Vers le téléphone : `studio.json` → `tour`, CHIFFRÉ avec la clé du coffre
  (`studioCopy(key)`), rien sans clé. Un texte écrit ou modifié sur le téléphone (`tel`) y reste ; modifié des deux côtés = version du téléphone gardée à part
  (`telScripts`). Réglages d'écran par appareil : localStorage `wolfTournage` (hors `KEYS`, pas des données).
- Clavier PC : Espace = texte, ↑ ↓ = vitesse, ← = refaire, R = enregistrer, C = caméra, Échap = fermer. Télécommande : départ, puis texte arrêté / relancé.
- Testé avec une fausse caméra (`getUserMedia` remplacé) ; le navigateur intégré ralentit `requestAnimationFrame`, le remplacer par `setTimeout` pour juger la vitesse.
