# Ma vidéo (une fiche par vidéo) et Mes pubs

Codé le 2026-12-23 d'après la maquette validée https://claude.ai/artifact/QZxo1TqpAaVFPYXTqeZFfD.
Fichiers : `js/parcours-video.js` (page `pageVideo`), `js/pubs.js` (page `pagePubs`), `js/planning.js`, CSS `.pv-*` et `.pb-*` dans
`css/cockpit.css`, images `data/pubs/`. Écrans du tournage (marché, flux, espace entreprise…) : `docs/studio.md`.

## Ma vidéo
- Une vidéo = un élément du planning. Un clic dans le calendrier ouvre sa fiche ; seuls les shorts gardent le petit formulaire du planning.
- Six étapes : Sujet, Écrans et pub, Miniature, Tournage, Publication, Shorts.
- Réglages dans `wolfPlanning.items[id].vid` : `g` (genre : hebdo, co, tops, dia, pf, libre), `co[]`, `p` (pub principale), `tv`, `abo`, `disc`, `milieu`
  (rappels, absent = réglage d'office), `v_news`, `v_abo` (loup choisi, absent = alternance selon la date), `fiche`, `mode`, `flou`, `desc`, `dec`, `tours[]`.
- « Vidéo sans date » : anciens choix de `wolfVideos` (`type`, `co`, `dia`) et `libre` pour les pubs. L'hebdo garde le Sommaire du Studio comme seule source.
- Un créneau proposé n'est enregistré qu'au premier changement. « Retirer » passe par la corbeille du planning, avec « ↶ Annuler ».
- Champs de texte : enregistrés au `change`, sans redessiner la page (sinon le clic en cours sur un bouton est perdu).

## Opportunités et dangers (genre `tops`, 2026-12-23)
- Chaque entreprise de `vid.co` porte `cote` (`bon` ou `mauvais`), 5 au plus par camp. `vid.ordre` : `alt` (une sur deux, d'office), `altd`, `bons`, `mauvais`,
  `libre`. `aligner` range sans changer l'ordre à l'intérieur d'un camp. Une flèche dans la liste complète passe en `libre`.
- `vid.divi` (case « Vidéo sur les dividendes ») : vue Dividende en premier (touches 1 à 6), rendement à la conclusion, idées tirées du Classement (Solide / Fragile).
  Chiffres et verdict : `CLASSEMENT_UNIVERS.lireDividendes`, rien n'est recalculé. Sans la case : idées = « À acheter » et « trop » de Wolf Univers.
- L'accroche (`accrocheTops`) est une scène de 1600 × 900 comme les pubs : loup `pointe.webp`, cartes « ? » vertes et rouges. Son titre remplace la ligne du haut.
- « On construit le portefeuille » (étape `ptf`, avant la conclusion, retirable) : on clique une entreprise, elle entre dans le camembert. Rangé dans `vid.ptf`
  { cap, egal, L:[{sym,p}] } : un exemple propre à la vidéo, jamais ses vrais comptes ni la page Dividendes. Calculs dans `calculPtf`, total de 100 % au plus.
- L'accroche annonce les nombres, jamais les noms. Les chapitres YouTube, eux, donnent « Opportunité : nom ».

## Vues d'une entreprise pendant le tournage (2026-12-23)
- Prix (`lesPrix`) : courbe du cours et ses trois scénarios en dégradé, même dessin que la page Analyse. Les anciennes pastilles sur une barre ont été jugées moches.
- Chiffres : 11 cartes, dont le dividende de chaque année (`divAns`) : montant dans la monnaie du cours et % du cours de fin d'exercice (cours ajusté des divisions, pas des
  dividendes). L'historique TradingView est dans la monnaie du cours (livres si le cours est en pence) ; `fundamental_currency_code` répond toujours USD, ne pas s'y fier.
  Le contrôle compare le dernier dividende en dollars au taux de change ; en cas de doute, montant seul sans pourcentage.

## Ordre à la main (2026-12-23)
- « Ma vidéo, dans l'ordre » : chaque ligne, pubs comprises, se glisse ou se déplace avec les flèches (`bouger`). Rangé dans `vid.pos[genre]` : une suite de lignes
  où `*` = une entreprise. L'ordre des entreprises reste celui de `co` (ou du sommaire). `placer` l'applique à l'ordre automatique (`auto`).
- « Revenir à l'ordre automatique » efface `pos` pour ce genre. Les règles ci-dessous ne valent que tant qu'il n'a rien déplacé.

## Place des pubs (`etapes`)
- Pub principale après la première séquence, puis tout à la fin. Par défaut : hebdo = newsletter, entreprise, opportunités et diaporama = fiche, portefeuille et sujet libre = Discord.
- TradingView : avant le graphique (diaporama), après la première entreprise (co), avant les entreprises (hebdo, portefeuille). Écarté de la pub principale quand c'est possible.
- Rappels `nl` (newsletter après la conclusion, oui d'office) et `fi` (fiche au milieu, non d'office) : plusieurs pubs dans une vidéo, sa demande du 2026-12-23.
  Sans effet si c'est déjà la pub principale. Newsletter et fiche ont le même lien : les deux lignes restent dans la description.
- Version « Le bouton rouge » : grand bouton dessiné en CSS (`.pb-rg`), pressé par le loup net `pointe.webp`. L'ancien `bouton.webp` était une vignette
  d'environ 300 px agrandie, donc floue : ne pas la remettre (aucune version plus grande dans la banque d'images).
- « Abonne-toi à la chaîne » avant la conclusion, Discord après. Bandeau de 10 s au milieu si le contenu dépasse 8 minutes.
- Pas de masterclass pour l'instant (son choix). OBS filme tout l'écran : aucune note à côté des écrans.

## Mes pubs (`js/pubs.js`)
- Textes et liens d'origine dans `BASE` ; `wolfPubs` (dans `KEYS`) ne garde que ce qu'il a changé. `[l'entreprise]` est remplacé par le nom.
- La fiche montrée est la vraie fiche thèse de l'entreprise (store `fiches`), choix manuel possible. Sans fiche : ses dernières fiches en éventail ; aucune
  fiche du tout : écran newsletter. Prix et décision floutés d'office.
- Écrans de 1600 × 900 mis à l'échelle par `PUBS.poser`. Style : fond gris, loup détouré, très peu de texte, jaune #EAF94A, cadre or. Ne pas en ajouter.
- « Vérifier le lien » dit seulement que le site répond (le navigateur ne peut pas lire la page d'un autre site).
- Offre TradingView (15 $ sur le 2e abonnement) : conditions à vérifier par lui dans son compte partenaire, surtout pour l'abonnement annuel.

## Après le tournage
- Le tournage note l'heure de chaque écran (`run.jal`), gardé dans `tours` (3 derniers, plus d'une minute). Chapitres = vraies minutes, jamais une estimation.
  Décalage par pas de 5 s si OBS a démarré avant ou si une intro est ajoutée.
- « Copier la demande pour Claude » précise que les pubs sont DÉJÀ filmées : sans cela, wolf-montage en remet une deuxième fois.
- Shorts : `STUDIO_UI.openShort` avec la fiche, le lien, l'entreprise ou la miniature déjà remplis. Miniature : `STUDIO_UI.nouvelleMini(entreprise, date)`.
