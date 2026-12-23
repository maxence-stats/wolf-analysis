/* ================================================================================================
   ATELIER D'ANALYSES — espace de recherche en CARTES (refonte du 2026-11-11, remplace la carte mentale)
   ------------------------------------------------------------------------------------------------
   Un DOSSIER (entreprise, chaîne de valeur, carte libre) = des SECTIONS (Présentation, Business model, Analyse
   financière…) qui contiennent chacune une grille de CARTES. Trois formats : carré (s), vertical (v), horizontal (h),
   plus « replié » (une ligne). Deux vues du même dossier : GRILLE (sections les unes sous les autres) et ORGANIGRAMME
   (le logo au centre, les sections en pieuvre ; un clic sur une section fait sortir ses cartes en éventail, un autre
   les rabat). Bouton AGRANDIR sur chaque carte : elle grandit depuis sa place, le reste se floute, et la vue en grand
   montre plus de données (historique, tableau, statistiques). Édition dans un panneau à droite.

   Cartes (10) : texte, image (+ texte), kpi (indicateur), donut (camembert), barres, courbes, comparatif, concurrent
   (« Entreprise » : fiche d'une autre société, liée à son dossier), source (PDF, site, article), citation.

   DONNÉES SÉPARÉES DE LA PRÉSENTATION : une carte ne recopie pas les chiffres, elle se LIE à une donnée :
     - « tv:<champ> » : chiffres TradingView de l'onglet Analyse (companies[nom], historique annuel), toujours à jour ;
     - « f:<id> »      : donnée saisie dans « 📊 Données » du dossier (doc.facts : valeur, unité, période, source).
   Changer la donnée à sa source met à jour toutes les cartes qui l'utilisent.

   STOCKAGE (inchangé, voir CLAUDE.md) : data/mes-portefeuilles/atelier.json via le serveur local (révision / 409,
   copies datées, copie Documents, copie mensuelle, refus de toute disparition de dossier non déclarée), images et PDF
   en fichiers séparés jamais supprimés (/api/atelier/media). Rien n'est effacé pour de bon : corbeille (D.trash).
   Les anciennes versions « carte mentale » (v.nodes) sont CONVERTIES en sections + cartes au premier affichage ;
   leurs nœuds d'origine restent dans le fichier (v.nodes, v.root) : rien n'est perdu.
   Site public (aucun serveur) : copie data/public/atelier.json en lecture seule (RO).
   RÈGLE POUR CLAUDE : ne jamais écrire ce fichier à la main ; tests sur instance jetable (-StoreDir <tmp>).
   ================================================================================================ */
(function(){
'use strict';

const PAGE_ID = 'pageAtelier';
const PALETTE = ['#D9A441', '#4A9FE0', '#4FD1A5', '#E5636B', '#F08A4B', '#5CC8D7', '#B8A1F0', '#8FA3B8'];
const SERIES_COLORS = ['#D9A441', '#4A9FE0', '#F0C877', '#8FA3B8', '#4FD1A5', '#B8A1F0', '#F08A4B', '#5CC8D7'];
const DOC_LABEL = { entreprise: 'Analyse d\'entreprise', chaine: 'Chaîne de valeur', libre: 'Carte libre' };
const TYPES = {
  texte:      { l: 'Texte',        c: '#C9D1D9', size: 's', cat: 'Rédaction',  d: 'Titre, paragraphes, listes, gras, surligné' },
  image:      { l: 'Image',        c: '#F0C877', size: 's', cat: 'Rédaction',  d: 'Photo ou capture (fichier, Ctrl+V ou adresse internet)' },
  citation:   { l: 'Citation',     c: '#D9A441', size: 's', cat: 'Rédaction',  d: 'Une idée ou une conclusion mise en avant' },
  kpi:        { l: 'Indicateur',   c: '#D9A441', size: 's', cat: 'Chiffres',   d: 'Un chiffre, son évolution, mini-historique' },
  bourse:     { l: 'Cours de bourse', c: '#4A9FE0', size: 'h', cat: 'Chiffres', d: 'Le cours TradingView, figé au jour de l\'analyse' },
  multicours: { l: 'Cours comparés', c: '#4A9FE0', size: 'h', cat: 'Chiffres', d: 'Plusieurs cours superposés (base 100), écart au plus haut et au plus bas : la baisse est-elle générale ?' },
  overlay:    { l: 'Graphique superposé', c: '#4A9FE0', size: 'h', cat: 'Chiffres', d: 'Cours + FCF par action, dividende, BPA… sur un même graphique' },
  donut:      { l: 'Camembert',    c: '#4A9FE0', size: 's', cat: 'Chiffres',   d: 'Répartition : les parts se calculent seules' },
  geo:        { l: 'Carte du monde', c: '#4FD1A5', size: 'h', cat: 'Chiffres', d: 'Chiffre d\'affaires par pays ou par grande région' },
  barres:     { l: 'Barres',       c: '#4A9FE0', size: 'h', cat: 'Chiffres',   d: 'Plusieurs années, plusieurs séries' },
  courbes:    { l: 'Courbes',      c: '#4A9FE0', size: 'h', cat: 'Chiffres',   d: 'Évolution d\'un ou plusieurs indicateurs' },
  comparatif: { l: 'Comparatif',   c: '#B8A1F0', size: 'h', cat: 'Entreprises et personnes', d: 'Entreprises en colonnes, meilleure valeur surlignée' },
  concurrent: { l: 'Entreprise',   c: '#E5636B', size: 'v', cat: 'Entreprises et personnes', d: 'Concurrent, client, fournisseur : logo, chiffres, forces' },
  vchain:     { l: 'Chaîne de valeur', c: '#4FD1A5', size: 'h', cat: 'Entreprises et personnes', d: 'Maillons, sociétés et logos : chaîne prête à importer ou dossier de l\'Atelier' },
  profil:     { l: 'Dirigeant',    c: '#F08A4B', size: 'v', cat: 'Entreprises et personnes', d: 'Photo, poste, parcours, actions détenues' },
  these:      { l: 'Thèse',        c: '#D9A441', size: 'h', cat: 'Thèse', d: 'Tes 7 questions, au départ ou à la fin de l\'analyse' },
  thesecmp:   { l: 'Thèse : avant / après', c: '#D9A441', size: 'h', cat: 'Thèse', d: 'Départ et fin côte à côte, avec un verdict' },
  source:     { l: 'Source',       c: '#8FA3B8', size: 's', cat: 'Documents',  d: 'PDF, site, article, avec tes notes' },
  // Cartes d'une analyse IMPORTÉE (contrat wolf-atelier/2.1, js/atelier-paquet.js) : remplies par le paquet, pas dans la bibliothèque.
  valorisation: { l: 'Valorisation', c: '#D9A441', size: 'h', cat: 'Import', d: 'Modules A (risque opérationnel) et B (risque de valorisation), curseurs et formules' },
  risque:     { l: 'Risque',       c: '#E5636B', size: 'h', cat: 'Import', d: 'Mécanisme, probabilité, gravité, horizon, indicateurs, impact' },
  marche:     { l: 'Marché',       c: '#4FD1A5', size: 'h', cat: 'Import', d: 'Taille, croissance, moteurs, cyclicité, capacité, risque' },
  acquisition: { l: 'Acquisition', c: '#F08A4B', size: 'h', cat: 'Import', d: 'Prix, financement, pont de FCF pro forma, dilution' },
  chronologie: { l: 'Chronologie', c: '#8FA3B8', size: 'h', cat: 'Import', d: 'Événements datés, faits et échéances' },
  decision:   { l: 'Décision',     c: '#D9A441', size: 'h', cat: 'Import', d: 'Verdict, prix d\'entrée, conditions, invalidation' },
  score:      { l: 'Wolf Score',   c: '#D9A441', size: 'h', cat: 'Import', d: 'Notes par critère, synthèse éditoriale' },
  ecran:      { l: 'Écran',        c: '#D9A441', size: 'h', cat: 'Import', d: 'Un écran de la vidéo : un message du récit, mis en page' }
};
const PQ = () => window.ATELIER_PAQUET || null;
const THESE_Q = ['Pourquoi cette entreprise est-elle intéressante ?', 'Quels sont ses principaux avantages concurrentiels ?', 'Quels sont ses moteurs de croissance futurs ?',
  'Pourquoi peut-elle créer de la valeur à long terme ?', 'Qu\'est-ce que le marché pourrait sous-estimer ?', 'Quels risques pourraient invalider la thèse ?', 'Que dois-je surveiller pour vérifier que la thèse reste valable ?'];
const THESE_SHORT = ['Pourquoi elle', 'Avantages', 'Croissance', 'Création de valeur', 'Sous-estimé', 'Risques', 'À surveiller'];
const VERDICTS = { ok: ['Confirmée', '#4FD1A5'], nuance: ['Nuancée', '#D9A441'], ko: ['Invalidée', '#E5636B'] };
// Chiffres TradingView de l'onglet Analyse (companies[nom] : une ligne par exercice). u : unité d'affichage.
const TVF = {
  prixActuel:   { l: 'Cours',                    u: 'cur',  d: 2 },
  ca:           { l: 'Chiffre d\'affaires',      u: 'Mcur', d: 0 },
  croissanceCA: { l: 'Croissance du CA (5 ans)', u: '%',    d: 1, calc: true },
  margeOp:      { l: 'Marge opérationnelle',     u: '%',    d: 1 },
  roic:         { l: 'ROIC',                     u: '%',    d: 1 },
  fcfParAction: { l: 'FCF par action',           u: 'cur',  d: 2 },
  eps:          { l: 'BPA',                      u: 'cur',  d: 2 },
  dividende:    { l: 'Dividende par action',     u: 'cur',  d: 2 },
  rendementDiv: { l: 'Rendement du dividende',   u: '%',    d: 2 },
  payoutRatio:  { l: 'Taux de distribution',     u: '%',    d: 0 },
  per:          { l: 'PER',                      u: 'x',    d: 1, low: true },
  pFcf:         { l: 'P/FCF',                    u: 'x',    d: 1, low: true },
  detteOCF:     { l: 'Dette nette / OCF',        u: 'x',    d: 1, low: true },
  actions:      { l: 'Actions en circulation',   u: 'M',    d: 1, low: true },
  cash:         { l: 'Trésorerie',               u: 'Mcur', d: 0 },
  margeNette:   { l: 'Marge nette',              u: '%',    d: 1 },
  resultatNet:  { l: 'Résultat net',             u: 'Mcur', d: 0 },
  fcf:          { l: 'Free cash-flow',           u: 'Mcur', d: 0 }
};
const C = (type, titre, o) => Object.assign({ type, titre: titre || '' }, o || {});
// Chaînes de valeur prêtes à importer (carte « Chaîne de valeur » ou nouveau dossier « Chaîne de valeur »).
// Société : nom, symbole TradingView ('-' = non cotée), logoid TradingView, rôle. Symboles et logos vérifiés sur TradingView le 2026-11-11.
const CO = (n, s, l, r) => ({ nom: n, sym: s === '-' ? '' : s, nc: s === '-' ? true : undefined, logo: l ? 'https://s3-symbol-logo.tradingview.com/' + l + '--big.svg' : '', role: r || '' });
const ELEC_STEPS = ['Matières premières', 'Production d\'électricité', 'Transport haute tension', 'Distribution & raccordement', 'Usages finaux'];
const CHAINES = {
  cables: { id: 'cables', short: 'Câbles (Prysmian, Nexans, NKT…)', titre: 'Câbles d\'énergie et de télécommunication',
    parent: { id: 'electrification', titre: 'Électrification & réseaux électriques', steps: ELEC_STEPS, at: [2, 3] },
    steps: [
      { titre: 'Matières premières', note: 'Cuivre et aluminium (la plus grosse part du coût d\'un câble, en général répercutée au client), polymères isolants (polyéthylène réticulé XLPE).', cos: [
        CO('Freeport-McMoRan', 'NYSE:FCX', 'freeport-mcmoran', 'Cuivre (mines)'), CO('Southern Copper', 'NYSE:SCCO', 'southern-copper', 'Cuivre (mines)'), CO('Glencore', 'LSE:GLEN', 'glencore', 'Cuivre, négoce'),
        CO('Aurubis', 'XETR:NDA', 'aurubis-ag', 'Cuivre raffiné, fil machine'), CO('Norsk Hydro', 'OSL:NHY', 'norsk-hydro', 'Aluminium'), CO('Alcoa', 'NYSE:AA', 'alcoa', 'Aluminium'),
        CO('Dow', 'NYSE:DOW', 'dow', 'Polyéthylène, isolants'), CO('Borealis', '-', '', 'Isolants XLPE haute tension (non cotée, OMV / ADNOC)')] },
      { titre: 'Fabricants de câbles', note: 'Haute tension sous-marine et terrestre (HVDC), moyenne et basse tension, câbles du bâtiment et de l\'industrie, fibre optique et télécom.', cos: [
        CO('Prysmian', 'MIL:PRY', 'prysmian', 'N°1 mondial : énergie, HVDC, télécom'), CO('Nexans', 'EURONEXT:NEX', 'nexans', 'Haute tension, réseaux, bâtiment'), CO('NKT', 'OMXCOP:NKT', 'nkt-a-s', 'Haute tension, HVDC'),
        CO('LS Corp', 'KRX:006260', 'ls-marine-solution', 'LS Cable & System, haute tension'), CO('Taihan Cable & Solution', 'KRX:001440', 'taihan-elec-wire', 'Haute tension'),
        CO('Sumitomo Electric', 'TSE:5802', 'sumitomo-electric-industries', 'HVDC, fibre'), CO('Furukawa Electric', 'TSE:5801', 'furukawa-electric-co-ltd', 'Énergie, fibre'), CO('Fujikura', 'TSE:5803', 'fujikura', 'Fibre, centres de données'),
        CO('Hengtong Optic-Electric', 'SSE:600487', 'hengtong-optic-electric-coltd', 'Sous-marin, fibre'), CO('ZTT (Zhongtian)', 'SSE:600522', 'jiangsu-zhongtian-technology-coltd', 'Sous-marin, fibre'),
        CO('Southwire', '-', '', 'N°1 nord-américain (non cotée)'), CO('El Sewedy Electric', 'EGX:SWDY', 'elswedy-electric', 'Moyen-Orient, Afrique'), CO('Polycab', 'NSE:POLYCAB', 'polycab', 'Inde'), CO('KEI Industries', 'NSE:KEI', 'kei-industries', 'Inde'),
        CO('Corning', 'NYSE:GLW', 'corning', 'Fibre optique'), CO('Belden', 'NYSE:BDC', 'belden', 'Câbles de données, industrie')] },
      { titre: 'Équipements des liaisons', note: 'Stations de conversion HVDC, transformateurs, appareillage haute tension : achetés avec le câble pour les grands projets.', cos: [
        CO('Hitachi', 'TSE:6501', 'hitachi', 'Hitachi Energy : HVDC, transformateurs'), CO('Siemens Energy', 'XETR:ENR', 'siemens-energy', 'HVDC, transformateurs'), CO('GE Vernova', 'NYSE:GEV', 'ge-verona', 'HVDC, réseaux'),
        CO('HD Hyundai Electric', 'KRX:267260', 'hd-hyundai-construction-equipment', 'Transformateurs'), CO('Mitsubishi Electric', 'TSE:6503', 'mitsubishi', 'HVDC, appareillage')] },
      { titre: 'Pose & installation', note: 'Navires câbliers, ensouillage, raccordement en mer. Sur les grands projets sous-marins, Prysmian, Nexans et NKT vendent le câble posé avec leurs propres navires (un goulot d\'étranglement) ; ailleurs, elles fabriquent seulement.', cos: [
        CO('Prysmian', 'MIL:PRY', 'prysmian', 'Pose ses câbles sous-marins (navires Leonardo da Vinci, Monna Lisa…)'), CO('Nexans', 'EURONEXT:NEX', 'nexans', 'Pose ses câbles sous-marins (navire Aurora)'), CO('NKT', 'OMXCOP:NKT', 'nkt-a-s', 'Pose ses câbles sous-marins (NKT Victoria)'),
        CO('DEME', 'EURONEXT:DEME', 'deme', 'Pose en mer'), CO('Subsea 7', 'OSL:SUBC', 'subsea-7', 'Travaux sous-marins'), CO('Saipem', 'MIL:SPM', 'saipem', 'Travaux en mer'),
        CO('Jan De Nul', '-', '', 'Pose en mer (non cotée)'), CO('Van Oord', '-', '', 'Pose en mer (non cotée)')] },
      { titre: 'Distribution', note: 'Grossistes en matériel électrique : la voie vers les installateurs pour les câbles basse tension du bâtiment.', cos: [
        CO('Rexel', 'EURONEXT:RXL', 'rexel', 'Distribution électrique'), CO('WESCO', 'NYSE:WCC', 'wesco-international', 'Distribution électrique'), CO('Sonepar', '-', '', 'N°1 mondial (non cotée)')] },
      { titre: 'Clients', note: 'Gestionnaires de réseaux (interconnexions, renforcement), éolien en mer, énergéticiens, télécoms et centres de données, bâtiment et industrie.', cos: [
        CO('TenneT', '-', '', 'Réseau Pays-Bas / Allemagne (non cotée)'), CO('RTE', '-', '', 'Réseau France (non cotée)'), CO('Terna', 'MIL:TRN', 'terna', 'Réseau Italie'), CO('Elia Group', 'EURONEXT:ELI', 'elia', 'Réseau Belgique / Allemagne'),
        CO('National Grid', 'LSE:NG.', 'national-grid', 'Réseau Royaume-Uni / États-Unis'), CO('Ørsted', 'OMXCOP:ORSTED', 'orsted', 'Éolien en mer'), CO('Iberdrola', 'BME:IBE', 'iberdrola', 'Énergéticien, réseaux'),
        CO('E.ON', 'XETR:EOAN', 'e-on', 'Réseaux de distribution'), CO('Equinix', 'NASDAQ:EQIX', 'equinix', 'Centres de données')] }
    ] },
  electrification: { id: 'electrification', short: 'Électrification & réseaux (chaîne globale)', titre: 'Électrification & réseaux électriques', parent: null,
    steps: [
      { titre: ELEC_STEPS[0], note: 'Cuivre, aluminium, acier électrique, terres rares.', cos: [CO('Freeport-McMoRan', 'NYSE:FCX', 'freeport-mcmoran', 'Cuivre'), CO('Glencore', 'LSE:GLEN', 'glencore', 'Cuivre'), CO('Aurubis', 'XETR:NDA', 'aurubis-ag', 'Cuivre raffiné'), CO('Norsk Hydro', 'OSL:NHY', 'norsk-hydro', 'Aluminium')] },
      { titre: ELEC_STEPS[1], note: 'Éolien, solaire, gaz, nucléaire : chaque nouvelle centrale doit être raccordée au réseau.', cos: [CO('Vestas', 'OMXCOP:VWS', 'vestas', 'Éoliennes'), CO('Siemens Energy', 'XETR:ENR', 'siemens-energy', 'Turbines, éolien'), CO('GE Vernova', 'NYSE:GEV', 'ge-verona', 'Turbines, éolien'), CO('Iberdrola', 'BME:IBE', 'iberdrola', 'Producteur'), CO('Ørsted', 'OMXCOP:ORSTED', 'orsted', 'Éolien en mer')] },
      { titre: ELEC_STEPS[2], note: 'Câbles haute tension et HVDC, interconnexions entre pays, raccordement de l\'éolien en mer, stations de conversion. Sous-chaîne : « Câbles ».', cos: [CO('Prysmian', 'MIL:PRY', 'prysmian', 'Câbles HT / HVDC'), CO('Nexans', 'EURONEXT:NEX', 'nexans', 'Câbles HT'), CO('NKT', 'OMXCOP:NKT', 'nkt-a-s', 'Câbles HVDC'), CO('Hitachi', 'TSE:6501', 'hitachi', 'Hitachi Energy'), CO('Terna', 'MIL:TRN', 'terna', 'Gestionnaire de réseau'), CO('National Grid', 'LSE:NG.', 'national-grid', 'Gestionnaire de réseau'), CO('Elia Group', 'EURONEXT:ELI', 'elia', 'Gestionnaire de réseau')] },
      { titre: ELEC_STEPS[3], note: 'Câbles moyenne et basse tension, transformateurs, tableaux électriques, distribution.', cos: [CO('Schneider Electric', 'EURONEXT:SU', 'schneider', 'Distribution électrique'), CO('ABB', 'SIX:ABBN', 'abb', 'Électrification'), CO('Legrand', 'EURONEXT:LR', 'legrand', 'Bâtiment'), CO('HD Hyundai Electric', 'KRX:267260', 'hd-hyundai-construction-equipment', 'Transformateurs'), CO('Rexel', 'EURONEXT:RXL', 'rexel', 'Grossiste'), CO('E.ON', 'XETR:EOAN', 'e-on', 'Réseaux de distribution')] },
      { titre: ELEC_STEPS[4], note: 'Centres de données, véhicules électriques, pompes à chaleur, électrification de l\'industrie et des bâtiments.', cos: [CO('Equinix', 'NASDAQ:EQIX', 'equinix', 'Centres de données'), CO('Schneider Electric', 'EURONEXT:SU', 'schneider', 'Bâtiments, centres de données')] }
    ] }
};
// Modèle intégré : les 18 points de la checklist de l'utilisateur (2026-11-10) + Actualités + Sources. Les sous-points
// s'affichent en « à couvrir » sous le titre de chaque section ; quelques cartes reliées aux chiffres TradingView sont
// déjà posées, elles se remplissent toutes seules pour une entreprise connue de l'onglet Analyse.
const WOLF_SECTIONS = [
  ['Thèse de départ', ['À écrire AVANT l\'analyse : on la comparera à la thèse finale'], [C('these', '', { phase: 'depart', size: 'h' })]],
  ['Présentation', ['Histoire & dates clés', 'Activités', 'Implantation', 'Dirigeants', 'Mission & vision', 'Effectifs'], [C('texte', '', { size: 'h' }), C('bourse', '', { size: 'h' })]],
  ['Modèle économique', ['Comment elle gagne de l\'argent', 'Clients', 'Produits & services', 'Récurrence des revenus', 'Structure des coûts', 'Pouvoir de fixation des prix'], [C('texte', '', { size: 'h' })]],
  ['Répartition du chiffre d\'affaires', ['Par pays & régions', 'Par activités', 'Par filiales', 'Évolution historique'], [C('geo', '', { size: 'h' }), C('donut', '')]],
  ['Analyse des segments', ['Chiffre d\'affaires & croissance', 'Marges', 'Contribution aux résultats', 'Marché, concurrence, moat et perspectives par activité'], []],
  ['Marché', ['Taille (TAM / SAM / SOM)', 'Croissance', 'Tendances', 'Réglementation', 'Facteurs cycliques', 'Parts de marché'], []],
  ['Chaîne de valeur', ['Fournisseurs', 'Clients & distributeurs', 'Position de l\'entreprise', 'Dépendances stratégiques', 'Matières premières'], [C('vchain', '', { size: 'h' })]],
  ['Avantage concurrentiel (moat)', ['Marque', 'Coûts de changement', 'Économies d\'échelle', 'Brevets', 'Effet de réseau', 'Coûts de production', 'Barrières à l\'entrée', 'Durabilité du moat'], []],
  ['Concurrence', ['Concurrents par activité', 'Parts de marché', 'Positionnement', 'Forces & faiblesses', 'Substituts', 'Nouveaux entrants'], [C('comparatif', '', { self: true })]],
  ['Perspectives de croissance', ['Moteurs organiques', 'Acquisitions', 'Nouveaux marchés', 'Investissements & innovations', 'Objectifs de la direction'], []],
  ['Risques', ['Opérationnels', 'Financiers', 'Réglementaires', 'Géopolitiques', 'Technologiques', 'Concurrentiels', 'Dépendances', 'ESG & litiges'], []],
  ['Management & gouvernance', ['Dirigeants & historique', 'Stratégie', 'Rémunération', 'Qualité de l\'exécution', 'Actions détenues par la direction'], [C('profil', '')]],
  ['Actionnariat', ['Principaux actionnaires', 'Fondateurs', 'Institutionnels', 'Flottant', 'Conflits d\'intérêts'], [C('donut', '')]],
  ['Allocation du capital', ['Dividendes', 'Rachats d\'actions', 'Acquisitions', 'Désendettement', 'Rendement du capital investi'], [C('kpi', '', { bind: 'tv:rendementDiv' }), C('kpi', '', { bind: 'tv:actions' })]],
  ['Analyse financière', ['CA, marges, bénéfices, cash-flow, dette, dilution, ROIC sur 5 à 10 ans'], [C('kpi', '', { bind: 'tv:ca' }), C('kpi', '', { bind: 'tv:margeOp' }), C('barres', '', { mode: 'tv', keys: ['ca'] }), C('kpi', '', { bind: 'tv:roic' }), C('kpi', '', { bind: 'tv:fcfParAction' }), C('courbes', '', { mode: 'tv', keys: ['eps', 'fcfParAction'] })]],
  ['Qualité financière', ['Conversion des bénéfices en trésorerie', 'Besoin en fonds de roulement', 'Investissements', 'Solidité du bilan', 'Cyclicité'], [C('kpi', '', { bind: 'tv:detteOCF' })]],
  ['Valorisation', ['Méthodes adaptées au secteur', 'Hypothèses', 'Scénarios pessimiste / central / optimiste', 'Valeur intrinsèque & marge de sécurité'], [C('kpi', '', { bind: 'tv:per' }), C('kpi', '', { bind: 'tv:pFcf' }), C('courbes', '', { mode: 'tv', keys: ['per', 'pFcf'] })]],
  ['Wolf Score', ['Critères', 'Notation', 'Justification'], []],
  ['Conclusion', ['Points forts', 'Points faibles', 'Risques majeurs', 'À surveiller'], [C('citation', '', { size: 'h' })]],
  ['Thèse finale', ['À écrire APRÈS l\'analyse'], [C('these', '', { phase: 'finale', size: 'h' }), C('thesecmp', '', { size: 'h' })]],
  ['Actualités', [], []],
  ['Sources', [], [C('source', '')]]
];
const BUILTIN = {
  'wolf-entreprise': { id: 'wolf-entreprise', nom: 'Template analyse — 10/11/2026', type: 'entreprise', builtin: true, sections: WOLF_SECTIONS.map(([titre, hint, cards]) => ({ titre, hint, cards })) },
  'wolf-chaine': { id: 'wolf-chaine', nom: 'Chaîne de valeur — 4 maillons', type: 'chaine', builtin: true, sections: ['Amont', 'Transformation', 'Distribution', 'Services & aval'].map(titre => ({ titre, hint: [], cards: [] })) },
  'vide': { id: 'vide', nom: 'Dossier vide (une section)', type: 'libre', builtin: true, sections: [{ titre: 'Notes', hint: [], cards: [] }] }
};
Object.values(CHAINES).forEach(ch => { BUILTIN['chaine-' + ch.id] = { id: 'chaine-' + ch.id, nom: 'Chaîne de valeur — ' + ch.titre, type: 'chaine', builtin: true,
  sections: [{ titre: 'Vue d\'ensemble', hint: [], cards: [C('vchain', '', Object.assign({ size: 'h' }, vcFromChain(ch.id)))] }].concat(ch.steps.map(s => ({ titre: s.titre, hint: s.note ? [s.note] : [],
    cards: s.cos.filter(co => co.sym).map(co => C('concurrent', '', { nom: co.nom, sym: co.sym, role: co.role, logo: co.logo })) }))) }; });

/* ---------- état ---------- */
let D = null, serverOk = false, loadErr = null, storeFile = '';
let RO = false, publishedAt = null;
let dirty = false, saving = false, saveTimer = null, lastSaved = null, saveErr = null, conflict = false, pendingDeleted = [];
const ui = { docId: null, view: 'grid', video: false, edit: null, big: null, modal: null, toast: null, side: true, q: '', open: {}, orgOpen: {}, menu: null, lib: null, drag: null };
let charts = [], bigCharts = [], editTimer = null;
const isRo = () => ui.video || RO;

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => (p || 'n') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const frDate = iso => { if (!iso) return ''; const p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; };
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const mediaUrl = f => RO ? 'data/public/media/' + encodeURIComponent(f) : '/api/atelier/media?f=' + encodeURIComponent(f);
const sectors = () => (typeof GICS_SECTORS !== 'undefined' ? GICS_SECTORS : []);
const sectorLabel = k => { const s = sectors().find(x => x.key === k); return s ? s.label : ''; };
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : null; const t = String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.').replace('%', ''); if (t === '' || t === '-') return null; const n = Number(t); return isFinite(n) ? n : null; };
const fr = (v, d) => v == null || !isFinite(v) ? '—' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const ICO = {
  expand: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 2h4v4M6 14H2v-4M14 2l-5 5M2 14l5-5"/></svg>',
  dots: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg>',
  chevD: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>',
  chevR: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>',
  plus: '<svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 2v10M2 7h10"/></svg>',
  close: '<svg width="13" height="13" viewBox="0 0 12 12" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg>',
  left: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>',
  shrink: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M14 6h-4V2M2 10h4v4M10 6l5-5M6 10l-5 5"/></svg>'
};
function sectorKeyFromText(txt){
  const t = norm(txt); if (!t) return '';
  const s = sectors().find(x => norm(x.label) === t || x.key === t || (x.match || []).some(m => t.includes(norm(m))));
  return s ? s.key : '';
}
// Seules les balises de mise en forme simples sont gardées.
function clean(html){
  const t = document.createElement('template'); t.innerHTML = String(html || '');
  const OK = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, MARK: 1, SPAN: 1, BR: 1, DIV: 1, P: 1, UL: 1, OL: 1, LI: 1, H2: 1, H3: 1, A: 1, FONT: 1 };
  const walk = node => { [...node.childNodes].forEach(ch => {
    if (ch.nodeType === 1){
      if (!OK[ch.tagName]){ if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(ch.tagName)) ch.remove(); else { walk(ch); ch.replaceWith(...ch.childNodes); } return; }
      [...ch.attributes].forEach(a => {
        if (a.name === 'href' && ch.tagName === 'A' && /^https?:\/\//i.test(a.value)) return;
        if (a.name === 'style'){ const m = /background(?:-color)?\s*:\s*([^;]+)/i.exec(a.value); ch.removeAttribute('style'); if (m && /^[#a-z0-9(),.\s%]+$/i.test(m[1])) ch.style.backgroundColor = m[1].trim(); return; }
        ch.removeAttribute(a.name);
      });
      if (ch.tagName === 'A'){ ch.target = '_blank'; ch.rel = 'noopener'; }
      walk(ch);
    } else if (ch.nodeType !== 3) ch.remove();
  }); };
  walk(t.content);
  return t.innerHTML;
}
const plain = html => { const t = document.createElement('div'); t.innerHTML = clean(html); return t.textContent.replace(/\s+/g, ' ').trim(); };

/* ---------- modèle ---------- */
const doc = () => D && ui.docId ? D.docs[ui.docId] : null;
const ver = d => { d = d || doc(); if (!d) return null; return d.versions.find(v => v.id === d.cur) || d.versions[d.versions.length - 1]; };
function touch(){ const d = doc(); if (d) d.updatedAt = new Date().toISOString(); markDirty(); }
function newCard(type, o){ return Object.assign({ id: uid('c'), type, size: TYPES[type] ? TYPES[type].size : 's', titre: '', createdAt: new Date().toISOString() }, JSON.parse(JSON.stringify(o || {})), { type }); }
function sectionsFromTemplate(tpl){
  if (tpl.sections) return tpl.sections;
  // ancien modèle « carte mentale » (arbre) : une section par branche principale, les sous-branches en « à couvrir »
  return ((tpl.tree && tpl.tree.kids) || []).map(k => ({ titre: k.titre, hint: (k.kids || []).map(x => x.titre), cards: [] }));
}
function newVersion(tpl, label){
  const v = { id: uid('v'), label: label || 'Version du ' + frDate(today()), date: today(), kind: 'cards', sections: [], cards: {} };
  let lastMain = null;
  sectionsFromTemplate(tpl).forEach((s, i) => {
    const sec = { id: uid('s'), titre: s.titre, hint: (s.hint || []).slice(), color: s.color || PALETTE[i % PALETTE.length], collapsed: false, cards: [] };
    if (s.sub && lastMain) sec.parent = lastMain.id; else lastMain = sec;
    (s.cards || []).forEach(c => { const n = newCard(c.type, c); delete n.self; if (c.self) n.cols = ['@self']; if (n.type === 'comparatif' && !n.metrics) n.metrics = ['croissanceCA', 'margeOp', 'roic', 'per', 'pFcf']; if (n.type === 'geo' && !n.rows) n.rows = [{ zone: 'Europe', v: null }, { zone: 'Amérique du Nord', v: null }, { zone: 'Asie-Pacifique', v: null }, { zone: 'Reste du monde', v: null }]; v.cards[n.id] = n; sec.cards.push(n.id); });
    v.sections.push(sec);
  });
  return v;
}
// Conversion d'une ancienne version « carte mentale » : une section par branche principale, chaque contenu de fiche
// devient une carte. Les nœuds d'origine restent dans la version (v.nodes / v.root) : rien n'est effacé.
function migrateVersion(v){
  if (v.kind === 'cards' || !v.nodes || !v.root || !v.nodes[v.root]) { if (!v.sections){ v.kind = 'cards'; v.sections = v.sections || []; v.cards = v.cards || {}; } return false; }
  v.kind = 'cards'; v.sections = []; v.cards = {}; v.migratedAt = new Date().toISOString();
  const root = v.nodes[v.root];
  const addBlocks = (sec, n, prefix) => {
    if (n.link){ const c = newCard('concurrent', { titre: '', nom: D.docs[n.link] ? D.docs[n.link].titre : '', docId: n.link }); v.cards[c.id] = c; sec.cards.push(c.id); return; }
    (n.blocks || []).forEach(b => {
      let c;
      const t = [prefix, b.titre].filter(Boolean).join(' — ');
      if (b.type === 'texte' || b.type === 'actu') c = newCard('texte', { titre: t, html: b.html || '', date: b.date || '', source: b.source || '', imgs: b.imgs || [] });
      else if (b.type === 'image') c = newCard('image', { titre: t, html: b.html || '', date: b.date || '', imgs: b.imgs || [] });
      else if (b.type === 'tv') c = newCard('kpi', { bind: 'tv:prixActuel' });
      else if (b.type === 'graph') c = newCard('barres', { titre: t, mode: 'tv', keys: [TVF[b.metric] ? b.metric : 'ca'] });
      if (c){ if ((c.imgs || []).length && c.type === 'texte'){ c.type = 'image'; } v.cards[c.id] = c; sec.cards.push(c.id); }
    });
    (n.kids || []).forEach(k => { if (v.nodes[k]) addBlocks(sec, v.nodes[k], v.nodes[k].titre); });
  };
  if ((root.blocks || []).length){ const s0 = { id: uid('s'), titre: 'Général', hint: [], color: PALETTE[0], cards: [] }; addBlocks(s0, { blocks: root.blocks, kids: [] }, ''); v.sections.push(s0); }
  root.kids.forEach((k, i) => {
    const n = v.nodes[k]; if (!n) return;
    const sec = { id: uid('s'), titre: (n.link && D.docs[n.link] ? D.docs[n.link].titre : n.titre) || 'Section', hint: (n.kids || []).map(x => v.nodes[x] && !(v.nodes[x].blocks || []).length ? v.nodes[x].titre : null).filter(Boolean), color: n.color || PALETTE[i % PALETTE.length], collapsed: false, cards: [] };
    addBlocks(sec, n.link ? { link: n.link } : { blocks: n.blocks, kids: n.kids }, '');
    v.sections.push(sec);
  });
  return true;
}
function migrateAll(){
  let ch = false;
  Object.values(D.docs).forEach(d => d.versions.forEach(v => {
    if (migrateVersion(v)) ch = true;
    Object.values(v.cards || {}).forEach(c => { if (c.type === 'comparatif' && !c.metrics){ c.metrics = ['croissanceCA', 'margeOp', 'roic', 'per', 'pFcf']; ch = true; } });
  }));
  Object.values(D.templates).forEach(t => { if (!t.sections && t.tree){ t.sections = sectionsFromTemplate(t); ch = true; } });
  return ch;
}
function findCompany(name){
  if (typeof companies === 'undefined' || !name) return null;
  const t = norm(name);
  const key = Object.keys(companies).find(n => norm(n) === t || (typeof fmpDisplayName === 'function' && norm(fmpDisplayName(n)) === t));
  if (!key) return null;
  const h = companies[key], last = h[h.length - 1] || {};
  let logo = last.lienImage || ''; if (!logo && typeof companyLogoUrl === 'function') logo = companyLogoUrl(key) || '';
  return { key, rows: h, last, logo, tv: String(last.ticker || '').includes(':') ? last.ticker : (last.tvSymbol || ''), secteur: sectorKeyFromText(last.secteur), sousSecteur: last.sousSecteur || '', devise: last.devise || 'EUR' };
}
const curSym = d => ({ EUR: '€', USD: '$', GBP: '£', GBX: 'p', GBp: 'p', CHF: 'CHF', JPY: '¥' }[d] || d || '€');
function fmtVal(v, u, devise, d){
  if (v == null || !isFinite(v)) return '—';
  const s = curSym(devise);
  if (u === '%') return fr(v, d == null ? 1 : d) + ' %';
  if (u === 'x') return fr(v, d == null ? 1 : d) + 'x';
  if (u === 'cur') return fr(v, d == null ? 2 : d) + ' ' + s;
  if (u === 'Mcur') return Math.abs(v) >= 1000 ? fr(v / 1000, 1) + ' Md' + s : fr(v, 0) + ' M' + s;
  if (u === 'M') return fr(v, d == null ? 1 : d) + ' M';
  return fr(v, d == null ? 2 : d) + (u ? ' ' + u : '');
}
// Série annuelle d'un champ TradingView pour une entreprise (lignes de companies[nom]) — calcul EN DIRECT.
function tvSeries(co, key, years){
  if (!co) return { labels: [], values: [] };
  return seriesFromRows(co.rows, key, years);
}
function seriesFromRows(rows0, key, years){
  let rows = (rows0 || []).filter(r => r.annee);
  if (key === 'croissanceCA'){
    const ca = rows.filter(r => typeof r.ca === 'number' && r.ca > 0);
    const out = { labels: [], values: [] };
    ca.forEach((r, i) => { if (i >= 5){ out.labels.push(r.annee); out.values.push((Math.pow(r.ca / ca[i - 5].ca, 1 / 5) - 1) * 100); } });
    if (years) { out.labels = out.labels.slice(-years); out.values = out.values.slice(-years); }
    return out;
  }
  rows = rows.filter(r => typeof r[key] === 'number' && isFinite(r[key]));
  if (years) rows = rows.slice(-years);
  return { labels: rows.map(r => r.annee), values: rows.map(r => r[key]) };
}
// Série FIGÉE (relevée sur TradingView et enregistrée dans la version, v.tvData) ; à défaut, calcul en direct.
// name = null : l'entreprise du dossier ; sinon une autre entreprise (comparatif, carte Entreprise).
function frozenOf(name){
  const v = ver(), t = v && v.tvData; if (!t) return null;
  return name == null ? t.self : (t.others || {})[norm(name)] || null;
}
function getSeries(name, key, years){
  const f = frozenOf(name);
  if (f && f.rows) return seriesFromRows(f.rows, key, years);
  const d = doc();
  return tvSeries(findCompany(name == null ? (d.nom || d.titre) : name), key, years);
}
function deviseOf(name){
  const f = frozenOf(name); if (f && f.devise) return f.devise;
  const d = doc(), co = findCompany(name == null ? (d.nom || d.titre) : name); return co ? co.devise : 'EUR';
}
function knownData(name){ const f = frozenOf(name); if (f && f.rows && f.rows.length) return true; const d = doc(); return !!findCompany(name == null ? (d.nom || d.titre) : name); }
// Valeur liée d'une carte : { v, prev, label, u, d, devise, src, period, series }
function resolveBind(doc, bind){
  if (!bind) return null;
  if (bind.startsWith('tv:')){
    const key = bind.slice(3), f = TVF[key]; if (!f) return null;
    const s = getSeries(null, key), n = s.values.length, t = ver() && ver().tvData;
    return { v: n ? s.values[n - 1] : null, prev: n > 1 ? s.values[n - 2] : null, label: f.l, u: f.u, d: f.d, devise: deviseOf(null), src: 'TradingView' + (t && t.at ? ' · ' + frDate(t.at) : ''), period: n ? String(s.labels[n - 1]) : '', series: s, low: !!f.low, known: knownData(null) };
  }
  // donnée d'une analyse importée (registre de la version, v.reg) : série ou valeur unique, avec sa traçabilité
  if (bind.startsWith('r:')){
    const v = ver(), P = PQ(), r = P && v && v.reg ? P.regItem(v.reg, bind.slice(2)) : null; if (!r) return null;
    const it = r.item, uo = P.unitOf(it), m = uo.mult || 1, pts = P.regPoints(it).filter(p => P.isNum(p.valeur));
    const last = pts[pts.length - 1] || null, prev = pts.length > 1 && !last.rupture ? pts[pts.length - 2] : null;
    const s = v.reg.sources[(last && last.source) || it.source];
    return { v: last ? last.valeur * m : null, prev: prev ? prev.valeur * m : null, label: it.libelle, u: uo.u, d: null, devise: uo.devise, src: s ? s.titre + (last && last.page ? ' · p. ' + last.page : '') : (it.statut === 'calcule' ? 'calculé : ' + (it.formule || '') : ''),
      period: last ? String(last.periode) : String(it.periode || ''), series: pts.length > 1 ? { labels: pts.map(p => p.periode), values: pts.map(p => p.valeur * m) } : null, reg: { item: it, kind: r.kind, pt: last } };
  }
  if (bind.startsWith('f:')){
    const f = (doc.facts || {})[bind.slice(2)]; if (!f) return null;
    return { v: num(f.value), prev: num(f.prev), label: f.label, u: f.unit, d: null, devise: '', src: f.source || 'Saisie', period: f.period || '', series: null, fact: true };
  }
  return null;
}
const bindLabel = (doc, bind) => { const r = resolveBind(doc, bind); return r ? r.label : ''; };

/* ---------- relevé TradingView (figé dans la version, « ↻ Actualiser » pour le refaire) ---------- */
const TV_KEEP = ['annee', 'prixActuel', 'ca', 'margeOp', 'roic', 'fcfParAction', 'eps', 'dividende', 'rendementDiv', 'payoutRatio', 'per', 'pFcf', 'detteOCF', 'actions', 'cash', 'margeNette', 'resultatNet', 'fcf'];
// Historique annuel TradingView (20 exercices, le plus récent en premier, en devise de cotation) -> lignes par année.
// FCF par action = FCF × BPA ÷ résultat net (le scanner ne donne pas l'historique du nombre d'actions).
function rowsFromHistory(snap){
  const fy = parseInt(snap && snap.fiscal_period_fy, 10); if (!fy) return [];
  const H = k => Array.isArray(snap[k]) ? snap[k] : [];
  const rev = H('total_revenue_fy_h'), eps = H('earnings_per_share_diluted_fy_h'), dps = H('dps_common_stock_prim_issue_fy_h'), fcf = H('free_cash_flow_fy_h'), ni = H('net_income_fy_h');
  const n = Math.max(rev.length, eps.length, dps.length, fcf.length, ni.length), out = [];
  const ok = v => typeof v === 'number' && isFinite(v);
  for (let i = 0; i < n; i++){
    const r = { annee: fy - i };
    if (ok(rev[i])) r.ca = rev[i] / 1e6;
    if (ok(eps[i])) r.eps = eps[i];
    if (ok(dps[i])) r.dividende = dps[i];
    if (ok(ni[i])) r.resultatNet = ni[i] / 1e6;
    if (ok(fcf[i])) r.fcf = fcf[i] / 1e6;
    if (ok(fcf[i]) && ok(ni[i]) && ok(eps[i]) && ni[i] !== 0 && eps[i] !== 0 && ni[i] / eps[i] > 0) r.fcfParAction = fcf[i] / (ni[i] / eps[i]);
    if (ok(ni[i]) && ok(rev[i]) && rev[i] > 0) r.margeNette = ni[i] / rev[i] * 100;
    if (Object.keys(r).length > 1) out.push(r);
  }
  return out.reverse();
}
// Complète des lignes annuelles par l'historique TradingView (une valeur déjà présente n'est jamais remplacée).
function mergeRows(base, extra){
  const by = {}; (base || []).forEach(r => { by[r.annee] = Object.assign({}, r); });
  (extra || []).forEach(r => { const t = by[r.annee] = by[r.annee] || { annee: r.annee }; Object.keys(r).forEach(k => { if (t[k] == null) t[k] = r[k]; }); });
  return Object.values(by).sort((a, b) => a.annee - b.annee);
}
// Cours de fin d'année (dernière clôture hebdomadaire de chaque année) et ratios qui en découlent.
function addYearEndPrices(rows, prices){
  if (!prices || !prices.dates || !prices.dates.length) return rows;
  const last = {}; prices.dates.forEach((d, i) => { last[d.slice(0, 4)] = prices.closes[i]; });
  return rows.map(r => {
    const px = last[String(r.annee)]; if (px == null) return r;
    const o = Object.assign({}, r); if (o.prixActuel == null) o.prixActuel = px;
    if (o.per == null && o.eps > 0) o.per = o.prixActuel / o.eps;
    if (o.pFcf == null && o.fcfParAction > 0) o.pFcf = o.prixActuel / o.fcfParAction;
    if (o.rendementDiv == null && o.dividende != null && o.prixActuel) o.rendementDiv = o.dividende / o.prixActuel * 100;
    if (o.payoutRatio == null && o.dividende != null && o.eps > 0) o.payoutRatio = o.dividende / o.eps * 100;
    return o;
  });
}
const slimRows = rows => (rows || []).filter(r => r.annee).map(r => { const o = {}; TV_KEEP.forEach(k => { if (r[k] != null && (k === 'annee' || isFinite(r[k]))) o[k] = r[k]; }); return o; });
async function tvSymbolFor(name, known){
  const co = findCompany(name); if (co && co.tv) return co.tv;
  if (known) return known;
  try { const r = await fetch('/api/tv/search?q=' + encodeURIComponent(String(name).slice(0, 50)), { cache: 'no-store' }); const j = await r.json(); return j.ok && j.results && j.results[0] ? j.results[0].symbol : ''; } catch(e){ return ''; }
}
// Lignes annuelles d'une entreprise : l'historique de l'onglet Analyse si elle y est ; sinon les chiffres ACTUELS TradingView.
// Logo TradingView (rond, servi par TradingView : s'affiche aussi sur le site public, contrairement aux logos locaux).
async function tvLogo(sym){
  if (!sym || typeof tvRawSnapshot !== 'function') return '';
  try { const sn = await tvRawSnapshot(sym, true); return sn && sn.logoid ? 'https://s3-symbol-logo.tradingview.com/' + sn.logoid + '--big.svg' : ''; } catch(e){ return ''; }
}
// Chiffres des 12 DERNIERS MOIS (4 trimestres glissants) du relevé TradingView, pour les comparaisons entre entreprises.
function ttmFromSnap(d){
  if (!d) return null;
  const n = v => typeof v === 'number' && isFinite(v) ? v : null, pick = (...a) => a.map(n).find(v => v != null) ?? null;
  return { ca: n(d.total_revenue_ttm) != null ? d.total_revenue_ttm / 1e6 : null, croissanceCA: n(d.total_revenue_yoy_growth_ttm),
    margeOp: pick(d.operating_margin_ttm, d.operating_margin), margeNette: n(d.net_margin_ttm), roic: pick(d.return_on_invested_capital_fq, d.return_on_invested_capital_fy),
    per: n(d.price_earnings_ttm), pFcf: n(d.price_free_cash_flow_ttm), rendementDiv: pick(d.dividends_yield_current, d.dividends_yield),
    eps: n(d.earnings_per_share_diluted_ttm), fcfParAction: n(d.free_cash_flow_per_share_ttm), prixActuel: n(d.close),
    detteOCF: n(d.net_debt_fq) != null && n(d.cash_f_operating_activities_ttm) ? d.net_debt_fq / d.cash_f_operating_activities_ttm : null };
}
// Ratios sans sens hors 12 derniers mois (PER, P/FCF négatifs = non publiés) : jamais remplacés par une vieille valeur annuelle.
const TTM_ONLY = ['per', 'pFcf'];
function ttmOf(name){ const f = frozenOf(name); return f && f.ttm ? f.ttm : null; }
async function tvRowsFor(name, sym){
  const co = findCompany(name), s2 = (co && co.tv) || sym;
  let snap = null;
  if (s2 && typeof tvFetchSnapshot === 'function'){ try { snap = await tvFetchSnapshot(s2); } catch(e){ snap = null; } }
  const hist = snap ? rowsFromHistory(snap) : [];
  const logo = snap && snap.logoid ? 'https://s3-symbol-logo.tradingview.com/' + snap.logoid + '--big.svg' : '';
  const ttm = ttmFromSnap(snap);
  if (co && co.rows.length > 1) return { rows: mergeRows(slimRows(co.rows), hist), devise: co.devise, sym: s2, logo, ttm };
  if (!snap || typeof tvRowsFromSnapshot !== 'function') return co ? { rows: mergeRows(slimRows(co.rows), hist), devise: co.devise, sym: s2, logo, ttm } : null;
  const r = tvRowsFromSnapshot(s2, snap)[0];
  return { rows: mergeRows(slimRows([r]), hist), devise: r.devise || snap.currency || 'EUR', sym: s2, logo: logo || r.lienImage || '', ttm };
}
let tvBusy = false;
async function captureTv(){
  const d = doc(), v = ver(); if (!d || !v || RO || tvBusy) return;
  tvBusy = true; ui.tvMsg = 'Relevé des chiffres TradingView…'; tvBar();
  try {
    const sym = await tvSymbolFor(d.nom || d.titre, d.tv);
    const self = d.type === 'entreprise' ? await tvRowsFor(d.nom || d.titre, sym) : null;
    if (self && self.sym && !d.tv){ d.tv = self.sym; }
    if (self && self.logo && (!d.logo || /^data\/logos\//.test(d.logo))) d.logo = self.logo;
    const t = { hv: 3, at: new Date().toISOString(), sym: self ? self.sym : '', self: self ? { rows: self.rows, devise: self.devise, ttm: self.ttm || null } : null, others: {}, prices: null };
    // cours hebdomadaires (cartes « Cours de bourse »)
    if (t.sym){
      try {
        const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(t.sym) + '&from=2006-01-01&adj=1', { cache: 'no-store' }); const j = await r.json();
        const h = j.ok && j.data && j.data[t.sym];
        if (h && h.bars && h.bars.length > 5){
          const iso = ts => new Date(ts * 1000).toISOString().slice(0, 10);
          const w = typeof resampleWeekly === 'function' ? resampleWeekly(h.bars.map(b => iso(b[0])), h.bars.map(b => b[1])) : { dates: h.bars.map(b => iso(b[0])), closes: h.bars.map(b => b[1]) };
          t.prices = { dates: w.dates, closes: w.closes, ccy: h.ccy || (self && self.devise) || '' };
        }
      } catch(e){ /* sans cours : les cartes Cours de bourse le disent */ }
    }
    if (t.self && t.prices) t.self.rows = addYearEndPrices(t.self.rows, t.prices);
    // autres entreprises citées (comparatif, cartes Entreprise)
    const names = new Set(), symOf = {};
    Object.values(v.cards).forEach(c => { if (c.type === 'concurrent' && c.nom){ names.add(c.nom); if (c.sym) symOf[c.nom] = c.sym; } if (c.type === 'comparatif') compCols(c).forEach((n, i) => { if (!(i === 0 && (c.cols || [])[0] === '@self')) names.add(n); }); });
    for (const n of names){ try { const o = await tvRowsFor(n, await tvSymbolFor(n, symOf[n])); if (o) t.others[norm(n)] = { rows: o.rows, devise: o.devise, logo: o.logo || '', ttm: o.ttm || null }; } catch(e){} }
    v.tvData = t; ui.tvMsg = null; touch(); renderShell();
  } catch(e){ ui.tvMsg = '⚠ TradingView indisponible : ' + (e.message || 'erreur'); tvBar(); }
  tvBusy = false;
}
let oneTimer = null;
function captureOne(name){
  clearTimeout(oneTimer);
  oneTimer = setTimeout(async () => {
    const v = ver(); if (!v || !v.tvData || RO || !name || name.trim().length < 2) return;
    const k = norm(name); if (v.tvData.others && v.tvData.others[k] && v.tvData.others[k].ttm) return;
    try { const o = await tvRowsFor(name, await tvSymbolFor(name)); if (!o) return; v.tvData.others = v.tvData.others || {}; v.tvData.others[k] = { rows: o.rows, devise: o.devise, logo: o.logo || '', ttm: o.ttm || null }; touch(); renderBody(); } catch(e){}
  }, 900);
}
function tvBar(){ const el = $('awTvBar'); if (el) el.innerHTML = tvBarHtml(); }
function tvBarHtml(){
  const v = ver(), t = v && v.tvData;
  if (ui.tvMsg) return '<span class="aw-tvinfo">' + esc(ui.tvMsg) + '</span>';
  if (!t) return RO ? '' : '<span class="aw-tvinfo">Chiffres TradingView pas encore relevés</span>' + (isRo() ? '' : '<button type="button" class="at-btn sm" data-tvrefresh>↻ Relever</button>');
  return '<span class="aw-tvinfo" title="Les chiffres TradingView de cette version sont figés à cette date">TradingView · figé le ' + frDate(t.at) + (t.sym ? ' · ' + esc(t.sym) : '') + '</span>' + (isRo() ? '' : '<button type="button" class="at-btn sm" data-tvrefresh title="Relire les chiffres et le cours sur TradingView (remplace ceux de cette version)">↻ Actualiser</button>');
}


/* ---------- persistance ---------- */
async function load(){
  try { const p = await fetch('/api/ia/ping', { cache: 'no-store' }); const j = await p.json(); serverOk = !!(j && j.ok && j.v >= 12); } catch(e){ serverOk = false; }
  if (!serverOk){
    try {
      const r = await fetch('data/public/atelier.json?_=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('aucune copie publiée');
      D = await r.json(); D.docs = D.docs || {}; D.templates = {}; D.trash = [];
      RO = true; serverOk = true; loadErr = null; publishedAt = D.publishedAt || null;
      migrateAll();
    } catch(e){ D = null; }
    return;
  }
  try {
    const r = await fetch('/api/store/load?name=atelier', { cache: 'no-store' }); const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'lecture impossible');
    storeFile = j.file || '';
    D = j.data || { version: 1, revision: 0, docs: {}, templates: {}, trash: [] };
    D.docs = D.docs || {}; D.templates = D.templates || {}; D.trash = D.trash || [];
    loadErr = null; dirty = false; conflict = false; pendingDeleted = [];
    if (migrateAll()) markDirty();
  } catch(e){ loadErr = e.message; D = null; }
}
function markDirty(){
  if (RO) return;
  dirty = true; saveErr = null; statusLabel();
  clearTimeout(saveTimer); saveTimer = setTimeout(save, 700);
}
async function save(keepalive){
  if (!serverOk || !D || conflict || !dirty || RO) return;
  if (saving){ clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); return; }
  saving = true; dirty = false; statusLabel();
  const deleted = pendingDeleted.slice();
  const body = JSON.stringify(Object.assign({}, D, { revision: (D.revision || 0) + 1, baseRevision: D.revision || 0, deleted, savedAt: new Date().toISOString() }));
  try {
    const r = await fetch('/api/store/save?name=atelier', { method: 'POST', keepalive: !!keepalive && body.length < 60000, headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body });
    const j = await r.json().catch(() => ({}));
    // enregistrement refusé : ce qui est à l'écran part dans un fichier de secours (jamais perdu)
    if ((!r.ok || !j.ok) && window.wolfRescue && Date.now() - (window.__wolfRescued_atelier || 0) > 60000){ window.__wolfRescued_atelier = Date.now(); window.wolfRescue('atelier', body); }
    if (r.status === 409){ conflict = true; dirty = true; throw new Error('Le fichier a été modifié depuis un autre onglet (ton travail est gardé dans le dossier secours).'); }
    if (!r.ok || !j.ok) throw new Error(j.error || 'enregistrement refusé');
    D.revision = j.revision; lastSaved = new Date(); pendingDeleted = pendingDeleted.filter(x => !deleted.includes(x)); saveErr = null;
  } catch(e){ saveErr = e.message || 'erreur'; dirty = true; if (!conflict){ clearTimeout(saveTimer); saveTimer = setTimeout(save, 4000); } }
  saving = false; statusLabel();
  if (conflict) renderShell();
}
function statusLabel(){
  const el = $('atStatus'); if (!el) return;
  let t, c = '';
  if (RO){ el.textContent = '🌐 Lecture seule' + (publishedAt ? ' · publié le ' + frDate(publishedAt) : ''); el.className = 'at-status wait'; return; }
  if (conflict){ t = '⚠ Modifié dans un autre onglet'; c = 'err'; }
  else if (saveErr){ t = '⚠ Non enregistré : ' + saveErr + ' (nouvel essai…)'; c = 'err'; }
  else if (saving || dirty){ t = '… enregistrement'; c = 'wait'; }
  else t = lastSaved ? '💾 Enregistré à ' + lastSaved.toLocaleTimeString('fr-FR') : '💾 Tout est enregistré';
  el.textContent = t; el.className = 'at-status ' + c;
}
window.addEventListener('beforeunload', e => { if (dirty && D && !conflict && !RO){ save(true); e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) save(true); });

/* ---------- corbeille ---------- */
function trash(entry, label){
  entry.at = new Date().toISOString(); entry.label = label; entry.id = uid('t');
  D.trash.unshift(entry);
  ui.toast = { text: '🗑 ' + label + ' : mis à la corbeille', undo: entry.id }; showToast();
}
function restore(tid){
  const i = D.trash.findIndex(t => t.id === tid); if (i < 0) return;
  const t = D.trash[i]; let ok = false;
  if (t.kind === 'doc'){ if (!D.docs[t.data.id]){ D.docs[t.data.id] = t.data; migrateAll(); ok = true; } }
  else if (t.kind === 'template'){ D.templates[t.data.id] = t.data; ok = true; }
  else {
    const d = D.docs[t.docId], v = d && d.versions.find(x => x.id === t.verId);
    if (t.kind === 'version' && d){ d.versions.push(t.data); migrateAll(); ok = true; }
    else if (t.kind === 'card' && v){
      const sec = v.sections.find(s => s.id === t.secId) || v.sections[0];
      if (sec){ v.cards[t.data.id] = t.data; sec.cards.splice(Math.min(t.index, sec.cards.length), 0, t.data.id); ok = true; }
    } else if (t.kind === 'section' && v){
      t.cards.forEach(c => { v.cards[c.id] = c; });
      v.sections.splice(Math.min(t.index, v.sections.length), 0, t.data); ok = true;
    } else if (t.kind === 'fact' && d){ d.facts = d.facts || {}; d.facts[t.data.id] = t.data; ok = true; }
  }
  if (!ok){ ui.toast = { text: 'Impossible de restaurer : l\'emplacement d\'origine n\'existe plus (l\'élément reste dans la corbeille).' }; showToast(); return; }
  D.trash.splice(i, 1); markDirty();
  ui.toast = { text: '↶ Restauré' }; showToast(); renderShell();
}
function showToast(){
  let el = $('atToast'); if (!el){ el = document.createElement('div'); el.id = 'atToast'; el.className = 'at-toast'; document.body.appendChild(el); }
  const t = ui.toast; if (!t){ el.classList.remove('on'); return; }
  el.innerHTML = '<span>' + esc(t.text) + '</span>' + (t.undo ? '<button type="button" data-undo="' + t.undo + '">↶ Annuler</button>' : '');
  el.classList.add('on');
  const u = el.querySelector('[data-undo]'); if (u) u.onclick = () => restore(t.undo);
  clearTimeout(showToast.tm); showToast.tm = setTimeout(() => { el.classList.remove('on'); }, t.undo ? 9000 : 3500);
}

/* ---------- actions ---------- */
function createDoc(o){
  const tpl = D.templates[o.tpl] || BUILTIN[o.tpl] || BUILTIN.vide;
  const c = o.type === 'entreprise' ? findCompany(o.titre) : null;
  const d = { id: uid('d'), type: o.type, titre: o.titre, nom: c ? c.key : '', logo: o.logo || (c ? c.logo : ''), tv: c ? c.tv : '', secteur: o.secteur || (c ? c.secteur : ''), sousSecteur: o.sousSecteur || (c ? c.sousSecteur : ''),
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), versions: [], cur: null, facts: {} };
  const v = newVersion(tpl, 'Version 1 — ' + frDate(today()));
  d.versions.push(v); d.cur = v.id;
  // carte « Chaîne de valeur » du modèle : remplie toute seule si l'entreprise figure dans une chaîne prête
  if (o.type === 'entreprise'){ const k = vcChainFor(o.titre); if (k) Object.values(v.cards).forEach(x => { if (x.type === 'vchain' && !(x.steps || []).length) Object.assign(x, vcFromChain(k, o.titre)); }); }
  D.docs[d.id] = d; markDirty();
  return d;
}
function openDoc(id){
  if (!D.docs[id]) return;
  ui.docId = id; ui.edit = null; ui.big = null; ui.menu = null; ui.orgOpen = {}; ui.tvMsg = null;
  renderShell();
  const v = ver(); // hv 3 = relevé avec l'historique 20 ans, les cours ajustés et les 12 derniers mois : un relevé plus ancien est refait une fois
  if (v && (!v.tvData || (v.tvData.hv || 0) < 3) && !RO && serverOk && D.docs[id].type === 'entreprise') captureTv();
  const m = $('atMain'); if (m) m.scrollTop = 0;
}
function deleteDoc(id){
  const d = D.docs[id]; if (!d) return;
  delete D.docs[id]; pendingDeleted.push(id);
  if (ui.docId === id) ui.docId = null;
  trash({ kind: 'doc', data: d }, 'Dossier « ' + d.titre + ' »'); markDirty(); renderShell();
}
const secOf = (v, cid) => v.sections.find(s => s.cards.includes(cid));
// Sous-segments (2026-11-11) : une section principale peut avoir des sous-blocs (s.parent = id de la section mère), chacun avec
// SES cartes. Une sous-section dont la mère a été mise à la corbeille s'affiche comme une section normale (rien n'est masqué) et
// redevient sous-section si la mère est restaurée.
const isSub = (v, s) => !!(s.parent && v.sections.some(x => x.id === s.parent && !x.parent));
const subsOf = (v, m) => v.sections.filter(x => x.parent === m.id && x !== m);
const mainsOf = v => v.sections.filter(s => !isSub(v, s));
function orderedSections(v){ return mainsOf(v).flatMap(m => [m].concat(subsOf(v, m))); }
const secLabel = (v, s) => isSub(v, s) ? v.sections.find(x => x.id === s.parent).titre + ' › ' + s.titre : s.titre;
function addSubSection(m){
  const v = ver(), subs = subsOf(v, m), after = subs.length ? subs[subs.length - 1] : m;
  const s = { id: uid('s'), titre: 'Nouveau sous-segment', parent: m.id, hint: [], color: m.color, collapsed: false, cards: [] };
  v.sections.splice(v.sections.indexOf(after) + 1, 0, s); m.collapsed = false; touch(); return s;
}
function addCard(secId, type, o){
  const v = ver(), sec = v.sections.find(s => s.id === secId) || v.sections[0]; if (!sec) return null;
  const c = newCard(type, o || {});
  if (type === 'comparatif' && !c.cols) c.cols = ['@self'];
  if (type === 'comparatif' && !c.metrics) c.metrics = ['croissanceCA', 'margeOp', 'roic', 'per', 'pFcf'];
  if (type === 'kpi' && !c.bind && doc().type === 'entreprise' && findCompany(doc().nom || doc().titre)) c.bind = 'tv:ca';
  if ((type === 'barres' || type === 'courbes') && !c.mode) { if (findCompany(doc().nom || doc().titre)){ c.mode = 'tv'; c.keys = type === 'barres' ? ['ca'] : ['eps']; } else { c.mode = 'manuel'; c.labels = ['2022', '2023', '2024', '2025']; c.series = [{ name: 'Série 1', values: [], color: SERIES_COLORS[0] }]; } }
  if (type === 'donut' && !c.rows) c.rows = [{ label: 'Catégorie 1', v: null }, { label: 'Catégorie 2', v: null }];
  if (type === 'geo' && !c.rows) c.rows = [{ zone: 'Europe', v: null }, { zone: 'Amérique du Nord', v: null }, { zone: 'Asie-Pacifique', v: null }, { zone: 'Reste du monde', v: null }];
  if (type === 'these' && !c.phase) c.phase = Object.values(ver().cards).some(x => x.type === 'these' && x.phase !== 'finale' && x.id !== c.id) ? 'finale' : 'depart';
  if (type === 'bourse' && !ver().tvData && !RO) setTimeout(captureTv, 50);
  if (type === 'multicours'){ if (!c.cols) c.cols = ['@self'].concat(sec.cards.map(id => v.cards[id]).filter(x => x && x.type === 'concurrent' && x.nom).map(x => x.nom).slice(0, 5)); if (c.withConc == null) c.withConc = false; if (!c.range) c.range = '1a'; }
  if (type === 'vchain' && !c.steps){ const k = vcChainFor(doc().nom || doc().titre); if (k){ Object.assign(c, vcFromChain(k, doc().titre)); setTimeout(() => vcResolveLogos(c), 50); } else c.steps = []; }
  if (type === 'overlay'){ if (!c.keys) c.keys = ['fcfParAction', 'dividende']; if (!c.range) c.range = '10a'; if (!ver().tvData && !RO) setTimeout(captureTv, 50); }
  v.cards[c.id] = c; sec.cards.push(c.id); sec.collapsed = false;
  touch(); return c;
}
function deleteCard(cid){
  const v = ver(), sec = secOf(v, cid), c = v.cards[cid]; if (!sec || !c) return;
  const index = sec.cards.indexOf(cid); sec.cards.splice(index, 1); delete v.cards[cid];
  if (ui.edit === cid) ui.edit = null;
  trash({ kind: 'card', docId: doc().id, verId: v.id, secId: sec.id, index, data: c }, 'Carte « ' + (cardTitle(c) || TYPES[c.type].l) + ' »');
  touch(); renderBody();
}
function duplicateCard(cid){
  const v = ver(), sec = secOf(v, cid), c = v.cards[cid]; if (!sec || !c) return;
  const n = JSON.parse(JSON.stringify(c)); n.id = uid('c'); n.createdAt = new Date().toISOString();
  v.cards[n.id] = n; sec.cards.splice(sec.cards.indexOf(cid) + 1, 0, n.id); touch(); renderBody();
}
function moveCard(cid, toSec, beforeCid){
  const v = ver(), from = secOf(v, cid), to = v.sections.find(s => s.id === toSec); if (!from || !to || cid === beforeCid) return;
  from.cards.splice(from.cards.indexOf(cid), 1);
  const i = beforeCid ? to.cards.indexOf(beforeCid) : -1;
  if (i >= 0) to.cards.splice(i, 0, cid); else to.cards.push(cid);
  to.collapsed = false; touch(); renderBody();
}
function addSection(titre){
  const v = ver(); const s = { id: uid('s'), titre: titre || 'Nouvelle section', hint: [], color: PALETTE[v.sections.length % PALETTE.length], collapsed: false, cards: [] };
  v.sections.push(s); touch(); return s;
}
function deleteSection(sid){
  const v = ver(), i = v.sections.findIndex(s => s.id === sid); if (i < 0) return;
  const s = v.sections[i], cards = s.cards.map(id => v.cards[id]).filter(Boolean);
  v.sections.splice(i, 1); s.cards.forEach(id => { delete v.cards[id]; });
  trash({ kind: 'section', docId: doc().id, verId: v.id, index: i, data: s, cards }, 'Section « ' + s.titre + ' »' + (cards.length ? ' (' + cards.length + ' cartes)' : ''));
  touch(); renderBody();
}

/* ====================== RENDU GÉNÉRAL ====================== */
function page(){ return $(PAGE_ID); }
function destroyCharts(list){ list.forEach(c => { try { c.destroy(); } catch(e){} }); list.length = 0; }
function renderShell(){
  const pg = page(); if (!pg) return;
  destroyCharts(charts);
  if (!serverOk || !D){
    pg.innerHTML = '<div class="at-off"><h2>🗂 Atelier d\'analyses</h2><p>' + (loadErr ? 'Lecture impossible : ' + esc(loadErr) : location.protocol === 'https:' ? 'Aucune analyse n\'a encore été publiée en ligne (bouton « 🌐 Publier en ligne » sur le PC).' : 'Le serveur local ne répond pas, ou c\'est une ancienne version.') +
      '</p>' + (location.protocol === 'https:' ? '' : '<p>Ferme l\'appli puis relance le raccourci Bureau <b>« Wolf Analysis »</b>. Rien n\'est modifiable tant que la sauvegarde sur le disque n\'est pas disponible : aucune donnée ne reste seulement en mémoire.</p>') + '<button type="button" class="at-btn gold" id="atRetry">Réessayer</button></div>';
    $('atRetry').onclick = () => onShow(true); return;
  }
  const d = doc();
  pg.className = 'page' + (pg.classList.contains('active') ? ' active' : '') + ' at-page' + (ui.video ? ' at-video' : '') + (ui.side ? '' : ' at-noside') + (RO ? ' at-ro' : '');
  pg.innerHTML = (conflict ? '<div class="at-conflict">⚠ Ce fichier a été modifié depuis un autre onglet : tes dernières modifications ici ne sont pas enregistrées. <button type="button" class="at-btn" id="atReload">Recharger la dernière version</button></div>' : '') +
    '<div class="at-layout aw-layout"><aside class="at-side" id="atSide">' + sideHtml() + '</aside><section class="at-main aw-main" id="atMain">' + (d ? docHtml(d) : homeHtml()) + '</section></div>' +
    '<div id="atModalHost"></div><div id="awEditHost"></div>';
  wireShell();
  statusLabel();
  if (d) renderBody();
  if (ui.modal) renderModal();
  if (ui.edit) renderEditor();
}

/* ---------- répertoire (colonne de gauche) ---------- */
function docLogo(d, size){
  const st = 'width:' + size + 'px;height:' + size + 'px;';
  const ini = '<span class="at-logo at-logo-txt" style="' + st + '">' + esc(d.type === 'chaine' ? '🔗' : d.type === 'libre' ? '🧩' : (d.titre || '?').charAt(0).toUpperCase()) + '</span>';
  return d.logo ? '<img class="at-logo" style="' + st + '" src="' + esc(d.logo) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : ini;
}
function sideHtml(){
  const q = norm(ui.q), all = Object.values(D.docs).filter(d => !q || norm(d.titre + ' ' + d.sousSecteur + ' ' + sectorLabel(d.secteur)).includes(q));
  const row = d => '<button type="button" class="at-doc' + (d.id === ui.docId ? ' on' : '') + '" data-open="' + d.id + '">' + docLogo(d, 22) + '<span class="at-doc-t">' + esc(d.titre) + '</span>' +
    (d.versions.length > 1 ? '<small>v' + d.versions.length + '</small>' : '') + '</button>';
  const groups = sectors().map(s => ({ key: s.key, label: s.label })).concat([{ key: '', label: 'Sans secteur' }]);
  let html = '';
  groups.forEach(g => {
    const list = all.filter(d => (d.secteur || '') === g.key && d.type !== 'libre'); if (!list.length) return;
    const openG = q || ui.open['s:' + g.key] !== false;
    html += '<div class="at-grp"><button type="button" class="at-grp-h" data-tog="s:' + g.key + '">' + (openG ? '▾' : '▸') + ' ' + esc(g.label) + ' <small>' + list.length + '</small></button>';
    if (openG){
      const chains = list.filter(d => d.type === 'chaine'); if (chains.length) html += '<div class="at-sub-h">Chaînes de valeur</div>' + chains.map(row).join('');
      const subs = {}; list.filter(d => d.type === 'entreprise').forEach(d => { (subs[d.sousSecteur || ''] = subs[d.sousSecteur || ''] || []).push(d); });
      Object.keys(subs).sort((a, b) => a.localeCompare(b, 'fr')).forEach(s => { html += '<div class="at-sub-h">' + esc(s || 'Entreprises') + '</div>' + subs[s].sort((a, b) => a.titre.localeCompare(b.titre, 'fr')).map(row).join(''); });
    }
    html += '</div>';
  });
  const libres = all.filter(d => d.type === 'libre');
  if (libres.length) html += '<div class="at-grp"><div class="at-grp-h">Dossiers libres <small>' + libres.length + '</small></div>' + libres.map(row).join('') + '</div>';
  if (!all.length) html = '<p class="at-empty">' + (q ? 'Aucun dossier ne correspond.' : 'Aucun dossier pour l\'instant.') + '</p>';
  return '<div class="at-side-top"><button type="button" class="at-home" data-home>🗂 Atelier d\'analyses</button><div class="at-status" id="atStatus"></div>' +
    (RO ? '' : '<button type="button" class="at-btn gold wide" data-new>＋ Nouveau dossier</button>') + '<input type="search" class="at-search" id="atSearch" placeholder="Rechercher un dossier…" value="' + esc(ui.q) + '"></div><div class="at-tree">' + html + '</div>';
}

/* ---------- accueil ---------- */
function homeHtml(){
  const list = Object.values(D.docs).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const card = d => { const v = ver(d), nc = Object.keys(v.cards || {}).length;
    return '<button type="button" class="at-card" data-open="' + d.id + '">' + docLogo(d, 54) + '<b>' + esc(d.titre) + '</b><span>' + esc(DOC_LABEL[d.type]) + (d.secteur ? ' · ' + esc(sectorLabel(d.secteur)) : '') + '</span>' +
      '<small>' + (v.sections || []).length + ' sections · ' + nc + ' cartes · ' + d.versions.length + ' version' + (d.versions.length > 1 ? 's' : '') + '</small><small>Modifié le ' + frDate(d.updatedAt) + '</small></button>'; };
  const tpls = Object.values(D.templates);
  return '<div class="at-home-wrap"><div class="at-hero"><h2>Atelier d\'analyses</h2><p>Toutes tes analyses au même endroit, en cartes rangées par sections, avec une vue organigramme pour les vidéos. Tout est enregistré automatiquement dans un fichier sur ton ordinateur, avec des copies de secours.</p>' +
    (RO ? '' : '<div class="at-hero-btns"><button type="button" class="at-btn gold" data-new="entreprise">＋ Analyse d\'entreprise</button><button type="button" class="at-btn" data-new="chaine">＋ Chaîne de valeur</button><button type="button" class="at-btn" data-new="libre">＋ Dossier libre</button></div>') + '</div>' +
    (list.length ? '<h3 class="at-h3">Dossiers récents</h3><div class="at-cards">' + list.map(card).join('') + '</div>' : '') +
    (RO ? '' : '<h3 class="at-h3">Mes modèles de structure</h3><div class="at-tpls">' + (tpls.length ? tpls.map(t => '<div class="at-tpl"><b>' + esc(t.nom) + '</b><small>' + esc(DOC_LABEL[t.type] || '') + ' · ' + sectionsFromTemplate(t).length + ' sections</small><button type="button" class="at-x" data-deltpl="' + t.id + '" title="Supprimer ce modèle">✕</button></div>').join('')
      : '<p class="at-empty">Aucun modèle personnel. Ouvre un dossier, organise tes sections et tes cartes, puis « 💾 Modèle » : la structure sera proposée à chaque nouveau dossier.</p>') + '</div>' +
    '<h3 class="at-h3">Sauvegarde</h3><div class="at-save-box"><p>Fichier : <code>' + esc(storeFile || 'data/mes-portefeuilles/atelier.json') + '</code><br>Copies automatiques : toutes les 10 minutes (300 gardées), une par jour dans <code>Documents\\Wolf Analysis - sauvegardes</code>, et une copie figée chaque mois. Les images et PDF sont des fichiers séparés, jamais supprimés.</p>' +
    '<button type="button" class="at-btn" data-export>⬇ Télécharger une copie (.json)</button></div>' +
    '<h3 class="at-h3">Corbeille <small>(' + D.trash.length + ')</small></h3><div class="at-trash">' + (D.trash.length ? D.trash.slice(0, 80).map(t => '<div class="at-trash-row"><span>' + esc(t.label) + '</span><small>' + frDate(t.at) + '</small><button type="button" class="at-btn sm" data-restore="' + t.id + '">↶ Restaurer</button></div>').join('')
      : '<p class="at-empty">Vide. Tout ce que tu supprimes arrive ici et peut être restauré.</p>') + '</div>') + '</div>';
}

/* ---------- en-tête du dossier ---------- */
function docHtml(d){
  const v = ver(d), co = findCompany(d.nom || d.titre), fz = v.tvData && v.tvData.self, last = fz && fz.rows.length ? Object.assign({}, fz.rows[fz.rows.length - 1], { tvLiveAt: 1 }) : (co ? co.last : null);
  const chips = [d.secteur ? sectorLabel(d.secteur) : '', d.sousSecteur || '', DOC_LABEL[d.type]].filter(Boolean).map(t => '<span class="aw-chip">' + esc(t) + '</span>').join('') +
    '<span class="aw-chip gold">' + esc(v.label) + '</span>';
  const prix = d.type === 'entreprise' && window.PRIX_UI ? window.PRIX_UI.chip(d.titre) : '';
  let chain = '';
  if (d.chaine && D.docs[d.chaine.doc]) chain = '<button type="button" class="at-crumb" data-open="' + d.chaine.doc + '">🔗 ' + esc(D.docs[d.chaine.doc].titre) + '</button>';
  const cours = last && typeof last.prixActuel === 'number' ? '<div class="aw-price"><small>Cours</small><b>' + fmtVal(last.prixActuel, 'cur', fz ? fz.devise : co.devise) + '</b>' + (v.tvData ? '<span>au ' + frDate(v.tvData.at) + '</span>' : '') + '</div>' : '';
  return '<header class="aw-head">' + (ui.video ? '' : '<button type="button" class="at-btn ico" data-side title="Afficher / masquer le répertoire">☰</button>') + docLogo(d, 54) +
    '<div class="aw-head-t"><div class="aw-chips">' + chips + chain + prix + '</div><h1>' + esc(d.titre) + '</h1>' + (ui.video ? '' : '<div class="aw-tvbar" id="awTvBar">' + tvBarHtml() + '</div>') + '</div>' + cours + '</header>' +
    '<div class="aw-bar">' +
      '<span class="at-seg"><button type="button" class="' + (ui.view === 'grid' ? 'on' : '') + '" data-view="grid">Grille</button><button type="button" class="' + (ui.view === 'tour' ? 'on' : '') + '" data-view="tour">Parcours</button>' + (ecranList(v).length ? '<button type="button" class="' + (ui.view === 'ecrans' ? 'on' : '') + '" data-view="ecrans" title="Les écrans de la vidéo, un par un (← →, plein écran)">🎬 Écrans</button>' : '') + '</span>' +
      (ui.video ? '' : '<select class="at-sel" id="atVer" title="Version affichée">' + d.versions.map(x => '<option value="' + x.id + '"' + (x.id === v.id ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select>') +
      (isRo() ? '' : '<button type="button" class="at-btn sm" data-newver title="Copie complète de cette version, l\'ancienne reste intacte">＋ Version</button><button type="button" class="at-btn sm" data-import title="Importer une analyse (lots JSON du contrat wolf-atelier/2.1) dans une NOUVELLE version">📥 Importer</button><button type="button" class="at-btn sm" data-facts title="Les chiffres du dossier, utilisés par les cartes">📊 Données</button><button type="button" class="at-btn sm" data-savetpl title="Garder cette structure pour la réutiliser">💾 Modèle</button><button type="button" class="at-btn sm" data-props title="Nom, secteur, logo, version">⚙</button>') +
      (v.reg && (v.reg.notes || []).length && !RO ? '<button type="button" class="at-btn sm" data-prompteur title="Ouvre les notes « À dire » dans une fenêtre séparée (pas dans la page filmée)">🗒 À dire (' + v.reg.notes.length + ')</button>' : '') +
      '<span style="flex:1"></span>' +
      (ui.view === 'grid' ? '<button type="button" class="at-btn sm" data-allsec="0">Tout replier</button><button type="button" class="at-btn sm" data-allsec="1">Tout déplier</button>' : '') +
      (isRo() ? '' : '<button type="button" class="at-btn sm" data-addsec>＋ Section</button>') +
      (RO ? '' : '<button type="button" class="at-btn sm ' + (ui.video ? 'gold' : '') + '" data-video title="Masque tout l\'habillage pour la vidéo">' + (ui.video ? '✕ Quitter le mode vidéo' : '🎬 Mode vidéo') + '</button>') +
    '</div><div id="awBody"></div>';
}

/* ====================== CARTES ====================== */
function cardTitle(c){
  if (c.titre) return c.titre;
  if (c.type === 'profil') return c.nom || '';
  if (c.type === 'these') return c.phase === 'finale' ? 'Thèse finale' : 'Thèse de départ';
  if (c.type === 'thesecmp') return 'Thèse : avant / après';
  if (c.type === 'bourse') return 'Cours de bourse';
  if (c.type === 'multicours') return 'Cours comparés';
  if (c.type === 'overlay') return 'Cours et fondamentaux';
  if (c.type === 'kpi'){ const d = doc(); return c.bind ? bindLabel(d, c.bind) : (c.label || ''); }
  if (c.type === 'concurrent') return c.nom || '';
  if (c.type === 'vchain') return c.cname || 'Chaîne de valeur';
  if (c.type === 'ecran'){ const x = scrCtx(c); return x ? x.m.phrase : 'Écran'; }
  if (c.type === 'marche') return c.nom || 'Marché';
  if (c.type === 'acquisition') return c.cible ? 'Acquisition : ' + c.cible : 'Acquisition';
  if (TYPES[c.type] && TYPES[c.type].cat === 'Import') return TYPES[c.type].l;
  return '';
}
const sourceOf = (v, c) => c.srcId && v.cards[c.srcId] ? v.cards[c.srcId] : null;
function chromeHtml(c, body, foot, extraCls){
  const ro = isRo();
  const btns = '<span class="aw-cbtns"><button type="button" class="aw-kb" data-c-big title="Agrandir">' + ICO.expand + '</button>' +
    (ro ? '' : '<button type="button" class="aw-kb" data-c-menu title="Actions">' + ICO.dots + '</button>') + '</span>';
  const head = c.titre ? '<div class="aw-chead"><h3 class="aw-ct">' + esc(c.titre) + '</h3></div>' : '';
  return '<article class="aw-card sz-' + (c.collapsed ? 'z' : c.size || 's') + ' t-' + c.type + (c.titre ? '' : ' notitle') + (extraCls ? ' ' + extraCls : '') + '" data-cid="' + c.id + '"' + (ro ? '' : ' draggable="true"') + '>' + head + btns +
    '<div class="aw-cbody">' + body + '</div>' + (foot ? '<div class="aw-foot">' + foot + '</div>' : '') +
    (ro ? '' : '<span class="aw-resize" data-c-resize title="Glisser pour changer le format"></span>') + '</article>';
}
function collapsedHtml(c){
  const t = TYPES[c.type];
  return '<article class="aw-card sz-z" data-cid="' + c.id + '"' + (isRo() ? '' : ' draggable="true"') + '><button type="button" class="aw-zrow" data-c-unfold title="Déplier"><span class="aw-chev">' + ICO.chevR + '</span><b>' + esc(cardTitle(c) || t.l) + '</b><span class="aw-zval">' + esc(keyFigure(c)) + '</span></button>' +
    '<button type="button" class="aw-kb" data-c-big title="Agrandir">' + ICO.expand + '</button>' + (isRo() ? '' : '<button type="button" class="aw-kb" data-c-menu title="Actions">' + ICO.dots + '</button>') + '</article>';
}
// Le chiffre clé d'une carte (aperçu replié, organigramme).
function keyFigure(c){
  const d = doc();
  if (c.type === 'kpi'){ const r = kpiData(c); return r ? fmtVal(r.v, r.u, r.devise, r.d) : ''; }
  if (c.type === 'donut'){ const rows = (c.rows || []).filter(r => num(r.v) > 0), tot = rows.reduce((s, r) => s + num(r.v), 0); if (!tot) return ''; const top = rows.slice().sort((a, b) => num(b.v) - num(a.v))[0]; return top.label + ' ' + fr(num(top.v) / tot * 100, 0) + ' %'; }
  if (c.type === 'barres' || c.type === 'courbes'){ const s = seriesData(c, d); const f = s.sets[0]; if (!f) return ''; const n = f.values.length; return n ? s.labels[n - 1] + ' : ' + fmtVal(f.values[n - 1], f.u, f.devise) : ''; }
  if (c.type === 'comparatif') return (c.cols || []).length + ' entreprises';
  if (c.type === 'concurrent') return c.pays || '';
  if (c.type === 'source') return ({ pdf: 'PDF', web: 'Site web', article: 'Article', video: 'Vidéo' }[c.kind] || '') + (c.pages ? ' · ' + c.pages + ' p.' : '');
  if (c.type === 'bourse'){ const p = ver().tvData && ver().tvData.prices; return p && p.closes.length ? fr(p.closes[p.closes.length - 1], 2) + ' ' + curSym(p.ccy) : ''; }
  if (c.type === 'geo'){ const rows = (c.rows || []).filter(r => num(r.v) > 0), tot = rows.reduce((t, r) => t + num(r.v), 0); if (!tot) return ''; const top = rows.slice().sort((a, b) => num(b.v) - num(a.v))[0]; return top.zone + ' ' + fr(num(top.v) / tot * 100, 0) + ' %'; }
  if (c.type === 'profil') return [c.nom, c.poste].filter(Boolean).join(' · ');
  if (c.type === 'these') return c.phase === 'finale' ? 'Thèse finale' : 'Thèse de départ';
  if (c.type === 'thesecmp') return Object.values(c.verdicts || {}).filter(Boolean).length + ' / 7 verdicts';
  if (c.type === 'valorisation'){ const r = valoRes(c); const x = r.A.realiste; return x ? 'Prix max (réaliste) ' + fmtVal(x.Pmax, 'cur', coursNow().ccy) : 'incomplet'; }
  if (c.type === 'risque') return [RISK_L[c.probabilite], RISK_L[c.gravite]].filter(Boolean).map((x, i) => (i ? 'gravité ' : 'probabilité ') + x).join(' · ');
  if (c.type === 'decision') return (VERDICT_L[c.verdict] || [c.verdict || ''])[0];
  if (c.type === 'score'){ const n = (c.criteres || []).filter(k => isFinite(k.note)); return n.length ? fr(n.reduce((t, k) => t + k.note, 0) / n.length, 1) + ' / 10' : ''; }
  if (c.type === 'chronologie') return (c.evenements || []).length + ' événements';
  if (c.type === 'ecran'){ const x = scrCtx(c); return x ? x.m.visuel : ''; }
  return plain(c.html).slice(0, 60);
}
function kpiData(c){
  const d = doc();
  if (c.bind){ const r = resolveBind(d, c.bind); if (r) return r; }
  return { v: num(c.value), prev: num(c.prev), label: c.label || 'Indicateur', u: c.unit || '', d: null, devise: '', src: c.source || '', period: c.period || '', series: null };
}
function sparkSvg(vals, color, h){
  vals = (vals || []).filter(x => x != null && isFinite(x)); if (vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), rg = mx - mn || 1, W = 200;
  const pts = vals.map((v, i) => (i / (vals.length - 1) * W).toFixed(1) + ',' + (h - 3 - (v - mn) / rg * (h - 6)).toFixed(1)).join(' ');
  return '<svg class="aw-spark" viewBox="0 0 ' + W + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>';
}
function deltaHtml(r){
  if (r.v == null || r.prev == null || !isFinite(r.prev) || r.prev === 0) return '';
  const pts = r.u === '%' || r.u === 'x';
  const dv = pts ? r.v - r.prev : (r.v / r.prev - 1) * 100;
  const good = r.low ? dv < 0 : dv >= 0;
  return '<span class="aw-delta ' + (good ? 'pos' : 'neg') + '">' + (dv >= 0 ? '+' : '') + fr(dv, 1) + (pts ? (r.u === '%' ? ' pt' : 'x') : ' %') + '</span>';
}
function cardHtml(c){
  if (c.collapsed) return collapsedHtml(c);
  const d = doc(), v = ver(), src = sourceOf(v, c);
  let body = '', foot = '';
  const srcFoot = src ? '<button type="button" class="aw-srcchip" data-c-big="' + src.id + '">📄 ' + esc(src.titre || 'Source') + '</button>' : (c.source ? '<span>' + esc(c.source) + '</span>' : '');
  switch (c.type){
    case 'texte':
      body = (c.date ? '<span class="aw-date">' + frDate(c.date) + '</span>' : '') + '<div class="aw-text">' + (clean(c.html) || '<span class="at-faint">' + (isRo() ? '' : 'Vide — ⋯ › Modifier pour écrire.') + '</span>') + '</div>';
      foot = srcFoot; break;
    case 'image': {
      const im = (c.imgs || [])[0];
      body = '<div class="aw-imgbox">' + (im ? '<img src="' + esc(mediaUrl(im.f)) + '" alt="" loading="lazy">' : '<span>Aucune image</span>') + (c.date ? '<span class="aw-date over">' + frDate(c.date) + '</span>' : '') + ((c.imgs || []).length > 1 ? '<span class="aw-more">+' + (c.imgs.length - 1) + '</span>' : '') + '</div>' +
        (plain(c.html) ? '<div class="aw-text sm">' + clean(c.html) + '</div>' : '');
      foot = srcFoot; break;
    }
    case 'citation':
      body = '<div class="aw-quote-mark">«</div><div class="aw-quote">' + (clean(c.html) || '<span class="at-faint">Ta phrase clé…</span>') + '</div>';
      foot = '<span class="aw-quote-l">' + esc(c.titre || '') + (c.date ? ' · ' + frDate(c.date) : '') + '</span>'; break;
    case 'kpi': {
      const r = kpiData(c);
      body = '<div class="aw-kpi-l">' + esc(r.label) + (r.period ? ' <span>' + esc(r.period) + '</span>' : '') + '</div><div class="aw-kpi-v">' + fmtVal(r.v, r.u, r.devise, r.d) + '</div>' +
        '<div class="aw-kpi-d">' + deltaHtml(r) + (r.prev != null ? '<span class="at-faint">avant : ' + fmtVal(r.prev, r.u, r.devise, r.d) + '</span>' : '') + '</div>' + (r.series ? sparkSvg(r.series.values.slice(-10), '#D9A441', 40) : '');
      foot = c.bind ? '' : (r.src ? '<span>' + esc(r.src) + '</span>' : '');
      if (c.bind && r.known === false) foot = '<span class="aw-warn">' + (ver().tvData ? 'pas de chiffre TradingView' : 'chiffres TradingView pas encore relevés') + '</span>';
      if (r.reg){ if (r.v == null) body = body.replace('<div class="aw-kpi-v">—</div>', '<div class="aw-kpi-v nd">non disponible</div>'); foot = pastille(r.reg.item, r.reg.kind, r.reg.pt) + (r.src ? '<span>' + esc(r.src) + '</span>' : ''); }
      break;
    }
    case 'donut': {
      const rows = (c.rows || []).filter(r => num(r.v) > 0), tot = rows.reduce((s, r) => s + num(r.v), 0);
      body = tot ? '<div class="aw-donut"><div class="aw-donut-c"><canvas data-chart="' + c.id + '"></canvas><div class="aw-donut-t"><b>' + fr(tot, tot >= 100 ? 0 : 1) + '</b><span>' + esc(c.unit || '') + '</span></div></div><div class="aw-legend">' +
        rows.map((r, i) => '<div><span class="aw-dot" style="background:' + (r.color || SERIES_COLORS[i % SERIES_COLORS.length]) + '"></span><span class="lb">' + esc(r.label) + '</span><b>' + fr(num(r.v) / tot * 100, 0) + ' %</b></div>').join('') + '</div></div>'
        : '<p class="at-faint">Ajoute des catégories et leurs montants (⋯ › Modifier).</p>';
      foot = srcFoot; break;
    }
    case 'barres': case 'courbes': {
      const s = seriesData(c, d);
      body = s.labels.length ? yrsSeg(c) + '<div class="aw-chart"><canvas data-chart="' + c.id + '"></canvas></div>' : '<p class="at-faint">' + (c.mode === 'tv' ? (ver().tvData ? 'Pas d\'historique TradingView pour ce chiffre.' : 'Chiffres TradingView en cours de relevé…') : 'Saisis les années et les valeurs (⋯ › Modifier).') + '</p>';
      foot = srcFoot + regSeriesFoot(c); break;
    }
    case 'valorisation': body = valoHtml(c, false); break;
    case 'risque': body = riskHtml(c, false); break;
    case 'marche': body = marcheHtml(c, false); break;
    case 'acquisition': body = acqHtml(c, false); break;
    case 'chronologie': body = chronoHtml(c, false); break;
    case 'decision': body = decisionHtml(c, false); break;
    case 'score': body = scoreHtml(c, false); break;
    case 'ecran': body = scrBox(c, 'card'); break;
    case 'comparatif': body = compTableHtml(c, false); foot = srcFoot; break;
    case 'bourse': body = bourseHtml(c, false); break;
    case 'multicours': body = mcHtml(c, false); break;
    case 'overlay': body = overlayHtml(c, false); break;
    case 'geo': body = geoHtml(c, false); foot = srcFoot; break;
    case 'profil': body = profilHtml(c, false); break;
    case 'these': body = theseHtml(c, false); break;
    case 'thesecmp': body = theseCmpHtml(c, false); break;
    case 'concurrent': body = concHtml(c, false); break;
    case 'vchain': body = vcHtml(c, false); break;
    case 'source': body = srcHtml(c, false, v); break;
  }
  return chromeHtml(c, body, foot);
}
// Colonnes : celles choisies, puis (sauf si décoché) les entreprises des cartes « Entreprise » du dossier : ajouter un
// concurrent l'ajoute aussi au comparatif.
function compCols(c){
  const d = doc(), v = ver();
  const cols = (c.cols || []).map(n => n === '@self' ? (d.nom ? (typeof fmpDisplayName === 'function' ? fmpDisplayName(d.nom) : d.nom) : d.titre) : n).filter(Boolean);
  if (c.withConc !== false && v) Object.values(v.cards).forEach(x => { if (x.type === 'concurrent' && x.nom && !cols.some(n => norm(n) === norm(x.nom))) cols.push(x.nom); });
  return cols;
}
/* Tableau comparatif (refait le 2026-11-12 à la demande de l'utilisateur) : entreprises EN LIGNES (colonne de gauche), ratios EN
   COLONNES, cases VIDES remplies à la main (les chiffres TradingView pré-remplis étaient faux pour lui). Valeurs saisies dans
   c.vals[nom normalisé][clé] (texte tel que tapé, rangé par NOM et plus par position : retirer une entreprise ne décale rien).
   Ratios : ceux de TVF + ratios libres c.custom [{k:'x…', l, u, dir:'high'|'low'|''}]. c.auto = proposer TradingView dans les
   cases vides (désactivé par défaut, affiché en gris « à vérifier »). Coller un tableau (Word, Google Docs, Excel) dans une case
   remplit les cases à partir de celle-ci (lignes = entreprises, colonnes = ratios). Les anciennes corrections c.over (rangées par
   position) sont reprises une fois dans c.vals. */
function cmpMetric(c, k){
  if (TVF[k]) return { l: TVF[k].l, u: TVF[k].u, d: TVF[k].d, low: !!TVF[k].low, dir: TVF[k].low ? 'low' : 'high' };
  const x = (c.custom || []).find(m => m.k === k); if (!x) return null;
  return { l: x.l || 'Ratio', u: x.u || '', d: 2, low: x.dir === 'low', dir: x.dir || '' };
}
function cmpMetrics(c){ return (c.metrics || []).filter(k => cmpMetric(c, k)); }
function cmpMigrate(c, cols){
  if (c.vals) return;
  c.vals = {};
  Object.keys(c.over || {}).forEach(k => (c.over[k] || []).forEach((x, i) => { if (x != null && x !== '' && cols[i]){ const n = norm(cols[i]); c.vals[n] = c.vals[n] || {}; c.vals[n][k] = String(x).replace('.', ','); } }));
}
const cmpRaw = (c, name, k) => { const r = c.vals && c.vals[norm(name)]; return r && r[k] != null && r[k] !== '' ? String(r[k]) : ''; };
// Valeur numérique d'une case : saisie à la main, sinon (seulement si c.auto) TradingView.
function compValue(c, colName, key, ci){
  const raw = cmpRaw(c, colName, key); if (raw) return num(raw);
  if (!c.auto || !TVF[key]) return null;
  return compAuto(c, colName, key, ci);
}
function compAuto(c, colName, key, ci){
  const self = ci === 0 && (c.cols || [])[0] === '@self';
  if (c.period !== 'fy'){ const t = ttmOf(self ? null : colName); if (t && (t[key] != null || TTM_ONLY.includes(key))) return t[key]; }
  const s = getSeries(self ? null : colName, key); return s.values.length ? s.values[s.values.length - 1] : null;
}
const unitHint = u => u === '%' ? ' (%)' : u === 'x' ? ' (x)' : u === 'cur' ? ' (par action)' : u === 'Mcur' ? ' (M)' : u && u !== 'M' ? ' (' + u + ')' : '';
function compTableHtml(c, big){
  const cols = compCols(c), metrics = cmpMetrics(c), ro = isRo();
  if (!cols.length || !metrics.length) return '<p class="at-faint">Ajoute des entreprises et des ratios (⋯ › Modifier).</p>';
  cmpMigrate(c, cols);
  // meilleure / moins bonne valeur de chaque colonne (seulement quand le sens est connu)
  const stat = {};
  metrics.forEach(k => { const m = cmpMetric(c, k), ok = cols.map((n, i) => compValue(c, n, k, i)).filter(x => x != null);
    stat[k] = !m.dir || ok.length < 2 ? {} : { best: m.low ? Math.min(...ok) : Math.max(...ok), worst: ok.length > 2 ? (m.low ? Math.max(...ok) : Math.min(...ok)) : null }; });
  const head = '<tr><th class="co">Entreprise</th>' + metrics.map(k => { const m = cmpMetric(c, k); return '<th title="' + esc(m.l) + '">' + esc((k === 'croissanceCA' ? 'Croissance du CA' : m.l)) + '<small>' + esc(unitHint(m.u)) + '</small></th>'; }).join('') + '</tr>';
  const rows = cols.map((n, i) => {
    const co = findCompany(n), fz = frozenOf(n), logo = (fz && fz.logo) || (co ? co.logo : ''), me = i === 0 && (c.cols || [])[0] === '@self';
    return '<tr class="' + (me ? 'me' : '') + '"><td class="co">' + (logo ? '<img src="' + esc(logo) + '" alt="" class="aw-tlogo">' : '<span class="aw-tlogo t">' + esc(n.slice(0, 2).toUpperCase()) + '</span>') + '<span>' + esc(n) + '</span></td>' +
      metrics.map((k, j) => {
        const m = cmpMetric(c, k), raw = cmpRaw(c, n, k), v = compValue(c, n, k, i), auto = !raw && v != null;
        const cl = v == null ? '' : v === stat[k].best ? 'best' : v === stat[k].worst ? 'worst' : '';
        const shown = raw ? (num(raw) != null ? fmtVal(num(raw), m.u, deviseOf(me ? null : n), m.d) : raw) : auto ? fmtVal(v, m.u, deviseOf(me ? null : n), m.d) : '';
        if (ro) return '<td><span class="' + cl + (auto ? ' auto' : '') + '">' + esc(shown || '—') + '</span></td>';
        return '<td class="' + cl + '"><input class="aw-cin' + (auto ? ' auto' : '') + '" data-cmp="' + esc(k) + '|' + esc(norm(n)) + '" data-r="' + i + '" data-c="' + j + '" value="' + esc(raw) + '" placeholder="' + esc(auto ? fr(v, m.d) : '') + '" title="' + esc(n + ' · ' + m.l + (auto ? ' · proposé par TradingView, à vérifier' : '')) + '"></td>';
      }).join('') + '</tr>';
  }).join('');
  return '<div class="aw-tscroll"><table class="aw-table aw-cmp' + (big ? ' big' : '') + '"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
}
// Saisie dans une case (carte ou vue agrandie). Retourne true si quelque chose a changé.
// Panneau « Modifier » : les valeurs du tableau, une fiche par entreprise (lisible dans un panneau étroit), un champ par ratio.
function cmpEditorValues(c, cols){
  const metrics = cmpMetrics(c); if (!cols.length || !metrics.length) return '';
  cmpMigrate(c, cols);
  return '<b class="aw-ed-h">Valeurs du tableau</b><p class="at-faint">Tape un nombre (14,2) ou un texte court (« non publié »). Une case vide reste vide. Tu peux aussi coller un tableau entier dans une case.</p>' +
    cols.map((n, i) => '<div class="aw-cmp-ed"><b>' + esc(n) + ((c.cols || [])[0] === '@self' && i === 0 ? ' <span class="at-faint">(ce dossier)</span>' : '') + '</b><div class="aw-ed-grid">' +
      metrics.map((k, j) => { const m = cmpMetric(c, k), auto = !cmpRaw(c, n, k) && c.auto ? compAuto(c, n, k, i) : null;
        return '<label>' + esc(m.l) + esc(unitHint(m.u)) + '<input class="at-in aw-cin-ed" data-cmpv="' + esc(k) + '|' + esc(norm(n)) + '" data-r="' + i + '" data-c="' + j + '" value="' + esc(cmpRaw(c, n, k)) + '" placeholder="' + esc(auto != null ? fr(auto, m.d) : '') + '"></label>'; }).join('') +
      '</div></div>').join('');
}
function cmpSet(c, k, n, value){
  c.vals = c.vals || {}; const r = c.vals[n] = c.vals[n] || {}, t = String(value || '').trim();
  if ((r[k] || '') === t) return false;
  if (t) r[k] = t; else delete r[k];
  return true;
}
// Coller un tableau : lignes = entreprises, colonnes = ratios, à partir de la case visée.
function cmpPaste(c, input, text){
  const lines = String(text || '').replace(/\r/g, '').split('\n').filter((l, i, a) => l !== '' || i < a.length - 1);
  if (lines.length < 2 && !lines[0].includes('\t')) return false;
  const cols = compCols(c), metrics = cmpMetrics(c), r0 = +input.dataset.r, c0 = +input.dataset.c;
  lines.forEach((l, i) => l.split('\t').forEach((cell, j) => { const n = cols[r0 + i], k = metrics[c0 + j]; if (n && k) cmpSet(c, k, norm(n), cell.replace(/ /g, ' ')); }));
  return true;
}
function cmpWire(host, getCard, after){
  const focusKey = () => { const a = document.activeElement; return a && a.dataset && a.dataset.cmp ? a.dataset.cmp : null; };
  host.addEventListener('change', e => {
    const inp = e.target.closest && e.target.closest('.aw-cin'); if (!inp || isRo()) return;
    const c = getCard(inp); if (!c) return;
    const [k, n] = inp.dataset.cmp.split('|');
    if (!cmpSet(c, k, n, inp.value)) return;
    touch(); const f = focusKey(); after(c); if (f){ const x = document.querySelector('.aw-cin[data-cmp="' + CSS.escape(f) + '"]'); if (x) x.focus(); }
  });
  host.addEventListener('paste', e => {
    const inp = e.target.closest && e.target.closest('.aw-cin'); if (!inp || isRo()) return;
    const c = getCard(inp); if (!c) return;
    if (!cmpPaste(c, inp, (e.clipboardData || window.clipboardData).getData('text/plain'))) return;
    e.preventDefault(); touch(); after(c);
  });
}
// Chiffre d'une carte Entreprise : valeur saisie à la main, sinon 12 derniers mois TradingView, sinon dernier exercice.
const CONC_KEYS = ['ca', 'croissanceCA', 'margeOp', 'margeNette', 'roic', 'per', 'pFcf', 'rendementDiv', 'detteOCF'];
function concVal(c, k){
  const o = c.over && c.over[k]; if (o != null && o !== '') return num(o);
  const t = ttmOf(c.nom); if (t && (t[k] != null || TTM_ONLY.includes(k))) return t[k];
  const s = getSeries(c.nom, k); return s.values.length ? s.values[s.values.length - 1] : null;
}
function concHtml(c, big){
  const co = findCompany(c.nom), fz = frozenOf(c.nom), logo = c.logo || (fz && fz.logo) || (co ? co.logo : '') || '', linked = c.docId && D.docs[c.docId] ? D.docs[c.docId] : Object.values(D.docs).find(x => x.type === 'entreprise' && norm(x.titre) === norm(c.nom) && x.id !== ui.docId);
  const keys = big ? ['ca', 'croissanceCA', 'margeOp', 'roic', 'per', 'pFcf', 'rendementDiv', 'detteOCF'] : ['margeOp', 'croissanceCA', 'per'];
  const known = knownData(c.nom || '?');
  const hasOver = c.over && Object.values(c.over).some(x => x != null && x !== '');
  const metrics = known || hasOver ? '<div class="aw-cmetrics' + (big ? ' big' : '') + '">' + keys.map(k => { const v = concVal(c, k), mine = c.over && c.over[k] != null && c.over[k] !== ''; return '<div' + (mine ? ' class="mine" title="Valeur saisie à la main"' : '') + '><b>' + fmtVal(v, TVF[k].u, deviseOf(c.nom), TVF[k].d) + '</b><span>' + esc(k === 'croissanceCA' && ttmOf(c.nom) ? 'Croissance du CA (12 mois)' : TVF[k].l) + '</span></div>'; }).join('') + '</div>' +
    (big ? '<p class="aw-note">' + (ttmOf(c.nom) ? '12 derniers mois (4 trimestres glissants), TradingView' : 'Dernier exercice, TradingView') + (hasOver ? ' · ✎ = saisi à la main' : '') + '</p>' : '') : '';
  return '<div class="aw-conc-top"><div class="aw-conc-logo">' + (logo ? '<img src="' + esc(logo) + '" alt="">' : '<span>' + esc((c.nom || '?').slice(0, 2).toUpperCase()) + '</span>') + '</div><div><div class="aw-conc-n">' + esc(c.nom || 'Entreprise') + '</div><div class="aw-conc-s">' + esc([c.pays, c.role].filter(Boolean).join(' · ')) + '</div></div></div>' +
    (c.tags ? '<div class="aw-tags">' + String(c.tags).split(',').map(t => t.trim()).filter(Boolean).map(t => '<span>' + esc(t) + '</span>').join('') + '</div>' : '') + metrics +
    ((c.imgs || []).length ? (big ? '<div class="aw-big-imgs">' + c.imgs.map(im => '<figure><img src="' + esc(mediaUrl(im.f)) + '" alt="">' + (im.leg ? '<figcaption>' + esc(im.leg) + '</figcaption>' : '') + '</figure>').join('') + '</div>' : '<div class="aw-conc-img"><img src="' + esc(mediaUrl(c.imgs[0].f)) + '" alt="" loading="lazy">' + (c.imgs[0].leg ? '<span>' + esc(c.imgs[0].leg) + '</span>' : '') + '</div>') : '') +
    (c.forces ? '<div class="aw-fw"><b class="pos">Forces</b><p>' + esc(c.forces) + '</p></div>' : '') + (c.faiblesses ? '<div class="aw-fw"><b class="neg">Faiblesses</b><p>' + esc(c.faiblesses) + '</p></div>' : '') +
    (big && known ? '<div class="aw-chart big2"><canvas data-chart="conc-' + c.id + '"></canvas></div>' : '') +
    (linked ? '<button type="button" class="aw-linkbtn" data-open="' + linked.id + '">Ouvrir son dossier ›</button>' : '');
}
/* ---------- Carte « Chaîne de valeur » (2026-11-11) : maillons de gauche à droite, sociétés avec logos TradingView,
   l'entreprise du dossier entourée d'or, et la chaîne globale dans laquelle elle s'insère (bandeau du haut). ---------- */
function firstWord(s){ return norm(s).split(/[\s.,()&]+/).filter(Boolean)[0] || ''; }
function vcFromChain(id, focus){ const ch = CHAINES[id]; if (!ch) return null; return JSON.parse(JSON.stringify({ chain: id, cname: ch.titre, focus: focus || '', parent: ch.parent || null, steps: ch.steps })); }
function vcFromDoc(id){
  const d = D.docs[id], v = d && (d.versions.find(x => x.id === d.cur) || d.versions[d.versions.length - 1]); if (!v || !v.sections) return null;
  const fz = v.tvData && v.tvData.others || {};
  return { chainDoc: id, cname: d.titre, focus: '', parent: null, steps: v.sections.filter(s => !/actualite|source|vue d'ensemble/.test(norm(s.titre))).map(s => ({ titre: s.titre, note: (s.hint || [])[0] || '',
    cos: s.cards.map(cid => v.cards[cid]).filter(x => x && x.type === 'concurrent' && x.nom).map(x => ({ nom: x.nom, sym: x.sym || '', role: x.role || '', logo: x.logo || (fz[norm(x.nom)] && fz[norm(x.nom)].logo) || '' })) })).filter(s => s.cos.length || s.note) };
}
// Chaîne prête où figure l'entreprise (la plus précise d'abord : « cables » avant « electrification »)
function vcChainFor(name){ const w = firstWord(name); if (w.length < 3) return null; return Object.keys(CHAINES).find(k => CHAINES[k].steps.some(s => s.cos.some(co => co.sym && firstWord(co.nom) === w))) || null; }
function vcSources(){ return Object.values(CHAINES).map(ch => ({ key: 'b:' + ch.id, l: ch.short })).concat(Object.values(D.docs).filter(x => x.type === 'chaine').map(x => ({ key: 'd:' + x.id, l: '🔗 ' + x.titre }))); }
function vcImportInto(c, key){
  const d = doc(), data = key.startsWith('b:') ? vcFromChain(key.slice(2), d.type === 'entreprise' ? d.titre : '') : vcFromDoc(key.slice(2)); if (!data) return;
  let t = c;
  if (c.steps && c.steps.length){ const sec = secOf(ver(), c.id); t = addCard(sec ? sec.id : null, 'vchain', { steps: [] }); if (!t) return; }
  Object.assign(t, data); touch(); renderBody(); vcResolveLogos(t);
  ui.toast = { text: '🔗 Chaîne « ' + data.cname + ' » importée' + (t !== c ? ' dans une nouvelle carte' : '') }; showToast();
}
let vcTimer = null; const vcBusy = {};
async function vcResolveLogos(c){
  if (RO || !serverOk || vcBusy[c.id]) return; vcBusy[c.id] = true; let ch = false;
  try { for (const s of c.steps || []) for (const co of s.cos || []){
    if (co.logo || co.nc || co.tried) continue; co.tried = true; ch = true;
    if (!co.sym) co.sym = await tvSymbolFor(co.nom);
    if (co.sym) co.logo = await tvLogo(co.sym);
  } } finally { vcBusy[c.id] = false; }
  if (ch){ touch(); refreshCard(c); }
}
// « ＋ Cartes Entreprise » : les sociétés cotées d'un maillon deviennent des cartes Entreprise (section Concurrence, sinon celle de la carte)
function vcConcCards(c, k){
  const v = ver(), st = (c.steps || [])[k]; if (!st) return;
  const sec = (v.sections.find(s => /^concurrence/.test(norm(s.titre))) || v.sections.find(s => /concurrents?/.test(norm(s.titre)))) || secOf(v, c.id); if (!sec) return;
  const fw = firstWord(c.focus || doc().titre), have = new Set(Object.values(v.cards).filter(x => x.type === 'concurrent').map(x => norm(x.nom))), added = [];
  st.cos.filter(co => co.sym && firstWord(co.nom) !== fw && !have.has(norm(co.nom))).forEach(co => { addCard(sec.id, 'concurrent', { nom: co.nom, sym: co.sym, role: co.role || st.titre, logo: co.logo || '' }); added.push(co); });
  ui.toast = { text: added.length ? '＋ ' + added.length + ' carte' + (added.length > 1 ? 's' : '') + ' Entreprise dans « ' + sec.titre + ' »' : 'Ces sociétés ont déjà leur carte Entreprise' }; showToast();
  closeBig(); renderBody();
  if (added.length && v.tvData && !RO) (async () => { for (const co of added){ try { const o = await tvRowsFor(co.nom, co.sym); if (o){ v.tvData.others = v.tvData.others || {}; v.tvData.others[norm(co.nom)] = { rows: o.rows, devise: o.devise, logo: o.logo || '', ttm: o.ttm || null }; } } catch(e){} } touch(); renderBody(); })();
}
function vcHtml(c, big){
  const steps = c.steps || [];
  if (!steps.length) return '<p class="at-faint">Importe une chaîne de valeur prête, ou construis-la maillon par maillon (⋯ › Modifier).</p>' + (isRo() ? '' : '<div class="aw-vc-imp">' + vcSources().map(x => '<button type="button" class="at-btn sm" data-vc-imp="' + esc(x.key) + '">' + esc(x.l) + '</button>').join('') + '</div>');
  // Deux vues validées le 2026-11-11 (maquette https://claude.ai/artifact/FrPPWmmqRoepe2tbtmrf2X) : « Flux » (style C : maillons
  // en flèches, sociétés en colonnes, bande or là où intervient l'entreprise) et « Au centre » (style B : l'entreprise au milieu,
  // fournisseurs à gauche, partenaires et clients à droite). Carte : Flux par défaut (c.view) ; vue agrandie : Au centre (c.bigView).
  const d = doc(), focusName = c.focus || (d && d.type === 'entreprise' ? d.titre : ''), fw = firstWord(focusName);
  const shortName = focusName ? String(focusName).split(/[\s.,(]+/)[0] : '';
  const isMe = co => !!fw && firstWord(co.nom) === fw;
  const fIdx = steps.map((s, k) => (s.cos || []).some(isMe) ? k : -1).filter(k => k >= 0);
  const view = fIdx.length ? (big ? (c.bigView || 'centre') : (c.view || 'flux')) : 'flux';
  const par = c.parent && c.parent.steps ? '<div class="aw-vt-gl">Chaîne globale : ' + esc(c.parent.titre) + '</div><div class="aw-vt-global">' + c.parent.steps.map((t, i) => '<div class="aw-vt-gs' + ((c.parent.at || []).includes(i) ? ' on' : '') + '">' + esc(t) + '</div>').join('') + '</div>' : '';
  const logoOf = (co, cls) => '<span class="aw-vt-logo' + (isMe(co) ? ' me' : '') + (co.logo ? '' : ' nc') + (cls ? ' ' + cls : '') + '">' + (co.logo ? '<img src="' + esc(co.logo) + '" alt="" loading="lazy">' : esc(co.nom.slice(0, 2).toUpperCase())) + '</span>';
  const tip = co => esc(co.nom + (co.role ? ' · ' + co.role : '') + (co.sym ? ' · ' + co.sym : ' · non cotée'));
  const nmCls = co => 'aw-vt-n' + (isMe(co) ? ' me' : '') + (co.sym ? '' : ' nc');
  const concBtn = k => big && !isRo() && (steps[k].cos || []).some(co => co.sym && !isMe(co)) ? '<button type="button" class="at-btn sm aw-vt-add" data-vc-conc="' + k + '" title="Ajoute les sociétés cotées de ce maillon comme cartes Entreprise (logo et chiffres TradingView)">＋ Cartes Entreprise</button>' : '';
  const more = rest => rest.length ? '<div class="aw-vf-co" title="' + esc(rest.map(x => x.nom).join(', ')) + '"><span class="aw-vt-logo more">+' + rest.length + '</span><span class="aw-vt-n nc">autres</span></div>' : '';
  const toggle = fIdx.length ? '<span class="aw-range aw-vt-views"><button type="button" data-vc-view="flux" class="' + (view === 'flux' ? 'on' : '') + '">Flux</button><button type="button" data-vc-view="centre" class="' + (view === 'centre' ? 'on' : '') + '">' + esc(shortName || 'Entreprise') + ' au centre</button></span>' : '';
  const head = '<div class="aw-vt-top">' + (c.titre || big ? '<span></span>' : '<div class="aw-vt-t">' + esc(c.cname || 'Chaîne de valeur') + '</div>') + toggle + '</div>';
  let main;
  if (view === 'flux'){
    const max = big ? 99 : 7, cols = ['#8FA3B8', '#4A9FE0', '#5CC8D7', '#B8A1F0', '#F08A4B', '#4FD1A5'];
    const heads = steps.map((s, k) => '<div class="aw-vf-h" style="background:' + (fIdx.includes(k) ? 'var(--gold)' : cols[k % cols.length]) + '">' + esc(s.titre || 'Maillon') + '</div>').join('');
    const bodies = steps.map((s, k) => { const cos = s.cos || [], shown = cos.length > max ? cos.slice(0, max - 1) : cos;
      return '<div class="aw-vf-col">' + shown.map(co => '<div class="aw-vf-co' + (isMe(co) ? ' me' : '') + '" title="' + tip(co) + '">' + logoOf(co) + '<span class="' + nmCls(co) + '">' + esc(co.nom) + (co.role ? '<small>' + esc(co.role) + '</small>' : '') + '</span></div>').join('') + more(cos.slice(shown.length)) +
        (s.note && big ? '<p class="aw-vf-note">' + esc(s.note) + '</p>' : '') + concBtn(k) + '</div>'; }).join('');
    const me = fIdx.length ? steps[fIdx[0]].cos.find(isMe) : null;
    const band = fIdx.length ? '<div class="aw-vf-band" style="grid-column:' + (fIdx[0] + 1) + ' / ' + (fIdx[fIdx.length - 1] + 2) + '">' + logoOf(me, 'xs') + '<span>' + esc(shortName) + ' : ' + esc(fIdx.map(k => steps[k].titre).join(' · ')) + '</span></div>' : '';
    main = '<div class="aw-vf-scroll"><div class="aw-vf" style="grid-template-columns:repeat(' + steps.length + ',minmax(' + (big ? 170 : 140) + 'px,1fr))">' + heads + bodies + band + '</div></div>';
  } else {
    const last = fIdx[fIdx.length - 1], first = fIdx[0], me = steps[first].cos.find(isMe);
    const left = steps.map((s, k) => k).filter(k => k < last && !fIdx.includes(k)), right = fIdx.slice(1).concat(steps.map((s, k) => k).filter(k => k > last));
    const maxC = big ? 99 : 6;
    const grp = k => { const cos = (steps[k].cos || []).filter(co => !isMe(co)), shown = cos.length > maxC ? cos.slice(0, maxC - 1) : cos;
      return '<div class="aw-vb-grp"><b>' + esc(steps[k].titre) + (fIdx.includes(k) ? ' <em>' + esc(shortName) + ' aussi</em>' : '') + '</b><div class="aw-vb-row">' + shown.map(co => '<span class="aw-vb-chip" title="' + tip(co) + '">' + logoOf(co, 'sm') + '<span class="' + nmCls(co) + '">' + esc(co.nom) + '</span></span>').join('') +
        (shown.length < cos.length ? '<span class="aw-vb-chip" title="' + esc(cos.slice(shown.length).map(x => x.nom).join(', ')) + '"><span class="aw-vt-logo sm more">+' + (cos.length - shown.length) + '</span></span>' : '') + '</div>' + (big && steps[k].note ? '<p class="aw-vf-note">' + esc(steps[k].note) + '</p>' : '') + concBtn(k) + '</div>'; };
    const peers = (steps[first].cos || []).filter(co => !isMe(co));
    main = '<div class="aw-vb"><div class="aw-vb-side"><h4>Fournisseurs</h4>' + (left.length ? left.map(grp).join('') : '<p class="at-faint">—</p>') + '</div><div class="aw-vb-arrow" aria-hidden="true">→</div>' +
      '<div class="aw-vb-mid" title="' + tip(me) + '">' + logoOf(me, 'xl') + '<div class="aw-vb-name">' + esc(focusName) + '</div><div class="aw-vb-roles">' + fIdx.map(k => '<span>' + esc(steps[k].titre) + '</span>').join('') + '</div>' +
        (me.role ? '<p>' + esc(me.role) + '</p>' : '') + '<h4>Concurrents directs (' + esc(steps[first].titre) + ')</h4><div class="aw-vb-peers">' + peers.slice(0, big ? 99 : 9).map(co => '<span class="aw-vb-peer" title="' + tip(co) + '">' + logoOf(co, big ? '' : 'sm') + (big ? '<span class="' + nmCls(co) + '">' + esc(co.nom) + '</span>' : '') + '</span>').join('') + (!big && peers.length > 9 ? '<span class="aw-vt-logo sm more">+' + (peers.length - 9) + '</span>' : '') + '</div>' + concBtn(first) + '</div>' +
      '<div class="aw-vb-arrow" aria-hidden="true">→</div><div class="aw-vb-side"><h4>Partenaires et clients</h4>' + (right.length ? right.map(grp).join('') : '<p class="at-faint">—</p>') + '</div></div>';
  }
  return '<div class="aw-vt' + (big ? ' big' : '') + '">' + par + head + main +
    (big ? '<p class="aw-note">Or : ' + esc(focusName) + ' et ses maillons · grisé : société non cotée · logos TradingView.</p>' : '') + '</div>';
}
function srcHtml(c, big, v){
  const used = Object.values(v.cards).filter(x => x.srcId === c.id).length;
  const kind = { pdf: 'PDF', web: 'Site web', article: 'Article', video: 'Vidéo' }[c.kind] || 'Document';
  const isPdf = c.file && /\.pdf$/i.test(c.file), isImg = c.file && !isPdf;
  const prev = isImg ? '<img class="aw-src-img" src="' + esc(mediaUrl(c.file)) + '" alt="">' : '<div class="aw-src-page" aria-hidden="true"><i></i><i></i><i></i><i class="s"></i><i class="b"></i></div>';
  let h = '<div class="aw-src">' + prev + '<div><div class="aw-src-t">' + esc(c.titre || 'Source') + '</div><div class="aw-src-s">' + esc(kind + (c.pages ? ' · ' + c.pages + ' pages' : '') + (c.date ? ' · ' + frDate(c.date) : '')) + '</div>' +
    (c.url && /^https?:\/\//i.test(c.url) ? '<a href="' + esc(c.url) + '" target="_blank" rel="noopener" class="aw-src-u">' + esc(c.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]) + '</a>' : '') + '</div></div>' +
    (c.note ? '<p class="aw-src-note">' + esc(c.note) + '</p>' : '') + (used ? '<span class="aw-link">utilisée par ' + used + ' carte' + (used > 1 ? 's' : '') + '</span>' : '');
  if (big && isPdf) h += '<object class="aw-pdf" data="' + esc(mediaUrl(c.file)) + '" type="application/pdf"><a href="' + esc(mediaUrl(c.file)) + '" target="_blank" rel="noopener">Ouvrir le PDF</a></object>';
  else if (c.file && isPdf) h += '<a class="aw-linkbtn" href="' + esc(mediaUrl(c.file)) + '" target="_blank" rel="noopener">Ouvrir le PDF ›</a>';
  return h;
}
// Données d'un graphique barres / courbes : liées à TradingView (relevé figé de la version) ou saisies.
function seriesData(c, d){
  if (c.mode === 'tv'){
    const name = d && d.__other ? d.__other : null, keys = (c.keys || []).filter(k => TVF[k]);
    const per = keys.map(k => getSeries(name, k, c.years || 10));
    const labels = [...new Set(per.flatMap(s => s.labels))].sort((a, b) => a - b);
    return { labels, sets: keys.map((k, i) => ({ name: TVF[k].l, u: TVF[k].u, devise: deviseOf(name), color: SERIES_COLORS[i % SERIES_COLORS.length], values: labels.map(y => { const j = per[i].labels.indexOf(y); return j >= 0 ? per[i].values[j] : null; }) })) };
  }
  const labels = (c.labels || []).map(String);
  return { labels, sets: (c.series || []).map((s, i) => ({ name: s.name || 'Série ' + (i + 1), u: c.unit || '', devise: c.devise || '', color: s.color || SERIES_COLORS[i % SERIES_COLORS.length], values: labels.map((_, j) => num((s.values || [])[j])) })) };
}
// ---------- Cours de bourse (relevé TradingView figé : clôtures hebdomadaires) ----------
const YRS = [[5, '5 ans'], [10, '10 ans'], [20, '20 ans'], [99, 'Max']];
// Sélecteur d'années des graphiques TradingView (barres / courbes), sur la carte et en grand
function yrsSeg(c){ return '<div class="aw-bourse-h"><button type="button" class="aw-yoy' + (c.yoy ? ' on' : '') + '" data-yoy title="Afficher au-dessus de chaque barre l\'évolution en % par rapport à la précédente">Δ % d\'une année à l\'autre</button>' +
  (c.mode === 'tv' ? '<span class="aw-range">' + YRS.map(r => '<button type="button" data-years="' + r[0] + '" class="' + ((c.years || 10) === r[0] ? 'on' : '') + '">' + r[1] + '</button>').join('') + '</span>' : '') + '</div>'; }
// Évolution de chaque valeur par rapport à la précédente connue, en % ; base négative : rapportée à sa valeur absolue.
function yoyList(vals){ let p = null; return (vals || []).map(v => { if (v == null || !isFinite(v)) return null; const g = p != null && p !== 0 ? (v - p) / Math.abs(p) * 100 : null; p = v; return g; }); }
function prevOf(vals, j){ for (let i = j - 1; i >= 0; i--) if (vals[i] != null && isFinite(vals[i])) return vals[i]; return null; }
const fmtPct = g => (g >= 0 ? '+' : '') + fr(g, Math.abs(g) < 10 ? 1 : 0) + ' %';
// Étiquettes vertes / rouges au-dessus des barres (ou des points d'une courbe) ; verticales si la barre est trop étroite.
const yoyPlugin = { id: 'awYoy', afterDatasetsDraw(ch, args, o){
  const ctx = ch.ctx, area = ch.chartArea, n = ch.data.labels.length || 1, size = o && o.big ? 13 : 10;
  ctx.save(); ctx.font = '700 ' + size + 'px "Plus Jakarta Sans", sans-serif';
  ch.data.datasets.forEach((ds, i) => {
    if (!ch.isDatasetVisible(i)) return;
    const meta = ch.getDatasetMeta(i), g = yoyList(ds.data), isBar = meta.type === 'bar';
    meta.data.forEach((el, j) => {
      if (g[j] == null || !el) return;
      const txt = fmtPct(g[j]), w = isBar ? el.width : area.width / n, top = isBar ? Math.min(el.y, el.base) : el.y;
      ctx.fillStyle = g[j] >= 0 ? '#4FD1A5' : '#E5636B';
      if (ctx.measureText(txt).width + 4 > w){ ctx.save(); ctx.translate(el.x, top - 5); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 0); ctx.restore(); }
      else { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(txt, el.x, top - (isBar ? 4 : 7)); }
    });
  });
  ctx.restore();
} };
const RANGES = [['1a', 1, '1 an'], ['5a', 5, '5 ans'], ['10a', 10, '10 ans'], ['max', 99, 'Max']];
function pricesFor(c){
  const p = ver().tvData && ver().tvData.prices; if (!p || !p.closes.length) return null;
  const yrs = (RANGES.find(r => r[0] === (c.range || '5a')) || RANGES[1])[1];
  const from = new Date(Date.now() - yrs * 365.25 * 864e5).toISOString().slice(0, 10);
  const i0 = Math.max(0, p.dates.findIndex(x => x >= from));
  return { dates: p.dates.slice(i0), closes: p.closes.slice(i0), ccy: p.ccy, all: p };
}
function bourseHtml(c, big){
  const p = pricesFor(c), t = ver().tvData;
  if (!p) return '<p class="at-faint">' + (t ? 'Pas de cours TradingView pour cette entreprise.' : 'Cours TradingView en cours de relevé…') + '</p>';
  const first = p.closes[0], last = p.closes[p.closes.length - 1], perf = first ? (last / first - 1) * 100 : null;
  const seg = '<span class="aw-range">' + RANGES.map(r => '<button type="button" data-range="' + r[0] + '" class="' + ((c.range || '5a') === r[0] ? 'on' : '') + '">' + r[2] + '</button>').join('') + '</span>';
  let h = '<div class="aw-bourse-h"><b>' + fr(last, 2) + ' ' + curSym(p.ccy) + '</b>' + (perf != null ? '<span class="aw-delta ' + (perf >= 0 ? 'pos' : 'neg') + '">' + (perf >= 0 ? '+' : '') + fr(perf, 1) + ' %</span>' : '') + seg + '</div><div class="aw-chart' + (big ? ' xl' : '') + '"><canvas data-chart="' + c.id + '"></canvas></div>';
  if (big){
    const all = p.all, yr = n => { const from = new Date(new Date(t.at).getTime() - n * 365.25 * 864e5).toISOString().slice(0, 10); const i = all.dates.findIndex(x => x >= from); return i >= 0 && i < all.closes.length - 1 ? all.closes[i] : null; };
    const L = all.closes[all.closes.length - 1], st = (l, v) => '<div class="aw-stat"><span>' + l + '</span><b>' + v + '</b></div>';
    const ann = n => { const a = yr(n); return a ? fr((Math.pow(L / a, 1 / n) - 1) * 100, 1) + ' %/an' : '—'; };
    const a1 = yr(1);
    h += '<div class="aw-stats">' + st('Sur 1 an', a1 ? fr((L / a1 - 1) * 100, 1) + ' %' : '—') + st('Par an sur 5 ans', ann(5)) + st('Par an sur 10 ans', ann(10)) +
      st('Plus haut de la période', fr(Math.max(...p.closes), 2) + ' ' + curSym(p.ccy)) + st('Plus bas de la période', fr(Math.min(...p.closes), 2) + ' ' + curSym(p.ccy)) + '</div><p class="aw-note">TradingView, clôtures hebdomadaires, relevé du ' + frDate(t.at) + '.</p>';
  }
  return h;
}
/* ---------- Carte « Cours comparés » (2026-11-12) : plusieurs cours superposés sur une échelle commune ----------
   Demande de l'utilisateur : voir d'un coup d'œil si une baisse est générale (tout le secteur) ou propre à l'entreprise.
   Base 100 au début de la période (chaque cours dans sa devise : seule l'évolution compte) ou « écart au plus haut »
   (chaque point = recul par rapport au plus haut atteint depuis le début de la période). Sous le graphique : performance
   sur la période, écart au plus haut et au plus bas de la période, et une phrase de lecture (baisse générale ou isolée).
   Cours TradingView hebdomadaires ajustés, FIGÉS dans la carte (c.px = {at, s:{nomNormalisé:{sym,dates,closes,ccy}}}),
   « ↻ Actualiser » pour les relire. Entreprises = c.cols (comme le comparatif ; '@self' = le dossier). */
const MC_RANGES = [['6m', 0.5, '6 mois'], ['1a', 1, '1 an'], ['3a', 3, '3 ans'], ['5a', 5, '5 ans'], ['10a', 10, '10 ans'], ['max', 99, 'Max']];
const MC_COLORS = ['#D9A441', '#4A9FE0', '#4FD1A5', '#B8A1F0', '#F08A4B', '#5CC8D7', '#E5636B', '#8FA3B8'];
const mcBusy = new Set(), mcTried = new Set(), mcAutoT = {};
// Cours manquants (carte neuve, entreprise ajoutée) : relus tout seuls, une fois par liste d'entreprises, après 1,5 s (pas à chaque lettre tapée).
function mcAuto(c){
  clearTimeout(mcAutoT[c.id]);
  mcAutoT[c.id] = setTimeout(() => { const sig = c.id + '|' + compCols(c).map(norm).join(','); if (mcTried.has(sig) || mcBusy.has(c.id)) return; mcTried.add(sig); mcFetch(c); }, 1500);
}
function mcSeries(c){
  const v = ver(), t = v.tvData, names = compCols(c), self = (c.cols || [])[0] === '@self';
  return names.map((n, i) => {
    const me = self && i === 0, k = norm(n);
    const s = (c.px && c.px.s && c.px.s[k]) || (me && t && t.prices && t.prices.closes.length ? { sym: t.sym, dates: t.prices.dates, closes: t.prices.closes, ccy: t.prices.ccy } : null);
    return { n, k, me, s, color: MC_COLORS[i % MC_COLORS.length] };
  });
}
function mcData(c){
  const yrs = (MC_RANGES.find(r => r[0] === (c.range || '1a')) || MC_RANGES[1])[1];
  const from = new Date(Date.now() - yrs * 365.25 * 864e5).toISOString().slice(0, 10);
  const wk = d => typeof isoWeekKey === 'function' ? isoWeekKey(d) : d.slice(0, 7);
  const list = mcSeries(c).filter(x => x.s && x.s.closes && x.s.closes.length);
  const weeks = new Map();
  list.forEach(x => x.s.dates.forEach((d, i) => { if (d >= from){ const w = wk(d); if (!weeks.has(w) || weeks.get(w) < d) weeks.set(w, d); } }));
  const keys = [...weeks.keys()].sort((a, b) => weeks.get(a) < weeks.get(b) ? -1 : 1);
  const labels = keys.map(w => weeks.get(w));
  const sets = list.map(x => {
    const byWeek = new Map(); x.s.dates.forEach((d, i) => { if (d >= from && x.s.closes[i] != null) byWeek.set(wk(d), x.s.closes[i]); });
    const raw = keys.map(w => byWeek.has(w) ? byWeek.get(w) : null), ok = raw.filter(v => v != null);
    if (!ok.length) return null;
    const first = ok[0], last = ok[ok.length - 1], max = Math.max(...ok), min = Math.min(...ok);
    let run = -Infinity; const dd = raw.map(v => { if (v == null) return null; run = Math.max(run, v); return (v / run - 1) * 100; });
    return Object.assign({}, x, { raw, base: raw.map(v => v == null ? null : v / first * 100), dd, first, last, max, min,
      maxDate: labels[raw.indexOf(max)], minDate: labels[raw.indexOf(min)], perf: (last / first - 1) * 100, fromHigh: (last / max - 1) * 100, fromLow: (last / min - 1) * 100 });
  }).filter(Boolean);
  return { labels, sets, missing: mcSeries(c).filter(x => !x.s).map(x => x.n), yrs };
}
// Phrase de lecture : la baisse est-elle générale ?
function mcVerdict(sets){
  if (sets.length < 2) return '';
  const down = sets.filter(s => s.fromHigh <= -10), me = sets.find(s => s.me) || sets[0];
  const pct = s => fr(s.fromHigh, 0) + ' %';
  if (down.length >= Math.ceil(sets.length * 2 / 3)) return '<b class="neg">Baisse générale</b> : ' + down.length + ' sur ' + sets.length + ' sont à plus de 10 % sous leur plus haut de la période.';
  if (me.fromHigh <= -10 && down.length <= Math.max(1, Math.floor(sets.length / 3))) return '<b class="neg">Baisse propre à ' + esc(me.n) + '</b> (' + pct(me) + ' sous son plus haut) : ' + (down.length - 1 > 0 ? 'seul' + (down.length - 1 > 1 ? 's ' + (down.length - 1) + ' autres reculent' : ' 1 autre recule') + ' autant.' : 'les autres résistent.');
  if (down.length) return '<b>Baisse partielle</b> : ' + down.map(s => esc(s.n) + ' (' + pct(s) + ')').join(', ') + ' à plus de 10 % sous leur plus haut, pas les autres.';
  return '<b class="pos">Pas de baisse marquée</b> : aucun n\'est à plus de 10 % sous son plus haut de la période.';
}
function mcHtml(c, big){
  const D = mcData(c), view = c.view === 'dd' ? 'dd' : 'base';
  if (D.missing.length && !isRo()) mcAuto(c);
  const seg = '<span class="aw-range">' + MC_RANGES.map(r => '<button type="button" data-range="' + r[0] + '" class="' + ((c.range || '1a') === r[0] ? 'on' : '') + '">' + r[2] + '</button>').join('') + '</span>';
  const vseg = '<span class="aw-range"><button type="button" data-mcview="base" class="' + (view === 'base' ? 'on' : '') + '" title="Tous les cours partent de 100 au début de la période">Base 100</button><button type="button" data-mcview="dd" class="' + (view === 'dd' ? 'on' : '') + '" title="Recul par rapport au plus haut atteint depuis le début de la période">Écart au plus haut</button></span>';
  const head = '<div class="aw-bourse-h aw-mc-h">' + vseg + seg + (isRo() ? '' : '<button type="button" class="at-btn sm" data-mcref title="Relire les cours sur TradingView">↻</button>') + '</div>';
  if (!D.sets.length) return head + '<p class="at-faint">' + (mcBusy.has(c.id) ? 'Lecture des cours TradingView…' : compCols(c).length ? 'Pas encore de cours : « ↻ » pour les relire sur TradingView.' : 'Ajoute des entreprises (⋯ › Modifier).') + '</p>';
  const logo = n => { const co = findCompany(n), fz = frozenOf(n), l = (fz && fz.logo) || (co ? co.logo : ''); return l ? '<img src="' + esc(l) + '" alt="" class="aw-tlogo">' : '<span class="aw-tlogo t">' + esc(n.slice(0, 2).toUpperCase()) + '</span>'; };
  const sg = v => '<span class="' + (v >= 0 ? 'pos' : 'neg') + '">' + (v >= 0 ? '+' : '') + fr(v, 1) + ' %</span>';
  const fd = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : '';
  const rows = D.sets.map(s => '<tr class="' + (s.me ? 'me' : '') + '"><td class="co"><i class="aw-mc-dot" style="background:' + s.color + '"></i>' + logo(s.n) + '<span>' + esc(s.n) + '</span></td><td>' + sg(s.perf) + '</td><td>' + sg(s.fromHigh) + (big ? '<small>plus haut le ' + fd(s.maxDate) + '</small>' : '') + '</td><td>' + sg(s.fromLow) + (big ? '<small>plus bas le ' + fd(s.minDate) + '</small>' : '') + '</td>' + (big ? '<td>' + fr(s.last, 2) + ' ' + esc(curSym(s.s.ccy)) + '</td>' : '') + '</tr>').join('');
  const lbl = (MC_RANGES.find(r => r[0] === (c.range || '1a')) || MC_RANGES[1])[2];
  return head + '<div class="aw-chart' + (big ? ' xl' : '') + '"><canvas data-chart="mc-' + c.id + '"></canvas></div>' +
    '<p class="aw-mc-verdict">' + mcVerdict(D.sets) + '</p>' +
    '<div class="aw-tscroll"><table class="aw-table aw-mc' + (big ? ' big' : '') + '"><thead><tr><th class="co">Sur ' + esc(lbl) + '</th><th>Évolution</th><th>Depuis le plus haut</th><th>Depuis le plus bas</th>' + (big ? '<th>Dernier cours</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
    (D.missing.length ? '<p class="at-faint">Cours introuvable pour : ' + D.missing.map(esc).join(', ') + '.</p>' : '') +
    (big ? '<p class="aw-note">TradingView, clôtures hebdomadaires ajustées' + (c.px && c.px.at ? ', relevées le ' + frDate(c.px.at) : '') + '. Base 100 : chaque cours dans sa propre devise, seule l\'évolution compte. Plus haut / plus bas : ceux de la période affichée.</p>' : '');
}
function mcChartConfig(c, big){
  const D = mcData(c), dd = c.view === 'dd';
  return { type: 'line', data: { labels: D.labels.map(d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4)),
      datasets: D.sets.map(s => ({ label: s.n, data: dd ? s.dd : s.base, borderColor: s.color, backgroundColor: s.color, borderWidth: s.me ? (big ? 3.4 : 2.8) : (big ? 2.2 : 1.7), pointRadius: 0, pointHoverRadius: 4, tension: 0.15, spanGaps: true, order: s.me ? 0 : 1 })) },
    options: { responsive: true, maintainAspectRatio: false, animation: { duration: 500 }, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { itemSort: (a, b) => b.parsed.y - a.parsed.y, callbacks: { label: x => ' ' + x.dataset.label + ' : ' + (x.parsed.y == null ? '—' : dd ? fr(x.parsed.y, 1) + ' %' : fr(x.parsed.y, 1)) } } },
      scales: { x: { grid: { display: false }, ticks: { color: '#8B93A0', maxTicksLimit: big ? 10 : 6, maxRotation: 0 } },
        y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#8B93A0', callback: v => dd ? v + ' %' : v }, max: dd ? 0 : undefined } } } };
}
// Relit les cours TradingView des entreprises de la carte (une seule requête) et les fige dans la carte.
async function mcFetch(c, force){
  if (isRo() || mcBusy.has(c.id)) return;
  const v = ver(), d = doc(), t = v.tvData, names = compCols(c), self = (c.cols || [])[0] === '@self';
  const px = c.px && !force ? c.px : { at: null, s: {} };
  const need = names.map((n, i) => ({ n, i })).filter(x => force || !(px.s[norm(x.n)]));
  if (!need.length) return;
  mcBusy.add(c.id); refreshCard(c);
  try {
    const syms = {};
    for (const x of need){
      // symbole déjà connu : carte Entreprise du dossier, puis carte Chaîne de valeur (symboles vérifiés), sinon recherche TradingView
      const vcSym = () => { for (const k of Object.values(v.cards)) if (k.type === 'vchain') for (const st of (k.steps || [])) for (const co of (st.cos || [])) if (co.sym && norm(co.nom) === norm(x.n)) return co.sym; return ''; };
      const me = self && x.i === 0, hint = me ? (t && t.sym) || d.tv : ((Object.values(v.cards).find(k => k.type === 'concurrent' && norm(k.nom) === norm(x.n) && k.sym) || {}).sym || vcSym());
      const s = await tvSymbolFor(me ? (d.nom || d.titre) : x.n, hint); if (s) syms[x.n] = s;
    }
    const list = [...new Set(Object.values(syms))];
    if (list.length){
      const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(list.join(',')) + '&from=2006-01-01&adj=1', { cache: 'no-store' }); const j = await r.json();
      const iso = ts => new Date(ts * 1000).toISOString().slice(0, 10);
      Object.entries(syms).forEach(([n, s]) => { const h = j.ok && j.data && j.data[s]; if (!h || !h.bars || h.bars.length < 5) return;
        const w = typeof resampleWeekly === 'function' ? resampleWeekly(h.bars.map(b => iso(b[0])), h.bars.map(b => b[1])) : { dates: h.bars.map(b => iso(b[0])), closes: h.bars.map(b => b[1]) };
        px.s[norm(n)] = { sym: s, dates: w.dates, closes: w.closes.map(x => Math.round(x * 1e4) / 1e4), ccy: h.ccy || '' }; });
    }
    px.at = new Date().toISOString(); c.px = px; touch();
  } catch(e){ ui.toast = { text: '⚠ Cours TradingView indisponibles : ' + (e.message || 'erreur') }; showToast(); }
  mcBusy.delete(c.id); refreshCard(c); if (ui.big === c.id) openBig(c.id);
}
// ---------- Graphique superposé : cours (gauche) + chiffres par action (droite), ou tout en base 100 ----------
const OV_COLORS = ['#4A9FE0', '#4FD1A5', '#B8A1F0', '#F08A4B', '#5CC8D7', '#E5636B', '#8FA3B8'];   // jamais d'or : réservé au cours
const OV_KEYS = ['fcfParAction', 'dividende', 'eps', 'ca', 'margeNette', 'fcf', 'resultatNet', 'per', 'pFcf'];
function overlayData(c){
  const t = ver().tvData, p = t && t.prices, yrs = (RANGES.find(r => r[0] === (c.range || '10a')) || RANGES[2])[1];
  const keys = (c.keys || ['fcfParAction', 'dividende']).filter(k => TVF[k]);
  const fromY = new Date().getFullYear() - yrs;
  let labels, priceSet = null;
  if (p && p.closes.length && c.price !== false){
    const i0 = Math.max(0, p.dates.findIndex(x => x.slice(0, 4) >= String(fromY)));
    labels = p.dates.slice(i0); priceSet = p.closes.slice(i0);
  } else labels = [...new Set(keys.flatMap(k => getSeries(null, k).labels))].filter(y => y >= fromY).sort((a, b) => a - b).map(y => y + '-12-31');
  const yearIdx = {}; labels.forEach((d, i) => { yearIdx[d.slice(0, 4)] = i; });   // dernier point de chaque année
  const sets = keys.map((k, n) => { const s = getSeries(null, k), arr = labels.map(() => null);
    s.labels.forEach((y, j) => { const i = yearIdx[String(y)]; if (i != null) arr[i] = s.values[j]; });
    return { k, name: TVF[k].l, u: TVF[k].u, color: OV_COLORS[n % OV_COLORS.length], values: arr }; });
  if (c.norm){
    const base = a => { const f = a.find(v => v != null && v > 0); return f ? a.map(v => v == null ? null : v / f * 100) : a.map(() => null); };
    if (priceSet) priceSet = base(priceSet);
    sets.forEach(x => { x.values = base(x.values); x.u = 'base100'; });
  }
  return { labels, priceSet, sets, ccy: p ? p.ccy : '' };
}
function overlayHtml(c, big){
  const t = ver().tvData; if (!t) return '<p class="at-faint">Chiffres TradingView en cours de relevé…</p>';
  const seg = '<span class="aw-range">' + RANGES.map(r => '<button type="button" data-range="' + r[0] + '" class="' + ((c.range || '10a') === r[0] ? 'on' : '') + '">' + r[2] + '</button>').join('') + '</span>';
  const keys = (c.keys || ['fcfParAction', 'dividende']);
  const leg = '<div class="aw-ov-leg">' + (c.price !== false ? '<span><i style="background:#D9A441"></i>Cours</span>' : '') + keys.filter(k => TVF[k]).map((k, n) => '<span><i style="background:' + OV_COLORS[n % OV_COLORS.length] + '"></i>' + esc(TVF[k].l) + '</span>').join('') + (c.norm ? '<span class="at-faint">base 100</span>' : '') + '</div>';
  return '<div class="aw-bourse-h">' + leg + seg + '</div><div class="aw-chart' + (big ? ' xl' : '') + '"><canvas data-chart="' + c.id + '"></canvas></div>' + (big ? '<p class="aw-note">Cours hebdomadaire TradingView et chiffres annuels (fin d\'exercice) relevés le ' + frDate(t.at) + (c.norm ? ' · tout est ramené à 100 au début de la période pour comparer les croissances.' : ' · cours à gauche, chiffres par action à droite.') + '</p>' : '');
}
// ---------- Carte du monde (chiffre d'affaires par pays ou région) ----------
const ZONES = {
  'Europe': x => x.r === 'Europe', 'Europe de l\'Ouest': x => ['Western Europe', 'Northern Europe', 'Southern Europe', 'Central Europe'].includes(x.s),
  'Europe de l\'Est': x => ['Eastern Europe', 'Southeast Europe'].includes(x.s), 'Zone euro': x => ['FRA', 'DEU', 'ITA', 'ESP', 'NLD', 'BEL', 'AUT', 'PRT', 'FIN', 'IRL', 'GRC', 'SVK', 'SVN', 'LTU', 'LVA', 'EST', 'LUX', 'HRV'].includes(x.id),
  'Amérique du Nord': x => ['USA', 'CAN', 'MEX'].includes(x.id), 'Amériques': x => x.r === 'Americas', 'Amérique latine': x => x.r === 'Americas' && !['USA', 'CAN'].includes(x.id),
  'Amérique du Sud': x => x.s === 'South America', 'Asie': x => x.r === 'Asia', 'Asie-Pacifique': x => (x.r === 'Asia' && !['Western Asia', 'Central Asia'].includes(x.s)) || x.r === 'Oceania',
  'Moyen-Orient': x => x.s === 'Western Asia' || x.id === 'EGY', 'Afrique': x => x.r === 'Africa', 'Afrique et Moyen-Orient': x => x.r === 'Africa' || x.s === 'Western Asia',
  'EMEA': x => x.r === 'Europe' || x.r === 'Africa' || x.s === 'Western Asia', 'Océanie': x => x.r === 'Oceania', 'Reste du monde': () => true, 'Autres': () => true
};
let MONDE = null, mondeLoading = null;
function loadMonde(){ if (MONDE) return Promise.resolve(MONDE); if (!mondeLoading) mondeLoading = fetch('data/geo/monde.json').then(r => r.json()).then(j => (MONDE = j)).catch(() => null); return mondeLoading; }
function geoAssign(rows){
  // chaque pays prend la ligne la plus précise qui le contient : un pays nommé, sinon la plus petite région, sinon « Reste du monde »
  const out = {}; if (!MONDE) return out;
  const cand = rows.map((r, i) => { const z = String(r.zone || '').trim(), zn = norm(z); const country = MONDE.c.find(x => norm(x.n) === zn || x.id === z.toUpperCase());
    const f = country ? (x => x.id === country.id) : (Object.keys(ZONES).find(k => norm(k) === zn) ? ZONES[Object.keys(ZONES).find(k => norm(k) === zn)] : null);
    const rest = /reste|autres|other/.test(zn);
    return { i, f, size: country ? 1 : f && !rest ? MONDE.c.filter(f).length : 9999 }; }).filter(x => x.f);
  cand.sort((a, b) => a.size - b.size);
  MONDE.c.forEach(x => { const m = cand.find(k => k.f(x)); if (m) out[x.id] = m.i; });
  return out;
}
function geoHtml(c, big){
  const rows = (c.rows || []).filter(r => num(r.v) > 0), tot = rows.reduce((t, r) => t + num(r.v), 0);
  if (!tot) return '<div class="aw-geo" data-geo="' + c.id + '"></div><p class="at-faint">Saisis le chiffre d\'affaires par pays ou par région (⋯ › Modifier).</p>';
  const legend = '<div class="aw-geo-leg">' + rows.map((r, i) => '<div><span class="aw-dot" style="background:' + SERIES_COLORS[i % SERIES_COLORS.length] + '"></span><span class="lb">' + esc(r.zone) + '</span><b>' + fr(num(r.v) / tot * 100, 0) + ' %</b>' + (big ? '<small>' + fr(num(r.v), 1) + ' ' + esc(c.unit || '') + '</small>' : '') + '</div>').join('') + '</div>';
  return '<div class="aw-geo-wrap' + (big ? ' big' : '') + '"><div class="aw-geo" data-geo="' + c.id + '"></div>' + legend + '</div>';
}
function drawGeos(root){
  const els = root.querySelectorAll('[data-geo]'); if (!els.length) return;
  loadMonde().then(m => { if (!m) return;
    els.forEach(el => { const c = ver().cards[el.dataset.geo]; if (!c) return;
      const rows = (c.rows || []).map((r, i) => Object.assign({ i }, r)), assign = geoAssign((c.rows || []).filter(r => num(r.v) > 0).length ? c.rows : []);
      const tot = (c.rows || []).reduce((t, r) => t + (num(r.v) > 0 ? num(r.v) : 0), 0);
      const vis = (c.rows || []).filter(r => num(r.v) > 0);
      el.innerHTML = '<svg viewBox="0 30 ' + m.w + ' ' + (m.h - 60) + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte du chiffre d\'affaires">' + m.c.filter(x => x.id !== 'ATA').map(x => {
        const k = assign[x.id], r = k != null ? (c.rows || [])[k] : null, vi = r ? vis.indexOf(r) : -1;
        const col = vi >= 0 ? SERIES_COLORS[vi % SERIES_COLORS.length] : '#262E36', op = vi >= 0 && tot ? (0.45 + 0.55 * Math.min(1, num(r.v) / tot * 2.5)).toFixed(2) : 1;
        return '<path d="' + x.d + '" fill="' + col + '" fill-opacity="' + op + '" stroke="#0F1317" stroke-width="0.5"><title>' + esc(x.n + (r ? ' — ' + r.zone + ' : ' + fr(num(r.v) / tot * 100, 0) + ' %' : '')) + '</title></path>';
      }).join('') + '</svg>';
    });
  });
}
// ---------- Dirigeant ----------
function profilHtml(c, big){
  const im = (c.imgs || [])[0];
  return '<div class="aw-prof' + (big ? ' big' : '') + '"><div class="aw-prof-ph">' + (im ? '<img src="' + esc(mediaUrl(im.f)) + '" alt="">' : '<span>' + esc((c.nom || '?').split(' ').map(x => x[0] || '').join('').slice(0, 2).toUpperCase()) + '</span>') + '</div>' +
    '<div class="aw-prof-n">' + esc(c.nom || 'Nom du dirigeant') + '</div><div class="aw-prof-p">' + esc([c.poste, c.depuis ? 'depuis ' + c.depuis : ''].filter(Boolean).join(' · ')) + '</div></div>' +
    ((c.detention || c.remu) ? '<div class="aw-cmetrics">' + (c.detention ? '<div><b>' + esc(c.detention) + '</b><span>Actions détenues</span></div>' : '') + (c.remu ? '<div><b>' + esc(c.remu) + '</b><span>Rémunération</span></div>' : '') + '</div>' : '') +
    (c.parcours ? '<div class="aw-text' + (big ? ' xl' : ' sm2') + '">' + esc(c.parcours).replace(/\n/g, '<br>') + '</div>' : '');
}
// ---------- Thèse ----------
function theseHtml(c, big){
  const a = c.answers || [];
  const done = THESE_Q.filter((_, i) => (a[i] || '').trim()).length;
  return '<div class="aw-these-h"><span class="aw-these-tag ' + (c.phase === 'finale' ? 'fin' : '') + '">' + (c.phase === 'finale' ? 'Thèse finale' : 'Thèse de départ') + '</span>' + (c.date ? '<span class="at-faint">' + frDate(c.date) + '</span>' : '') + '<span class="at-faint">' + done + ' / 7</span></div>' +
    '<ol class="aw-these' + (big ? ' big' : '') + '">' + THESE_Q.map((q, i) => '<li><b>' + esc(big ? q : THESE_SHORT[i]) + '</b><span>' + (esc(a[i] || '') || '<i class="at-faint">—</i>') + '</span></li>').join('') + '</ol>';
}
function theseCmpHtml(c, big){
  const v = ver(), cards = Object.values(v.cards), dep = cards.find(x => x.type === 'these' && x.phase !== 'finale'), fin = cards.find(x => x.type === 'these' && x.phase === 'finale');
  if (!dep && !fin) return '<p class="at-faint">Ajoute une carte « Thèse » de départ et une finale : elles s\'afficheront ici côte à côte.</p>';
  const A = (x, i) => esc(x && x.answers ? x.answers[i] || '' : '') || '<i class="at-faint">—</i>';
  return '<div class="aw-tscroll"><table class="aw-table aw-tcmp' + (big ? ' big' : '') + '"><thead><tr><th></th><th>Départ' + (dep && dep.date ? ' · ' + frDate(dep.date) : '') + '</th><th>Finale' + (fin && fin.date ? ' · ' + frDate(fin.date) : '') + '</th><th>Verdict</th></tr></thead><tbody>' +
    THESE_Q.map((q, i) => { const vd = VERDICTS[(c.verdicts || {})[i]]; return '<tr><td class="lb">' + esc(big ? q : THESE_SHORT[i]) + '</td><td class="tx">' + A(dep, i) + '</td><td class="tx">' + A(fin, i) + '</td><td>' + (vd ? '<span class="aw-verdict" style="--vc:' + vd[1] + '">' + vd[0] + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
}
function chartConfig(c, d, big){
  const tick = { color: '#8B93A0', font: { family: "'Plus Jakarta Sans', sans-serif", size: big ? 13 : 11 } };
  if (c.type === 'overlay'){
    const o = overlayData(c), perShare = o.sets.some(x => ['cur'].includes(x.u)), datasets = [];
    if (o.priceSet) datasets.push({ label: 'Cours', data: o.priceSet, borderColor: '#D9A441', backgroundColor: 'rgba(217,164,65,0.08)', fill: !c.norm, borderWidth: 2, pointRadius: 0, tension: 0.15, yAxisID: 'y', _u: c.norm ? 'base100' : 'cur', _dev: o.ccy });
    o.sets.forEach(x => datasets.push({ label: x.name, data: x.values, borderColor: x.color, backgroundColor: x.color, borderWidth: 2.6, pointRadius: o.priceSet ? 4 : 3, pointHoverRadius: 6, spanGaps: true, tension: 0.25, yAxisID: c.norm || !o.priceSet ? 'y' : 'y1', _u: x.u, _dev: o.ccy }));
    const sc = { x: { grid: { display: false }, ticks: Object.assign({ maxTicksLimit: big ? 12 : 6, callback: function(v){ return String(this.getLabelForValue(v)).slice(0, 4); } }, tick) }, y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: tick } };
    if (!c.norm && o.priceSet && o.sets.length) sc.y1 = { position: 'right', grid: { display: false }, ticks: tick };
    return { type: 'line', data: { labels: o.labels, datasets }, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 600 }, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { filter: x => x.raw != null, callbacks: { title: x => frDate(x[0].label), label: x => ' ' + x.dataset.label + ' : ' + (x.dataset._u === 'base100' ? fr(x.raw, 0) : fmtVal(x.dataset._u === 'Mcur' ? x.raw : x.raw, x.dataset._u, x.dataset._dev)) } } }, scales: sc } };
  }
  if (c.type === 'bourse'){
    const p = pricesFor(c) || { dates: [], closes: [], ccy: '' }, up = p.closes.length > 1 && p.closes[p.closes.length - 1] >= p.closes[0];
    return { type: 'line', data: { labels: p.dates, datasets: [{ data: p.closes, borderColor: '#D9A441', backgroundColor: 'rgba(217,164,65,0.10)', fill: true, borderWidth: 2.2, pointRadius: 0, tension: 0.15 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: { duration: 600 }, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { title: x => frDate(x[0].label), label: x => ' ' + fr(x.raw, 2) + ' ' + curSym(p.ccy) } } },
        scales: { x: { grid: { display: false }, ticks: Object.assign({ maxTicksLimit: big ? 10 : 5, callback: function(v){ return String(this.getLabelForValue(v)).slice(0, 4); } }, tick) }, y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: tick } } } };
  }
  if (c.type === 'donut'){
    const rows = (c.rows || []).filter(r => num(r.v) > 0);
    return { type: 'doughnut', data: { labels: rows.map(r => r.label), datasets: [{ data: rows.map(r => num(r.v)), backgroundColor: rows.map((r, i) => r.color || SERIES_COLORS[i % SERIES_COLORS.length]), borderColor: '#161B21', borderWidth: 3 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '64%', animation: { duration: 600 }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => ' ' + x.label + ' : ' + fr(x.raw, 1) + ' ' + (c.unit || '') } } } } };
  }
  const s = seriesData(c, d), first = s.sets[0];
  const datasets = s.sets.map((x, i) => {
    const isLine = c.type === 'courbes' || (i > 0 && first && x.u !== first.u);
    const scale = x.u ? (x.u === '%' ? 'pct' : x.u === 'x' ? 'mul' : 'val') : 'val';
    return { type: isLine ? 'line' : 'bar', label: x.name, data: x.values.map(v => v == null ? null : (x.u === 'Mcur' ? v / 1000 : v)), backgroundColor: isLine ? x.color : x.color, borderColor: x.color, borderWidth: isLine ? 3 : 0, borderRadius: 5, tension: 0.3, pointRadius: isLine ? (big ? 4 : 2.5) : 0, spanGaps: true, yAxisID: c.type === 'barres' && i > 0 && first && x.u !== first.u ? 'y1' : 'y', _u: x.u, _dev: x.devise, order: isLine ? 0 : 1 };
  });
  const fmtTick = u => v => u === '%' ? fr(v, 0) + ' %' : u === 'x' ? fr(v, 0) + 'x' : u === 'Mcur' ? fr(v, 1) + ' Md' : fr(v, Math.abs(v) < 10 ? 1 : 0);
  const u2 = s.sets.find((x, i) => i > 0 && first && x.u !== first.u);
  const scales = { x: { grid: { display: false }, ticks: tick }, y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: Object.assign({ callback: fmtTick(first ? first.u : '') }, tick), beginAtZero: c.type === 'barres' } };
  if (c.type === 'barres' && u2) scales.y1 = { position: 'right', grid: { display: false }, ticks: Object.assign({ callback: fmtTick(u2.u) }, tick) };
  const yoyTxt = x => { if (!c.yoy) return ''; const p = prevOf(x.dataset.data, x.dataIndex); if (p == null || p === 0 || x.raw == null) return ''; return '  (' + fmtPct((x.raw - p) / Math.abs(p) * 100) + (x.dataset._u === '%' ? ', ' + (x.raw - p >= 0 ? '+' : '') + fr(x.raw - p, 1) + ' pt' : '') + ')'; };
  const narrow = !big && s.labels.length * Math.max(1, datasets.filter(x => x.type === 'bar').length) > 8;
  return { type: 'bar', data: { labels: s.labels, datasets }, plugins: c.yoy ? [yoyPlugin] : [], options: { responsive: true, maintainAspectRatio: false, animation: { duration: 600 }, interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: c.yoy ? (narrow ? 44 : big ? 26 : 20) : 0 } },
    plugins: { awYoy: { big }, legend: { display: datasets.length > 1, labels: { color: '#B4BAC4', boxWidth: 10, boxHeight: 10, font: tick.font } }, tooltip: { callbacks: { label: x => ' ' + x.dataset.label + ' : ' + fmtVal(x.dataset._u === 'Mcur' ? x.raw * 1000 : x.raw, x.dataset._u, x.dataset._dev) + yoyTxt(x) } } }, scales } };
}
function drawCharts(root, list, big){
  if (!window.Chart) return;
  const d = doc(), v = ver();
  root.querySelectorAll('canvas[data-chart]').forEach(cv => {
    const id = cv.dataset.chart;
    if (id.startsWith('conc-')){
      const c = v.cards[id.slice(5)]; if (!c) return;
      list.push(new Chart(cv, chartConfig({ type: 'barres', mode: 'tv', keys: ['ca', 'eps'] }, { __other: c.nom }, big))); return;
    }
    if (id.startsWith('mc-')){ const c = v.cards[id.slice(3)]; if (c) try { list.push(new Chart(cv, mcChartConfig(c, big))); } catch(e){} return; }
    if (id.startsWith('kpi-')){
      const c = v.cards[id.slice(4)], r = c && kpiData(c); if (!r || !r.series) return;
      list.push(new Chart(cv, { type: 'line', data: { labels: r.series.labels, datasets: [{ data: r.series.values.map(x => r.u === 'Mcur' ? x / 1000 : x), borderColor: '#D9A441', backgroundColor: 'rgba(217,164,65,0.12)', fill: true, borderWidth: 2.6, tension: 0.25, pointRadius: 3.5, pointBackgroundColor: '#D9A441' }] },
        options: { responsive: true, maintainAspectRatio: false, animation: { duration: 700 }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => ' ' + fmtVal(r.u === 'Mcur' ? x.raw * 1000 : x.raw, r.u, r.devise, r.d) } } },
          scales: { x: { grid: { display: false }, ticks: { color: '#8B93A0' } }, y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#8B93A0' }, beginAtZero: true } } } }));
      return;
    }
    const c = v.cards[id]; if (!c) return;
    try { list.push(new Chart(cv, chartConfig(c, d, big))); } catch(e){ /* graphique impossible : la carte reste lisible */ }
  });
}

/* ====================== ANALYSE IMPORTÉE (contrat wolf-atelier/2.1, 2026-11-14) ======================
   Le paquet de ChatGPT est gardé dans la version (v.reg : sources, données, hypothèses, affirmations, notes). Les cartes
   affichent l'origine et le statut de chaque chiffre (pastille + infobulle : source, page, définition, périmètre, formule).
   Valorisation : moteur pur ATELIER_PAQUET.valoCompute ; les curseurs modifient une copie de travail (c.work), les
   hypothèses de ChatGPT restent affichées et « ↺ » y revient. Pont d'acquisition : ATELIER_PAQUET.pontCompute, résultat
   « incomplet » sans valeur tant qu'une entrée manque. */
const RISK_L = { faible: 'faible', moyenne: 'moyenne', forte: 'forte' };
const VERDICT_L = { acheter: ['Acheter', '#4FD1A5'], renforcer: ['Renforcer', '#4FD1A5'], attendre: ['Attendre', '#D9A441'], alleger: ['Alléger', '#F08A4B'], eviter: ['Éviter', '#E5636B'] };
const regOf = () => { const v = ver(); return v && v.reg ? v.reg : null; };
function traceTxt(item, kind, pt){
  const P = PQ(), reg = regOf(); if (!item || !P) return '';
  const p = pt || P.regLast(item) || item, s = reg && reg.sources[p.source || item.source];
  const st = kind === 'hypothese' ? 'hypothèse d\'analyste' : (P.STATUT_L[p.statut || item.statut] || p.statut || item.statut || '');
  return [item.libelle + (p.periode ? ' (' + p.periode + ')' : ''), 'Statut : ' + st, s ? 'Source : ' + s.titre + (s.editeur ? ', ' + s.editeur : '') + (p.page ? ' — p. ' + p.page : '') : '',
    (p.definition || item.definition) ? 'Définition : ' + (p.definition || item.definition) : '', (p.perimetre || item.perimetre) ? 'Périmètre : ' + (p.perimetre || item.perimetre) : '',
    item.formule ? 'Formule : ' + item.formule : '', item.denominateur ? 'Dénominateur : FCF ' + item.denominateur + (item.fenetre ? ' · fenêtre ' + item.fenetre : '') + (item.methode_calcul ? ' · ' + item.methode_calcul : '') : '',
    kind === 'hypothese' ? 'Justification : ' + (item.justification || '—') + '\nRévisée le ' + frDate(item.date_revision) + (item.confiance ? ' · confiance ' + item.confiance : '') : ''].filter(Boolean).join('\n');
}
// Pastille d'origine : CG (ChatGPT), Document (recopié tel quel du document source), Hyp. (hypothèse d'analyste) + statut.
function pastille(item, kind, pt){
  if (!item) return '';
  const st = kind === 'hypothese' ? 'hypothese' : ((pt && pt.statut) || item.statut || '');
  const org = kind === 'hypothese' ? 'Hyp.' : item.origine === 'societe' ? 'Document' : 'CG';   // Document = recopié tel quel du document source
  const P = PQ();
  return '<span class="aw-orig s-' + esc(st) + '" title="' + esc(traceTxt(item, kind, pt)) + '">' + esc(org) + ' · ' + esc(kind === 'hypothese' ? 'hypothèse' + (item.confiance ? ' ' + item.confiance : '') : (P ? P.STATUT_L[st] || st : st)) + '</span>';
}
// Valeur affichée d'un identifiant du registre (dernier point connu), avec sa pastille.
function regCell(id){
  const P = PQ(), reg = regOf(), r = P && reg ? P.regItem(reg, id) : null;
  if (!r) return { txt: '—', html: '<span class="at-faint">—</span>', v: null };
  const last = P.regLast(r.item), txt = P.fmtItem(r.item);
  return { txt, v: last ? last.valeur : null, item: r.item, kind: r.kind, html: '<b class="' + (last ? '' : 'nd') + '" title="' + esc(traceTxt(r.item, r.kind, last)) + '">' + esc(txt) + '</b>' + (last && last.periode ? ' <small class="at-faint">' + esc(last.periode) + '</small>' : '') };
}
function regSeriesFoot(c, big){
  if (!c.refs || !regOf()) return '';
  const P = PQ(), reg = regOf();
  const items = c.refs.map(id => P.regItem(reg, id)).filter(Boolean);
  const rup = (c.ruptures || []).map(x => '<span class="aw-warn" title="' + esc(x.texte) + '">⚠ Rupture (' + esc({ perimetre: 'périmètre', methode_comptable: 'méthode comptable', definition: 'définition' }[x.type] || x.type) + ') en ' + esc(x.periode) + (big && x.texte ? ' : ' + esc(x.texte) : '') + '</span>');
  const seen = new Set();
  return items.slice(0, big ? 99 : 1).map(r => pastille(r.item, r.kind)).join('') + (!big && items.length > 1 ? '<span class="at-faint">+' + (items.length - 1) + ' séries</span>' : '') + rup.filter(x => { if (seen.has(x)) return false; seen.add(x); return true; }).slice(0, big ? 20 : 1).join('');
}
// Cours retenu : celui du relevé TradingView de la version (figé à sa date).
// Cours EN DIRECT (2026-11-15) : chargé par la vue « Écrans » pour montrer le cours du jour du tournage. Gardé en mémoire
// seulement (jamais écrit dans le fichier) ; tant qu'il n'est pas là, c'est le relevé de la version qui sert.
function coursNow(){
  const v = ver(), t = v && v.tvData, ttm = t && t.self && t.self.ttm, p = t && t.prices;
  const lv = liveOf(v);
  if (lv && isFinite(lv.last)) return { v: lv.last, at: lv.at, ccy: lv.ccy || (p && p.ccy) || 'EUR', live: true };
  const val = ttm && isFinite(ttm.prixActuel) ? ttm.prixActuel : p && p.closes.length ? p.closes[p.closes.length - 1] : null;
  return { v: val, at: t ? t.at : null, ccy: (p && p.ccy) || (t && t.self && t.self.devise) || 'EUR' };
}
const scrLive = {};   // symbole → { at, dates, closes, last, ccy, loading, err }
function liveSym(v){ v = v || ver(); const d = doc(); return (v && v.tvData && v.tvData.sym) || (d && d.tv) || ''; }
function liveOf(v){ const s = liveSym(v), l = s && scrLive[s]; return l && l.closes ? l : null; }
async function loadLive(force, symArg){
  const sym = symArg || liveSym(); if (!sym || RO) return;
  const cur = scrLive[sym];
  if (cur && (cur.loading || (!force && cur.t && Date.now() - cur.t < 5 * 60e3))) return;
  scrLive[sym] = Object.assign({}, cur || {}, { loading: true });
  try {
    const from = new Date(Date.now() - 12 * 365.25 * 864e5).toISOString().slice(0, 10);
    const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(sym) + '&from=' + from + '&adj=1&fresh=1', { cache: 'no-store' }); const j = await r.json();
    const h = j.ok && j.data && j.data[sym]; if (!h || !h.bars || h.bars.length < 5) throw new Error('cours indisponible');
    const iso = ts => new Date(ts * 1000).toISOString().slice(0, 10);
    const w = typeof resampleWeekly === 'function' ? resampleWeekly(h.bars.map(b => iso(b[0])), h.bars.map(b => b[1])) : { dates: h.bars.map(b => iso(b[0])), closes: h.bars.map(b => b[1]) };
    let last = h.bars[h.bars.length - 1][1];
    if (typeof tvFetchSnapshot === 'function'){ try { const s = await tvFetchSnapshot(sym); if (s && s.close > 0) last = s.close; } catch(e){} }
    w.closes[w.closes.length - 1] = last;
    scrLive[sym] = { t: Date.now(), at: new Date().toISOString(), dates: w.dates, closes: w.closes, last, ccy: h.ccy || '' };
  } catch(e){ scrLive[sym] = Object.assign({}, cur || {}, { loading: false, err: e.message || 'erreur', t: Date.now() }); return; }
  // réaffiche l'écran en cours si la vue « Écrans » est ouverte
  if (ui.view === 'ecrans' && $('awEcrStage') && ui.scr) scrGo(ui.scr.i);
}
// Valeur courante d'une hypothèse / donnée pour la carte (curseur compris).
function workVal(c, id){
  if (!id) return null;
  if (c.work && c.work[id] != null && isFinite(c.work[id])) return c.work[id];
  const P = PQ(), reg = regOf(), r = P && reg ? P.regItem(reg, id) : null; if (!r) return null;
  const l = P.regLast(r.item); return l ? l.valeur : null;
}
function valoRes(c){ const P = PQ(); if (!P) return { A: {}, B: {}, named: {}, incomplete: true }; return P.valoCompute(c, id => workVal(c, id), (c.cours === 'auto' || c.cours == null) ? coursNow().v : workVal(c, c.cours)); }
function valoHyps(c){
  const a = c.module_a || {}, b = c.module_b || {}, ids = [];
  [c.base, (a.cagr || {}).pessimiste, (a.cagr || {}).realiste, (a.cagr || {}).optimiste, a.multiple, b.cagr, (b.multiples || {}).bas, (b.multiples || {}).central, (b.multiples || {}).haut].forEach(x => { if (x && !ids.includes(x)) ids.push(x); });
  return ids;
}
function valoRoles(c){
  const a = c.module_a || {}, b = c.module_b || {}, ca = a.cagr || {}, mb = b.multiples || {}, r = {};
  const put = (id, l) => { if (id && !r[id]) r[id] = l; };
  put(c.base, 'FCF/action de départ (F₀)'); put(ca.pessimiste, 'CAGR — pessimiste'); put(ca.realiste, 'CAGR — réaliste'); put(ca.optimiste, 'CAGR — optimiste');
  put(a.multiple, a.multiple === mb.central ? 'Multiple commun (A) = central (B)' : 'Multiple P/FCF commun (module A)'); put(b.cagr, 'CAGR — réaliste'); put(mb.bas, 'Multiple bas (module B)'); put(mb.central, 'Multiple central (module B)'); put(mb.haut, 'Multiple haut (module B)');
  return r;
}
function valoSliders(c){
  const P = PQ(), reg = regOf(), roles = valoRoles(c);
  return '<div class="aw-valo-sl">' + valoHyps(c).map(id => {
    const r = P.regItem(reg, id); if (!r) return '<div class="aw-valo-h"><span>' + esc(id) + '</span><b class="nd">inconnu</b></div>';
    const it = r.item, base = P.regLast(it), cur = workVal(c, id), mod = c.work && c.work[id] != null && base && c.work[id] !== base.valeur;
    const u = it.unite, step = u === '%' || u === 'x' ? 0.5 : 0.05, mn = isFinite(it.min) ? it.min : (base ? base.valeur / 2 : 0), mx = isFinite(it.max) ? it.max : (base ? base.valeur * 2 : 10);
    const show = x => u === '%' ? fr(x, 1) + ' %' : u === 'x' ? fr(x, 1) + 'x' : fr(x, 2) + ' ' + curSym(it.devise || 'EUR');
    return '<label class="aw-valo-h' + (mod ? ' mod' : '') + '" title="' + esc(traceTxt(it, r.kind)) + '"><span>' + esc(roles[id] || it.libelle) + '</span><b data-vlab="' + esc(id) + '">' + (cur == null ? 'non disponible' : show(cur)) + '</b>' +
      (cur == null ? '' : '<input type="range" min="' + mn + '" max="' + mx + '" step="' + step + '" value="' + cur + '" data-vw="' + esc(id) + '" data-vc="' + c.id + '">') +
      '<small>' + (r.kind === 'hypothese' ? 'Hypothèse d\'analyste' + (it.confiance ? ' · confiance ' + esc(it.confiance) : '') + ' · ChatGPT : ' + (base ? show(base.valeur) : '—') : 'Donnée ' + esc(P.STATUT_L[it.statut] || '')) + '</small></label>';
  }).join('') + (c.work && Object.keys(c.work).length ? '<button type="button" class="at-btn sm" data-vreset="' + c.id + '">↺ Revenir aux hypothèses de ChatGPT</button>' : '') + '</div>';
}
function valoResHtml(c, big){
  const r = valoRes(c), cr = coursNow(), cur = cr.ccy, P = PQ(), reg = regOf();
  if (r.incomplete) return '<p class="aw-warn">Calcul incomplet : le FCF par action de départ n\'est pas disponible.</p>';
  const m = x => x == null || !isFinite(x) ? '<span class="nd">—</span>' : fmtVal(x, 'cur', cur);
  const pc = (x, sign) => x == null || !isFinite(x) ? '<span class="nd">—</span>' : '<span class="' + (x >= 0 ? 'pos' : 'neg') + '">' + (sign && x > 0 ? '+' : '') + fr(x, 1) + ' %</span>';
  const A = r.A, B = r.B, sc = [['pessimiste', 'Pessimiste'], ['realiste', 'Réaliste'], ['optimiste', 'Optimiste']], mu = [['bas', 'Multiple bas'], ['central', 'Multiple central'], ['haut', 'Multiple haut']];
  const row = (l, f, list, obj) => '<tr><td class="lb">' + l + '</td>' + list.map(([k]) => '<td>' + f(obj[k]) + '</td>').join('') + '</tr>';
  const tabA = '<table class="aw-table aw-valo-t"><thead><tr><th>Module A — risque opérationnel<small>un seul multiple : ' + (A.realiste ? fr(A.realiste.M, 1) + 'x' : '—') + '</small></th>' + sc.map(([k, l]) => '<th class="sc-' + k + '">' + l + '</th>').join('') + '</tr></thead><tbody>' +
    row('CAGR du FCF/action', x => x ? pc(x.g, true) : '—', sc, A) + row('FCF/action dans ' + r.n + ' ans', x => x ? m(x.F5) : '—', sc, A) + row('Prix théorique dans ' + r.n + ' ans', x => x ? m(x.P5) : '—', sc, A) +
    row('<b>Prix maximal aujourd\'hui</b> (' + fr(r.r, 0) + ' %/an)', x => x ? '<b>' + m(x.Pmax) + '</b>' : '—', sc, A) + row('Rendement annuel au cours', x => x ? pc(x.R, true) : '—', sc, A) + row('Marge de sécurité', x => x ? pc(x.marge, true) : '—', sc, A) + '</tbody></table>';
  const tabB = '<table class="aw-table aw-valo-t"><thead><tr><th>Module B — risque de valorisation<small>CAGR réaliste : ' + (B.central ? fr(B.central.g, 1) + ' %' : '—') + '</small></th>' + mu.map(([k, l]) => '<th>' + l + '</th>').join('') + '</tr></thead><tbody>' +
    row('Multiple P/FCF', x => x ? fr(x.M, 1) + 'x' : '—', mu, B) + row('Prix théorique dans ' + r.n + ' ans', x => x ? m(x.P5) : '—', mu, B) + row('<b>Prix maximal aujourd\'hui</b>', x => x ? '<b>' + m(x.Pmax) + '</b>' : '—', mu, B) + row('Rendement annuel au cours', x => x ? pc(x.R, true) : '—', mu, B) + row('Marge de sécurité', x => x ? pc(x.marge, true) : '—', mu, B) + '</tbody></table>';
  // cohérence des multiples : dénominateur de la base vs celui des multiples de référence
  const baseIt = P.regItem(reg, c.base), dn = baseIt && (baseIt.item.denominateur || (/normalis/.test(norm(baseIt.item.libelle + ' ' + baseIt.item.id)) ? 'normalise' : null));
  const refs = (c.references_multiple || []).map(id => P.regItem(reg, id)).filter(Boolean);
  const warn = [];
  if (!refs.length) warn.push('Aucun multiple historique de référence n\'est rattaché à cette valorisation : les multiples testés ne sont ancrés sur rien de mesuré.');
  refs.forEach(x => { if (dn && x.item.denominateur && x.item.denominateur !== dn) warn.push('« ' + x.item.libelle + ' » (' + P.fmtItem(x.item) + ', ' + (x.item.fenetre || '') + ') est calculé sur un FCF ' + x.item.denominateur + ' et appliqué ici à un FCF ' + dn + ' : comparaison indicative.'); });
  const hypBad = valoHyps(c).map(id => P.regItem(reg, id)).filter(x => x && x.kind === 'hypothese' && x.item.confiance === 'faible').length;
  const s = r.A.realiste;
  const formulas = '<details class="aw-valo-f"' + (big ? ' open' : '') + '><summary>Formules' + (s ? ' (scénario réaliste)' : '') + '</summary><ul>' +
    '<li>F₅ = F₀ × (1 + g)^' + r.n + (s ? ' = ' + fr(s.F0, 2) + ' × (1 + ' + fr(s.g, 1) + ' %)^' + r.n + ' = <b>' + fr(s.F5, 2) + '</b>' : '') + '</li>' +
    '<li>P₅ = F₅ × M' + (s ? ' = ' + fr(s.F5, 2) + ' × ' + fr(s.M, 1) + ' = <b>' + fr(s.P5, 2) + '</b>' : '') + '</li>' +
    '<li>P_max = P₅ ÷ (1 + r)^' + r.n + (s ? ' = ' + fr(s.P5, 2) + ' ÷ ' + fr(Math.pow(1 + r.r / 100, r.n), 4) + ' = <b>' + fr(s.Pmax, 2) + '</b>' : '') + '</li>' +
    '<li>Rendement annuel au cours = (P₅ ÷ cours)^(1/' + r.n + ') − 1' + (s && s.R != null ? ' = <b>' + fr(s.R, 1) + ' %</b>' : '') + '</li>' +
    '<li>Marge de sécurité = (P_max − cours) ÷ P_max' + (s && s.marge != null ? ' = <b>' + fr(s.marge, 1) + ' %</b>' : '') + ' — positive : cours sous le prix d\'entrée.</li></ul></details>';
  return '<div class="aw-valo-cours">Cours : <b>' + (cr.v == null ? 'non relevé' : fmtVal(cr.v, 'cur', cur)) + '</b>' + (cr.at ? ' <span class="at-faint">TradingView, ' + frDate(cr.at) + '</span>' : '') + ' · F₀ = <b>' + fmtVal(r.F0, 'cur', cur) + '</b> ' + (baseIt ? pastille(baseIt.item, baseIt.kind) : '') + '</div>' +
    '<div class="aw-tscroll">' + tabA + '</div><div class="aw-tscroll">' + tabB + '</div>' +
    (warn.length || hypBad ? '<div class="aw-valo-w">' + warn.map(w => '<p>⚠ ' + esc(w) + '</p>').join('') + (hypBad ? '<p>⚠ ' + hypBad + ' hypothèse' + (hypBad > 1 ? 's' : '') + ' en confiance « faible ».</p>' : '') + '</div>' : '') +
    formulas + '<p class="aw-valo-m">P_max est un prix d\'entrée pour viser ' + fr(r.r, 0) + ' % par an hors dividendes, pas une valeur intrinsèque certaine. Dividendes exclus. Hypothèses d\'analyste : jamais des prévisions de la société.</p>';
}
function valoHtml(c, big){
  if (!PQ() || !regOf()) return '<p class="at-faint">Carte d\'une analyse importée : le module js/atelier-paquet.js n\'est pas chargé.</p>';
  return '<div class="aw-valo' + (big ? ' big' : '') + '">' + valoSliders(c) + '<div class="aw-valo-r" data-vres="' + c.id + '">' + valoResHtml(c, big) + '</div></div>';
}
function riskHtml(c, big){
  const v = ver(), seg = c.segment && v.sections.find(s => s.pid === c.segment), lv = x => '<span class="aw-lvl l-' + esc(x || '') + '">' + esc(RISK_L[x] || x || '—') + '</span>';
  return '<div class="aw-risk' + (big ? ' big' : '') + '"><div class="aw-risk-h"><span class="aw-chip ' + (c.nature === 'valorisation' ? 'gold' : '') + '">' + (c.nature === 'valorisation' ? 'Risque de valorisation' : 'Risque économique') + '</span>' + (seg ? '<span class="aw-chip">' + esc(seg.titre) + '</span>' : '') + (c.horizon ? '<span class="aw-chip">' + esc(c.horizon) + '</span>' : '') + '</div>' +
    '<div class="aw-risk-l"><div><small>Probabilité</small>' + lv(c.probabilite) + '</div><div><small>Gravité</small>' + lv(c.gravite) + '</div></div>' +
    (c.mecanisme ? '<p><b>Mécanisme.</b> ' + esc(c.mecanisme) + '</p>' : '') + (c.impact ? '<p><b>Impact.</b> ' + esc(c.impact) + (c.impact_statut ? ' <span class="aw-orig s-' + esc(c.impact_statut) + '">' + esc(PQ() ? PQ().STATUT_L[c.impact_statut] || c.impact_statut : c.impact_statut) + '</span>' : '') + '</p>' : '') +
    ((c.indicateurs || []).length ? '<div class="aw-tags"><b>À surveiller :</b> ' + c.indicateurs.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>' : '') + srcLinks(c.sources) + '</div>';
}
function srcLinks(ids){
  const reg = regOf(); if (!reg || !(ids || []).length) return '';
  return '<div class="aw-srcs">' + ids.map(id => { const s = reg.sources[id], a = reg.affirmations[id]; if (s) return s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.titre) + '</a>' : '<span>' + esc(s.titre) + '</span>'; if (a) return '<span title="' + esc(a.texte) + '">' + esc(a.texte.slice(0, 60)) + '</span>'; return ''; }).join('') + '</div>';
}
function affList(ids){
  const reg = regOf(); if (!reg || !(ids || []).length) return '';
  return '<ul class="aw-affs">' + ids.map(id => { const a = reg.affirmations[id]; if (!a) return ''; return '<li>' + esc(a.texte) + ' <span class="aw-orig s-' + (a.nature === 'fait' ? 'publie' : 'estimation') + '">' + esc({ fait: 'fait', interpretation: 'interprétation', consensus: 'consensus' }[a.nature] || a.nature) + '</span>' + srcLinks(a.sources) + '</li>'; }).join('') + '</ul>';
}
function marcheHtml(c, big){
  const v = ver(), segs = (c.segments_concernes || []).map(id => v.sections.find(s => s.pid === id)).filter(Boolean);
  const st = (l, id) => { const x = regCell(id); return '<div><small>' + l + '</small>' + (id ? x.html : '<span class="at-faint">—</span>') + '</div>'; };
  return '<div class="aw-mkt' + (big ? ' big' : '') + '"><div class="aw-mkt-n">' + esc(c.nom || '') + (c.horizon ? ' <span class="at-faint">· ' + esc(c.horizon) + '</span>' : '') + '</div>' +
    '<div class="aw-mkt-s">' + st('Taille', c.taille_marche) + st('Croissance', c.croissance) + st('Part de l\'entreprise', c.part_entreprise) + '<div><small>Cyclicité</small><span class="aw-lvl l-' + esc(c.cyclicite || '') + '">' + esc(c.cyclicite || '—') + '</span></div></div>' +
    ((c.moteurs || []).length ? '<div class="aw-tags"><b>Moteurs :</b> ' + c.moteurs.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>' : '') +
    (c.capacite ? '<p><b>Capacité.</b> ' + esc(c.capacite) + '</p>' : '') + (c.risque_ralentissement ? '<p><b>Risque de ralentissement.</b> ' + esc(c.risque_ralentissement) + '</p>' : '') +
    (segs.length ? '<div class="aw-tags"><b>Segments :</b> ' + segs.map(s => '<span>' + esc(s.titre) + '</span>').join('') + '</div>' : '') + (big ? affList(c.affirmations) : '') + '</div>';
}
function acqHtml(c, big){
  const P = PQ(); if (!P || !regOf()) return '<p class="at-faint">Carte d\'une analyse importée.</p>';
  const val = id => { const x = regCell(id); return x.v; };
  const R = P.pontCompute(c, val, !!c.force);
  const cell = id => id ? regCell(id).html : '<span class="at-faint">non fourni</span>';
  const fin = (c.financement || []).map(f => '<div><small>' + esc({ actions: 'Actions', dette: 'Dette', hybride: 'Hybride' }[f.mode] || f.mode) + '</small>' + cell(f.donnee) + '</div>').join('');
  const lines = R.lines.map(x => '<tr class="' + (x.skip ? 'skip' : x.missing ? 'miss' : '') + '"><td class="lb">' + (x.sign > 0 ? '+ ' : '− ') + esc(x.l) + (x.skip ? ' <small>(déjà dans le FCF retenu)</small>' : '') + '</td><td>' + (x.absent ? '<span class="at-faint">—</span>' : cell(x.id)) + '</td></tr>').join('');
  const res = R.complete || R.forced
    ? '<div class="aw-acq-res' + (R.forced ? ' forced' : '') + '">' + (R.forced ? '<p class="aw-warn">Hors éléments manquants : ' + esc(R.missing.join(', ')) + '</p>' : '') +
      '<div><small>FCF pro forma « prouvé »</small><b>' + fmtVal(R.fcf, 'Mcur', 'EUR') + '</b></div><div><small>FCF/action prouvé</small><b>' + fmtVal(R.fcfParAction, 'cur', 'EUR') + '</b></div>' +
      '<div><small>Avec synergies hypothétiques</small><b>' + (R.fcfParActionHypo == null ? '—' : fmtVal(R.fcfParActionHypo, 'cur', 'EUR')) + '</b></div></div>'
    : '<div class="aw-acq-inc"><b>Pont incomplet</b> : aucun FCF/action pro forma n\'est calculé. Manque : ' + esc(R.missing.join(', ')) + '.' + (isRo() ? '' : ' <button type="button" class="at-btn sm" data-pforce="' + c.id + '">Calculer quand même (manquants = 0)</button>') + '</div>';
  return '<div class="aw-acq' + (big ? ' big' : '') + '"><div class="aw-risk-h"><span class="aw-chip gold">' + esc(c.cible || '') + '</span>' + (c.date ? '<span class="aw-chip">' + esc(c.date) + '</span>' : '') + (c.statut_operation ? '<span class="aw-chip">' + esc({ annoncee: 'annoncée', realisee: 'réalisée', integree: 'intégrée' }[c.statut_operation] || c.statut_operation) + '</span>' : '') + '</div>' +
    (c.logique ? '<p>' + esc(c.logique) + '</p>' : '') +
    '<div class="aw-mkt-s"><div><small>Prix</small>' + cell(c.prix) + '</div>' + fin + '<div><small>Dette reprise</small>' + cell(c.dette_reprise) + '</div><div><small>Dilution</small><b>' + (R.dilution == null ? '—' : fr(R.dilution, 2) + ' %') + '</b></div></div>' +
    (big || true ? '<div class="aw-tscroll"><table class="aw-table aw-acq-t"><tbody>' + lines + '<tr><td class="lb">Coûts d\'intégration ponctuels (hors FCF normalisé)</td><td>' + cell((c.pont || {}).couts_integration_ponctuels) + '</td></tr><tr><td class="lb">Synergies hypothétiques</td><td>' + cell((c.pont || {}).synergies_hypothetiques) + '</td></tr><tr><td class="lb">Actions avant / émises</td><td>' + cell((c.pont || {}).actions_avant) + ' / ' + cell((c.pont || {}).actions_emises) + '</td></tr></tbody></table></div>' : '') +
    res + (c.force && !isRo() ? '<button type="button" class="at-btn sm" data-pforce="' + c.id + '">Revenir au calcul strict</button>' : '') + '</div>';
}
function chronoHtml(c, big){
  const ev = (c.evenements || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return '<ol class="aw-chrono' + (big ? ' big' : '') + '">' + ev.map(e => '<li class="' + (e.nature === 'prevu' ? 'prevu' : '') + '"><span class="d">' + esc(e.date || '') + '</span><div><b>' + esc(e.titre || '') + '</b>' + (e.nature === 'prevu' ? ' <span class="aw-chip">prévu</span>' : '') + (e.texte ? '<p>' + esc(e.texte) + '</p>' : '') + (e.source ? srcLinks([e.source]) : '') + '</div></li>').join('') + '</ol>';
}
function decisionHtml(c, big){
  const v = ver(), vd = VERDICT_L[c.verdict], missing = ['verdict', 'hypotheses', 'prix_entree', 'risques', 'invalidation'].filter(k => !c[k] || (Array.isArray(c[k]) && !c[k].length));
  let pe = '—';
  if (c.prix_entree && String(c.prix_entree).startsWith('valo:')){ const vc = Object.values(v.cards).find(x => x.type === 'valorisation' && x.pid === 'valo') || Object.values(v.cards).find(x => x.type === 'valorisation'); const r = vc ? valoRes(vc) : null; const x = r && r.named[c.prix_entree.slice(5)]; pe = x == null ? '—' : fmtVal(x, 'cur', coursNow().ccy) + ' <small class="at-faint">(suit les curseurs de la valorisation)</small>'; }
  else if (c.prix_entree) pe = regCell(c.prix_entree).html;
  const cr = coursNow();
  const list = (t, a0, cls) => { const a = asList(a0); return a.length ? '<div class="aw-dec-l ' + (cls || '') + '"><b>' + t + '</b><ul>' + a.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : ''; };
  const risks = (c.risques || []).map(id => v.cards[id]).filter(Boolean);
  const hyps = (c.hypotheses || []).map(id => regCell(id));
  return '<div class="aw-dec' + (big ? ' big' : '') + '">' + (missing.length ? '<p class="aw-warn">Décision incomplète : manque ' + esc(missing.join(', ')) + '.</p>' : '') +
    '<div class="aw-dec-top"><span class="aw-verdict big" style="--vc:' + (vd ? vd[1] : '#8FA3B8') + '">' + esc(missing.length ? 'Incomplète' : (vd ? vd[0] : c.verdict || '?')) + '</span><div><small>Prix d\'entrée</small><b>' + pe + '</b></div><div><small>Cours</small><b>' + (cr.v == null ? '—' : fmtVal(cr.v, 'cur', cr.ccy)) + '</b></div>' + (c.date ? '<div><small>Date</small><b>' + frDate(c.date) + '</b></div>' : '') + '</div>' +
    (c.resume ? '<p>' + esc(c.resume) + '</p>' : '') +
    '<div class="aw-dec-g">' + list('Conditions d\'achat', c.conditions_achat) + list('Invalidation', c.invalidation, 'neg') + list('À surveiller', c.a_surveiller) +
    (risks.length ? '<div class="aw-dec-l"><b>Risques</b><ul>' + risks.map(r => '<li>' + esc(r.titre || '') + ' <small class="at-faint">' + esc([RISK_L[r.probabilite], RISK_L[r.gravite]].filter(Boolean).join(' / ')) + '</small></li>').join('') + '</ul></div>' : '') +
    (hyps.length ? '<div class="aw-dec-l"><b>Hypothèses</b><ul>' + hyps.map(h => '<li>' + esc(h.item ? h.item.libelle : '?') + ' : ' + h.html + '</li>').join('') + '</ul></div>' : '') + '</div></div>';
}
function scoreHtml(c, big){
  const k = (c.criteres || []), n = k.filter(x => isFinite(x.note)), avg = n.length ? n.reduce((t, x) => t + x.note, 0) / n.length : null;
  return '<div class="aw-score' + (big ? ' big' : '') + '">' + (avg != null ? '<div class="aw-score-avg"><b>' + fr(avg, 1) + '</b><span>/ 10</span></div>' : '') +
    k.map(x => '<div class="aw-score-r"><span class="lb">' + esc(x.nom) + '</span><span class="bar"><i style="width:' + Math.max(0, Math.min(100, (x.note || 0) * 10)) + '%"></i></span><b>' + (isFinite(x.note) ? fr(x.note, 0) : '—') + '</b>' + (x.justification ? '<small>' + esc(x.justification) + '</small>' : '') + '</div>').join('') +
    '<p class="aw-valo-m">Synthèse éditoriale de l\'analyste — ni une mesure statistique, ni un signal d\'achat.</p></div>';
}
// Curseurs de la valorisation : mise à jour des résultats SANS reconstruire la carte (le curseur garde la main).
document.addEventListener('input', e => {
  const t = e.target.closest && e.target.closest('[data-vw]'); if (!t) return;
  const v = ver(), c = v && v.cards[t.dataset.vc]; if (!c) return;
  c.work = c.work || {}; c.work[t.dataset.vw] = Number(t.value);
  document.querySelectorAll('[data-vres="' + c.id + '"]').forEach(el => { el.innerHTML = valoResHtml(c, !!el.closest('.aw-valo.big')); });
  const it = PQ().regItem(v.reg, t.dataset.vw); document.querySelectorAll('[data-vlab="' + CSS.escape(t.dataset.vw) + '"]').forEach(el => { const u = it && it.item.unite, x = Number(t.value); el.textContent = u === '%' ? fr(x, 1) + ' %' : u === 'x' ? fr(x, 1) + 'x' : fr(x, 2) + ' ' + curSym((it && it.item.devise) || 'EUR'); });
  if (!RO) touch();
});
document.addEventListener('change', e => {
  const t = e.target.closest && e.target.closest('[data-vw]'); if (!t) return;
  const v = ver(); if (!v) return; Object.values(v.cards).filter(x => x.type === 'decision').forEach(refreshCard);
  const c = v.cards[t.dataset.vc]; if (c && !document.querySelector('[data-vreset="' + c.id + '"]')) refreshCard(c);
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-vreset],[data-pforce]'); if (!b) return;
  const v = ver(), c = v && v.cards[b.dataset.vreset || b.dataset.pforce]; if (!c) return;
  if (b.dataset.vreset) delete c.work; else c.force = !c.force;
  if (!RO) touch(); refreshCard(c); Object.values(v.cards).filter(x => x.type === 'decision').forEach(refreshCard);
  if (ui.big === c.id) openBig(c.id);
});

/* ====================== ÉCRANS DE LA VIDÉO (contrat wolf-atelier/3, 2026-11-14) ======================
   ChatGPT fournit le récit (un message = un écran), Claude/l'appli fait la mise en page. Un écran est dessiné à
   1600×900 puis mis à l'échelle de son cadre (carte, vue agrandie, vue « Écrans », plein écran). Règle de la maquette
   validée (https://claude.ai/artifact/MQmec4EXTTTFty1ExG27RQ) : une idée par écran, le titre dit ce qu'il faut retenir,
   un seul visuel principal, les sources en petit en bas. Image : celle ajoutée à la carte (c.imgs), sinon un pictogramme. */
const PICTOS = {
  navire: '<path d="M10 40h44l-6 10H16z"/><path d="M18 40V28h20v12M38 32h8l4 8"/><path d="M26 28v-8h6v8"/><path d="M6 56c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3"/>',
  usine: '<path d="M8 54V30l12 8v-8l12 8v-8l12 8V14h8v40z"/><path d="M8 54h48"/><path d="M18 46h6M30 46h6M42 46h6"/>',
  cable: '<path d="M8 20c12 0 12 24 24 24s12-24 24-24"/><path d="M8 32c12 0 12 24 24 24s12-24 24-24" opacity=".6"/><path d="M34 6l-6 12h8l-6 12"/>',
  ville: '<path d="M6 56h52"/><path d="M10 56V30h10v26M24 56V16h12v40M40 56V26h14v30"/><path d="M28 22h4M28 30h4M28 38h4M44 32h6M44 40h6"/>',
  fibre: '<circle cx="32" cy="32" r="6"/><path d="M32 26V8M32 38v18M26 32H8M38 32h18M27 27L14 14M37 37l13 13M37 27l13-13M27 37L14 50"/>',
  eolien: '<path d="M32 30v28"/><circle cx="32" cy="26" r="3"/><path d="M32 23L30 6M35 28l15 8M29 28l-15 8"/><path d="M24 58h16"/>',
  marche: '<path d="M8 52l14-14 10 8 22-24"/><path d="M42 22h12v12"/>',
  bouclier: '<path d="M32 6l20 8v14c0 14-9 24-20 30C21 52 12 42 12 28V14z"/><path d="M32 22v14M32 42v2"/>',
  accord: '<path d="M6 30l10-10 8 6 8-6 8 6 8-6 10 10"/><path d="M16 36l10 10c2 2 5 2 7 0l14-14"/>',
  personne: '<circle cx="32" cy="20" r="10"/><path d="M12 56c2-12 10-18 20-18s18 6 20 18"/>',
  balance: '<path d="M32 8v48M18 56h28M12 18h40"/><path d="M12 18l-6 16h12zM52 18l-6 16h12z"/>',
  graphique: '<path d="M8 56h48M14 48V34M26 48V24M38 48V30M50 48V14"/>'
};
function pictoFor(txt){
  const t = norm(txt);
  const pick = [['navire', /navire|bateau|pose|mer|sous-marin|offshore/], ['eolien', /eolien|eolienne|vent|renouvel/], ['usine', /usine|fabrication|production|atelier|bobine/],
    ['fibre', /fibre|telecom|data|donnees|internet|5g/], ['ville', /ville|batiment|immeuble|construction|urbain/], ['cable', /cable|reseau|ligne|haute tension|electri|cuivre|metal/],
    ['accord', /acquisition|rachat|fusion|achat de/], ['bouclier', /risque|danger|menace|protection|fosse|moat/], ['personne', /dirigeant|pdg|direction|patron|ceo/],
    ['balance', /valorisation|prix|cours|decision/], ['marche', /marche|demande|croissance|tendance/]].find(([, re]) => re.test(t));
  return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + PICTOS[pick ? pick[0] : 'graphique'] + '</svg>';
}
const nb = s => String(s).replace(/ (?=(%|€|\$|Md|M€|M\$|x\b))/g, ' ');
// Toutes les cartes « écran » de la version, dans l'ordre des sections.
/* Intercalaires (2026-11-15, demande de l'utilisateur : « on ne comprend pas qu'on passe d'un métier à l'autre ») :
   un écran à fond uni avec le titre en grand est inséré AUTOMATIQUEMENT avant le premier écran de chaque chapitre.
   Ce ne sont pas des cartes (rien n'est écrit dans le fichier) ; « Intercalaires » dans la barre les retire (v.scrInter = false). */
function ecranList(v){
  v = v || ver(); if (!v) return [];
  const cards = orderedSections(v).flatMap(s => s.cards.map(id => v.cards[id]).filter(c => c && c.type === 'ecran'));
  if (v.scrInter === false) return cards;
  const out = []; let last = null;
  cards.forEach(c => { if (c.chap && c.chap !== last) out.push({ id: 'inter_' + c.chap, type: 'ecran', inter: true, chap: c.chap }); last = c.chap; out.push(c); });
  return out;
}
const poleTitle = t => String(t || '').replace(/^p[oô]le\s+/i, '');
function scrCtx(c){
  const v = ver(), P = PQ(), reg = v && v.reg; if (!P || !reg) return null;
  if (c.inter){
    const chaps = (reg.recit && reg.recit.chapitres) || [], ci = chaps.findIndex(k => k.id === c.chap), ch = chaps[ci]; if (!ch) return null;
    return { reg, ch, ci, inter: true, m: { phrase: 'Chapitre ' + (ci + 1) + ' : ' + poleTitle(ch.titre), a_dire: 'Transition : on passe au chapitre « ' + poleTitle(ch.titre) + ' ».' } };
  }
  const mm = P.messageOf(reg, c.chap, c.msg); if (!mm) return null;
  const chaps = (reg.recit && reg.recit.chapitres) || [], ci = chaps.indexOf(mm.ch);
  return { reg, ch: mm.ch, m: mm.m, ci, model: P.screenModel(reg, mm.m) };
}
function scrFoot(x){
  // légende discrète sur UNE ligne (titres des sources seulement ; le détail des pages reste dans « 📊 Données »)
  const src = [...new Set(x.model.sources.map(s => s.titre))].map(esc).join(' · ');
  const img = x.c && (x.c.imgs || [])[0];
  return '<div class="sc-foot">' + (x.model.hyp ? '<span class="sc-pill">Hypothèse d\'analyste</span>' : '') + '<span>' + (src || '') + (img && img.leg ? (src ? ' · ' : '') + 'Image : ' + esc(img.leg) : '') + '</span></div>';
}
/* Blocs d'analyse rattachés à un écran (2026-11-14, après le retour « écrans vides ») : un message peut nommer
   risques:[ids], marches:[ids], acquisition:id, score:true, valo_modules:true, etapes:[…], libelles:{id: nom affiché}.
   Ils passent AVANT le visuel : un écran n'affiche jamais « données non fournies » quand le paquet a de quoi le remplir. */
// Une liste du paquet peut arriver en phrase (export Muse) : on la traite comme une liste d'un élément.
const asList = v => Array.isArray(v) ? v : (v == null || v === '' ? [] : [String(v)]);
function scrLabel(x, it){ const L = x.m.libelles || {}; return L[it.id] || it.item.libelle; }
// « 2026-09-15 » → « 15/09/2026 », « TTM2026-09-30 » → « 12 mois au 30/09/2026 », « FY2025 » → « 2025 »
function scrPeriod(p){
  const s = PQ().periodLabel(p), d = s.match(/^(TTM)?(\d{4})-(\d{2})-(\d{2})$/);
  return d ? (d[1] ? '12 mois au ' : '') + d[4] + '/' + d[3] + '/' + d[2] : s;
}
function scrKpis(x, items, cls){
  const P = PQ(), ok = (items || []).map(it => ({ it, l: P.regLast(it.item) })).filter(o => o.l && o.l.valeur != null);
  if (!ok.length) return '';
  return '<div class="sc-kpis ' + (cls || '') + ' n' + Math.min(ok.length, 4) + '">' + ok.map(o => { const t = nb(P.fmtItem(o.it.item, o.l)), lab = scrLabel(x, o.it), per = o.l.periode ? scrPeriod(o.l.periode) : '';
    return '<div><b class="sc-num' + (t.length > 11 ? ' longer' : t.length > 8 ? ' long' : '') + '">' + esc(t) + '</b><span>' + esc(lab) + (per && !lab.includes(per) ? ' · ' + esc(per) : '') + '</span></div>'; }).join('') + '</div>';
}
const LV_L = { faible: 'faible', moyenne: 'moyenne', forte: 'forte' };
const LV_N = { faible: 1, moyenne: 2, forte: 3 };
// jauge à 3 points (faible / moyenne / forte), couleur selon le niveau
const dots = lv => '<span class="sx-dots l' + (LV_N[lv] || 0) + '">' + [1, 2, 3].map(n => '<i' + (n <= (LV_N[lv] || 0) ? ' class="on"' : '') + '></i>').join('') + '</span>';
const cap = s => { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; };
function scrBlocks(x){
  const m = x.m, b = (x.reg && x.reg.blocs) || {}, P = PQ();
  if (m.acquisition){
    const a = (b.acquisitions || []).find(k => k.id === m.acquisition);
    if (a){
      const yr = String(a.date || '').slice(0, 4);
      return '<div class="sc-acq"><div class="sc-acq-id"><b class="sc-num">' + esc(yr) + '</b><span>' + esc(a.cible || '') + '</span><small>' + esc(a.statut_operation === 'realisee' ? 'opération réalisée' : 'intégrée au groupe') + '</small></div>' +
        '<div class="sc-acq-body"><p class="sc-acq-log">' + esc(a.logique || '') + '</p>' + scrKpis(x, x.model.items, 'sm') + '</div></div>';
    }
  }
  // risques : une ligne par risque (titre + jauges à gauche, mécanisme en grand à droite), sans cadre
  if ((m.risques || []).length){
    const rs = m.risques.map(id => (b.risques || []).find(r => r.id === id)).filter(Boolean);
    if (rs.length) return '<div class="sx-risks n' + rs.length + '">' + rs.map(r => '<div class="sx-risk"><div class="sx-rl"><h3>' + esc(r.titre || '') + '</h3>' +
      '<div class="sx-meter"><span>Probabilité</span>' + dots(r.probabilite) + '</div><div class="sx-meter"><span>Gravité</span>' + dots(r.gravite) + '</div></div>' +
      '<div class="sx-rr"><p class="sx-main">' + esc(cap(r.mecanisme)) + '</p><p class="sx-eff">→ ' + esc(cap(r.impact)) + '</p>' + ((r.indicateurs || []).length ? '<p class="sx-watch">À surveiller : ' + esc(r.indicateurs.join(', ')) + '</p>' : '') + '</div></div>').join('') + '</div>';
  }
  // marchés : un seul = trois colonnes ; plusieurs = un tableau (une ligne par marché)
  if ((m.marches || []).length){
    const ms = m.marches.map(id => (b.marches || []).find(k => k.id === id)).filter(Boolean);
    const cyc = { faible: 'Peu cyclique', moyenne: 'Cycle moyen', forte: 'Très cyclique' };
    if (ms.length === 1){ const k = ms[0];
      return '<div class="sx-mk1"><div class="sx-mk1-h"><b>' + esc(k.nom || '') + '</b><div class="sx-meter"><span>' + esc(cyc[k.cyclicite] || 'Cycle') + '</span>' + dots(k.cyclicite) + '</div></div>' +
        '<div class="sx-cols3"><div><em>Ce qui pousse</em><p>' + esc((k.moteurs || []).join(', ')) + '</p></div><div><em>Ce qui limite</em><p>' + esc(cap(k.capacite)) + '</p></div><div><em>Ce qui peut freiner</em><p>' + esc(cap(k.risque_ralentissement)) + '</p></div></div></div>';
    }
    if (ms.length) return '<div class="sx-mtab"><div class="sx-mtr hd"><span>Marché</span><span>Cycle</span><span>Ce qui pousse</span><span>Ce qui peut freiner</span></div>' +
      ms.map(k => '<div class="sx-mtr"><b>' + esc(k.nom || '') + (k.pole ? '<small>' + esc(P.poleName(x.reg, k.pole)) + '</small>' : '') + '</b><span>' + dots(k.cyclicite) + '</span><span>' + esc((k.moteurs || []).join(', ')) + '</span><span>' + esc(cap(k.risque_ralentissement)) + '</span></div>').join('') + '</div>';
  }
  if (m.score && b.score && (b.score.criteres || []).length){
    const cs = b.score.criteres, tot = cs.reduce((t, c) => t + (+c.note || 0), 0);
    return '<div class="sc-score"><div class="sc-score-l">' + cs.map(c => '<div><span>' + esc(c.nom) + '</span><div class="sc-track"><div style="width:' + Math.round((+c.note || 0) * 10) + '%;background:' + ((+c.note || 0) >= 7 ? '#4FD1A5' : (+c.note || 0) >= 5 ? '#F2C43D' : '#E5636B') + '"></div></div><b>' + esc(String(c.note)) + '/10</b><small>' + esc(c.justification || '') + '</small></div>').join('') + '</div>' +
      '<div class="sc-side"><b class="sc-num">' + esc(fr(tot / cs.length, 1)) + '</b><span>note moyenne sur 10</span><small>Score éditorial, pas une mesure comptable</small></div></div>';
  }
  if (m.valo_rendement){
    const vc = Object.values(ver().cards).find(k => k.type === 'valorisation'), r = vc ? valoRes(vc) : null, cr = coursNow();
    if (r && !r.incomplete && cr.v != null){
      const sc = [['Pessimiste', r.A.pessimiste], ['Réaliste', r.A.realiste], ['Optimiste', r.A.optimiste]].filter(s => s[1] && s[1].R != null);
      return '<div class="sc-kpis n' + sc.length + '">' + sc.map(([l, s]) => '<div><b class="sc-num ' + (s.R >= r.r ? 'pos' : s.R >= 0 ? '' : 'neg') + '">' + esc(nb((s.R >= 0 ? '+' : '') + fr(s.R, 1) + ' %')) + '</b><span>par an pendant 5 ans · scénario ' + esc(l.toLowerCase()) + ' (' + esc(nb(fr(s.P5, 0) + ' €')) + ' dans 5 ans)</span></div>').join('') + '</div>' +
        '<p class="sc-ref">Si j\'achète au cours de ' + esc(nb(fr(cr.v, 2) + ' ' + curSym(cr.ccy))) + (cr.at ? ' (' + esc(frDate(cr.at)) + ')' : '') + ', hors dividendes · objectif : ' + esc(String(r.r)) + ' % par an</p>';
    }
  }
  if (m.valo_modules){
    const vc = Object.values(ver().cards).find(k => k.type === 'valorisation'), r = vc ? valoRes(vc) : null;
    if (r && !r.incomplete){
      const e = v => v == null || !isFinite(v) ? '—' : nb(fr(v, 0) + ' ' + curSym(coursNow().ccy));
      const row = (l, s, hl) => s ? '<tr' + (hl ? ' class="hl"' : '') + '><td>' + l + '</td><td>' + esc(nb((s.g >= 0 ? '+' : '') + fr(s.g, 0) + ' %')) + '</td><td>' + esc(nb(fr(s.M, 0) + 'x')) + '</td><td>' + esc(e(s.P5)) + '</td><td><b>' + esc(e(s.Pmax)) + '</b></td></tr>' : '';
      return '<div class="sc-valo"><table><thead><tr><th>Test</th><th>Croissance du FCF/action</th><th>Multiple P/FCF</th><th>Prix dans 5 ans</th><th>Prix max. aujourd\'hui (' + esc(String(r.r)) + ' %/an)</th></tr></thead><tbody>' +
        '<tr class="grp"><td colspan="5">A · on fait varier la croissance</td></tr>' + row('Pessimiste', r.A.pessimiste) + row('Réaliste', r.A.realiste, 1) + row('Optimiste', r.A.optimiste) +
        '<tr class="grp"><td colspan="5">B · on fait varier le multiple</td></tr>' + row('Multiple bas', r.B.bas) + row('Multiple central', r.B.central, 1) + row('Multiple haut', r.B.haut) + '</tbody></table></div>';
    }
  }
  return '';
}
/* Écran « échelle de prix » = COURS DE L'ACTION + les 3 prix maximum posés dessus (2026-11-15, demande de l'utilisateur).
   Module retenu : B (on garde la croissance réaliste, on fait varier le MULTIPLE : bas / central / haut), sauf si le message
   dit valo_module:"A". Le texte sous le graphique est CALCULÉ (le texte du paquet citait le module A : 64 / 80 €). */
function scrValoPts(x){
  const vc = Object.values(ver().cards).find(k => k.type === 'valorisation'), r = vc ? valoRes(vc) : null;
  if (!r || r.incomplete) return null;
  const mod = String(x.m.valo_module || 'B').toUpperCase() === 'A' ? 'A' : 'B';
  const pc = g => (g >= 0 ? '+' : '') + fr(g, 0) + ' %/an';
  const pts = (mod === 'B' ? [['Multiple haut', r.B.haut], ['Multiple central', r.B.central], ['Multiple bas', r.B.bas]] : [['Optimiste', r.A.optimiste], ['Réaliste', r.A.realiste], ['Pessimiste', r.A.pessimiste]])
    .filter(p => p[1] && isFinite(p[1].Pmax)).map(([l, s], i) => ({ l, s, tag: mod === 'B' ? fr(s.M, 0) + 'x' : pc(s.g), key: ['haut', 'central', 'bas'][i] }));
  return pts.length ? { r, mod, pts } : null;
}
function valoSentence(x){
  const o = scrValoPts(x); if (!o) return '';
  const { r, mod, pts } = o, s0 = pts[0].s, eur = v => nb(fr(v, 0) + ' ' + curSym(coursNow().ccy)), cr = coursNow();
  const lst = pts.slice().reverse().map(p => eur(p.s.Pmax) + (mod === 'B' ? ' à ' + p.tag : ' (' + p.tag + ')')).join(', ');
  const mid = pts.find(p => p.key === 'central');
  let t = 'Prix maximum à payer aujourd\'hui pour gagner ' + r.r + ' % par an pendant ' + r.n + ' ans (hors dividendes), avec ' + nb(fr(r.F0, 2) + ' ' + curSym(coursNow().ccy)) + ' de FCF par action ' +
    (mod === 'B' ? 'qui croît de ' + nb((s0.g >= 0 ? '+' : '') + fr(s0.g, 0) + ' %') + ' par an' : 'et un multiple de ' + nb(fr(s0.M, 0) + 'x')) + ' : ' + lst + '.';
  if (mid && cr.v != null){ const e = (cr.v / mid.s.Pmax - 1) * 100; t += ' Au cours de ' + nb(fr(cr.v, 2) + ' ' + curSym(cr.ccy)) + ', l\'action est ' + nb(fr(Math.abs(e), 0) + ' %') + (e >= 0 ? ' au-dessus' : ' en dessous') + ' du prix central.'; }
  return t;
}
function scrValoChart(x){
  const o = scrValoPts(x); if (!o) return '';
  loadLive();
  const v = ver(), lv = liveOf(v), p = lv || (v.tvData && v.tvData.prices), cr = coursNow();
  if (!p || !p.closes || p.closes.length < 10 || cr.v == null) return '';
  const yrs = +x.m.periode_ans > 0 ? +x.m.periode_ans : 3, lim = new Date(Date.now() - yrs * 365.25 * 864e5).toISOString().slice(0, 10);
  let k0 = p.dates.findIndex(d => d >= lim); if (k0 < 0) k0 = 0;
  const D = p.dates.slice(k0), C = p.closes.slice(k0); if (!lv) { D.push(String(cr.at || '').slice(0, 10) || D[D.length - 1]); C.push(cr.v); }
  const W = 1432, H = 470, L = 66, R = 1130, T = 18, B = 420;
  const lv3 = o.pts.map(q => q.s.Pmax), lo = Math.min(...C, ...lv3) * 0.9, hi = Math.max(...C, ...lv3) * 1.06;
  const Y = val => B - (val - lo) / (hi - lo) * (B - T), X = i => L + i / Math.max(1, C.length - 1) * (R - L);
  const col = { haut: 'var(--s-neg)', central: 'var(--s-mid)', bas: 'var(--s-pos)' };
  const yH = Y(o.pts[0].s.Pmax), yC = Y((o.pts[1] || o.pts[0]).s.Pmax);
  let svg = '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + Math.max(0, yH - T).toFixed(1) + '" fill="var(--s-neg)" opacity=".10"/>' +
    '<rect x="' + L + '" y="' + yH.toFixed(1) + '" width="' + (R - L) + '" height="' + Math.max(0, yC - yH).toFixed(1) + '" fill="var(--s-mid)" opacity=".16"/>' +
    '<rect x="' + L + '" y="' + yC.toFixed(1) + '" width="' + (R - L) + '" height="' + Math.max(0, B - yC).toFixed(1) + '" fill="var(--s-pos)" opacity=".16"/>' +
    '<text x="' + (R - 14) + '" y="' + (B - 14) + '" text-anchor="end" class="vc-zone" fill="var(--s-pos)">Zone d\'achat</text>';
  // graduations : 4 valeurs rondes
  const stp = (() => { const raw = (hi - lo) / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 2.5, 5, 10].map(m => m * p10).find(m => m >= raw) || raw; })();
  for (let g = Math.ceil(lo / stp) * stp; g <= hi; g += stp) svg += '<line x1="' + L + '" x2="' + R + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="var(--s-line)"/><text x="' + (L - 10) + '" y="' + (Y(g) + 7).toFixed(1) + '" text-anchor="end" class="vc-tick">' + esc(fr(g, 0)) + '</text>';
  // années sous l'axe
  D.forEach((d, i) => { if (i > 0 && d.slice(0, 4) !== D[i - 1].slice(0, 4)) svg += '<line x1="' + X(i).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y1="' + B + '" y2="' + (B + 8) + '" stroke="var(--s-faint)"/><text x="' + X(i).toFixed(1) + '" y="' + (B + 36) + '" text-anchor="middle" class="vc-tick">' + d.slice(0, 4) + '</text>'; });
  // lignes des 3 prix
  o.pts.forEach(q => { const y = Y(q.s.Pmax).toFixed(1); svg += '<line x1="' + L + '" x2="' + R + '" y1="' + y + '" y2="' + y + '" stroke="' + col[q.key] + '" stroke-width="3" stroke-dasharray="12 8"/>'; });
  // cours
  svg += '<polyline fill="none" stroke="var(--s-text)" stroke-width="3.5" stroke-linejoin="round" points="' + C.map((c, i) => X(i).toFixed(1) + ',' + Y(c).toFixed(1)).join(' ') + '"/>';
  const cy = Y(cr.v), above = cr.v >= o.pts[0].s.Pmax;
  svg += '<circle cx="' + R + '" cy="' + cy.toFixed(1) + '" r="10" fill="' + (above ? 'var(--s-neg)' : cr.v <= (o.pts[1] || o.pts[0]).s.Pmax ? 'var(--s-pos)' : 'var(--s-mid)') + '" stroke="var(--s-bg)" stroke-width="4"/>';
  // étiquettes à droite, écartées pour ne jamais se chevaucher
  const labs = o.pts.map(q => ({ y: Y(q.s.Pmax), html: '<tspan class="vc-l" style="fill:' + col[q.key] + '">' + esc(q.l.replace('Multiple ', '') + ' · ' + q.tag) + '</tspan><tspan class="vc-v" x="' + (R + 22) + '" dy="34">' + esc(nb(fr(q.s.Pmax, 0) + ' €')) + '</tspan>' }))
    .concat([{ y: cy, cours: true, html: '<tspan class="vc-l">' + esc('Cours du ' + (cr.at ? frDate(cr.at) : '?')) + '</tspan><tspan class="vc-v cours" x="' + (R + 22) + '" dy="34">' + esc(nb(fr(cr.v, 2) + ' ' + curSym(cr.ccy))) + '</tspan>' }]).sort((a, b) => a.y - b.y);
  const GAP = 70; labs.forEach((l, i) => { l.ty = Math.max(l.y - 26, i ? labs[i - 1].ty + GAP : T - 6); });
  const over = labs.length ? labs[labs.length - 1].ty - (B - 40) : 0; if (over > 0) labs.forEach(l => { l.ty -= over; });
  labs.forEach(l => { svg += '<text x="' + (R + 22) + '" y="' + l.ty.toFixed(1) + '"' + (l.cours ? ' class="vc-cours" fill="' + (above ? 'var(--s-neg)' : 'var(--s-text)') + '"' : '') + '>' + l.html + '</text>'; });
  x.explOverride = [valoSentence(x)];
  return '<svg class="sc-vchart" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-label="Cours de l\'action et prix maximum">' + svg + '</svg>';
}
function scrVisual(x){
  const md = x.model, m = x.m, gold = '#D9A441';
  const blk = scrBlocks(x); if (blk) return blk;
  switch (m.visuel){
    case 'chiffre': {
      const P = PQ(), ok = md.items.filter(it => P.regLast(it.item));
      if (ok.length > 1) return scrKpis(x, ok);
      if (!ok.length) return (m.explication || []).length ? '' : '<p class="sc-nd">Chiffre non publié</p>';
      return '<div class="sc-big"><b class="sc-num">' + esc(nb(md.big || '')) + '</b><span>' + esc(scrLabel(x, ok[0])) + (md.period ? ' · ' + esc(md.period) : '') + '</span></div>';
    }
    case 'evolution': {
      if (!md.bars || !md.bars.length) return '<p class="sc-nd">Données non disponibles</p>';
      return '<div class="sc-evo"><div class="sc-bars">' + md.bars.map((b, i) => '<div class="sc-bar"><span class="sc-sub">' + esc(b.sub ? nb(b.sub) : '') + '</span><b>' + esc(nb(b.txt)) + '</b><i style="height:' + Math.round(b.h * 330) + 'px;opacity:' + (0.45 + 0.55 * (i + 1) / md.bars.length).toFixed(2) + '"></i><span class="sc-lab">' + esc(b.label) + (b.rupture ? ' ⚠' : '') + '</span></div>').join('') + '</div>' +
        (md.growth ? '<div class="sc-side"><b class="sc-num ' + (md.growth.pct >= 0 ? 'pos' : 'neg') + '">' + esc(nb((md.growth.pct >= 0 ? '+' : '') + fr(md.growth.pct, 0) + ' %')) + '</b><span>entre ' + esc(md.growth.from) + ' et ' + esc(md.growth.to) + '</span>' + (md.subLabel ? '<small>au-dessus des barres : ' + esc((() => { const s = md.items.find((it, i) => i > 0 && it.item.unite === '%'); return s ? scrLabel(x, s) : md.subLabel; })()) + '</small>' : '') + '</div>' : '') + '</div>';
    }
    case 'repartition': {
      const ok = (md.parts || []).filter(p => p.share != null);
      if (!ok.length) return '<p class="sc-nd">Données non disponibles</p>';
      return '<div class="sc-rep"><div class="sc-stack">' + ok.map((p, i) => '<div style="width:' + p.share.toFixed(2) + '%;background:' + SERIES_COLORS[i % SERIES_COLORS.length] + '">' + (p.share >= 6 ? esc(nb(fr(p.share, 0) + ' %')) : '') + '</div>').join('') + '</div>' +
        '<div class="sc-leg">' + ok.map((p, i) => '<span><i style="background:' + SERIES_COLORS[i % SERIES_COLORS.length] + '"></i>' + esc(p.label) + ' <b>' + esc(nb(fr(p.share, 0) + ' %')) + '</b></span>').join('') + '</div></div>';
    }
    case 'comparaison': {
      const ps = md.parts || [];
      if (!ps.length) return '<p class="sc-nd">Données non disponibles</p>';
      return '<div class="sc-cmp">' + ps.map((p, i) => '<span class="sc-cl">' + esc((m.libelles || {})[(md.items[i] || {}).id] || p.label) + '</span><div class="sc-track">' + (p.v == null ? '<div class="sc-empty"></div>' : '<div style="width:' + Math.round(p.w * 100) + '%;background:' + (i ? SERIES_COLORS[i % SERIES_COLORS.length] : gold) + '"></div>') + '</div><b>' + esc(p.v == null ? 'non fourni' : nb(p.txt)) + '</b>').join('') + '</div>';
    }
    case 'echelle_prix': {
      const ch = scrValoChart(x); if (ch) return ch;
      const vc = Object.values(ver().cards).find(k => k.type === 'valorisation');
      const r = vc ? valoRes(vc) : null, cr = coursNow();
      const pts = r ? [['Pessimiste', r.A.pessimiste], ['Réaliste', r.A.realiste], ['Optimiste', r.A.optimiste]].filter(p => p[1]) : [];
      if (!pts.length || cr.v == null) return '<p class="sc-nd">Valorisation ou cours non disponible</p>';
      const vals = pts.map(p => p[1].Pmax).concat([cr.v]), lo = Math.min(...vals) * 0.7, hi = Math.max(...vals) * 1.1, X = val => ((val - lo) / (hi - lo) * 100).toFixed(1);
      const real = r.A.realiste ? r.A.realiste.Pmax : pts[0][1].Pmax, opt = r.A.optimiste ? r.A.optimiste.Pmax : real;
      return '<div class="sc-scale"><div class="sc-zone" style="left:0;width:' + X(real) + '%;background:rgba(79,209,165,0.6)"></div><div class="sc-zone" style="left:' + X(real) + '%;width:' + (X(opt) - X(real)).toFixed(1) + '%;background:rgba(242,196,61,0.55)"></div><div class="sc-zone" style="left:' + X(opt) + '%;right:0;background:rgba(229,99,107,0.5)"></div>' +
        pts.map(([l, s]) => '<div class="sc-mk" style="left:' + X(s.Pmax) + '%"><span>' + l + '</span><b>' + esc(nb(fr(s.Pmax, 0) + ' ' + curSym(coursNow().ccy))) + '</b><i></i></div>').join('') +
        '<div class="sc-cours" style="left:' + X(cr.v) + '%"><i></i><b>' + esc(nb(fr(cr.v, 2) + ' ' + curSym(cr.ccy))) + '</b><span>le cours' + (cr.at ? ' au ' + frDate(cr.at) : '') + '</span></div></div>';
    }
    case 'liste': {
      const dec = x.reg.blocs && x.reg.blocs.decision;
      if (dec && /valoris|decision/.test(norm(x.ch.id + ' ' + x.ch.titre + ' ' + m.phrase)) && (asList(dec.conditions_achat).length || asList(dec.invalidation).length)){
        const vd = VERDICT_L[dec.verdict];
        return '<div class="sc-dec">' + (vd ? '<div class="sc-verdict" style="--vc:' + vd[1] + '">' + esc(vd[0]) + '</div>' : '') + '<div class="sc-cols"><div class="pos"><b>J\'achète si…</b>' + asList(dec.conditions_achat).slice(0, 3).map(t => '<span>' + esc(t) + '</span>').join('') + '</div><div class="neg"><b>Je change d\'avis si…</b>' + asList(dec.invalidation).slice(0, 3).map(t => '<span>' + esc(t) + '</span>').join('') + '</div></div></div>';
      }
      const rk = x.reg.blocs && x.reg.blocs.risques;
      if (rk && rk.length && /risque/.test(norm(x.ch.id + ' ' + x.ch.titre))){
        return '<div class="sc-list">' + rk.slice(0, 4).map(r => '<div><b>' + esc(r.titre || '') + '</b><span class="sc-lv l-' + esc(r.probabilite || '') + '">probabilité ' + esc(r.probabilite || '?') + '</span><span class="sc-lv l-' + esc(r.gravite || '') + '">gravité ' + esc(r.gravite || '?') + '</span></div>').join('') + '</div>';
      }
      return '';
    }
    case 'schema': {
      const st = (m.etapes || []).length ? m.etapes : (m.explication || []);
      return (st.length ? '<div class="sc-flow n' + Math.min(st.length, 4) + '">' + st.map((t, i) => (i ? '<span class="sc-arrow">→</span>' : '') + '<div>' + esc(nb(t)) + '</div>').join('') + '</div>' : '') + scrKpis(x, md.items, 'sm');
    }
  }
  return '';
}
/* ============ ÉCRANS « DOCUMENTAIRE » (2026-12-22) ============
   Style des maquettes Bureau Veritas validées par l'utilisateur (https://claude.ai/artifact/RC4uq2c3Pi45axwiLAQ3V4) :
   l'accroche avant les chiffres, des objets de tous les jours, une image + une phrase par écran, titres Anton en
   capitales, surlignage noir / jaune, nuit et beige en alternance, petites animations (tampons, barres), le loup à 2-3
   endroits. Un message les choisit par son « visuel » (accroche, tampons, refus, journee, histoire, peage, portrait,
   prix_valo, verdict) ; textes dans le message, photos dans c.imgs (paquet « images », dans l'ordre). « **mot** » = mis en
   avant. prix_valo et verdict lisent MES PRIX de l'onglet Valorisation (window.valoTargetsFor : mêmes calculs que ses
   tableaux) et le cours TradingView du jour, et se redessinent dès qu'un réglage change (événement « wolf:valo »).
   Dans les textes : {cours} {pessimiste} {realiste} {optimiste} {achat} {ecart} {r} sont remplacés par les chiffres du moment. */
const DK_WOLF = 'data/wolf-tete.png';
const dkT = s => esc(nb(String(s == null ? '' : s)));
const dkY = s => dkT(s).replace(/\*\*(.+?)\*\*/g, '<span class="dk-y">$1</span>');    // jaune (or sur beige)
const dkB = s => dkT(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');             // gras
const dkHl = s => dkT(s).replace(/\*\*(.+?)\*\*/g, '<span class="dk-hl">$1</span>');  // bandeau noir, texte jaune
const dkCls = (s, c) => dkT(s).replace(/\*\*(.+?)\*\*/g, '<span class="' + c + '">$1</span>');
function dkImg(x, i, cls){
  const im = (x.c.imgs || [])[i];
  if (!im) return '<div class="dk-noimg' + (cls ? ' ' + cls : '') + '">' + pictoFor((x.m.image_voulue || '') + ' ' + (x.m.phrase || '')) + '</div>';
  const pos = (x.m.positions || [])[i];
  return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(mediaUrl(im.f)) + '" alt="' + esc(((x.m.alts || [])[i]) || x.m.image_voulue || '') + '"' + (pos ? ' style="object-position:' + esc(pos) + '"' : '') + '>';
}
function dkCredits(x){ const l = [...new Set((x.c.imgs || []).map(im => im.leg).filter(Boolean))]; return l.length ? 'Photo' + (l.length > 1 ? 's' : '') + ' : ' + l.join(', ') : ''; }
function dkFoot(x, noImg){ const t = [x.m.source, noImg ? '' : dkCredits(x)].filter(Boolean).join(' · '); return t ? '<p class="dk-src">' + dkT(t) + '</p>' : ''; }
const dkSign = () => '<div class="dk-sign"><img src="' + DK_WOLF + '" alt="Logo Wolf Academy Invest"><span>WOLF ACADEMY INVEST</span></div>';
const dkCross = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#E5484D" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
const dkDelay = s => ' style="animation-delay:' + (+s).toFixed(2) + 's"';
function dkCompany(x){ const d = doc(); return (x.reg.meta && x.reg.meta.entreprise) || (d && (d.nom || d.titre)) || ''; }
// Mes prix (onglet Valorisation) + cours du moment, et les « {clés} » à remplacer dans les textes.
function dkValo(x){
  const t = typeof window.valoTargetsFor === 'function' ? window.valoTargetsFor(dkCompany(x)) : null;
  const sym = x.m.sym || liveSym();
  if (sym) loadLive(false, sym);
  const l = sym && scrLive[sym] && scrLive[sym].closes ? scrLive[sym] : null;
  const cr = l ? { v: l.last, at: l.at, ccy: l.ccy } : coursNow();
  const kind = x.m.prix === 'juste' ? 'juste' : 'max';
  const lv = t && !t.unsupported && t.sc ? [['optimiste', 'Optimiste'], ['realiste', 'Réaliste'], ['pessimiste', 'Pessimiste']]
    .map(([k, n]) => t.sc[k] && t.sc[k][kind] > 0 ? { k, n, v: t.sc[k][kind], s: t.sc[k] } : null).filter(Boolean) : [];
  const ccy = curSym((cr && cr.ccy) || (t && t.devise) || 'EUR');
  const eur = v => v == null || !isFinite(v) ? '—' : nb(fr(v, v >= 10 ? 0 : 2) + ' ' + ccy);
  const R = lv.find(q => q.k === 'realiste'), ach = lv.find(q => q.k === (x.m.achat_niveau || 'realiste')) || R;
  const ecart = R && cr.v > 0 ? (R.v / cr.v - 1) * 100 : null;   // < 0 : baisse nécessaire pour revenir à mon prix réaliste
  const pct = v => (typeof fmtValoCiblePct === 'function' ? fmtValoCiblePct(v) : fr(v, 0)) + ' %';
  const V = { cours: cr.v != null ? nb(fr(cr.v, 2) + ' ' + ccy) : '—', r: t && t.r != null ? nb(pct(t.r)) : '', ecart: ecart != null ? nb(fr(Math.abs(ecart), 0) + ' %') : '—', achat: ach ? eur(ach.v) : '—' };
  lv.forEach(q => { V[q.k] = eur(q.v); });
  return { t, ok: lv.length > 0, lv, cr, ccy, eur, R, ach, ecart, V, kind, sym, l };
}
const dkFill = (str, o) => String(str == null ? '' : str).replace(/\{(\w+)\}/g, (a, k) => o && o.V && o.V[k] != null ? o.V[k] : a);
const dkMonth = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }); } catch(e){ return d; } };
const DOCU = {
  accroche(x){
    const m = x.m, L = m.lignes || [m.phrase], ch = m.chute || [], small = Math.max(...L.map(l => String(l).length)) > 24;
    return '<div class="dk dk-nuit dk-acc">' + dkImg(x, 0, 'dk-bg') + '<div class="dk-scrim"></div><div class="dk-acc-t' + (small ? ' sm' : '') + '">' +
      (m.surtitre ? '<p class="dk-kick">' + dkT(m.surtitre) + '</p>' : '') +
      L.map((l, i) => '<h1 class="dk-h dk-slide' + (i === L.length - 1 && L.length > 1 ? ' dk-gold' : '') + '"' + dkDelay(i * .35) + '>' + dkY(l) + '</h1>').join('') +
      (ch.length ? '<p class="dk-chute dk-slide"' + dkDelay(L.length * .35 + .5) + '>' + dkB(ch[0]) + (ch[1] ? '<br><span>' + dkB(ch[1]) + '</span>' : '') + '</p>' : '') +
      '</div>' + dkSign() + '<p class="dk-cred">' + dkT(dkCredits(x)) + '</p></div>';
  },
  tampons(x){
    const m = x.m, cs = (m.cartes || []).slice(0, 4);
    return '<div class="dk dk-beige dk-tamp"><div class="dk-head">' + (m.surtitre ? '<p class="dk-kick">' + dkT(m.surtitre) + '</p>' : '') +
      '<h1 class="dk-h">' + dkT(m.titre || m.phrase) + (m.surligne ? '<br><span class="dk-hl">' + dkT(m.surligne) + '</span>' : '') + '</h1></div>' +
      '<div class="dk-tiles n' + cs.length + '">' + cs.map((k, i) => '<div class="dk-tile"><div class="dk-ph">' + dkImg(x, i) +
        '<div class="dk-stamp ok"' + dkDelay(.6 + i * .7) + '>' + dkT(k.tampon || 'CONFORME ✓') + '</div></div><p>' + dkB(k.texte) + '</p></div>').join('') + '</div>' + dkFoot(x) + '</div>';
  },
  refus(x){
    const m = x.m, tp = m.tampon || {}, L = (m.lignes || []).slice(0, 5), ch = m.chute || [];
    return '<div class="dk dk-nuit dk-ref"><div class="dk-ref-l"><div class="dk-stamp-big"' + dkDelay(.5 + L.length * .5) + '><b>' + dkT(tp.haut || 'REFUSÉ') + '</b><span>' + dkT(tp.bas || 'NON CONFORME') + '</span></div></div>' +
      '<div class="dk-ref-r"><h1 class="dk-h">' + dkY(m.titre || m.phrase) + '</h1>' +
      L.map((l, i) => '<div class="dk-x"' + dkDelay(.3 + i * .5) + '>' + dkCross + '<span>' + (typeof l === 'string' ? dkY(l) : dkT(l.a) + ' <span class="dk-y">' + dkT(l.b) + '</span>') + '</span></div>').join('') +
      (ch.length ? '<p class="dk-chute2">' + dkB(ch[0]) + (ch[1] ? '<br><strong>' + dkB(ch[1]) + '</strong>' : '') + '</p>' : '') + '</div></div>';
  },
  journee(x){
    const m = x.m, cs = (m.cartes || []).slice(0, 4);
    return '<div class="dk dk-nuit dk-jour"><h1 class="dk-h">' + dkY(m.titre || m.phrase) + '</h1><div class="dk-cards n' + cs.length + '">' +
      cs.map((k, i) => '<div class="dk-card dk-rise"' + dkDelay(i * .35) + '>' + dkImg(x, i) + '<div class="dk-fade"></div><span class="dk-hour">' + dkT(k.heure || '') + '</span>' +
        '<div class="dk-card-b"><p>' + dkB(k.texte) + '</p><div class="dk-meta"><span>' + dkT(k.metier || '') + '</span><b>' + dkT(k.part || '') + '</b></div></div></div>').join('') + '</div>' + dkFoot(x) + '</div>';
  },
  histoire(x){
    const m = x.m, h = m.histoire || {}, cs = (m.chiffres || []).slice(0, 3);
    return '<div class="dk dk-beige dk-hist"><div class="dk-hist-top"><div class="dk-hist-l"><span class="dk-year">' + dkT(h.annee || '') + '</span>' + (h.lieu ? '<p class="dk-kick">' + dkT(h.lieu) + '</p>' : '') + '<p class="dk-hist-t">' + dkB(h.texte || m.phrase) + '</p></div>' +
      '<div class="dk-arrow"><svg width="100%" height="40" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="20" x2="380" y2="20" stroke="#15171A" stroke-width="3" stroke-dasharray="10 8"/><path d="M372 8 L396 20 L372 32" fill="none" stroke="#15171A" stroke-width="3"/></svg></div>' +
      '<div class="dk-ph dk-hist-ph">' + dkImg(x, 0) + '<span class="dk-tag">' + dkT(h.etiquette || 'AUJOURD\'HUI') + '</span></div></div>' +
      '<div class="dk-nums n' + cs.length + '">' + cs.map((k, i) => '<div class="dk-rise"' + dkDelay(.3 + i * .3) + '><b>' + dkT(k.v) + '</b><span>' + dkB(k.l) + '</span></div>').join('') + '</div>' + dkFoot(x) + '</div>';
  },
  peage(x){
    const m = x.m, P = (m.peages || []).slice(0, 5), cs = (m.cartes || []).slice(0, 3);
    return '<div class="dk dk-nuit dk-peage"><h1 class="dk-h">' + dkY(m.titre || m.phrase) + '</h1>' +
      '<div class="dk-road"><div class="dk-booths n' + P.length + '">' + P.map((b, i) => '<div class="dk-booth dk-drop"' + dkDelay(i * .25) + '><span>' + dkT(b) + '</span><i></i><em></em></div>').join('') + '</div><div class="dk-lane"><div></div></div></div>' +
      (m.sous_titre ? '<p class="dk-sub">' + dkB(m.sous_titre) + '</p>' : '') +
      '<div class="dk-why n' + cs.length + '">' + cs.map((k, i) => '<div class="dk-rise"' + dkDelay(1.1 + i * .3) + '><b>' + dkT(k.big) + '</b><strong>' + dkT(k.t) + '</strong><span>' + dkB(k.d) + '</span></div>').join('') + '</div>' + dkFoot(x) + '</div>';
  },
  portrait(x){
    const m = x.m, B = (m.barres || []).slice(0, 3);
    return '<div class="dk dk-nuit dk-port"><div class="dk-port-ph">' + dkImg(x, 0) + '</div><div class="dk-port-r">' + (m.surtitre ? '<p class="dk-kick">' + dkT(m.surtitre) + '</p>' : '') +
      '<h1 class="dk-h">' + dkY(m.nom || m.phrase) + '</h1>' + (m.texte ? '<p class="dk-port-t">' + dkB(m.texte) + '</p>' : '') +
      '<div class="dk-bars">' + (m.barres_titre ? '<p class="dk-bars-t">' + dkY(m.barres_titre) + '</p>' : '') +
      B.map(b => '<div class="dk-bar"><div><span>' + dkT(b.l) + '</span><b>' + dkT(b.txt || nb(fr(+b.v, 1) + ' %')) + '</b></div><div class="dk-track"><i style="width:' + Math.max(0, Math.min(100, +b.v || 0)) + '%"></i></div></div>').join('') +
      dkFoot(x) + '</div></div></div>';
  },
  prix_valo(x){
    const m = x.m, o = dkValo(x);
    const head = (m.surtitre ? '<p class="dk-kick dk-red">' + dkT(m.surtitre) + '</p>' : '') + '<h1 class="dk-h dk-h62">' + dkHl(m.titre || m.phrase) + '</h1>';
    if (!o.ok) return '<div class="dk dk-beige dk-prix">' + head + '<p class="dk-empty">' + (o.t && o.t.unsupported ? 'Ma valorisation de cette entreprise est réglée en ' + esc(String(o.t.meth).toUpperCase()) + ' : cet écran ne lit pour l\'instant que les méthodes FCF, OCF et PER.' : 'Pas encore de prix pour « ' + esc(dkCompany(x)) + ' » : règle-les dans l\'onglet Valorisation, ils apparaîtront ici tout seuls.') + '</p></div>';
    const sub = dkFill(m.sous_titre || (o.kind === 'juste' ? 'Mon prix juste : **{realiste}**. Elle cote {cours}.' : 'Pour gagner {r} par an, je ne paierais pas plus de **{realiste}**. Elle cote {cours}.'), o);
    const p = o.l || (ver().tvData && ver().tvData.prices);
    let chart = '<div class="dk-chart-box"><p class="dk-wait">Cours en cours de chargement…</p></div>', side = '';
    if (p && p.closes && p.closes.length > 10 && o.cr.v != null){
      const yrs = +m.periode_ans > 0 ? +m.periode_ans : 2, lim = new Date(Date.now() - yrs * 365.25 * 864e5).toISOString().slice(0, 10);
      let k0 = p.dates.findIndex(d => d >= lim); if (k0 < 0) k0 = 0;
      const D = p.dates.slice(k0), C = p.closes.slice(k0); if (!o.l){ C.push(o.cr.v); D.push(String(o.cr.at || '').slice(0, 10) || D[D.length - 1]); }
      const W = 1400, H = 380, all = C.concat(o.lv.map(q => q.v)), lo = Math.min(...all) * 0.86, hi = Math.max(...all) * 1.07;
      const Y = v => H - (v - lo) / (hi - lo) * H, X = i => i / Math.max(1, C.length - 1) * W;
      const col = { optimiste: '#2E9E6E', realiste: '#C99A16', pessimiste: '#D2474F' }, top = Y(o.lv[0].v), bot = Y(o.lv[o.lv.length - 1].v);
      chart = '<div class="dk-chart-box"><svg class="dk-chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Cours de l\'action face à mes 3 prix">' +
        '<defs><linearGradient id="dkValoG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3DC88C" stop-opacity=".45"/><stop offset=".5" stop-color="#F2C43D" stop-opacity=".42"/><stop offset="1" stop-color="#E5636B" stop-opacity=".45"/></linearGradient></defs>' +
        (o.lv.length > 1 ? '<rect class="dk-band" x="0" y="' + top.toFixed(1) + '" width="' + W + '" height="' + Math.max(2, bot - top).toFixed(1) + '" fill="url(#dkValoG)"/>' : '') +
        o.lv.map(q => '<line x1="0" x2="' + W + '" y1="' + Y(q.v).toFixed(1) + '" y2="' + Y(q.v).toFixed(1) + '" stroke="' + col[q.k] + '" stroke-width="3" stroke-dasharray="12 9"/>').join('') +
        '<path class="dk-draw" pathLength="1" d="M' + C.map((c, i) => X(i).toFixed(1) + ' ' + Y(c).toFixed(1)).join(' L') + '" fill="none" stroke="#15171A" stroke-width="4" stroke-linejoin="round"/>' +
        '<circle cx="' + W + '" cy="' + Y(o.cr.v).toFixed(1) + '" r="9" fill="#15171A"/></svg>' +
        '<span class="dk-d0">' + esc(dkMonth(D[0])) + '</span><span class="dk-d1">' + esc(dkMonth(D[D.length - 1])) + '</span></div>';
      // étiquettes à droite, écartées pour ne jamais se chevaucher
      const tags = [{ y: Y(o.cr.v), cours: true }].concat(o.lv.map(q => ({ y: Y(q.v), q }))).sort((a, b) => a.y - b.y), GAP = 48;
      tags.forEach((t, i) => { t.ty = Math.max(t.y, i ? tags[i - 1].ty + GAP : 22); });
      const over = tags[tags.length - 1].ty - (H - 18); if (over > 0) tags.forEach(t => { t.ty -= over; });
      side = tags.map((t, i) => t.cours ? '<div class="dk-tag-c dk-pop" style="top:' + t.ty.toFixed(1) + 'px;animation-delay:2s">' + dkT(o.V.cours) + '</div>'
        : '<div class="dk-lvl dk-pop" style="top:' + t.ty.toFixed(1) + 'px;animation-delay:' + (2.3 + i * .2).toFixed(1) + 's"><i style="background:' + col[t.q.k] + '"></i><span>' + dkT(t.q.n) + '</span><b>' + dkT(o.eur(t.q.v)) + '</b></div>').join('');
      // écart entre le cours et mon prix réaliste : accolade + pourcentage dans le plus grand espace libre
      if (o.R && o.ecart != null && Math.abs(o.ecart) >= 1){
        const y1 = Math.min(Y(o.cr.v), Y(o.R.v)), y2 = Math.max(Y(o.cr.v), Y(o.R.v)), up = o.ecart < 0;
        const ys = tags.map(t => t.ty).filter(y => y >= y1 - 1 && y <= y2 + 1).sort((a, b) => a - b); let best = (y1 + y2) / 2, gap = -1;
        for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] > gap){ gap = ys[i] - ys[i - 1]; best = (ys[i] + ys[i - 1]) / 2; }
        side += '<div class="dk-brk ' + (up ? 'up' : 'down') + ' dk-pop" style="top:' + y1.toFixed(1) + 'px;height:' + Math.max(4, y2 - y1).toFixed(1) + 'px;animation-delay:3.2s"></div>' +
          (tags.every(t => Math.abs(t.ty - best) >= 46) ? '<div class="dk-ec ' + (up ? 'up' : 'down') + ' dk-pop" style="top:' + best.toFixed(1) + 'px;animation-delay:3.3s">' + (up ? '−' : '+') + dkT(o.V.ecart) + '</div>' : '');
      }
    }
    const up = o.ecart != null && o.ecart < 0;
    const bottom = dkFill(up ? (m.phrase_haut || 'Il faudrait qu\'elle baisse de **{ecart}** pour revenir à mon prix.') : (m.phrase_bas || 'Elle cote sous mon prix réaliste : **{ecart}** de marge jusqu\'à {realiste}.'), o);
    const t = o.t, note = (o.kind === 'juste' ? 'Prix juste = base × multiple de chaque scénario' : 'Prix max pour gagner ' + o.V.r + '/an sur 5 ans, hors dividendes') +
      ' · mes prix de l\'onglet Valorisation' + (t.at ? ' (' + (t.src === 'objectif enregistré' ? 'objectif du ' : 'réglés le ') + frDate(t.at) + ')' : '') + ' · cours TradingView' + (o.cr.at ? ' au ' + frDate(o.cr.at) : '') + '.';
    return '<div class="dk dk-beige dk-prix">' + head + '<p class="dk-prix-sub">' + dkB(sub) + '</p><div class="dk-prix-mid">' + chart + '<div class="dk-side">' + side + '</div></div>' +
      '<div class="dk-prix-bot"><div><img src="' + DK_WOLF + '" alt="Logo Wolf Academy Invest"><p>' + dkCls(bottom, up ? 'dk-red' : 'dk-green') + '</p></div><p class="dk-note">' + dkT(note) + '</p></div></div>';
  },
  verdict(x){
    const m = x.m, o = dkValo(x), buy = !!(o.ach && o.cr.v != null && o.cr.v <= o.ach.v);
    const L = (buy && m.lignes_achat) || m.lignes || ['JE LA VEUX.', 'PAS À CE PRIX.'], a = m.achat || {}, ch = m.change || {};
    const achTxt = o.ach ? dkFill(a.texte || 'Le cours passe sous **{achat}**.', o) : 'Mes prix ne sont pas encore réglés dans l\'onglet Valorisation.';
    return '<div class="dk dk-nuit dk-verd">' + dkImg(x, 0, 'dk-bg') + '<div class="dk-scrim2"></div><div class="dk-verd-t"><p class="dk-kick">' + dkT(m.surtitre || 'MON VERDICT') + '</p>' +
      '<h1 class="dk-h">' + dkY(L[0]) + '</h1>' + (L[1] ? '<h1 class="dk-h dk-gold dk-slam">' + dkY(L[1]) + '</h1>' : '') + '</div>' +
      '<div class="dk-verd-c dk-rise"' + dkDelay(1.6) + '><div class="pos"><em>' + dkT(a.titre || 'J\'ACHÈTE SI…') + '</em><b>' + dkB(achTxt) + '</b>' + (a.sous ? '<span>' + dkT(dkFill(a.sous, o)) + '</span>' : '') + '</div>' +
      '<div class="neg"><em>' + dkT(ch.titre || 'JE CHANGE D\'AVIS SI…') + '</em><b>' + dkB(dkFill(ch.texte || '', o)) + '</b>' + (ch.sous ? '<span>' + dkT(ch.sous) + '</span>' : '') + '</div></div>' +
      '<div class="dk-medal"><div><img src="' + DK_WOLF + '" alt="Logo Wolf Academy Invest"></div><span>' + dkT(m.medaille || 'L\'AVIS DU LOUP') + '</span></div></div>';
  }
};
const docuHtml = x => '<div class="aw-scr v-doc d-' + esc(x.m.visuel) + '"><div class="sc-in dk-in">' + DOCU[x.m.visuel](x) + '</div></div>';
function scrHtml(c){
  const x = scrCtx(c); if (!x) return '<div class="aw-scr"><div class="sc-in"><p class="sc-nd">Écran introuvable dans le récit importé.</p></div></div>';
  x.c = c;
  const th0 = (ver() && ver().scrTheme) === 'gris' ? 'gris' : 'beige';
  if (x.inter) return interHtml(x, th0);
  if (DOCU[x.m.visuel]) return docuHtml(x);   // écrans « documentaire »
  const m = x.m, kick ='CHAPITRE ' + (x.ci + 1) + ' · ' + String(x.ch.titre || '').toUpperCase(), img = (c.imgs || [])[0];
  const expl = (m.explication || []).filter(Boolean);
  const head = '<div class="sc-top"><span class="sc-kick">' + esc(kick) + '</span><span style="flex:1"></span><img src="data/wolf-tete.png" alt="" class="sc-logo"></div>';
  const media = img ? '<img src="' + esc(mediaUrl(img.f)) + '" alt="' + esc(m.image_voulue || '') + '">' : '<div class="sc-picto">' + pictoFor((m.image_voulue || '') + ' ' + m.phrase + ' ' + x.ch.titre) + (isRo() ? '' : '<span>Image à trouver : ' + esc(m.image_voulue || 'à définir') + '</span>') + '</div>';
  let inner;
  if (m.visuel === 'image'){
    inner = '<div class="sc-split"><div class="sc-txt">' + head + '<h1 class="sc-h1">' + esc(nb(m.phrase)) + '</h1>' +
      (expl.length ? '<ol class="sc-pts">' + expl.map((t, i) => '<li><b>' + (i + 1) + '</b><span>' + esc(nb(t)) + '</span></li>').join('') + '</ol>' : '') + scrKpis(x, x.model.items, 'sm') + scrFoot(x) + '</div><div class="sc-media">' + media + '</div></div>';
  } else {
    const vis = scrVisual(x), side = !vis;
    if (x.explOverride){ expl.length = 0; x.explOverride.filter(Boolean).forEach(t => expl.push(t)); }
    // l'explication sert d'étapes au schéma seulement quand le message n'a pas d'« etapes » propres
    const hasBlock = !!(m.acquisition || (m.risques || []).length || (m.marches || []).length || m.score || m.valo_modules || m.valo_rendement);
    const showExpl = expl.length &&!(m.visuel === 'schema' && !(m.etapes || []).length && !hasBlock);
    inner = '<div class="sc-col">' + head + '<h1 class="sc-h1">' + esc(nb(m.phrase)) + '</h1>' +
      (side ? '<ol class="sc-pts big">' + expl.map((t, i) => '<li><b>' + (i + 1) + '</b><span>' + esc(nb(t)) + '</span></li>').join('') + '</ol>' : '<div class="sc-vis">' + vis + '</div>' + (showExpl ? '<p class="sc-expl">' + expl.map(t => esc(nb(t))).join(' ') + '</p>' : '')) + scrFoot(x) + '</div>';
  }
  const th = (ver() && ver().scrTheme) === 'gris' ? 'gris' : 'beige';   // fond uni : beige (texte noir) ou gris
  return '<div class="aw-scr th-' + th + ' v-' + esc(m.visuel || '') + '"><div class="sc-in">' + inner + '</div></div>';
}
// Intercalaire : fond uni sombre, numéro et titre du chapitre en très grand, frise des chapitres en bas.
function interHtml(x, th){
  const chaps = (x.reg.recit && x.reg.recit.chapitres) || [], poles = chaps.filter(k => k.pole), pi = poles.indexOf(x.ch);
  const sub = pi >= 0 ? 'Métier ' + (pi + 1) + ' sur ' + poles.length : '';
  return '<div class="aw-scr th-' + th + ' v-inter"><div class="sc-in sc-inter">' +
    '<div class="si-top"><span class="sc-kick">CHAPITRE ' + (x.ci + 1) + ' SUR ' + chaps.length + '</span><span style="flex:1"></span><img src="data/wolf-tete.png" alt="" class="sc-logo"></div>' +
    '<div class="si-mid"><b class="si-num">' + String(x.ci + 1).padStart(2, '0') + '</b><div><h1 class="si-h1">' + esc(nb(poleTitle(x.ch.titre))) + '</h1>' + (sub ? '<p class="si-sub">' + esc(sub) + '</p>' : '') + '</div></div>' +
    '<div class="si-prog">' + chaps.map((k, i) => '<i class="' + (i < x.ci ? 'done' : i === x.ci ? 'on' : '') + '"></i>').join('') + '</div></div></div>';
}
function scrBox(c, cls){ return '<div class="aw-scrbox ' + (cls || '') + '">' + scrHtml(c) + '</div>'; }
function fitScreens(root){
  (root || document).querySelectorAll('.aw-scrbox').forEach(box => {
    const scr = box.firstElementChild; if (!scr) return;
    const fs = box.classList.contains('fs'), stage = !fs && box.classList.contains('stage');
    // vue « Écrans » : l'écran entier doit tenir dans la fenêtre (avant, le bas passait sous le bord)
    const W = stage ? (box.parentElement || box).clientWidth : box.clientWidth, H = fs ? box.clientHeight : 0;
    if (!W){ watchScreen(box); return; }   // pas encore visible (onglet caché, section repliée) : refait dès qu'il a une taille
    let k = fs && H ? Math.min(W / 1600, H / 900) : W / 1600;
    if (stage){ const top = Math.max(0, box.parentElement.getBoundingClientRect().top), avail = window.innerHeight - top - 70;
      if (avail > 200) k = Math.min(k, avail / 900); box.style.width = Math.round(1600 * k) + 'px'; box.style.margin = '0 auto'; }
    scr.style.transform = 'scale(' + k + ')';
    if (!fs) box.style.height = Math.round(900 * k) + 'px'; else { scr.style.left = Math.round((W - 1600 * k) / 2) + 'px'; scr.style.top = Math.round((H - 900 * k) / 2) + 'px'; }
  });
}
window.addEventListener('resize', () => { if (document.querySelector('.aw-scrbox')) fitScreens(); });
const scrRO = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(e => { if (e.contentRect.width) fitScreens(e.target.parentElement || document); })) : null;
function watchScreen(box){ if (scrRO && !box._watched){ box._watched = true; scrRO.observe(box); } }
document.addEventListener('fullscreenchange', () => setTimeout(() => fitScreens(), 60));
// ---------- Vue « Écrans » : un écran à la fois, comme dans la vidéo ----------
function renderEcrans(host){
  const v = ver(), list = ecranList(v), d = doc();
  if (!list.length){ host.innerHTML = '<p class="at-empty big">Pas encore de diaporama pour cette entreprise. Il se remplit avec le dossier préparé par ChatGPT : bouton d\'import en haut de l\'Atelier, puis reviens ici.</p>'; return; }
  ui.scr = ui.scr && ui.scr.doc === d.id && ui.scr.ver === v.id ? ui.scr : { doc: d.id, ver: v.id, i: 0 };
  loadLive();   // cours du jour du tournage (écran de valorisation)
  const i = Math.max(0, Math.min(list.length - 1, ui.scr.i)); ui.scr.i = i;
  const c = list[i], x = scrCtx(c), chaps = (v.reg.recit && v.reg.recit.chapitres) || [];
  const first = {}; list.forEach((k, j) => { if (first[k.chap] == null) first[k.chap] = j; });
  host.innerHTML = '<div class="aw-ecrans">' +
    '<div class="aw-tour-line" role="tablist">' + chaps.filter(ch => first[ch.id] != null).map((ch, k) => '<button type="button" role="tab" aria-selected="' + (x && ch.id === x.ch.id) + '" class="aw-step' + (x && ch.id === x.ch.id ? ' on' : '') + '" data-scr-go="' + first[ch.id] + '" title="' + esc(ch.titre) + '"><i>' + (k + 1) + '</i><span>' + esc(ch.titre) + '</span></button>').join('') + '</div>' +
    '<div class="aw-ecr-stage" id="awEcrStage">' + scrBox(c, 'stage') + '</div>' +
    '<div class="aw-tour-nav"><button type="button" class="at-btn" data-scr="-1"' + (i ? '' : ' disabled') + '>← Précédent</button><span class="at-faint">Écran ' + (i + 1) + ' sur ' + list.length + '</span>' +
    '<button type="button" class="at-btn" data-scr-fs title="Plein écran (Échap pour sortir)">⛶ Plein écran</button>' + (isRo() ? '' : (c.inter ? '' : '<button type="button" class="at-btn" data-scr-edit title="Ajouter ou changer l\'image de cet écran">🖼 Image</button>') +
      '<button type="button" class="at-btn sm' + (v.scrInter === false ? '' : ' on') + '" data-scr-inter title="Écran de transition au début de chaque chapitre">Intercalaires</button>' +
      '<span class="aw-seg">' + [['beige', 'Fond beige'], ['gris', 'Fond gris']].map(([k, l]) => '<button type="button" class="at-btn sm' + ((v.scrTheme === 'gris' ? 'gris' : 'beige') === k ? ' on' : '') + '" data-scr-th="' + k + '">' + l + '</button>').join('') + '</span>') +
    '<button type="button" class="at-btn gold" data-scr="1"' + (i < list.length - 1 ? '' : ' disabled') + '>Suivant →</button></div></div>';
  fitScreens(host); updatePrompteur();
  host.onclick = e => {
    const g = e.target.closest('[data-scr-go],[data-scr]'); if (g){ scrGo(g.dataset.scrGo != null ? +g.dataset.scrGo : ui.scr.i + +g.dataset.scr); return; }
    if (e.target.closest('[data-scr-fs]')){ const st = $('awEcrStage'); if (st && st.requestFullscreen){ st.querySelector('.aw-scrbox').classList.add('fs'); st.requestFullscreen().catch(() => {}); } return; }
    if (e.target.closest('[data-scr-edit]')){ if (list[ui.scr.i].inter) return; ui.edit = list[ui.scr.i].id; renderEditor(); return; }
    if (e.target.closest('[data-scr-inter]')){ const vv = ver(), cur = list[ui.scr.i]; vv.scrInter = vv.scrInter === false; touch();
      const nl = ecranList(vv); let k = nl.indexOf(cur); if (k < 0) k = nl.findIndex(q => q.chap === cur.chap && !q.inter); ui.scr.i = Math.max(0, k); renderEcrans(host); return; }
    const th = e.target.closest('[data-scr-th]'); if (th){ ver().scrTheme = th.dataset.scrTh; touch(); renderEcrans(host); return; }
    if (document.fullscreenElement && e.target.closest('#awEcrStage')) scrGo(ui.scr.i + 1);
  };
}
// mes prix ont changé dans l'onglet Valorisation : l'écran de prix ou de verdict affiché se redessine
window.addEventListener('wolf:valo', () => {
  if (ui.view !== 'ecrans' || !ui.scr || !$('awEcrStage')) return;
  const c = ecranList()[ui.scr.i], x = c && !c.inter ? scrCtx(c) : null;
  if (x && (x.m.visuel === 'prix_valo' || x.m.visuel === 'verdict')) scrGo(ui.scr.i);
});
function scrGo(k){
  const list = ecranList(); if (!ui.scr || k < 0 || k >= list.length) return;
  ui.scr.i = k;
  const st = $('awEcrStage');
  if (st && document.fullscreenElement === st){ st.innerHTML = scrBox(list[k], 'stage fs'); fitScreens(st); updatePrompteur(); const host = pres ? pres.box : $('awBody'); const nav = host && host.querySelector('.aw-tour-nav .at-faint'); if (nav) nav.textContent = 'Écran ' + (k + 1) + ' sur ' + list.length; return; }
  renderEcrans(pres ? pres.box : $('awBody'));
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement){ const st = $('awEcrStage'); if (st){ const b = st.querySelector('.aw-scrbox'); if (b){ b.classList.remove('fs'); b.style.height = ''; const s = b.firstElementChild; if (s){ s.style.left = ''; s.style.top = ''; } } setTimeout(() => fitScreens(), 60); } } });
document.addEventListener('keydown', e => {
  if (ui.view !== 'ecrans' || ui.big || !document.querySelector('.aw-ecrans')) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' '){ e.preventDefault(); scrGo(ui.scr.i + 1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); scrGo(ui.scr.i - 1); }
});
// ---------- Prompteur synchronisé : la note « À dire » de l'écran affiché, dans une fenêtre à part ----------
let promptWin = null;
function updatePrompteur(){
  if (!promptWin || promptWin.closed || !ui.scr) return;
  const list = ecranList(), c = list[ui.scr.i], nx = list[ui.scr.i + 1], x = c && scrCtx(c), xn = nx && scrCtx(nx);
  const b = promptWin.document.body; if (!b || !x) return;
  const vs = !x.inter && x.m.visuel === 'echelle_prix' ? valoSentence(x) : '';   // chiffres recalculés (le paquet peut citer le mauvais module)
  b.innerHTML = '<h1>Écran ' + (ui.scr.i + 1) + ' / ' + list.length + ' · ' + esc(x.ch.titre) + '</h1><h2>' + esc(x.m.phrase) + '</h2>' + (vs ? '<p class="dire">' + esc(vs) + '</p>' : '') + '<p class="dire"' + (vs ? ' style="font-size:20px;color:#8B93A0"' : '') + '>' + esc(!x.inter && DOCU[x.m.visuel] && /\{\w+\}/.test(x.m.a_dire || '') ? dkFill(x.m.a_dire, dkValo(x)) : (x.m.a_dire || '— (pas de note)')) + '</p>' + (xn ? '<p class="next">Ensuite : ' + esc(xn.m.phrase) + '</p>' : '<p class="next">Dernier écran.</p>');
}

/* ---------- Fenêtre « 📥 Importer » : lots JSON → contrôle → nouvelle version (rien n'est remplacé) ---------- */
const KEEP_TYPES = ['image', 'profil', 'source', 'multicours'];
function renderImport(){
  let host = $('awImport');
  if (!ui.imp){ if (host) host.remove(); return; }
  if (!host){ host = document.createElement('div'); host.id = 'awImport'; host.className = 'at-modal-bg'; document.body.appendChild(host); }
  const P = PQ(), d = doc(), v = ver(), m = ui.imp;
  let rep = '';
  if (!P) rep = '<p class="aw-warn">Le module js/atelier-paquet.js n\'est pas chargé (recharge la page).</p>';
  else if (m.lots.length){
    const mg = P.merge(m.lots), ck = P.check(mg.pkg), errs = mg.errs.concat(ck.errors);
    const ent = mg.pkg.meta.entreprise || '', okName = !ent || firstWord(ent) === firstWord(d.titre) || firstWord(ent) === firstWord(d.nom);
    if (!okName) errs.unshift('Ce paquet concerne « ' + ent + ' », pas « ' + d.titre + ' » : ouvre le bon dossier.');
    m.res = { pkg: mg.pkg, errs, warns: ck.warnings, stats: ck.stats };
    const s = ck.stats;
    if (mg.pkg.type === 'images'){
      const v0 = ver(), list = mg.pkg.images || [], miss = list.filter(im => !Object.values(v0.cards).some(c => c.type === 'ecran' && c.pid === im.message));
      if (miss.length) errs.push(miss.length + ' image(s) visent un écran absent de la version affichée : ' + miss.map(im => im.message).join(', '));
    }
    rep = mg.pkg.type === 'images' ? '<div class="aw-imp-stats"><span><b>' + (mg.pkg.images || []).length + '</b> images pour les écrans de la version affichée</span></div>' + (errs.length ? '<div class="aw-imp-err"><ul>' + errs.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '<p class="aw-imp-ok">✓ Prêt</p>') : '<div class="aw-imp-stats"><span><b>' + s.sources + '</b> sources</span><span><b>' + s.donnees + '</b> données (' + s.nonDisponibles + ' non disponibles)</span><span><b>' + s.hypotheses + '</b> hypothèses</span><span><b>' + s.affirmations + '</b> affirmations</span>' + (s.messages != null && mg.pkg.contrat === 'wolf-atelier/3' ? '<span><b>' + s.sections + '</b> chapitres</span><span><b>' + s.messages + '</b> écrans</span>' : '<span><b>' + s.sections + '</b> sections</span><span><b>' + s.cartes + '</b> cartes</span><span><b>' + s.notes + '</b> notes</span>') + '</div>' +
      (errs.length ? '<div class="aw-imp-err"><b>' + errs.length + ' erreur' + (errs.length > 1 ? 's' : '') + ' bloquante' + (errs.length > 1 ? 's' : '') + '</b><ul>' + errs.slice(0, 60).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '<p class="aw-imp-ok">✓ Aucune erreur bloquante.</p>') +
      (ck.warnings.length ? '<details class="aw-imp-warn"><summary>' + ck.warnings.length + ' point' + (ck.warnings.length > 1 ? 's' : '') + ' à corriger plus tard (n\'empêche' + (ck.warnings.length > 1 ? 'nt' : '') + ' pas l\'import)</summary><ul>' + ck.warnings.slice(0, 120).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></details>' : '');
  }
  const keepN = Object.values(v.cards).filter(c => KEEP_TYPES.includes(c.type)).length;
  host.innerHTML = '<div class="at-modal aw-imp"><div class="aw-lib-h"><h3>📥 Importer une analyse</h3><span class="at-faint">contrat ' + esc(P ? P.CONTRAT : '') + '</span><span style="flex:1"></span><button type="button" class="aw-kb" data-imp-close aria-label="Fermer">' + ICO.close + '</button></div>' +
    '<p class="at-faint">Choisis tous les lots JSON en même temps (ou colle un lot). L\'import crée une <b>nouvelle version</b> de « ' + esc(d.titre) + ' » : la version actuelle reste intacte dans la liste des versions.</p>' +
    '<div class="aw-ed-row"><button type="button" class="at-btn gold" data-imp-files>Choisir les fichiers .json</button>' + (m.lots.length ? '<button type="button" class="at-btn sm" data-imp-clear>Tout retirer</button>' : '') + '</div>' +
    (m.lots.length ? '<div class="aw-imp-lots">' + m.lots.map((l, i) => '<span>' + esc(l.name) + (l.data && l.data.lot != null ? ' · lot ' + esc(l.data.lot) : '') + '<button type="button" class="at-x" data-imp-del="' + i + '">✕</button></span>').join('') + '</div>' : '') +
    '<details' + (m.lots.length ? '' : ' open') + '><summary>Coller le JSON d\'un lot</summary><textarea class="at-in" rows="5" id="awImpTxt" placeholder="{ &quot;contrat&quot;: &quot;wolf-atelier/2.1&quot;, … }"></textarea><button type="button" class="at-btn sm" data-imp-paste>Ajouter ce lot</button></details>' +
    (m.msg ? '<p class="aw-warn">' + esc(m.msg) + '</p>' : '') + rep +
    (m.res && m.res.pkg.contrat !== 'wolf-atelier/3' ? '<label class="aw-ed-check"><input type="checkbox" data-imp-keep' + (m.keep ? ' checked' : '') + '> Reprendre de la version actuelle ses images, dirigeants, sources et cours comparés (' + keepN + ' carte' + (keepN > 1 ? 's' : '') + ')</label>' : '') +
    '<div class="at-mbtns"><button type="button" class="at-btn" data-imp-close>Annuler</button><button type="button" class="at-btn gold" data-imp-go' + (m.res && !m.res.errs.length ? '' : ' disabled') + '>' + (m.res && m.res.pkg.type === 'images' ? 'Ajouter les images à cette version' : 'Créer la nouvelle version') + '</button></div></div>';
  const addLot = (name, text) => { try { const data = JSON.parse(text); const i = m.lots.findIndex(l => l.name === name); if (i >= 0) m.lots[i] = { name, data }; else m.lots.push({ name, data }); m.msg = ''; } catch(e){ m.msg = name + ' : JSON illisible (' + e.message + ')'; } };
  host.onclick = async e => {
    if (e.target === host || e.target.closest('[data-imp-close]')){ ui.imp = null; return renderImport(); }
    const b = e.target.closest('button'); if (!b) return; const ds = b.dataset;
    if (ds.impFiles !== undefined) return pick('.json,application/json', true, async files => { for (const f of files) addLot(f.name, await f.text()); m.lots.sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr', { numeric: true })); renderImport(); });
    if (ds.impPaste !== undefined){ const t = $('awImpTxt').value.trim(); if (t){ let n = 'collé ' + (m.lots.length + 1); try { const j = JSON.parse(t); if (j.lot != null) n = 'lot ' + j.lot + ' (collé)'; } catch(err){} addLot(n, t); } return renderImport(); }
    if (ds.impDel !== undefined){ m.lots.splice(+ds.impDel, 1); m.res = null; return renderImport(); }
    if (ds.impClear !== undefined){ m.lots = []; m.res = null; return renderImport(); }
    if (ds.impGo !== undefined && m.res && !m.res.errs.length) return m.res.pkg.type === 'images' ? importImages(m) : importCreate(m);
  };
  host.onchange = e => { if (e.target.dataset.impKeep !== undefined){ m.keep = e.target.checked; } };
}
// Paquet d'images (trouvées par Claude sur les sources officielles) : chaque image est téléchargée par le serveur et rangée
// dans les fichiers de l'Atelier, puis posée sur l'écran visé (version affichée, rien d'autre n'est modifié).
async function importImages(m){
  const v = ver(), list = m.res.pkg.images || []; ui.imp = null; renderImport();
  let ok = 0; const ko = [], pos = {};
  // plusieurs images pour un même écran : rangées dans l'ordre du paquet (écrans « documentaire » à 3 ou 4 photos)
  const put = (c, o, key) => { const k = c.id; if (pos[k] == null){ pos[k] = 0; } c.imgs = (c.imgs || []).filter(x => (key === 'f' ? x.f !== o.f : x.from !== o.from)); c.imgs.splice(pos[k]++, 0, o); ok++; touch(); refreshCard(c); };
  for (const im of list){
    const c = Object.values(v.cards).find(k => k.type === 'ecran' && k.pid === im.message); if (!c) continue;
    // « f » = fichier DÉJÀ rangé par le serveur dans les images de l'Atelier (rien à télécharger)
    if (im.f && /^[\w.-]+$/.test(im.f)){ put(c, { f: im.f, leg: im.credit || '', from: im.url || '', page: im.page || '' }, 'f'); continue; }
    try { const r = await fetch('/api/atelier/fetch', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body: JSON.stringify({ url: im.url }) }); const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) put(c, { f: j.file, leg: im.credit || '', from: im.url, page: im.page || '' }, 'url'); else ko.push(im.message);
    } catch(e){ ko.push(im.message); }
  }
  if (ui.view === 'ecrans') renderBody();
  ui.toast = { text: '🖼 ' + ok + ' image(s) ajoutée(s)' + (ko.length ? ' · échec : ' + ko.join(', ') : '') }; showToast();
}
function importCreate(m){
  const P = PQ(), d = doc(), v0 = ver();
  const keep = m.keep && m.res.pkg.contrat !== 'wolf-atelier/3' ? Object.values(v0.cards).filter(c => KEEP_TYPES.includes(c.type)) : [];
  const selfDisplay = d.nom ? (typeof fmpDisplayName === 'function' ? fmpDisplayName(d.nom) : d.nom) : d.titre;
  const out = P.convert(m.res.pkg, { uid, docName: d.titre, selfDisplay, palette: PALETTE, seriesColors: SERIES_COLORS, keep, fromVersion: v0.id });
  const nv = out.version;
  if (d.versions.some(x => x.label === nv.label)) nv.label += ' (' + (d.versions.length + 1) + ')';
  // chaîne de valeur automatique : remplie avec la chaîne prête où figure l'entreprise
  Object.values(nv.cards).forEach(c => { if (c.type === 'vchain' && c.autoChain){ delete c.autoChain; const k = vcChainFor(d.titre); Object.assign(c, k ? vcFromChain(k, d.titre) : { steps: [] }); } });
  d.versions.push(nv); d.cur = nv.id; touch();
  ui.imp = null; renderImport();
  openDoc(d.id);   // pas de relevé TradingView dans la nouvelle version : il est fait tout de suite (cours, historique)
  ui.toast = { text: '📥 Version « ' + nv.label + ' » créée' + (out.info.length ? ' · ' + out.info.join(' ') : '') + ' — l\'ancienne version reste dans la liste.' }; showToast();
  // images du paquet : téléchargées par le serveur et rangées dans les fichiers de l'Atelier (jamais supprimées)
  (async () => { for (const im of out.imagesToFetch){
    const c = nv.cards[im.cardId]; if (!c) continue;
    try { const r = await fetch('/api/atelier/fetch', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body: JSON.stringify({ url: im.url }) }); const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok){ c.imgs = c.imgs || []; c.imgs.push({ f: j.file, leg: im.leg || '', from: im.url, page: im.page || '' }); touch(); refreshCard(c); }
      else { c.imgErr = (c.imgErr || []).concat([im.url]); }
    } catch(e){ c.imgErr = (c.imgErr || []).concat([im.url]); }
  } })();
}
/* ---------- Prompteur : notes « À dire » dans une fenêtre séparée (jamais dans la page filmée) ---------- */
function openPrompteur(){
  const v = ver(), reg = v && v.reg;
  if (reg && ecranList(v).length){
    const w = window.open('', 'wolfPrompteur', 'width=560,height=600'); if (!w){ ui.toast = { text: 'Fenêtre bloquée par le navigateur : autorise les fenêtres pour ce site.' }; return showToast(); }
    w.document.open(); w.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Prompteur — ' + esc(doc().titre) + '</title><style>body{margin:0;padding:28px;background:#0D1013;color:#E9EBEE;font:24px/1.5 "Plus Jakarta Sans",system-ui,sans-serif}h1{font-size:15px;color:#8B93A0;font-weight:600;margin:0 0 10px}h2{color:#D9A441;font-size:26px;margin:0 0 18px}.dire{font-size:30px;line-height:1.45}.next{margin-top:30px;font-size:17px;color:#8B93A0}</style></head><body></body></html>'); w.document.close();
    promptWin = w; if (!ui.scr || ui.scr.ver !== v.id) ui.scr = { doc: doc().id, ver: v.id, i: 0 }; updatePrompteur(); return;
  } if (!reg || !(reg.notes || []).length){ ui.toast = { text: 'Aucune note « À dire » dans cette version.' }; return showToast(); }
  const w = window.open('', 'wolfPrompteur', 'width=520,height=760'); if (!w){ ui.toast = { text: 'Fenêtre bloquée par le navigateur : autorise les fenêtres pour ce site.' }; return showToast(); }
  const by = {}; reg.notes.forEach(n => { const s = v.sections.find(x => x.id === n.cible) || secOf(v, n.cible); const k = s ? s.id : '_'; (by[k] = by[k] || []).push(n.texte); });
  const rows = orderedSections(v).filter(s => by[s.id]).map(s => '<h2>' + esc(secLabel(v, s)) + '</h2><ul>' + by[s.id].map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>').join('') + (by._ ? '<h2>Autres</h2><ul>' + by._.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '');
  w.document.open();
  w.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Prompteur — ' + esc(doc().titre) + '</title><style>body{margin:0;padding:24px;background:#0D1013;color:#E9EBEE;font:20px/1.5 "Plus Jakarta Sans",system-ui,sans-serif}h1{font-size:16px;color:#8B93A0;font-weight:600;margin:0 0 12px}h2{color:#D9A441;font-size:22px;margin:24px 0 6px}li{margin:6px 0}</style></head><body><h1>À dire — ' + esc(doc().titre) + ' · ' + esc(v.label) + '</h1>' + rows + '</body></html>');
  w.document.close();
}

/* ---------- Parcours (2026-11-11) : une étape (section) à la fois, ligne d'étapes de gauche à droite, « Suivant » ----------
   Mêmes cartes que la grille. Les sections vides, « Actualités » et « Sources » ne sont pas des étapes. */
function tourSections(v){ return orderedSections(v).filter(s => s.cards.some(id => v.cards[id]) && !/actualite|source/.test(norm(s.titre))); }
function renderTour(host){
  const v = ver(), secs = tourSections(v), d = doc();
  if (!secs.length){ host.innerHTML = '<p class="at-empty big">Aucune carte à présenter pour l\'instant.</p>'; return; }
  ui.tour = ui.tour && ui.tour.doc === d.id ? ui.tour : { doc: d.id, i: 0 };
  const i = Math.max(0, Math.min(secs.length - 1, ui.tour.i)); ui.tour.i = i;
  const s = secs[i], si = v.sections.indexOf(s), color = s.color || PALETTE[si % PALETTE.length], cards = s.cards.map(id => v.cards[id]).filter(Boolean);
  const prev = secs[i - 1], next = secs[i + 1];
  host.innerHTML = '<div class="aw-tour" style="--sc:' + color + '">' +
    '<div class="aw-tour-line" role="tablist">' + secs.map((x, k) => '<button type="button" role="tab" aria-selected="' + (k === i) + '" class="aw-step' + (k < i ? ' done' : k === i ? ' on' : '') + '" data-tour-go="' + k + '" title="' + esc(secLabel(v, x)) + '"><i>' + (k + 1) + '</i><span>' + esc(x.titre) + '</span></button>').join('') + '</div>' +
    '<div class="aw-tour-stage"><div class="aw-tour-h"><span class="aw-tour-k">Étape ' + (i + 1) + ' sur ' + secs.length + '</span><h2>' + esc(s.titre) + '</h2></div>' +
    '<section class="aw-sec aw-tour-sec" data-sid="' + s.id + '" style="--sc:' + color + '"><div class="aw-grid" data-drop="' + s.id + '">' + cards.map(cardHtml).join('') + '</div></section></div>' +
    '<div class="aw-tour-nav"><button type="button" class="at-btn" data-tour="-1"' + (prev ? '' : ' disabled') + '>← ' + esc(prev ? prev.titre : 'Début') + '</button>' +
    '<button type="button" class="at-btn gold" data-tour="1"' + (next ? '' : ' disabled') + '>' + esc(next ? next.titre : 'Fin') + ' →</button></div></div>';
  drawCharts(host, charts, false); drawGeos(host); fitScreens(host); wireBody(host);
  const base = host.onclick;
  host.onclick = e => { const g = e.target.closest('[data-tour-go],[data-tour]'); if (g){ tourGo(g.dataset.tourGo != null ? +g.dataset.tourGo : ui.tour.i + +g.dataset.tour); return; } if (base) base(e); };
}
function tourGo(k){
  const secs = tourSections(ver()); if (k < 0 || k >= secs.length || !ui.tour) return;
  ui.tour.i = k; const host = $('awBody'); destroyCharts(charts); renderTour(host);
  const st = host.querySelector('.aw-tour-stage'); if (st){ st.classList.add('enter'); }
  const on = host.querySelector('.aw-step.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
}
document.addEventListener('keydown', e => {
  if (ui.view !== 'tour' || ui.big || !$('awBody') || !document.querySelector('.aw-tour')) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown'){ e.preventDefault(); tourGo(ui.tour.i + 1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); tourGo(ui.tour.i - 1); }
});

/* ---------- corps : grille ou parcours ---------- */
function renderBody(){
  const host = $('awBody'); if (!host) return;
  if (pres) return renderEcrans(pres.box);
  destroyCharts(charts);
  ui.menu = null; closeMenu();
  if (ui.view === 'org') ui.view = 'tour';   // l'ancien organigramme est remplacé par le parcours
  if (ui.view === 'tour') return renderTour(host);
  if (ui.view === 'ecrans') return renderEcrans(host);
  const v = ver(), ro = isRo(), mains = mainsOf(v);
  const secHtml = (s, si, sibs, sub) => {
    const cards = s.cards.map(id => v.cards[id]).filter(Boolean), subs = sub ? [] : subsOf(v, s);
    return '<section class="aw-sec' + (sub ? ' aw-subsec' : '') + (s.collapsed ? ' closed' : '') + '" data-sid="' + s.id + '" style="--sc:' + (s.color || PALETTE[si % PALETTE.length]) + '"><div class="aw-sec-h">' +
      '<button type="button" class="aw-kb" data-s-tog title="' + (s.collapsed ? 'Déplier' : 'Replier') + '">' + (s.collapsed ? ICO.chevR : ICO.chevD) + '</button><span class="aw-sec-dot"></span>' +
      (sub ? '<h3' : '<h2') + (ro ? '' : ' class="aw-editable" data-s-title title="Clic pour renommer"') + '>' + esc(s.titre) + (sub ? '</h3>' : '</h2>') + '<span class="aw-sec-n">' + cards.length + ' carte' + (cards.length > 1 ? 's' : '') + (subs.length ? ' · ' + subs.length + ' sous-segment' + (subs.length > 1 ? 's' : '') : '') + '</span>' +
      (s.collapsed && cards.length ? '<span class="aw-sec-peek">' + cards.slice(0, 4).map(c => '<span>' + esc(cardTitle(c) || TYPES[c.type].l) + (keyFigure(c) && ['kpi', 'donut', 'barres', 'courbes'].includes(c.type) ? ' <b>' + esc(keyFigure(c)) + '</b>' : '') + '</span>').join('') + '</span>' : '') +
      '<span style="flex:1"></span>' +
      (ro ? '' : '<button type="button" class="aw-kb" data-s-up title="Monter"' + (si ? '' : ' disabled') + '>↑</button><button type="button" class="aw-kb" data-s-down title="Descendre"' + (si < sibs - 1 ? '' : ' disabled') + '>↓</button><button type="button" class="aw-kb" data-s-del title="Mettre ' + (sub ? 'ce sous-segment' : 'la section') + ' à la corbeille">🗑</button>' +
        (sub ? '' : '<button type="button" class="at-btn sm" data-s-sub title="Ajouter un bloc avec ses propres cartes dans cette section">' + ICO.plus + ' Sous-segment</button>') + '<button type="button" class="at-btn sm gold" data-s-add>' + ICO.plus + ' Carte</button>') + '</div>' +
      (s.collapsed ? '' : ((s.hint || []).length && !ro ? '<div class="aw-hint">À couvrir : ' + s.hint.map(h => '<span>' + esc(h) + '</span>').join('') + '</div>' : '') +
        (cards.length || !subs.length ? '<div class="aw-grid" data-drop="' + s.id + '">' + cards.map(cardHtml).join('') + (ro || cards.length ? '' : '<button type="button" class="aw-empty" data-s-add>' + ICO.plus + ' Ajouter une première carte</button>') + '</div>' : '<div class="aw-grid aw-grid-min" data-drop="' + s.id + '"></div>') +
        (subs.length ? '<div class="aw-subs">' + subs.map((x, k) => secHtml(x, k, subs.length, true)).join('') + '</div>' : '')) + '</section>';
  };
  host.innerHTML = mains.map((s, si) => secHtml(s, si, mains.length, false)).join('') + (v.sections.length ? '' : '<p class="at-empty big">' + (ro ? 'Dossier vide.' : 'Aucune section. « ＋ Section » pour commencer.') + '</p>');
  drawCharts(host, charts, false);
  drawGeos(host);
  fitScreens(host);
  wireBody(host);
}
function wireBody(host){
  const v = ver();
  if (!host._cmpWired){ host._cmpWired = true; cmpWire(host, inp => { const el = inp.closest('[data-cid]'); return el && ver().cards[el.dataset.cid]; }, c => refreshCard(c)); }
  host.onclick = e => {
    const b = e.target.closest('button,[data-s-title]'); if (!b) return;
    const sEl = b.closest('[data-sid]'), sid = sEl && sEl.dataset.sid, sec = sid && v.sections.find(s => s.id === sid);
    const cEl = b.closest('[data-cid]'), cid = cEl && cEl.dataset.cid, c = cid && v.cards[cid];
    const ds = b.dataset;
    if (ds.open){ openDoc(ds.open); return; }
    if (ds.cBig !== undefined){ openBig(ds.cBig || cid, cEl); return; }
    if (ds.cMenu !== undefined){ openMenu(cid, b); return; }
    if (ds.cUnfold !== undefined && c){ c.collapsed = false; touch(); renderBody(); return; }
    if (ds.range && c){ c.range = ds.range; if (!isRo()) touch(); refreshCard(c); return; }
    if (ds.years && c){ c.years = Number(ds.years); if (!isRo()) touch(); refreshCard(c); return; }
    if (ds.yoy !== undefined && c){ c.yoy = !c.yoy; if (!isRo()) touch(); refreshCard(c); return; }
    if (ds.vcView && c){ c.view = ds.vcView; if (!isRo()) touch(); refreshCard(c); return; }
    if (ds.mcview && c){ c.view = ds.mcview; if (!isRo()) touch(); refreshCard(c); return; }
    if (ds.mcref !== undefined && c){ mcFetch(c, true); return; }
    if (ds.sTog !== undefined && sec){ sec.collapsed = !sec.collapsed; if (!RO) touch(); renderBody(); return; }
    if (ds.sTitle !== undefined && sec && !isRo()){ inlineRename(b, sec.titre, t => { sec.titre = t; touch(); renderBody(); }); return; }
    if (isRo()) return;
    if (ds.vcImp && c){ vcImportInto(c, ds.vcImp); return; }
    if (ds.sAdd !== undefined && sec){ ui.lib = { secId: sec.id, q: '' }; renderLibrary(); return; }
    if (ds.sDel !== undefined && sec){ deleteSection(sec.id); return; }
    if (ds.sSub !== undefined && sec){ const n = addSubSection(sec); renderBody(); setTimeout(() => { const h = document.querySelector('[data-sid="' + n.id + '"] [data-s-title]'); if (h){ h.scrollIntoView({ block: 'center' }); h.click(); } }, 30); return; }
    // monter / descendre : parmi les sections principales, ou parmi les sous-segments de la même section
    if ((ds.sUp !== undefined || ds.sDown !== undefined) && sec){ const sibs = isSub(v, sec) ? subsOf(v, v.sections.find(x => x.id === sec.parent)) : mainsOf(v), k = sibs.indexOf(sec), o = sibs[k + (ds.sUp !== undefined ? -1 : 1)]; if (!o) return; const i = v.sections.indexOf(sec), j = v.sections.indexOf(o); v.sections[i] = o; v.sections[j] = sec; touch(); renderBody(); }
  };
  host.ondblclick = e => { const cEl = e.target.closest('[data-cid]'); if (cEl && !e.target.closest('button,a')) openBig(cEl.dataset.cid, cEl); };
  if (isRo()) return;
  // glisser-déposer : sur une autre carte = s'insère avant elle ; dans le vide d'une section = à la fin
  host.ondragstart = e => { if (e.target.closest && e.target.closest('input,textarea,select')){ e.preventDefault(); return; } const cEl = e.target.closest('[data-cid]'); if (!cEl || e.target.closest('[data-c-resize]')) return; ui.drag = cEl.dataset.cid; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ui.drag); } catch(err){} setTimeout(() => cEl.classList.add('dragging'), 0); };
  host.ondragend = () => { ui.drag = null; host.querySelectorAll('.dragging,.drop-before,.drop-end').forEach(x => x.classList.remove('dragging', 'drop-before', 'drop-end')); };
  host.ondragover = e => {
    if (!ui.drag) return;
    const cEl = e.target.closest('[data-cid]'), g = e.target.closest('[data-drop],[data-sid]'); if (!cEl && !g) return;
    e.preventDefault(); host.querySelectorAll('.drop-before,.drop-end').forEach(x => x.classList.remove('drop-before', 'drop-end'));
    if (cEl && cEl.dataset.cid !== ui.drag) cEl.classList.add('drop-before'); else if (g){ const grid = g.matches('[data-drop]') ? g : g.querySelector('[data-drop]'); if (grid) grid.classList.add('drop-end'); else g.classList.add('drop-end'); }
  };
  host.ondrop = e => {
    if (!ui.drag) return; e.preventDefault();
    const cEl = e.target.closest('[data-cid]'), sEl = e.target.closest('[data-sid]'), cid = ui.drag; ui.drag = null;
    if (cEl && cEl.dataset.cid !== cid){ const to = secOf(v, cEl.dataset.cid); if (to) moveCard(cid, to.id, cEl.dataset.cid); }
    else if (sEl) moveCard(cid, sEl.dataset.sid, null);
  };
  // poignée de format : vers la droite = horizontal, vers le bas = vertical, sinon carré
  host.onpointerdown = e => {
    const hd = e.target.closest('[data-c-resize]'); if (!hd) return;
    e.preventDefault(); const cEl = hd.closest('[data-cid]'), c = v.cards[cEl.dataset.cid], x0 = e.clientX, y0 = e.clientY, r = cEl.getBoundingClientRect();
    const mv = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0; cEl.style.outline = '2px dashed #D9A441'; cEl.dataset.next = dx > r.width * 0.45 ? 'h' : dy > r.height * 0.45 ? 'v' : (dx < -r.width * 0.3 || dy < -r.height * 0.3) ? 's' : c.size; };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); cEl.style.outline = ''; const n = cEl.dataset.next; if (n && n !== c.size){ c.size = n; touch(); renderBody(); } };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
}
function inlineRename(el, cur, done){
  const inp = document.createElement('input'); inp.className = 'at-in aw-rename'; inp.value = cur; el.replaceWith(inp); inp.focus(); inp.select();
  let fin = false; const end = ok => { if (fin) return; fin = true; const t = inp.value.trim(); if (ok && t && t !== cur) done(t); else renderBody(); };
  inp.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); end(true); } else if (e.key === 'Escape') end(false); e.stopPropagation(); };
  inp.onblur = () => end(true);
}

/* ---------- menu d'une carte ---------- */
function closeMenu(){ const m = $('awMenu'); if (m) m.remove(); }
function openMenu(cid, anchor){
  closeMenu();
  const v = ver(), c = v.cards[cid]; if (!c) return;
  const r = anchor.getBoundingClientRect();
  const m = document.createElement('div'); m.id = 'awMenu'; m.className = 'aw-menu';
  m.innerHTML = '<button type="button" data-m="edit">Modifier</button><button type="button" data-m="big">Agrandir</button><button type="button" data-m="dup">Dupliquer</button>' + (window.WOLF_PUB ? '<button type="button" data-m="pub">📤 Créer une publication</button>' : '') +
    '<div class="aw-menu-row"><span>Format</span>' + [['s', 'Carré'], ['v', 'Vertical'], ['h', 'Horizontal']].map(([k, l]) => '<button type="button" class="' + (c.size === k ? 'on' : '') + '" data-size="' + k + '">' + l + '</button>').join('') + '</div>' +
    '<label class="aw-menu-sel">Déplacer vers<select data-m="move">' + orderedSections(v).map(s => '<option value="' + s.id + '"' + (secOf(v, cid) === s ? ' selected' : '') + '>' + esc(secLabel(v, s)) + '</option>').join('') + '</select></label>' +
    '<button type="button" data-m="fold">' + (c.collapsed ? 'Déplier' : 'Replier') + '</button><div class="aw-menu-sep"></div><button type="button" class="danger" data-m="del">Mettre à la corbeille</button>';
  document.body.appendChild(m);
  const w = 236; m.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
  const h = m.offsetHeight; m.style.top = (r.bottom + h + 8 > window.innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.m;
    if (b.dataset.size){ c.size = b.dataset.size; c.collapsed = false; touch(); closeMenu(); renderBody(); return; }
    closeMenu();
    if (k === 'edit'){ ui.edit = cid; renderEditor(); }
    else if (k === 'big') openBig(cid, document.querySelector('[data-cid="' + cid + '"]'));
    else if (k === 'dup') duplicateCard(cid);
    else if (k === 'pub' && window.WOLF_PUB) WOLF_PUB.open('atelier', { cid });
    else if (k === 'fold'){ c.collapsed = !c.collapsed; touch(); renderBody(); }
    else if (k === 'del') deleteCard(cid);
  };
  m.querySelector('select').onchange = e => { closeMenu(); moveCard(cid, e.target.value, null); };
  setTimeout(() => document.addEventListener('pointerdown', function off(ev){ if (!m.contains(ev.target)){ closeMenu(); document.removeEventListener('pointerdown', off); } }), 0);
}

/* ====================== VUE ORGANIGRAMME ====================== */
let orgEls = {};
// Pieuvre : le logo au centre, la première moitié des sections à droite, la seconde à gauche ; les cartes d'une section
// ouverte sortent en colonne, à l'extérieur. Les colonnes de cartes ne comptent dans la largeur que si une section de
// ce côté est ouverte (sinon la pieuvre serait inutilement réduite).
function orgLayout(v, d){
  const W0 = 230, SW = 260, SH = 76, CW = 330, CH = 70, GAP = 10, SG = 16, G1 = 80, G2 = 70;
  const n = v.sections.length, half = Math.ceil(n / 2);
  const sides = [{ dir: 1, secs: v.sections.slice(0, half) }, { dir: -1, secs: v.sections.slice(half) }];
  const P = {}; let H = 200, minX = 0, maxX = W0;
  sides.forEach(side => {
    const blocks = side.secs.map(s => { const cards = ui.orgOpen[s.id] ? s.cards.map(id => v.cards[id]).filter(Boolean) : []; const ch = cards.length ? cards.length * (CH + GAP) - GAP : 0; return { s, cards, h: Math.max(SH, ch) }; });
    const Hs = blocks.reduce((t, b) => t + b.h + SG, -SG); H = Math.max(H, Hs);
    const sx = side.dir > 0 ? W0 + G1 : -G1 - SW, cx = side.dir > 0 ? sx + SW + G2 : sx - G2 - CW;
    if (blocks.length){ minX = Math.min(minX, sx); maxX = Math.max(maxX, sx + SW); }
    if (blocks.some(b => b.cards.length)){ minX = Math.min(minX, cx); maxX = Math.max(maxX, cx + CW); }
    let y = -Hs / 2;
    blocks.forEach(b => {
      P['s:' + b.s.id] = { x: sx, y: y + (b.h - SH) / 2, w: SW, h: SH, dir: side.dir };
      let cy = y + (b.h - (b.cards.length ? b.cards.length * (CH + GAP) - GAP : 0)) / 2;
      b.cards.forEach(c => { P['c:' + c.id] = { x: cx, y: cy, w: CW, h: CH, from: 's:' + b.s.id, dir: side.dir }; cy += CH + GAP; });
      y += b.h + SG;
    });
  });
  P.root = { x: 0, y: -100, w: W0, h: 200 };
  Object.values(P).forEach(p => { p.x -= minX; });
  return { P, W: maxX - minX + 10, top: -H / 2, H };
}
function orgNodeHtml(key, v, d){
  if (key === 'root') return '<div class="aw-org-root">' + docLogo(d, 92) + '<b>' + esc(d.titre) + '</b></div>';
  if (key.startsWith('s:')){
    const s = v.sections.find(x => x.id === key.slice(2)), cards = s.cards.map(id => v.cards[id]).filter(Boolean);
    const ratios = cards.filter(c => c.type === 'kpi').slice(0, 2).map(c => { const r = kpiData(c); return '<span>' + esc(shortLabel(r.label)) + ' <b>' + fmtVal(r.v, r.u, r.devise, r.d) + '</b></span>'; }).join('');
    return '<button type="button" class="aw-org-sec' + (ui.orgOpen[s.id] ? ' open' : '') + '" data-org-sec="' + s.id + '" style="--sc:' + s.color + '"><span class="t">' + esc(s.titre) + '</span><span class="n">' + cards.length + '</span>' + (ratios ? '<span class="r">' + ratios + '</span>' : '') + '</button>';
  }
  const c = v.cards[key.slice(2)], t = TYPES[c.type], kf = keyFigure(c);
  return '<div class="aw-org-card" data-cid="' + c.id + '"><span class="aw-dot" style="background:' + t.c + '"></span><div class="tx"><small>' + esc(t.l) + '</small><b>' + esc(cardTitle(c) || t.l) + '</b></div>' +
    (kf && ['kpi', 'donut', 'barres', 'courbes'].includes(c.type) ? '<span class="kf">' + esc(kf) + '</span>' : '') + '<button type="button" class="aw-kb" data-c-big title="Agrandir">' + ICO.expand + '</button></div>';
}
const shortLabel = l => ({ 'Chiffre d\'affaires': 'CA', 'Marge opérationnelle': 'Marge op.', 'Rendement du dividende': 'Rendement', 'Actions en circulation': 'Actions', 'FCF par action': 'FCF/action', 'Dette nette / OCF': 'Dette/OCF' }[l] || l);
function renderOrg(instant){
  const box = $('awOrg'), w = $('awOrgW'), svg = $('awOrgSvg'); if (!box || !w) return;
  const d = doc(), v = ver(), L = orgLayout(v, d), P = L.P;
  const scale = Math.min(1.15, (box.clientWidth - 30) / L.W, Math.max(420, window.innerHeight * (ui.video ? 0.86 : 0.74)) / (L.H + 60));
  w.style.marginLeft = Math.max(0, (box.clientWidth - 30 - L.W * scale) / 2) + 'px';
  w.style.transform = 'scale(' + scale + ')'; w.style.width = L.W + 'px'; w.style.height = (L.H + 60) + 'px';
  box.style.height = ((L.H + 60) * scale + 20) + 'px';
  const oy = -L.top + 30, keys = Object.keys(P);
  keys.forEach(k => {
    let el = orgEls[k];
    const p = P[k];
    if (!el){
      el = orgEls[k] = document.createElement('div'); el.className = 'aw-org-el'; el.dataset.k = k; w.appendChild(el);
      const from = p.from && P[p.from] ? P[p.from] : null;
      el.style.transform = 'translate(' + (from && !instant ? from.x : p.x) + 'px,' + ((from && !instant ? from.y : p.y) + oy) + 'px)';
      el.style.opacity = instant || !from ? 1 : 0;
      el.getBoundingClientRect();   // force le point de départ de l'animation
    }
    el.innerHTML = orgNodeHtml(k, v, d);
    el.style.width = p.w + 'px'; el.style.height = p.h + 'px';
    el.style.transform = 'translate(' + p.x + 'px,' + (p.y + oy) + 'px)'; el.style.opacity = 1; el._gone = false;
  });
  Object.keys(orgEls).forEach(k => {
    if (P[k] || orgEls[k]._gone) return;
    const el = orgEls[k]; el._gone = true;
    const sk = el._from || ('s:' + (v.sections.find(s => s.cards.includes(k.slice(2))) || {}).id), sp = P[sk];
    if (sp){ el.style.transform = 'translate(' + sp.x + 'px,' + (sp.y + oy) + 'px)'; }
    el.style.opacity = 0; setTimeout(() => { if (el._gone){ el.remove(); delete orgEls[k]; } }, 380);
  });
  keys.forEach(k => { if (P[k].from) orgEls[k]._from = P[k].from; });
  // liens courbes
  let paths = '';
  const r = P.root, ry = r.y + r.h / 2 + oy;
  v.sections.forEach(s => {
    const p = P['s:' + s.id], y2 = p.y + p.h / 2 + oy, right = p.dir > 0;
    const rx = right ? r.x + r.w : r.x, sx = right ? p.x : p.x + p.w, mx = (rx + sx) / 2;
    paths += '<path d="M' + rx + ' ' + ry + ' C' + mx + ' ' + ry + ' ' + mx + ' ' + y2 + ' ' + sx + ' ' + y2 + '" stroke="' + s.color + '" stroke-width="' + (ui.orgOpen[s.id] ? 3.5 : 2.2) + '" opacity="' + (ui.orgOpen[s.id] ? 1 : 0.6) + '"/>';
    if (ui.orgOpen[s.id]) s.cards.forEach(id => { const c = P['c:' + id]; if (!c) return; const x1 = right ? p.x + p.w : p.x, x2 = right ? c.x : c.x + c.w, cy = c.y + c.h / 2 + oy, m2 = (x1 + x2) / 2; paths += '<path class="aw-org-in" d="M' + x1 + ' ' + y2 + ' C' + m2 + ' ' + y2 + ' ' + m2 + ' ' + cy + ' ' + x2 + ' ' + cy + '" stroke="' + s.color + '" stroke-width="2" opacity="0.75"/>'; });
  });
  svg.setAttribute('width', L.W); svg.setAttribute('height', L.H + 60);
  svg.innerHTML = '<g fill="none" stroke-linecap="round">' + paths + '</g>';
  if (!box._wired){
    box._wired = true;
    box.onclick = e => {
      const sb = e.target.closest('[data-org-sec]');
      if (sb){ const id = sb.dataset.orgSec; ui.orgOpen[id] = !ui.orgOpen[id]; renderOrg(false); return; }
      const bb = e.target.closest('[data-c-big]'), cEl = e.target.closest('[data-cid]');
      if (bb || cEl) openBig(cEl.dataset.cid, cEl);
    };
  }
}
window.addEventListener('resize', () => { if (ui.view === 'org' && $('awOrg')) renderOrg(true); });

/* ====================== CARTE AGRANDIE (arrière-plan flouté) ====================== */
function bigBody(c){
  const d = doc(), v = ver();
  const statBox = (l, val) => '<div class="aw-stat"><span>' + esc(l) + '</span><b>' + val + '</b></div>';
  switch (c.type){
    case 'kpi': {
      const r = kpiData(c), s = r.series;
      let stats = '', table = '';
      if (s && s.values.length > 1){
        const vals = s.values, n = vals.length, cagr = (k) => n > k && vals[n - 1 - k] > 0 && vals[n - 1] > 0 && r.u !== '%' && r.u !== 'x' ? (Math.pow(vals[n - 1] / vals[n - 1 - k], 1 / k) - 1) * 100 : null;
        const sorted = vals.slice().sort((a, b) => a - b), med = sorted[Math.floor(n / 2)];
        stats = '<div class="aw-stats">' + statBox('Croissance annuelle 5 ans', cagr(5) == null ? '—' : fr(cagr(5), 1) + ' %/an') + statBox('Croissance annuelle 10 ans', cagr(10) == null ? '—' : fr(cagr(10), 1) + ' %/an') +
          statBox('Plus bas (' + s.labels[vals.indexOf(sorted[0])] + ')', fmtVal(sorted[0], r.u, r.devise, r.d)) + statBox('Plus haut (' + s.labels[vals.indexOf(sorted[n - 1])] + ')', fmtVal(sorted[n - 1], r.u, r.devise, r.d)) + statBox('Médiane', fmtVal(med, r.u, r.devise, r.d)) + '</div>';
        table = '<div class="aw-tscroll"><table class="aw-table big"><thead><tr><th></th>' + s.labels.slice(-12).map(y => '<th>' + y + '</th>').join('') + '</tr></thead><tbody><tr><td class="lb">' + esc(r.label) + '</td>' + s.values.slice(-12).map(x => '<td>' + fmtVal(x, r.u, r.devise, r.d) + '</td>').join('') + '</tr></tbody></table></div>';
      }
      return '<div class="aw-big-kpi"><div><div class="aw-kpi-l">' + esc(r.label) + (r.period ? ' <span>' + esc(r.period) + '</span>' : '') + '</div><div class="aw-kpi-v xl">' + fmtVal(r.v, r.u, r.devise, r.d) + '</div><div class="aw-kpi-d">' + deltaHtml(r) + (r.prev != null ? '<span class="at-faint">exercice précédent : ' + fmtVal(r.prev, r.u, r.devise, r.d) + '</span>' : '') + '</div>' + (c.note ? '<p class="aw-note">' + esc(c.note) + '</p>' : '') + '</div>' +
        (s && s.values.length > 1 ? '<div class="aw-chart big"><canvas data-chart="kpi-' + c.id + '"></canvas></div>' : '') + '</div>' + stats + table + '<div class="aw-foot">' + (c.bind ? '<span class="aw-link">lié · ' + esc(r.label) + '</span>' : '') + '<span>Source : ' + esc(r.src || '—') + '</span></div>';
    }
    case 'donut': {
      const rows = (c.rows || []).filter(r => num(r.v) > 0), tot = rows.reduce((s, r) => s + num(r.v), 0);
      if (!tot) return '<p class="at-faint">Aucune donnée.</p>';
      const sorted = rows.map((r, i) => Object.assign({ i }, r)).sort((a, b) => num(b.v) - num(a.v)), top = sorted[0];
      return '<div class="aw-big-split"><div class="aw-donut-c xl"><canvas data-chart="' + c.id + '"></canvas><div class="aw-donut-t"><b>' + fr(tot, tot >= 100 ? 0 : 1) + '</b><span>' + esc(c.unit || 'total') + '</span></div></div><div>' +
        '<p class="aw-lead">« ' + esc(top.label) + ' » pèse <b>' + fr(num(top.v) / tot * 100, 0) + ' %</b> du total' + (sorted[1] ? ', devant « ' + esc(sorted[1].label) + ' » (' + fr(num(sorted[1].v) / tot * 100, 0) + ' %)' : '') + '.</p>' +
        '<table class="aw-table big"><thead><tr><th></th><th>Montant</th><th>Part</th></tr></thead><tbody>' + rows.map((r, i) => '<tr><td class="lb"><span class="aw-dot" style="background:' + (r.color || SERIES_COLORS[i % SERIES_COLORS.length]) + '"></span> ' + esc(r.label) + '</td><td>' + fr(num(r.v), 1) + ' ' + esc(c.unit || '') + '</td><td><b>' + fr(num(r.v) / tot * 100, 1) + ' %</b></td></tr>').join('') +
        '<tr class="tot"><td class="lb">Total</td><td>' + fr(tot, 1) + ' ' + esc(c.unit || '') + '</td><td>100 %</td></tr></tbody></table></div></div>' + (sourceOf(v, c) ? '<div class="aw-foot"><span>Source : ' + esc(sourceOf(v, c).titre) + '</span></div>' : '');
    }
    case 'barres': case 'courbes': {
      const s = seriesData(c, d);
      if (!s.labels.length) return '<p class="at-faint">Aucune donnée.</p>';
      const cagrs = (c.ruptures || []).length ? [] : s.sets.map(x => { /* une rupture de série coupe les comparaisons automatiques */ const vals = x.values.filter(y => y != null); const n = vals.length; if (n < 2 || x.u === '%' || x.u === 'x' || vals[0] <= 0 || vals[n - 1] <= 0) return null; return { name: x.name, g: (Math.pow(vals[n - 1] / vals[0], 1 / (n - 1)) - 1) * 100, n: n - 1 }; }).filter(Boolean);
      return yrsSeg(c) + '<div class="aw-chart xl"><canvas data-chart="' + c.id + '"></canvas></div>' +
        (cagrs.length ? '<div class="aw-stats">' + cagrs.map(g => statBox(g.name + ' : croissance annuelle sur ' + g.n + ' ans', fr(g.g, 1) + ' %/an')).join('') + '</div>' : '') +
        '<div class="aw-tscroll"><table class="aw-table big"><thead><tr><th></th>' + s.labels.map(y => '<th>' + esc(y) + '</th>').join('') + '</tr></thead><tbody>' + s.sets.map(x => '<tr><td class="lb"><span class="aw-dot" style="background:' + x.color + '"></span> ' + esc(x.name) + '</td>' + x.values.map(y => '<td>' + fmtVal(y, x.u, x.devise) + '</td>').join('') + '</tr>' +
          ((c.ruptures || []).length ? '' : '<tr class="aw-yoy-row"><td class="lb">↳ évolution</td>' + yoyList(x.values).map(g => '<td class="' + (g == null ? '' : g >= 0 ? 'pos' : 'neg') + '">' + (g == null ? '—' : fmtPct(g)) + '</td>').join('') + '</tr>')).join('') + '</tbody></table></div>' +
        (c.refs ? '<div class="aw-foot">' + regSeriesFoot(c, true) + '</div>' : '');
    }
    case 'comparatif': return compTableHtml(c, true) + '<p class="aw-note">' + (isRo() ? '' : 'Clique dans une case pour la remplir ; tu peux aussi coller un tableau entier (Word, Google Docs, Excel) dans une case. ') + 'Vert : la meilleure valeur de la colonne · rouge : la moins bonne.' + (c.auto ? ' Cases grises : chiffres TradingView proposés, à vérifier.' : '') + '</p>';
    case 'bourse': return bourseHtml(c, true);
    case 'multicours': return mcHtml(c, true);
    case 'overlay': return overlayHtml(c, true);
    case 'geo': {
      const rows = (c.rows || []).filter(r => num(r.v) > 0), tot = rows.reduce((t, r) => t + num(r.v), 0);
      const top = rows.slice().sort((a, b) => num(b.v) - num(a.v));
      return geoHtml(c, true) + (top.length ? '<p class="aw-lead">« ' + esc(top[0].zone) + ' » représente <b>' + fr(num(top[0].v) / tot * 100, 0) + ' %</b> du chiffre d\'affaires' + (top[1] ? ', devant « ' + esc(top[1].zone) + ' » (' + fr(num(top[1].v) / tot * 100, 0) + ' %)' : '') + '.</p>' : '');
    }
    case 'profil': return profilHtml(c, true);
    case 'these': return theseHtml(c, true);
    case 'thesecmp': return theseCmpHtml(c, true);
    case 'concurrent': return concHtml(c, true);
    case 'vchain': return vcHtml(c, true);
    case 'source': return srcHtml(c, true, v);
    case 'image': return '<div class="aw-big-imgs">' + (c.imgs || []).map(im => '<figure><img src="' + esc(mediaUrl(im.f)) + '" alt="">' + (im.leg ? '<figcaption>' + esc(im.leg) + '</figcaption>' : '') + '</figure>').join('') + '</div>' + (plain(c.html) ? '<div class="aw-text xl">' + clean(c.html) + '</div>' : '');
    case 'citation': return '<div class="aw-quote-mark xl">«</div><div class="aw-quote xl">' + clean(c.html) + '</div><div class="aw-quote-l">' + esc(c.titre || '') + (c.date ? ' · ' + frDate(c.date) : '') + '</div>';
    case 'valorisation': return valoHtml(c, true);
    case 'risque': return riskHtml(c, true);
    case 'marche': return marcheHtml(c, true);
    case 'acquisition': return acqHtml(c, true);
    case 'chronologie': return chronoHtml(c, true);
    case 'decision': return decisionHtml(c, true);
    case 'score': return scoreHtml(c, true);
    case 'ecran': { const x = scrCtx(c); return scrBox(c, 'big') + (x && x.model.items.length ? '<div class="aw-tscroll"><table class="aw-table big"><thead><tr><th style="text-align:left">Donnée</th><th>Valeur</th><th style="text-align:left">Origine</th></tr></thead><tbody>' + x.model.items.map(it => '<tr><td class="lb">' + esc(it.item.libelle) + '</td><td>' + esc(PQ().fmtItem(it.item)) + '</td><td class="lb">' + pastille(it.item, it.kind) + '</td></tr>').join('') + '</tbody></table></div>' : '') + (x && x.m.image_voulue ? '<p class="aw-note">Image voulue : ' + esc(x.m.image_voulue) + '</p>' : ''); }
    default: return (c.date ? '<span class="aw-date">' + frDate(c.date) + '</span>' : '') + '<div class="aw-text xl">' + clean(c.html) + '</div>' + (c.source ? '<p class="aw-note">Source : ' + esc(c.source) + '</p>' : '') + '<div class="aw-big-imgs">' + (c.imgs || []).map(im => '<figure><img src="' + esc(mediaUrl(im.f)) + '" alt=""></figure>').join('') + '</div>';
  }
}
function bigOrder(cid){ const v = ver(), s = secOf(v, cid); return s ? s.cards.filter(id => v.cards[id]) : [cid]; }
function openBig(cid, fromEl){
  const v = ver(), c = v.cards[cid]; if (!c) return;
  closeMenu();
  ui.big = cid;
  let ov = $('awBig');
  const fresh = !ov;
  if (fresh){ ov = document.createElement('div'); ov.id = 'awBig'; ov.className = 'aw-big'; document.body.appendChild(ov); cmpWire(ov, () => ver().cards[ui.big], c => { refreshCard(c); openBig(c.id); }); }
  destroyCharts(bigCharts);
  const t = TYPES[c.type], sec = secOf(v, cid), order = bigOrder(cid), i = order.indexOf(cid);
  ov.innerHTML = '<div class="aw-big-bg" data-big-close></div>' + (order.length > 1 ? '<button type="button" class="aw-big-nav l" data-big-go="-1" aria-label="Carte précédente">' + ICO.left + '</button><button type="button" class="aw-big-nav r" data-big-go="1" aria-label="Carte suivante">' + ICO.right + '</button>' : '') +
    '<div class="aw-big-p t-' + c.type + '"><div class="aw-big-h"><div><div class="aw-tl"><span class="aw-dot" style="background:' + t.c + '"></span>' + esc((sec ? sec.titre + ' · ' : '') + t.l) + '</div><h2>' + esc(cardTitle(c) || t.l) + '</h2></div><span style="flex:1"></span>' +
    (isRo() ? '' : '<button type="button" class="at-btn sm" data-big-edit>Modifier</button>') + '<span class="aw-big-i">' + (i + 1) + ' / ' + order.length + '</span><button type="button" class="aw-kb lg" data-big-close aria-label="Réduire">' + ICO.shrink + '</button></div><div class="aw-big-b">' + bigBody(c) + '</div></div>';
  const p = ov.querySelector('.aw-big-p');
  if (fresh){
    const r = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : null;
    if (r && r.width){ p.style.transformOrigin = '0 0'; const pr = p.getBoundingClientRect(); p.style.transform = 'translate(' + (r.left - pr.left) + 'px,' + (r.top - pr.top) + 'px) scale(' + (r.width / pr.width) + ',' + (r.height / pr.height) + ')'; p.style.opacity = '0.4'; ov._from = r; }
    p.getBoundingClientRect();
    requestAnimationFrame(() => { ov.classList.add('on'); p.style.transform = ''; p.style.opacity = ''; });
  } else ov.classList.add('on');
  fitScreens(p);
  setTimeout(() => { drawCharts(p, bigCharts, true); drawGeos(p); fitScreens(p); }, fresh ? 380 : 0);
  ov.onclick = e => {
    if (e.target.closest('[data-big-close]')) return closeBig();
    const g = e.target.closest('[data-big-go]'); if (g){ const o = bigOrder(ui.big), j = (o.indexOf(ui.big) + Number(g.dataset.bigGo) + o.length) % o.length; openBig(o[j]); return; }
    if (e.target.closest('[data-big-edit]')){ const id = ui.big; closeBig(); ui.edit = id; renderEditor(); return; }
    const op = e.target.closest('[data-open]'); if (op){ closeBig(); openDoc(op.dataset.open); return; }
    const yo = e.target.closest('[data-yoy]'); if (yo){ const c = ver().cards[ui.big]; if (c){ c.yoy = !c.yoy; if (!isRo()) touch(); refreshCard(c); openBig(c.id); } return; }
    const mv = e.target.closest('[data-mcview]'); if (mv){ const c = ver().cards[ui.big]; if (c){ c.view = mv.dataset.mcview; if (!isRo()) touch(); refreshCard(c); openBig(c.id); } return; }
    const mr = e.target.closest('[data-mcref]'); if (mr){ const c = ver().cards[ui.big]; if (c) mcFetch(c, true); return; }
    const vv = e.target.closest('[data-vc-view]'); if (vv){ const c = ver().cards[ui.big]; if (c){ c.bigView = vv.dataset.vcView; if (!isRo()) touch(); openBig(c.id); } return; }
    const vk = e.target.closest('[data-vc-conc]'); if (vk && !isRo()){ const c = ver().cards[ui.big]; if (c) vcConcCards(c, +vk.dataset.vcConc); return; }
    const yb = e.target.closest('[data-years]'); if (yb){ const c = ver().cards[ui.big]; if (c){ c.years = Number(yb.dataset.years); if (!isRo()) touch(); refreshCard(c); openBig(c.id); } return; }
    const rg = e.target.closest('[data-range]'); if (rg){ const c = ver().cards[ui.big]; if (c){ c.range = rg.dataset.range; if (!isRo()) touch(); refreshCard(c); openBig(c.id); } }
  };
}
function closeBig(){
  const ov = $('awBig'); if (!ov) return;
  ui.big = null; ov.classList.remove('on');
  const p = ov.querySelector('.aw-big-p'), r = ov._from;
  if (p && r){ const pr = p.getBoundingClientRect(); p.style.transformOrigin = '0 0'; p.style.transform = 'translate(' + (r.left - pr.left) + 'px,' + (r.top - pr.top) + 'px) scale(' + (r.width / pr.width) + ',' + (r.height / pr.height) + ')'; p.style.opacity = '0'; }
  setTimeout(() => { destroyCharts(bigCharts); ov.remove(); }, 320);
}

/* ====================== ÉDITION (panneau à droite) ====================== */
const companyOptions = () => typeof companies === 'undefined' ? '' : Object.keys(companies).slice(0, 4000).map(n => '<option value="' + esc(typeof fmpDisplayName === 'function' ? fmpDisplayName(n) : n) + '">').join('');
function bindOptions(d, cur, allowNone){
  const facts = Object.values(d.facts || {});
  return (allowNone ? '<option value="">Saisie à la main</option>' : '') + '<optgroup label="TradingView (onglet Analyse)">' + Object.keys(TVF).map(k => '<option value="tv:' + k + '"' + (cur === 'tv:' + k ? ' selected' : '') + '>' + esc(TVF[k].l) + '</option>').join('') + '</optgroup>' +
    (facts.length ? '<optgroup label="Données du dossier">' + facts.map(f => '<option value="f:' + f.id + '"' + (cur === 'f:' + f.id ? ' selected' : '') + '>' + esc(f.label || 'Sans nom') + '</option>').join('') + '</optgroup>' : '');
}
const RT = '<div class="at-rt"><button type="button" data-cmd="bold" title="Gras"><b>G</b></button><button type="button" data-cmd="italic" title="Italique"><i>I</i></button><button type="button" data-cmd="underline" title="Souligné"><u>S</u></button><button type="button" data-cmd="hilite" title="Surligner">🖍</button><button type="button" data-cmd="h2" title="Titre">T</button><button type="button" data-cmd="insertUnorderedList" title="Liste">•</button><button type="button" data-cmd="removeFormat" title="Retirer la mise en forme">⌫</button></div>';
function editorFields(c, d, v){
  const val = x => x == null ? '' : esc(String(x).replace('.', ','));
  const srcs = Object.values(v.cards).filter(x => x.type === 'source' && x.id !== c.id);
  const common = '<label>Titre (facultatif)<input class="at-in" data-f="titre" value="' + esc(c.titre || '') + '" placeholder="Aucun titre"></label>';
  const srcSel = srcs.length ? '<label>Source utilisée<select class="at-sel" data-f="srcId"><option value="">—</option>' + srcs.map(s => '<option value="' + s.id + '"' + (c.srcId === s.id ? ' selected' : '') + '>' + esc(s.titre || 'Source') + '</option>').join('') + '</select></label>' : '';
  const dateF = '<label>Date (facultatif)<input type="date" class="at-in" data-f="date" value="' + esc(c.date || '') + '"></label>';
  const rich = ph => RT + '<div class="aw-rich" contenteditable="true" data-rich data-ph="' + esc(ph) + '">' + clean(c.html) + '</div>';
  const imgs = '<div class="aw-ed-imgs">' + (c.imgs || []).map((im, k) => '<div class="aw-ed-img"><img src="' + esc(mediaUrl(im.f)) + '" alt=""><input class="at-in" data-leg="' + k + '" value="' + esc(im.leg || '') + '" placeholder="Légende"><button type="button" class="at-x" data-rmimg="' + k + '" title="Retirer (le fichier est gardé)">✕</button></div>').join('') + '<div class="aw-ed-row"><button type="button" class="at-btn sm" data-addimg>＋ Fichier (ou Ctrl+V)</button></div><div class="aw-ed-row"><input class="at-in" data-imgurl placeholder="ou colle l\'adresse d\'une image internet (https://…)"><button type="button" class="at-btn sm" data-addurl>Ajouter</button></div></div>';
  switch (c.type){
    case 'ecran': { const x = scrCtx(c); return '<p class="at-faint">Écran du récit importé. Le texte et les chiffres viennent du paquet de ChatGPT (un nouvel import les met à jour) ; ici, tu choisis l\'image.</p>' + (x ? '<b class="aw-ed-h">' + esc(x.m.phrase) + '</b>' + (x.m.image_voulue ? '<p class="at-faint">Image voulue : ' + esc(x.m.image_voulue) + '</p>' : '') : '') + '<b class="aw-ed-h">Image de l\'écran (la première est utilisée)</b>' + imgs; }
    case 'texte': return common + dateF + rich('Écris ici… (Ctrl+V pour coller une image)') + imgs + srcSel + '<label>Source (texte libre)<input class="at-in" data-f="source" value="' + esc(c.source || '') + '"></label>';
    case 'image': return common + dateF + imgs + rich('Description (facultatif)') + srcSel;
    case 'citation': return '<label>Étiquette<input class="at-in" data-f="titre" value="' + esc(c.titre || '') + '" placeholder="ex. Thèse d\'investissement"></label>' + dateF + rich('Ta phrase clé…');
    case 'kpi': return '<label>Donnée affichée<select class="at-sel" data-f="bind">' + bindOptions(d, c.bind || '', true) + '</select></label>' +
      (c.bind ? '<p class="at-faint">Le chiffre, la comparaison avec l\'année précédente et le mini-historique se mettent à jour tout seuls.</p>' :
        '<label>Libellé<input class="at-in" data-f="label" value="' + esc(c.label || '') + '"></label><div class="at-row2"><label>Valeur<input class="at-in" data-f="value" data-num value="' + val(c.value) + '"></label><label>Unité<input class="at-in" data-f="unit" value="' + esc(c.unit || '') + '" placeholder="%, x, €, Md€…"></label></div><div class="at-row2"><label>Valeur précédente<input class="at-in" data-f="prev" data-num value="' + val(c.prev) + '"></label><label>Période<input class="at-in" data-f="period" value="' + esc(c.period || '') + '" placeholder="2025"></label></div><label>Source<input class="at-in" data-f="source" value="' + esc(c.source || '') + '"></label><p class="at-faint">Astuce : saisis plutôt la donnée dans « 📊 Données » du dossier, puis choisis-la ici : elle pourra servir à plusieurs cartes.</p>') +
      '<label>Note<input class="at-in" data-f="note" value="' + esc(c.note || '') + '"></label>';
    case 'donut': return common + '<label>Unité<input class="at-in" data-f="unit" value="' + esc(c.unit || '') + '" placeholder="Md€, %…"></label><div class="aw-ed-rows">' +
      (c.rows || []).map((r, k) => '<div class="aw-ed-row"><select class="aw-colsel" data-row-color="' + k + '" style="background:' + (r.color || SERIES_COLORS[k % SERIES_COLORS.length]) + '">' + SERIES_COLORS.map(col => '<option value="' + col + '" style="background:' + col + '"' + ((r.color || SERIES_COLORS[k % SERIES_COLORS.length]) === col ? ' selected' : '') + '></option>').join('') + '</select><input class="at-in" data-row-label="' + k + '" value="' + esc(r.label || '') + '" placeholder="Catégorie"><input class="at-in num" data-row-v="' + k + '" value="' + val(r.v) + '" placeholder="Montant"><button type="button" class="at-x" data-row-del="' + k + '">✕</button></div>').join('') +
      '<button type="button" class="at-btn sm" data-row-add>＋ Catégorie</button></div>' + srcSel;
    case 'barres': case 'courbes': {
      const tv = c.mode === 'tv', yoyCk = '<label class="aw-ed-check"><input type="checkbox" data-yoyck' + (c.yoy ? ' checked' : '') + '> Afficher l\'évolution en % d\'une année à l\'autre</label>';
      return common + '<div class="at-seg big"><button type="button" class="' + (tv ? 'on' : '') + '" data-mode="tv">TradingView</button><button type="button" class="' + (tv ? '' : 'on') + '" data-mode="manuel">Saisie à la main</button></div>' +
        (tv ? '<div class="aw-ed-checks">' + Object.keys(TVF).filter(k => k !== 'croissanceCA' || true).map(k => '<label><input type="checkbox" data-key="' + k + '"' + ((c.keys || []).includes(k) ? ' checked' : '') + '> ' + esc(TVF[k].l) + '</label>').join('') + '</div><label>Années affichées<select class="at-sel" data-f="years">' + [5, 10, 15, 20, 99].map(n => '<option value="' + n + '"' + ((c.years || 10) === n ? ' selected' : '') + '>' + (n === 99 ? "Tout l'historique" : n + ' ans') + '</option>').join('') + '</select></label>' + yoyCk
          : yoyCk + '<label>Années ou périodes (séparées par des virgules)<input class="at-in" data-labels value="' + esc((c.labels || []).join(', ')) + '"></label><label>Unité<input class="at-in" data-f="unit" value="' + esc(c.unit || '') + '"></label><div class="aw-ed-rows">' +
            (c.series || []).map((s, k) => '<div class="aw-ed-series"><div class="aw-ed-row"><select class="aw-colsel" data-ser-color="' + k + '" style="background:' + (s.color || SERIES_COLORS[k]) + '">' + SERIES_COLORS.map(col => '<option value="' + col + '" style="background:' + col + '"' + ((s.color || SERIES_COLORS[k]) === col ? ' selected' : '') + '></option>').join('') + '</select><input class="at-in" data-ser-name="' + k + '" value="' + esc(s.name || '') + '" placeholder="Nom de la série"><button type="button" class="at-x" data-ser-del="' + k + '">✕</button></div><input class="at-in" data-ser-values="' + k + '" value="' + esc((s.values || []).map(x => x == null ? '' : String(x).replace('.', ',')).join('; ')) + '" placeholder="Valeurs séparées par ; (ex. 6,1; 6,4; 6,9)"></div>').join('') +
            '<button type="button" class="at-btn sm" data-ser-add>＋ Série</button></div>') + srcSel;
    }
    case 'comparatif': {
      const cols = compCols(c), cus = c.custom || [];
      return common + '<p class="at-faint">Les entreprises sont en lignes, les ratios en colonnes. Remplis les cases directement dans le tableau (ou colle un tableau entier dans une case).</p>' +
        '<div class="aw-ed-rows"><b class="aw-ed-h">Entreprises</b>' + (c.cols || []).map((n, k) => '<div class="aw-ed-row"><input class="at-in" list="awCos" data-col="' + k + '" value="' + esc(n === '@self' ? cols[k] + ' (ce dossier)' : n) + '"' + (n === '@self' ? ' disabled' : '') + '><button type="button" class="at-x" data-col-del="' + k + '">✕</button></div>').join('') + '<button type="button" class="at-btn sm" data-col-add>＋ Entreprise</button><datalist id="awCos">' + companyOptions() + '</datalist></div>' +
        '<label class="aw-ed-check"><input type="checkbox" data-withconc' + (c.withConc !== false ? ' checked' : '') + '> Ajouter tout seul les cartes « Entreprise » du dossier</label>' +
        '<b class="aw-ed-h">Ratios (colonnes, dans l\'ordre où tu les coches)</b><div class="aw-ed-checks">' + Object.keys(TVF).map(k => '<label><input type="checkbox" data-metric="' + k + '"' + ((c.metrics || []).includes(k) ? ' checked' : '') + '> ' + esc(TVF[k].l) + '</label>').join('') + '</div>' +
        '<b class="aw-ed-h">Ratios libres</b><div class="aw-ed-rows">' + cus.map((m, k) => '<div class="aw-ed-row"><input class="at-in" data-cus-l="' + k + '" value="' + esc(m.l || '') + '" placeholder="ex. ROE, Marge EBITDA, Dette / EBITDA"><select class="at-sel" data-cus-u="' + k + '">' + [['', 'nombre'], ['%', '%'], ['x', 'x (multiple)'], ['cur', 'devise / action'], ['Mcur', 'millions']].map(o => '<option value="' + o[0] + '"' + ((m.u || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><select class="at-sel" data-cus-d="' + k + '">' + [['high', 'plus haut = mieux'], ['low', 'plus bas = mieux'], ['', 'neutre']].map(o => '<option value="' + o[0] + '"' + ((m.dir || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><button type="button" class="at-x" data-cus-del="' + k + '">✕</button></div>').join('') + '<button type="button" class="at-btn sm" data-cus-add>＋ Ratio libre</button></div>' +
        cmpEditorValues(c, cols) +
        '<label class="aw-ed-check"><input type="checkbox" data-cmpauto' + (c.auto ? ' checked' : '') + '> Proposer les chiffres TradingView dans les cases vides (en gris, à vérifier)</label>' +
        (c.auto ? '<label>Période des chiffres proposés<select class="at-sel" data-f="period"><option value="ttm"' + (c.period !== 'fy' ? ' selected' : '') + '>12 derniers mois</option><option value="fy"' + (c.period === 'fy' ? ' selected' : '') + '>Dernier exercice annuel</option></select></label>' : '');
    }
    case 'vchain': {
      const lines = s => (s.cos || []).map(co => co.nom + ' | ' + (co.sym || (co.nc ? '-' : '')) + (co.role ? ' | ' + co.role : '')).join('\n');
      return common + '<b class="aw-ed-h">Importer une chaîne prête</b><div class="aw-vc-imp">' + vcSources().map(x => '<button type="button" class="at-btn sm" data-vc-imp="' + esc(x.key) + '">' + esc(x.l) + '</button>').join('') + '</div>' +
        '<p class="at-faint">Si cette carte est déjà remplie, la chaîne importée arrive dans une NOUVELLE carte : rien n\'est remplacé.</p>' +
        '<label>Nom de la chaîne<input class="at-in" data-f="cname" value="' + esc(c.cname || '') + '"></label><label>Entreprise mise en avant (anneau or)<input class="at-in" data-f="focus" value="' + esc(c.focus || '') + '" placeholder="' + esc(d.nom || d.titre || '') + '"></label>' +
        '<b class="aw-ed-h">Maillons</b><div class="aw-ed-rows">' + (c.steps || []).map((s, k) => '<div class="aw-ed-series"><div class="aw-ed-row"><input class="at-in" data-vc-t="' + k + '" value="' + esc(s.titre || '') + '" placeholder="Maillon"><button type="button" class="at-x" data-vc-del="' + k + '" title="Retirer ce maillon">✕</button></div>' +
          '<input class="at-in" data-vc-note="' + k + '" value="' + esc(s.note || '') + '" placeholder="Note (facultatif)"><textarea class="at-in" rows="4" data-vc-cos="' + k + '" placeholder="Une société par ligne : Nom | symbole TradingView | rôle">' + esc(lines(s)) + '</textarea></div>').join('') +
        '<button type="button" class="at-btn sm" data-vc-add>＋ Maillon</button></div><p class="at-faint">Symbole « - » = société non cotée. Sans symbole, il est cherché sur TradingView par le nom ; les logos viennent tout seuls. Dans la vue agrandie, « ＋ Cartes Entreprise » ajoute les sociétés d\'un maillon dans la section Concurrence.</p>';
    }
    case 'concurrent': return '<label>Entreprise<input class="at-in" list="awCos" data-f="nom" value="' + esc(c.nom || '') + '"><datalist id="awCos">' + companyOptions() + '</datalist></label>' +
      '<div class="at-row2"><label>Pays<input class="at-in" data-f="pays" value="' + esc(c.pays || '') + '"></label><label>Rôle<input class="at-in" data-f="role" value="' + esc(c.role || '') + '" placeholder="Concurrent direct, client…"></label></div>' +
      '<label>Étiquettes (séparées par des virgules)<input class="at-in" data-f="tags" value="' + esc(c.tags || '') + '"></label><label>Forces<textarea class="at-in" rows="3" data-f="forces">' + esc(c.forces || '') + '</textarea></label><label>Faiblesses<textarea class="at-in" rows="3" data-f="faiblesses">' + esc(c.faiblesses || '') + '</textarea></label>' +
      '<label>Son dossier dans l\'Atelier<select class="at-sel" data-f="docId"><option value="">— (trouvé par son nom s\'il existe)</option>' + Object.values(D.docs).filter(x => x.type === 'entreprise' && x.id !== d.id).map(x => '<option value="' + x.id + '"' + (c.docId === x.id ? ' selected' : '') + '>' + esc(x.titre) + '</option>').join('') + '</select></label>' +
      '<b class="aw-ed-h">Image (usine, produit, siège…)</b>' + imgs + '<label>Logo (adresse d\'image, facultatif)<input class="at-in" data-f="logo" value="' + esc(c.logo || '') + '"></label><p class="at-faint">Le logo et les chiffres (12 derniers mois) viennent tout seuls de TradingView.</p>' +
      '<b class="aw-ed-h">Corriger un chiffre (vide = TradingView)</b><div class="aw-ed-grid">' + CONC_KEYS.map(k => { const auto = concVal(Object.assign({}, c, { over: {} }), k), ov = c.over && c.over[k];
        return '<label>' + esc(TVF[k].l) + (TVF[k].u === '%' ? ' (%)' : TVF[k].u === 'x' ? ' (x)' : '') + '<input class="at-in num" data-cover="' + k + '" value="' + (ov != null && ov !== '' ? esc(String(ov).replace('.', ',')) : '') + '" placeholder="' + (auto == null ? '—' : esc(fr(auto, TVF[k].d))) + '"></label>'; }).join('') + '</div>';
    case 'multicours': {
      const cols = compCols(c);
      return common + '<div class="aw-ed-rows"><b class="aw-ed-h">Entreprises superposées</b>' + (c.cols || []).map((n, k) => '<div class="aw-ed-row"><input class="at-in" list="awCos" data-col="' + k + '" value="' + esc(n === '@self' ? cols[k] + ' (ce dossier)' : n) + '"' + (n === '@self' ? ' disabled' : '') + '><button type="button" class="at-x" data-col-del="' + k + '">✕</button></div>').join('') + '<button type="button" class="at-btn sm" data-col-add>＋ Entreprise</button><datalist id="awCos">' + companyOptions() + '</datalist></div>' +
        '<label class="aw-ed-check"><input type="checkbox" data-withconc' + (c.withConc === true ? ' checked' : '') + '> Ajouter aussi toutes les cartes « Entreprise » du dossier</label>' +
        '<label>Période<select class="at-sel" data-f="range">' + MC_RANGES.map(r => '<option value="' + r[0] + '"' + ((c.range || '1a') === r[0] ? ' selected' : '') + '>' + r[2] + '</option>').join('') + '</select></label>' +
        '<p class="at-faint">Les cours viennent de TradingView et restent figés dans la carte ; « ↻ » sur la carte pour les relire (une entreprise ajoutée ici est relue toute seule).</p>';
    }
    case 'bourse': return common + '<label>Période affichée<select class="at-sel" data-f="range">' + RANGES.map(r => '<option value="' + r[0] + '"' + ((c.range || '5a') === r[0] ? ' selected' : '') + '>' + r[2] + '</option>').join('') + '</select></label><p class="at-faint">Le cours vient de TradingView et reste figé à la date du relevé du dossier (« ↻ Actualiser » en haut pour le relire).</p>';
    case 'overlay': return common + '<label class="aw-ed-check"><input type="checkbox" data-ovprice' + (c.price !== false ? ' checked' : '') + '> Afficher le cours</label><label class="aw-ed-check"><input type="checkbox" data-ovnorm' + (c.norm ? ' checked' : '') + '> Tout en base 100 (comparer les croissances)</label>' +
      '<b class="aw-ed-h">Chiffres superposés (historique TradingView, fin d\'exercice)</b><div class="aw-ed-checks">' + OV_KEYS.map(k => '<label><input type="checkbox" data-key="' + k + '"' + ((c.keys || ['fcfParAction', 'dividende']).includes(k) ? ' checked' : '') + '> ' + esc(TVF[k].l) + '</label>').join('') + '</div>' +
      '<label>Période<select class="at-sel" data-f="range">' + RANGES.map(r => '<option value="' + r[0] + '"' + ((c.range || '10a') === r[0] ? ' selected' : '') + '>' + r[2] + '</option>').join('') + '</select></label>';
    case 'geo': return common + '<label>Unité<input class="at-in" data-f="unit" value="' + esc(c.unit || '') + '" placeholder="Md€, M$, %…"></label><div class="aw-ed-rows"><b class="aw-ed-h">Pays ou régions, comme dans le rapport annuel</b>' +
      (c.rows || []).map((r, k) => '<div class="aw-ed-row"><input class="at-in" list="awZones" data-geo-zone="' + k + '" value="' + esc(r.zone || '') + '" placeholder="ex. France, Europe, Asie-Pacifique"><input class="at-in num" data-geo-v="' + k + '" value="' + val(r.v) + '" placeholder="Montant"><button type="button" class="at-x" data-geo-del="' + k + '">✕</button></div>').join('') +
      '<button type="button" class="at-btn sm" data-geo-add>＋ Pays ou région</button><datalist id="awZones">' + Object.keys(ZONES).map(z => '<option value="' + esc(z) + '">').join('') + (MONDE ? MONDE.c.map(x => '<option value="' + esc(x.n) + '">').join('') : '') + '</datalist></div>' +
      '<p class="at-faint">Un pays nommé garde sa couleur ; une région colore tous ses pays qui ne sont pas déjà nommés ; « Reste du monde » colore tout le reste.</p>' + srcSel;
    case 'profil': return '<label>Nom<input class="at-in" data-f="nom" value="' + esc(c.nom || '') + '"></label><div class="at-row2"><label>Poste<input class="at-in" data-f="poste" value="' + esc(c.poste || '') + '" placeholder="PDG, directeur financier…"></label><label>En poste depuis<input class="at-in" data-f="depuis" value="' + esc(c.depuis || '') + '" placeholder="2019"></label></div>' +
      '<b class="aw-ed-h">Photo</b>' + imgs + '<div class="at-row2"><label>Actions détenues<input class="at-in" data-f="detention" value="' + esc(c.detention || '') + '" placeholder="ex. 1,2 % du capital"></label><label>Rémunération<input class="at-in" data-f="remu" value="' + esc(c.remu || '') + '" placeholder="ex. 3,4 M€ / an"></label></div>' +
      '<label>Parcours<textarea class="at-in" rows="5" data-f="parcours">' + esc(c.parcours || '') + '</textarea></label>';
    case 'these': return '<div class="at-seg big"><button type="button" class="' + (c.phase !== 'finale' ? 'on' : '') + '" data-phase="depart">Thèse de départ</button><button type="button" class="' + (c.phase === 'finale' ? 'on' : '') + '" data-phase="finale">Thèse finale</button></div>' + dateF +
      THESE_Q.map((q, i) => '<label>' + (i + 1) + '. ' + esc(q) + '<textarea class="at-in" rows="3" data-ans="' + i + '">' + esc((c.answers || [])[i] || '') + '</textarea></label>').join('');
    case 'thesecmp': return '<p class="at-faint">Les réponses viennent des cartes « Thèse » de départ et finale du dossier. Donne ici ton verdict pour chaque question.</p>' +
      THESE_Q.map((q, i) => '<label>' + (i + 1) + '. ' + esc(THESE_SHORT[i]) + '<select class="at-sel" data-verdict="' + i + '"><option value="">—</option>' + Object.keys(VERDICTS).map(k => '<option value="' + k + '"' + ((c.verdicts || {})[i] === k ? ' selected' : '') + '>' + VERDICTS[k][0] + '</option>').join('') + '</select></label>').join('');
    case 'source': return common + '<label>Type<select class="at-sel" data-f="kind">' + [['pdf', 'PDF'], ['web', 'Site web'], ['article', 'Article'], ['video', 'Vidéo']].map(([k, l]) => '<option value="' + k + '"' + (c.kind === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
      '<label>Lien (facultatif)<input class="at-in" data-f="url" value="' + esc(c.url || '') + '" placeholder="https://…"></label><div class="aw-ed-row"><button type="button" class="at-btn sm" data-addfile>' + (c.file ? 'Remplacer le fichier' : '＋ Joindre un PDF ou une image') + '</button>' + (c.file ? '<span class="at-faint">' + esc(c.file) + '</span>' : '') + '</div>' +
      '<div class="at-row2"><label>Pages<input class="at-in" data-f="pages" value="' + esc(c.pages || '') + '"></label>' + dateF + '</div><label>Mes notes<textarea class="at-in" rows="4" data-f="note">' + esc(c.note || '') + '</textarea></label>';
  }
  return common;
}
function renderEditor(){
  const host = $('awEditHost'); if (!host) return;
  if (ui.edit && !MONDE && ver() && ver().cards[ui.edit] && ver().cards[ui.edit].type === 'geo') loadMonde().then(() => { if (ui.edit) renderEditor(); });
  const v = ver(), c = ui.edit && v ? v.cards[ui.edit] : null;
  if (!c || isRo()){ host.innerHTML = ''; ui.edit = null; return; }
  const d = doc(), t = TYPES[c.type];
  host.innerHTML = '<aside class="aw-ed"><div class="aw-ed-top"><span class="aw-tl"><span class="aw-dot" style="background:' + t.c + '"></span>Modifier · ' + esc(t.l) + '</span><span style="flex:1"></span><button type="button" class="aw-kb" data-ed-close aria-label="Fermer">' + ICO.close + '</button></div>' +
    '<div class="aw-ed-body">' + editorFields(c, d, v) + '</div><div class="aw-ed-foot"><span class="at-faint">Enregistré automatiquement</span><button type="button" class="at-btn" data-ed-close>Fermer</button></div></aside>';
  wireEditor(host.firstElementChild, c);
}
function refreshCard(c){
  const el = document.querySelector('#awBody [data-cid="' + c.id + '"]');
  if (!el){ if (ui.view === 'tour') renderBody(); return; }
  charts.filter(ch => el.contains(ch.canvas)).forEach(ch => { ch.destroy(); charts.splice(charts.indexOf(ch), 1); });
  const tmp = document.createElement('div'); tmp.innerHTML = cardHtml(c); const n = tmp.firstElementChild; el.replaceWith(n);
  drawCharts(n, charts, false);
  drawGeos(n);
  fitScreens(n);
}
function wireEditor(p, c){
  const v = ver();
  const changed = (rerenderEditor) => { touch(); clearTimeout(editTimer); editTimer = setTimeout(() => refreshCard(c), 150); if (rerenderEditor) renderEditor(); };
  p.addEventListener('input', e => {
    const t = e.target, ds = t.dataset;
    if (ds.f){ c[ds.f] = ds.num !== undefined ? num(t.value) : t.value; if (ds.f === 'nom' && c.type === 'concurrent') captureOne(t.value); changed(false); }
    else if (ds.rich !== undefined){ c.html = clean(t.innerHTML); changed(false); }
    else if (ds.leg !== undefined){ c.imgs[+ds.leg].leg = t.value; changed(false); }
    else if (ds.rowLabel !== undefined){ c.rows[+ds.rowLabel].label = t.value; changed(false); }
    else if (ds.rowV !== undefined){ c.rows[+ds.rowV].v = num(t.value); changed(false); }
    else if (ds.labels !== undefined){ c.labels = t.value.split(',').map(x => x.trim()).filter(Boolean); changed(false); }
    else if (ds.serName !== undefined){ c.series[+ds.serName].name = t.value; changed(false); }
    else if (ds.serValues !== undefined){ c.series[+ds.serValues].values = t.value.split(';').map(x => num(x)); changed(false); }
    else if (ds.col !== undefined){ c.cols[+ds.col] = t.value.trim(); changed(false); }
    else if (ds.ans !== undefined){ c.answers = c.answers || []; c.answers[+ds.ans] = t.value; changed(false); }
    else if (ds.geoZone !== undefined){ c.rows[+ds.geoZone].zone = t.value; changed(false); }
    else if (ds.geoV !== undefined){ c.rows[+ds.geoV].v = num(t.value); changed(false); }
    else if (ds.cover !== undefined){ c.over = c.over || {}; c.over[ds.cover] = t.value.trim() === '' ? null : num(t.value); changed(false); }
    else if (ds.vcT !== undefined){ c.steps[+ds.vcT].titre = t.value; changed(false); }
    else if (ds.vcNote !== undefined){ c.steps[+ds.vcNote].note = t.value; changed(false); }
    else if (ds.vcCos !== undefined){ const st = c.steps[+ds.vcCos], old = st.cos || [];
      st.cos = t.value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0]).map(a => { const raw = a[1] || '', nc = raw === '-', sym = nc ? '' : raw.toUpperCase(), o = old.find(x => norm(x.nom) === norm(a[0]) && (x.sym || '') === sym && !!x.nc === nc);
        return Object.assign({}, o || {}, { nom: a[0], sym, nc: nc || undefined, role: a.slice(2).join(' | ') }); });
      changed(false); clearTimeout(vcTimer); vcTimer = setTimeout(() => vcResolveLogos(c), 1500); }
    else if (ds.cusL !== undefined){ c.custom[+ds.cusL].l = t.value; changed(false); }
    else if (ds.cmpv !== undefined){ const [k, n] = ds.cmpv.split('|'); if (cmpSet(c, k, n, t.value)) changed(false); }
    else if (ds.over !== undefined){ const [k, i] = ds.over.split('|'); c.over = c.over || {}; c.over[k] = c.over[k] || []; c.over[k][+i] = t.value.trim() === '' ? null : num(t.value); changed(false); }
  });
  p.addEventListener('change', e => {
    const t = e.target, ds = t.dataset;
    if (ds.verdict !== undefined){ c.verdicts = c.verdicts || {}; c.verdicts[ds.verdict] = t.value; changed(false); return; }
    if (ds.f === 'bind' || ds.f === 'years' || ds.f === 'srcId' || ds.f === 'kind' || ds.f === 'docId' || ds.f === 'range' || ds.f === 'period'){ c[ds.f] = ds.f === 'years' ? Number(t.value) : t.value; changed(ds.f === 'bind'); }
    else if (ds.key !== undefined){ c.keys = c.keys || (c.type === 'overlay' ? ['fcfParAction', 'dividende'] : []); if (t.checked && !c.keys.includes(ds.key)) c.keys.push(ds.key); if (!t.checked) c.keys = c.keys.filter(k => k !== ds.key); changed(false); }
    else if (ds.metric !== undefined){ c.metrics = c.metrics || []; if (t.checked && !c.metrics.includes(ds.metric)) c.metrics.push(ds.metric); if (!t.checked) c.metrics = c.metrics.filter(k => k !== ds.metric); changed(true); }
    else if (ds.withconc !== undefined){ c.withConc = t.checked; changed(true); }
    else if (ds.cmpauto !== undefined){ c.auto = t.checked; changed(true); }
    else if (ds.cusU !== undefined){ c.custom[+ds.cusU].u = t.value; changed(false); }
    else if (ds.cusD !== undefined){ c.custom[+ds.cusD].dir = t.value; changed(false); }
    else if (ds.ovprice !== undefined){ c.price = t.checked; changed(false); }
    else if (ds.ovnorm !== undefined){ c.norm = t.checked; changed(false); }
    else if (ds.yoyck !== undefined){ c.yoy = t.checked; changed(false); }
    else if (ds.rowColor !== undefined){ c.rows[+ds.rowColor].color = t.value; t.style.background = t.value; changed(false); }
    else if (ds.serColor !== undefined){ c.series[+ds.serColor].color = t.value; t.style.background = t.value; changed(false); }
  });
  p.querySelectorAll('.at-rt button').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
  p.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const ds = b.dataset;
    if (ds.edClose !== undefined){ ui.edit = null; renderEditor(); return; }
    if (ds.cmd){ const k = ds.cmd; if (k === 'hilite') document.execCommand('hiliteColor', false, 'rgba(240,200,119,0.45)'); else if (k === 'h2') document.execCommand('formatBlock', false, document.queryCommandValue('formatBlock').toLowerCase() === 'h2' ? 'div' : 'h2'); else document.execCommand(k, false, null); const r = p.querySelector('[data-rich]'); if (r){ c.html = clean(r.innerHTML); changed(false); } return; }
    if (ds.mode){ c.mode = ds.mode; if (c.mode === 'manuel' && !c.series){ const s = seriesData(Object.assign({}, c, { mode: 'tv' }), doc()); c.labels = s.labels.length ? s.labels.map(String) : ['2023', '2024', '2025']; c.series = s.sets.length ? s.sets.map(x => ({ name: x.name, values: x.values, color: x.color })) : [{ name: 'Série 1', values: [], color: SERIES_COLORS[0] }]; } changed(true); return; }
    if (ds.vcImp){ vcImportInto(c, ds.vcImp); renderEditor(); return; }
    if (ds.vcAdd !== undefined){ c.steps = c.steps || []; c.steps.push({ titre: '', note: '', cos: [] }); changed(true); return; }
    if (ds.vcDel !== undefined){ c.steps.splice(+ds.vcDel, 1); changed(true); return; }
    if (ds.rowAdd !== undefined){ c.rows = c.rows || []; c.rows.push({ label: '', v: null }); changed(true); return; }
    if (ds.rowDel !== undefined){ c.rows.splice(+ds.rowDel, 1); changed(true); return; }
    if (ds.serAdd !== undefined){ c.series = c.series || []; c.series.push({ name: '', values: [], color: SERIES_COLORS[c.series.length % SERIES_COLORS.length] }); changed(true); return; }
    if (ds.serDel !== undefined){ c.series.splice(+ds.serDel, 1); changed(true); return; }
    if (ds.cusAdd !== undefined){ c.custom = c.custom || []; const k = 'x' + Date.now().toString(36); c.custom.push({ k, l: '', u: '', dir: 'high' }); c.metrics = (c.metrics || []).concat([k]); changed(true); return; }
    if (ds.cusDel !== undefined){ const m = c.custom.splice(+ds.cusDel, 1)[0]; if (m) c.metrics = (c.metrics || []).filter(k => k !== m.k); changed(true); return; }
    if (ds.colAdd !== undefined){ c.cols = c.cols || []; c.cols.push(''); changed(true); return; }
    if (ds.colDel !== undefined){ c.cols.splice(+ds.colDel, 1); Object.values(c.over || {}).forEach(a => a.splice(+ds.colDel, 1)); changed(true); return; }
    if (ds.rmimg !== undefined){ c.imgs.splice(+ds.rmimg, 1); changed(true); return; }
    if (ds.addimg !== undefined) return pick('image/png,image/jpeg,image/webp,image/gif', true, files => addFiles(c, files, 'img'));
    if (ds.addfile !== undefined) return pick('application/pdf,image/png,image/jpeg,image/webp', false, files => addFiles(c, files, 'file'));
    if (ds.phase){ c.phase = ds.phase; changed(true); return; }
    if (ds.geoAdd !== undefined){ c.rows = c.rows || []; c.rows.push({ zone: '', v: null }); changed(true); return; }
    if (ds.geoDel !== undefined){ c.rows.splice(+ds.geoDel, 1); changed(true); return; }
    if (ds.addurl !== undefined){ const inp = p.querySelector('[data-imgurl]'); return addImageUrl(c, inp ? inp.value.trim() : ''); }
  });
  p.addEventListener('paste', e => {
    const ci = e.target.closest && e.target.closest('.aw-cin-ed');
    if (ci && c.type === 'comparatif' && cmpPaste(c, ci, (e.clipboardData || window.clipboardData).getData('text/plain'))){ e.preventDefault(); touch(); refreshCard(c); renderEditor(); return; }
    const files = [...((e.clipboardData && e.clipboardData.files) || [])].filter(x => x.type.startsWith('image/'));
    if (files.length && ['texte', 'image', 'profil', 'concurrent', 'ecran'].includes(c.type)){ e.preventDefault(); addFiles(c, files, 'img'); return; }
    if (e.target.closest && e.target.closest('[data-rich]')){ e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); }
  });
}
function pick(accept, multi, cb){ const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.multiple = multi; inp.onchange = () => cb([...inp.files]); inp.click(); }
async function upload(file){
  if (!/^(image\/(png|jpeg|webp|gif)|application\/pdf)$/.test(file.type)) throw new Error('Format non pris en charge (' + (file.type || 'inconnu') + ') : png, jpg, webp, gif ou pdf.');
  const r = await fetch('/api/atelier/media', { method: 'POST', headers: { 'Content-Type': file.type, 'X-Wolf-IA': '1' }, body: file });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.error || 'envoi du fichier refusé (relance le raccourci « Wolf Analysis » si le serveur est ancien)');
  return j.file;
}
async function addImageUrl(c, url){
  if (!/^https?:\/\//i.test(url)){ ui.toast = { text: 'Colle une adresse complète qui commence par https://' }; showToast(); return; }
  ui.toast = { text: 'Téléchargement de l\'image…' }; showToast();
  try {
    const r = await fetch('/api/atelier/fetch', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body: JSON.stringify({ url }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'image refusée (relance le raccourci « Wolf Analysis » si le serveur est ancien)');
    c.imgs = c.imgs || []; c.imgs.push({ f: j.file, leg: '', from: url });
    ui.toast = { text: '✓ Image enregistrée sur ton ordinateur' }; showToast();
    touch(); refreshCard(c); renderEditor();
  } catch(e){ ui.toast = { text: '⚠ ' + e.message }; showToast(); }
}
async function addFiles(c, files, kind){
  for (const f of files){
    try { const name = await upload(f); if (kind === 'file'){ c.file = name; if (!c.titre) c.titre = f.name.replace(/\.[a-z0-9]+$/i, ''); if (f.type === 'application/pdf') c.kind = 'pdf'; } else { c.imgs = c.imgs || []; c.imgs.push({ f: name, leg: '' }); if (c.type === 'texte' && !plain(c.html)) {} } }
    catch(e){ ui.toast = { text: '⚠ ' + e.message }; showToast(); }
  }
  touch(); refreshCard(c); renderEditor();
}

/* ====================== BIBLIOTHÈQUE « Ajouter une carte » ====================== */
function renderLibrary(){
  let host = $('awLib');
  if (!ui.lib){ if (host) host.remove(); return; }
  if (!host){ host = document.createElement('div'); host.id = 'awLib'; host.className = 'at-modal-bg'; document.body.appendChild(host); }
  const v = ver(), sec = v.sections.find(s => s.id === ui.lib.secId), q = norm(ui.lib.q);
  const cats = ['Rédaction', 'Chiffres', 'Entreprises et personnes', 'Thèse', 'Documents'];
  const custom = Object.values(D.templates).filter(t => t.card);
  host.innerHTML = '<div class="at-modal aw-lib"><div class="aw-lib-h"><h3>Ajouter une carte</h3><span class="at-faint">dans « ' + esc(sec ? sec.titre : '') + ' »</span><span style="flex:1"></span><input type="search" class="at-search" id="awLibQ" placeholder="Rechercher : camembert, concurrent, PDF…" value="' + esc(ui.lib.q) + '"><button type="button" class="aw-kb" data-lib-close aria-label="Fermer">' + ICO.close + '</button></div>' +
    cats.map(cat => { const list = Object.keys(TYPES).filter(k => TYPES[k].cat === cat && (!q || norm(TYPES[k].l + ' ' + TYPES[k].d).includes(q))); if (!list.length) return '';
      return '<h4>' + esc(cat) + '</h4><div class="aw-lib-tiles">' + list.map(k => '<button type="button" class="aw-lib-tile" data-lib-add="' + k + '"><span class="aw-lib-prev">' + libPreview(k) + '</span><b>' + esc(TYPES[k].l) + '</b><span>' + esc(TYPES[k].d) + '</span></button>').join('') + '</div>'; }).join('') + '</div>';
  host.onclick = e => {
    if (e.target === host || e.target.closest('[data-lib-close]')){ ui.lib = null; renderLibrary(); return; }
    const b = e.target.closest('[data-lib-add]'); if (!b) return;
    const c = addCard(ui.lib.secId, b.dataset.libAdd); ui.lib = null; renderLibrary(); renderBody();
    if (c){ ui.edit = c.id; renderEditor(); setTimeout(() => { const el = document.querySelector('[data-cid="' + c.id + '"]'); if (el){ el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('aw-new'); } }, 50); }
  };
  const qi = $('awLibQ'); qi.oninput = () => { ui.lib.q = qi.value; const p = qi.selectionStart; renderLibrary(); const n = $('awLibQ'); n.focus(); n.setSelectionRange(p, p); };
  if (!ui.lib.q) qi.focus();
}
function libPreview(k){
  switch (k){
    case 'texte': return '<i class="ln w6 hi"></i><i class="ln"></i><i class="ln"></i><i class="ln w8"></i>';
    case 'image': return '<i class="ph"></i><i class="ln w6 hi"></i>';
    case 'citation': return '<em>«</em>';
    case 'kpi': return '<strong>12,4 Md</strong><small>+8,2 %</small>';
    case 'donut': return '<svg viewBox="0 0 60 60" width="44" height="44"><g transform="rotate(-90 30 30)" fill="none" stroke-width="10"><circle cx="30" cy="30" r="22" stroke="#D9A441" stroke-dasharray="64 138"/><circle cx="30" cy="30" r="22" stroke="#4A9FE0" stroke-dasharray="39 138" stroke-dashoffset="-65"/><circle cx="30" cy="30" r="22" stroke="#F0C877" stroke-dasharray="33 138" stroke-dashoffset="-105"/></g></svg>';
    case 'barres': return '<span class="bars"><i style="height:40%"></i><i style="height:55%"></i><i style="height:70%"></i><i style="height:92%" class="last"></i></span>';
    case 'courbes': return '<svg viewBox="0 0 100 50" width="76" height="38"><polyline points="0,40 20,34 40,36 60,22 80,16 100,8" fill="none" stroke="#4A9FE0" stroke-width="3"/><polyline points="0,45 20,43 40,40 60,37 80,33 100,30" fill="none" stroke="#D9A441" stroke-width="3"/></svg>';
    case 'comparatif': return '<span class="cmp"><i></i><i class="g"></i><i></i><i class="r"></i></span>';
    case 'concurrent': return '<span class="logo">AB</span>';
    case 'vchain': return '<span class="cmp"><i class="g"></i><i></i><i></i><i></i></span>';
    case 'source': return '<span class="pg"></span>';
    case 'bourse': return '<svg viewBox="0 0 100 50" width="80" height="40"><polyline points="0,38 10,30 20,34 30,22 40,26 50,14 60,20 70,12 80,18 90,6 100,10" fill="none" stroke="#D9A441" stroke-width="2.5"/></svg>';
    case 'multicours': return '<svg viewBox="0 0 100 50" width="80" height="40"><polyline points="0,30 15,26 30,28 45,18 60,22 75,12 100,14" fill="none" stroke="#D9A441" stroke-width="3"/><polyline points="0,32 15,30 30,34 45,30 60,36 75,32 100,38" fill="none" stroke="#4A9FE0" stroke-width="2"/><polyline points="0,28 15,22 30,24 45,26 60,20 75,24 100,22" fill="none" stroke="#4FD1A5" stroke-width="2"/></svg>';
    case 'overlay': return '<svg viewBox="0 0 100 50" width="80" height="40"><polyline points="0,38 10,30 20,34 30,22 40,26 50,14 60,20 70,12 80,18 90,6 100,10" fill="none" stroke="#D9A441" stroke-width="2"/><polyline points="0,44 25,40 50,33 75,26 100,20" fill="none" stroke="#4A9FE0" stroke-width="2.5"/><polyline points="0,47 25,45 50,42 75,40 100,37" fill="none" stroke="#F0C877" stroke-width="2.5"/></svg>';
    case 'geo': return '<svg viewBox="0 0 100 50" width="84" height="42"><ellipse cx="22" cy="20" rx="14" ry="10" fill="#4A9FE0"/><ellipse cx="52" cy="16" rx="9" ry="7" fill="#D9A441"/><ellipse cx="56" cy="34" rx="8" ry="10" fill="#8FA3B8"/><ellipse cx="80" cy="22" rx="14" ry="9" fill="#F0C877"/></svg>';
    case 'profil': return '<span class="logo" style="border-radius:50%;background:#F08A4B">JD</span>';
    case 'these': return '<span class="cmp"><i class="g"></i><i></i><i></i></span>';
    case 'thesecmp': return '<span class="cmp"><i></i><i class="g"></i><i class="r"></i></span>';
  }
  return '';
}

/* ====================== DONNÉES DU DOSSIER ====================== */
function renderFacts(){
  let host = $('awFacts');
  if (!ui.facts){ if (host) host.remove(); return; }
  if (!host){ host = document.createElement('div'); host.id = 'awFacts'; host.className = 'at-modal-bg'; document.body.appendChild(host); }
  const d = doc(), co = findCompany(d.nom || d.titre), facts = Object.values(d.facts || {});
  const used = id => Object.values(ver().cards).filter(c => c.bind === 'f:' + id).length;
  host.innerHTML = '<div class="at-modal aw-facts"><div class="aw-lib-h"><h3>📊 Données du dossier</h3><span style="flex:1"></span><button type="button" class="aw-kb" data-f-close aria-label="Fermer">' + ICO.close + '</button></div>' +
    '<p class="at-faint">Une donnée est saisie ici une seule fois, avec son unité, sa période et sa source. Les cartes « Indicateur » qui la choisissent se mettent toutes à jour quand tu la modifies.</p>' +
    '<h4>Mes données</h4><div class="aw-facts-t"><div class="aw-facts-r h"><span>Libellé</span><span>Valeur</span><span>Unité</span><span>Période</span><span>Source</span><span></span></div>' +
    facts.map(f => '<div class="aw-facts-r" data-fid="' + f.id + '"><input class="at-in" data-ff="label" value="' + esc(f.label || '') + '"><input class="at-in num" data-ff="value" value="' + esc(f.value == null ? '' : String(f.value).replace('.', ',')) + '"><input class="at-in" data-ff="unit" value="' + esc(f.unit || '') + '"><input class="at-in" data-ff="period" value="' + esc(f.period || '') + '"><input class="at-in" data-ff="source" value="' + esc(f.source || '') + '"><button type="button" class="at-x" data-f-del title="Corbeille' + (used(f.id) ? ' (utilisée par ' + used(f.id) + ' carte(s))' : '') + '">✕</button></div>').join('') +
    '</div><button type="button" class="at-btn sm" data-f-add>＋ Donnée</button>' +
    '<h4>TradingView (figé le ' + (ver().tvData ? frDate(ver().tvData.at) : '—') + ', « ↻ Actualiser » pour relire)</h4>' + (knownData(null) ? '<div class="aw-facts-tv">' + Object.keys(TVF).map(k => { const s = getSeries(null, k); const n = s.values.length; return '<div><span>' + esc(TVF[k].l) + '</span><b>' + fmtVal(n ? s.values[n - 1] : null, TVF[k].u, deviseOf(null), TVF[k].d) + '</b><small>' + (n ? s.labels[n - 1] : '') + '</small></div>'; }).join('') + '</div>'
      : '<p class="at-faint">Cette entreprise n\'est pas reconnue dans l\'onglet Analyse. Vérifie son nom dans ⚙ (« Nom dans l\'onglet Analyse »).</p>') + '</div>';
  host.oninput = e => { const r = e.target.closest('[data-fid]'), k = e.target.dataset.ff; if (!r || !k) return; const f = d.facts[r.dataset.fid]; f[k] = k === 'value' ? num(e.target.value) : e.target.value; touch(); clearTimeout(editTimer); editTimer = setTimeout(renderBody, 300); };
  host.onclick = e => {
    if (e.target === host || e.target.closest('[data-f-close]')){ ui.facts = false; renderFacts(); renderBody(); return; }
    if (e.target.closest('[data-f-add]')){ d.facts = d.facts || {}; const id = uid('f'); d.facts[id] = { id, label: '', value: null, unit: '', period: '', source: '' }; touch(); renderFacts(); return; }
    const del = e.target.closest('[data-f-del]'); if (del){ const id = del.closest('[data-fid]').dataset.fid, f = d.facts[id]; delete d.facts[id]; trash({ kind: 'fact', docId: d.id, data: f }, 'Donnée « ' + (f.label || 'sans nom') + ' »'); touch(); renderFacts(); }
  };
}

/* ====================== FENÊTRES (nouveau dossier, réglages, modèle) ====================== */
function renderModal(){
  const host = $('atModalHost'); if (!host) return;
  const m = ui.modal; if (!m){ host.innerHTML = ''; return; }
  const secOpts = sel => '<option value="">— Aucun —</option>' + sectors().map(s => '<option value="' + s.key + '"' + (sel === s.key ? ' selected' : '') + '>' + esc(s.label) + '</option>').join('');
  const subs = [...new Set(Object.values(D.docs).map(d => d.sousSecteur).filter(Boolean))];
  let h = '';
  if (m.kind === 'new'){
    const tpls = Object.values(BUILTIN).concat(Object.values(D.templates)).filter(t => t.type === m.type || t.id === 'vide');
    h = '<h3>Nouveau dossier</h3><div class="at-seg big">' + Object.keys(DOC_LABEL).map(t => '<button type="button" class="' + (m.type === t ? 'on' : '') + '" data-mtype="' + t + '">' + esc(DOC_LABEL[t]) + '</button>').join('') + '</div>' +
      '<label>' + (m.type === 'entreprise' ? 'Entreprise' : m.type === 'chaine' ? 'Nom de la chaîne de valeur (ex. Semi-conducteurs)' : 'Titre du dossier') + '<input type="text" class="at-in" id="atMName" list="atMNames" value="' + esc(m.titre || '') + '" autocomplete="off"></label>' +
      (m.type === 'entreprise' ? '<datalist id="atMNames">' + companyOptions() + '</datalist><p class="at-faint">Si l\'entreprise est connue de l\'onglet Analyse, son logo, son secteur et ses chiffres TradingView sont repris automatiquement.</p>' : '') +
      (m.type !== 'libre' ? '<div class="at-row2"><label>Secteur<select class="at-sel" id="atMSec">' + secOpts(m.secteur || '') + '</select></label>' + (m.type === 'entreprise' ? '<label>Sous-secteur<input type="text" class="at-in" id="atMSub" list="atMSubs" value="' + esc(m.sousSecteur || '') + '"><datalist id="atMSubs">' + subs.map(s => '<option value="' + esc(s) + '">').join('') + '</datalist></label>' : '') + '</div>' : '') +
      '<label>Structure de départ<select class="at-sel" id="atMTpl">' + tpls.map(t => '<option value="' + t.id + '">' + esc(t.nom) + (t.builtin ? '' : ' (mon modèle)') + '</option>').join('') + '</select></label>' +
      '<div class="at-mbtns"><button type="button" class="at-btn" data-mclose>Annuler</button><button type="button" class="at-btn gold" data-mok>Créer le dossier</button></div>';
  } else if (m.kind === 'props'){
    const d = doc(), v = ver();
    h = '<h3>Réglages du dossier</h3><label>Titre<input type="text" class="at-in" id="atPTitre" value="' + esc(d.titre) + '"></label>' +
      '<div class="at-row2"><label>Secteur<select class="at-sel" id="atPSec">' + secOpts(d.secteur || '') + '</select></label><label>Sous-secteur<input type="text" class="at-in" id="atPSub" list="atMSubs" value="' + esc(d.sousSecteur || '') + '"><datalist id="atMSubs">' + subs.map(s => '<option value="' + esc(s) + '">').join('') + '</datalist></label></div>' +
      (d.type === 'entreprise' ? '<div class="at-row2"><label>Symbole TradingView<input type="text" class="at-in" id="atPTv" placeholder="ex. EURONEXT:ASML" value="' + esc(d.tv || '') + '"></label><label>Nom dans l\'onglet Analyse<input type="text" class="at-in" id="atPNom" list="atMNames" value="' + esc(d.nom || '') + '"><datalist id="atMNames">' + companyOptions() + '</datalist></label></div>' : '') +
      '<label>Logo (adresse d\'une image)<input type="text" class="at-in" id="atPLogo" placeholder="https://…" value="' + esc(d.logo || '') + '"></label>' +
      '<label>Nom de la version affichée<input type="text" class="at-in" id="atPVer" value="' + esc(v.label) + '"></label>' +
      '<div class="at-mbtns"><button type="button" class="at-btn danger" data-deldoc>🗑 Dossier à la corbeille</button>' + (d.versions.length > 1 ? '<button type="button" class="at-btn danger" data-delver>🗑 Cette version</button>' : '') + '<span style="flex:1"></span><button type="button" class="at-btn" data-mclose>Annuler</button><button type="button" class="at-btn gold" data-mok>Enregistrer</button></div>';
  } else if (m.kind === 'tpl'){
    h = '<h3>Enregistrer cette structure comme modèle</h3><p class="at-faint">Les sections et les cartes sont gardées (types, titres, formats, liens aux chiffres TradingView), sans leur contenu. Le modèle sera proposé à chaque nouveau dossier.</p>' +
      '<label>Nom du modèle<input type="text" class="at-in" id="atTName" value="' + esc(m.nom || '') + '"></label><div class="at-mbtns"><button type="button" class="at-btn" data-mclose>Annuler</button><button type="button" class="at-btn gold" data-mok>Enregistrer le modèle</button></div>';
  }
  host.innerHTML = '<div class="at-modal-bg"><div class="at-modal">' + h + '</div></div>';
  const bg = host.firstElementChild, close = () => { ui.modal = null; host.innerHTML = ''; };
  bg.addEventListener('mousedown', e => { if (e.target === bg) close(); });
  const first = bg.querySelector('input[type=text]'); if (first){ first.focus(); first.select(); }
  const ok = () => {
    if (m.kind === 'new'){
      const titre = $('atMName').value.trim(); if (!titre){ $('atMName').focus(); return; }
      const nd = createDoc({ type: m.type, titre, tpl: $('atMTpl').value, secteur: $('atMSec') ? $('atMSec').value : '', sousSecteur: $('atMSub') ? $('atMSub').value.trim() : '' });
      close(); openDoc(nd.id);
    } else if (m.kind === 'props'){
      const d = doc(), v = ver(), t = $('atPTitre').value.trim();
      if (t) d.titre = t;
      d.secteur = $('atPSec').value; d.sousSecteur = $('atPSub').value.trim(); d.logo = $('atPLogo').value.trim();
      if ($('atPTv')){ d.tv = $('atPTv').value.trim().toUpperCase(); const co = findCompany($('atPNom').value.trim()); d.nom = co ? co.key : $('atPNom').value.trim(); if (co && !d.logo) d.logo = co.logo; }
      v.label = $('atPVer').value.trim() || v.label;
      touch(); close(); renderShell();
    } else if (m.kind === 'tpl'){
      const nom = $('atTName').value.trim(); if (!nom){ $('atTName').focus(); return; }
      const d = doc(), v = ver(), id = uid('m');
      D.templates[id] = { id, nom, type: d.type, sections: orderedSections(v).map(s => ({ titre: s.titre, sub: isSub(v, s) || undefined, hint: s.hint || [], color: s.color, cards: s.cards.map(cid => v.cards[cid]).filter(Boolean).map(c => { const o = { type: c.type, titre: c.titre || '', size: c.size }; ['bind', 'mode', 'keys', 'years', 'metrics', 'unit'].forEach(k => { if (c[k] != null) o[k] = JSON.parse(JSON.stringify(c[k])); }); if (c.type === 'comparatif' && (c.cols || []).includes('@self')) o.self = true; if (c.type === 'donut' && c.rows) o.rows = c.rows.map(r => ({ label: r.label, v: null, color: r.color })); return o; }) })) };
      markDirty(); close(); ui.toast = { text: '💾 Modèle « ' + nom + ' » enregistré' }; showToast();
    }
  };
  bg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); ok(); } });
  bg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mclose !== undefined) return close();
    if (b.dataset.mok !== undefined) return ok();
    if (b.dataset.mtype){ m.titre = $('atMName').value; m.type = b.dataset.mtype; return renderModal(); }
    if (b.dataset.deldoc !== undefined){ close(); return deleteDoc(ui.docId); }
    if (b.dataset.delver !== undefined){ const d = doc(), v = ver(), i = d.versions.indexOf(v); d.versions.splice(i, 1); d.cur = d.versions[d.versions.length - 1].id;
      trash({ kind: 'version', docId: d.id, data: v }, 'Version « ' + v.label + ' » de ' + d.titre); touch(); close(); return openDoc(d.id); }
  });
  const nameInp = $('atMName');
  if (nameInp && m.kind === 'new' && m.type === 'entreprise') nameInp.addEventListener('change', () => { const c = findCompany(nameInp.value); if (c){ if (c.secteur && !$('atMSec').value) $('atMSec').value = c.secteur; if (c.sousSecteur && !$('atMSub').value) $('atMSub').value = c.sousSecteur; } });
}

/* ---------- événements généraux ---------- */
function wireShell(){
  const pg = page();
  pg.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.closest('#awBody') || b.closest('#atModalHost') || b.closest('#awEditHost')) return;
    const ds = b.dataset;
    if (b.id === 'atReload'){ load().then(() => { if (ui.docId && !(D && D.docs[ui.docId])) ui.docId = null; renderShell(); }); return; }
    if (ds.home !== undefined){ ui.docId = null; ui.edit = null; return renderShell(); }
    if (ds.open) return openDoc(ds.open);
    if (ds.goprix !== undefined){ if (window.PRIX_UI) window.PRIX_UI.show(ds.goprix); return; }
    if (ds.new !== undefined){ ui.modal = { kind: 'new', type: ds.new || 'entreprise' }; return renderModal(); }
    if (ds.tog){ ui.open[ds.tog] = ui.open[ds.tog] === false; $('atSide').innerHTML = sideHtml(); statusLabel(); return wireSearch(); }
    if (ds.restore) return restore(ds.restore);
    if (ds.deltpl){ const t = D.templates[ds.deltpl]; delete D.templates[ds.deltpl]; trash({ kind: 'template', data: t }, 'Modèle « ' + t.nom + ' »'); markDirty(); return renderShell(); }
    if (ds.export !== undefined){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' })); a.download = 'atelier-analyses-' + today() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return; }
    if (!doc()) return;
    const v = ver(), d = doc();
    if (ds.side !== undefined){ ui.side = !ui.side; pg.classList.toggle('at-noside', !ui.side); if (ui.view === 'org') setTimeout(() => renderOrg(true), 30); return; }
    if (ds.view){ ui.view = ds.view; renderShell(); return; }
    if (ds.allsec !== undefined){ v.sections.forEach(s => { s.collapsed = ds.allsec === '0'; }); if (!RO) touch(); renderBody(); return; }
    if (ds.orgall !== undefined){ v.sections.forEach(s => { ui.orgOpen[s.id] = ds.orgall === '1'; }); renderOrg(false); return; }
    if (ds.addsec !== undefined){ const s = addSection(); renderBody(); setTimeout(() => { const h = document.querySelector('[data-sid="' + s.id + '"] [data-s-title]'); if (h){ h.scrollIntoView({ block: 'center' }); h.click(); } }, 30); return; }
    if (ds.newver !== undefined){ const c = JSON.parse(JSON.stringify(v)); c.id = uid('v'); c.label = 'Version du ' + frDate(today()) + (d.versions.some(x => x.label === 'Version du ' + frDate(today())) ? ' (' + (d.versions.length + 1) + ')' : ''); c.date = today(); d.versions.push(c); d.cur = c.id; touch(); openDoc(d.id); ui.toast = { text: 'Nouvelle version créée : l\'ancienne reste intacte dans la liste.' }; return showToast(); }
    if (ds.facts !== undefined){ ui.facts = true; return renderFacts(); }
    if (ds.import !== undefined){ ui.imp = { lots: [], keep: true, res: null, msg: '' }; return renderImport(); }
    if (ds.prompteur !== undefined) return openPrompteur();
    if (ds.tvrefresh !== undefined) return captureTv();
    if (ds.savetpl !== undefined){ ui.modal = { kind: 'tpl', nom: d.type === 'entreprise' ? 'Ma trame d\'analyse' : d.titre }; return renderModal(); }
    if (ds.props !== undefined){ ui.modal = { kind: 'props' }; return renderModal(); }
    if (ds.video !== undefined){ ui.video = !ui.video; ui.edit = null; renderShell(); return; }
  };
  const vs = $('atVer'); if (vs) vs.onchange = () => { doc().cur = vs.value; touch(); openDoc(ui.docId); };
  wireSearch();
}
function wireSearch(){ const s = $('atSearch'); if (s) s.oninput = () => { ui.q = s.value; const p = s.selectionStart; $('atSide').innerHTML = sideHtml(); statusLabel(); wireSearch(); const n = $('atSearch'); n.focus(); n.setSelectionRange(p, p); }; }
document.addEventListener('keydown', e => {
  const pg = page(); if (!pg || !pg.classList.contains('active')) return;
  if (ui.big){
    if (e.key === 'Escape'){ e.preventDefault(); closeBig(); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))){ e.preventDefault(); const o = bigOrder(ui.big), j = (o.indexOf(ui.big) + (e.key === 'ArrowRight' ? 1 : -1) + o.length) % o.length; openBig(o[j]); return; }
    return;
  }
  if (e.key === 'Escape'){
    if (ui.lib){ ui.lib = null; renderLibrary(); return; }
    if (ui.imp){ ui.imp = null; renderImport(); return; }
    if (ui.facts){ ui.facts = false; renderFacts(); renderBody(); return; }
    if (ui.modal){ ui.modal = null; renderModal(); return; }
    if (ui.edit){ ui.edit = null; renderEditor(); return; }
    if (ui.video && !document.querySelector('.stylo-on')){ ui.video = false; renderShell(); }
  }
});

async function onShow(force){
  if (!D || force === true){ await load(); }
  renderShell();
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-page="' + PAGE_ID + '"]'); if (b) setTimeout(onShow, 0); });

// Ouvre le dossier d'une entreprise (créé avec le modèle d'analyse s'il n'existe pas encore) — appelé par la liste de prix.
async function openFor(name, o){
  if (!D) await load();
  if (!D) return;
  let d = Object.values(D.docs).find(x => x.type === 'entreprise' && norm(x.titre) === norm(name));
  if (!d){ if (RO) return; d = createDoc({ type: 'entreprise', titre: name, tpl: 'wolf-entreprise', secteur: (o && o.secteur) || '', sousSecteur: (o && o.sousSecteur) || '', logo: (o && o.logo) || '' }); }
  if (typeof switchPage === 'function') switchPage(PAGE_ID);
  if (o && o.view) ui.view = o.view;   // « Présenter » de la fiche : ouvre directement les écrans
  openDoc(d.id);
}
// Copie destinée au site public : tout sauf la corbeille. Liste des images et PDF réellement utilisés.
async function snapshot(){
  if (!D || RO) await load();
  if (!D || RO) return null;
  const media = new Set();
  Object.values(D.docs).forEach(d => d.versions.forEach(v => {
    Object.values(v.cards || {}).forEach(c => { (c.imgs || []).forEach(i => media.add(i.f)); if (c.file) media.add(c.file); });
    Object.values(v.nodes || {}).forEach(n => (n.blocks || []).forEach(b => (b.imgs || []).forEach(i => media.add(i.f))));
  }));
  return { data: { version: 1, publishedAt: new Date().toISOString(), docs: D.docs }, media: [...media] };
}
/* DIAPORAMA SEUL (2026-12-22, « l'Atelier, je l'aime pas ; le diaporama, je le veux pour tout ») : les écrans du dossier s'ouvrent
   par-dessus la page, sans passer par l'Atelier. Échap ou « Fermer » : retour exact là où on était. */
let pres = null;
async function presenter(noms, hote){   // hote : les écrans s'affichent dans cette case (parcours vidéo), sans barre ni fenêtre par-dessus ; renvoie false s'il n'y a pas de diaporama
  if (!D) await load(); if (!D || pres) return false;
  const N = [].concat(noms).map(norm), d = Object.values(D.docs).find(x => x.type === 'entreprise' && N.includes(norm(x.titre)) && ecranList(ver(x)).length); if (!d) return false;
  if (hote){ const w = document.createElement('div'), box = document.createElement('div'); w.className = 'dp-in at-root'; w.append(box); hote.replaceChildren(w); pres = { box, w, dans: true, view: ui.view, docId: ui.docId, scr: ui.scr }; ui.docId = d.id; ui.view = 'ecrans'; ui.scr = null; renderEcrans(box); return true; }
  const box = document.createElement('div'), bar = document.createElement('div'), w = document.createElement('div'); w.className = 'dp-over at-root'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Diaporama de ' + d.titre);
  bar.className = 'dp-bar'; bar.innerHTML = '<b>' + esc(d.titre) + '</b><button type="button" data-dp="notes">Mes notes à dire</button><button type="button" data-dp="x">Fermer</button>';
  pres = { box, w, view: ui.view, docId: ui.docId, scr: ui.scr, focus: document.activeElement }; ui.docId = d.id; ui.view = 'ecrans'; ui.scr = null;
  w.append(bar, box); document.body.append(w); document.documentElement.classList.add('dp-on');
  bar.onclick = e => { const k = e.target.dataset.dp; if (k === 'x') fermer(); else if (k === 'notes') openPrompteur(); };
  renderEcrans(box); bar.querySelector('[data-dp=x]').focus(); return true;
}
// Parcours vidéo : avance d'un écran, faux quand on est au bout
function pas(d){ const n = pres && ui.scr ? ui.scr.i + d : -1; if (n < 0 || n >= ecranList().length) return false; scrGo(n); return true; }
function fermer(){ if (!pres) return; const p = pres; pres = null; if (!p.dans){ if (document.fullscreenElement) document.exitFullscreen(); document.documentElement.classList.remove('dp-on'); } p.w.remove(); ui.docId = p.docId; ui.view = p.view; ui.scr = p.scr; if (p.focus && p.focus.isConnected) p.focus.focus(); }
document.addEventListener('keydown', e => { if (pres && !pres.dans && e.key === 'Escape' && !document.fullscreenElement && !ui.edit) fermer(); });
let ensureP = null;   // lecture des dossiers sans ouvrir l'onglet (fiche entreprise : « dossier ouvert ? »)
window.ATELIER_UI = { ensure: () => D ? Promise.resolve() : (ensureP = ensureP || load().finally(() => { ensureP = null; })), onShow, openFor, presenter, pas, fermer, ou: () => pres && ui.scr ? [ui.scr.i + 1, ecranList().length] : null, snapshot, tvRowsFor, addYearEndPrices, hasDoc: name => !!(D && Object.values(D.docs).some(x => x.type === 'entreprise' && norm(x.titre) === norm(name))), hasEcrans: name => { const d = D && Object.values(D.docs).find(x => x.type === 'entreprise' && norm(x.titre) === norm(name)); return !!(d && ecranList(ver(d)).length); }, _state: () => ({ D, ui, RO }), _test: { migrateVersion, resolveBind, seriesData, keyFigure, addCard, openBig, valoRes, coursNow, importCreate, renderImport, ecranList, scrGo, fitScreens } };
})();
