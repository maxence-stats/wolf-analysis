# Données de l’utilisateur et sauvegardes

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

Voir aussi : Portefeuille IA (`docs/portefeuille-ia.md`), Atelier (`docs/atelier.md`), Cerveau numérique (`docs/cerveau.md`), coffre chiffré du téléphone (`docs/telephone.md`).

- **Sauvegardes renforcées (2026-11-11, serveur v=17, `js/sauvegardes.js`)** — demande de l'utilisateur : « aucune de mes infos ne
  doit se supprimer, peu importe le problème ». En plus de l'existant : copies datées élaguées en gardant TOUJOURS la dernière de chaque
  jour (`Prune-StoreBackups`) ; copie à part jamais élaguée avant une restauration (en-tête `X-Wolf-Restore: 1`) ou si un fichier perd
  plus de 40 % de sa taille (`Save-SpecialCopy`, « avant-reduction ») ; fichier principal illisible = mis de côté (« corrompu ») et
  remplacé automatiquement par la dernière copie valide à la lecture ; copie Documents gardée 3 ans ; `POST /api/store/rescue` = fichier
  de SECOURS (dossier `secours/`, sans contrôle de révision) écrit par `window.wolfRescue()` quand un enregistrement est refusé
  (atelier, portefeuilles, prix, objectifs, multiples) ; `GET /api/store/backups` + `GET /api/store/backup` + panneau « 🛟 Sauvegardes »
  (liste, résumé de chaque copie, « Revenir à cette copie » en 2 clics). Limite restante : tout est sur le disque C: (OneDrive présent
  mais vide, D: vide). **Copie hors du PC (2026-11-14) : Google Drive pour ordinateur synchronise `Documents\Wolf Analysis - sauvegardes`**
  (portefeuilles, objectifs, multiples, atelier + images, studio, prix, Portefeuille IA). Ce qui ne vit que dans le navigateur
  **Données du navigateur dans un fichier (2026-11-14, serveur v=23, `js/stockage-fichier.js`, chargé AVANT app.js)** : les rubriques
  localStorage de Watchlist, Tier list, Alertes, Idées, Revue, Dividende, Construction, Concurrents, scores, Wolf Labo, réglages Valorisation,
  achats IA en attente… (liste `KEYS`) sont recopiées dans le store `navigateur` (`data/mes-portefeuilles/navigateur.json`,
  `{version, revision, keys:{rubrique:{v: texte localStorage, at: ms}}}`), donc aussi dans Documents → Google Drive. `Storage.prototype.setItem`
  est intercepté (envoi 1,5 s après). Au démarrage, une rubrique plus récente dans le fichier (autre navigateur / port / navigateur vidé)
  est remise dans localStorage puis la page se recharge UNE fois. Le plus récent gagne, rubrique par rubrique (`wolfFichierSyncMeta`).
  Le serveur refuse toute rubrique disparue non déclarée. Toute NOUVELLE rubrique localStorage de données utilisateur doit être ajoutée à `KEYS`.
  Seul le Cerveau numérique (IndexedDB, non utilisé pour l'instant) reste hors fichier.
- **Corbeille** : une opération supprimée part dans `D.trash` (même fichier) avec sa copie Wolf ; « ↶ Annuler » juste après,
  ou « ↶ Restaurer » depuis la corbeille sous le journal (`restore(group)`).
- **Copie MENSUELLE** (serveur v=11, `Ensure-MonthlySnapshot`) : au premier accès de chaque mois (démarrage, lecture ou
  enregistrement), `<dossier>\mensuel\<nom>-AAAA-MM.json` est figé AVANT toute modification du mois, pour portefeuilles,
  multiples, objectifs et le Portefeuille IA, dans le projet ET dans `Documents\Wolf Analysis - sauvegardes`. Jamais purgé.
- **Objectifs de valorisation dans un FICHIER** (`data/mes-portefeuilles/objectifs.json`, nom de store `objectifs`) : objectifs
  enregistrés + réglages en cours des curseurs (`courant[nom][metric]`, sauvés 1,5 s après chaque modification via
  `markScenarioEdited()`, repris en priorité à la réouverture) + corbeille `supprimes` (« ↶ Annuler »). localStorage n'est plus
  qu'une copie ; au chargement tout ce que le navigateur avait est fusionné dans le fichier (`dedupeObjectifs`).
