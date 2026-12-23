# Face à son secteur, classement des familles, climat

Créé le 2026-12-23 d'après la maquette validée (https://claude.ai/artifact/NDTjBHSTBuhnrpa2tQnJ8g). Fichier `js/face-secteur.js` (`FACE_SECTEUR`),
styles `.fs-*` dans `css/cockpit.css`, tests `tests/face-secteur.test.html`. PC seulement (historiques du serveur local). Lecture seule.

**Règle** : la vue dit où regarder, jamais quoi acheter. « Famille qui faiblit » n'est jamais une raison d'alléger. Pas de carte croissance × inflation,
pas de statistiques par régime, pas de courbes macro libres : écartées le 2026-12-23 (essais 1998-2026 : pas mieux que le hasard).

## Panneau de la fiche (`#fsSlot`, monté par `drawFiche` de `js/blocs.js`), refait le 2026-12-23
- **Graphique d'abord** : base 100 à la semaine, en euros (`FX_IDC:EUR…`), **prix seul** (`tv_history.py` ne sait pas ajouter les dividendes). « Agrandir » : la carte prend
  tout l'écran (`fs-grand`, sous le crayon des vidéos), Échap pour sortir.
- **Comparer avec** : ses concurrentes (mêmes que le tableau « Face à ses concurrentes »), toute sa famille, ou une entreprise ajoutée. Six à la fois au plus (`PAL`), une
  couleur fixe chacune ; les trois premières concurrentes sont affichées au départ. Choix gardé jusqu'au rechargement de la page.
- **Ajouter une entreprise** : `BLOCS.chercher` (cotation principale par le scanner, recherche du serveur en secours), puis `BLOCS.ajouterRivale` : elle rejoint `wolfConcurrentes`, donc le tableau aussi.
- **Repères** : milieu de la famille (médiane des AUTRES entreprises, bande des 50 % du milieu à partir de 9), indice du marché (`marcheDe` : STOXX 600 en Europe, sinon S&P 500 en euros),
  CAC 40 et fonds américain du secteur, éteints au départ. TradingView ne donne pas la devise des indices : `DEV_INDICE`.
- **Lecture en deux temps** : l'entreprise, les indices et les entreprises affichées, puis la famille par lots de 6 sans bloquer le graphique. Copie du PC de moins de 12 h acceptée.
- **Sous le graphique** (`dessineBas`) : la lecture, trois constats, et le détail replié (écarts, rang, prix juste, bénéfices).
- **Lecture** (`lecture`) sur 1 an, seuil de 5 points (`SEUIL`) : trois cas types, sinon « Rien de net ». Sans prix juste ou sans bénéfice utilisable : pas de lecture, et la raison est dite.
- **D'où vient l'écart** (`explique`) : cours = bénéfice × prix payé. Bénéfice par action des 12 derniers mois et sa variation (`earnings_per_share_diluted_yoy_growth_ttm`),
  écarté si perte ou variation au-delà de +200 %. Chaque entreprise dans SA devise de cotation : le cours diffère donc du chiffre en euros.
- Entreprise hors Wolf Univers : pas de famille, mais la comparaison marche.

## Classement des familles (`#fsRot`, page Marché, `drawMarche`)
- **Les quatre cadrans (force et élan) sont retirés le 2026-12-23** : « moche, on n'y comprend rien », déjà refusés lors d'un premier essai. Ne pas les remettre.
- Une ligne par famille, de la plus forte à la plus faible : écart au STOXX 600 sur 1, 3 ou 6 mois, et places gagnées ou perdues en un mois (`classement`). Un clic montre ses entreprises.
- Indice équipondéré de chaque famille ÷ STOXX 600, en euros, arrêté au dernier vendredi, recalculé une fois par semaine et gardé dans `wolfRotation` (hors `KEYS`, recalculable).
- Un dollar qui monte avantage les familles très américaines : c'est voulu, le portefeuille se compte en euros.

## Climat (`.fs-climat`, fiche et Marché)
- Deux signaux sur 6 mois : ratio (XLK + XLF + XLI) ÷ (XLV + XLP + XLU), base il y a 3 ans, et `TVC:US10Y`. Seuils : 1 % et 0,10 point.
- Seul « défensif + taux en hausse » donne « prudence sur le rythme » ; les autres cas disent qu'il n'y a aucun signal particulier.
- Peut différer du verdict du loup plus bas, qui compare le même ratio à sa moyenne de 20 semaines.
