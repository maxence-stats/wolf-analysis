# États des entreprises, bandeau Décision, export TradingView

Créé le 2026-12-23 (prompt « cockpit v2 »). `js/pipeline.js` : moteur sans affichage (`PIPELINE_ENGINE`, tests `tests/pipeline.test.html`) et interface (`PIPELINE`).
Styles `.pi-*` et `.un-et` à la fin de `css/cockpit.css`. PC seulement : rien sur le site public ni sur le téléphone.

## États
Univers, Surveillance, À analyser, Tri vitesse 1, Dossier vitesse 2, Valorisée, Fiche et diapo, Vidéo, Suivi, Écartée. Ils remplacent « En analyse » / « Écartée » de la
page Entreprises (`UNIVERS_UI.etats()` traduit pour l'ancien code). L'avancement en 6 étapes reste une liste de contrôle : il ne change aucun état.
- `choisir` est la seule porte : deux clics, « ↶ Annuler », historique daté. « Écartée » ouvre une fenêtre et exige une raison.
- La décision ne change jamais l'état. « Écarter » propose le passage en « Écartée » et attend le clic.
- **Mise en place** : bouton dans Wolf Univers. Le classement et l'écart sont montrés, rien n'est écrit avant deux clics. États connus : `data/etats-initiaux.json`
  (`wolf-etats/1`, ignoré par git car personnel). Prix et réglages ne sont jamais modifiés.
- Règles : position = Suivi ; fiche thèse = Fiche et diapo ; réglages de Valorisation = Valorisée (Surveillance si une zone existe) ; sinon Univers.
- **Compte : 183, pas 184** (vérifié le 2026-12-23 dans l'appli ET la watchlist TradingView, sans doublon). Le 184 se lit sur une miniature du Studio.

- **Cotations en double** : Valorisation et Prix par secteur peuvent donner un autre symbole (Bureau Veritas : `LSIN:0MH1` pour `EURONEXT:BVI`). Même nom = un seul état, à la
  mise en place (`preparer`) comme à l'ouverture de la fiche (`suivi`).
- Classement appliqué le 2026-12-23 dans les vraies données, PEA et CTO verrouillés.

## Données
- `wolfPipeline` (localStorage, dans `KEYS`) : état, historique, zone, invalidation, date des résultats, liens, mail, note. Absent = `null`, affiché « à renseigner ».
- **Thèse** : store « theses » seulement, partagé avec Mes thèses. `raisons` = `raison` (une par ligne), `trompe_si` = `trompe`, `surveille` = `chiffres`, `achete_si` et `decision`
  tels quels. Sans thèse, lecture de la dernière fiche.
- Import (`lireThese`) : clés exactes, tout ou rien. Refus : clé inconnue, plus de 3 entrées, `k` hors liste, `dette` pour une banque, un assureur ou un métier inconnu.
  « À VÉRIFIER » reste du texte. Rubrique vide = « à renseigner », et un texte déjà écrit n'est jamais vidé par un bloc collé.
- `prive` : en Suivi seulement grâce au PEA ou au CTO, donc affichée « Univers » tant que le code n'est pas entré. Sa thèse est cachée aussi.

## Bandeau et export
- Prix juste et achat max lus dans l'appli, jamais recalculés. Tranche = moteur « Taille de position », perte acceptée du compte Wolf, entrée en haut de zone, stop = invalidation (code requis).
- Date des résultats : la sienne d'abord, sinon TradingView, avec la source écrite.
- Export : un fichier texte par liste. « En zone » et « Résultats sous 15 jours » attendent les cours. Les watchlists TradingView ne sont jamais modifiées par l'appli.

## Prix juste corrigé le 2026-12-23 (`loadFair`, `js/univers.js`)
Une méthode sans base écrite était ignorée au profit d'une autre plus ancienne (Bureau Veritas : 22,38 € en P/B au lieu de 27,12 € en FCF). La dernière méthode réglée compte.

## À faire (chantiers suivants)
File du vendredi avec déclencheurs, import complet du pack Muse, panneau qualité et goodwill, archivage des onglets morts.
- **« Pas commencée » (2026-12-23)** : nom à l'écran de l'état `Univers` (`PIPELINE.lib`), confondu avec la liste Wolf Univers (162 contre 183). La valeur enregistrée reste `Univers`.
