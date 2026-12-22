# Ouvrir l’appli, serveur, port

> Texte déplacé tel quel depuis CLAUDE.md le 2026-12-22. En cas de contradiction, la note la plus récente gagne, et les règles de CLAUDE.md passent avant tout.

## Comment ouvrir l'appli (IMPORTANT — ne plus ouvrir `index.html` directement)

L'utilisateur ouvrait `index.html` en double-clic (`file://`), ce qui l'exposait de façon
répétée et à répétition à des versions périmées en cache (voir "Cache navigateur
agressif" dans Pièges techniques) — `file://` n'a aucun mécanisme HTTP de cache-control,
donc aucun fix embarqué dans la page elle-même ne peut garantir un contenu frais. Fix
définitif : un raccourci Bureau **« Wolf Analysis »** (créé via PowerShell/WScript.Shell,
pointe vers `Lancer Wolf Analysis.bat` à la racine du dépôt) lance un petit serveur HTTP
local (`.claude/static-server.ps1`, port préféré 8189, démarré en arrière-plan s'il ne
tourne pas déjà — vérifié par un test de connexion TCP avant de le relancer) puis ouvre
`http://localhost:<port>/` dans **Google Chrome** (demande de l'utilisateur, 2026-11-21 : jamais Edge ; repli sur le
navigateur par défaut si Chrome est absent). Le bouton « 🌐 Publier en ligne » pousse sur `master` (`push origin HEAD:master`,
serveur v=25) : c'est `master` que GitHub Pages sert au téléphone, quelle que soit la branche de travail. Le serveur envoie
`Cache-Control: no-cache` + `ETag` sur chaque fichier (depuis v30, voir plus bas) : une version
périmée devient structurellement impossible tant que ce raccourci est utilisé.
**L'utilisateur doit désormais toujours utiliser ce raccourci, plus jamais `index.html`
en direct.** Si le raccourci Bureau disparaît, le recréer avec le même script
PowerShell (`WshShell.CreateShortcut`, cible = `Lancer Wolf Analysis.bat`).
**Port auto-réparant (ne plus coder un port en dur "en espérant qu'il tienne") :**
Windows exclut périodiquement certaines plages de ports (réservées dynamiquement,
notamment par Hyper-V/WSL NAT — vérifiable via `netsh interface ipv4 show
excludedportrange protocol=tcp`), ce qui a déjà rendu 3 ports fixes successifs
injoignables (8091 le 2026-09-01, 8137 le 2026-09-05, 8189 le 2026-09-06 — même
symptôme à chaque fois : le raccourci "ne fonctionne plus" car `HttpListener.Start()`
lève une exception silencieuse dans une fenêtre cachée). `static-server.ps1` tente
maintenant son port préféré (8189) puis, si le bind échoue, demande à l'OS un port
libre garanti (`TcpListener` sur le port 0) et bascule dessus automatiquement — le
port RÉELLEMENT utilisé est toujours écrit dans `.claude/server-port.txt`, relu par
`Lancer Wolf Analysis.bat` avant d'ouvrir le navigateur. Si ce bug se reproduit encore
(port 8189 à son tour exclu), **le raccourci de l'utilisateur continuera de
fonctionner tout seul** grâce à ce mécanisme, sans qu'un nouveau port soit codé en dur
par Claude. Seul `.claude/launch.json` (utilisé par l'outil de prévisualisation
navigateur de Claude, qui a besoin d'un port fixe connu à l'avance) devra être bumpé
manuellement si son port déclaré (8189) devient exclu un jour — cas rare et sans
impact pour l'utilisateur, qui passe toujours par le `.bat` auto-réparant.

## Vitesse du serveur (v30, 2026-12-22)
- La boucle traite une demande à la fois. Les demandes lentes (`/api/tv/snapshot`, `/api/tv/search`, `/api/atelier/fetch`,
  `/api/tv/history`) partent dans des fils séparés (`$slowRoutes`). L'historique n'a qu'UN fil : TradingView refuse les connexions
  multiples (429). Les lectures et enregistrements de données restent dans la boucle, un par un : ne pas les y déplacer.
- Une fonction appelée par ces demandes doit être dans `$slowFns`, une variable dans `$slowVars`, sinon elle est inconnue du fil.
- Fichiers du site : `Cache-Control: no-cache` + `ETag`. Un fichier inchangé répond 304, un fichier modifié est renvoyé.
- `/api/tv/history?stale=1` : dernière copie du disque sans interroger TradingView, avec sa date (`at`) à afficher.
- Au démarrage, la fiche d'entreprise cachée ne lit plus ni cours ni ratios (`ficheEnAttente` dans `js/app.js`) : elle le fait à l'ouverture.

## v32 (2026-12-22)
`/api/tv/fundamentals` (fil « hist ») et images identiques non réécrites. Une fonction appelée par une route lente doit être dans `$slowFns`, sinon
elle est introuvable dans le fil séparé.
