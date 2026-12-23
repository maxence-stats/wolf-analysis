# Mes thèses (suivi des positions)

Créé le 2026-12-22 d'après la maquette https://claude.ai/artifact/UfqGQXaM1RkckRGyQPW9Ae. Fichier : `js/theses.js`, page `#pageTheses`
(menu : sous Portefeuille), styles `.th-*` dans `css/cockpit.css`.

## Étapes
1. **Fait** : liste, « À faire cette semaine », filtres, formulaire, corbeille.
2. À faire : fiche de suivi (graphique cours et prix juste, barres des 3 chiffres, journal affiché).
3. À faire : thèse facultative dans la fenêtre d'achat, prix juste figé ce jour-là.
4. À faire : attentes figées avant les résultats, comparaison, verdict. 5. À faire : « J'avais raison ? » à 6 mois et 1 an.
L'utilisateur teste chaque étape avant la suivante.

## Fiche d'une position (maquette A choisie le 2026-12-23)
Retour de l'utilisateur : « trop dense », le même texte trois fois. Trois maquettes proposées (A une carte, B deux colonnes, C onglets) : A choisie.
- En-tête rempli tout seul (`tete`) : logo, état, cours, prix max ou prix juste de la fiche, mon prix juste (Prix par secteur, sinon « À faire »),
  écart, résultats, relue le, décision (`t.decision`, sinon celle de la fiche).
- La thèse se LIT une seule fois (`lecture`) : raisons, « Je me trompe si », chiffres (avec leur valeur du jour), « Ne tient plus » sur chaque ligne.
  L'état Intacte / Abîmée / Cassée s'enregistre d'un clic (vaut relecture). Le formulaire (`formulaire`) s'ouvre seulement avec « Modifier »,
  ou tout de suite si la thèse n'a pas encore de raisons. Après enregistrement on reste sur la fiche.
- Repliés en bas : ma fiche thèse (ouverte si la thèse reste à écrire), journal, « Plus » (prix juste, corbeille).
- Bug corrigé : une thèse écrite AVANT sa fiche (bandeau Décision) affichait « Ma fiche propose un nouveau texte » avec le même texte.
  `pareil()` : texte identique = rien de nouveau, ni carte ni « Fiche thèse ajoutée ». La fiche est liée au prochain enregistrement.

## Remplissage tout seul (2026-12-22, demande de l'utilisateur)
- `generer_fiche.py --ranger` (skill wolf-fiche-these), après validation de la fiche, crée la thèse : `raisons`, `trompe_si`, `surveille`.
  `--theses-manquantes` fait de même pour les fiches déjà rangées. Une thèse à la corbeille n'est alors pas recréée.
- Champ absent = vide et « À compléter ». `etat` et `relue` valent `null` : « À relire » tant que l'utilisateur n'a pas choisi l'état.
- **Une thèse existante n'est jamais modifiée par le script.** L'appli compare sa fiche à la dernière (`nouvelle`) et montre le texte à côté ;
  « Reprendre ce texte » remplace, garde l'ancien dans `journal` et s'annule. Un champ absent de la fiche ne vide jamais le sien.
- Même entreprise sous un autre symbole : retrouvée par la fiche ou le nom (`these`), jamais montrée deux fois.
- Fiche sans position : section « Pas encore en portefeuille », seulement si le code PEA / CTO est entré.
- Règles de rédaction pour Muse : `Bureau/Pour Muse - Fiche these/REGLES - a copier dans Muse.txt` (mêmes clés que `CH`).

## « Ne tient plus »
Chaque raison (une par ligne), chaque chiffre et « Je me trompe si » (bouton « C'est arrivé ») se note avec une phrase : `invalides`
`[{id, at, q, ref, txt, note}]`, plus une ligne au journal. L'élément est barré, la thèse passe « À relire » si elle était Intacte, **l'état ne change
jamais tout seul**. « Tient de nouveau » ou « ↶ Annuler » enlève la note, le journal garde tout.

## Règles
- **Départ = la fiche thèse du loup** quand elle existe (demande de l'utilisateur) : décision, « J'achète si », « Je me trompe si » (recopié dans
  le formulaire, modifiable), cours et prix juste de ce jour-là, PDF. La fiche n'est jamais modifiée par cette page.
  Fiche avec `prix_max` (rendement visé, ex. 12) : ses `justes` sont des prix MAX, l'étiquette devient « Prix max ce jour-là (12 %/an) » (2026-12-23).
  `achete_si` et `trompe_si` sont dans le store « fiches » depuis le 2026-12-22 (ajoutés aux 8 fiches existantes, puis par `generer_fiche.py`).
- L'appli prévient (limite dépassée, à relire), **l'état Intacte / Abîmée / Cassée est choisi à la main**. Aucun prix juste écrit ici.
- « À relire » : nouveaux résultats, nouvelle fiche thèse, ou 90 jours sans relecture (`RELIRE`). Choix de Claude, modifiable.
- Un chiffre absent chez TradingView = « Manquant », jamais une alerte. « Nombre d'actions » (maquette) remplacé par le ROIC : TradingView ne le donne pas.
- Positions visibles = `COCKPIT.kit.heldAll()` : Wolf Portfolio, plus PEA et CTO si le code est entré. Verrouillé, la page ne dit pas que d'autres existent.
- ETF comptés mais pas listés. Rien n'est publié ni envoyé au téléphone.

## Données
**Depuis le 2026-12-23**, le bandeau Décision (`docs/pipeline.md`) lit et écrit la même thèse (`lireThese`, `ecrireThese`) ; `achete_si` et `decision` sont rangés sur la thèse.
Store « theses » (`data/mes-portefeuilles/theses.json`, serveur v31), une thèse par entreprise (`sym`). À part de `portefeuilles.json` car les
opérations du Wolf Portfolio sont publiées. Le serveur refuse une thèse disparue non déclarée dans `deleted`. Corbeille `trash`, « ↶ Annuler ».
Chaque changement ajoute une ligne à `journal`, avec l'ancien texte dans `avant`. Copie de la fiche et du prix juste du jour : `fiche`, `juste`.
