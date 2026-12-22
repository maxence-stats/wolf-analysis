# Site public et téléphone

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

### Site public, appli téléphone, Google Sheet (2026-11-11)
- **Démarrage sans Google Sheet** : `loadAllDataFromAppsScript()` ne lit plus que `loadTvAnalyse()` (data/tv-analyse.json, sinon
  data/public/tv-analyse.json). Le Google Sheet (relais Apps Script) ne sert plus QU'À la Macroéconomie et n'est lu qu'à la
  première ouverture d'une page Macro (`ensureMacroData()` dans `switchPage`, avec FRED et les ETF sectoriels). Les onglets
  Sheet « WOLF Portefeuille » et « SYNTHESE PORTEFEUILLE » ne sont plus lus.
- **Onglet Analyse en ligne** : la publication ajoute `data/public/prices/<SYMBOLE>.json` (clôtures hebdo TradingView depuis 2006,
  `tv-data/publish_prices.py`) et `data/public/logos.json` (logos TradingView) ; `loadTvWeeklyPrices()` (app.js) sert le graphique
  boursier (serveur local sur le PC, copie publiée en ligne). Logos ronds : `drawLogoInCircle()` (TradingView = remplit le rond,
  autres = entiers dans le cercle) + règles CSS « LOGOS RONDS » en fin de style.css.
- **Site public** (GitHub Pages) = lecture seule de copies dans `data/public/` (versionnées), faites par le bouton
  « 🌐 Publier en ligne » (`js/publier.js`, serveur v=13 `/api/publish/file` + `/api/publish/go`, qui fait `git commit` +
  `git push` de `data/public` seulement) : Wolf Portfolio SEUL (`MP_UI.publicSnapshot`, jamais PEA/CTO), Atelier (sans
  corbeille) + images citées, Prix par secteur (`js/liste-prix.js`), données Analyse. Sans serveur local, `mes-portefeuilles.js`,
  `atelier.js`, `liste-prix.js` passent en `RO` (lecture seule). Appli installable : `manifest.webmanifest`, `icons/`, pas de
  service worker ; la page se recharge seule si `index.html` annonce une nouvelle version (`js/publier.js` : vérifié à l'ouverture, au retour sur l'appli et toutes les 10 min ; rechargement sur une adresse neuve `?maj=…` car GitHub Pages garde la page 10 min en cache, une seule tentative par version et par 2 min, message « ✔ Appli mise à jour »).

- **Téléphone à jour tout seul (2026-12-02, serveur v=27)** : avant, rien ne partait sans clic sur « 🌐 Publier en ligne ». Maintenant
  `autoPublish()` (js/publier.js) envoie le Wolf Portfolio SEUL (`MP_UI.publicSnapshotQuiet`, fichier relu, jamais PEA/CTO, revérifié par le
  serveur) 15 s après chaque enregistrement (événement `wolf:saved`), à l'ouverture sur le PC s'il a changé, et toutes les 6 h. Cible :
  branche `donnees-publiques` (un seul commit remplacé, `Handle-PublishAuto`, index git temporaire : ni master ni le code touchés). Le site
  en ligne lit `wolfPublicCopy()` (app.js) = la plus récente de cette branche (cache GitHub 5 min) et de `data/public/`, puis relit les cours
  EN DIRECT sur le scanner TradingView (`livePricesRO`, `tvRawSnapshot` quand `TV_ONLINE`), aussi à chaque retour sur l'appli. Prix par
  secteur (`AUTO_PRIX = false`), Atelier et historiques de l'onglet Analyse : toujours au clic. Le correctif a été mis sur master SEUL
  (sans Le Live), puis master fusionné dans la branche de travail pour que « Publier en ligne » continue de passer.

- **Perso et shorts sur le téléphone (2026-12-19, serveur v=28)** : (1) **PEA / CTO / épargne / SCPI** partent vers le téléphone
  CHIFFRÉS (`js/coffre.js` = `WOLF_COFFRE` : AES-GCM 256 bits). **Pas de phrase secrète** (refusée par l'utilisateur : « 4242 et c'est fini ») :
  le PC tire une clé ALÉATOIRE (`newKey`, localStorage `wolfCoffrePc`, `kind:'cle'`, PAS dans `KEYS`) et la donne au téléphone UNE fois par un
  lien `https://maxence-stats.github.io/wolf-analysis/#cle=<id>.<clé>` (après le « # » : jamais envoyé au serveur ; `readLink` la range dans
  `wolfCoffreTel` puis efface le « # », aussi sur `hashchange`). Bouton « 📱 Perso sur le téléphone » de Mes portefeuilles (code Perso requis) :
  lien, « 📋 Copier », « ✉ Par mail », « Nouvelle clé » (l'ancien lien ne sert plus), « Arrêter l'envoi ». Téléphone : carte « Mon patrimoine »
  + verrou, code **4242** (simple cache-écran ; la clé, elle, est impossible à deviner — 4242 seul se casserait en quelques secondes),
  reverrouillé à chaque ouverture, lecture seule, copie déchiffrée en mémoire seulement (`mergePerso`). `autoPublish` envoie `perso.enc.json`
  (`MP_UI.persoSnapshotQuiet` puis `seal`), ou `{off:true}` si désactivé ; le serveur REFUSE tout `perso.enc.json` qui contient autre chose que les champs du coffre.
  (2) **Studio sur téléphone** : le websocket TradingView refuse tout autre site (vérifié) → le PC envoie les clôtures HEBDO ajustées
  d'un univers de titres (`priceUniverse` : Analyse, `data/tv-watchlists.json`, Prix par secteur, Wolf, Studio, Tier list, indices et
  matières premières ; JAMAIS les titres seulement en PEA/CTO), relues en arrière-plan (`/api/publish/autoprices` → processus
  `publish_prices.py --symbols-file --no-logos`, par paquets de 120, toutes les 20 h) dans `publication-auto/prices/`, envoyées sur
  `donnees-publiques` avec `studio.json` (miniatures + programmes) et `stk/<clé>.png` (loups des shorts). `js/telephone.js` répond en
  ligne à `/api/tv/history?…&adj=1` (cours publiés + cours du moment du scanner) et `/api/tv/search` (scanner, actions/ETF/indices).
  Studio en ligne (`PHONE`) : réglages des shorts dans localStorage `wolfStudioTel`, caméra avant, bouton « 📱 Plein écran pour filmer »
  (`enterShoot` : aperçu plein écran, ◀ ⏺ ▶ ✕ et prompteur en surimpression NON filmés ; TRÉPIED : écran gardé allumé (Wake Lock), compte à rebours 3 / 5 / 10 s (`⏱`, localStorage `wolfStudioCd`), télécommande Bluetooth = volume +/−, Entrée, lecture/pause : 1er appui = enregistrer, puis étape suivante ; toucher l'image = étape suivante), à la fin « 📤 Enregistrer / partager »
  (`navigator.share`). Testé le 2026-12-19 (simulation téléphone) : 13 modèles sur 15 OK ; « Fiche thèse » reste PC seulement (aperçus
  non publiés : ils montrent le verdict) — CORRIGÉ le 2026-12-21 (serveur v=29) : `fiches.enc.json` = fiches + 2 aperçus JPEG 720 px, CHIFFRÉS avec la clé du perso (`fichesCopy` dans publier.js, lu par `FICHES_UI.load` hors PC) ; rien ne part sans « 📱 Perso sur le téléphone ». Un titre hors univers n'a pas de cours sur le téléphone (message explicite).
  **Clé du coffre partagée (2026-12-21)** : `wolfCoffrePc` est dans `KEYS` (store `navigateur`), donc commune à tous les navigateurs / profils du PC. Un navigateur SANS clé n'envoie plus rien (avant : il remplaçait perso et fiches du téléphone par une copie vide « arrêtée ») ; seul « Arrêter l'envoi » (`{kind:'stop'}`) retire la copie en ligne. Nouvelle fiche thèse = envoyée seule au prochain passage de l'envoi automatique (≤ 30 min, appli ouverte sur le PC).
