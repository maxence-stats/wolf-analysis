# Structure et conventions de code

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. L’arbre ci-dessous est celui des débuts : `js/` contient aujourd’hui un fichier par onglet. L’export JSON transmis à Claude est remplacé par les fichiers du serveur (`docs/donnees-sauvegardes.md`).

## Structure du projet

```
wolf-analysis/
├── index.html      # Structure de la page, contenu des 6 onglets (Analyse / Secteur /
│                   # Valorisation / Classement / Watchlist / Cerveau)
├── css/
│   └── style.css    # Design system complet (tokens, layout, composants)
├── js/
│   └── app.js        # Chargement des données, rendu, graphiques, interactions
└── data/
    ├── objectifs.json  # Socle des objectifs de valorisation (onglet Valorisation)
    ├── watchlist.json  # Socle des 4 listes de suivi (onglet Watchlist)
    └── cerveau.json    # Socle des chaînes de valeur + fiches entités (onglet Cerveau)
```
Les 3 fichiers `data/*.json` valent `{}` par défaut et sont mis à jour par Claude (commit
+ push) quand l'utilisateur exporte depuis le site et transmet le fichier en conversation —
voir "Conventions de code" pour le pattern général de persistance sans backend.

Le HTML référence les fichiers externes via :
```html
<link rel="stylesheet" href="css/style.css">
<script src="js/app.js"></script>
```

Dépendances CDN (chargées directement dans `index.html` / dynamiquement par `app.js`, pas de npm) :
- **Chart.js 4.4.4** — chargé dynamiquement avec repli sur 3 CDN (cdnjs → jsdelivr → unpkg), voir section "Pièges techniques"
- **PapaParse 5.4.1** (cdnjs) — parsing CSV
- **Widget TradingView** (`embed-widget-advanced-chart.js`, injecté dynamiquement) —
  cours de bourse sur l'onglet Analyse, voir "Cours de bourse"
- **Google Fonts** : Space Grotesk (titres/marque), Plus Jakarta Sans (corps, chiffres,
  labels — voir "Design system", remplace Inter + JetBrains Mono depuis la 2e passe DA)

Aucun framework, aucun bundler, aucun `npm install` requis. Le site s'ouvre tel quel
dans un navigateur, ou se déploie sur n'importe quel hébergement statique.

## Conventions de code

- Tous les textes UI, commentaires de code et messages d'erreur sont **en français**.
- Formatage des nombres : `toLocaleString('fr-FR', ...)` partout (virgule décimale,
  espace milliers).
- Gestion d'erreur : jamais d'échec silencieux — toute source de données externe
  (Sheet, Stooq) doit avoir un état "chargement" / "erreur" visible à l'utilisateur avec
  un message actionnable, pas juste une page qui reste bloquée.
- `chartInstances` (objet global) garde une référence à chaque instance Chart.js active,
  détruite avant recréation (`destroyCharts()`) pour éviter les fuites mémoire au
  changement d'entreprise.
- `chartConfigs` (objet global) garde la config brute de chaque graphique pour alimenter
  la modale de zoom (`openZoom(key, title)` / `cloneChartConfig()` clone les datasets
  pour ne pas partager la même référence entre le graphique normal et sa version zoomée).
- `scenarioCharts` (objet global séparé, onglet Valorisation) suit le même principe de
  destruction avant recréation que `chartInstances`, mais **volontairement pas relié à
  `chartConfigs`/`openZoom`** : les graphiques de scénario n'ont pas de bouton zoom
  (non demandé, cohérent avec la capture de référence fournie par l'utilisateur).
- Pattern général pour toute donnée que l'utilisateur voudrait "garder en mémoire durablement,
  disponible sur tous ses appareils" sans backend : `localStorage` (données texte/JSON légères
  — objectifs, watchlist) ou **IndexedDB** (données lourdes avec images en base64 — cerveau
  numérique, `localStorage` saturerait vite son quota ~5-10 Mo) pour l'usage immédiat sur
  l'appareil courant + un bouton d'export JSON + un fichier socle dans `data/` que Claude
  met à jour (commit + push) quand l'utilisateur transmet l'export en conversation. Ne pas
  proposer d'écriture directe vers Google Sheets ou GitHub depuis le navigateur (identifiants
  exposés côté client) sans en discuter explicitement avec l'utilisateur au préalable.
