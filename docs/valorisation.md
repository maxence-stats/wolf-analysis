# Onglet Valorisation

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Les sections du 2026-12-20 remplacent l’ancien « Prix Cible (−20 %) » et les anciens écarts par défaut.

### Onglet Valorisation (fait, fonctionnel)
- **Refonte v3 (2026-11-13, maquette « Analyse-Valo » de https://claude.ai/artifact/PFPaha6LoET5dQJABiD8j9)**, tout l'existant gardé :
  en-tête Anton (logo, « VALORISATION », nom · cours) avec les méthodes en pastilles FCF / OCF / PER / EV/EBITDA / P/B (`#valoMetricToggle`
  déplacé dans `.vv-head`) ; cartes dans l'ordre Pessimiste / Réaliste (JAUNE #F2C43D) / Optimiste (CSS `order`, `SCENARIOS` inchangé),
  titres Anton, bloc « PRIX JUSTE » en grand + « −26 % vs le cours » (`vo-<clé>-vsCours`) ; graphique « Où peut aller le cours dans
  5 ans » (`renderValoFan`, cours hebdo TradingView 1/3/5/10 ans puis trajectoire à rendement constant jusqu'au prix estimé 5 ans de
  chaque scénario, dégradé, redessiné à chaque curseur via `scheduleValoFan` et à l'ouverture de l'onglet dans `switchPage`) ; boutons
  « 🎯 Envoyer dans Prix par secteur » / « 💾 Enregistrer cet objectif » (relais des boutons existants) / « 🎬 Faire le short
  Valorisation » (`STUDIO_UI.openShort('valo', {nom})`). **Plus de FMP** : tuiles DCF retirées, historique de la métrique et médianes
  depuis l'historique TradingView (`renderValoMetricHistory`), OCF compris depuis le 2026-12-22 (`/api/tv/fundamentals`).
Simulations scénarisées pour estimer un prix cible à 5 ans, sur le modèle
« Prix Juste = FCF × Médiane P/FCF ». Aucun nouvel appel réseau : tout se base sur des
champs déjà présents dans `companies` (aucune nouvelle colonne `COL` nécessaire).

- **Données sources** (toutes déjà mappées) : `fcfParAction` (FCF actuel, colonne AM),
  `cagrFcf10` (colonne AO), `medianePFCF` (10 ans, colonne AQ), `medianePFCF20` (20 ans,
  colonne BH — affichée en 4e tuile du résumé à titre informatif, n'entre dans aucune
  formule), `prixActuel` par année (colonne H, déjà présent pour chaque ligne de `hist`
  — c'est la même donnée que le prix actuel affiché sur l'onglet Analyse, réutilisée
  telle quelle comme historique annuel de prix, **pas de nouvel appel réseau sur cet
  onglet**).
- **Formules** (`computeScenario()` dans `app.js`) :
  - `Prix Juste Sim.` = FCF actuel × Médiane P/FCF
  - `Prix Cible (-20%)` = Prix Juste Sim. × 0,8
  - `Prix Est. (5a)` = FCF actuel × (1 + CAGR FCF)^5 × Médiane P/FCF
  - `Rendement (5a)` = (Prix Est. 5a / Prix actuel)^(1/5) − 1
- **3 scénarios** (Optimiste vert / Réaliste bleu / Pessimiste rouge, mêmes tokens
  sémantiques que le reste du site) : `CAGR FCF Prévu` et `Médiane FCF` sont des sliders
  **librement ajustables par l'utilisateur** en temps réel (recalcul instantané des 4
  résultats + du graphique). Valeurs par défaut à la sélection d'une entreprise : Réaliste
  = valeurs historiques exactes, Optimiste = historique +5 points de CAGR / +3x de
  multiple, Pessimiste = historique −5 points / −3x — **ce ne sont que des points de
  départ**, l'utilisateur reconfigure ces curseurs pour chaque entreprise (confirmé
  explicitement, ne pas essayer de deviner de "meilleurs" écarts par défaut).
- **Graphique par scénario** : historique de prix annuel (courbe bleue) + ligne pointillée
  horizontale « Prix juste » (or) + ligne pointillée horizontale « Prix est. (5a) »
  (couleur du scénario) + « Ligne projection » en tirets (couleur du scénario, du dernier
  point historique jusqu'au point de projection à horizon+5 ans, labellisé `AAAA (Est.)`).
  **Bouton agrandir (⤢)** sur chaque carte de scénario, ouvre une modale dédiée
  `#scenarioZoomModal` — **pas** le système générique `#zoomModal`/`chartConfigs`
  (celui-ci ne pousse qu'un canvas isolé, insuffisant ici puisque l'utilisateur doit
  garder accès aux sliders CAGR/multiple, au FCF, au prix juste, à la médiane P/FCF
  10/20 ans en zoomant). `openScenarioZoom(key)` **déplace la carte `.scenario-card`
  existante dans le DOM** (`body.appendChild`) plutôt que de reconstruire un rendu
  séparé : sliders, résultats et canvas restent le même élément vivant, donc toujours
  synchronisés sans dupliquer la logique de rendu. `closeScenarioZoom()` la replace à
  sa position d'origine (`_zoomHome` retient le parent + le sibling suivant). Le
  `scenarioChart.resize()` est appelé après chaque déplacement (Chart.js ne détecte pas
  seul un changement de conteneur). La médiane P/FCF 10/20 ans (normalement seulement
  dans les tuiles de résumé au-dessus de la grille, invisibles une fois zoomé en plein
  écran) est dupliquée dans un bloc `.scenario-fcf-history`, présent dans le HTML de la
  carte mais `display:none` par CSS sauf sous `.scenario-card-zoomed`. **Tuile « Prix
  actuel »** ajoutée en premier dans le résumé (`#voPrixActuel`, donnée déjà en
  mémoire, aucun nouvel appel réseau).
- **Historique des objectifs** : fiche par entreprise où l'utilisateur peut enregistrer
  (bouton « Enregistrer cet objectif ») un instantané daté des 3 scénarios (CAGR + multiple
  de chacun). Chaque entrée a un bouton **« ↻ Charger »** (`applyObjectif(nom, idx)`) qui
  réapplique ses valeurs aux sliders des 3 scénarios et recalcule tout instantanément —
  demandé explicitement pour éviter de resaisir les curseurs à la main à chaque
  reconnexion. Persistance en `localStorage` (`wolfAnalysisObjectifs`), **pas d'écriture
  vers le Google Sheet** (source en lecture seule, décision explicite de l'utilisateur).
  Au chargement, `loadObjectifsBaseline()` essaie de `fetch('data/objectifs.json')` (socle
  committé dans le dépôt, `{}` par défaut — échec silencieux si absent/bloqué, non
  bloquant) puis fusionne avec le `localStorage` local. Bouton « Exporter » télécharge tout
  le store en JSON : **le flux de synchronisation multi-appareils passe par l'utilisateur
  et Claude**, pas par une écriture automatique — l'utilisateur exporte depuis le site,
  transmet le fichier en conversation, et Claude l'intègre dans `data/objectifs.json`
  (commit + push), qui redevient alors le socle chargé par tous les appareils au prochain
  fetch. **Ne pas implémenter d'écriture directe vers Google Sheets ou GitHub depuis le
  navigateur** (nécessiterait d'exposer des identifiants côté client — refusé
  explicitement après discussion des options avec l'utilisateur, voir aussi la contrainte
  "pas de backend" du projet).

### Rachats d'actions et deux colonnes de scénarios (fait, 2026-12-20)
- **Rachats / dilution** : graphique « Actions en circulation » de l'onglet Analyse = courbe du nombre d'actions + barres de la
  variation de chaque année en % (vert = rachats, rouge = émissions, axe de droite) ; bilan 5 / 10 / 15 / 20 ans sous le graphique
  (`#sharesBilan`, `sharesChangeStats` / `sharesBilanHtml`). Même bilan dans Valorisation (`#voShares`, `renderValoShares`) avec la
  phrase « à FCF total égal, les rachats font monter le FCF par action d'environ X %/an » (5 ans). Données : `actions` TradingView.
- **FCF par action, évolution (2026-12-20)** : étiquettes vertes / rouges au-dessus de chaque barre = variation vs l'année
  précédente (plugin Chart.js `yoyLabels`, actif via `options.plugins.yoyLabels.enabled`, base négative = valeur absolue) ; bilan
  `#fcfBilan` (`fcfChangeStats` / `fcfBilanHtml`) : croissance moyenne par an (taux composé) et total sur 5 / 10 / 15 / 20 ans, années
  en hausse, « n.c. » si FCF négatif à un bout. La DERNIÈRE ligne de l'historique (année en cours) = 12 derniers mois, pas un
  exercice clos : le bilan s'arrête au dernier exercice clos (mêmes chiffres que les pastilles CAGR), les 12 mois sont montrés à part.
  Actions en circulation : la moyenne par an passe en grand dans chaque tuile, avec le nombre d'années de rachat / d'émission.
- **PLUS AUCUN « prix cible −20 % » NI PLAFOND 25x (2026-12-20, demande de l'utilisateur)** : il met ses marges lui-même
  (croissance / multiple prudents, champ « Marge de sécurité » 0 % par défaut appliqué au seul prix d'achat max). Retirés : calcul
  `computeScenario` (plus de `prixCible`), cartes, comparaison, exports PDF, carte « Prix cible » d'Analyse (« Écart de valeur » = cours
  vs prix juste), ligne du graphique du cours, jauge (prix juste + cours), zone d'achat < 80 % du short Valorisation, post Valorisation,
  décotes −10/−15/−20 % du Live (MSTR). Prix juste de la fiche = FCF/action × médiane P/FCF 10 ans SANS plafond (`loadTvAnalyse` recalcule
  les fichiers préparés avant ; `build_tv_analyse.py` corrigé) ; bouton « 🧢 Plafonner à 25x » du Classement désactivé par défaut.
  Ne réintroduire aucune décote automatique sur un prix.
- **Trois cartes (2026-12-22, demande de l'utilisateur ; remplace les deux tableaux)** : `#valoCols` (`renderValoCols` / `fillValoCols`) =
  Pessimiste, Réaliste, Optimiste. Chaque carte porte base par action, croissance et multiple (modifiables), puis prix dans 5 ans,
  rendement par an hors dividendes, valeur aujourd'hui, achat max (÷ (1+r)^5 × (1 − marge)).
- **Repères au-dessus des cartes** (`#voRef`, `renderValoRef`, FCF et PER) : croissance passée 5 / 10 / 15 / 20 ans et multiple actuel + médianes 5 / 10 / 20 ans, exercices
  clos. Les anciennes tuiles CAGR / médianes sont cachées (`.has-ref`) mais restent remplies (PDF) ; en EV/EBITDA et P/B, seule la tuile « multiple historique » reste (`.ref-mult`). Cartes teintées rouge, orange, vert.
- **Ce qui change d'une carte à l'autre** : `valoTrio.mode` = 'B' le multiple (défaut), 'A' la croissance, 'C' les deux. Absent = ancienne
  règle `useA` / `useB` (`trioMode`), donc aucun prix enregistré ne bouge. Ce qui est commun se modifie sur n'importe quelle carte.
  La même règle sert au graphique, à « Envoyer dans Prix par secteur », à l'objectif, au PDF et aux écrans vidéo (`valsForMode`,
  `valoTargetsFor`). Gardé dans objectifs.json : `courant[nom][méthode].trio` et `objectif.trio`.
- Multiples bas / haut : central ∓5x par défaut (EV/EBITDA : extrêmes des moyennes historiques, sinon ∓2x ; P/B ∓20 %) ; ils suivent le central.
  Les cartes écrivent dans les champs de `#scenarioGrid` (repliée dans « Réglages avancés ») : chemin de calcul inchangé.
- Repliés (`.v3-det`) : cyclique + FCF normalisé, rachats, réglages avancés, calculatrice. **Rachats** : déjà compris dans la croissance du FCF
  PAR ACTION, donc champ masqué quand il vaut 0 ; une ancienne valeur non nulle reste comptée et signalée sous les cartes.
- **Devise** : prix des actions dans leur devise de cotation partout dans Analyse / Valorisation (`pxSym`, `fmtPx`), jamais « € » en dur.
- **Règles de la méthode FCF (2026-12-20, demandées par l'utilisateur après revue par un autre assistant)** : formule inchangée
  P5 = FCF/action × (1+g)^5 × multiple, rendement = (P5 ÷ cours)^(1/5) − 1, hors dividendes (mention affichée). Défauts d'une entreprise
  JAMAIS réglée (`fcfDefaultScenario`, aussi pour Comparaison et le résumé Analyse) : même multiple pour les 3 = médiane P/FCF 10 ans ;
  croissance réaliste = CAGR FCF/action 10 ans × 2/3 bornée 0-15 %, optimiste +3 pts, pessimiste −4 pts (plancher 0 %). « Prix juste »
  devient « Prix si le multiple s'appliquait aujourd'hui » quand le multiple s'écarte de plus de 0,5x du multiple actuel (cours ÷ FCF,
  affiché dessous). Avertissement de double comptage sous « Rachat d'actions suppl. ». Une seule marge visible : marge réglable > 0
  -> « Avec ma marge », sinon « Prix cible (−20 %) » (`applyValoMarginVisibility`). Cyclique : dette nette NON retirée par défaut ;
  case « Retirer aussi la dette nette » gardée pour les sociétés IFRS dont le FCF est avant intérêts.

### Méthode cyclique : FCF normalisé ajusté au CA actuel (fait, 2026-11-22, méthode de l'utilisateur)
**Durée au choix (2026-11-22)** : 7 / 10 / 15 / 20 ans / tout (boutons du bloc, 10 ans par défaut — 7 ans ne couvrait pas un cycle complet),
gardée par entreprise dans `multiples.json` `fcf[nom].cyclicYears` ; le cache garde les chiffres TradingView BRUTS et le calcul se refait.
Le Live utilise 10 ans. Le texte ci-dessous dit « 7 » pour l'ancienne valeur fixe.
FCF normalisé = (Σ FCF 7 exercices ÷ Σ CA 7 exercices) × CA 12 mois ; × multiple = valeur d'entreprise ; − dette nette ; ÷ actions.
Moteur pur `VALO_MULTIPLES.cyclicFcf7` / `cyclicPrice` (js/valo-multiples.js), données TradingView (`free_cash_flow_fy_h`,
`total_revenue_fy_h` — un RAPPORT, donc la devise des séries annuelles importe peu —, `total_revenue_ttm`, `net_debt_fq`,
`total_shares_outstanding_fundamental`). Onglet Valorisation (méthode FCF) : bloc `#voCyclic` (`renderCyclic`) sous le FCF normalisé,
tableau des 7 exercices + étapes du calcul ; « Utiliser dans les 3 scénarios » = FCF normalisé par action ET dette nette par action
déduite (`multiples.json` fcf[nom].cyclic.active, lue par `cyclicDetteFor` -> `activeValoDetteNetteParAction`) ; ↺ d'une carte ou l'autre
« Utiliser » l'abandonne. Dette nette par action corrigeable (`fcf[nom].cyclicDettePS`) : TradingView compte les crédits clients des
groupes à banque intégrée (Renault : 176 €/action) -> avertissement quand la dette dépasse la valeur d'entreprise. Même calcul dans
🎙 Le Live, étape 5, type « Cyclique » (`TYPES_VALO.cyclique.auto`, dette corrigeable en préparation).

## Repères du passé pour les cinq méthodes (2026-12-22)
- `renderValoRef` affiche « Croissance passée » et « multiple passé » pour FCF, OCF, PER, EV/EBITDA et P/B (table `VALO_REF`).
- OCF, EV/EBITDA et P/B viennent de `valoComptesFor(nom)` (20 exercices). FCF et PER gardent l'historique habituel, sauf si cette série est
  plus complète ; jamais deux séries mélangées. 20 exercices = 19 ans de croissance, d'où « 19 ans ».
- Un taux impossible affiche sa raison, visible : « négatif en 2015 » (TotalEnergies, FCF 2015 et 2016 négatifs), « pas de chiffre avant … ».
- EV/EBITDA absent chez TradingView pour les banques et les assureurs (AXA) : c'est dit, rien n'est estimé.
- En OCF, la médiane et la croissance lues remplissent les valeurs de départ des cartes seulement si elles étaient vides.
