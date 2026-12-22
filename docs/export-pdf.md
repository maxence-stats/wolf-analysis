# Export PDF

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

### Export PDF (fait, fonctionnel)
Bouton « 🖨 Exporter PDF » sur 5 cibles : Idées de développement, Watchlist,
composition Wolf Portfolio, fiche Analyse développée, chaîne de valeur du Cerveau
numérique. **Choix technique explicite : `window.print()` + une feuille `@media print`
dédiée, pas de librairie externe** (jsPDF/html2canvas auraient ajouté une dépendance
CDN de plus — le site a déjà dû contourner ce genre de fragilité pour Chart.js, voir
"Pièges techniques" point 1 — pour un gain marginal, `window.print()` fait déjà tout le
travail nativement). **Ne pas réintroduire de librairie PDF sans en rediscuter.**

- **Mécanisme partagé** (`exportSectionAsPdf(title, subtitle, bodyHtml)`) : construit
  le HTML imprimable dans une zone dédiée `#printArea` (toujours `display:none` à
  l'écran) avec un en-tête brandé (logo Wolf Analysis + titre + date), puis appelle
  `window.print()`. La feuille `@media print` (fin de `style.css`) masque tout LE RESTE
  de la page (`body > *:not(#printArea)`) et n'affiche que `#printArea` — le navigateur
  propose « Enregistrer en PDF » nativement dans sa boîte de dialogue d'impression, pas
  besoin d'un vrai clic "télécharger" séparé. Classes utilitaires partagées :
  `.print-section` (bloc avec titre `<h3>`), `.print-img-row`/`.print-chart-img`
  (images), `.print-table` (tableaux). **Habillage sombre + or reprenant le design
  system de l'app** (fond `var(--bg)`, cartes `var(--panel-2)`, titres en or,
  `Space Grotesk`) plutôt qu'un style blanc générique — demande explicite ("ça doit
  ressembler fortement à l'application"). `*{print-color-adjust:exact}` force
  l'impression des fonds de couleur (sans quoi certains navigateurs les ignorent par
  défaut pour économiser l'encre) — la case « graphismes d'arrière-plan » de la boîte
  de dialogue d'impression doit rester cochée côté utilisateur, hors de portée du CSS.
  **Piège confirmé (2026-09-06)** : dans la boîte de dialogue d'impression, la
  **destination** doit être « Enregistrer au format PDF » (le générateur PDF natif du
  navigateur), PAS « Microsoft Print to PDF » (un pilote d'impression Windows séparé,
  au niveau OS) — ce dernier gère mal les mises en page complexes de ce projet (taille
  de page personnalisée via `@page`, polices web, images en data URL) et produit un
  PDF quasi vide, symptôme identique à un vrai bug de rendu. Si l'utilisateur rapporte
  un export "vide" alors que l'aperçu écran est correct, vérifier ce point AVANT de
  chercher un bug dans le code — poser la question de la destination choisie en premier.
- **Graphiques Chart.js capturés en image** (`chartCanvasToImgHtml(canvasId)`, via
  `canvas.toDataURL('image/png')`) — un `<canvas>` ne peut pas être déplacé/cloné dans
  `#printArea` sans perdre son rendu (Chart.js dessine sur un contexte précis).
  Fonctionne directement sur les 3 graphiques camembert de l'Analyse développée (aucune
  image externe dessinée dessus, jamais tainté). **Ne fonctionne PAS sur le donut
  Portfolio** (tainté par les logos de position dessinés sans `crossOrigin`, voir
  "Pièges techniques" point 13) — `buildPortfolioExportChartImg()` reconstruit à la
  place un donut jetable hors-écran, sans les plugins de logos custom, uniquement pour
  cet export.
- **JSON reste le format de synchronisation multi-appareils** (voir "Conventions de
  code") — le PDF est un format de lecture/partage en plus, jamais un remplacement :
  ne pas faire dépendre `data/*.json` d'un export PDF.
- **Photos loup en JPEG, jamais en PNG** (`data/wolf-slides/*.jpg` + `data/
  cover-hero-wolf.jpg`) — constaté le 2026-09-08 : ces 15 photos étaient en PNG
  (~2 Mo chacune, ~30 Mo au total) alors que c'est du contenu photographique (portrait
  IA généré, texture/dégradés continus) où le PNG compresse très mal. Un diaporama
  complet (jusqu'à 15 photos en full-bleed) produisait un PDF de 30-50 Mo, très lent à
  charger — y compris/surtout sur mobile. Reconverties en JPEG qualité 85
  (`Pillow`, `img.save(path, 'JPEG', quality=85, optimize=True)`) : ~200 Ko chacune,
  ~10x plus léger, aucune perte visible (vérifié côte à côte). Le code n'a pas eu
  besoin de changer pour `data/wolf-slides/*` (la résolution `WOLF_SLIDES_EXTS =
  ['.png','.jpg','.jpeg']` essaie déjà les trois extensions) — seule la constante
  `WOLF_COVER_HERO_URL` (codée en dur) a dû être mise à jour. **Toute future photo
  ajoutée dans `data/wolf-slides/` ou remplaçant `cover-hero-wolf` doit être déposée
  directement en JPEG**, jamais en PNG brut.
- **Logo de l'entreprise concernée** (`companyLogoUrl(nom)`, résolution dynamique par
  nom comme `portfolioEntityLogo()` — jamais mise en cache en dur, donc apparaît
  automatiquement dès qu'une entreprise est ajoutée au Sheet, sans changement de code) :
  affiché en plus du logo Wolf Analysis dans l'en-tête de l'export Analyse développée
  (`exportSectionAsPdf(..., entityLogoUrl)`, 4e paramètre optionnel) et à côté du nom de
  chaque entité suivie dans l'export Chaîne de valeur (`printCerveauEntityHtml()`).
  Absent silencieusement (pas de logo cassé affiché) si l'entreprise n'est pas suivie.

### Export PDF multi-graphiques — cause racine des graphiques manquants (fait)
Bug remonté deux fois (page Analyse complète ET page Macro complète : les blocs de
texte/tableaux sortaient mais pas les images de graphique). Deux causes réelles
trouvées et corrigées ensemble :
1. **`window.print()` appelé de façon synchrone** juste après avoir inséré des
   `<img src="data:...">` dans le DOM — `exportSectionAsPdf()` attend maintenant que
   toutes les images du bloc à imprimer aient chargé (`img.complete`/évènements
   `load`/`error`, avec un filet de sécurité de 4s) avant d'appeler `window.print()`.
   Un export à une seule image avait presque toujours le temps de rattraper (d'où
   l'impression que ça marchait), pas un export cumulant 9 images ou plus.
2. **`chart.resize()` sans argument** (dans `chartToHiResDataUrl()`) redimensionne le
   canvas sur la taille COURANTE connue du conteneur — dépend d'un cycle de mesure
   (ResizeObserver) qui n'a pas toujours eu l'occasion de tourner, pouvant laisser un
   canvas à 0×0 (`toBase64Image()` renvoie alors l'image cassée `"data:,"`) sans aucune
   erreur visible. Fix : lire la taille RÉELLE du conteneur via
   `getBoundingClientRect()` et la passer explicitement à `resize(w, h)` ; si le canvas
   reste malgré tout à 0×0, l'image est omise proprement (`chartsHtml`/`chartHtml`
   filtrent les URL nulles) plutôt que d'embarquer une image cassée.
