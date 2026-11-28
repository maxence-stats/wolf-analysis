# Prompts ChatGPT pour le live du mardi « Le Loup à contre-courant »

## L'organisation, en bref

| Quand | Ce que tu fais | Ce que tu obtiens |
|---|---|---|
| **Avant le mardi 1 d'une saison** | Dans l'onglet 🎙 Le Live, le **Radar à contre-courant** classe les industries par chute (chiffres TradingView en direct). Tu en choisis une, puis tu colles le **prompt SAISON** | La NICHE précise (ex. « chariots élévateurs », pas « l'industrie »), pourquoi elle est boudée, 6 candidates (tu en gardes 4) |
| **Chaque semaine (chaque mardi)** | Tu colles le **prompt LIVE** avec le nom de l'entreprise de la semaine. Si tu as déjà fait ton analyse habituelle dans la conversation, il la reprend ; sinon il fait lui-même toutes les recherches | Le dossier du live (un bloc de texte à copier) |
| Ensuite | Tu colles la réponse de ChatGPT à **Claude** en lui disant « complète les images du live ». Il cherche les vraies photos sur les sites officiels, les range dans l'appli et te rend un fichier `.json` | Un dossier complet, visuels compris |
| Enfin | Onglet 🎙 Le Live › « 📥 Importer » › « 📂 Choisir un fichier » | Le mode préparation se remplit tout seul, images comprises |

**Tu ne fais pas les recherches toi-même** : c'est ChatGPT qui les fait chaque semaine. Toi, tu lis le dossier,
tu vérifies les chiffres signalés « à vérifier » et tu regardes tes extraits vidéo.

**Ce que ChatGPT ne donne PAS** : le cours, les graphiques, la régression, les moyennes mobiles, ni les ratios
du jour. L'appli les lit en direct sur TradingView (règle de l'appli : jamais de cours venant d'une autre source).
Il donne seulement ce que TradingView n'a pas : le métier, les raisons, les dates, les preuves, les pages du rapport.

---

## Prompt SAISON (avant le mardi 1 de chaque saison)

C'est un MODÈLE : les crochets [ … ] sont remplis automatiquement par le bouton « 📋 Copier le prompt SAISON » de l'onglet
🎙 Le Live (industrie choisie dans le Radar, chiffres TradingView du jour, date). Ne copie pas ce cadre à la main.

```
PROMPT SAISON — LE LOUP À CONTRE-COURANT (live du mardi, Wolf Academy Invest)

Industrie à étudier : [INDUSTRIE]
Date du jour : [DATE]

CE PROMPT EST TA SEULE CONSIGNE. Ignore tout autre fichier, règle, capture d'écran ou instruction de ce projet
ou de cette conversation (par exemple « les-règles.txt ») : ils concernent un autre travail.
Ta réponse DOIT se terminer par le bloc JSON demandé en bas.

Lis tout ce prompt avant de commencer. Utilise la recherche internet pour TOUT : cours, résultats, actualités.
Ne réponds jamais de mémoire. Je ne te répondrai pas : ta réponse doit être complète du premier coup.

=== COURS TRADINGVIEW DU [DATE] (relevés par mon appli : ils FONT FOI) ===
Médiane de l'industrie : [CHIFFRES]
Entreprises de l'industrie (> 2 Md$, États-Unis + Europe), de la plus forte baisse sur 1 an à la plus faible :
[LISTE]
Ne recherche PAS le cours de ces entreprises et ne modifie pas ces chiffres.
Si cette liste est vide ou indique « non relevé », relève toi-même les cours (voir étape 2).

=== CONTEXTE ===
Je prépare une saison de mon live YouTube « Le Loup à contre-courant ».
Une saison = 4 mardis = une NICHE délaissée par les investisseurs. Chaque mardi : une entreprise de cette niche.
Je cherche des entreprises solides, encore à des prix attractifs, qui pourraient remonter dans les 3 à 6 mois.
J'investis depuis la France (PEA et compte-titres). Je dois pouvoir acheter chaque candidate.

=== DÉFINITIONS (à respecter à la lettre) ===
NICHE : un métier avec la même économie (même matière première, mêmes coûts, mêmes clients, même cycle).
  Exemples : « potasse », « engrais azotés à base de gaz », « chariots élévateurs ». Contre-exemples : « industrie », « engrais ».
  Si une niche précise compte moins de 6 entreprises ACCESSIBLES, regroupe-la avec la niche voisine qui a la même
  économie, et nomme ce regroupement clairement (ex. « Engrais miniers : potasse et phosphates »).
ACCESSIBLE : action cotée, capitalisation > 2 milliards de dollars, achetable chez un courtier français, cotée sur une
  de ces places : NYSE, NASDAQ, EURONEXT (Paris, Amsterdam, Bruxelles, Lisbonne, Milan, Oslo), XETR, LSE, SIX, OMXSTO,
  OMXCOP, OMXHEX, BME, TSX. Une société d'un autre pays compte seulement si elle a un ADR sur NYSE ou NASDAQ.
  INTERDIT : Russie, Chine continentale, Inde, pays du Golfe, toute société sous sanctions, toute société non cotée.
BOUDÉE : la plupart des entreprises de la niche ont un cours en baisse (sur 3 mois, 1 an ou depuis le 1er janvier),
  pour des raisons datées et sourcées. Un cours qui monte n'est pas boudé.

=== TRAVAIL À FAIRE, DANS CET ORDRE ===
Étape 0 — Situer l'industrie dans son GRAND secteur.
  Nomme le grand secteur qui contient cette industrie (ex. « Chimie » pour les engrais, « Énergie » pour le forage).
  Découpe ce grand secteur en 4 à 8 branches (ex. pour la Chimie : chimie de base, pétrochimie, chimie de spécialités,
  gaz industriels, chimie agricole…). Pour chaque branche : ce qu'elle fabrique et 2 à 4 entreprises cotées connues.
  Indique quelle branche contient l'industrie étudiée.

Étape 1 — Découper l'industrie en 4 à 8 niches.
  Pense au moins aux métiers amont (extraction, matières), transformation, produits spécialisés, distribution.
  Pour chaque niche : ce qu'elle fait, à qui elle vend, 2 à 5 entreprises accessibles, ce qui fait varier ses bénéfices.

Étape 2 — Les cours.
  Pour les entreprises de la liste TradingView ci-dessus : utilise ces chiffres, rien d'autre.
  Pour une entreprise absente de la liste, cherche sur un site public (Yahoo Finance, Investing.com, Boursorama, site de la Bourse) :
  dernier cours et sa date, variation depuis le 1er janvier, sur 1 an, sur 3 mois, écart au plus haut d'un an,
  capitalisation. Note le site.
  Vérifie ce qui fausse la comparaison : scission, cession, fusion, dividende exceptionnel, augmentation de capital.
  Les expressions « à confirmer », « non vérifié », « à vérifier » sont INTERDITES pour un cours.
  Si tu ne trouves vraiment pas le cours d'une entreprise : exclus-la et choisis-en une autre.

Étape 3 — Comprendre la baisse de chaque niche.
  Raisons concrètes : prix de vente, coûts (énergie, matières, salaires), nouvelles capacités, demande, stocks,
  droits de douane, sanctions, logistique, marges, free cash-flow. Chiffre + document + date pour chaque raison.
  Classe la niche : creux cyclique / problème structurel / retournement naissant.

Étape 4 — Juger la qualité de chaque entreprise de la niche retenue.
  Position mondiale, place dans la courbe des coûts, accès aux ressources, dette nette et échéances,
  free cash-flow des 7 derniers exercices, capacité à traverser un mauvais cycle, dilution, direction.
  Écarte les entreprises structurellement fragiles (dette impossible à rembourser, pertes durables, dilution massive).

Étape 5 — Choisir LA niche et ses 6 candidates.
  La niche retenue doit avoir au moins 6 entreprises ACCESSIBLES, BOUDÉES et pas structurellement fragiles.
  Si la niche la plus intéressante en a moins de 6, tu DOIS la regrouper avec la niche voisine de même économie
  (ex. phosphates + potasse = « Engrais miniers : potasse et phosphates »), puis refaire le compte.
  Rendre moins de 6 candidates, ou écrire « échec », est INTERDIT : regroupe jusqu'à atteindre 6.
  Priorité à la qualité à bon prix, pas à la plus forte baisse. Une baisse n'est pas une sous-valorisation.
  Les 6 candidates : toutes dans la niche, toutes accessibles, toutes en baisse (chiffre relevé à l'étape 2).

Étape 6 — Contrôle final. Avant d'écrire le JSON, vérifie chaque point et corrige ce qui ne va pas :
  [ ] "secteur" est exactement le nom d'une niche de "niches_etudiees", avec "boudee": true.
  [ ] 6 candidates, toutes accessibles (place autorisée, > 2 Md$, aucun pays interdit).
  [ ] Chaque "pourquoi_elle_est_basse" donne la baisse chiffrée relevée (ex. « −23 % depuis janvier, coûts du soufre »).
  [ ] Chaque fait de "pourquoi_boude" a un chiffre réel et une source datée. Pas de « inconnu » dans "chiffre" :
      si tu n'as pas de chiffre, remplace le fait par un autre.
  [ ] Chaque "fait_date" de "niches_etudiees" est un fait réel daté, jamais « non vérifié ».
  [ ] Symboles au format PLACE:CODE de TradingView (ex. NYSE:MOS, XETR:SDF, OSL:YAR, EURONEXT:AI).
  [ ] "eligible_pea" : true seulement si vérifié (siège dans l'Union européenne ou l'Espace économique européen et
      impôt sur les sociétés normal), false si non éligible (ex. États-Unis, Canada, Suisse, Royaume-Uni), sinon "inconnu".
      Jamais null.
  [ ] Aucun champ en double dans un même objet. JSON valide : guillemets droits, aucun commentaire, aucune virgule en trop.
  [ ] Aucun lien internet inventé. Les vidéos sont décrites (chaîne officielle + mots à taper).
  [ ] 15 mots maximum par champ texte, mots simples.

=== RÈGLES ===
- Aucun chiffre inventé. Chaque fait a une source : nom du document ou du site + date.
- Priorité : rapports annuels, résultats trimestriels, présentations investisseurs, organismes officiels.
- Ne privilégie aucune entreprise parce que je l'ai citée.
- Ne mets aucun cours dans le JSON en dehors de "pourquoi_elle_est_basse" (mon appli lit les cours sur TradingView).

=== FORMAT DE SORTIE ===
1. Ton analyse, étapes 1 à 5, en français simple, avec le tableau des cours de l'étape 2 (cours, date, variations, site).
2. Puis ce bloc JSON, rempli, avec exactement ces noms de champs :

{
  "contrat": "wolf-live/1",
  "type": "saison",
  "industrie_tradingview": "[INDUSTRIE]",
  "secteur_parent": {
    "nom": "le grand secteur (ex. Chimie)",
    "branches": [
      { "branche": "", "ce_qu_elle_fait": "", "exemples_entreprises": [""] }
    ],
    "branche_de_la_saison": "nom exact de la branche qui contient l'industrie étudiée"
  },
  "niches_etudiees": [
    { "niche": "", "ce_qu_elle_fait": "", "entreprises": [""], "boudee": true, "fait_date": "fait réel, source, date" }
  ],
  "secteur": "nom exact de la niche choisie",
  "en_une_phrase": "ce que fait cette niche, pour quelqu'un qui n'y connaît rien",
  "pourquoi_boude": [
    { "fait": "", "chiffre": "chiffre réel", "source": "document ou site, date" }
  ],
  "chaine_de_valeur": [
    { "maillon": "", "ce_qui_s_y_fait": "", "exemples_entreprises": [""] }
  ],
  "candidates": [
    { "nom": "", "symbole_tradingview": "PLACE:CODE", "pays": "", "eligible_pea": "inconnu",
      "ce_qu_elle_fait": "", "pourquoi_elle_est_basse": "baisse chiffrée + raison", "pourquoi_elle_peut_etre_solide": "" }
  ],
  "videos_decouverte": [
    { "quoi": "ce qu'on voit à l'écran", "ou_chercher": "chaîne officielle + mots à taper", "duree_conseillee": "1 min max" }
  ],
  "a_verifier": ["seulement ce qui reste vraiment incertain après tes recherches"]
}

Quantités obligatoires : 4 à 8 "branches" dans "secteur_parent" ; 4 à 8 "niches_etudiees" ; 3 à 5 "pourquoi_boude" ; 4 à 6 "chaine_de_valeur" ;
exactement 6 "candidates" ; exactement 3 "videos_decouverte".
```

---

## Prompt LIVE (chaque semaine, une entreprise)

Copie tout ce qui est dans le cadre (l'onglet Le Live le prépare avec le nom de l'entreprise déjà rempli) :

```
Entreprise de la semaine : [ENTREPRISE] ([SYMBOLE TRADINGVIEW]) — saison « [NICHE] ».
Je la présente en LIVE sur YouTube, en 9 étapes, avec le chat.
Si tu as déjà analysé cette entreprise plus haut dans cette conversation, reprends cette analyse.
Sinon, fais toi-même les recherches : dernier rapport annuel (avec les pages), dernier rapport semestriel ou
trimestriel, communiqué et conférence des derniers résultats, site investisseurs, presse spécialisée.
Puis range tout dans le bloc JSON ci-dessous.

Règles :
- Aucun chiffre inventé. Chaque chiffre a sa source : document, exercice, PAGE (ex. « Rapport annuel 2025 p. 42 »).
  Si tu ne trouves pas : écris « inconnu ». Ne mets jamais une estimation à la place.
- Ne donne PAS le cours, ni les ratios du jour (PER, P/FCF, rendement…) : mon appli les lit en direct sur TradingView.
- N'invente aucun lien internet. Pour les vidéos : décris l'extrait et où le chercher.
- Mots simples, phrases courtes : 15 mots maximum par champ texte, sauf « comment_elle_gagne » (3 phrases maximum).
- Les champs « preuve » sont des FAITS, pas des opinions. Tes opinions vont SEULEMENT dans « verdict_chatgpt »
  et dans « note_proposee » (elles resteront cachées jusqu'à la fin du live).
- Montants dans la devise des comptes de l'entreprise, avec l'unité (M€, Md$…).

Réponds UNIQUEMENT avec ce bloc JSON rempli, sans texte autour :

{
  "contrat": "wolf-live/1",
  "type": "entreprise",
  "meta": { "entreprise": "", "symbole_tradingview": "PLACE:CODE", "pays": "", "devise_des_comptes": "",
            "exercice_de_reference": "", "saison": "", "date_analyse": "AAAA-MM-JJ" },

  "etape1_metier": {
    "une_phrase": "ce qu'elle fait, compris par un enfant de 12 ans",
    "trois_mots": ["", "", ""],
    "comment_elle_gagne": "3 phrases maximum"
  },

  "metier_detail": {
    "activites": [ { "nom": "ex. Agriculture", "part_du_ca_pct": "", "ca": "", "detail": "ses produits, en mots simples", "source": "" } ],
    "marques_grand_public": [ { "marque": "", "produit": "ex. sel de table, pastilles pour adoucisseur", "pays": "" } ],
    "part_de_marche": [ { "marche": "", "part": "", "rang": "ex. 5e mondial", "concurrents": "", "source": "" } ],
    "ventes_par_region": [ { "region": "", "part_pct": "", "source": "" } ]
  },

  "acquisitions": {
    "strategie_en_une_phrase": "comment elle grandit : seule, par rachats, ou en vendant des morceaux",
    "operations": [
      { "annee": "", "type": "UN parmi : achat | vente | en_cours | fusion", "nom": "l'entreprise ou l'activité concernée",
        "montant": "prix payé ou reçu, avec l'unité (ou « inconnu »)", "multiple": "ex. 7 × l'EBITDA (si publié)",
        "quoi": "ce qu'elle a acheté ou vendu, en mots simples", "resultat": "ce que c'est devenu (réussite, dépréciation, revente…)", "source": "" }
    ]
  },

  "visuels_a_trouver": [
    { "etape": "metier", "quoi": "ce qu'on doit voir (ex. un chariot élévateur électrique dans un entrepôt)", "pourquoi": "ce que ça fait comprendre",
      "ou_chercher": "ex. médiathèque presse du site officiel, rapport annuel p. 12 — JAMAIS de lien internet" }
  ],

  "etape2_devinettes": [
    { "question": "", "reponse": "", "unite": "", "comparaison_parlante": "ex. soit 23 M€ par jour", "source": "" }
  ],

  "etape3_pourquoi_bas": [
    { "raison": "UNE parmi : prix_matiere_premiere | demande_chine | resultats_rates | dette | politique | acquisition | secteur_oublie | probleme_production | taux | concurrence | autre",
      "en_clair": "", "preuve": "", "chiffre": "", "date": "", "source": "",
      "propre_a": "societe | tout_le_secteur", "nature": "passagere | durable" }
  ],
  "etape3_fausses_pistes": [ { "idee_recue": "", "pourquoi_c_est_faux": "", "source": "" } ],

  "etape4_fosse": [
    { "type": "UN parmi : marque | couts_bas | brevets | reseau | couts_de_changement | actifs_uniques | reglementation | aucun",
      "preuve": "", "source": "" }
  ],

  "etape5_valorisation": {
    "type_entreprise": "UN parmi : cash_regulier | investit_enormement | cyclique | financiere",
    "pourquoi_ce_type": "cyclique = résultats qui suivent un cycle (matières premières, auto, chimie, acier…) : l'appli calcule alors elle-même le FCF normalisé sur 7 ans, la base ci-dessous sert seulement de contrôle",
    "base": { "nom": "ex. EBITDA moyen 5 ans par action", "valeurs_par_annee": [ { "annee": "", "valeur": "" } ], "source": "" },
    "dette_nette": { "valeur": "", "nombre_actions": "", "source": "" },
    "multiples_historiques": { "bas": "", "median": "", "haut": "", "periode": "", "source": "" },
    "multiples_concurrents": [ { "nom": "", "multiple": "", "source": "" } ]
  },

  "etape6_catalyseurs": [
    { "evenement": "", "date": "AAAA-MM-JJ ou mois", "pourquoi_ca_peut_faire_monter": "", "probabilite": "faible | moyenne | forte", "source": "" }
  ],

  "etape7_risques": [
    { "rang": 1, "risque": "", "chiffre_exposition": "", "signal_a_surveiller": "", "source": "" }
  ],

  "etape8_technique": {
    "niveaux_cles_cites_par_la_presse": "laisse vide si tu n'as pas de source : mon appli calcule le reste"
  },

  "etape9_wolf_score": {
    "avantage_competitif": [
      { "critere": "Pouvoir de fixation des prix", "points": 5, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Coûts de transfert, fidélité client", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Avantage de coûts, échelle", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Différenciation, actifs uniques", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Position dans la chaîne de valeur", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Barrières à l'entrée", "points": 4, "preuve": "", "source": "", "note_proposee": 0 }
    ],
    "qualite_economique": [
      { "critere": "Croissance organique", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Marges, rentabilité opérationnelle", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "ROIC", "points": 6, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Conversion du bénéfice en free cash flow", "points": 5, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Récurrence, visibilité des revenus", "points": 3, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Résilience des résultats", "points": 3, "preuve": "", "source": "", "note_proposee": 0 }
    ],
    "bilan_et_resilience": [
      { "critere": "Structure de dette", "points": 5, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Liquidité", "points": 3, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Résilience en crise", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Besoin en capital", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Risque de refinancement", "points": 4, "preuve": "", "source": "", "note_proposee": 0 }
    ],
    "management_et_capital": [
      { "critere": "Allocation du capital", "points": 5, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Rendement des investissements et acquisitions", "points": 4, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Discipline financière", "points": 3, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Alignement avec les actionnaires", "points": 3, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Gouvernance et transparence", "points": 3, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Vision stratégique", "points": 2, "preuve": "", "source": "", "note_proposee": 0 }
    ],
    "croissance_future": [
      { "critere": "Marché adressable", "points": 3, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Réinvestissement rentable possible", "points": 3, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Tendances structurelles", "points": 2, "preuve": "", "source": "", "note_proposee": 0 },
      { "critere": "Durabilité du modèle", "points": 2, "preuve": "", "source": "", "note_proposee": 0 }
    ]
  },

  "verdict_chatgpt": {
    "verdict": "UN parmi : opportunite | a_surveiller | piege",
    "note_sur_100": 0,
    "prix_juste_ordre_de_grandeur": "",
    "en_une_phrase": ""
  },

  "extraits_video_conseilles": [
    { "etape": 1, "quoi": "", "ou_chercher": "ex. chaîne YouTube officielle, conférence de résultats T3 2026", "pourquoi_c_est_parlant": "" }
  ],

  "a_dire": [ { "etape": 1, "note": "une idée à dire, 15 mots maximum" } ],

  "a_verifier": ["tout ce dont tu n'es pas sûr, et pourquoi"]
}

Visuels : 4 à 8, dont au moins 3 pour l'étape "metier" (ses produits, ses usines ou ses sites, ses clients en train
de s'en servir), et 1 ou 2 pour d'autres étapes (ex. une carte de ses sites pour les risques). Décris seulement : ne
mets aucun lien, quelqu'un d'autre ira chercher les vraies images sur les sites officiels.
Quantités attendues : 3 devinettes, 3 à 6 raisons « pourquoi bas » et 1 à 2 fausses pistes, 1 à 3 fossés,
2 à 4 catalyseurs dans les 6 prochains mois, 3 à 5 risques, 2 à 3 extraits vidéo, une note « à dire » par étape.
Métier : TOUTES ses activités publiées (avec leur part du chiffre d'affaires) et TOUTES ses marques connues du grand
public, même les petites (ex. pour un groupe de sel : sel de table, sel lave-vaisselle, pastilles de piscine).
Acquisitions : les 3 à 6 opérations marquantes des 15 dernières années (achats ET ventes, y compris celles en cours).
Aucune ? Laisse « operations » vide et dis-le dans « strategie_en_une_phrase » : n'invente rien.
Wolf Score : un critère sans preuve trouvée = preuve « inconnu », et note_proposee = la moitié des points.
```

---

## Pourquoi ces deux prompts tiennent la route

- **Ton prompt habituel ne change pas** : ta méthode et ta fiche thèse restent les mêmes. Le prompt LIVE ne fait
  que ranger la même analyse dans l'ordre du live et compléter les trous.
- **Le Wolf Score est celui du skill wolf-analyse**, critère par critère et avec les mêmes points. Les « preuves »
  deviennent les rappels affichés à côté de chaque critère à l'étape 9. Les « notes proposées » restent cachées et
  servent au verdict de ChatGPT révélé à la fin.
- **Les choix fermés** (« UN parmi : … ») permettent à l'appli de cocher la bonne case toute seule et de garder les
  textes courts à l'écran.
- **Contrôle à la réception** (fait par Claude, puis par l'appli) : une preuve sans source, un chiffre sans page, un
  catalyseur sans date ou un lien internet = signalé « à vérifier » dans le mode préparation, jamais affiché en silence.
