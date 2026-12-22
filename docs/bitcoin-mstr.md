# Tableau de bord MSTR (Strategy) et méthode Bitcoin

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

### Tableaux de bord sur mesure — MSTR (fait, 2026-12-05)
Sous-onglet « 📟 Tableau de bord » d'Analyse (`#pageTableauBord`, `js/tableau-de-bord.js` = `window.TDB`, CSS `.tdb-*`), bouton visible
SEULEMENT si l'entreprise affichée a un tableau de bord (registre `DASHBOARDS`, détection par symbole TradingView ; `TDB.onCompany` appelé
par `renderCompany`). Premier : Strategy (on tape MSTR → fiche TradingView NASDAQ:MSTR). Choix de l'utilisateur : « la vraie NAV, pas de
trucs bizarres » → **NAV nette = BTC × prix + trésorerie − dette convertible − préférentielles (nominal, STRE en € au taux du jour) ÷ actions
de BASE** ; mNAV Strategy (EV ÷ BTC) et simple (capi ÷ BTC) affichées à côté ; cascade de l'effet des préférentielles ; BTC point mort ;
scénarios prix du BTC × multiple de l'actif net (localStorage `wolfTdbMstr`, dans `KEYS`; valeurs proposées par Claude le 2026-12-05 avec leur justification sous chaque carte : 30 000 $ × 0,9 / 60 000 $ × 1,15 / 100 000 $ × 1,4 ; changer `DEF_V` dans le code remet tout le monde sur de nouvelles valeurs par défaut) ; graphiques BTC détenus / sats par action,
cours vs valeur des BTC par action (multiple brut, depuis 2021), achats par mois ; tables préférentielles / convertibles / 129 achats.
**Données** : `data/tableaux-de-bord/mstr.json`, relevé par Claude sur strategy.com (données Next.js `/_next/data/<build>/en/{ledger,debt,
credit/risk,shares}.json`, lues DANS LE NAVIGATEUR : le terminal reçoit 403). « mets à jour MSTR » = relire ces pages et réécrire le fichier.
Cours en direct TradingView (NASDAQ:MSTR, BITSTAMP:BTCUSD, FX_IDC:EURUSD, NASDAQ:STRC/STRF/STRK/STRD). BTC : `from=2018` car
`tv_history.py` compte 0,75 barre par jour (crypto 7 j/7). Atelier : dossier « Strategy » rangé Finance › Trésorerie Bitcoin.

**Déplacé dans l'onglet VALORISATION (2026-12-05, 2e version, demande de l'utilisateur)** : méthode « ₿ Bitcoin » (`#vvBtcBtn`, visible pour MSTR
seulement, choisie d'office à l'ouverture de MSTR ; une autre entreprise retrouve sa méthode), rendu dans `#valoBtcRoot` (la page passe en
`.vv-btc-mode`, le reste de l'onglet est masqué) ; `renderValorisation` et `setValorisationMetric` sont enveloppés par `hookValo()` de
tableau-de-bord.js. Le bouton 📟 d'Analyse est masqué. Contenu : le calcul pas à pas (BTC par action × prix du BTC en direct + trésorerie −
dette − préférentielles = actif net), les 3 multiples à ne pas mélanger (cours ÷ actif net = celui des scénarios ; mNAV de Strategy = valeur
d'entreprise ÷ BTC, celui que publie strategy.com ; capitalisation ÷ BTC = multiple BRUT qui oublie la dette, ≈ 0,76× le 05/12 — à ne pas
présenter comme « l'action vaut moins que ses bitcoins »), indicateurs, scénarios en phrases, graphiques agrandissables (⤢) : cours + scénarios,
historique du multiple brut avec moyenne / médiane / plus haut / plus bas (seul historique possible : la dette n'est pas publiée semaine par
semaine), BTC détenus et sats par action, achats (points au prix payé, taille = volume, ventes en rouge, trait or = prix de revient moyen,
barres = BTC achetés par mois), ce qui passe avant l'action en barres. Le tableau des 129 achats et les tableaux de dette ont été retirés
(« je préfère un graphique »).
**Bitcoin par action (2026-12-16)** : le graphique à deux axes (BTC détenus + sats par action, jugé « bizarre ») est remplacé par
« Combien de bitcoin dans une action » à 3 vues : En satoshis (sats par action DILUÉE, plus haut et aujourd'hui marqués), En % par an
(BTC Yield de chaque année recalculé, l'année en cours depuis le 1er janvier : −6,7 % au 14/12, identique à strategy.com), BTC détenus ;
sous le graphique, l'explication chiffrée de la baisse depuis le plus haut (BTC vs actions). Le basic du 2025-06-30 publié par strategy.com
(261,3 M = classe A seule) est mis à null. L'appli ne peut PAS lire strategy.com elle-même (CORS, et le terminal reçoit 403) : la mise à
jour passe toujours par Claude dans le navigateur (`__NEXT_DATA__.buildId` puis `/_next/data/<build>/en/ledger.json` → `bitcoinData`,
signe d'une vente déduit de la baisse de `btc_holdings` ; `debt.json` → `mstrStats` = bilan du jour : cash, pref, actions, parts de chaque préférentielle).
**D'où vient l'argent (2026-12-16)** : graphique `tdbFinCanvas` (`drawFin`, par mois / trimestre) : barres empilées = argent levé par titre (MSTR, STRC,
STRF, STRK, STRD, STRE, convertibles, ventes de bitcoin), en dessous = rachats de STRC, trait vert = argent mis dans le bitcoin ; synthèse sur 3 mois.
Données = mstr.json `financement` (80 déclarations 8-K, janv. 2025 → 14/12/2026, format décrit dans `financementSource`), relevées par Claude :
URL du PDF = `sec.url` de chaque ligne du ledger ; WebFetch enregistre le PDF, puis Read (pages 2-4 : « ATM Update », « Repurchase », « USD Reserve »).
Injecter pdf.js dans une page est refusé. Une semaine sans achat de BTC n'a pas toujours de 8-K dans le ledger : pas couverte.
