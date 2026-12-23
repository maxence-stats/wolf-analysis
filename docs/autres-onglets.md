# Dividende, alertes, idées, revue de la semaine

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

### Portefeuille dividendes (refait le 2026-12-23)
`#dividendeRoot`, `js/dividendes.js` (`window.DIVIDENDES`), CSS `.dv-*` en fin de cockpit.css, tests `tests/dividendes.test.html`. C'est un ESSAI de
portefeuille : il ne lit jamais les vrais comptes. Demande de l'utilisateur : ajouter depuis le Classement, puis régler les pourcentages, page simple.
- **Ajout** : bouton « + Ajouter au portefeuille » sous chaque carte du Classement (`btnAjout`, `data-clu="ajout"` ; un 2e clic retire), barre collée en bas
  (`DIVIDENDES.barre`) vers « Régler les parts ». Aussi par la recherche TradingView de la page. Clic sur la carte = fiche, comme avant.
- **Parts en %**, jamais en montant. Parts égales tant que rien n'est réglé à la main (`egal`) ; ensuite une nouvelle entreprise prend ce qui reste (10 % au
  plus) sans toucher aux autres. « Parts égales », « Ramener à 100 % », retrait : annulables 15 s.
- **Données** : `dividendPortfolioStore` (app.js), localStorage `wolfAnalysisDividendPortfolio` (dans `KEYS`) : `positions{nom:%}`, `syms{nom:symbole}`, `totalCapital`,
  `sim{A, B, par, tax, but}`, `v: 2`. `data/dividende.json` ne sert que si rien n'est enregistré.
- **Chiffres** : `CLASSEMENT_UNIVERS.lireDividendes` = mêmes rendements et verdicts que le Classement. Sans chiffre : compté à zéro et écrit à l'écran.
- **Simulation (2e version du 2026-12-23)**, demande de l'utilisateur : une vraie situation, entreprise par entreprise, sur SES scénarios réalistes.
  `CLASSEMENT_UNIVERS.realiste(sym, q, fiches)` = Prix par secteur, sinon Valorisation (réglage en cours, sinon objectif enregistré) → `p5`, `cagr`.
  Cours : rejoint `p5` en 5 ans, puis monte de `cagr` par an (multiple stable). Dividende : `cagr` aussi. Sans scénario : cours et dividende stables, et
  c'est écrit ; bouton « Faire ma valorisation ». Taux remplaçables par entreprise dans « Mes scénarios » (`sim.par[symbole] = {p, g}`).
- **Deux périodes** (`sim.A`, `sim.B` = `{n, m, re}`) : durée, versement par mois, « Je réinvestis » ou « Je les prends pour moi ». Départ : 10 ans réinvestis, puis 10
  ans en poche. `sim.tax` = impôt sur les dividendes (0 par défaut, PEA), `sim.but` = objectif en € par mois. Moteur : `simuler`, `objectif`.
  L'année 1 verse le dividende d'aujourd'hui ; versements et dividendes réinvestis achètent au cours de fin d'année, selon les parts.
  À l'écran : par mois la 1re année, au changement de période et à la fin ; barres or (réinvesti) / vertes (en poche) ; bilan mis + réinvesti + cours ;
  tableau année par année. Un cours qui monte ne doit jamais gonfler le dividende (erreur de l'ancien simulateur).

### Onglet Alertes de prix (fait, fonctionnel)
Widget sous le prix actuel de l'onglet Analyse (`#priceAlertWidget`,
`renderPriceAlertWidget()`) pour programmer un ou **plusieurs** seuils par entreprise —
`alertesStore[nom]` est un tableau (`[{id, seuil, direction}, ...]`), pas un objet
unique (ancien format à un seul seuil migré automatiquement au chargement par
`migrateAlertesFormat()`, sans perte). Formulaire inline (pas de `prompt()`, voir
"Pièges techniques" point 7). Direction (`up`/`down`) déduite une fois à la création
selon que le seuil est au-dessus ou en dessous du prix du moment (`addAlerte()`), pour
rester cohérente même si le prix oscille ensuite. Onglet dédié
(`#alertesList`, `renderAlertesTab()`) liste toutes les alertes programmées, mise en
évidence visuelle (bordure/lueur or) si le seuil est atteint. **Pas de notification ni
d'email** (décision explicite avec l'utilisateur : une vraie alerte en arrière-plan
nécessiterait un backend planifié, hors périmètre actuel — voir "Demandé, non
commencé"). Persistance : `localStorage` (`wolfAnalysisAlertes`) + `data/alertes.json` +
bouton Exporter.

### Onglet Idées de développement (fait, fonctionnel)
Bloc-notes à 3 priorités fixes (`IDEES_CATS` : urgent / bientôt / plus_tard), case à
cocher par idée (`item.done`), bouton « + Ajouter » à côté de chaque champ (pas
seulement Entrée — leçon retenue après un retour utilisateur : un champ texte sans
bouton visible n'est pas assez découvrable). Persistance identique aux autres onglets :
`localStorage` (`wolfAnalysisIdees`) + `data/idees.json` + bouton Exporter (JSON, inclut
aussi l'archive sous la clé `archive`) + bouton **Exporter PDF**
(`exportIdeesAsPdf()`).
- **Archivage mensuel automatique** (`checkAndArchiveIdeesIfNewMonth()`, appelé à
  chaque chargement de `loadIdeesBaseline()`) : pas de vrai cron possible sans backend
  (site 100% statique — même limite que les alertes de prix, voir "Onglet Alertes de
  prix"), donc le déclenchement se fait **à l'ouverture du site** : le mois courant
  (`YYYY-MM`) est comparé au dernier mois connu (`localStorage`,
  `wolfAnalysisIdeesLastMonth`) ; si un nouveau mois a commencé et que la liste active
  contient au moins une idée, un instantané daté est ajouté à `ideesArchive`
  (`localStorage` séparé `wolfAnalysisIdeesArchive`, fusionné avec `data/idees.json` au
  chargement via la clé `archive`) — **la liste active n'est jamais vidée**, elle
  continue d'évoluer normalement. Rien n'est archivé au tout premier lancement (pas de
  mois précédent à figer) ni si la liste était vide ce mois-là. Consultation en lecture
  seule via une rangée de pastilles mensuelles sous les 3 colonnes actives
  (`ideesArchiveViewHtml()`), un clic affiche/masque le contenu du mois choisi.

### Onglet Revue de la semaine (fait, fonctionnel)
Fiches de synthèse d'opportunités de sous-valorisation façon revue de presse
financière (entreprise, source/analyste, objectif de cours, 3 points clés sur les
fondamentaux), groupées par semaine (`revueWeekKey()`, numéro de semaine approximatif
— pas besoin de conformité ISO 8601 stricte, juste un regroupement visuel lisible).
Logo résolu automatiquement via `companyLogoUrl()` si l'entreprise saisie correspond à
une entreprise suivie, sinon repli sur une initiale (même pattern que
`portfolioEntityLogo()`/`cerveauEntityCard()`). Formulaire d'ajout inline (nom, source,
objectif, textarea "un point par ligne" limité aux 3 premières lignes non vides) —
pas de `prompt()`, voir "Pièges techniques" point 7. Persistance identique aux autres
onglets : `localStorage` (`wolfAnalysisRevue`) + `data/revue.json` (fusion par `id`,
pas par simple concaténation) + bouton Exporter (JSON).
- **Pas d'automatisation Gemini/RSS côté client** (décision explicite après discussion
  des options avec l'utilisateur) : un vrai scraping+synthèse programmé "chaque
  vendredi soir" nécessiterait un cron, impossible sur un site 100% statique sans
  backend (même limite que les alertes de prix et l'archivage mensuel des idées).
  **Déclenchement manuel en conversation** à la place : l'utilisateur demande "fais la
  revue de la semaine" (ou équivalent) directement à Claude, qui recherche/synthétise
  et met à jour `data/revue.json` (commit + push) — même flux de synchronisation que
  les objectifs de valorisation. L'utilisateur peut aussi ajouter/retirer des fiches
  lui-même directement depuis l'onglet à tout moment, indépendamment de ce flux.
