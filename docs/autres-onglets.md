# Dividende, alertes, idées, revue de la semaine

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

### Onglet Portefeuille Dividende (fait, fonctionnel)
Portefeuille personnel centré dividende, construit exclusivement depuis la liste
"Meilleur rendement du dividende" de l'onglet Classement — bouton `+`
(`classementRowHtml(...,showAddBtn)`, `data-action="dividend-add"`) qui ajoute
l'entreprise à `dividendPortfolioStore.positions[nom]` (montant investi en €, 1000€
par défaut, **saisie en montant, pas en nombre d'actions** — décision explicite de
l'utilisateur). Le bouton devient une coche verte (`.classement-add-btn.active`) une
fois la position ajoutée. Persistance identique aux autres onglets : `localStorage`
(`wolfAnalysisDividendPortfolio`) + socle `data/dividende.json` + bouton Exporter
(JSON). Aucune nouvelle colonne `COL`/nouvel appel réseau : tout dérive de
`rendementDiv`/`cagrDiv5`/`cagrDiv10`/`cagrDiv20`, déjà mappés.
- **Résumé** (`renderDividendPortfolio()`, 4 tuiles) : capital investi total,
  dividendes annuels estimés (`Σ montant × rendementDiv/100`), rendement moyen
  **pondéré par le capital investi** (pas une simple moyenne des rendements), CAGR
  dividende moyen à 10 ans pondéré de la même façon (fenêtre 10 ans choisie comme la
  plus représentative, cohérente avec le reste du site).
- **Calculateur d'objectif** (`#dividendeGoalInput`/`#dividendeGoalResult`) :
  `montant nécessaire = objectif € / (rendement moyen pondéré / 100)`, recalcul en
  direct (`input` event), en gardant la répartition actuelle du portefeuille comme
  hypothèse (pas de proposition de nouvelle répartition).
- **Graphique de projection** (`chartDividendeProjection`, Chart.js) : dividende
  annuel total composé sur 10 ans au CAGR moyen pondéré (`montant × (1+cagr)^n`) — une
  seule courbe, pas de scénarios multiples (contrairement à l'onglet Valorisation).
- **Liste des positions** (`#dividendeList`) : logo, montant investi (`<input
  type=number>`, `change` → recalcul immédiat de tout le module), poids dans le
  portefeuille, rendement, dividende annuel, CAGR 5/10/20 ans, bouton de retrait
  (`✕`, `dividende-remove`).
- **Rafraîchissement** : `renderDividendPortfolio()` est appelé à la fois au
  chargement initial des données (`handleCsvRows()`, comme `renderClassement()`/
  `renderWatchlist()`) et immédiatement après un ajout depuis le Classement — les
  deux sont nécessaires : sans le premier, la page reste vide tant qu'aucune
  interaction n'a eu lieu après le chargement (les positions dépendent de
  `companies`, peuplé de façon asynchrone) ; sans le second, ajouter une position
  depuis le Classement ne se reflète pas tant qu'on n'a pas changé de page et qu'un
  autre événement n'a pas redéclenché un rendu.

### Portefeuille Dividende — simulateur de croissance (fait)
Remplace l'ancien graphique de projection fixe (10 ans, capital = somme des positions
réelles) par un simulateur interactif : capital de départ, versement mensuel, rendement
moyen et croissance du dividende sont 4 champs éditables (`#dividendeSimCapital/
-Monthly/-Yield/-Cagr`), pré-remplis une seule fois depuis les positions réelles puis
laissés libres (`dividendSimTouched`, évite qu'un re-rendu du portefeuille n'écrase une
saisie utilisateur). Horizon 5/10/15/20 ans (`dividendSimHorizon`). Modèle
(`computeDividendSimSeries()`) : `capital(t) = capital0 + versementMensuel×12×t`
(accumulation simple, aucune hypothèse de plus-value boursière) ; `dividende(t) =
capital(t) × rendement% × (1+croissance%)^t`. Mise en page 2 colonnes
(`.dividende-main-row` : positions à gauche, simulateur à droite — demande explicite),
zoom dédié (`openDividendeSimZoom()`/`#dividendeSimZoomModal`, même pattern de
déplacement de nœud DOM que `openScenarioZoom()`) affichant les mêmes contrôles +
résultats (montant investi/dividendes/croissance à l'horizon choisi) en plein écran.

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
