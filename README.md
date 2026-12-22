# Wolf Analysis

Tableau de bord d'analyse financière (value investing) pour Wolf Academy Invest.
Site statique — HTML/CSS/JS vanilla, sans framework ni bundler — avec un petit serveur
local (`.claude/static-server.ps1`). Les données d'actions viennent de TradingView.

Les règles du projet sont dans [`CLAUDE.md`](CLAUDE.md), le détail de chaque onglet dans
[`docs/`](docs/).

## Démarrage

Ouvrir le raccourci Bureau **« Wolf Analysis »** (il lance `Lancer Wolf Analysis.bat`, donc
le serveur local, puis Chrome). Ne pas ouvrir `index.html` en double-clic : la page peut
rester sur une ancienne version et les données ne s'enregistrent pas.

## Structure du projet

```
wolf-analysis/
├── index.html      # Structure de la page, tous les onglets
├── css/style.css   # Design system
├── js/             # app.js + un fichier par onglet
├── data/           # Données (en partie ignorées par git)
├── tv-data/        # Scripts TradingView
├── tests/          # Tests à ouvrir via le serveur
├── docs/           # Une fiche par sujet, historique et archives
├── CLAUDE.md       # Règles du projet et index des fiches
└── CHANGELOG.md    # Historique des changements notables
```

## Conventions

- Textes UI, commentaires de code et messages d'erreur : **en français**.
- Formatage des nombres : `toLocaleString('fr-FR', ...)`.
- Pas d'échec silencieux : toute source externe (TradingView, FRED) a un état
  chargement/erreur visible et actionnable.
- Fins de ligne normalisées en LF (`.gitattributes`), indentation 2 espaces
  (`.editorconfig`).
- Avant de committer un changement notable, ajouter une entrée dans
  `CHANGELOG.md`.

## Déploiement

GitHub Pages sert la branche `master`. La publication se fait avec le bouton
« 🌐 Publier en ligne » de l'appli (voir `docs/telephone.md`).
