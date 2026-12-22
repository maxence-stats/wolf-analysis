# Pièges techniques déjà rencontrés

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Les pièges 3, 8, 9, 10, 11 et 14 viennent du Google Sheet, de Yahoo ou du widget TradingView, tous abandonnés : garder la leçon, pas la source.

## Pièges techniques déjà rencontrés (ne pas reproduire)

1. **Chart.js chargé statiquement dans `<head>` = point de défaillance unique.**
   Un bloqueur de pub/extension navigateur peut bloquer `cdnjs.cloudflare.com`, et si
   `Chart.defaults...` s'exécute en top-level avant que la lib soit chargée, ça plante
   silencieusement TOUT le script (y compris le chargement des données), sans aucune
   erreur visible → écran de chargement infini. Fix en place : `ensureChartJs()` charge
   dynamiquement Chart.js avec repli sur 3 CDN, et `loadData()` n'est appelé qu'après
   confirmation du chargement.
2. **`file://` vs requêtes réseau.** Ouvrir le fichier en local (double-clic) restreint
   fortement `fetch()` cross-origin dans Chrome (peut hang indéfiniment sans jamais
   résoudre/rejeter, y compris avec `AbortController`). D'où la double méthode ci-dessus.
   Une fois le site vraiment hébergé (http/https), `fetch()` seul suffira, mais garder le
   repli gviz ne coûte rien et sécurise les tests locaux.
3. **Cours de bourse via fetch Yahoo Finance/Stooq.** Solution active (voir "Cours de
   bourse" plus bas) — a brièvement été remplacée par un widget TradingView, revenue en
   arrière suite à une limitation de données bloquante (voir point 8). **Yahoo Finance
   sous-échantillonne silencieusement `range=max`** — même avec `interval=1d`, l'API
   renvoie sans prévenir des points mensuels sur un très long historique. Fix en place :
   timestamps explicites `period1`/`period2` (jamais `range=`) + rééchantillonnage manuel
   côté client (`resampleWeekly()`).
4. **Cache navigateur agressif sur `<script src="js/app.js">`/`<link href="css/style.css">`.**
   Le navigateur de l'utilisateur (pas seulement en `file://` — vu aussi sur un vrai
   hébergement/serveur) peut continuer à servir une version en cache de `app.js`/
   `style.css` après une mise à jour, même après un rechargement normal (F5, re-navigation,
   nouvel onglet) — seul un hard refresh (Ctrl+Shift+R) ou un `fetch()` direct de l'URL
   renvoie le contenu à jour. Symptôme trompeur : l'utilisateur rapporte qu'une fonctionnalité
   "ne marche pas"/"n'est pas à jour" alors que le code est correct et fonctionne dans un
   test frais — vécu à répétition (Classement vide, Comparaison muette, Analyse encore sur
   Sheet, Documents financiers manquants, toggle bougie/courbe absent : les 5 étaient déjà
   corrigés, juste jamais vus par l'utilisateur à cause du cache). **Fix permanent en place,
   ne pas revenir à un cache-bust temporaire retiré avant commit** : `index.html` référence
   `js/app.js?v=AAAAMMJJx` et `css/style.css?v=AAAAMMJJx` avec une chaîne de version
   littérale. **Règle impérative : à CHAQUE commit qui touche `js/app.js` OU
   `css/style.css`, incrémenter cette chaîne de version dans `index.html` (les deux tags)**
   — sinon le fix ne sert à rien, le navigateur continuera de recycler l'ancienne URL. Le
   serveur de test local (`.claude/static-server.ps1`) envoie aussi `Cache-Control:
   no-cache, no-store, must-revalidate` sur toute réponse, en complément (n'aide que les
   tests via ce serveur, pas l'hébergement réel de l'utilisateur — d'où le paramètre `?v=`
   qui, lui, fonctionne partout).
5. **Cascade CSS et ordre des règles.** Une classe utilitaire réutilisant un sélecteur
   générique déjà stylé plus loin dans le fichier (ex. `.objectifs-export` combinée à
   `.zoom-btn`, qui fixe `width:26px` bien après dans `style.css`) peut se faire écraser
   silencieusement : à spécificité égale, c'est la règle déclarée en dernier dans le
   fichier qui gagne, pas l'ordre des classes dans l'attribut `class`. Vu en pratique sur
   le bouton « Exporter » de l'onglet Valorisation (resté coincé à 26px de large). Fix :
   composer un sélecteur plus spécifique (`.objectifs-actions .objectifs-export`) plutôt
   que de compter sur l'ordre d'apparition dans le fichier.
6. **Accentuation incohérente dans les colonnes texte du Sheet.** La colonne `secteur`
   est saisie à la main, donc pas garantie cohérente : "Materiaux" (Air Liquide) vs
   "Matériaux" (Verallia) selon la ligne, alors que c'est censé être le même secteur.
   `normalizeSector()` comparait des mots-clés sans accent contre du texte parfois
   accentué → certaines entreprises finissaient dans "Autre / non classé" au lieu de leur
   vrai secteur. Fix : `stripAccents()` (normalisation Unicode NFD + suppression des
   diacritiques) appliquée des deux côtés de la comparaison avant `includes()`. **Tout
   nouveau matching de texte libre venant du Sheet devrait passer par `stripAccents()`**
   plutôt que supposer une saisie homogène.
7. **`window.prompt()`/`confirm()` ne sont pas fiables pour un flux critique.** Dans
   certains contextes navigateur (fenêtres sans chrome, PWA, extensions de sécurité,
   environnements automatisés/CDP), `prompt()` **lève une exception** au lieu de
   retourner `null` — un clic qui l'appelle plante silencieusement (rien ne se passe côté
   utilisateur, aucune erreur visible sans ouvrir la console). Vu sur le bouton
   « + Nouvelle chaîne de valeur » du Cerveau numérique (deux `prompt()` en cascade) :
   l'utilisateur ne pouvait ni créer de chaîne ni, par conséquent, progresser dans la
   navigation. **Ne plus utiliser `prompt()`/`confirm()` pour des flux applicatifs** —
   préférer un petit formulaire en ligne ou une modale custom (voir `cerveauNewChain`
   dans `app.js` pour le pattern retenu : formulaire inline avec boutons Créer/Annuler).
8. *(historique, essai abandonné)* **Le widget TradingView "Advanced Chart" (embed
   public/anonyme) ne dessert pas les données Euronext Paris**, même pour des symboles
   pourtant valides et retrouvés par sa propre recherche de symbole (`EURONEXT:TTE`,
   `EURONEXT:AI` confirmés inexistants pour le widget alors qu'ils existent bien sur
   tradingview.com et dans sa recherche interne). Message renvoyé par le widget :
   *« Ce symbole n'existe pas »* + notification *« Symbole disponible uniquement sur
   TradingView »* — un message de restriction de licence de données, pas une erreur de
   mapping. Confirmé **indépendamment de l'hébergement** (reproduit à la fois en `file://`
   et servi en HTTP réel sur `localhost`, donc pas lié au problème `page-uri`/référent).
   `NASDAQ:MSFT` fonctionne sans erreur dans le même widget — la restriction semble
   spécifique aux bourses non-américaines. **Un compte TradingView (même Pro) ne change
   rien** : ce widget d'embed n'a aucun mécanisme d'authentification dans sa configuration
   (pas de champ identifiants) et ne partage pas la session du site principal
   tradingview.com — impossible à résoudre côté utilisateur. Comme la majorité du
   portefeuille est européenne, **décision prise avec l'utilisateur : retour au fetch
   Yahoo Finance/Stooq** (point 3 ci-dessus), qui couvre toutes les bourses du
   portefeuille. Ne pas réintroduire le widget TradingView pour le cours de bourse
   principal sans un moyen de contourner cette limitation de données.
9. **Deux chargements gviz simultanés se marchent dessus.** L'API Google Visualization
   utilise par défaut un point d'entrée global unique (`google.visualization.Query.
   setResponse`) — si un deuxième `<script>` gviz (ex. Portfolio) réassigne ce handler
   pendant qu'un premier chargement (ex. données principales) est encore en vol, la
   réponse du premier finit traitée par le mauvais code (constaté : données du
   portefeuille polluées par celles de "DATA BASE 20 ans"). Fix : passer un
   `responseHandler` dédié dans l'URL (`tqx=out:json;responseHandler:NOM_FONCTION`)
   pour chaque source gviz supplémentaire, jamais réutiliser le handler par défaut
   dès qu'il y a plus d'une source de données gviz sur la page.
10. **Ne jamais coder en dur un numéro de ligne pour parser un onglet Google Sheet en
    mise en page "tableau de bord"** (plusieurs blocs de données avec leurs propres
    lignes de titre/espacement, contrairement à une simple table plate comme
    "DATA BASE 20 ans"). Vu sur l'onglet "Wolf portefeuille" (voir "Onglet
    Portfolio") : le bloc actifs, le bloc résumé et le bloc mensuel partagent la même
    ligne d'en-tête mais démarrent leurs données à des lignes différentes — et **CSV
    et gviz ne renvoient même pas les mêmes lignes vides pour le même fichier** (gviz
    compresse certains blancs, CSV les garde). Un index codé en dur (`i === 1`, etc.)
    peut sembler fonctionner sur un premier test puis renvoyer n'importe quoi en
    pratique. Toujours parser par **reconnaissance de contenu** (ignorer les libellés
    d'en-tête connus, chercher la première valeur qui parse comme un nombre) plutôt
    que par position.
11. **Ne jamais faire confiance à une description verbale de la mise en page d'un
    Sheet — toujours lire le CSV publié directement avant d'écrire le parsing.**
    L'utilisateur avait décrit l'onglet historique de prix comme « colonne A = toutes
    les dates, colonnes B/D/F/H = clôtures ». En lisant le CSV réel (`curl` sur l'URL
    publiée), la structure était différente : chaque entreprise a sa **propre** paire
    [colonne date, colonne clôture], sans axe de dates partagé — les historiques
    démarrent à des dates différentes selon l'entreprise (Ferrari en 2016, TotalEnergies
    en 2006), donc utiliser la colonne A comme axe commun aurait décalé les prix des
    entreprises à historique plus court de plusieurs années. Coder le parsing sur la
    description verbale sans vérifier aurait produit des graphiques silencieusement
    faux (pas d'erreur, juste des données mal alignées) — un bug bien plus difficile à
    repérer qu'un crash. Vérifier la structure réelle avant d'écrire le code de
    parsing est plus rapide que de découvrir le problème après coup.
12. **`destroyCharts()` vide `chartInstances` en bloc (`chartInstances = {}`), donc
    l'ordre d'appel compte pour tout graphique créé de façon synchrone.** Avant
    l'ajout de la source de prix Sheet (synchrone), `loadStockChart()` était toujours
    asynchrone (attente d'un fetch Yahoo/Stooq) et se terminait donc forcément
    **après** `destroyCharts()` dans `renderCompany()` — l'ordre d'appel dans le code
    source n'avait jamais d'importance en pratique. Rendre le chemin Sheet synchrone
    (pas d'attente réseau) a révélé le bug : le graphique boursier se créait, puis
    `destroyCharts()` (appelé juste après dans `renderCompany()`) l'effaçait
    silencieusement sans rien recréer à la place — `stockFull` restait correctement
    peuplé, mais `chartInstances.stock` disparaissait. Fix : `loadStockChart()` est
    maintenant appelé **après** `destroyCharts()` dans `renderCompany()`. Piège à
    surveiller pour tout futur chemin de chargement qui deviendrait synchrone.
13. **Un `<canvas>` Chart.js qui a dessiné une image cross-origin sans `crossOrigin`
    devient "tainté" : `canvas.toDataURL()` lève `SecurityError`, capture impossible.**
    Rencontré en implémentant l'export PDF du donut Portfolio : ses logos de position
    sont dessinés volontairement **sans** `crossOrigin='anonymous'` (voir point sur
    `portfolioImageCache` plus bas — l'exiger casserait le chargement de tout logo dont
    l'hébergeur ne renvoie pas d'en-tête CORS, ex. Air Liquide), ce qui rend ce canvas
    précis illisible en pixels. Pas de contournement possible sur ce canvas-là sans
    réintroduire le bug Air Liquide. Fix : pour l'export PDF uniquement,
    `buildPortfolioExportChartImg()` reconstruit un graphique **jetable hors-écran**,
    sans les logos de POSITION custom (juste les segments + légende Chart.js standard)
    — mais **avec le logo Wolf au centre** : contrairement aux logos de position
    (CORS non garanti selon l'hébergeur de chaque entreprise), le logo Wolf est
    hébergé sur postimg.cc qui envoie bien `Access-Control-Allow-Origin` (vérifié),
    donc le charger avec `crossOrigin='anonymous'` sur CE canvas jetable ne le tainte
    pas. Le donut affiché à l'écran n'est pas touché. Les 3 graphiques camembert de
    l'Analyse développée n'ont pas ce problème (aucune image externe dessinée dessus),
    `chartCanvasToImgHtml()` marche directement sur leur canvas réel.
14. **Toujours lire le CSV réel d'un nouvel onglet Sheet colonne par colonne avant de
    coder le mapping — même quand l'utilisateur donne des lettres de colonne précises.**
    Pour le graphique "Cycle de Marché", l'utilisateur avait indiqué la colonne K pour
    le ratio Technologie ; en inspectant le CSV réel, K contenait en fait `XLK/100`
    (le prix brut de l'ETF, pas un ratio) — la vraie colonne "vs S&P 500" nommée
    `Technologie` était O, exactement le même schéma que les colonnes Santé/Finance/
    Industrie que l'utilisateur avait lui-même correctement identifiées par leur nom de
    secteur (pas par calcul). Confirmé en comparant les valeurs (`O ≈ K/N` sur
    plusieurs lignes). Un mapping non vérifié aurait donné un graphique silencieusement
    faux (pas d'erreur, juste une mauvaise colonne) — même famille de piège que le
    point 11, mais ici l'erreur venait de la dictée de l'utilisateur, pas d'une
    supposition de Claude : vérifier reste la bonne pratique par défaut, quelle que
    soit la source de l'information sur la structure d'un Sheet.

15. **Démarrage lent (corrigé le 2026-11-15) : ne jamais dessiner un onglet caché au démarrage.** Le serveur local
    (`static-server.ps1`) traite UNE demande à la fois (`GetContext()` en boucle) : chaque appel TradingView (snapshot,
    `tv_history.py`) met en file tout le reste, même `app.js`. Et des `<img>` dans un onglet `display:none` sont quand même
    téléchargées : l'onglet Filtres sans filtre affichait les ~2 600 logos de l'univers TradingView à chaque démarrage
    (mesuré : 2 797 images, 183+ requêtes TradingView en 15 s ; après : 15 images, 2 requêtes, tableau de bord 0,9 s au lieu
    de 1,6 s). En place : `deferIfHidden(elId, fn)` en tête de `renderScreenerGrid / renderSectorView / renderTierList /
    renderWatchlist / renderClassement` (rendu fait par `switchPage` à l'ouverture) ; univers TradingView chargé 1,5 s APRÈS
    le premier affichage ; plus de relecture de toutes les fiches à la demande au démarrage ; `loadTvWeeklyPrices` mémorisé
    10 min. **Tout nouvel onglet lourd doit utiliser `deferIfHidden`.** EXCEPTION voulue par l'utilisateur : **Mes portefeuilles
    est préchargé** 0,8 s après le premier affichage (`MP_UI.preload()` : fichier + cours de tous les titres, une seule lecture
    en vol partagée avec `onShow`) — mesuré : onglet affiché en 0,02 s au lieu de ~8 s (cours après ~14 s) auparavant.
