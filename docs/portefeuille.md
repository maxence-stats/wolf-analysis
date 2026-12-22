# Mes portefeuilles (PEA, CTO, Wolf, épargne, SCPI)

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

Sauvegardes, corbeille et copies mensuelles : `docs/donnees-sauvegardes.md`.

### Onglet « Mes portefeuilles » — PEA, CTO, PEA + CTO, Wolf Portfolio (fait, 2026-11-08)
Remplace la saisie des transactions dans le Google Sheet (l'utilisateur ne veut plus s'en servir pour ses portefeuilles).
Sous-onglet « 📒 Mes portefeuilles » de 💼 Portefeuille (`#pageMesPortefeuilles`, `js/mes-portefeuilles.js`, CSS `.mp-*`).
Les anciennes pages Sheet (Wolf Portfolio, Perso) sont conservées telles quelles pour l'instant.
- **Données = un FICHIER** `data/mes-portefeuilles/portefeuilles.json` (git-ignoré : données perso, dépôt public), écrit par
  le serveur (`POST /api/store/save?name=portefeuilles`, lu par `GET /api/store/load`), mêmes protections que le Portefeuille IA :
  révision/409, écriture atomique, copies datées `backups/` (1/10 min, 300), copie dans `Documents\Wolf Analysis -
  sauvegardes\mes-portefeuilles`, refus de toute opération disparue non déclarée dans `deleted`. Le GET direct du dossier est
  interdit (403). **Règle absolue : ne jamais écrire/écraser ce fichier à la main ni le tester en vrai** — instance jetable
  `static-server.ps1 -Port <libre> -IaDir <tmp> -StoreDir <tmp>` sur une COPIE. `multiples.json` (même dossier) = EV/EBITDA saisis.
- **Modèle** : `{version, revision, config:{wolfRatio:0.70, debut, cac:'EURONEXT:PX1', spx:'SP:SPX'}, symbols:{'BOURSE:SYM':{nom,ccy}},
  accounts:{pea|cto|wolf:{label, ops:[...]}}}`. Op : `{id, date, type, symbol?, qty?, px? (devise de cotation), ccy?, fx? (€ pour
  1 unité, comme le « taux de change » Saxo), fee? €, eur (effet signé sur les liquidités, AUTORITAIRE), note?, linkedTo?}`.
  Types : DEPOT, RETRAIT, INIT (position au début du suivi : `eur` = valeur à cette date = flux externe, `pruEur` facultatif),
  BUY, SELL, DIV (net reçu), FRAIS, ATTRIB (actions gratuites).
- **Cours** : TradingView uniquement, clôtures quotidiennes **non ajustées** via `GET /api/tv/history?symbols=&from=`
  (`tv-data/tv_history.py`, websocket public, cache `cache-prix/` 30 min, `fresh=1` pour forcer). Non ajusté car les quantités
  réelles sont rejouées (une attribution ou un split est une opération). Change `FX_IDC:EUR<CCY>`, GBX ÷ 100.
- **Calculs** (`window.MP_ENGINE`, tests `tests/mes-portefeuilles.test.html`) : TWR = Modified Dietz par mois chaîné (apport pondéré
  depuis le début de sa journée) ; TRI = XIRR (ramené à la période) ; CAC 40 et S&P 500 converti en € sur les mêmes bornes ;
  statistiques = une POSITION = une transaction (première entrée → sortie complète, dividendes inclus) : % gagnantes, gain moyen,
  perte moyenne, durées, ratio gain/perte, espérance ; option « inclure les positions ouvertes ». Filtre par année.
- **Wolf Portfolio = copie à 70 %** (`config.wolfRatio`) : tout achat/vente saisi en PEA/CTO propose « Reproduire sur le Wolf
  Portfolio » (quantité × 0,70, fractionnée ; vente totale perso = vente totale Wolf). La copie porte `linkedTo` et est supprimée
  avec l'original. Le Wolf est public ; PEA/CTO restent derrière le même verrou que l'onglet Perso (`persoUnlocked`).
- **Interface (refonte du 2026-11-08 après retour « pas ergonomique, moche »)** : 4 cartes de comptes cliquables en tête (PEA /
  CTO / PEA + CTO / Wolf, valeur + performance), boutons rapides « Achat / Vente / Dividende / Versement / Autre… », puis grilles
  2 colonnes : graphique vs indices | indicateurs ; positions avec LOGOS | camembert de répartition ; mois par mois (avec les
  opérations du mois en pastilles à logos) | statistiques (anneau % gagnantes) ; journal groupé par mois. Saisie dans une FENÊTRE :
  type en pastilles, formulaire à gauche, récapitulatif en direct à droite (montant, PRU, plus-value réalisée, copie Wolf).
  Recherche de titres `/api/tv/search?all=1` (actions ET ETF, avec `logoid`). Logos = `symbols[sym].logoid` TradingView
  (`s3-symbol-logo.tradingview.com/<logoid>--big.svg`). Un cours manquant affiche un bandeau d'alerte (jamais de chiffre faux muet).
- **Historique TradingView : UNE seule connexion websocket** pour tous les symboles (6 connexions parallèles = 429 Too Many
  Requests, constaté) ; repli sur le dernier cache connu. Serveur ping v=9.
- `INIT.achatDate` = vraie date du premier achat (durée de détention dans les statistiques).
- **Verrou (2026-11-08)** : sans le code de l'onglet Perso (`persoUnlocked`), PEA / CTO / PEA + CTO affichent un portefeuille
  FICTIF (`fakeOps()` : titres publics, quantités rondes) avec tous les montants en euros FLOUTÉS (`.mp-locked`, `.mp-blur`) ;
  les vrais chiffres ne sont pas calculés, saisie et suppression désactivées. Le Wolf Portfolio reste réel. « 🔒 Verrouiller »
  pour revenir au mode fictif. Navigation : 💼 ouvre directement « Mes portefeuilles » ; les anciennes pages Sheet
  « Wolf Portfolio » et « Perso (PEA/CTO) » sont retirées de la navigation (code conservé, inactif). Le Google Sheet ne sert
  plus que pour la Macroéconomie.
- **Périodes et agrandir (2026-11-08)** : barre « 1 mois / 3 mois / 6 mois / Cette année / Depuis le début / Année… /
  Période… (du … au …) » (`ui.period`, `periodRange()`) appliquée aux cartes de comptes, au graphique, aux indicateurs, au mois
  par mois, aux statistiques (positions clôturées dans la période) et au journal. Moteur `periodRows(ops, S, {from, to, step})` :
  pas quotidien (jours ouvrés) ≤ 62 jours, hebdomadaire ≤ 200 jours, mensuel au-delà. Bouton ⤢ sur le graphique et le camembert
  (`openZoom()`, fenêtre plein écran, graphique recréé APRÈS la mise en page sinon Chart.js le dessine petit dans un coin).
  Camembert : logos des titres en bulles autour de l'anneau (plugins d'app.js `portfolioSegmentLogosPlugin`,
  `portfolioCenterImagePlugin`), loup au centre pour le Wolf, grandes et petites lignes ALTERNÉES (sinon logos qui se
  chevauchent), logo « € » en SVG data URI pour les liquidités.
- **Ajouts du 2026-11-11** : « ✏ » sur chaque opération (pas sur une copie Wolf) = même fenêtre préremplie, même `id`/`createdAt`,
  `editedAt` ; la copie Wolf liée suit (même rapport de quantité). Périodes 1/2/3/5 ans (barre et fenêtre agrandie). Section « Analyse de
  données » (`analysisHtml`) : PEA vs CTO, pays (préfixe de bourse), secteur (snapshot TradingView, mémo `wolfMpSectors`), durée de
  détention, avec % gagnantes, espérance, facteur de profit, payoff, durées. Épargne LDDS / Livret A / épargne de précaution (`D.epargne.entries`, champ `precaution` ajouté le 2026-11-12, soldes saisis à
  la main, 5e carte, floutée si verrouillé). Tête de loup `data/wolf-tete.png` au centre du camembert Wolf (`wolfHeadPlugin`).
  **Vérification des performances (11/11)** : moteur juste ; le PEA a des liquidités NÉGATIVES (≈ −487 € en février-mars 2026) =
  liquidités de départ manquantes, ce qui gonfle sa performance d'environ 2 points ; à corriger avec le vrai solde donné par l'utilisateur.
  Images à partager : maquettes https://claude.ai/artifact/NqZ8fsJmhEqTzsz1VVtoY1 en attente de validation (pas encore codées).
- Cash PEA vérifié (11/11) : 8 352,22 € = solde réel donné par l'utilisateur, au centime. Le cash négatif de février à mai vient du
  départ au 01/01/2026 (2,16 € déduits) : il manque des liquidités de départ ET autant de sortie plus tard (ou un versement est daté
  trop tard) ; relevé du 31/12/2025 demandé à l'utilisateur. Rien n'a été modifié.
- **SCPI (2026-11-12)** : 6e carte « 🏢 SCPI » (fenêtre `scpiModalHtml`/`wireScpi`, CSS `.sc-*`), données dans le MÊME fichier
  `portefeuilles.json`, clé `D.scpi = {items:[{id, nom, societe?, commission? (% frais de sortie → valeur de retrait), achats:[{id,date,
  parts,prix,frais?}], prix:[{id,date d'effet,prix,note?}] (revalorisations), revenus:[{id,mois:'AAAA-MM',eur net}]}], trash:[]}`.
  Valeur = parts × dernier prix de part en vigueur ; performance globale = (valeur + revenus − investi) ÷ investi ; TRI = `E.xirr` ;
  rendement 12 mois sur l'investi et sur la valeur ; tableau par année + barres empilées des revenus mensuels. « Revenus du mois » =
  un champ par SCPI, tout enregistré d'un coup ; un mois déjà saisi est corrigé (ancien montant dans `trash`). Tout retrait → `trash`
  + « ↶ Annuler ». Floutée/inaccessible sans le code Perso. Le patrimoine de la carte Épargne inclut les SCPI.
- **« Mon patrimoine » (2026-11-12)** : en tête, 2 cartes seulement : 🐺 Wolf Portfolio (en évidence) et 🏛 Mon patrimoine
  (`ui.acc = 'patri'`, vue par défaut). Dans le patrimoine, barre `.mp-subacc` : Vue d'ensemble / PEA / CTO / PEA + CTO / Épargne
  (fenêtre) / SCPI (fenêtre). Vue d'ensemble (`patriData`, `patrimoineHtml`, CSS `.pt-*`), REFAITE le même jour (« moche ») :
  carte héros = « Patrimoine net » en très grand + 4 classes (Actions = titres PEA + CTO, Liquidités = cash NON investi du PEA et du
  CTO — demande de l'utilisateur : le cash des enveloppes compte comme du cash dans la synthèse —, Épargne = dernier relevé, Immobilier = SCPI) à gauche, MOSAÏQUE à droite (une colonne par classe, largeur = poids ; une tuile par enveloppe, hauteur = poids ;
  tuile réduite à « nom + % » ou à un trait si trop petite) ; 4 chiffres « à retenir » (disponible rapidement = liquidités + livrets,
  investi en actions, plus grosse ligne, revenus passifs par mois) ; tableau Composition « Par classe / Par enveloppe / Ligne par ligne »
  (gardé : l'utilisateur l'aime). Barre empilée, 5 tuiles à bordure colorée et double anneau RETIRÉS (jugés moches). Pas de courbe
  d'évolution : l'épargne n'a pas d'historique (un seul relevé). Hors Wolf Portfolio. Verrouillé = rien d'affiché.
- **📐 Taille de position selon le stop (2026-11-15, `js/taille-position.js`, CSS `.tp-*` / `.mp-sz-*`)** : repris du prototype
  https://claude.ai/artifact/GKJC757RZ512EwxyPPucUi (moteur `window.RISK_ENGINE` identique + risque FIXE en € par position et
  PLAFOND investi par position ; 23 tests `tests/taille-position.test.html`, via le serveur). Taille = perte acceptée ÷ distance au
  stop, arrondie à la baisse, jamais au-dessus du plafond (ce qui est déjà investi sur la ligne compte). Deux accès : (1) bloc
  repliable dans la fenêtre d'ACHAT de tous les comptes (stop en prix ou %, perte acceptée, plafond ; « Utiliser N » remplit la
  quantité ; le stop est gardé sur l'opération `op.stop` en devise de cotation ; perte/plafond retenus par compte dans
  `D.sizing.quick[compte]`) ; (2) bouton « 📐 Taille de position » en tête de Mes portefeuilles = calculateur complet en fenêtre
  (entrées multiples, stop par entrée ou commun, glissement, gap, change TradingView, frais, risque du portefeuille, « Partir d'une
  ligne détenue », « ↗ Saisir cet achat »), positions rangées dans `D.sizing.calc` du MÊME fichier (positions supprimées gardées
  dans `D.sizing.calc.trash`). Verrouillé (code Perso absent) : seules les lignes Wolf proposées, rien d'enregistré. `save()` est
  désormais en file d'attente (`saveChain`) pour que deux enregistrements ne partent jamais de la même révision.
  **Mode simple par défaut (2026-12-20)** : 3 champs (prix d'entrée, stop = dernier plus bas, budget de risque en €, 100 € par
  défaut = 3 entrées × 100 € = 300 € = 1 % de 30 000 €), nombre d'actions et montant en gros ; « Réglages avancés » replié
  (plafond 6 000 €, glissement 0,5 %, gap 10 %, marge de change 0 — le moteur l'applique aussi aux titres en € —, frais 0,1 %,
  taille du portefeuille, devise / taux) ; « Mode complet → » = l'ancien calculateur (`settings.view`). Formules inchangées.
  **Choix de l'action** (mode simple) : recherche `/api/tv/search?all=1`, puis cours, devise (GBX -> GBP ÷ 100), logo et change
  EUR<CCY> lus en direct sur le scanner public TradingView depuis le navigateur ; « ↗ Saisir cet achat » ouvre la fenêtre d'achat
  PRÉREMPLIE (action même non suivie, devise, quantité, prix, stop), rien n'est enregistré avant validation. **« 🛡 Mon risque en ce
  moment »** : lignes détenues (PEA, CTO, Wolf ; Wolf seul si verrouillé) au cours en direct (relu chaque minute), stop par action
  saisi dans le tableau = `D.sizing.stops[sym]` (unités de cotation, effacé = null), sinon dernier `op.stop` d'un achat ; risque =
  valeur au cours − valeur au stop, total PEA + CTO (le Wolf, copie à 70 %, n'y est pas ajouté), lignes sans stop signalées.
  Un portefeuille TRADING (swing) a été envisagé puis ABANDONNÉ par l'utilisateur le 2026-11-15 : ne pas le recréer sans demande.
- **Performance expliquée (2026-12-16, après « 17 %, c'est bizarre »)** : le calcul était juste (pertes comprises) mais mal lu.
  « Performance » = TWR (1 € placé au départ, comme un indice) : PEA + CTO 2026 = +17,5 % car le PEA (≈ 8 k€) a fait +18 % au 1er
  semestre et les ≈ 12 k€ versés en juillet-août n'ont rien gagné ensuite. Ajouts : sous « Plus-value », « soit X % de l'argent versé »
  (valeur de départ + versements), REMPLACÉ le même jour par un bandeau en tête « J'ai mis → J'ai aujourd'hui = J'ai gagné (€ et %) »
  (`.mp-simple`, mis = valeur de départ + versements − retraits ; l'utilisateur veut CE chiffre en gros, le reste en dessous). Les cases
  TWR, TRI et « vs CAC / S&P » (écarts de TWR, incompris) sont RETIRÉES du bloc : à la place « Si j'avais mis le même argent, aux mêmes dates,
  dans un indice » (`E.sameMoneyIndex` : départ + chaque versement achète l'indice le jour même) en € et %, + « je fais mieux / moins bien de X € ».
  PEA + CTO 2026 : moi +1 955 € (+7,6 %), CAC 40 −790 € (−3,1 %), S&P 500 en € +1 296 € (+5,0 %). Le graphique est passé en GAIN EN € (« Mon gain face au même argent placé dans les indices », `E.gainCurves`) et les cartes de comptes en % de gain réel : plus aucun TWR affiché dans Mes portefeuilles (moteur gardé : Studio / Publications s'en servent) ; carte « D'où vient ma plus-value » (`E.lineBilan` / `bilanHtml`) = chaque titre de la période,
  gagnant ou perdant, total = plus-value au centime (vérifié : 1 955 € sur 25 lignes) ; gain fait AVANT le suivi sur une position de
  départ avec `pruEur` affiché à part, non compté (ASML : +322 €). Données à corriger par l'utilisateur : essais SRD (−232,49 € le 03/08,
  CTO) saisis en RETRAIT au lieu de FRAIS (une perte), et liquidités de départ du PEA manquantes.
- **EV/EBITDA historique automatique : IMPOSSIBLE en anonyme** (vérifié 2026-11-08) : l'indicateur TradingView
  `STD;Fund_enterprise_value_ebitda_fy` existe mais le websocket anonyme refuse toute étude (« study_limit_exceeded ») ; ni le
  scanner public ni le connecteur MCP n'exposent l'EV ou la trésorerie historiques (seulement EBITDA, dette totale, BPA, résultat).
  Seule piste exacte : utiliser la session TradingView de l'utilisateur (cookie `sessionid` stocké localement) — non fait,
  nécessite son accord.
- **Import initial (2026-11-08)** : CTO depuis le relevé Saxo (86 opérations, liquidités = 2 038,46 € au centime ; essais SRD à
  découvert Saint-Gobain / Dassault Systèmes / Dassault Aviation exclus à la demande de l'utilisateur, leur résultat net
  −232,49 € passé en un RETRAIT daté du 03/08) ; PEA depuis captures Crédit Agricole + positions au 01/01/2026 valorisées au
  31/12/2025 (vente Stoxx 600 du 28/08 comptée comme un versement de 711,03 €, à la demande de l'utilisateur ; liquidités de
  départ 695,22 € DÉDUITES du Sheet, à vérifier) ; Wolf depuis le journal du Sheet (cash 6 936,05 € vs 6 933,12 € au Sheet).
