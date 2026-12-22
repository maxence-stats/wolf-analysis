# Publications et logo

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

### Logo, paniers, publications (2026-11-11)
- **Logo unique = tête de loup `data/wolf-tete.png`** (fournie par l'utilisateur, « garde celui-ci pour tout le site ») : barre de
  marque, pieds de zoom, exports, `WOLF_LOGO_URL`, icônes de l'appli (`icons/`, fond #0D1013). Plus de logo postimg.
- **Paniers d'export 🧺 masqués** (CSS en fin de style.css, code conservé) : les publications passeront par un onglet dédié.
- **Onglet « 📣 Publications » (fait, 2026-11-11, `js/publications.js`, CSS `.pb-*`, page `#pagePublications`)** : 15 modèles
  (Portefeuille : transaction, récap semaine/mois, composition, bilan des positions, dividende versé, publication des résultats,
  performance d'une action ; Entreprises : valorisation, classement comparatif, duel 1 000 €, historique d'un chiffre ; Agenda :
  résultats à venir, verdict, bonnes affaires du secteur, carte de l'Atelier). Posts DESSINÉS sur canvas (PNG 1080 px, carré
  1080 / portrait 1350 / story 1920), blocs à hauteur connue répartis par `compose()` (une liste perd des lignes si ça déborde).
  **Style VALIDÉ le 2026-11-11 (maquette https://claude.ai/artifact/BJeSzekJZektRW5WmngoaG)** : titres Anton en capitales SANS
  ACCENTS (`up()`), surlignage or (sous-titre), logos en grand (tuile arrondie ou rond + anneau or, badges 1-2-3), gros chiffres
  Anton, fond uni #121418 à quadrillage léger, signature DISCRÈTE en bas (tête de loup + « Wolf Academy Invest », sans pastille).
  Rejeté : Roboto Slab / Lora / JetBrains Mono, petites étiquettes espacées, filets (« trop Claude Code »). Récap = barres Wolf vs
  CAC 40 vs S&P 500 + logos des opérations. Logos TradingView chargés en CORS (jamais d'image sans CORS : sinon export impossible).
  **Ajouts (2026-11-11, suite)** : PLUS de quadrillage ; 4 thèmes au choix (`THEMES` : Nuit, Blanc, Beige, Or — surlignage inversé
  noir/or sur fond clair, `setTheme()`) ; TOUS les textes et chiffres d'un post sont modifiables (`P.t(clé, libellé, valeur)` dans
  chaque bloc, panneau « ✏ Modifier les textes et chiffres », corrections dans `ui.opts.ov`, effacées si on change de donnée) ;
  `P.info` = encadré de vérification (source des chiffres ; pour les résultats : « à vérifier sur le communiqué » + chiffres bruts) ;
  Valorisation : source AU CHOIX, « Prix par secteur » (ta simulation : pessimiste / réaliste / optimiste, `PRIX_UI.pubItems().sc`)
  ou « Fiche Analyse » ; Performance d'une action affiche le logo. Thème par défaut : BEIGE (choix de l'utilisateur).
  **Règles de l'utilisateur (2026-11-11)** : Transaction = performance en % + dates d'achat et de vente (durée), JAMAIS de montant
  en euros ni de « % par an » ; les posts « Prix par secteur » (ex-« bonnes affaires ») et Valorisation prennent les chiffres SAISIS
  dans Prix par secteur, scénario CHOISI par l'utilisateur, entreprises cochées par lui (rien d'estimé par l'appli ; `P.info`
  détaille base × multiple) ; Résultats à venir sans BPA attendu. `compose()` garantit qu'aucun bloc ne passe sous la signature
  (blocs réductibles via `shrink()`, vérifié sur 16 cas × 3 formats avec `canvas._layout`).
  WOLF PORTFOLIO SEULEMENT (jamais PEA/CTO). Boutons « 📤 » : journal et mois par mois du Wolf (mes-portefeuilles), tag
  « 📤 Publier » de l'onglet Analyse, menu ⋯ d'une carte de l'Atelier, en-tête de secteur de Prix par secteur ->
  `WOLF_PUB.open(modèle, réglages)`. Réglages gardés par modèle (localStorage `wolfPubPrefs`, simple confort).
  Données exposées pour ça : `PRIX_UI.pubItems()`, `ATELIER_UI.tvRowsFor`. Serveur v=18 : snapshot + champs résultats. TradingView donne `earnings_release_next_date`, `earnings_per_share_forecast_next_fq`,
  `revenue_forecast_next_fq`, et après publication `eps_surprise_percent_fq` (verdict « Battu / Manqué » possible).
