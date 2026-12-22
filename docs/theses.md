# Mes thèses (suivi des positions)

Créé le 2026-12-22 d'après la maquette https://claude.ai/artifact/UfqGQXaM1RkckRGyQPW9Ae. Fichier : `js/theses.js`, page `#pageTheses`
(menu : sous Portefeuille), styles `.th-*` dans `css/cockpit.css`.

## Étapes
1. **Fait** : liste, « À faire cette semaine », filtres, formulaire, corbeille.
2. À faire : fiche de suivi (graphique cours et prix juste, barres des 3 chiffres, journal affiché).
3. À faire : thèse facultative dans la fenêtre d'achat, prix juste figé ce jour-là.
4. À faire : attentes figées avant les résultats, comparaison, verdict. 5. À faire : « J'avais raison ? » à 6 mois et 1 an.
L'utilisateur teste chaque étape avant la suivante.

## Règles
- **Départ = la fiche thèse du loup** quand elle existe (demande de l'utilisateur) : décision, « J'achète si », « Je me trompe si » (recopié dans
  le formulaire, modifiable), cours et prix juste de ce jour-là, PDF. La fiche n'est jamais modifiée par cette page.
  `achete_si` et `trompe_si` sont dans le store « fiches » depuis le 2026-12-22 (ajoutés aux 8 fiches existantes, puis par `generer_fiche.py`).
- L'appli prévient (limite dépassée, à relire), **l'état Intacte / Abîmée / Cassée est choisi à la main**. Aucun prix juste écrit ici.
- « À relire » : nouveaux résultats, nouvelle fiche thèse, ou 90 jours sans relecture (`RELIRE`). Choix de Claude, modifiable.
- Un chiffre absent chez TradingView = « Manquant », jamais une alerte. « Nombre d'actions » (maquette) remplacé par le ROIC : TradingView ne le donne pas.
- Positions visibles = `COCKPIT.kit.heldAll()` : Wolf Portfolio, plus PEA et CTO si le code est entré. Verrouillé, la page ne dit pas que d'autres existent.
- ETF comptés mais pas listés. Rien n'est publié ni envoyé au téléphone.

## Données
Store « theses » (`data/mes-portefeuilles/theses.json`, serveur v31), une thèse par entreprise (`sym`). À part de `portefeuilles.json` car les
opérations du Wolf Portfolio sont publiées. Le serveur refuse une thèse disparue non déclarée dans `deleted`. Corbeille `trash`, « ↶ Annuler ».
Chaque changement ajoute une ligne à `journal`, avec l'ancien texte dans `avant`. Copie de la fiche et du prix juste du jour : `fiche`, `juste`.
