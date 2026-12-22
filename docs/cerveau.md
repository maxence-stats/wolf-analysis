# Cerveau numérique

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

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
