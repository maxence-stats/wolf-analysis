# Page Graphique et grille d'une filière

Créé le 2026-12-22. Le graphique lui-même (outils, tracés, aimant, fonds) est décrit dans `docs/analyse.md`, « Mon graphique en bougies ».

## Page « Graphique » (`js/graphique.js`, `#pageGraphique`)
- Demande de l'utilisateur : comme TradingView, une page dédiée, la liste sur le côté, une recherche, et la même liste en plein écran.
- Il n'existe QU'UN graphique (`BOUGIES`) : la carte est déplacée entre la fiche et la page (`BOUGIES.monter(slot, x, dansPage)`), `BOUGIES.prendre(x)`
  change d'entreprise sur place. Depuis la fiche, la liste ne se voit qu'en plein écran ; en le quittant, la fiche reprend son entreprise.
- **Listes** (son choix du 2026-12-22) : Mon portefeuille, puis À acheter, Juste prix et Je surveille (cases de Wolf Univers, `listesCases` : calculées, jamais
  enregistrées ni modifiables ici, mises à jour par `wolf:univers`), Wolf Univers (toutes les filières, « Tout dérouler / Tout replier »), Liste de
  surveillance (`data/tv-watchlists.json`, avec la date du relevé), puis celles qu'il crée avec « + ». Ne pas reproposer ses autres listes TradingView.
- **Modifier** (crayon) : tirer une ligne ou flèches, retirer, sections, titres, « ↶ Annuler ». Une valeur ou une liste retirée va dans la corbeille
  (« Remettre »). Données : `wolfListes`, dans `KEYS` ; seule porte d'écriture : `modifier`. Rien n'est renvoyé vers TradingView.
- La Liste de surveillance n'est copiée dans `wolfListes` qu'à sa première modification. À un nouveau relevé TradingView, seules les valeurs jamais vues
  (`base`) s'ajoutent : ce qu'il a retiré ne revient pas.
- **Recherche** de la liste : l'appli d'abord, puis `/api/tv/search?all=1`, cotation principale avant les bourses secondaires. « + » ajoute à sa liste, Entrée
  ouvre le premier résultat. Sur cette page, la recherche du haut de l'écran ouvre aussi dans le graphique (`ouvrirResultat`, js/app.js). Flèches haut et bas.
- `wolfGraphique` = réglage d'affichage (liste choisie, dernière valeur), pas une donnée : hors `KEYS`.

- **Rapidité** (2026-12-23, `js/bougies.js`) : la dernière copie du PC s'affiche tout de suite avec sa date (`.bg-maj`), puis TradingView la remplace
  sans perdre le zoom. `BOUGIES.precharger([...])` lit d'avance, trois valeurs à la fois ; celle qu'on regarde passe devant.

- **Comparer** (2026-12-23, sa demande, `js/bougies.js`) : « + Comparer » dans l'en-tête, aussi en plein écran et dans la fiche. Cinq entreprises ou indices au plus (`CPAL`), en lignes
  de couleur ; l'entreprise principale garde ses bougies. L'échelle passe en pourcentage depuis la première bougie visible (`echelle`), « log » est éteint, et ses lignes de prix
  s'effacent le temps de la comparaison. Chaque entreprise dans sa devise, sans dividendes (« Face aux autres », dans la fiche, est en euros).
- Valeurs alignées sur les bougies affichées (`aligner`) : ne jamais ajouter de date à l'axe, les tracés se décaleraient. Rien n'est enregistré ; la comparaison suit d'une entreprise
  à l'autre dans la liste et s'efface en passant à une fiche ou à la vidéo.
- **Largeur** : la page Graphique n'a plus le plafond de 1760 px du reste de l'appli (`.wrap:has(#pageGraphique.active)`).

## Entreprises › Graphiques (`js/grille-filiere.js`)
- Toutes les entreprises d'une filière en bougies par semaine, même durée (1 ou 3 ans), échelle logarithmique. « Même échelle » : même hauteur pour
  la même variation, donc hausses comparables d'une carte à l'autre.
- LECTURE SEULE de `wolfNiveaux` et `wolfTraces`. Mêmes lignes que le grand graphique : trois achats max (`BOUGIES.achats`) et prix juste réaliste en pointillé.
- Cours : quatre valeurs par demande, une demande à la fois, seulement les cartes visibles ; gardés 30 minutes en mémoire. Un état par carte, « Réessayer ».
- L'élément est gardé et remis en place à chaque dessin d'Entreprises (`GRILLE.monter`). Un clic ouvre la fiche. Couleurs : `BOUGIES.fonds()`, donc le fond
  blanc choisi sur le graphique vaut aussi ici. Réglages : `wolfGrille`.
