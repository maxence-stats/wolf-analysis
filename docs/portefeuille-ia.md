# Portefeuille IA

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout. Plus aucun FMP : `/api/ia/refresh` renvoie 410 et les cours viennent de TradingView (`docs/donnees-tradingview.md`).

### Onglet Portefeuille IA (fait, 2026-09-19)
Sous-onglet de « 💼 Portefeuille » : 4 portefeuilles simulés (ChatGPT, Claude, Gemini, Grok, logos
dans `data/ai-logos/`), 10 000 € chacun, l'utilisateur y enregistre à la main les achats/ventes que
chaque IA propose (routine hebdo, ~100 €), n'importe quelle entreprise des ~2 300 de la base FMP.
Tout est valorisé en EUROS, dividendes crédités au cash, comparaison des 4 IA + S&P 500 converti en €.
Code : `js/portefeuille-ia.js` (chargé après `app.js`, expose `window.IA_ENGINE` = moteur pur testable,
`window.IA_UI`), CSS préfixé `.ia-` en fin de `style.css`, page `#pagePortefeuilleIA`.

- **Source de vérité = un FICHIER** `data/portefeuille-ia/portefeuilles.json`, écrit par le serveur
  local (`POST /api/ia/save` dans `.claude/static-server.ps1`) — **jamais localStorage/IndexedDB**
  (cloisonnés par origine/port : c'est l'incident VINCI). **Anti-perte** : le serveur refuse toute
  sauvegarde qui ferait disparaître un `id` d'opération SAUF si le client le déclare dans `deleted:[ids]`
  (suppression voulue par l'utilisateur, « 🗑 Supprimer » en 2 clics) ; toute suppression force une copie
  datée dans `backups/`. Un onglet périmé ou un bug ne peut donc pas effacer d'opérations. Suppression
  refusée côté client si d'autres opérations en dépendent (ex. vente ultérieure).
  Contrôle de concurrence par `revision`/`baseRevision` (409 si un autre onglet a écrit), écriture
  atomique, copie datée dans `backups/` (1 / 10 min, 300 conservées). Si le serveur est injoignable
  (page ouverte en `file://`, ancien serveur non redémarré) : bandeau rouge et achats/ventes/
  actualisation désactivés — jamais de données seulement en mémoire. **Après toute modif de
  `static-server.ps1`, l'utilisateur doit fermer le serveur et relancer le raccourci** (il tourne
  en fenêtre cachée avec l'ancien script tant qu'il n'est pas redémarré).
- **Endpoints** (`Test-WriteGuards` : POST, `Content-Type: application/json`, en-tête `X-Wolf-IA: 1`,
  `Origin` = `http://localhost:<port>`, corps ≤ 2 Mo, UTF-8 strict) : `GET /api/ia/ping`,
  `POST /api/ia/save`, `POST /api/ia/refresh` (lance `fmp-database/refresh_portfolio_ia.py`, progression
  dans `refresh-status.json`, 409 si déjà en cours, 429 si fini depuis < 60 s). Le GET est durci
  (chemin canonique sous la racine, `.git`/`fmp-database/data`/`.sqlite`/`.env` refusés) et
  `/data/portefeuille-ia/*` est TOUJOURS servi depuis le dossier de l'instance (`-IaDir`).
  **Tests : instance jetable `powershell -File .claude/static-server.ps1 -Port <libre> -IaDir <dossier
  temporaire>`** (n'écrit pas `server-port.txt`), données synthétiques, jamais le vrai dossier.
- **Modèle** : `{version:1, revision, config:{capitalInitial, montantHebdo, dateDepart, strategie},
  portfolios:{chatgpt|claude|gemini|grok:{label, modele, trades:[{id,type:'BUY'|'SELL',date,symbol,nom,
  eur,qty,px,ccy,fx,source:'live'|'cloture'|'manuel',note,fee?,createdAt,void?,all?}]}}}`. Type
  `DIV` (dividende saisi à la main) : `{id,type:'DIV',date,symbol,nom,qty,perShare,ccy,fx,eur,refEx?,note}`.
  **Frais** (`fee`, € par opération, défaut = `config.fraisFixes` + `config.fraisPct` % du montant,
  modifiable dans le formulaire) : achat = débité EN PLUS du montant et inclus dans le prix de revient ;
  vente = déduit du produit. `eur` est
  autoritaire ; `qty = eur·fx/px` (6 décimales) ; `px` en devise de BASE (livres, pas pence) ; `fx` =
  unités de `ccy` pour 1 €. `all:true` = vente de toute la position (pas de reliquat d'arrondi).
  **Les dividendes ne sont PAS stockés** : dérivés à chaque calcul du calendrier FMP (quantité
  détenue à la clôture de la veille de l'ex-date, change à la date de paiement ; écart > 25 % du
  cours = ignoré et listé « à vérifier »).
- **Conventions de données (vérifiées, ne pas régresser)** : `data/prices-*.json` = cours ajustés des
  SPLITS mais pas des dividendes, en devise de cotation native (pence pour `.L`) → les quantités sont
  ramenées en « actions courantes » (× splits POSTÉRIEURS à l'opération) ; un cours FMP passé saisi
  dans un achat est reconverti en unités de l'époque (`× splitFactorAfter`). **La devise de cotation
  vient de `profile.currency` (`data/symbols-meta.json`, champs `c` base + `d` diviseur de sous-unité),
  JAMAIS du suffixe du ticker** (CPG.L, J36.SI, KAP.IL cotent en USD) **ni de `documents-*.json`**
  (devise de reporting). Change = `data/fx-{CCY}.json` (unités de CCY pour 1 €).
- **Données dérivées de FMP, git-ignorées** (CGU, dépôt public) : `data/symbols-meta.json`,
  `data/events-*.json` (dividendes + splits), `data/fx-*.json`, `data/bench-sp500.json`, générées par
  `fmp-database/export_symbols_meta.py`, `export_events.py --batch`, `export_fx.py`,
  `export_benchmarks.py`. Le bouton « Actualiser les données » ne rafraîchit que les titres détenus
  (`refresh_portfolio_ia.py`, met à jour la BASE SQLite puis ré-exporte les JSON, jamais l'inverse,
  comme `refresh_prices_only.py` ; une réponse FMP vide/en erreur ne remplace rien). Nécessite
  `FMP_API_KEY` visible par le serveur. `portefeuilles.json` et `data/ai-logos/` sont, eux, versionnés
  (journal d'opérations : visible publiquement si commité — à ignorer dans `.gitignore` sinon).
- **Cours en direct** : Yahoo via les relais CORS (`fetchWithRetry`), lit `meta.regularMarketPrice/
  currency/regularMarketTime` ; attente max 8 s puis repli sur la dernière clôture du fichier
  (badge « clôture du JJ/MM ») puis saisie manuelle. Un cours live à plus de 40 % de la dernière
  clôture (split probable) est ignoré avec avertissement. Change live `EUR{CCY}=X`, repli fichier.
- **Hypothèses de calcul** : 0 frais, dividendes bruts (pas de retenue à la source), actions
  fractionnaires, pas de versement après le départ, cash jamais négatif (validé chronologiquement
  avant chaque enregistrement, y compris pour une annulation).
- **SIMPLICITÉ (décision de l'utilisateur, ne pas re-complexifier) : AUCUN dividende.** Ni pour les IA
  ni pour le S&P 500 (indice de cours distribuant `^GSPC`, `data/bench-sp500.json`). `config.dividendes`
  est FORCÉ à `false` au chargement (`iaLoad`) : le moteur ignore le calendrier FMP et les entrées `DIV`
  (code dormant conservé : `makeDiv`, `pendingDividends`, mode `auto`/`manuel` — l'utilisateur a jugé la
  saisie manuelle pénible et le calcul automatique risqué). Les dividendes font sous-estimer les
  performances (surtout banques/valeurs à rendement) mais la comparaison reste équitable. Un ancien
  `bench-sp500tr.json` (^SP500TR) est exporté mais non utilisé.
- **5e PORTEFEUILLE « S&P 500 » (clé `sp500`, `SP_KEY`)** : un VRAI portefeuille alimenté à la main, comme
  les 4 IA (mêmes formulaires, frais, modifier/supprimer, performance sur l'argent investi), sur un ETF
  DISTRIBUANT (`SPY`, `SP_SYMBOL`, données ajoutées par `fmp-database/add_ia_symbol.py SPY`) : les
  dividendes ne sont pas comptés. Bouton « + Verser 1 000 € (SPY) » (`config.sp500Mensuel`, défaut 1 000 ;
  l'ancien défaut 100 est corrigé en mémoire au chargement) ; pastille « ✔/✖ S&P 500 (ce mois-ci) » dans le
  comparatif. Remplace l'ancien S&P « calculé » (`sp500Dca`, code dormant). Tant qu'il n'a rien investi, la
  courbe montre l'indice `^GSPC` en repère. Le fichier peut n'avoir que 4 portefeuilles (le 5e est créé en
  mémoire, écrit au premier enregistrement) : le serveur EXIGE les 4 IA et ACCEPTE `sp500` en plus
  (`$iaRequiredKeys`/`$iaAllowedKeys`, ping v=5). Pour ajouter un autre ETF au sélecteur : `python
  add_ia_symbol.py SYMBOLE` (profil + cours + dividendes + splits + `symbols-meta.json`).
- **Enregistrer les 4 achats d'un COUP, sans les saisir d'un coup** (décision de l'utilisateur : un formulaire
  unique à 4 lignes a été REFUSÉ) : chaque IA se remplit dans SON onglet comme d'habitude ; le bouton « Mettre
  de côté » (à côté de « Enregistrer l'achat ») valide l'achat sans l'écrire (`submitForm(true)`, un brouillon
  par portefeuille dans `ui.drafts`, gardé en localStorage `wolfIaAchatsEnAttente` = simple confort,
  PAS dans le fichier de données) ; une barre « 📥 N achats en attente » (`draftsBarHtml`) propose
  « Enregistrer les N achats d'un coup » (`commitDrafts`) = UN `iaSave`, TOUT OU RIEN (chaque portefeuille
  validé avant toute écriture). « ✕ » retire un brouillon.
- **Origine des courbes = lundi de la semaine de la PREMIÈRE transaction** (les 5 portefeuilles), ou lundi
  de la semaine en cours sans transaction (JAMAIS un « aperçu » sur des mois passés : jugé faux).
- **(ANCIEN, remplacé le 2026-12-23, voir « CALCUL ACTUEL ») PERFORMANCE = SUR L'ARGENT INVESTI, JAMAIS SUR LA RÉSERVE DE CASH** (décision de l'utilisateur : sur
  12 000 € de réserve, un achat de 100 € donnait des pourcentages absurdes). `config.capitalInitial`
  (défaut 12 000 €) n'est qu'une RÉSERVE qui finance les achats (éditable à tout moment). Formule :
  `perfInv = (valeur des positions + produit net des ventes − argent investi cumulé) / argent investi
  cumulé`, frais inclus (`computeMetrics`: `investedTotal`, `proceeds`, `gainInv`, `perfInv`). Courbes =
  cette même performance cumulée en % (`buildSeries` renvoie aussi `.pos/.inv/.proc`), classement trié
  dessus. S&P de référence : même formule (`sp500Dca` : `pos`/`contrib`, MÊMES frais que les IA,
  `config.sp500Mensuel` défaut 1 000 €/mois = budget mensuel de l'utilisateur, plafonné par la réserve).
  Défauts pour une NOUVELLE installation : réserve 12 000 €, frais 1 % (`fraisPct`), S&P 1 000 €/mois ;
  un fichier existant garde ses propres valeurs (réglages ⚙, jamais modifiés d'office : les données de
  l'utilisateur ne sont pas réécrites par une mise à jour).
- **CALCUL ACTUEL (2026-12-23) : performance = gain ÷ capital de départ** (`config.capitalInitial`, 10 000 € par IA, jamais complété : choix de l'utilisateur).
  Remplace « sur l'argent investi, jamais sur la réserve » décrit ci-dessus : ce pourcentage-là baissait à chaque achat. Vaut pour `metrics.perf`, les
  courbes, le classement, la miniature et l'image. Un TWR ajouté le même jour a été retiré. Contrôle : ChatGPT 417 € = +4,17 %, S&P 500 +1,31 %.
- **Miniature YouTube** (bouton « 🖼 Miniature YouTube », `buildThumbnail(dark)`/`exportThumbnail()`) : visuel COMPACT
  2000x1200 à poser dans un COIN d'une miniature (décision de l'utilisateur : il ne prend pas toute la place) — une seule
  courbe (4 IA, pas de S&P), sans axes ni date ni tableau, courbes épaisses + gros logos + gros pourcentages lisibles réduits.
  PNG à fond transparent (aperçu sur damier) ou panneau sombre arrondi. Même plage que le Comparatif.
- **Frais** : voir modèle ; un achat démarre à -frais € de P&L (attendu : un frais de 1,70 € avait été
  pris pour un bug « perdu 1,70 € dès l'achat »).
- **Modifier / supprimer** : « ✏ Modifier » sur un ACHAT (formulaire prérempli, même `id`, même `createdAt`,
  validé sur tout le journal ; les ventes ne se modifient pas : supprimer puis refaire), « 🗑 Supprimer »
  en 2 clics (voir anti-perte).
- **Sauvegardes (l'utilisateur exige zéro perte, y compris lors des mises à jour de l'appli)** :
  1) fichier principal `data/portefeuille-ia/portefeuilles.json` ; 2) copies datées `backups/` (≤ 1/10 min,
  300 conservées, TOUJOURS une avant suppression) ; 3) copie HORS projet `Documents\Wolf Analysis -
  sauvegardes\portefeuille-ia\` (`portefeuilles-derniere.json` à chaque enregistrement + une par jour,
  300 jours) écrite par le serveur (paramètre `-ExtBackupDir` pour tester) ; 4) bouton « 💾 Sauvegarde »
  de l'onglet (chemins + téléchargement d'une copie .json). **Règle absolue pour Claude : ne jamais
  écrire, écraser, supprimer ni `git checkout/clean/stash` dans `data/portefeuille-ia/` ; tests
  uniquement sur copie dans un dossier jetable (`-IaDir`).**
- **Prix d'un achat « aujourd'hui »** : direct via le serveur ; si indisponible et dernière clôture du
  fichier FMP > 4 jours, le prix N'EST PAS prérempli (saisie obligatoire) — un prix périmé faisait
  afficher -10 % sur un achat neuf (constaté). Jamais de repli silencieux sur un vieux cours.
- **Pertinence par achat** (`analyzePurchases`) : chaque achat valorisé « comme s'il était détenu »
  au cours actuel (hors dividendes), écart avec le même montant placé dans l'indice le même jour
  (« pt / achat vs S&P »), performance moyenne / pondérée / médiane, achats gagnants, durée de
  détention, lignes rachetées. « + Renforcer » sur une ligne = nouvel achat séparé (deux
  transactions dans l'historique, deux lots dans l'analyse). Suppression = « 🗑 Supprimer » en 2 clics
  (définitive, sauvegardée dans backups/). Les anciennes opérations `void:true` restent lisibles.
- **Cours en direct** : `GET /api/ia/quote?symbol=` (le serveur interroge Yahoo lui-même, ~100-400 ms,
  symbole validé par regex) ; repli sur les relais CORS gratuits du navigateur. Les fichiers
  `prices-*.json` datent de la dernière ingestion FMP (souvent 1 à 2 semaines) : après un achat sur
  un titre dont la dernière clôture a plus de 5 jours, l'actualisation des titres détenus est
  lancée automatiquement. `GET /api/ia/ping` renvoie `v` (version du serveur) : le lanceur
  `Lancer Wolf Analysis.bat` compare et REMPLACE un serveur périmé (sinon il ne relançait rien
  quand le port répondait déjà). **Incrémenter `v` (ping + `v.:N` dans le .bat) à chaque changement du serveur** (v=5 : portefeuille sp500 facultatif). v=8 (2026-11-08) : /api/store/*, /api/tv/history.
- Le moteur a été vérifié à la main sur cas synthétiques (100 € d'une action à 200 $ à 1,10 → 0,55 ;
  GBp ÷ 100 ; split 10:1 après achat ; dividende ex-date/veille/change de paiement ; achat le jour de
  l'ex-date sans dividende ; vente partielle PRU inchangé ; vente totale après split ; cash
  insuffisant ; annulation refusée si une vente en dépend). À rejouer si le moteur change
  (`window.IA_ENGINE.replay/valueNow/buildSeries`, sans DOM).
- **Logos des entreprises détenues (2026-12-22)** : ligne `.ia-held` sous chaque IA du Comparatif, de la plus grosse position à la plus petite.
