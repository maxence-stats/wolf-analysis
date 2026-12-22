# Le Live du mardi

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

### Onglet « 🎙 Le Live » — live YouTube du mardi « Le Loup à contre-courant » (fait, 2026-11-22)
`#pageLive`, `js/live.js` (`window.LIVE_UI`), CSS `.lv-*` en fin de style.css, loups `data/live/loup_*.png`. Maquette validée :
https://claude.ai/artifact/LcSq6vTYCVsppyiqGp6dcb. Une SAISON = une NICHE boudée (pas un grand secteur : « chariots élévateurs », pas
« l'industrie »), 4 mardis, 1 entreprise par mardi, match final, gagnante couronnée puis suivie (« J'avais raison ? », perf vs S&P 500).
- **Faits préparés, jugement en direct** : ChatGPT fait les recherches CHAQUE SEMAINE avec les prompts de `docs/prompts-live-chatgpt.md`
  (SAISON avant le mardi 1, LIVE chaque semaine ; l'onglet les copie avec l'industrie / l'entreprise déjà remplies : il lit les 2 premiers
  blocs ``` du fichier, ne pas en ajouter avant eux). Réponse = JSON contrat `wolf-live/1` (type saison ou entreprise), collé dans
  « 📥 Importer » (`parseDossier` tolère ```json et texte autour ; `checkDossier` signale sans refuser : sources vides, liens, dates).
  Ancien dossier gardé dans `it.oldDossiers`. ChatGPT ne fournit JAMAIS cours ni ratios du jour.
- **Radar à contre-courant** : scanner public TradingView depuis le navigateur (US + Europe, > 2 Md$, cotation principale), médiane par
  `industry` (≥ 6 sociétés) : 1 an, sous le plus haut 1 an, 3 mois.
- **Mode live** : scène 1600×900 mise à l'échelle (`#lvStageWrap`), 9 étapes + verdict (← → / Échap), stylo d'écran Alt+D par-dessus.
  Graphiques SVG maison (cours hebdo TradingView `loadTvWeeklyPricesRaw`, régression ±1σ ±2σ, MM 200 semaines), cours `tvFetchSnapshot`.
  Valorisation « en gros » : type d'entreprise -> méthode (FCF / BPA moyen 5 ans × PER / EBITDA moyen 5 ans × EV/EBITDA − dette / P/B),
  le chat fixe le multiple pessimiste, le loup le réaliste ; base et dette par action vérifiées en mode préparation (`it.prep`).
  **Wolf Score = grille du skill wolf-analyse** (constante `WS`, 27 critères, « ? » = moitié), rempli à l'étape 9 seulement, preuves du
  dossier en rappel ; notes proposées et verdict de ChatGPT cachés jusqu'au bouton « Révéler ». Prompteur = fenêtre à part (`a_dire`).
- **Données = FICHIER** `data/mes-portefeuilles/live.json` (store `live`, serveur v=26) : `items.<id>` = saisons (`kind:'saison'`, `order`,
  `dossier`, `winner:{id,date,cours}`) et entreprises (`kind:'entreprise'`, `dossier`, `prep`, `extraits`, `live` = tout ce qui est coché
  en direct) ; disparition d'un item refusée sans `deleted` ; corbeille `trash` + « ↶ Annuler ». Testé le 2026-11-22 sur instance jetable
  (`-StoreDir` temporaire, noms factices TESTCO).
- **Visuels (2026-11-22)** : ChatGPT ne fait que DÉCRIRE les images (`visuels_a_trouver`, jamais de lien) ; Claude les trouve sur les
  sites officiels avec le skill **`wolf-live-images`** (~/.claude/skills), les envoie au serveur (`POST /api/atelier/media`, en-tête
  Origin du port local), écrit `dossier-complet-<date>.json` dans `Desktop\Wolf Academy\LIVE\<saison>\<entreprise>\` et **l'IMPORTE LUI-MÊME**
  par l'import de l'appli (navigateur intégré, décision de l'utilisateur 2026-11-22 : « moi j'ai rien à faire ») ; « 📂 Choisir un fichier »
  importe désormais tout de suite (avant, il fallait aussi cliquer « Importer » : un import de K+S s'était perdu ainsi). `it.images = [{id, f, quoi, etape ('metier' ou n°), credit, page}]` ; `f` doit
  être un nom de fichier rangé par le serveur (une adresse internet est ignorée). Écran « Ce qu'elle fait » (id `'metier'`, après le
  pari d'entrée : mosaïque des 4 premières images `metier`), bouton « 🖼 Visuels (n) » + visionneuse sur les autres étapes, section
  « 🖼 Les visuels » en préparation (fichiers, Ctrl+V, adresse via /api/atelier/fetch ; retirer = `imagesTrash`). Les étapes gardent
  leur numéro (le prompt s'y réfère), l'affichage numérote par position (11 écrans).
- **Étape 5 = valorisation de l'onglet VALORISATION (2026-11-22, demande de l'utilisateur)** : `valoFromTab` lit
  `objectifsFile.courant[nom][méthode]` (sinon le dernier objectif enregistré), méthode la plus récemment réglée par défaut,
  pastilles pour changer (`live.valoMeth`) ; prix = base × multiple (EV/EBITDA : − dette nette TradingView par action) pour
  pessimiste / réaliste / optimiste. « Refaire en direct » (`live.valoLive`) revient au calcul du live (multiples du chat / du loup).
  Rien n'est écrit dans l'onglet Valorisation. Écrans d'ouverture : `branches` (grand secteur, `GRANDS_SECTEURS` : Chimie = 7
  branches fixes), `secteur` (niches du dossier SAISON), `chaine` (chaîne de valeur), logos TradingView par nom (`coChip`).
- **Écran « Comment c'est fabriqué » (id `'process'`, 2026-11-22, demande de l'utilisateur)** : juste après « Ce qu'elle fait »,
  le procédé de fabrication en 3 à 6 cartes (photo, numéro, titre, 2 phrases simples, flèches) + un chiffre clé + un encart + la bulle
  du loup. Données = `it.process` (paquet `{"contrat":"wolf-live/1","type":"process", entreprise, sym, titre, sous_titre,
  etapes:[{titre, texte, f, credit, page}], chiffre:{label, valeur, texte}, encart:{titre, texte, f}, bulle, a_dire:[…], sources}`),
  importé par « 📥 Importer » de l'entreprise (ancien procédé gardé dans `it.oldProcess`) ; repli sur `dossier.etape_process`. Images
  `etape:'process'`, `a_dire` au prompteur. Claude cherche les photos sur le site officiel, les envoie au serveur et IMPORTE le paquet
  lui-même (« explique le procédé de X dans le live »). Fait pour K+S (kpluss.com) : paquet dans `Desktop\Wolf Academy\LIVE\…\K+S\`.
- **Skill `prompt-live` (2026-11-22, ~/.claude/skills)** : dès que l'utilisateur donne le dossier ChatGPT d'une entreprise, Claude
  importe, PUIS finit la recherche lui-même (sans qu'on le demande) : rapport annuel + site officiel → paquet `{"type":"complement",
  metier, produits, produits_a_dire, process}` importé par « 📥 Importer ». Écrans : **« Ce qu'elle fait »** enrichi (`it.metierPlus` :
  2-3 pôles avec part du CA, sous-familles en %, place dans le monde, régions ; sinon l'ancienne mosaïque), **« Ce qu'elle vend »**
  (id `'produits'`, `it.produits` : 8 cartes photo + marques + usage + clients, `fit:"contain"` pour les paquets), puis « Comment c'est
  fabriqué ». Réimport : ancienne version dans `it.old`, anciens visuels produits/procédé dans `imagesTrash`. Wikimedia : téléchargé par
  le NAVIGATEUR (le terminal reçoit 429). Images ≤ 1600 px. Fait pour K+S (`complement-K+S-2026-11-22.json`).
- **Capitalisation boursière en EUROS partout (2026-11-23, demande de l'utilisateur)** : `capOf(sym)` / `capTxt(sym)` / `capFmt` dans
  live.js lisent `market_cap_basic` sur le scanner public TradingView avec `price_conversion: {to_currency:'eur'}` (TradingView convertit
  lui-même, vérifié : K+S 2,2 Md€, Yara 9,1 Md€, Nutrien 27,9 Md€), par lots, cache localStorage `wolfLiveCaps` 12 h (simple cache, pas
  dans `KEYS`). Affichée sur : cartes des entreprises de la saison, candidates, puces des écrans d'ouverture (`coChip` ; symbole trouvé
  par la recherche TradingView et mémorisé dans `wolfLiveCoSyms`, ou celui des entreprises de la saison), tuile « Capitalisation » du
  pari d'entrée, puces du Radar (même lecture du scanner). Rien à saisir.
- **Cours EN DIRECT (2026-11-23)** : avant, le live affichait le dernier relevé GARDÉ (`tvFetchSnapshot(sym, true)` = cache du
  serveur, parfois de la veille : 12,44 € au lieu de 11,85 €). Maintenant `tvLive(sym)` relit TradingView sans cache après le premier
  affichage, remplace la dernière clôture hebdo par le cours du moment, et `armLiveTick()` rafraîchit toutes les 60 s les écrans à
  cours (`LIVE_STEPS` = pari d'entrée, combien elle vaut, quand entrer, verdict) ; témoin « ● cours en direct · HH:MM » en tête de
  scène (`liveStamp`). « Cours du jour » du mode préparation aussi en direct.
- **Écran « Ses acquisitions » (id `'acquisitions'`, 2026-11-23)** : après « Comment c'est fabriqué ». 3-5 cartes chronologiques
  (ACHAT vert / VENTE rouge / EN COURS or / FUSION bleu : année, nom, montant, ce que c'est, ce que c'est devenu, photo ou année
  en grand) + chiffre clé + stratégie + bulle du loup. Données = `it.acquisitions` (paquet `complement`, clé `acquisitions`, skill
  prompt-live) ; repli sur le bloc `acquisitions.operations` du dossier ChatGPT. Le prompt LIVE de `docs/prompts-live-chatgpt.md`
  demande désormais `metier_detail` (activités en % du CA, marques grand public, parts de marché, régions) et `acquisitions`.
  K+S : Morton Salt 2009, Potash One 2011, vente du sel des Amériques 2021 (3,2 Md$), Qemetica 2026 (350-380 M€, ≈ 7× EBITDA).
- **Rentabilité, solidité, management (2026-11-23, `js/solidite.js` = `window.SOLIDITE`)** : TradingView (scanner public appelé depuis
  le navigateur, aucun changement du serveur) donne en valeur ACTUELLE le ROIC (`return_on_invested_capital_fq`), les marges, le quick
  ratio (`quick_ratio_fq`), la dette / fonds propres (`debt_to_equity_fq`), la rotation des actifs (`asset_turnover_current`) ; en
  HISTORIQUE annuel seulement CA, marge brute, EBITDA, résultat, BPA, dividende, FCF, dette totale, total de l'actif (aucune série
  `_fq_h`, pas d'historique du quick ratio, des fonds propres ni du ROIC : vérifié). Déduits : marges par année, rotation (CA ÷ actif),
  actions en circulation (résultat ÷ BPA dilué), payout (dividende ÷ BPA). (1) Onglet Analyse : bloc « Rentabilité & solidité
  financière » sous les ratios clés (`#solidGrid`, 6 cartes vert / or / rouge, valeur de l'exercice rappelée si elle s'écarte du
  12 mois). (2) Le Live, 3 écrans après « Ses acquisitions » : `management` (« Qui la dirige, qui la possède » : 4 dirigeants avec
  photo officielle, parcours, achats d'actions déclarés ; actionnariat en anneau, pays, gros porteurs — `it.management`), `solidite`
  (« Rentable et solide ? » : 6 tuiles + « L'évolution » au choix : séries TradingView + `it.ratiosHist` relevé par Claude dans les
  rapports annuels) et `histo` (« Ses chiffres dans le temps » : CA, actions en circulation, dividende + payout, 10 / 20 ans / Max).
  `management` et `ratios_historiques` arrivent par le paquet « complement » (skill prompt-live, étapes 5 ter / 5 quater). Fait pour
  K+S (`management-K+S-2026-11-23.json`). K+S : TradingView mélange 12 mois très positifs et exercice 2025 très négatif (dépréciation).
- **Saison réorganisée + chapitre « Comprendre » (2026-11-24, maquette https://claude.ai/artifact/VS6byzs87Q3VdssjsfVuQN)** :
  page de la saison = les entreprises TOUT EN HAUT, puis « Le grand secteur » aux branches CLIQUABLES (`branchHtml`, `sectorOf` ; la
  branche de la saison ouvre les sous-niches de `dossier.niches_etudiees`, chaque entreprise a un « ＋ » qui l'ajoute à la saison,
  symbole repris des candidates sinon recherche TradingView ; plus de limite de 4 mardis ; `s.branche` force la branche), puis le
  chapitre « Comprendre le secteur » : écrans COMMUNS à toute la saison, lancés en plein écran avant le live de son choix (`openComp`,
  `ui.comp`, ← → / Échap / prompteur `a_dire`). Données = `s.comprendre` (paquet Claude `{"contrat":"wolf-live/1","type":"comprendre",
  branche, titre, sources, ecrans}` importé depuis la page de la saison ; ancien chapitre gardé dans `s.oldComprendre`). Moteur générique
  (`cpBloc`) : blocs texte / chiffre / flux / nutriments / schema (`plante`, `evaporite`) / image / graphe (séries annuelles, base 100,
  marques) / perf (performance 1 an EN DIRECT des entreprises de la saison, scanner TradingView) / signaux (feu vert-orange-rouge, valeur
  relue EN DIRECT par `/api/tv/history` si `sym`, règle `{sens, vert, rouge}`). `**mot**` = en or. Fait pour la chimie agricole
  (8 écrans sourcés : plante, N-P-K, formation de la potasse, azote et gaz, phosphate et bétail, cycle Banque mondiale 2000-2026,
  hauts et bas, signaux maïs CBOT:ZC1! / TTF ICEENDEX:TFM1! / urée CBOT:UFV1!) : paquet dans `Desktop\Wolf Academy\LIVE\Engrais
  mineraux - azote potasse phosphates\comprendre-chimie-agricole-2026-11-24.json`. Pour une autre saison : « prépare le chapitre
  Comprendre de la saison » → Claude cherche, écrit le paquet et l'importe lui-même.
- **Type de valorisation « Trésorerie bitcoin » (2026-12-05)** : `TYPES_VALO.tresorerie_btc` (étape 5) = NAV nette par action (`TDB.navNow(sym)` de js/tableau-de-bord.js, MSTR seulement : BTC × prix du moment + trésorerie − dette − préférentielles ÷ actions de base) × P/NAV (0,9 / 1,15). Saison « Trésoreries Bitcoin » avec Strategy (dossier et complément écrits par Claude, sans ChatGPT : `Desktop\Wolf Academy\LIVE\Tresoreries Bitcoin\Strategy\`). Pour une société sans produit photographiable, les cartes produits sont des fiches graphiques maison (dites comme telles).
  **Écrans bitcoin (2026-12-05, maquette https://claude.ai/artifact/TrRRmHTPjPgHnjeCX27jEG)** : pour une société connue de `TDB.has(sym)` (MSTR), « Rentable et solide ? » devient « Solide face au bitcoin ? » (`btcSolidHtml` : P/NAV, mNAV, levier, BTC où l'actif net vaut 0, années de charges couvertes, BTC Yield, prix de revient vs BTC, prochaine échéance + « qui est payé en premier »), « Ses chiffres dans le temps » = BTC détenus, actions de base, satoshis par action, achats par an (`btcHistoHtml`), et l'étape 5 de type `tresorerie_btc` = actif net par action, prix d'entrée à −10/−15/−20 %, tableau BTC 30-200 k$ × multiple 0,7-2×, chat/loup (pas de 0,05) et objectif x5-x7 (`btcValoHtml`). Tout au prix du BTC du moment (`TDB.navNow` renvoie `c` = `calc()`, `data`, `navAt(P)`). Style plus sobre `.lv-sober` / `.lv-btc-*` (titres 44 px). Saison « Trésoreries Bitcoin » : dossier SAISON écrit par Claude (chaîne de valeur, branches, 6 candidates).
- **Live SOBRE (2026-12-05, demande de l'utilisateur : « trop gros, trop flash », « arrête ces conneries avec le chat, le loup »)** : plus AUCUN loup ni bulle sur les écrans (`bubble()` renvoie '', CSS `#lvStageWrap .lv-wolf{display:none}`), plus de question au public : étape « Devine le chiffre » retirée de `STEPS`, panneau « Le chat note aussi » retiré, « Le pari d'entrée » devient « En un coup d'œil », chat/loup -> Pessimiste/Réaliste (valorisation, verdict « Mon avis »). Bloc CSS « Le Live : version SOBRE » en fin de style.css (titres 44 px, chiffres en Plus Jakarta Sans). Pas de fausse image (cartes « ticker » faites maison) : une carte produit / procédé sans photo n'a plus de cadre vide (classe `noimg`). Chapitre Comprendre « Trésoreries bitcoin » (6 écrans) : `Desktop\Wolf Academy\LIVE\Tresoreries Bitcoin\comprendre-tresoreries-bitcoin-2026-12-05.json`.
- **Écrans plus visuels (2026-12-05, maquettes validées https://claude.ai/artifact/TrRRmHTPjPgHnjeCX27jEG)** : « Pourquoi c'est bas » = tableau 2 × 2
  secteur / propre à la société × ça peut passer / ça peut rester + idées reçues tamponnées FAUX (`pourquoiHtml`) ; « Le fossé » = barres
  `it.fosseChiffres` (paquet complement `fosse_chiffres`) ou preuves + liste des 7 fossés (`fosseHtml`) ; « Ce qui peut la faire remonter » = frise
  (`cataHtml`) ; « Le risque n°1 » = grand encart (thermomètre du bitcoin pour une trésorerie bitcoin) + les autres en petit (`risqueHtml`) ;
  « Qui la dirige » avec `management.votes {capital, votes, texte}` = grande photo + barres capital / votes (`mgmtVotesHtml`) ; « Comment c'est
  fabriqué » d'une trésorerie bitcoin = schéma investisseurs → société → coffre (`btcMachineHtml`, photos = `process.etapes[0..1].f`) ; « Ce qu'elle
  vend » + `produits_file` = ordre de paiement à côté des cartes. **Combien elle vaut (trésorerie bitcoin) = le graphique de l'appli** (demande de
  l'utilisateur) : cours hebdo + 3 lignes et dégradé des scénarios du Tableau de bord MSTR (`TDB.navNow().scen`, `btcScen`), le verdict les reprend ;
  l'ancienne matrice BTC × multiple reste derrière « Tableau bitcoin × multiple » (`ui.btcMx`). Images officielles Strategy (bannières STRC/STRF/
  STRK/STRD/STRE, Nasdaq, Saylor) : `complement-Strategy-2026-12-05-visuel.json`.
- **Loups du live** : un loup par écran (`LOUP_SLOTS`, helper `wolf(rôle)`), fichiers `data/live/loups/<rôle>.png` générés par
  l'utilisateur avec ChatGPT (`docs/prompts-loups-live.md`) et rangés par Claude (« range les loups du live », skill `wolf-live-images`) ;
  fichier absent = repli automatique sur les 4 loups des fiches thèse (`data/live/loup_*.png`).
