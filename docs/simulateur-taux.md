# Marché › Taux et inflation

Créé le 2026-12-22 (`js/simulateur-taux.js`, `TAUX_UI`, page `#pageMacroTaux`, styles `.tx-*`). PC seulement.

- **Règle** : une réaction PASSÉE, jamais une prévision ni un conseil. Le texte de la page doit le dire. Wolf Portfolio seulement (pas de PEA ni CTO).
- **Méthode** : clôtures du vendredi depuis 2015. Hausse hebdomadaire de l'action expliquée par la variation de `FRED:DFII10` (taux réel à 10 ans), de
  `FRED:T10YIE` (inflation attendue) et par son marché (`AMEX:SPY` pour les cotations américaines et Toronto, sinon `TVC:SXXP`). 520 semaines, 260 au minimum.
  Marge d'erreur de Newey-West (4 semaines). Le chiffre est l'écart avec le marché pour un point de plus.
- **Lien solide** : effet d'au moins deux fois sa marge d'erreur, et même sens sur chaque moitié des dix ans. Sinon « lien incertain », en pâle.
- **Essai hors échantillon** du 2026-12-22 (chiffres écrits en dur dans la page) : 72 % de bon sens pour les liens solides (318 cas), 56 % pour les autres
  (709), 58 % en 2022. À refaire si la méthode change.
- **Chargement** : 12 valeurs par demande, une à la fois, en pause si la page est cachée (environ une minute la première fois). Résultat dans `wolfTauxCalc`
  (hors `KEYS`, recalculable), valable 7 jours ; le portefeuille est refait si les positions ou leurs poids changent.
- **Contrôle** : au 2026-12-18, Wolf Portfolio −3,89 (taux) et −5,08 (inflation), 68 et 73 liens solides sur 186 valeurs.
