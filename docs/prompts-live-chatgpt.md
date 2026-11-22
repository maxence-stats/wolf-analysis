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

Je prépare une saison de mon live YouTube du mardi « Le Loup à contre-courant ».
Le principe : sur quatre mardis, explorer une niche précise délaissée par les investisseurs. Je recherche des entreprises
solides, dont les actions restent à des prix attractifs, avec un potentiel de retournement sur les 3 à 6 prochains mois.

Industrie de départ (classement TradingView) : [INDUSTRIE]
Chiffres TradingView du [DATE] (médiane des entreprises de plus de 2 Md$, États-Unis + Europe) : [CHIFFRES]

Mission 1 — Comprendre le secteur
Découpe cette industrie en 4 à 8 niches économiques précises (un métier précis, pas un grand secteur).
Pour chaque niche, explique : ce qu'elle fabrique et à qui elle vend, ses principaux producteurs cotés, ses avantages
concurrentiels, ses coûts de production, ses facteurs cycliques, et si elle est actuellement délaissée par les investisseurs.
Précise les différences entre les entreprises intégrées et les spécialistes.

Mission 2 — Comprendre pourquoi les actions ont chuté
Recherche les raisons concrètes des corrections boursières : prix de ce que la niche vend, coûts (énergie, matières
premières), capacités de production et nouvelles usines, demande des clients, stocks, restrictions commerciales, logistique,
marges et flux de trésorerie des producteurs.
Distingue trois situations :
1. Creux cyclique : les bénéfices sont temporairement faibles.
2. Problème structurel : la rentabilité pourrait rester durablement dégradée.
3. Retournement naissant : les fondamentaux commencent à s'améliorer.
Chaque affirmation importante doit avoir une source datée.

Mission 3 — Les prix en Bourse (chiffres TradingView du [DATE])
Ne recherche pas les cours toi-même et ne modifie pas ces chiffres : ils viennent de TradingView.
[LISTE]
Sers-toi de ces chiffres pour juger qui est vraiment délaissé. Une industrie en baisse ne veut pas dire que toutes ses
actions sont bon marché. Ne sélectionne pas une entreprise simplement parce que son secteur est cyclique. Tu peux proposer
d'autres entreprises cotées que celles de cette liste (indique leur symbole TradingView, je vérifierai leurs cours moi-même).

Mission 4 — Rechercher la qualité
Pour chaque entreprise : position concurrentielle mondiale, avantages de coûts ou d'accès aux ressources, qualité des actifs,
diversification géographique, endettement et échéances, investissements de maintenance, free cash-flow historique, capacité
à survivre à un cycle défavorable, risques de dilution, qualité de la direction et de l'allocation du capital.
Distingue les entreprises solides temporairement pénalisées des entreprises structurellement fragiles.

Mission 5 — Première présélection de valorisation
Ne réalise pas de DCF et ne donne pas les multiples actuels (mon application les lit en direct sur TradingView).
Pour chaque candidate, recherche dans les rapports annuels : la dette nette, l'EBITDA et le free cash-flow des 7 derniers
exercices, et les éléments qui faussent les comparaisons (cession, acquisition, banque intégrée, changement de périmètre).
Ne conclus jamais qu'une entreprise est sous-valorisée uniquement parce que son action a chuté. Donnée absente : « inconnu ».

Mission 6 — Choisir la niche de la saison
Choisis la niche qui présente le meilleur équilibre entre : plusieurs entreprises cotées encore déprimées, des avantages
concurrentiels défendables, des bilans suffisamment solides, une possibilité de reprise des bénéfices, des valorisations
potentiellement attractives, et un sujet pédagogique intéressant pour quatre lives.
La priorité est la qualité à bon prix, pas la baisse la plus spectaculaire.

Règles impératives
- Aucun chiffre inventé. Chaque fait important a une source et une date.
- Priorité aux rapports annuels, résultats trimestriels et présentations investisseurs.
- Vérifie les événements récents jusqu'au [DATE].
- N'invente aucun lien internet. Pour les vidéos, décris ce qu'il faut chercher.
- Actions cotées uniquement, capitalisation supérieure à 2 milliards sauf exception clairement justifiée.
- Europe et États-Unis de préférence, sans exclure les leaders mondiaux.
- N'invente pas l'éligibilité PEA : true si vérifiée, false si non éligible, "inconnu" sinon.
- Mots simples et phrases courtes. Sépare les faits vérifiés des hypothèses.

Format de sortie
Écris d'abord ton analyse (missions 1 à 6), en français simple. Termine ensuite par ce bloc JSON rempli
(15 mots maximum par champ du JSON) :

{
  "contrat": "wolf-live/1",
  "type": "saison",
  "industrie_tradingview": "[INDUSTRIE]",
  "niches_etudiees": [
    { "niche": "", "ce_qu_elle_fait": "", "entreprises": [""], "boudee": true, "fait_date": "" }
  ],
  "secteur": "la niche choisie",
  "en_une_phrase": "ce que fait cette niche, pour quelqu'un qui n'y connaît rien",
  "pourquoi_boude": [
    { "fait": "", "chiffre": "", "source": "" }
  ],
  "chaine_de_valeur": [
    { "maillon": "", "ce_qui_s_y_fait": "", "exemples_entreprises": [""] }
  ],
  "candidates": [
    { "nom": "", "symbole_tradingview": "PLACE:CODE", "pays": "", "eligible_pea": "inconnu",
      "ce_qu_elle_fait": "", "pourquoi_elle_est_basse": "", "pourquoi_elle_peut_etre_solide": "" }
  ],
  "videos_decouverte": [
    { "quoi": "ce qu'on voit (ex. une mine à ciel ouvert filmée par drone)", "ou_chercher": "", "duree_conseillee": "1 min max" }
  ],
  "a_verifier": ["ce dont tu n'es pas sûr"]
}

Contraintes : 4 à 8 niches étudiées ; 3 à 5 faits expliquant la désaffection du marché ; 4 à 6 maillons dans la chaîne de
valeur ; 6 entreprises candidates (j'en retiendrai 4) ; 3 vidéos de découverte, de préférence issues des chaînes officielles.
Compare objectivement toutes les entreprises : ne privilégie pas celles de la liste de la mission 3.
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
