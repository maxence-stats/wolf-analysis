# Design system

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Le logo est `data/wolf-tete.png` partout.

## Design system

Thème sombre inspiré de Finary (captures fournies par l'utilisateur : page marketing +
mockup de tableau de bord/téléphone), mais adapté à un site dense en données (9 graphiques
+ 8 cartes de ratios sur un seul écran, contre les écrans aérés de Finary).

**Historique de la DA — ne pas régresser vers la v1.** Une première passe (dégradés
discrets ~10% d'opacité, cartes bordées + ombre marquée, typo restée en JetBrains Mono)
a été jugée **insuffisante** par l'utilisateur (« on n'y est pas du tout »), pas de
demi-mesure. Décisions explicites prises pour la v2 (à ne pas re-discuter sans raison) :
- Typo des chiffres/labels **changée** vers une police ronde (pas gardée en monospace,
  malgré l'identité "terminal" documentée à l'origine — l'utilisateur a tranché en faveur
  de Finary).
- Fond dégradé **beaucoup plus marqué/saturé** (pas discret).
- Cartes **aplaties** (quasi sans bordure), pas bordées+ombrées comme avant.
- Densité de l'information **inchangée** (juste un nouvel habillage visuel, pas un
  espacement à la Finary qui ajouterait du défilement).

**Couleurs** (`:root` dans `style.css`) :
- `--bg: #0D1013` (fond, pas noir pur)
- `--panel: #151A1F`, `--panel-2: #1B2128` (cartes)
- `--hair: #262E36` (bordures structurelles restantes : nav, inputs, petites puces —
  **plus utilisée pour les grandes cartes**, voir `--card-border`)
- `--text: #E9EBEE`, `--text-dim: #8B93A0`, `--text-faint: #5C6470`
- `--gold: #D9A441` (accent principal — dividendes, énergie, signal), `--gold-2: #F0C877`
  (variante claire, utilisée dans les dégradés des boutons)
- `--blue: #4A9FE0` (accent secondaire — séries de données des graphiques, voir "Palette
  graphiques" ci-dessous)
- `--violet: #8B7FE8` (accent décoratif — désormais la couleur **dominante** du dégradé
  de fond, en haut à droite, gros blob saturé façon Finary ; jamais utilisé pour du
  sens/de la donnée)
- `--green: #4FD1A5` (positif/sous-valorisé) — `--red: #E5636B` (négatif/survalorisé)
- `--card-bg` : dégradé `panel-2 → panel`, appliqué sur toutes les grandes cartes (header,
  gauge, ratio-card, chart-card, sector-box, scenario-card, objectifs-card, zoom-panel,
  écrans loading/error)
- `--card-border` : `1px solid rgba(255,255,255,0.05)` — quasi invisible, remplace
  `1px solid var(--hair)` sur les grandes cartes (style Finary "plat", séparation par le
  ton du fond plutôt que par un trait visible). Les petits éléments (puces `.tag`,
  `.chart-badge`, boutons `.zoom-btn`/`.range-buttons button`, `.search-input`) gardent
  `var(--hair)`, ils ont besoin de se détacher visuellement à cette taille.
- `--shadow-card` : très légère (`0 1px 2px rgba(0,0,0,0.25)`) à l'état statique —
  `--shadow-card-hover` : plus prononcée, seulement au survol (`ratio-card`, `chart-card`)

**Fond de page** — dégradé volontairement voyant (pas un accent discret) :
```css
background:
  radial-gradient(1500px 950px at 80% -12%, rgba(139,127,232,0.38), transparent 62%),
  radial-gradient(1100px 750px at 8% -4%, rgba(74,159,224,0.22), transparent 58%),
  radial-gradient(1000px 600px at 55% 105%, rgba(217,164,65,0.10), transparent 60%),
  var(--bg);
```
Violet dominant en haut à droite, bleu en haut à gauche, touche d'or en bas — à ajuster
en intensité si retour utilisateur, mais **ne pas revenir à des opacités ~0.07-0.10**
(c'était la v1, explicitement rejetée).

**Typographie** :
- `Space Grotesk` (700/600) — titres/marque uniquement (`--font-display`)
- `Plus Jakarta Sans` — **tout le reste** : corps de texte, chiffres, labels, badges
  (`--font-body` et `--font-mono` pointent tous les deux vers cette police ; les deux
  variables sont conservées pour ne pas casser les usages existants dans `style.css`,
  mais elles sont désormais identiques). Remplace Inter + JetBrains Mono. Chart.js
  (`Chart.defaults.font.family`) et le texte SVG de la jauge (`drawGauge()`) suivent le
  même changement — **si on ajoute un nouveau texte dessiné en Canvas/SVG, utiliser
  `'Plus Jakarta Sans', sans-serif'`, pas `JetBrains Mono`**.

**Composants clés** :
- Barre de marque : logo Wolf Analysis (ombre douce dorée) + titre **en blanc uni**
  (`var(--text)`, pas de dégradé — testé en dégradé or puis explicitement retiré,
  « c'est moche »). Pas de sous-titre sous le titre (l'ancien « Onglet Analyse » a été
  retiré, redondant avec les onglets juste en dessous) — **ne pas réintroduire `.brand-sub`**.
- Barre de recherche avec autocomplétion (remplace une ancienne liste d'onglets par
  entreprise, retirée car pas scalable avec beaucoup d'entreprises)
- Jauge de valorisation (SVG généré en JS) : positionne Prix Cible / Prix Juste / Prix
  Actuel sur une échelle colorée (zones vert/or/rouge) ; le badge de verdict a une légère
  lueur colorée assortie
- Cartes de ratios clés (grille 4 colonnes desktop, 2 mobile), plates (voir `--card-border`)
- Cartes de graphiques (Chart.js) : grille 3 colonnes desktop, bouton zoom (modale) sur
  chacune, badges CAGR sur 4 d'entre elles (lueur assortie pos/neg)
- Quadrillage des graphiques : **vertical retiré, seul l'horizontal conservé** (demande
  explicite, `grid:{display:false}` sur l'axe X, `baseGrid` conservé sur l'axe Y)
- Boutons principaux (Mettre à jour, plage temporelle active) : dégradé or + ombre-lueur
  au survol, au lieu d'un aplat uni
- Modale de zoom : fond flouté (`backdrop-filter:blur`) derrière le panneau, pour un effet
  "verre" plus premium qu'un simple overlay sombre. Pied de modale (`.zoom-footer`) aligné
  **à droite**, logo agrandi à 28px (au lieu de 16px centré comme au départ) — demande
  explicite pour renforcer l'image de marque sur les graphiques agrandis/partagés.
  Panneau agrandi (`min(1400px,96vw)`, `94vh`) suite à un retour utilisateur ("trop
  petit"). Sélecteur de plage 5/10/20/Max (`#zoomRangeRow`) + CAGR (`#zoomCagrRow`) sur
  les 8 graphiques historiques, voir `openZoom()`/`sliceChartConfigByYears()` dans app.js.
- Cartes de scénario (onglet Valorisation) : plates comme les autres cartes, mais
  **gardent** une bordure supérieure colorée de 3px par sémantique (vert Optimiste / bleu
  Réaliste / rouge Pessimiste, réutilisant `--green`/`--blue`/`--red` existants) — c'est
  un marqueur sémantique volontaire, pas une "bordure" au sens Finary à retirer. Sliders
  natifs `<input type=range>` stylés au thème.

### Palette graphiques (fait)
`THEME` expose `blue` (`css.getPropertyValue('--blue').trim()`) en plus de `gold`. Les
9 graphiques Chart.js (dont le cours de bourse) utilisent uniquement or/bleu pour leurs
séries de données. Vert/rouge restent réservés au sémantique positif/négatif : badges
CAGR (classes CSS `.pos`/`.neg`) et jauge de valorisation (marqueurs CIBLE/JUSTE/ACTUEL).
