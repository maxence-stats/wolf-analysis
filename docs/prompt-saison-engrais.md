# Prompt SAISON — Engrais et nutrition des cultures (version corrigée du 22/11/2026)

À coller tel quel dans ChatGPT (remplace l'ancienne version).

```
PROMPT SAISON — LIVE DU MARDI (Wolf Academy Invest)
Saison : Engrais et nutrition des cultures

Je prépare une saison de mon live YouTube du mardi (Wolf Academy Invest).
Le principe : sur quatre mardis, explorer une niche précise délaissée par les investisseurs. Je recherche des entreprises
solides, dont les actions restent à des prix attractifs, avec un potentiel de retournement sur les 3 à 6 prochains mois.

Secteur présélectionné : engrais et nutrition des cultures, à l'échelle mondiale.

Mission 1 — Comprendre le secteur
Découpe les engrais et la nutrition des cultures en 4 à 8 niches économiques précises. Étudie notamment : potasse,
phosphates, engrais azotés, engrais composés NPK, nutrition spécialisée des plantes, distribution et services agricoles.
Pour chaque niche, explique : ce qu'elle fabrique et à qui elle vend, ses principaux producteurs cotés, ses avantages
concurrentiels, ses coûts de production, ses facteurs cycliques, et si elle est actuellement délaissée par les investisseurs.
Précise les différences entre les entreprises intégrées et les producteurs spécialisés.

Mission 2 — Comprendre pourquoi les actions ont chuté
Recherche les raisons concrètes des corrections boursières. Étudie : les prix mondiaux de la potasse, des phosphates et de
l'azote ; le prix du gaz naturel et les coûts énergétiques ; les capacités de production et les nouvelles usines ; la demande
agricole et les revenus des agriculteurs ; les stocks chez les distributeurs ; les exportations et restrictions commerciales ;
les coûts logistiques ; les marges et les flux de trésorerie des producteurs.
Distingue trois situations :
1. Creux cyclique : les bénéfices sont temporairement faibles.
2. Problème structurel : la rentabilité pourrait rester durablement dégradée.
3. Retournement naissant : les fondamentaux commencent à s'améliorer.
Chaque affirmation importante doit avoir une source datée.

Mission 3 — Les prix en Bourse (chiffres TradingView du 22/11/2026)
Ne recherche pas les cours toi-même et ne modifie pas ces chiffres : ils viennent de TradingView.
- SQM (NYSE:SQM) : −24 % sur 1 an, −42 % sur 3 mois, −52 % sous son plus haut d'un an.
- Mosaic (NYSE:MOS) : −24 % sur 1 an, −21 % sur 3 mois, −42 % sous son plus haut d'un an, −89 % sous son record.
- ICL (NYSE:ICL) : −25 % sur 1 an, −28 % sur 3 mois, −41 % sous son plus haut d'un an.
- Yara (OSL:YAR) : +5 % sur 1 an, −11 % sur 3 mois, −36 % sous son plus haut d'un an.
- K+S (XETR:SDF) : +10 % sur 1 an, −20 % sur 3 mois, −33 % sous son plus haut d'un an, capitalisation 2,4 Md€.
- Nutrien (NYSE:NTR) : +14 % sur 1 an, −14 % sur 3 mois, −25 % sous son plus haut d'un an.
- CF Industries (NYSE:CF) : +47 % sur 1 an, −9 % sur 3 mois, −19 % sous son plus haut d'un an.
Sers-toi de ces chiffres pour juger qui est vraiment délaissé. Une industrie en baisse ne veut pas dire que toutes ses
actions sont bon marché : CF Industries et Nutrien montent sur un an. Ne sélectionne pas une entreprise simplement parce que
son secteur est cyclique. Tu peux proposer d'autres producteurs cotés que ceux de cette liste (indique alors leur symbole
TradingView, je vérifierai leurs cours moi-même).

Mission 4 — Rechercher la qualité
Pour chaque entreprise : position concurrentielle mondiale, avantages de coûts ou d'accès aux ressources, qualité des actifs
et des réserves, diversification géographique, endettement et échéances, investissements de maintenance, free cash-flow
historique, capacité à survivre à un cycle défavorable, risques de dilution, qualité de la direction et de l'allocation du
capital. Distingue les entreprises solides temporairement pénalisées des entreprises structurellement fragiles.

Mission 5 — Première présélection de valorisation
Ne réalise pas de DCF et ne donne pas les multiples actuels (mon application les lit en direct sur TradingView).
Pour chaque candidate, recherche dans les rapports annuels : la dette nette, l'EBITDA et le free cash-flow des 7 derniers
exercices, et les éléments qui faussent les comparaisons (cession, acquisition, banque intégrée, changement de périmètre).
L'objectif est d'identifier les entreprises qui méritent une analyse détaillée. Ne conclus jamais qu'une entreprise est
sous-valorisée uniquement parce que son action a chuté. Si les données sont insuffisantes, écris « inconnu ».

Mission 6 — Choisir la niche de la saison
Choisis la niche qui présente le meilleur équilibre entre : plusieurs entreprises cotées encore déprimées, des avantages
concurrentiels défendables, des bilans suffisamment solides, une possibilité de reprise des bénéfices, des valorisations
potentiellement attractives, et un sujet pédagogique intéressant pour quatre lives.
La priorité est la qualité à bon prix, pas la baisse la plus spectaculaire.

Règles impératives
- Aucun chiffre inventé. Chaque fait important a une source et une date.
- Priorité aux rapports annuels, résultats trimestriels et présentations investisseurs.
- Vérifie les événements récents jusqu'au 22 novembre 2026.
- N'invente aucun lien internet.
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
  "industrie_tradingview": "Chemicals: Agricultural",
  "niches_etudiees": [
    { "niche": "", "ce_qu_elle_fait": "", "entreprises": [""], "boudee": true, "fait_date": "" }
  ],
  "secteur": "la niche choisie",
  "en_une_phrase": "",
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
    { "quoi": "", "ou_chercher": "", "duree_conseillee": "1 min max" }
  ],
  "a_verifier": [""]
}

Contraintes : 4 à 8 niches étudiées ; 3 à 5 faits expliquant la désaffection du marché ; 4 à 6 maillons dans la chaîne de
valeur ; 6 entreprises candidates (j'en retiendrai 4) ; 3 vidéos de découverte, de préférence issues des chaînes officielles.
Ne privilégie pas automatiquement Mosaic, Nutrien, Yara ou K+S : compare-les objectivement aux autres producteurs cotés.
```
