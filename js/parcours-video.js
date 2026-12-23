/* ============================================================
   MA VIDÉO ET TOURNAGE (2026-12-23, maquettes « Parcours vidéo » puis « Parcours vidéo et pubs » validées, voir docs/pubs-videos.md)
   Page #pageVideo : UNE fiche par vidéo du planning, en six étapes (Sujet, Écrans et pub, Miniature, Tournage, Publication, Shorts).
     - Réglages de la vidéo : `vid` dans l'élément du planning (`wolfPlanning`) : { g, co[], p, tv, abo, disc, nl, fi, milieu, v_news, v_abo, fiche, mode, flou,
       desc, dec, tours[], divi, ordre, pos, ptf }. « Vidéo sans date » : anciens choix de `wolfVideos` (type, co, dia) et `libre` pour les pubs. Textes et écrans : js/pubs.js.
   L'ordre des écrans, pubs comprises, se construit tout seul (etapes).
     - Analyse hebdo : les entreprises sont celles du Sommaire du Studio (STUDIO_UI.prog, studio.json). Une seule source : ce qui est
       choisi ici apparaît dans l'image du sommaire, et inversement.
     - « Au programme » EST l'image du Sommaire du Studio (PROG.render) ; Flux et Wolf Portfolio sont les VRAIS blocs de l'appli, déplacés dans
       l'écran le temps du tournage puis remis à leur place (emprunter / rendre). La semaine prochaine : seulement ce qu'il a choisi (S.suite).
   « Lancer le tournage » : un seul écran par-dessus l'appli (#pv). Barre du bas : étapes, chrono, Suite.
   Clavier : ← → changer d'étape (ou d'écran dans le diaporama), 1 à 5 (6 avec les dividendes) changer de vue, ↑ ↓ changer de valeur au marché, Échap quitter.
   Rien n'est recalculé : graphique = BOUGIES (la carte unique, déplacée), prix = Prix par secteur, thèse = Mes thèses puis fiche du loup,
   diaporama = ATELIER_UI.presenter(…, case). LECTURE SEULE, sauf le sommaire, le planning et `wolfVideos`.
   Vidéo publique : Wolf Portfolio seulement, en pourcentage. Jamais PEA, CTO, ni « je la détiens ».
   ============================================================ */
(() => {
'use strict';
const K = COCKPIT.kit, { esc, isNum, nf, sg, px, logo, tvLogo } = K, $ = id => document.getElementById(id), PAGE = 'pageVideo', LS = 'wolfVideos';
const PC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), nb = '\u00a0', norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const pc = (v, d = 1) => isNum(v) ? sg(v, d) + nb + '%' : '—', cl = v => !isNum(v) || !v ? 'dim' : v > 0 ? 'pos' : 'neg';
const IC = { ptf: 'M12 3a9 9 0 1 0 9 9h-9zM16 3.500A9 9 0 0 1 20.500 8H16z', pub: 'M4 10v4h4l8 4V6l-8 4zM19 9.500a4 4 0 0 1 0 5', acc: 'M5 5h14v10H10l-5 4z', som: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', mac: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7', uni: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', pf: 'M4 8h16v11H4zM9 8V5h6v3', flux: 'M4 8h13l-4-4M20 16H7l4 4', val: 'M4 12h16M8 8v8M16 8v8', gra: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7', dia: 'M4 5h16v11H4zM12 16v4M8 20h8', fin: 'M5 21V4M5 4h12l-2 4 2 4H5',
  g: 'M15 5l-7 7 7 7', d: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18', haut: 'M6 14l6-6 6 6', bas: 'M6 10l6 6 6-6', plein: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' };
const ic = k => `<svg class="pv-i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const T = {
  hebdo: { t: 'Analyse hebdo', s: 'Sommaire, marché, flux, Wolf Univers, Wolf Portfolio, puis mes entreprises.', q: 'Mon sommaire', h: 'Choisis les entreprises : tout le reste se cale dessus.', E: ['som', 'mac', 'flux', 'uni', 'pf', '*', 'fin'], max: 20 },
  co: { t: 'J’analyse des entreprises', s: 'De 1 à 6 entreprises, un espace pour chacune.', q: 'Mes entreprises', h: 'Elles passent dans l’ordre où tu les choisis.', E: ['som', '*', 'fin'], max: 6 },
  tops: { t: 'Opportunités et dangers', s: 'Celles qui m’intéressent, celles à éviter, dans l’ordre que je veux. Dividendes ou non.', E: ['acc', '*', 'ptf', 'fin'], max: 10 },
  dia: { t: 'Diaporama', s: 'Une seule entreprise racontée, puis sa valorisation et son graphique.', q: 'L’entreprise à présenter', h: 'Une seule à la fois. Celles qui ont déjà un diaporama sont proposées d’abord.', E: ['acc', 'dia', 'val', 'gra', 'fin'], max: 1 },
  pf: { t: 'Mon portefeuille', s: 'Le Wolf Portfolio, puis les entreprises dont tu veux parler.', q: 'Les entreprises du jour', h: 'Facultatif : celles dont tu veux parler après le portefeuille.', E: ['acc', 'pf', '*', 'fin'], max: 6 },
  libre: { t: 'Sujet libre', s: 'L’accroche, tes pubs et la conclusion. Tu montres le reste toi-même.', E: ['acc', 'fin'], max: 0 } };
const PT = { hebdo: 'hebdo', pf: 'pf', ia: 'libre', autre: 'libre' };   // type du planning -> type de vidéo
const NOM = { acc: ['L’accroche', 1 / 3], som: ['Au programme', 0.5], mac: ['Le marché', 3], flux: ['Les flux', 2], val: ['Valorisation', 2], gra: ['Graphique', 2], uni: ['Wolf Univers', 1.5], pf: ['Wolf Portfolio', 1.5], dia: ['Diaporama', 6], ptf: ['On construit le portefeuille', 3], fin: ['Conclusion', 0.5] };
const VUES = { g: 'Graphique', c: 'Chiffres', p: 'Prix', a: 'Analyse', d: 'Diaporama' };
/* Opportunités et dangers (2026-12-23) : chaque entreprise porte `cote` ('bon' ou 'mauvais') ; `ordre` range les deux camps, `divi` ajoute l'écran Dividende */
const CAMP = { bon: { un: 'Opportunité', n: 'opportunité', q: 'Mes opportunités', c: 'pos', v: 'mauvais' }, mauvais: { un: 'Danger', n: 'danger', q: 'Mes dangers', c: 'neg', v: 'bon' } }, PAR_CAMP = 5;
const ORDRES = [['alt', 'Une sur deux, opportunité d’abord'], ['altd', 'Une sur deux, danger d’abord'], ['bons', 'Les opportunités, puis les dangers'], ['mauvais', 'Les dangers, puis les opportunités'], ['libre', 'Mon ordre à moi']];
const cote = x => x.cote === 'mauvais' ? 'mauvais' : 'bon', camp = (L, c) => L.filter(x => cote(x) === c), tops = () => genre() === 'tops', divi = () => tops() && !!cfg().divi, ordre = () => ORDRES.some(o => o[0] === cfg().ordre) ? cfg().ordre : 'alt';
function aligner(L, o){   // l'ordre à l'intérieur d'un camp ne change jamais ; s'il y en a plus d'un côté, le surplus passe à la fin
  if (o === 'libre') return L.slice(); const b = camp(L, 'bon'), m = camp(L, 'mauvais'); if (o === 'bons') return b.concat(m); if (o === 'mauvais') return m.concat(b);
  const [p, q] = o === 'altd' ? [m, b] : [b, m], out = []; for (let i = 0; i < Math.max(p.length, q.length); i++) out.push(...p.slice(i, i + 1), ...q.slice(i, i + 1)); return out;
}
const nomTops = dv => 'Opportunités et dangers' + (dv ? ' : dividendes' : ''), vues = () => divi() ? Object.assign({ v: 'Dividende' }, VUES) : VUES, combien = (n, c) => n + ' ' + CAMP[c].n + (n > 1 ? 's' : '');

/* ---------- mes choix ---------- */
let vid = null, choisi = false, etp = 'sujet';   // vid : la vidéo du planning ouverte (null = vidéo sans date)
const it = () => vid ? PLANNING.item(vid) : null, cfg = () => { const i = it(); return (i ? i.vid : S.libre) || {}; };
const genre = () => { const i = it(), c = cfg(); if (!i) return S.type; return T[c.g] ? c.g : PT[i.type] || (i.sym ? 'dia' : 'co'); };
function regler(o, champs){ const c = Object.assign({}, cfg(), o); if (it()){ vid = S.cours = PLANNING.sauver(vid, Object.assign({ vid: c }, champs)); if (PLANNING.err()) mot = { t: PLANNING.err() }; } else S.libre = c; garder(); }
function poser(L){   // la liste des entreprises de cette vidéo ; la première donne son nom et son logo à la case du planning
  const g = genre(), x = L[0], seul = g === 'co' || g === 'dia'; if (!it()){ S[g] = L; return garder(); }
  regler({ g, co: L }, seul ? { sym: x ? x.sym : null, nom: x ? x.name : null, logo: x ? tvLogo(x.logoid || U(x.sym).logo) || x.logo || null : null } : {});
}
const titreV = () => { const i = it(); return i ? i.titre || (genre() === 'co' || genre() === 'dia' ? choisies().map(x => x.name).join(', ') : '') || (tops() ? nomTops(divi()) : i.type === 'video' ? T[genre()].t : PLANNING.titre(i)) : tops() ? nomTops(divi()) : T[genre()].t; };
let S = { type: 'hebdo', co: [], dia: [], ordre: [], off: {}, suite: {} }, illisible = false;
function relire(){ try { const t = localStorage.getItem(LS); if (t){ const o = JSON.parse(t); if (!o || typeof o !== 'object') throw new Error('format'); S = Object.assign({ type: 'hebdo', co: [], dia: [], ordre: [], off: {}, suite: {} }, o); if (!T[S.type]) S.type = 'hebdo'; } illisible = false; } catch(e){ illisible = true; } }   // illisible = on n'écrit pas par-dessus
function garder(){ if (illisible) return; try { localStorage.setItem(LS, JSON.stringify(S)); } catch(e){ mot = { t: 'Choix non enregistré : mémoire du navigateur pleine.' }; } }
const PR = () => window.STUDIO_UI && STUDIO_UI.prog, prog = () => PR() ? PR().list()[0] || null : null;
const rang = s => { const i = S.ordre.indexOf(s); return i < 0 ? 1e3 : i; };
function choisies(){   // [{ sym, name, logoid, tag, col }]
  const g = genre(), i = it(); if (!T[g].max) return []; if (g !== 'hebdo'){ const L = i ? cfg().co || (i.sym && (g === 'co' || g === 'dia') ? [{ sym: i.sym, name: i.nom || i.sym.split(':')[1], logoid: null, logo: i.logo }] : []) : S[g] || []; return g === 'tops' ? aligner(L.slice(0, T[g].max), ordre()) : L.slice(0, T[g].max); }
  const p = prog(), vus = new Set(); if (!p) return [];
  return (p.port || []).map(x => Object.assign({ col: 'port' }, x)).concat((p.watch || []).map(x => Object.assign({ col: 'watch' }, x))).filter(x => x.sym && !vus.has(x.sym) && vus.add(x.sym)).sort((a, b) => rang(a.sym) - rang(b.sym));
}
const wolf = () => { const s = window.MP_UI && MP_UI._state(), o = s && s.D && s.D.accounts.wolf && s.D.accounts.wolf.ops; return o && o.length ? Object.keys(MP_ENGINE.replay(o).pos) : []; };   // positions PUBLIQUES seulement
const off = k => !!(S.off[genre()] || {})[k];
const suite = () => { const p = prog(); return (p && S.suite[p.id]) || []; };   // la semaine prochaine : ses choix à lui, rangés par sommaire ; un sommaire neuf repart vide
const FIXE = { val: 'p', gra: 'g' };   // Diaporama : la même entreprise, d'abord ses prix, puis son graphique
const enCamp = (x, L) => { const c = cote(x), M = camp(L, c); return { co: x, k: 'co:' + x.sym, t: CAMP[c].un + ' : ' + (x.name || x.sym), d: 3, camp: c, rg: CAMP[c].un + (M.length > 1 ? ' ' + (M.indexOf(x) + 1) + ' sur ' + M.length : ''), vue: divi() ? 'v' : 'g' }; };
const contenu = tout => T[genre()].E.flatMap(e => FIXE[e] ? (choisies()[0] ? [{ co: choisies()[0], fixe: e, k: e, t: NOM[e][0], d: NOM[e][1], vue: FIXE[e] }] : []) : e === '*' ? choisies().map((x, i, L) => tops() ? enCamp(x, L) : { co: x, k: 'co:' + x.sym, t: x.name || x.sym, d: 3 }) : tout || !off(e) ? [{ k: e, t: NOM[e][0], d: NOM[e][1], non: off(e) }] : []);
/* les pubs : une principale (après l'accroche et tout à la fin), et des rappels */
const PUB0 = { hebdo: 'news', co: 'fiche', tops: 'fiche', dia: 'fiche', pf: 'discord', libre: 'discord' };
const pubK = () => { const p = cfg().p; return PUBS.CHOIX.includes(p) ? p : PUB0[genre()]; };
const long = () => contenu().reduce((a, e) => a + e.d, 0) >= 8, rappel = k => { const v = cfg()[k]; return v == null ? k === 'milieu' ? long() : k !== 'fi' : !!v; };
const nlFin = () => rappel('nl') && pubK() !== 'news', fiMil = () => rappel('fi') && pubK() !== 'fiche';   // deuxième pub de la vidéo : newsletter à la fin, fiche au milieu
function variante(k){ const V = PUBS.VAR[k]; if (!V) return null; const v = cfg()['v_' + k], j = Math.floor(Date.parse(((it() || {}).date || PLANNING.today()) + 'T12:00:00Z') / 864e5); return V.some(x => x[0] === v) ? v : V[Math.floor(j / (k === 'news' ? 7 : 2)) % 2][0]; }   // sans choix : les deux loups alternent d'une vidéo à l'autre
const ficheAuto = () => (tops() ? aligner(choisies(), 'bons') : choisies()).map(x => PUBS.ficheDe([x.name].concat(U(x.sym).name || []), x.sym)).find(Boolean) || null, ficheV = () => cfg().fiche && PUBS.fiches().find(f => f.id === cfg().fiche) || ficheAuto();
const ecranPub = (k, autre) => { const v = variante(k); return PUBS.ecran(k, { fiche: ficheV(), mode: cfg().mode, flou: cfg().flou !== false, v: autre && v ? PUBS.VAR[k].find(x => x[0] !== v)[0] : v }); };
const nomPub = () => { const f = ficheV(); return f ? f.entreprise : ''; }, phrase = k => PUBS.dire(k, nomPub());
/* l'ordre à la main : `pos[genre]` = la suite des lignes, '*' pour « une entreprise ». L'ordre des entreprises reste dans la vidéo : une seule source */
const estCo = e => !!e.co && !e.fixe, tok = e => estCo(e) ? '*' : !e.pub ? e.k : 'pub:' + (e.r === 'debut' || e.r === 'fin' ? e.r : e.pub), posG = () => { const p = (cfg().pos || {})[genre()]; return Array.isArray(p) ? p : null; };
function placer(A){   // une ligne arrivée depuis (rappel remis, entreprise ajoutée) se met derrière sa voisine de l'ordre automatique
  const P = posG(); if (!P) return A; const cos = A.filter(estCo), m = new Map(A.filter(e => !estCo(e)).map(e => [tok(e), e])), out = [];
  P.forEach(t => { if (t === '*'){ if (cos.length) out.push(cos.shift()); } else if (m.has(t)){ out.push(m.get(t)); m.delete(t); } });
  const der = out.map(estCo).lastIndexOf(true); if (der >= 0) out.splice(der + 1, 0, ...cos);
  A.forEach((e, i) => { if (!out.includes(e)) out.splice(i ? out.indexOf(A[i - 1]) + 1 : 0, 0, e); });
  out.forEach(e => { e.milieu = false; if (e.pub) e.s = ''; }); const C = out.filter(e => !e.non && !e.pub);   // le bandeau reste au milieu du nouvel ordre
  if (rappel('milieu')){ const h = C.reduce((a, e) => a + e.d, 0) / 2; let a = 0; const x = C.find((e, i) => { const ok = i && e.k !== 'fin' && a >= h; a += e.d; return ok; }); if (x) x.milieu = true; }
  return out;
}
const etapes = tout => { const L = placer(auto(true)); return tout ? L : L.filter(e => !e.non); };
function bouger(k, j){   // la ligne k va à la place j de la liste
  const L = etapes(true), i = L.findIndex(e => e.k === k); if (i < 0 || j < 0 || j >= L.length || i === j) return; const g = genre(), av = { pos: cfg().pos || null, ordre: cfg().ordre || null }, coAv = choisies(), ordAv = S.ordre, avant = L.map(tok).join('|');
  L.splice(j, 0, L.splice(i, 1)[0]); const cos = L.filter(estCo).map(e => e.co), change = cos.some((x, n) => x.sym !== coAv[n].sym);
  if (change){ if (g === 'hebdo'){ S.ordre = cos.map(x => x.sym); garder(); } else { if (g === 'tops') regler({ ordre: 'libre' }); poser(cos); } }
  const T2 = L.map(tok); if (T2.join('|') !== avant) regler({ pos: Object.assign({}, cfg().pos, { [g]: T2 }) }); reprise = null;
  mot = { t: 'Ligne déplacée.', f: () => { if (change){ if (g === 'hebdo') S.ordre = ordAv; else poser(coAv); } regler(av); } };
}
function auto(tout){   // le contenu, puis les pubs à leur place ; jamais deux pubs de suite quand le contenu le permet
  const B = contenu(tout), C = B.filter(e => !e.non), k = pubK(), P = (k, s, r, t) => ({ k: 'pub:' + k + ':' + r, pub: k, r, t: (r === 'rappel' ? 'Rappel : ' : 'Pub : ') + PUBS.BASE[k].t, d: s / 60, s: t }); if (!C.length) return B;
  const cos = C.filter(e => e.co && !e.fixe), f = C.find(e => e.k === 'fin'); let tv = null;
  if (rappel('tv')){ let n = C.indexOf(genre() === 'dia' ? C.find(e => e.k === 'gra') : genre() === 'co' || tops() ? cos[1] || f : cos[0] || f); if (n < 2) n = n < 0 ? C.length : Math.min(2, C.length - 1); tv = C[n] || 'bout'; }
  let mil = null; if (rappel('milieu') || fiMil()){ const m = C.reduce((a, e) => a + e.d, 0) / 2; let a = 0; const x = C.find((e, i) => { const ok = i && e !== f && e !== tv && a >= m; a += e.d; return ok; }); if (x && rappel('milieu')) x.milieu = true; mil = x || f || 'bout'; }
  const out = [], TV = () => out.push(P('tv', 10, 'offre', '15 $ de réduction, avant le graphique')), AB = () => out.push(P('abo', 5, 'rappel', 'Une phrase, avant de conclure'));
  const FI2 = () => out.push(P('fiche', 10, 'rappel', 'Au milieu de la vidéo'));
  B.forEach(e => { if (e === mil && fiMil()) FI2(); if (e === tv) TV(); if (e === f && rappel('abo')) AB(); out.push(e); if (e === C[0]) out.push(P(k, 10, 'debut', 'Une phrase, juste après l’accroche')); });
  if (mil === 'bout' && fiMil()) FI2(); if (tv === 'bout') TV(); if (!f && rappel('abo')) AB(); if (nlFin()) out.push(P('news', 10, 'rappel', 'Après la conclusion')); if (rappel('disc') && k !== 'discord') out.push(P('discord', 5, 'rappel', 'Une phrase rapide')); out.push(P(k, 10, 'fin', 'Ton dernier mot')); return out;
}
const duree = m => m < 0.99 ? Math.round(m * 60) + ' s' : (m = Math.round(m * 2) / 2, Math.floor(m) + ' min' + (m % 1 ? ' 30' : ''));

/* ---------- la page ---------- */
let err = [], pret = false, charge = null, mot = null, tMot = 0, prets = {}, theses = null, prix = null, tVoir = 0;
async function charger(){
  err = []; const essai = (n, f) => Promise.resolve().then(f).catch(e => { err.push(n + ' : ' + e.message); });
  await Promise.all([essai('Sommaire illisible', () => STUDIO_UI.ensure()), essai('Wolf Univers indisponible', async () => { if (!await UNIVERS_EXPORT.ready()) throw new Error('liste introuvable'); }), essai('Portefeuille indisponible', () => MP_UI.ready()), PC && essai('Fiches thèse illisibles', async () => { await PUBS.charger(); if (FICHES_UI.err()) throw new Error(FICHES_UI.err()); })]); PUBS.precharger();
  await lireHors().catch(() => {}); pret = true; dessine();
  await Promise.all([essai('Prix par secteur illisibles', async () => { prix = await PRIX_UI.pubItems(); }), essai('Diaporamas illisibles', () => ATELIER_UI.ensure()),
    PC && essai('Thèses illisibles', async () => { const j = await (await fetch('/api/store/load?name=theses', { cache: 'no-store' })).json(); if (!j.ok) throw new Error(j.error || 'lecture refusée'); theses = Object.values((j.data && j.data.items) || {}); })]);
  dessine(); verifier(); avance();
}
let Z = {}; const zone = z => Z[z] = Z[z] || { q: '', L: [], m: '', n: 0 };   // deux recherches sur la page : la vidéo (co) et la semaine prochaine (suite)
function avance(){   // tout ce qui est lent est lu ici, avant de tourner : bougies, marché, fonds sectoriels, cours du portefeuille
  lireDivis(); if (!PC) return; const L = choisies().map(x => x.sym); const h = genre() === 'hebdo'; if (h) lireFlux().catch(() => {});
  BOUGIES.precharger((h ? ['TVC:CAC40', 'SP:SPX'] : []).concat(L)).then(async () => { if (!h) return; await lireMarche().then(M => BOUGIES.precharger(M.G.flatMap(g => g[1]))).catch(() => {}); if (typeof ensureMacroData === 'function') ensureMacroData(); MP_UI.preload().catch(() => {}); });   // le serveur lit les historiques un par un : les graphiques d'abord
}
let HORS = {};   // positions du Wolf Portfolio absentes de Wolf Univers : nom et logo TradingView
async function lireHors(){ const L = wolf().filter(x => !U(x).logo && !HORS[x]); if (L.length) Object.entries(await K.scan(L, ['description', 'logoid'])).forEach(([s, o]) => { HORS[s] = { sym: s, name: UNIVERS_UI.short(o.description || s.split(':')[1]), logoid: o.logoid || null }; }); }
const U = sym => window.UNIVERS_UI ? UNIVERS_UI._info(sym) : {}, court = sym => UNIVERS_UI.short(U(sym).name || sym.split(':')[1]);
const item = sym => ({ sym, name: court(sym), logoid: U(sym).logo || null }), lg = (x, n) => logo(tvLogo(x.logoid || U(x.sym).logo) || x.logo || null, x.name || x.sym, n || 34);
function propositions(z){   // sans rien taper : diaporamas prêts, « À acheter », changements de case, Wolf Portfolio, sommaire
  const s = UNIVERS_UI._state(); if (!s.D) return []; const now = UNIVERS_UI.casesNow(), tous = s.D.familles.flatMap(f => f.symbols), out = [], pris = new Set(choisies().map(x => x.sym)), met = L => L.forEach(x => { if (x.sym && !pris.has(x.sym)){ pris.add(x.sym); out.push(x); } }), p = prog();
  const g = genre(); if (g === 'tops'){   // des idées, jamais un choix : dividendes = verdict du Classement, sinon mes propres prix
    if (it()) met(camp(S.tops || [], z)); if (divi()) met(tous.filter(x => DV[x] && DV[x].d && DV[x].d.v === (z === 'bon' ? 'good' : 'bad')).sort((a, b) => DV[b].d.y - DV[a].d.y).map(item)); else met(tous.filter(x => now[x] === (z === 'bon' ? 'acheter' : 'trop')).map(item)); return out.slice(0, 8); }
  if (it() && g !== 'hebdo') met((S[g] || []));   // mes derniers choix sans date
  if (g === 'hebdo' && PR()){ const l = PR().list().slice(1).find(x => (S.suite[x.id] || []).length); if (l) met(S.suite[l.id]); }   // ce que j'avais annoncé la semaine d'avant
  if (g === 'dia') met(tous.map(item).filter(x => aDiapo([x.name, U(x.sym).name])));
  else { if (g === 'co' && p) met((p.port || []).concat(p.watch || [])); met(((UNIVERS_UI.changes() || { list: [] }).list).map(c => item(c.sym))); }
  met(tous.filter(x => now[x] === 'acheter').map(item)); met(wolf().map(x => HORS[x] || item(x))); return out.slice(0, 18);
}
const aDiapo = N => !!window.ATELIER_UI && N.filter(Boolean).some(n => ATELIER_UI.hasEcrans(n));
const puce = (x, on, z) => `<button type="button" class="ck-chip" data-pv="${z || 'co'}" data-sym="${esc(x.sym)}" data-nom="${esc(x.name)}" data-lg="${esc(x.logoid || '')}" aria-pressed="${on}">${lg(x)}${esc(x.name || x.sym)}</button>`;
/* ---------- la fiche de la vidéo, en six étapes ---------- */
const ETP = [['sujet', 'Sujet'], ['pub', 'Écrans et pub'], ['mini', 'Miniature'], ['tour', 'Tournage'], ['publi', 'Publication'], ['shorts', 'Shorts']];
const minis = () => (STUDIO_UI.minis && STUDIO_UI.minis()) || {}, miniV = () => { const i = it(), m = i && i.mini && minis()[i.mini]; return m ? Object.assign({ id: i.mini }, m) : null; };
const court2 = d => PLANNING.fr(d, { weekday: 'short', day: 'numeric', month: 'short' }), auj = iso => !!iso && Date.now() - Date.parse(iso) < 7 * 864e5;
function choisir(){   // la vidéo ouverte ; au premier affichage, la prochaine du planning
  if (choisi && (!vid || PLANNING.item(vid))) return; const t = PLANNING.today(), L = PLANNING.prochaines(), ok = i => i && i.etat !== 'publiee' && i.etat !== 'saute' && i.date >= t, c = S.cours && PLANNING.item(S.cours);
  vid = ok(c) ? S.cours : (L.find(ok) || { id: null }).id; choisi = true;
}
function ouvrir(id){ if (run) return; relire(); vid = id; choisi = true; etp = 'sujet'; Z = {}; prets = {}; mot = null; if (reprise && reprise.vid !== id) reprise = null; S.cours = id; garder(); K.go(PAGE); window.scrollTo(0, 0); }
const pubDe = x => { const c = x.vid || {}, g = T[c.g] ? c.g : PT[x.type] || 'dia'; return PUBS.BASE[PUBS.CHOIX.includes(c.p) ? c.p : PUB0[g]].t; };
const btn = (a, v, t, on, c) => `<button type="button" class="${c || 'ck-chip'}" data-pv="${a}" data-v="${esc(v)}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${t}</button>`;
const choix = (a, v, t, s, on) => `<button type="button" class="pv-pick" data-pv="${a}" data-v="${esc(v)}" aria-pressed="${!!on}"><b>${t}</b><span class="dim">${s}</span></button>`, li = (t, r) => `<div class="pv-lig"><span>${t}</span>${r}</div>`;
const lancable = () => { const g = genre(); return g === 'pf' || g === 'libre' || choisies().length > 0; };
function dessine(){
  const el = $(PAGE); if (!el || !el.classList.contains('active') || run) return;
  if (!pret){ el.innerHTML = '<div class="ck-page"><section class="ck-card"><p class="ck-note" role="status">Lecture de ta vidéo…</p></section></div>'; return; }
  const f = document.activeElement, foc = f && el.contains(f) ? f.dataset.pv ? Object.assign({}, f.dataset) : f.type === 'search' ? { z: f.dataset.z } : null : null, i = it(), g = genre(), L = choisies(), P = PLANNING.prochaines(), m = miniV(), c = cfg(), fi = pubK() === 'fiche' && !ficheAuto() && !c.fiche;
  if (i && !P.some(x => x.id === i.id)) P.unshift(i); const manque = L.some(x => (prets[x.sym] || []).length), tours = c.tours || [];
  const E = { sujet: !lancable() ? ['À choisir', 'neg'] : manque ? ['Il manque des choses', 'neg'] : L.some(x => !prets[x.sym]) ? ['Vérification…', 'dim'] : ['Prêt', 'pos'], pub: [PUBS.BASE[pubK()].t, fi ? 'neg' : 'or'], mini: m ? ['Prête', 'pos'] : i ? ['À faire', 'dim'] : ['Sans date', 'dim'], tour: tours.length ? ['Tournée', 'pos'] : ['À tourner', 'dim'], publi: tours.length ? ['Texte et chapitres', 'pos'] : ['Après le tournage', 'dim'], shorts: ['À la fin', 'dim'] };
  el.innerHTML = `<div class="ck-page pv-prep"><header class="pv-top">${L[0] && L.length === 1 ? lg(L[0], 64) : ''}<div class="pv-tt"><h1 id="pvTitre">${esc(titreV())}</h1><p class="dim">${T[g].t}${i ? ', ' + PLANNING.fr(i.date) : ', pas au planning'}</p></div>
      <label class="pv-sel"><span class="dim small">Ma vidéo</span><select data-pvf="video">${P.map(x => `<option value="${esc(x.id)}"${i && x.id === i.id ? ' selected' : ''}>${esc(court2(x.date) + ' : ' + PLANNING.titre(x))}</option>`).join('')}<option value=""${i ? '' : ' selected'}>Vidéo sans date</option></select></label>
      <button type="button" class="bl-main" data-pv="go"${lancable() ? '' : ' disabled'}>Lancer le tournage</button></header>
    ${err.length ? `<p class="ck-note err">${err.map(esc).join('. ')}. <button type="button" class="ck-link" data-pv="re">Réessayer</button></p>` : ''}${illisible ? '<p class="ck-note err">Tes choix enregistrés sont illisibles : rien ne sera écrit par-dessus.</p>' : ''}
    <div class="pv-steps" role="group" aria-label="Étapes de ma vidéo">${ETP.map(([k, t]) => `<button type="button" data-pv="etp" data-v="${k}" aria-pressed="${etp === k}"><b>${t}</b><span class="${E[k][1]}">${E[k][0]}</span></button>`).join('')}</div>
    ${{ sujet: vSujet, pub: vPub, mini: vMini, tour: vTour, publi: vPubli, shorts: vShorts }[etp](i, g, L)}</div>`;
  PUBS.poser(el); toast(); if (foc && foc.z){ const n = el.querySelector(`.pv-q[data-z="${foc.z}"]`); if (n){ n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } else if (foc){ const b = [...el.querySelectorAll('[data-pv]')].find(x => x.dataset.pv === foc.pv && x.dataset.v === foc.v && x.dataset.sym === foc.sym); if (b) b.focus({ preventScroll: true }); }
}
function vSujet(i, g, L){
  const C = T[g], p = prog(), hebdo = g === 'hebdo', fige = hebdo && !PC, vieux = hebdo && p && /^Semaine \d+$/.test(p.sem || '') && p.sem !== PR().semaine() && L.length;
  const tp = g === 'tops';
  return `<section class="ck-card"><h2>Quel genre de vidéo ?</h2><div class="pv-types" role="group" aria-label="Type de vidéo">${Object.entries(T).map(([k, x]) => `<button type="button" data-pv="type" data-v="${k}" aria-pressed="${k === g}"><b>${x.t}</b><span class="dim">${x.s}</span></button>`).join('')}</div></section>
    <div class="pv-two">${tp ? vTops(L) : C.max ? `<section class="ck-card"><div class="ck-top"><h2>${C.q}${hebdo && p ? ', ' + esc((p.sem || '').toLowerCase()) : ''}</h2>${hebdo && PC && L.length ? '<button type="button" class="ck-link" data-pv="neuf">Nouveau sommaire</button>' : ''}</div>
      <p class="dim">${fige ? 'Le sommaire se modifie sur le PC.' : C.h}</p>${vieux ? `<p class="ck-note">Ce sommaire est celui de la ${esc(p.sem.toLowerCase())}, nous sommes en ${PR().semaine().toLowerCase()}. « Nouveau sommaire » en ouvre un vide et garde l’ancien.</p>` : ''}
      ${L.length ? `<div class="pv-pool">${L.map(x => fige ? `<span class="ck-chip">${lg(x)}${esc(x.name)}</span>` : puce(x, true)).join('')}</div>` : '<p class="ck-note">Aucune entreprise choisie pour l’instant.</p>'}
      ${fige ? '' : recherche('co', 'Chercher une entreprise')}
      ${hebdo ? '<div class="pv-liens"><button type="button" class="ck-link" data-pv="studio" data-v="prog">Image du sommaire et étiquettes</button><button type="button" class="ck-link" data-pv="studio" data-v="hebdo">Mes notes et mes shorts</button></div>' : ''}
      ${hebdo && !fige && p ? `<div class="pv-suite"><h2>La semaine prochaine</h2><p class="dim">Affiché à la conclusion. Si tu ne choisis rien, aucune entreprise n’est annoncée.</p>${suite().length ? `<div class="pv-pool">${suite().map(x => puce(x, true, 'suite')).join('')}</div>` : ''}${recherche('suite', 'Chercher pour la semaine prochaine')}</div>` : ''}</section>` : ''}
    <div class="pv-col">${i ? `<section class="ck-card pn-form pv-form"><h2 class="pn-w">Au planning</h2><label class="pn-w">Titre de la vidéo<input data-pvf="titre" value="${esc(i.titre || '')}" placeholder="Il s’affiche en grand à l’accroche" autocomplete="off"></label><label>Date de publication<input type="date" data-pvf="date" value="${i.date}"></label><label>Où j’en suis<select data-pvf="etat">${Object.entries(PLANNING.ETATS).map(([k, t]) => `<option value="${k}"${k === i.etat ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="pn-w">Notes pour moi<textarea rows="2" data-pvf="note">${esc(i.note || '')}</textarea></label>${i.vide ? '' : '<div class="pn-w"><button type="button" class="ck-link" data-pv="retirer">Retirer du planning</button></div>'}</section>` : '<section class="ck-card"><h2>Vidéo sans date</h2><p class="dim">Pour la relier au planning, choisis une vidéo dans la liste en haut, ou ajoute-la dans Planning.</p></section>'}
    ${L.length ? `<section class="ck-card"><h2>Est-ce que tout est prêt ?</h2>${L.map(x => { const m = prets[x.sym], f = PUBS.ficheDe([x.name], x.sym); return li(`${lg(x, 30)} ${esc(x.name)}<small>${!m ? 'Vérification…' : m.length ? 'Il manque : ' + esc(m.join(', ')) : 'Prix, thèse' + (g === 'dia' ? ' et diaporama' : '') + ' prêts'}${f ? '. Fiche thèse prête' : '. Pas de fiche thèse'}</small>`, `<button type="button" class="pn-b" data-open="${esc(x.sym)}">Ouvrir</button>${m && m.includes('le diaporama') ? btn('diapo', x.name, 'Demander le diaporama', null, 'pn-b') : ''}`); }).join('')}</section>` : ''}</div></div>`;
}
function vTops(L){
  const dv = divi(), o = ordre(), bloc = c => { const M = camp(L, c), C = CAMP[c]; return `<section class="ck-card pv-cp ${c}"><h2>${C.q}${M.length ? ' (' + M.length + ')' : ''}</h2>
      ${M.length ? M.map((x, i) => `<div class="pv-lig"><span>${lg(x, 34)} ${esc(x.name || x.sym)}</span>${i ? `<button type="button" class="bg-i" data-pv="hautc" data-sym="${esc(x.sym)}" title="Avancer ${esc(x.name)}" aria-label="Avancer ${esc(x.name)}">${ic('haut')}</button>` : ''}<button type="button" class="pn-b" data-pv="camp" data-sym="${esc(x.sym)}">Passer en ${CAMP[C.v].n}</button><button type="button" class="bg-i" data-pv="${c}" data-sym="${esc(x.sym)}" data-nom="${esc(x.name)}" title="Retirer ${esc(x.name)}" aria-label="Retirer ${esc(x.name)}">${ic('x')}</button></div>`).join('') : '<p class="ck-note">Aucune entreprise choisie pour l’instant.</p>'}
      ${M.length < PAR_CAMP ? recherche(c, c === 'bon' ? 'Chercher une opportunité' : 'Chercher un danger') : `<p class="dim">${PAR_CAMP} au plus de chaque côté.</p>`}
      <p class="dim small">${dv ? DVE ? `Idées de dividendes indisponibles : ${esc(DVE)}.` : !DVL ? 'Lecture des dividendes de Wolf Univers…' : `Idées tirées de Wolf Univers : dividende « ${c === 'bon' ? 'Solide' : 'Fragile'} » dans ton Classement.` : `Idées tirées de Wolf Univers : ${c === 'bon' ? 'tes « À acheter »' : 'très au-dessus de ton prix juste'}.`}</p></section>`; };
  return `<div class="pv-col"><section class="ck-card">${choix('divi', '', 'Vidéo sur les dividendes : ' + (dv ? 'oui' : 'non'), 'Ajoute un écran Dividende à chaque entreprise, montré en premier, et le rendement à la conclusion.', dv)}</section>${bloc('bon')}${bloc('mauvais')}
    <section class="ck-card"><h2>Dans quel ordre ?</h2><div class="pv-pool">${ORDRES.map(x => btn('ordre', x[0], x[1], o === x[0])).join('')}</div>${L.length ? `<ol class="pv-ord pv-or2">${L.map((x, i) => `<li><span class="at">${i + 1}</span>${lg(x, 34)}<span class="n">${esc(x.name || x.sym)}</span><span class="pv-camp ${cote(x)}">${CAMP[cote(x)].un}</span>${i ? `<button type="button" class="bg-i" data-pv="haut" data-sym="${esc(x.sym)}" title="Avancer ${esc(x.name)}" aria-label="Avancer ${esc(x.name)}">${ic('haut')}</button>` : ''}</li>`).join('')}</ol><p class="dim small">Une flèche ici passe en « Mon ordre à moi ».</p>` : ''}</section></div>`;
}
function vPub(i, g, L){
  const k = pubK(), c = cfg(), E = etapes(true), F = PUBS.fiches(), fa = ficheAuto(), fc = ficheV(), deux = fc && fc.pages[1] && c.mode !== 'trois', tot = E.reduce((a, e) => a + (e.non ? 0 : e.d), 0); let a = 0;
  const V = k => PUBS.VAR[k] ? `<b class="small">Quel loup ?</b><div class="pv-pool">${PUBS.VAR[k].map(x => btn('v_' + k, x[0], x[1], variante(k) === x[0])).join('')}</div>` : '';
  const regl = k === 'fiche' ? `<p class="${fa || c.fiche ? 'dim' : 'neg'}">${c.fiche && fc ? `Tu as choisi la fiche ${esc(fc.entreprise)}. Elle ne suit plus la vidéo.` : fa ? `La fiche ${esc(fa.entreprise)} s’est mise toute seule : c’est l’entreprise de la vidéo.` : F.length ? 'Pas de fiche thèse pour cette vidéo. En attendant, tes dernières fiches s’affichent.' : 'Aucune fiche thèse dans l’appli : c’est l’écran de ta newsletter qui s’affiche.'}</p>
      ${F.length ? `<b class="small">Quelle fiche ?</b><div class="pv-pool">${btn('fiche', '', 'Automatique', !c.fiche)}${F.map(f => btn('fiche', f.id, esc(f.entreprise), c.fiche === f.id)).join('')}</div>${fc && fc.pages[1] ? `<b class="small">Qu’est-ce qu’on voit ?</b><div class="pv-pool">${btn('mode', 'pages', 'Ses 2 pages', deux)}${btn('mode', 'trois', '3 fiches en éventail', !deux)}</div>` : ''}<div class="pv-pool">${btn('flou', '', 'Flouter mes prix et ma décision : ' + (c.flou === false ? 'non' : 'oui'), c.flou !== false)}</div>` : ''}` : `<p class="dim">${PUBS.BASE[k].s}</p>${V(k)}`;
  return `<section class="ck-card pv-apercu"><div>${ecranPub(k)}</div><div class="pv-col"><h2>Ce qui s’affichera</h2>${regl}<p class="pv-dit">${esc(phrase(k))}</p><button type="button" class="ck-link" data-page="pagePubs">Changer mes textes et mes liens</button></div></section>
    <div class="pv-two"><section class="ck-card"><div class="ck-top"><h2>Ma vidéo, dans l’ordre</h2><span class="dim">Environ ${duree(tot)}</span></div><p class="dim">Glisse une ligne pour la déplacer, ou sers-toi des flèches. Les pubs aussi.</p>${posG() ? `<p><button type="button" class="ck-link" data-pv="auto">Revenir à l’ordre automatique</button></p>` : ''}<ol class="pv-ord pv-dep">${E.map((e, ne) => { const at = mmss(a * 60); if (!e.non) a += e.d; return `<li draggable="true" data-k="${esc(e.k)}" class="${e.non ? 'non' : ''}${e.pub ? ' pub' : ''}"><span class="at">${e.non ? '' : at}</span>${e.co && !e.fixe ? lg(e.co, 36) : `<span class="pv-pt">${ic(e.pub ? 'pub' : e.k)}</span>`}<span class="n">${esc(e.t)}${e.s ? `<small class="dim">${e.s}</small>` : ''}${e.milieu ? '<small class="or">Petit bandeau de rappel pendant 10 secondes</small>' : ''}</span>
        ${e.co || e.pub || e.k === 'dia' ? '' : `<button type="button" class="ck-link" data-pv="off" data-v="${e.k}">${e.non ? 'Remettre' : 'Retirer'}</button>`}<span class="t">${duree(e.d)}</span><span class="pv-fl">${[['monte', 'Monter', 'haut', !ne], ['descend', 'Descendre', 'bas', ne === E.length - 1]].map(([p, t, d, non]) => `<button type="button" class="bg-i" data-pv="${p}" data-v="${esc(e.k)}"${non ? ' disabled' : ''} title="${t}" aria-label="${t} : ${esc(e.t)}">${ic(d)}</button>`).join('')}</span></li>`; }).join('')}</ol></section>
    <div class="pv-col"><section class="ck-card"><h2>La pub principale</h2><p class="dim">Elle passe au début et à la toute fin. Pour en ajouter d’autres, coche les rappels juste en dessous.</p>${PUBS.CHOIX.map(x => choix('p', x, PUBS.BASE[x].t, PUBS.BASE[x].s, x === k)).join('')}</section>
      <section class="ck-card"><h2>Les petits rappels</h2>${[['tv', 'TradingView', 'Une page de 10 secondes, avant le graphique.'], ['abo', 'Abonne-toi à la chaîne', 'Cinq secondes, avant la conclusion.'], ['nl', 'Newsletter à la fin', k === 'news' ? 'Déjà ta pub principale.' : 'Dix secondes, après la conclusion.'], ['fi', 'Fiche d’analyse au milieu', k === 'fiche' ? 'Déjà ta pub principale.' : 'Dix secondes, au milieu de la vidéo.'], ['disc', 'Discord à la fin', k === 'discord' ? 'Déjà ta pub principale.' : 'Cinq secondes, avant ton dernier mot.'], ['milieu', 'Bandeau au milieu', 'Proposé quand la vidéo dépasse 8 minutes.']].map(([x, t, s]) => choix('rap', x, t + ' : ' + (rappel(x) ? 'oui' : 'non'), s, rappel(x))).join('')}${rappel('abo') ? V('abo') + '<button type="button" class="ck-link" data-pv="voir" data-v="abo">Voir cet écran</button>' : ''}${nlFin() ? V('news') + '<button type="button" class="ck-link" data-pv="voir" data-v="news">Voir l’écran newsletter</button>' : ''}${fiMil() ? '<button type="button" class="ck-link" data-pv="voir" data-v="fiche">Voir l’écran de la fiche</button>' : ''}${rappel('tv') ? '<button type="button" class="ck-link" data-pv="voir" data-v="tv">Voir l’écran TradingView</button>' : ''}</section></div></div>`;
}
function vMini(i, g, L){
  if (!i) return '<section class="ck-card"><h2>La miniature</h2><p class="dim">Choisis d’abord une vidéo du planning, dans la liste en haut : la miniature se relie à elle.</p></section>';
  const m = miniV(), M = Object.entries(minis()).filter(([id]) => !m || id !== m.id).sort((a, b) => (b[1].updatedAt || '').localeCompare(a[1].updatedAt || '')).slice(0, 12);
  return `<section class="ck-card"><h2>La miniature</h2>${m ? `<div class="pv-apercu"><div><img class="pv-mi" src="${esc(m.preview || '')}" alt="${esc(m.title || 'Miniature')}"></div><div class="pv-col"><p>${esc(m.title || '')}</p><p class="dim">Reliée à la vidéo du ${PLANNING.fr(i.date)}.</p>${btn('miniOuvrir', m.id, 'Modifier dans le Studio', null, 'pn-b main')}${btn('mini', '', 'Ne plus relier', null, 'pn-b')}</div></div>` : `<p class="dim">Aucune miniature reliée. Le Studio s’ouvre avec l’entreprise et la date déjà remplies : à l’enregistrement, elle se relie toute seule.</p>${btn('miniNeuve', '', 'Créer la miniature', null, 'pn-b main')}`}</section>
    ${M.length ? `<section class="ck-card"><h2>${m ? 'En prendre une autre' : 'Ou en prendre une déjà faite'}</h2><div class="pv-minis">${M.map(([id, x]) => `<button type="button" data-pv="mini" data-v="${esc(id)}" title="${esc(x.title || '')}"><img src="${esc(x.preview || '')}" alt="${esc(x.title || 'Miniature')}" loading="lazy"></button>`).join('')}</div></section>` : ''}`;
}
let liens = {};
function vTour(i, g, L){
  const k = pubK(), aT = etapes()[0], V = [k].concat(fiMil() ? 'fiche' : [], nlFin() ? 'news' : [], rappel('tv') ? 'tv' : [], rappel('disc') && k !== 'discord' ? 'discord' : []), et = x => liens[x] === 'cours' ? '<b class="dim">Vérification…</b>' : liens[x] === 'ok' ? '<b class="pos">Le site répond</b>' : liens[x] === 'ko' ? '<b class="neg">Ne répond pas</b>' : '<b class="dim">Pas vérifié</b>';
  return `<div class="pv-two"><section class="ck-card"><h2>Avant de lancer</h2>${V.map(x => li(`Lien « ${PUBS.BASE[x].t} »`, et(x))).join('')}<div class="pv-pool">${btn('liens', '', 'Vérifier les liens', null, 'pn-b')}</div>
      ${choix('mail', '', 'Mail de test : ' + (auj(S.mailLe) ? 'reçu le ' + new Date(S.mailLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : 'pas testé cette semaine'), 'L’appli ne peut pas lire ta boîte : tu t’inscris une fois, puis tu cliques ici.', auj(S.mailLe))}
      ${li('OBS enregistre<small>Lance OBS d’abord. Le chrono de l’appli part à ton clic : il sert à écrire les chapitres.</small>', '')}
      <div class="pv-foot"><button type="button" class="bl-main" data-pv="go"${lancable() ? '' : ' disabled'}>Lancer le tournage</button>${reprise && reprise.vid === vid && reprise.type === g && etapes()[reprise.i] ? `<button type="button" class="ck-chip pv-rep" data-pv="reprendre">Reprendre à ${esc(etapes()[reprise.i].t)}</button>` : ''}${lancable() ? '' : '<span class="dim">Choisis au moins une entreprise.</span>'}</div>
      ${i && (cfg().tours || []).length && !['tournee', 'publiee'].includes(i.etat) ? `<div class="pv-pool">${btn('etat', 'tournee', 'C’est tourné', null, 'pn-b main')}</div>` : ''}</section>
    <section class="ck-card"><h2>Tes phrases de pub</h2><p class="dim">À relire avant de lancer. Pendant le tournage, rien d’autre que tes écrans n’apparaît.</p>${V.concat(rappel('abo') ? 'abo' : []).map(x => `<p class="pv-dit"><small class="or">${PUBS.BASE[x].t}</small>${esc(phrase(x))}</p>`).join('')}<p class="dim">La flèche droite du clavier passe à l’écran suivant.</p></section></div>`;
}
/* ---------- après le tournage : chapitres, description, demandes pour Claude ---------- */
const tournage = () => (cfg().tours || [])[0] || null, decale = s => Math.max(0, s + (cfg().dec || 0));
function chapitres(){   // une ligne par séquence vraiment montrée, à sa première apparition ; YouTube veut 0:00 au début et 10 secondes au moins par chapitre
  const t = tournage(), vus = new Set(), C = []; if (!t) return []; t.jal.filter(e => !e.pub).forEach(e => { if (vus.has(e.k)) return; const s = C.length ? decale(e.s) : 0; if (C.length && s - C[C.length - 1].s < 10) return; vus.add(e.k); C.push({ s, t: e.t }); }); return C;
}
function description(){
  const k = pubK(), n = nomPub(), vus = new Set(), L = [k].concat(nlFin() ? 'news' : [], ['discord', 'fiche', 'kit']).concat(rappel('tv') ? 'tv' : []).filter(x => { const u = PUBS.get(x).lien; return (!vus.has(u) || x === 'news' && nlFin()) && vus.add(u); })   // newsletter et fiche ont le même lien : annoncées toutes les deux, écrites toutes les deux
   , C = chapitres(), a = (cfg().desc || '').trim();
  return (a ? a + '\n\n' : '') + L.map(x => PUBS.ligne(x, n)).join('\n') + (C.length > 2 ? '\n\nChapitres\n' + C.map(c => mmss(c.s) + ' ' + c.t).join('\n') : '') + '\n\n⚠️ Contenu éducatif, pas un conseil en investissement.';
}
function demandeMontage(){
  const t = tournage(), P = t ? t.jal.filter(e => e.pub) : []; return 'Wolf go : monte et prépare la publication de ma vidéo « ' + titreV() + ' ».\nLes pubs sont DÉJÀ filmées dans la vidéo : n’en ajoute aucune au montage.' + (P.length ? '\nElles passent à : ' + P.map(e => mmss(decale(e.s)) + ' ' + e.t.replace(/^(Pub|Rappel) : /, '')).join(', ') + '.' : '') + '\nPars de cette description, et recale les chapitres sur la vidéo montée :\n\n' + description() + '\n\nVoici le fichier : ';
}
const demandeShorts = () => 'Fais 3 shorts à partir de ma vidéo « ' + titreV() + ' » (skill wolf-shorts). Un seul appel à la fin : ' + PUBS.BASE[pubK()].t + ', ' + PUBS.get(pubK()).lien + '. Voici le fichier et la transcription : ';
function vPubli(i){
  const T3 = cfg().tours || [], d = cfg().dec || 0, C = chapitres();
  return `<div class="pv-two"><section class="ck-card"><div class="ck-top"><h2>Description YouTube</h2>${btn('copier', 'desc', copie === 'desc' ? 'Copié' : 'Copier', null, 'pn-b main')}</div><label class="pv-form2">L’accroche, écrite par toi ou par Claude<textarea rows="3" data-pvf="desc" placeholder="Deux phrases qui donnent envie de regarder">${esc(cfg().desc || '')}</textarea></label><pre class="pv-desc" id="pvDesc">${esc(description())}</pre></section>
    <div class="pv-col"><section class="ck-card"><h2>Les chapitres</h2>${!T3.length ? '<p class="dim">Ils arrivent tout seuls après ton tournage, avec les vraies minutes. Rien n’est inventé avant.</p>' : `<p class="dim">Tournage du ${new Date(T3[0].le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}, ${mmss(T3[0].d)}.${C.length < 3 ? ' Moins de 3 séquences : YouTube n’affiche pas de chapitres.' : ''}</p><p class="dim">OBS lancé avant l’appli, ou intro ajoutée au montage ? Décale tout ici.</p><div class="pv-dec">${btn('dec', '-5', '− 5 s', null, 'pn-b')}<b>${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)} s</b>${btn('dec', '5', '+ 5 s', null, 'pn-b')}</div>${T3.length > 1 ? `<b class="small">Quel tournage ?</b><div class="pv-pool">${T3.map(t => btn('tour', t.id, new Date(t.le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ', ' + mmss(t.d), t === T3[0])).join('')}</div>` : ''}`}</section>
      <section class="ck-card"><h2>Montage et mise en ligne</h2><p class="dim">La demande dit à Claude que les pubs sont déjà dans la vidéo : il n’en remet pas une deuxième fois.</p>${btn('copier', 'montage', copie === 'montage' ? 'Copié' : 'Copier la demande pour Claude', null, 'pn-b main')}${i && i.etat !== 'publiee' ? btn('etat', 'publiee', 'La vidéo est en ligne', null, 'pn-b') : ''}</section></div></div>`;
}
function vShorts(i, g, L){
  const f = ficheV(), x = L[0], m = miniV(), o = (v, t, s, ok) => li(`${t}<small class="${ok ? 'dim' : 'neg'}">${s}</small>`, ok ? btn('short', v, 'Ouvrir', null, 'pn-b') : '');
  return `<div class="pv-two"><section class="ck-card"><h2>À filmer dans le Studio</h2><p class="dim">Le Studio s’ouvre avec tout déjà rempli.</p>${o('fiche', 'Fiche thèse', f ? esc(f.entreprise) + ', ses 2 pages, son cours et ton lien' : 'Pas encore de fiche thèse pour cette vidéo', !!f)}${o('valo', 'Valorisation', x ? 'Tes 3 prix sur ' + esc(x.name) : 'Choisis d’abord une entreprise', !!x)}${g === 'hebdo' ? o('programme', 'Au programme', 'Les entreprises de ton sommaire', !!prog()) : ''}${o('annonce', 'Nouvelle vidéo', m ? 'Avec la miniature de cette vidéo' : 'Relie d’abord une miniature', !!m)}<p class="dim">Un seul appel par short : ${PUBS.BASE[pubK()].t}.</p></section>
    <section class="ck-card"><h2>À découper dans ma vidéo</h2><p class="dim">Claude lit la transcription, choisit les meilleurs moments et les monte en vertical, à partir de ton fichier OBS.</p><p class="pv-dit">${esc(demandeShorts())}</p>${btn('copier', 'shorts', copie === 'shorts' ? 'Copié' : 'Copier la demande pour Claude', null, 'pn-b main')}</section></div>`;
}
let copie = '', tCop = 0;
async function copier(k){ const t = { desc: description, montage: demandeMontage, shorts: demandeShorts }[k](); try { await navigator.clipboard.writeText(t); copie = k; clearTimeout(tCop); tCop = setTimeout(() => { copie = ''; }, 4000); } catch(e){ mot = { t: 'Copie refusée par le navigateur : ' + e.message }; } dessine(); }
function gestes(a, v){   // clics propres à la fiche ; true = traité
  const x = choisies()[0];
  if (a === 'etp'){ etp = v; copie = ''; }
  else if (a === 'p'){ regler({ p: v }); }
  else if (a === 'rap'){ regler({ [v]: !rappel(v) }); }
  else if (a === 'divi'){ regler({ divi: !divi() }); prets = {}; reprise = null; dessine(); verifier(); lireDivis(); return true; }
  else if (a === 'ordre'){ if (v === 'libre') poser(choisies()); regler({ ordre: v }); reprise = null; }   // « Mon ordre » part de l'ordre affiché
  else if (a === 'monte' || a === 'descend') bouger(v, etapes(true).findIndex(e => e.k === v) + (a === 'monte' ? -1 : 1));
  else if (a === 'auto'){ const av = cfg().pos; regler({ pos: Object.assign({}, av, { [genre()]: null }) }); reprise = null; mot = { t: 'Ordre automatique remis.', f: () => regler({ pos: av }) }; }
  else if (a === 'v_news' || a === 'v_abo') regler({ [a]: v });
  else if (a === 'fiche') regler({ fiche: v || null });
  else if (a === 'mode') regler({ mode: v });
  else if (a === 'flou') regler({ flou: cfg().flou === false });
  else if (a === 'voir'){ PUBS.montrer(v, { fiche: ficheV(), v: variante(v) }); return true; }
  else if (a === 'mini'){ const av = it().mini || null; regler({}, { mini: v || null }); mot = { t: v ? 'Miniature reliée.' : 'Miniature déliée. Elle reste dans le Studio.', f: () => regler({}, { mini: av }) }; }
  else if (a === 'miniOuvrir'){ STUDIO_UI.openMini(v); return true; }
  else if (a === 'miniNeuve'){ STUDIO_UI.nouvelleMini(x && x.sym ? { sym: x.sym, name: x.name, logoid: x.logoid || U(x.sym).logo || null } : null, it().date); return true; }
  else if (a === 'liens'){ const k = pubK(), n = [...new Set([k, 'tv', 'discord', 'news', 'fiche'])]; n.forEach(y => PUBS.verifier(y, () => {}).then(r => { liens[y] = r; if (etp === 'tour') dessine(); })); n.forEach(y => { liens[y] = 'cours'; }); }
  else if (a === 'mail'){ S.mailLe = auj(S.mailLe) ? null : new Date().toISOString(); garder(); }
  else if (a === 'etat') regler({}, { etat: v });
  else if (a === 'dec') regler({ dec: (cfg().dec || 0) + +v });
  else if (a === 'tour'){ const L = cfg().tours, t = L.find(y => String(y.id) === v); regler({ tours: [t].concat(L.filter(y => y !== t)) }); }
  else if (a === 'copier'){ copier(v); return true; }
  else if (a === 'diapo'){ navigator.clipboard.writeText('Diapo entreprise : fais le diaporama animé de ' + v + (it() ? ' pour la vidéo du ' + PLANNING.fr(it().date) : '') + ', dans Wolf Analysis, avec mes prix et mon analyse (skill wolf-diapo-entreprise).').then(() => { mot = { t: 'Demande copiée : colle-la dans Claude.' }; toast(); }, e => { mot = { t: 'Copie refusée : ' + e.message }; toast(); }); return true; }
  else if (a === 'retirer'){ PLANNING.retirer(vid); vid = null; choisi = false; S.cours = null; garder(); K.go('pageYoutube'); return true; }
  else if (a === 'short'){ if (v === 'fiche'){ const f = ficheV(); STUDIO_UI.openShort('fiche', { id: f.id, url: PUBS.get('fiche').lien }); } else if (v === 'valo') fiche(x).then(f => STUDIO_UI.openShort('valo', { nom: f.nom }), e => { mot = { t: 'Valorisation indisponible : ' + e.message }; toast(); }); else if (v === 'programme') STUDIO_UI.openShort('programme', { prog: prog().id }); else STUDIO_UI.openShort('annonce', { item: miniV().id }); return true; }
  else return false;
  dessine(); return true;
}
/* glisser une ligne : un trait doré montre où elle va se poser */
let glisse = null; const ligneDe = e => glisse && e.target.closest ? e.target.closest('#' + PAGE + ' .pv-dep li') : null, traits = () => document.querySelectorAll('.pv-dep .av,.pv-dep .ap').forEach(x => x.classList.remove('av', 'ap')), dessous = (e, l) => { const r = l.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; };
document.addEventListener('dragstart', e => { const l = e.target.closest && e.target.closest('#' + PAGE + ' .pv-dep li'); if (!l) return; glisse = l.dataset.k; e.dataTransfer.setData('text/plain', ''); e.dataTransfer.effectAllowed = 'move'; l.classList.add('tenu'); });
document.addEventListener('dragover', e => { if (!glisse) return; traits(); const l = ligneDe(e); if (!l) return; e.preventDefault(); l.classList.add(dessous(e, l) ? 'ap' : 'av'); });
document.addEventListener('drop', e => { const l = ligneDe(e); if (!l) return; e.preventDefault(); const L = etapes(true), i = L.findIndex(x => x.k === glisse), n = L.findIndex(x => x.k === l.dataset.k) + (dessous(e, l) ? 1 : 0); bouger(glisse, n > i ? n - 1 : n); glisse = null; dessine(); });
document.addEventListener('dragend', () => { if (!glisse && !document.querySelector('.pv-dep .tenu')) return; glisse = null; traits(); document.querySelectorAll('.pv-dep .tenu').forEach(x => x.classList.remove('tenu')); });
document.addEventListener('change', e => {   // champs de la fiche : pas de redessin sur un texte, un clic en cours sur un bouton serait perdu
  const c = e.target; if (!c.dataset || !c.dataset.pvf || !c.closest('#' + PAGE)) return; const k = c.dataset.pvf, v = c.value.trim();
  if (k === 'video'){ vid = v || null; choisi = true; S.cours = vid; Z = {}; prets = {}; mot = null; copie = ''; if (reprise && reprise.vid !== vid) reprise = null; garder(); dessine(); verifier(); return avance(); }
  if (k === 'desc'){ regler({ desc: v }); $('pvDesc').textContent = description(); }
  else if (k === 'titre' || k === 'note'){ regler({}, { [k]: v }); $('pvTitre').textContent = titreV(); }
  else if (k === 'date'){ if (v >= '2020' && v < '2100'){ regler({}, { date: v }); dessine(); } }
  else if (k === 'etat'){ regler({}, { etat: v }); dessine(); }
  if (mot) toast();
});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#' + PAGE + ' [data-open]'); if (b) K.openCompany(b.dataset.open, 'pageAnalyse'); });
const recherche = (z, t) => `<input type="search" class="pv-q" data-z="${z}" placeholder="${t}" aria-label="${t}" autocomplete="off" value="${esc(zone(z).q)}"><div id="pvHits_${z}">${hits(z)}</div>`;
function hits(z){
  const R = zone(z); if (!R.q.trim()){ if (z === 'suite') return ''; const P = propositions(z); return P.length ? `<div class="pv-pool">${P.map(x => puce(x, false, z)).join('')}</div>` : ''; }
  const pris = new Set((z === 'suite' ? suite() : choisies()).map(x => x.sym)), L = R.L.filter(x => !pris.has(x.sym));
  return (L.length ? `<div class="pv-pool">${L.map(x => puce(x, false, z)).join('')}</div>` : '') + (R.m ? `<p class="ck-note" role="status">${esc(R.m)}</p>` : L.length ? '' : '<p class="ck-note">Rien trouvé.</p>');
}
async function chercher(z){
  const R = zone(z), n = ++R.n, w = norm(R.q), s = UNIVERS_UI._state(), montre = () => { const b = $('pvHits_' + z); if (b) b.innerHTML = hits(z); }; if (w.length < 2){ R.L = []; R.m = w ? 'Encore une lettre…' : ''; return montre(); }
  const loc = s.D ? [...new Set(s.D.familles.flatMap(f => f.symbols))].filter(x => norm(U(x).name + ' ' + x).includes(w)).slice(0, 8).map(item) : []; R.L = loc; R.m = PC ? 'Recherche sur TradingView…' : ''; montre(); if (!PC) return;
  try { const j = await (await fetch('/api/tv/search?q=' + encodeURIComponent(R.q.trim().slice(0, 50)), { cache: 'no-store' })).json(); if (n !== R.n) return; if (!j.ok) throw new Error(j.error || 'réponse vide'); R.L = loc.concat((j.results || []).filter(r => !loc.some(x => x.sym === r.symbol)).slice(0, 8).map(r => ({ sym: r.symbol, name: UNIVERS_UI.short(r.name).replace(/ (International )?SCA$/, ''), logoid: r.logoid || null }))); R.m = ''; } catch(e){ if (n !== R.n) return; R.m = 'Recherche TradingView indisponible : ' + e.message; }
  montre();
}
function toast(){ const t = $('pvMot'); if (t) t.remove(); if (!mot || run) return; const d = document.createElement('div'); d.id = 'pvMot'; d.className = 'un-toast'; d.setAttribute('role', 'status'); d.innerHTML = `<span>${esc(mot.t)}</span>${mot.f ? '<button type="button" data-pvmot>↶ Annuler</button>' : ''}`; document.body.append(d); const b = d.querySelector('button'); if (b) b.onclick = () => { const f = mot.f; mot = null; f(); dessine(); }; clearTimeout(tMot); tMot = setTimeout(() => { mot = null; d.remove(); }, 9000); }
function basculer(x){   // ajoute ou retire une entreprise ; un retrait s'annule
  const L = choisies(), a = L.find(y => y.sym === x.sym), g = genre(), C = T[g]; mot = null;
  if (g === 'hebdo'){ let p = prog(); if (!p) p = PR().nouveau(); if (!p){ mot = { t: 'Sommaire non enregistré : le serveur du PC ne répond pas.' }; return; }
    if (a){ const it = PR().oter(p.id, a.col, a.sym); if (it) mot = { t: a.name + ' : retirée du sommaire.', f: () => PR().addTo(p.id, a.col, it) }; return; }
    const r = PR().addTo(p.id, wolf().includes(x.sym) ? 'port' : 'watch', { sym: x.sym, name: x.name, logoid: x.logoid || null }); if (r === 'ok') S.ordre = L.map(y => y.sym).concat(x.sym); else mot = { t: r === 'plein' ? 'Cette colonne du sommaire est pleine : ' + PR().max + ' entreprises au plus.' : x.name + ' : ' + r + '.' }; }
  else if (a){ const av = L.slice(); poser(av.filter(y => y.sym !== x.sym)); mot = { t: a.name + ' : retirée.', f: () => poser(av) }; }
  else if (g === 'tops' && camp(L, cote(x)).length >= PAR_CAMP){ mot = { t: PAR_CAMP + ' au plus de chaque côté. Retires-en une d’abord.' }; return; }
  else if (C.max === 1) poser([x]); else if (L.length >= C.max){ mot = { t: C.max + ' entreprises au plus. Retires-en une d’abord.' }; return; } else poser(L.concat(x));
  garder();
}
function basculerSuite(x){
  const p = prog(); mot = null; if (!p) return; const av = suite(), a = av.some(y => y.sym === x.sym); if (!a && av.length >= 6){ mot = { t: '6 entreprises au plus pour la semaine prochaine.' }; return; }
  S.suite[p.id] = a ? av.filter(y => y.sym !== x.sym) : av.concat(x); if (a) mot = { t: x.name + ' : retirée de la semaine prochaine.', f: () => { S.suite[p.id] = av; garder(); } }; garder();
}
async function verifier(){   // ce qui manque à chaque entreprise avant de tourner
  const n = ++tVoir; for (const x of choisies()){ if (prets[x.sym]) continue; try { const f = await fiche(x), m = [], t = these(f); if (!isNum(f.juste)) m.push('mon prix juste'); if (!t.pour.length && !t.trompe.length) m.push('ma thèse'); if (genre() === 'dia' && !aDiapo(noms(f))) m.push('le diaporama'); if (divi() && !(await dividende(x)).d) m.push('un dividende (elle n’en verse pas)'); prets[x.sym] = m; } catch(e){ prets[x.sym] = ['une réponse de TradingView sur cette valeur']; } if (n !== tVoir) return; dessine(); }
}
document.addEventListener('click', e => {
  const l = e.target.closest && e.target.closest('#sdBody [data-page="pageVideo"]'); if (l) return K.go(PAGE);
  const b = e.target.closest && e.target.closest('#' + PAGE + ' [data-pv]'); if (!b || b.disabled) return; const a = b.dataset.pv, v = b.dataset.v, s = b.dataset.sym;
  if (a === 'go') return lancer(0); if (a === 'reprendre') return lancer(reprise.i, reprise.ms);
  if (a === 're'){ dessine(); return charger(); }
  if (a === 'studio'){ K.go('pageStudio'); return setTimeout(() => STUDIO_UI.tab(v), 400); }
  if (gestes(a, v, b)) return;
  if (a === 'type'){ const L = choisies(); Z = {}; prets = {}; mot = null; if (!it()){ S.type = v; garder(); } else { const seul = v === 'co' || v === 'dia', c = cfg().co || (genre() === 'hebdo' ? [] : L), x = seul ? c[0] : null; regler({ g: v, co: c }, { type: seul || v === 'tops' ? 'video' : v === 'libre' ? (it().type === 'ia' ? 'ia' : 'autre') : v, sym: x ? x.sym : null, nom: x ? x.name : null, logo: x ? tvLogo(x.logoid || U(x.sym).logo) || x.logo || null : null }); } }
  else if (a === 'co') basculer({ sym: s, name: b.dataset.nom, logoid: b.dataset.lg || null });
  else if (CAMP[a]) basculer({ sym: s, name: b.dataset.nom, logoid: b.dataset.lg || null, cote: a });
  else if (a === 'camp'){ const L = choisies(), x = L.find(y => y.sym === s), vers = CAMP[cote(x)].v; mot = null; if (camp(L, vers).length >= PAR_CAMP) mot = { t: PAR_CAMP + ' au plus de chaque côté. Retires-en une d’abord.' }; else poser(L.map(y => y === x ? Object.assign({}, y, { cote: vers }) : y)); }
  else if (a === 'hautc'){ const L = choisies(), i = L.findIndex(y => y.sym === s), j = L.slice(0, i).map(cote).lastIndexOf(cote(L[i])); if (j >= 0){ [L[j], L[i]] = [L[i], L[j]]; poser(L); } }
  else if (a === 'suite') basculerSuite({ sym: s, name: b.dataset.nom, logoid: b.dataset.lg || null });
  else if (a === 'off'){ const g = genre(), o = S.off[g] = S.off[g] || {}; if (o[v]) delete o[v]; else o[v] = 1; garder(); }
  else if (a === 'neuf'){ PR().nouveau(); mot = { t: 'Nouveau sommaire ouvert. L’ancien est gardé dans le Studio.' }; }
  else if (a === 'haut'){ const L = choisies().slice(), i = L.findIndex(x => x.sym === s); if (i > 0){ [L[i - 1], L[i]] = [L[i], L[i - 1]]; if (genre() === 'hebdo'){ S.ordre = L.map(x => x.sym); garder(); } else { if (tops()) regler({ ordre: 'libre' }); poser(L); } } }
  if (a !== 'suite') reprise = null; dessine(); verifier(); if (a === 'co' || a === 'type' || CAMP[a]) avance();
});
document.addEventListener('input', e => { if (!e.target.matches || !e.target.matches('#' + PAGE + ' .pv-q')) return; const R = zone(e.target.dataset.z); R.q = e.target.value; clearTimeout(R.t); R.t = setTimeout(() => chercher(e.target.dataset.z), 300); });
function onShow(){ if (run) return; relire(); choisir(); prets = {}; FI = {}; RA = {}; if (pret) dessine(); else dessine(); if (!charge) charge = charger().finally(() => { charge = null; }); }

/* ---------- ce qu'on sait d'une entreprise ---------- */
let FI = {}, RA = {}, UNI = null, MAR = null, FLU = null;
const noms = f => { let d = null; try { d = fmpDisplayName(f.nom); } catch(e){} return [...new Set([f.nom, d, f.titre, f.name].filter(Boolean))]; };
function fiche(x){   // mes prix, le cours et le nom exact de l'appli (même lecture que la page Graphique) ; un échec n'est pas gardé
  return FI[x.sym] = FI[x.sym] || GRAPHIQUE_UI.fiche(x.sym, x.name).then(f => { f = Object.assign({}, f, { titre: x.name || f.titre, name: f.titre }); if (!f.logo) f.logo = tvLogo(x.logoid); if (!isNum(f.cours)) delete FI[x.sym]; return f; }, e => { delete FI[x.sym]; throw e; });
}
function achatMax(f){   // Prix par secteur seulement, comme mon prix juste affiché
  const N = noms(f).map(norm), it = (prix || []).find(i => i.sym === f.sym) || (prix || []).find(i => N.includes(norm(i.nom))), c = window.PRIX_UI ? PRIX_UI.cible() : null;
  if (it && it.max > 0 && it.juste > 0 && isNum(f.juste)) return { v: it.max * (f.juste / it.juste > 30 ? 100 : 1), r: c.r };
  return { v: null, r: c ? c.r : 12 };
}
function these(f){   // Mes thèses (la mienne, à jour), complétée par la fiche du loup ; un champ absent reste absent
  const N = noms(f), n = N.map(norm), fi = window.FICHES_UI ? N.flatMap(x => FICHES_UI.fichesDe(x))[0] : null, t = (theses || []).find(x => x.sym === f.sym) || (theses || []).find(x => n.includes(norm(x.nom))), li = x => (Array.isArray(x) ? x : String(x || '').split('\n')).map(s => String(s).trim()).filter(Boolean);
  const pour = li(t && t.raison), tr = li(t && t.trompe); return { pour: pour.length ? pour : li(fi && fi.raisons), si: li(fi && fi.achete_si), trompe: tr.length ? tr : li(fi && fi.trompe_si), date: fi && fi.date };
}
/* les dividendes : mêmes chiffres et même verdict que le Classement (CLASSEMENT_UNIVERS.lireDividendes) */
let DV = {}, DVL = 0, DVE = '', dvEn = null;
async function lireDivis(){   // toute la liste Wolf Univers, pour les idées ; relue au bout de 5 minutes
  if (!divi() || dvEn || Date.now() - DVL < 5 * 60000) return; const D = UNIVERS_UI._state().D; if (!D) return;
  dvEn = CLASSEMENT_UNIVERS.lireDividendes([...new Set(D.familles.flatMap(f => f.symbols))]); DVE = '';
  try { const o = await dvEn; if (!Object.keys(o).length) throw new Error('TradingView ne répond pas'); Object.assign(DV, o); DVL = Date.now(); } catch(e){ DVE = e.message || 'lecture impossible'; } dvEn = null; if (!run && etp === 'sujet' && !(document.activeElement && document.activeElement.closest('#' + PAGE + ' .pv-form'))) dessine();
}
async function dividende(x){ if (!DV[x.sym]){ const o = await CLASSEMENT_UNIVERS.lireDividendes([x.sym]); if (!o[x.sym]) throw new Error('dividende absent de TradingView'); DV[x.sym] = o[x.sym]; } return DV[x.sym]; }
async function ecranDividende(x, f){
  const { d } = await dividende(x); if (!d) return `<section class="ck-card pv-vide"><h2>${esc(f.titre)} ne verse pas de dividende</h2></section>`;
  const s = await SOLIDITE.get(f.sym).catch(() => null), R = ((s && s.rows) || []).slice(-10), ser = k => R.map(z => ({ a: z.annee, v: z[k] })).filter(z => isNum(z.v) && z.v > 0), V = CLASSEMENT_UNIVERS.VERD[d.v];
  return `<section class="ck-card pv-ver ${d.v}"><span class="dim">Le dividende est</span><b class="n">${V[0]}</b><span class="dim">${esc(V[1])}</span></section>` + [
    { t: 'Rendement', n: nf(d.y, 1) + nb + '%', s: d.alerte ? esc(d.alerte) : 'au cours d’aujourd’hui, avant impôts', c: d.alerte ? 'neg' : 'dim' },
    { t: 'Hausses d’affilée', n: isNum(d.yrs) ? nf(d.yrs) + ' an' + (d.yrs > 1 ? 's' : '') : '—', s: !isNum(d.yrs) ? 'non donné par TradingView' : d.yrs ? 'de hausse sans interruption' : 'pas de hausse au dernier exercice', c: 'dim' },
    { t: 'Hausse du dividende', n: isNum(d.g5) ? pc(d.g5) : '—', s: isNum(d.g5) ? 'par an sur 5 ans' : 'historique trop court', c: cl(d.g5) }].map(carte).join('') + await carteDiv(f) + [
    { t: 'Part du bénéfice versée', n: isNum(d.pay) ? nf(d.pay, 0) + nb + '%' : '—', h: ser('payout'), s: d.reit ? 'foncière : elle reverse presque tout, regarde plutôt la hausse' : d.loss && !isNum(d.pay) ? 'pas de bénéfice sur 12 mois' : !isNum(d.pay) ? 'non donnée par TradingView' : d.pay > 100 ? 'verse plus que tout son bénéfice' : 'du bénéfice versé aux actionnaires', c: !d.reit && d.pay > 90 ? 'neg' : 'dim' }].map(carte).join('');
}
const CR = ['price_earnings_ttm', 'price_free_cash_flow_ttm', 'net_margin_ttm', 'dividend_payout_ratio_ttm', 'total_debt_to_ebitda_fq'];
const mediane = L => { const s = L.slice().sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };
function ratios(f){
  return RA[f.sym] = RA[f.sym] || (async () => {
    const [o, sol] = await Promise.all([K.scan([f.sym], CR), SOLIDITE.get(f.sym)]), v = o[f.sym]; if (!v) throw new Error('valeur inconnue de TradingView'); if (!sol || sol.err) throw new Error((sol && sol.err) || 'historique absent');
    const R = sol.rows.slice(-10), H = ((typeof companies !== 'undefined' && companies[f.nom]) || []).filter(x => x.annee && x.annee < new Date().getFullYear()).slice(-10), ser = (L, k) => L.map(x => ({ a: x.annee, v: typeof k === 'function' ? k(x) : x[k] })).filter(x => isNum(x.v)), L = R[R.length - 1] || {};
    const mult = (t, x, k) => { const h = ser(H, k).filter(z => z.v > 0), m = h.length >= 5 ? mediane(h.map(z => z.v)) : null; return { t, n: isNum(x) && x > 0 ? nf(x, 1) + 'x' : '—', h, s: !(x > 0) ? 'pas de bénéfice à comparer, ou chiffre absent' : m ? (x <= m ? 'sous' : 'au-dessus de') + ' sa médiane de ' + h.length + ' ans (' + nf(m, 1) + 'x)' : 'historique trop court pour comparer', c: m && x > 0 ? (x <= m ? 'pos' : 'neg') : 'dim' }; };
    const mn = isNum(v.net_margin_ttm) ? v.net_margin_ttm : L.mNet, hm = ser(R, 'mNet'), m0 = hm.find(x => x.a === L.annee - 5) || hm[0], dm = isNum(mn) && m0 && hm.length > 2 ? mn - m0.v : null;
    const de = v.total_debt_to_ebitda_fq, hd = ser(R, x => isNum(x.debt) && x.ca > 0 && x.mEbitda > 0 ? x.debt / (x.ca * x.mEbitda / 100) : null);
    const po = v.dividend_payout_ratio_ttm > 0 ? v.dividend_payout_ratio_ttm : L.payout, hp = ser(R, 'payout').filter(x => x.v > 0), sans = !(L.dps > 0) && !(v.dividend_payout_ratio_ttm > 0);
    const hc = ser(R, 'ca').filter(x => x.v > 0), c1 = hc[hc.length - 1], c0 = c1 && (hc.find(x => x.a === c1.a - 5) || hc[0]), n = c1 ? c1.a - c0.a : 0, cr = n > 1 ? (Math.pow(c1.v / c0.v, 1 / n) - 1) * 100 : null;
    const ro = sol.cur && sol.cur.roic, parAn = (t, k, gros) => { const h = ser(R, k), b = h[h.length - 1], a = b && (h.find(x => x.a === b.a - 5) || h[0]), n = b ? b.a - a.a : 0, g = n > 1 && a.v > 0 && b.v > 0 ? (Math.pow(b.v / a.v, 1 / n) - 1) * 100 : null; return { t, n: isNum(g) ? pc(g) : '—', h, s: isNum(g) ? `par an sur ${n} ans` : h.length > 2 ? 'année négative : pas de moyenne possible' : 'pas assez d’historique', c: cl(g), gros }; };
    const ha = ser(R, 'actions'), a1 = ha[ha.length - 1], a0 = a1 && (ha.find(x => x.a === a1.a - 5) || ha[0]), da = a1 && ha.length > 2 ? (a1.v / a0.v - 1) * 100 : null;
    const T = [mult('PER', v.price_earnings_ttm, 'per'), mult('P/FCF', v.price_free_cash_flow_ttm, 'pFcf'),
      { t: 'Marge nette', n: isNum(mn) ? nf(mn, 1) + nb + '%' : '—', h: hm, s: isNum(dm) ? `${sg(dm)} point${Math.abs(dm) >= 2 ? 's' : ''} depuis ${m0.a}` : 'pas assez d’historique', c: cl(dm) },
      { t: 'Dette / EBITDA', n: isNum(de) && de >= 0 ? nf(de, 1) + 'x' : '—', h: hd, s: isNum(de) && de >= 0 ? (de < 1 ? 'moins d’une année d’EBITDA pour rembourser' : nf(de, 1) + ' années d’EBITDA pour rembourser') : 'non donné, ou EBITDA négatif', c: 'dim' },
      { t: 'Payout ratio', n: sans ? 'Aucun' : isNum(po) ? nf(po, 0) + nb + '%' : '—', h: hp, s: sans ? 'pas de dividende connu' : !isNum(po) ? 'non donné par TradingView' : po > 100 ? 'verse plus que tout son bénéfice' : 'du bénéfice versé aux actionnaires', c: po > 100 ? 'neg' : 'dim' },
      { t: 'Chiffre d’affaires', n: isNum(cr) ? pc(cr) : '—', h: hc, s: isNum(cr) ? `par an sur ${n} ans` : 'pas assez d’historique', c: cl(cr), gros: 1 }], [per, pfcf, mar, det, pay, ca] = T;
    return [per, pfcf, mar, { t: 'ROIC', n: isNum(ro) ? nf(ro, 1) + nb + '%' : '—', s: isNum(ro) ? 'ce que rapporte l’argent investi dans l’entreprise' : 'non donné par TradingView', c: !isNum(ro) ? 'dim' : ro >= 15 ? 'pos' : ro < 8 ? 'neg' : 'dim' },
      ca, parAn('Bénéfice par action', 'eps'), parAn('Free cash flow', 'fcf', 1), det, pay, { t: 'Nombre d’actions', n: isNum(da) ? pc(da) : '—', h: ha, gros: 1, s: isNum(da) ? (da < -0.5 ? `elle rachète ses actions, depuis ${a0.a}` : da > 0.5 ? `elle en crée, ma part diminue, depuis ${a0.a}` : `stable depuis ${a0.a}`) : 'pas assez d’historique', c: isNum(da) ? cl(-da) : 'dim' }];
  })().catch(e => { delete RA[f.sym]; throw e; });
}

/* ---------- le tournage ---------- */
let run = null, reprise = null, tic = 0, pv = null, inertes = [], tour = 0;
const etape = () => etapes()[run.i], slide = () => { const e = etape(); return e.k === 'dia' || e.co && run.vue === 'd'; };
function lancer(i, ms){
  if (run || !etapes()[i || 0]) return; toast(); run = { i: i || 0, vue: 'g', ans: 5, fl: 'Perf.W', t0: Date.now() - (ms || 0), mac: 'TVC:CAC40', id: ms && reprise ? reprise.id : Date.now(), jal: ms && reprise ? reprise.jal : [] }; reprise = null; noter(); UNI = null; run.vue = etape().vue || 'g'; const t = $('pvMot'); if (t) t.remove();
  pv = document.createElement('div'); pv.id = 'pv'; pv.setAttribute('role', 'dialog'); pv.setAttribute('aria-modal', 'true'); pv.setAttribute('aria-label', 'Tournage : ' + titreV());
  pv.innerHTML = `<div class="ck-page pv-sc" id="pvSc" tabindex="-1"></div><nav class="pv-bar" aria-label="Étapes de la vidéo"><button type="button" data-pn="-1" title="Étape précédente (←)" aria-label="Étape précédente">${ic('g')}</button><div class="st"></div><span class="tps" title="Durée écoulée, durée prévue"></span><button type="button" data-pa="plein" title="Plein écran" aria-label="Plein écran">${ic('plein')}</button><button type="button" class="nx" data-pn="1" title="Suite (→)">Suite ${ic('d')}</button><button type="button" data-pa="fin" title="Quitter le tournage (Échap)" aria-label="Quitter le tournage">${ic('x')}</button></nav>`;
  inertes = [...document.body.children].filter(x => !x.inert && x.tagName !== 'SCRIPT'); inertes.forEach(x => { x.inert = true; }); document.body.append(pv); document.documentElement.classList.add('dp-on');
  pv.addEventListener('click', sortie, true); pv.addEventListener('click', clic); clearInterval(tic); tic = setInterval(chrono, 1000); chrono(); scene(); $('pvSc').focus();
  avance(); choisies().forEach(x => { fiche(x).then(ratios).catch(() => {}); if (divi()) dividende(x).catch(() => {}); });   // lu d'avance : aucune attente à l'écran
}
function quitter(){
  if (!run) return; if (run.i || Date.now() - run.t0 > 20000) reprise = { i: run.i, ms: Date.now() - run.t0, type: genre(), vid, id: run.id, jal: run.jal }; ranger(); tour++; ATELIER_UI.fermer(); rendre(); clearInterval(tic); run = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  pv.remove(); pv = null; inertes.forEach(x => { x.inert = false; }); inertes = []; document.documentElement.classList.remove('dp-on'); dessine(); const b = document.querySelector('#' + PAGE + ' [data-pv="go"]'); if (b) b.focus();
}
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0');
function chrono(){ const t = pv && pv.querySelector('.tps'); if (t) t.innerHTML = `<b>${mmss((Date.now() - run.t0) / 1000)}</b> / ${mmss(etapes().reduce((a, e) => a + e.d, 0) * 60)}`; }
function aller(i){ const n = etapes().length; if (i < 0 || i >= n || i === run.i) return; run.i = i; run.vue = etape().vue || 'g'; noter(); scene(); }
const noter = () => { const e = etape(); run.jal.push({ k: e.k, t: e.t, s: Math.round((Date.now() - run.t0) / 1000), pub: e.pub ? 1 : 0 }); };   // journal du tournage : il donne les chapitres et la place des pubs
function ranger(){ const d = Math.round((Date.now() - run.t0) / 1000); if (d < 60 || run.jal.length < 3) return; regler({ tours: [{ id: run.id, le: new Date().toISOString(), d, jal: run.jal }].concat((cfg().tours || []).filter(x => x.id !== run.id)).slice(0, 3) }); }   // un essai de moins d'une minute n'efface pas un vrai tournage
function pas(d){ if (slide() && ATELIER_UI.pas(d)) return ecran(); aller(run.i + d); }
const ecran = () => { const o = ATELIER_UI.ou(), b = pv.querySelector('.pv-n'); if (b) b.textContent = o ? 'Écran ' + o[0] + ' sur ' + o[1] : ''; };
function barre(){
  const st = pv.querySelector('.st'), L = etapes(); st.innerHTML = L.map((e, i) => `<button type="button" data-pe="${i}" class="${e.pub ? 'pb ' : ''}${i === run.i ? 'on' : i < run.i ? 'ok' : ''}"${i === run.i ? ' aria-current="step"' : ''} title="${esc(e.t)}">${e.co && !e.fixe ? lg(e.co, 26)  : ic(e.pub ? 'pub' : e.k)}<span>${esc(e.t)}</span></button>`).join('');
  const o = st.querySelector('.on'); if (o) st.scrollLeft = o.offsetLeft - st.clientWidth / 2 + o.clientWidth / 2; pv.querySelector('[data-pn="-1"]').disabled = !run.i; pv.querySelector('.nx').disabled = run.i === L.length - 1;
}
const attend = t => `<section class="ck-card pv-vide"><p class="ck-note" role="status">${esc(t)}</p></section>`, rate = (t, e) => `<section class="ck-card pv-vide"><p class="ck-note err">${esc(t)} : ${esc(e.message || e)}. <button type="button" class="ck-link" data-pa="re">Réessayer</button></p></section>`;
async function scene(){
  const n = ++tour, e = etape(), s = $('pvSc'), ici = () => n === tour && run; ATELIER_UI.fermer(); rendre(); barre(); s.scrollTop = 0; s.className = 'ck-page pv-sc' + (e.k === 'dia' ? ' pv-dia' : e.pub || e.k === 'acc' && tops() ? ' pv-pub' : ''); bandeau(e.milieu);
  if (e.pub){ s.innerHTML = ecranPub(e.pub, e.r === 'fin'); PUBS.poser(s); return; }
  try { if (e.co) await espace(e.co, s, ici); else if (e.k === 'dia') await diapo(choisies()[0], s, ici); else { if (e.k !== 'som') s.innerHTML = attend('Lecture des cours…'); await ({ ptf: construire, acc: accroche, som: programme, fin, mac: marche, flux, uni: univers, pf: portefeuille })[e.k](s, ici); } } catch(x){ if (ici()) s.innerHTML = rate('Écran indisponible', x); }
}
const etiq = x => { const t = x.tag && PR() && PR().TAGS[x.tag]; return t && t[1] ? `<span class="ck-tag gris">${esc(t[0])}</span>` : ''; }, liste = L => L.map(x => `<div class="pv-li">${lg(x, 52)}<span>${esc(x.name || x.sym)}</span>${etiq(x)}</div>`).join('');
let empr = [];   // vrais blocs de l'appli amenés à l'écran : [repère laissé à leur place, bloc]
function emprunter(el, hote){ const m = document.createComment('en tournage'); el.replaceWith(m); hote.append(el); empr.push([m, el]); }
function rendre(){ finPrix(); while (empr.length){ const [m, el] = empr.pop(); m.replaceWith(el); if (el.id === 'pageMesPortefeuilles'){ MP_UI.video(false); MP_UI.render(); el.classList.remove('active'); } } MP_UI.video(false); }   // redessinée avec ses réglages d'avant, jamais laissée en version tournage
function bandeau(on){   // rappel au milieu : une ligne en bas, dix secondes, il continue à parler
  const av = pv.querySelector('.pv-band'); if (av) av.remove(); if (!on || !run) return; const k = pubK(), n = nomPub(), b = document.createElement('div'); b.className = 'pv-band'; b.setAttribute('role', 'status');
  b.innerHTML = `${ic('pub')}<b>${esc({ fiche: n ? 'Ma fiche sur ' + n + ' est gratuite' : 'Mes fiches d’analyse sont gratuites', univers: 'Ma liste Wolf Univers est gratuite', news: 'Mes analyses gratuites dans ma newsletter', discord: 'Rejoins La Meute sur Discord' }[k])}</b><span>Lien en dessous</span>`; pv.querySelector('.pv-bar').before(b); setTimeout(() => b.remove(), 10000);
}
/* l'accroche d'Opportunités et dangers (2026-12-23, l'ancienne a été jugée moche) : même scène que les pubs, le loup montre des cartes retournées. Les noms restent cachés. */
function accrocheTops(s){
  const L = choisies(), i = it(), t = i && i.titre, B = ['bon', 'mauvais'].filter(c => camp(L, c).length), fin = etapes().some(e => e.k === 'ptf'); let n = 0;
  s.innerHTML = `<div class="pb-box"><div class="pb-e pv-in"><img class="pb-f" src="data/pubs/fond.webp" alt=""><i class="pb-o"></i><img class="pb-l" src="data/pubs/pointe.webp" alt="" style="height:790px;right:18px">
    <div class="pb-t"><p class="k">${esc(t || (divi() ? 'Spécial dividendes' : 'Lesquelles acheter, lesquelles éviter ?'))}</p>${B.map(c => `<div class="l ${c}"><h1><b>${combien(camp(L, c).length, c).toUpperCase()}</b></h1><div aria-hidden="true">${camp(L, c).map(() => `<i style="--n:${n++}">?</i>`).join('')}</div></div>`).join('')}${fin ? '<p class="s">Et à la fin, on construit le portefeuille ensemble.</p>' : ''}</div><i class="pb-c"></i></div></div>`; PUBS.poser(s);
}
/* « On construit le portefeuille » : on clique une entreprise, elle entre. Un exemple rangé dans la vidéo (vid.ptf), jamais mes vrais comptes ni la page Dividendes */
const COUL = ['#E0AE4A', '#7FC6A4', '#6FA8DC', '#EC9483', '#B79AE0', '#5FC3C9', '#D9C27A', '#9BB35E', '#D98CB3', '#8A97A3'], PAS = 5;
const ptf = () => { const p = cfg().ptf || {}, S0 = new Set(choisies().map(x => x.sym)); return { cap: p.cap > 0 ? p.cap : 10000, egal: p.egal !== false, L: (p.L || []).filter(x => S0.has(x.sym)) }; };
const resteP = L => 100 - L.reduce((a, x) => a + x.p, 0);
function egaliser(L){ const n = L.length, b = Math.floor(100 / n); return L.map((x, i) => ({ sym: x.sym, p: b + (i < 100 - b * n ? 1 : 0) })); }
function calculPtf(P, a, sym){   // sans page : renvoie le nouveau portefeuille, le total ne dépasse jamais 100 %
  let L = P.L.map(x => Object.assign({}, x)), egal = P.egal; const x = L.find(y => y.sym === sym), r = resteP(L);
  if (a === 'aj' && !x){ L.push({ sym, p: 0 }); if (egal) L = egaliser(L); else { const y = L[L.length - 1], but = Math.round(100 / L.length); y.p = Math.min(r, but); while (y.p < Math.min(but, PAS)){ const g = L.filter(z => z !== y).sort((m, n) => n.p - m.p)[0]; if (!g || g.p < 2) break; g.p--; y.p++; } } }
  else if (a === 'ot' && x){ L = L.filter(y => y !== x); if (egal && L.length) L = egaliser(L); }
  else if (a === 'mo' && x){ x.p = Math.max(1, x.p - PAS); egal = false; }
  else if (a === 'pl' && x){ let k = Math.min(PAS, r); x.p += k; const g = L.filter(y => y !== x).sort((m, n) => n.p - m.p)[0]; if (k < PAS && g){ k = Math.min(PAS - k, g.p - 1); g.p -= k; x.p += k; } egal = false; }   // plus rien de côté : pris sur la plus grosse ligne
  else if (a === 'eg'){ if (L.length) L = egaliser(L); egal = true; }
  else if (a === 'raz'){ L = []; egal = true; }
  return { cap: P.cap, egal, L };
}
async function construire(s, ici){
  const L = choisies(), V = {}; await Promise.all(L.map(async x => { try { V[x.sym] = divi() ? (await dividende(x)).d || { y: 0, non: 1 } : await fiche(x); } catch(e){ V[x.sym] = null; } })); if (!ici()) return;
  run.pt = { V, av: null, neuf: null }; montrePtf();
}
function montrePtf(){
  const s = $('pvSc'), L = choisies(), P = ptf(), { V, av, neuf } = run.pt, dv = divi(), r = resteP(P.L), eur = v => nf(v, v < 100 && v % 1 ? 2 : 0) + nb + '€', de = y => L.find(x => x.sym === y.sym), pris = new Set(P.L.map(x => x.sym)), an = P.L.reduce((a, x) => a + P.cap * x.p / 100 * ((V[x.sym] || {}).y || 0) / 100, 0), place = P.cap * (100 - r) / 100;
  const ec = f => f && isNum(f.juste) && isNum(f.cours) ? (f.cours / f.juste - 1) * 100 : null, sous = x => { const v = V[x.sym]; if (dv) return !v ? 'rendement absent' : v.non ? 'pas de dividende' : nf(v.y, 1) + nb + '% de rendement'; const e = ec(v); return e == null ? 'pas de prix juste' : nf(Math.abs(e), 0) + nb + '% ' + (e < 0 ? 'sous' : 'au-dessus de') + ' mon prix juste'; };
  let a = 0; const arcs = P.L.map((x, i) => { const d = a; a += x.p; const m = (d + x.p / 2) / 100 * 2 * Math.PI; return { x, c: COUL[i % COUL.length], d, X: 50 + Math.sin(m) * 38, Y: 50 - Math.cos(m) * 38 }; });
  const abs = P.L.filter(x => !V[x.sym] || !dv && ec(V[x.sym]) == null).length, cand = c => { const M = camp(L, c).filter(x => !pris.has(x.sym)); return M.length ? `<h3 class="${CAMP[c].c}">${CAMP[c].un}${M.length > 1 ? 's' : ''}</h3>${M.map(x => `<button type="button" data-pt="aj" data-sym="${esc(x.sym)}">${lg(x, 44)}<span>${esc(x.name || x.sym)}<small class="dim">${sous(x)}</small></span><b aria-hidden="true">+</b></button>`).join('')}` : ''; };
  const moy = !dv && P.L.length && !abs ? P.L.reduce((t, x) => t + ec(V[x.sym]) * x.p, 0) / (100 - r) : null;
  const bilan = !P.L.length ? '' : dv ? `<div class="g"><span>Il me verse</span><b>${eur(Math.round(an / 12 * 100) / 100)}</b><span>par mois</span></div><div><span class="dim">Par an</span><b>${eur(Math.round(an))}</b></div><div><span class="dim">Rendement moyen</span><b>${place > 0 ? nf(an / place * 100, 1) + nb + '%' : '—'}</b></div>` : `<div class="g"><span>${P.L.length} entreprise${P.L.length > 1 ? 's' : ''}</span>${moy == null ? '' : `<b class="${moy < 0 ? 'pos' : 'neg'}">${nf(Math.abs(moy), 0)}${nb}%</b><span>${moy < 0 ? 'sous' : 'au-dessus de'} mes prix justes, en moyenne</span>`}</div>`;
  s.innerHTML = `<div class="pv-tete"><h2>On construit le portefeuille ensemble</h2><label class="pt-cap">Je place <input type="number" min="100" step="1000" value="${P.cap}" data-ptcap> €</label></div>
    <div class="pt"><aside class="ck-card pt-c">${cand('bon') + cand('mauvais') || '<p class="dim">Toutes les entreprises sont dans le portefeuille.</p>'}</aside>
    <section class="ck-card pt-r"><div class="pt-d"><svg viewBox="0 0 100 100" role="img" aria-label="${esc(P.L.map(x => de(x).name + ' ' + x.p + ' %').join(', ') || 'Portefeuille vide')}"><circle cx="50" cy="50" r="38" pathLength="100" stroke="#343B41"/>${arcs.map(z => `<circle cx="50" cy="50" r="38" pathLength="100" stroke="${z.c}" stroke-dasharray="${Math.max(0.1, z.x.p - (P.L.length > 1 || r ? 0.8 : 0))} 100" stroke-dashoffset="${-z.d}" transform="rotate(-90 50 50)"/>`).join('')}</svg>${arcs.map(z => `<i style="left:${z.X}%;top:${z.Y}%"${z.x.sym === neuf ? ' class="neuf"' : ''}>${lg(de(z.x), 46)}</i>`).join('')}<div>${P.L.length ? `<b>${eur(P.cap)}</b><span class="dim">${r ? eur(P.cap * r / 100) + ' de côté' : 'tout est placé'}</span>` : '<span class="dim">Clique sur une entreprise pour commencer</span>'}</div></div></section>
    <section class="ck-card pt-l">${P.L.length ? arcs.map(z => `<div class="pt-x${z.x.sym === neuf ? ' neuf' : ''}"><i style="background:${z.c}"></i>${lg(de(z.x), 40)}<span class="n">${esc(de(z.x).name)}<small class="dim">${eur(Math.round(P.cap * z.x.p / 100))}${dv && V[z.x.sym] && V[z.x.sym].y ? ', ' + eur(Math.round(P.cap * z.x.p / 100 * V[z.x.sym].y / 100)) + ' par an' : ''}</small></span><button type="button" data-pt="mo" data-sym="${esc(z.x.sym)}" aria-label="Moins de ${esc(de(z.x).name)}"${z.x.p <= 1 ? ' disabled' : ''}>−</button><b>${z.x.p}${nb}%</b><button type="button" data-pt="pl" data-sym="${esc(z.x.sym)}" aria-label="Plus de ${esc(de(z.x).name)}"${z.x.p >= 100 || !r && P.L.length < 2 ? ' disabled' : ''}>+</button><button type="button" class="x" data-pt="ot" data-sym="${esc(z.x.sym)}" aria-label="Retirer ${esc(de(z.x).name)}">${ic('x')}</button></div>`).join('') : '<p class="dim">Le portefeuille est vide.</p>'}
      <div class="pt-g">${P.L.length > 1 && !P.egal ? '<button type="button" data-pt="eg">Parts égales</button>' : ''}${P.L.length ? '<button type="button" data-pt="raz">Recommencer</button>' : ''}${av ? '<button type="button" data-pt="an">↶ Annuler</button>' : ''}</div></section></div>
    <div class="ck-card pt-b">${bilan || '<span class="dim">Ce que donne le portefeuille s’affichera ici.</span>'}</div><p class="dim small pt-n">Exemple pour apprendre, pas un conseil en investissement.${dv ? ' Dividendes au cours d’aujourd’hui, avant impôts.' : ''}${abs ? dv ? ' Rendement absent compté à zéro.' : ' Moyenne affichée quand chaque entreprise a un prix juste.' : ''}</p>`;
}
function gestePtf(a, sym){
  const P = ptf(), N = a === 'an' ? run.pt.av : calculPtf(P, a, sym); if (!N) return; regler({ ptf: N }); run.pt.av = a === 'ot' || a === 'raz' ? P : null; run.pt.neuf = a === 'aj' ? sym : null; montrePtf();
  const b = pv.querySelector(`[data-pt="${a}"][data-sym="${sym}"]:not(:disabled)`); (b || $('pvSc')).focus({ preventScroll: true });
}
document.addEventListener('change', e => { if (!run || !e.target.dataset || e.target.dataset.ptcap == null) return; const v = Math.round(+e.target.value); if (v >= 100 && v <= 1e8) regler({ ptf: Object.assign(ptf(), { cap: v }) }); montrePtf(); });
function accroche(s){ if (tops()) return accrocheTops(s);
  const L = choisies().slice(0, 4), i = it(), t = (i && i.titre) || L.map(x => x.name).join(', ') || titreV(); s.innerHTML = `<div class="pv-acc"><div>${L.map(x => lg(x, L.length > 1 ? 110 : 150)).join('')}</div><h1>${esc(t)}</h1></div>`; }
async function programme(s, ici){   // l'image du Sommaire du Studio, dessinée par le Studio : même mise en page, mêmes noms, mêmes étiquettes
  const L = choisies(), P = PR(), b = prog(); if (!P) throw new Error('Studio non chargé');
  const p = genre() === 'hebdo' ? b : { titre: L.length > 1 ? L.length + ' entreprises à la loupe' : 'Une entreprise à la loupe', sem: P.semaine(), theme: (b && b.theme) || 'nuit', watch: L.map(x => Object.assign({}, x)), port: [], seul: L.length > 1 ? 'Mes entreprises' : 'Mon entreprise' };
  s.innerHTML = `<canvas class="pv-prog" width="1920" height="1080" role="img" aria-label="Au programme : ${esc(L.map(x => x.name).join(', '))}"></canvas>`; const cv = s.firstChild;
  await Promise.all([P.preload(p).catch(() => {}), ...['400 40px Anton', '800 30px "Plus Jakarta Sans"'].map(f => document.fonts.load(f).catch(() => {}))]); if (ici()) P.render(cv, p);
}
async function fin(s, ici){
  if (genre() === 'hebdo'){ const L = suite(); s.innerHTML = `<div class="pv-big"><h1>À la semaine prochaine</h1>${L.length ? `<section class="ck-card pv-l2"><h2>Au programme de la semaine prochaine</h2><div class="pv-lg">${liste(L)}</div></section>` : ''}</div>`; return; }
  const L = choisies(), dv = divi(), F = await Promise.all(L.map(x => fiche(x).catch(() => null))), V = dv ? await Promise.all(L.map(x => dividende(x).catch(() => null))) : []; if (!ici()) return;
  if (tops()){ const val = x => { const i = L.indexOf(x), f = F[i], v = V[i]; if (dv) return !v ? '—' : v.d ? `${nf(v.d.y, 1)}${nb}%<small class="dim">${CLASSEMENT_UNIVERS.VERD[v.d.v][0]}</small>` : '0' + nb + '%<small class="dim">pas de dividende</small>'; const e = f && isNum(f.juste) && isNum(f.cours) ? (f.cours / f.juste - 1) * 100 : null; return e == null ? '' : `${nf(Math.abs(e), 0)}${nb}%<small class="dim">${e < 0 ? 'sous' : 'au-dessus de'} mon prix juste</small>`; };
    s.innerHTML = `<div class="pv-big"><h1>Conclusion</h1><div class="pv-fins">${['bon', 'mauvais'].filter(c => camp(L, c).length).map(c => `<section class="ck-card pv-cp ${c}"><h2>${CAMP[c].un}${camp(L, c).length > 1 ? 's' : ''}</h2>${camp(L, c).map(x => `<p class="pv-li">${lg(x, 52)}<span>${esc(x.name || x.sym)}</span><b>${val(x)}</b></p>`).join('')}</section>`).join('')}</div>${dv ? '<p class="dim">Rendement au cours d’aujourd’hui, avant impôts.</p>' : ''}</div>`; return; }   // l'entreprise du jour : mon prix face au cours, rien d'annoncé pour la suite
  s.innerHTML = `<div class="pv-big"><h1>Conclusion</h1><div class="pv-fins">${L.map((x, i) => { const f = F[i], e = f && isNum(f.juste) && isNum(f.cours) ? (f.cours / f.juste - 1) * 100 : null; return `<section class="ck-card">${lg(x, 64)}<h2>${esc(x.name)}</h2><div><span class="dim">Cours</span><b>${f && isNum(f.cours) ? px(f.cours, f.dev) : '—'}</b></div><div><span class="dim">Mon prix juste</span><b>${f && isNum(f.juste) ? px(f.juste, f.dev) : 'À faire'}</b></div>${e == null ? '' : `<div class="e ${e < 0 ? 'pos' : 'neg'}"><b>${nf(Math.abs(e), 0)}${nb}%</b><span>${e < 0 ? 'sous' : 'au-dessus de'} mon prix juste</span></div>`}</section>`; }).join('')}</div></div>`;
}

/* les flux : où va l'argent (fonds sectoriels américains face au S&P 500, comme la page Marché) avec les entreprises de Wolf Univers rangées
   dans leur secteur. Un seul graphique : la rotation et le tableau des flux de la page Secteur ont été retirés à sa demande (2026-12-23) */
const PFL = [['Perf.W', 'Cette semaine'], ['Perf.1M', '1 mois'], ['Perf.3M', '3 mois']], LES = { XLK: 'la technologie', XLV: 'la santé', XLP: 'la consommation de base', XLY: 'les loisirs', XLF: 'la finance', XLI: 'l’industrie', XLE: 'l’énergie', XLB: 'les matériaux', XLU: 'les services publics', XLRE: 'l’immobilier', XLC: 'la communication' };
const SEC = {};   // secteur et métier de chaque valeur de Wolf Univers
async function lireFlux(){ if (FLU && Date.now() - FLU.at < 5 * 60000) return FLU.o; const D = await UNIVERS_EXPORT.ready() && UNIVERS_UI._state().D, V = D ? [...new Set(D.familles.flatMap(f => f.symbols))].filter(x => !SEC[x]) : [];
  const [o, q] = await Promise.all([K.scan(Object.keys(K.ETF).concat('SPY').map(t => 'AMEX:' + t), PFL.map(p => p[0])), V.length ? K.scan(V, ['sector', 'industry']).catch(() => ({})) : {}]); Object.assign(SEC, q); if (!isNum((o['AMEX:SPY'] || {})['Perf.W'])) throw new Error('S&P 500 indisponible'); FLU = { o, at: Date.now() }; return o; }
const forces = (o, k) => Object.keys(K.ETF).map(t => { const v = (o['AMEX:' + t] || {})[k]; return { t, v: isNum(v) ? v - o['AMEX:SPY'][k] : null }; }).sort((a, b) => (b.v ?? -99) - (a.v ?? -99));
const vers = F => { const h = F.filter(x => x.v > 0.3).slice(0, 2).map(x => LES[x.t]); return h.length ? 'L’argent va vers ' + h.join(' et ') : 'Aucun secteur ne se détache'; };
async function flux(s, ici){
  const o = await lireFlux(); if (!ici()) return; const k = run.fl, F = forces(o, k), mx = Math.max(1, ...F.map(x => Math.abs(x.v || 0))), D = UNIVERS_UI._state().D, par = {};
  if (D) [...new Set(D.familles.flatMap(f => f.symbols))].map(U).forEach(i => { const c = SEC[i.sym] || {}, t = K.etfOf(c.sector, c.industry); if (t && isNum(i.q[k])) (par[t] = par[t] || []).push(i); }); Object.values(par).forEach(L => L.sort((a, b) => b.q[k] - a.q[k]));
  const bas = F.filter(x => x.v < -0.3).slice(-2).reverse().map(x => LES[x.t]);
  s.innerHTML = `<div class="pv-tete"><div><h2>${vers(F)}</h2><span class="dim">${bas.length ? 'Il quitte ' + bas.join(' et ') + '. ' : ''}Face au S&amp;P 500 (${pc(o['AMEX:SPY'][k])}).</span></div><div class="ck-seg pv-seg" role="group" aria-label="Durée">${PFL.map(([v, l]) => `<button type="button" data-pf="${v}" aria-pressed="${v === k}">${l}</button>`).join('')}</div></div>
    <section class="ck-card pv-sec">${F.map(x => `<div class="pv-fr"><span>${K.ETF[x.t]}</span><i><u class="${x.v >= 0 ? 'dos' : 'face'}" style="left:${x.v < 0 ? 50 - Math.abs(x.v) / mx * 50 : 50}%;width:${Math.abs(x.v || 0) / mx * 50}%"></u></i><b class="${cl(x.v)}">${isNum(x.v) ? sg(x.v) : '—'}</b><em>${((par[x.t] || []).length > 5 ? (x.v >= 0 ? par[x.t].slice(0, 5) : par[x.t].slice(-5).reverse()) : par[x.t] || []).map(i => `<span title="${esc(UNIVERS_UI.short(i.name))} : ${pc(i.q[k])}">${logo(tvLogo(i.logo), i.name, 36)}</span>`).join('')}</em></div>`).join('')}<p class="dim small">Écart de chaque fonds sectoriel américain avec le S&amp;P 500, en points. À droite, des entreprises de Wolf Univers de ce secteur.</p></section>`;
}

/* le marché : ma Liste de surveillance TradingView (matières premières, indices et macro), CAC 40 et S&P 500 toujours là */
const FR = { 'COMEX:GC1!': 'Or', 'COMEX:SI1!': 'Argent', 'COMEX:HG1!': 'Cuivre', 'ICEEUR:BRN1!': 'Pétrole Brent', 'CBOT:ZW1!': 'Blé', 'TVC:US10Y': 'Taux américain à 10 ans', 'EURONEXT:ESE': 'ETF S&P 500 (ESE)', 'EURONEXT:ETZ': 'ETF Europe 600 (ETZ)', 'TVC:CAC40': 'CAC 40', 'TVC:VIX': 'Volatilité (VIX)', 'SP:SPX': 'S&P 500' };
const taux = s => /^TVC:[A-Z]{2}\d+Y$/.test(s), semaine = (s, o) => { const w = o['Perf.W']; if (!isNum(w)) return null; if (!taux(s)) return { v: w, t: pc(w) }; const d = o.close - o.close / (1 + w / 100); return { v: d, t: sg(d, 2) + ' pt' }; };   // un taux bouge en points, pas en pourcentage
async function lireMarche(){
  if (MAR) return MAR; const sur = await GRAPHIQUE_UI.surveillance(), rg = r => sur.S.filter(s => r.test(norm(s.titre))).flatMap(s => s.syms).map(s => s === 'FRED:VIXCLS' ? 'TVC:VIX' : s);   // le VIX de FRED n'a ni bougies ni cours du jour
  const mp = [...new Set(rg(/matiere/).concat(sur.S.flatMap(s => s.syms).filter(s => FR[s] && s.includes('!'))))];   // une matière première reste dans son groupe même si la liste a été réorganisée
  const G = [['Matières premières', mp], ['Indices et macro', [...new Set(['TVC:CAC40', 'SP:SPX'].concat(rg(/indice|macro/)))].filter(s => !mp.includes(s))]].filter(g => g[1].length);
  const o = await K.scan(G.flatMap(g => g[1]), ['description', 'close', 'currency', 'Perf.W', 'logoid']); return MAR = { G, o };
}
const nomM = (s, o) => FR[s] || UNIVERS_UI.short(o.description || s.split(':')[1]);
async function marche(s, ici){
  const M = await lireMarche(); if (!ici()) return; const tous = M.G.flatMap(g => g[1]); if (!tous.includes(run.mac)) run.mac = tous[0];
  if (!s.querySelector('.pv-mac')) s.innerHTML = `<div class="pv-mac"><div class="pv-gr"><div class="pv-tete"></div><div id="pvG"></div></div><aside class="ck-card pv-ml"></aside></div>`;
  s.querySelector('.pv-ml').innerHTML = M.G.map(g => `<h3>${g[0]}</h3>${g[1].map(x => { const o = M.o[x] || {}, w = semaine(x, o); return `<button type="button" class="gq-r" data-pm="${esc(x)}"${x === run.mac ? ' aria-current="true"' : ''}>${logo(tvLogo(o.logoid), nomM(x, o), 28)}<span class="n">${esc(nomM(x, o))}</span><span class="v ${w ? cl(w.v) : 'dim'}">${w ? w.t : '—'}</span></button>`; }).join('')}`).join('') + '<p class="dim small">Variation sur une semaine.</p>';
  const o = M.o[run.mac] || {}, w = semaine(run.mac, o), nom = nomM(run.mac, o);
  s.querySelector('.pv-tete').innerHTML = `${logo(tvLogo(o.logoid), nom, 54)}<div><h2>${esc(nom)}</h2><span class="dim">${isNum(o.close) ? taux(run.mac) ? nf(o.close, 2) + nb + '%' : nf(o.close, o.close >= 1000 ? 0 : 2) : 'cours absent'}</span></div>${w ? `<b class="pv-w ${cl(w.v)}">${w.t}<small>cette semaine</small></b>` : ''}`;
  graphe({ sym: run.mac, nom, titre: nom, logo: tvLogo(o.logoid), dev: o.currency || '' });
}
function graphe(x){ const slot = $('pvG'); if (slot) BOUGIES.monter(slot, x, true); else BOUGIES.prendre(x); }   // une seule carte de graphique dans l'appli : elle est amenée ici, puis change de valeur sur place

/* Wolf Univers, une case par filière, sur une semaine */
async function univers(s, ici){
  if (!await UNIVERS_EXPORT.ready()) throw new Error('liste introuvable'); const D = UNIVERS_UI._state().D, moy = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : null, I = (UNI = UNI || await K.scan(['TVC:CAC40', 'SP:SPX'], ['Perf.W'])); if (!ici()) return;
  const fx = await lireFlux().catch(() => null); if (!ici()) return; const F = D.familles.map(f => { const L = f.symbols.map(U).filter(i => isNum(i.q['Perf.W'])).sort((a, b) => b.q['Perf.W'] - a.q['Perf.W']); return { f, L, v: moy(L.map(i => i.q['Perf.W'])) }; }).sort((a, b) => (b.v ?? -99) - (a.v ?? -99)), all = moy(F.flatMap(x => x.L.map(i => i.q['Perf.W']))), mx = Math.max(2, ...F.map(x => Math.abs(x.v || 0))); if (!isNum(all)) throw new Error('TradingView ne répond pas');
  const r = (n, v) => `<span>${n} <b class="${cl(v)}">${pc(v)}</b></span>`;
  s.innerHTML = `<div class="pv-tete"><div><h2>Wolf Univers cette semaine</h2>${fx ? `<span class="dim">${vers(forces(fx, 'Perf.W'))} : voilà ce que ça donne chez mes entreprises.</span>` : ''}</div><div class="pv-idx">${r('Wolf Univers', all)}${r('CAC 40', (I['TVC:CAC40'] || {})['Perf.W'])}${r('S&amp;P 500', (I['SP:SPX'] || {})['Perf.W'])}</div></div>
    <div class="pv-heat" style="--n:${F.length <= 12 ? 4 : F.length <= 15 ? 5 : 6}">${F.map(x => `<div style="background:rgba(${(x.v || 0) >= 0 ? '127,198,164' : '236,148,131'},${(0.1 + Math.abs(x.v || 0) / mx * 0.5).toFixed(2)})"><span>${esc(x.f.court)}</span><span class="l">${(x.v >= 0 ? x.L.slice(0, 4) : x.L.slice(-4).reverse()).map(i => logo(tvLogo(i.logo), i.name, 28)).join('')}</span><b>${pc(x.v)}</b></div>`).join('')}</div>`;
}

/* Wolf Portfolio : la semaine en tête, puis la VRAIE page du portefeuille (camembert, valeur, positions, courbe), réglée sur le Wolf PUBLIC */
async function portefeuille(s, ici){
  await MP_UI.preload(); if (!ici()) return; const m = MP_UI._state(), D = m.D; if (!D) throw new Error('fichier illisible'); const ops = (D.accounts.wolf || { ops: [] }).ops, X = m.S, E = MP_ENGINE; if (!ops.length) throw new Error('aucune opération'); if (!Object.keys(X).length) throw new Error((m.histErr && m.histErr._) || 'cours absents');
  const today = E.isoToday(), d7 = E.addDays(today, -7), cac = D.config.cac || 'EURONEXT:PX1', spx = D.config.spx || 'SP:SPX', FX = 'FX_IDC:EURUSD', W = E.periodRows(ops, X, { today, from: d7, step: 'day' }), ch = R => W.length ? E.chain(R) * 100 : null;
  const r = (n, v) => `<span>${n} <b class="${cl(v)}">${pc(v)}</b></span>`, av = E.replay(ops, d7).pos, ap = E.replay(ops).pos, nomP = k => UNIVERS_UI.short((D.symbols[k] && D.symbols[k].nom) || (X[k] && X[k].name) || k), lgP = k => tvLogo((D.symbols[k] && D.symbols[k].logoid) || U(k).logo || (HORS[k] || {}).logoid);
  const L = Object.keys(ap).map(k => { const a = E.priceEur(X, k, d7), b = E.priceEur(X, k, today); return { k, v: av[k] && a > 0 && b > 0 ? (b / a - 1) * 100 : null, neuf: !av[k] }; }).sort((a, b) => (b.v ?? -999) - (a.v ?? -999)), mx = Math.max(1, ...L.map(x => Math.abs(x.v || 0)));
  const ACT = { BUY: 'Achat', SELL: 'Vente', DIV: 'Dividende' }, O = ops.filter(o => o.date > d7 && o.date <= today && ACT[o.type]);
  s.innerHTML = `<div class="pv-tete"><h2>Wolf Portfolio cette semaine</h2><div class="pv-idx">${r('Wolf Portfolio', ch(W))}${E.at(X[cac], today) != null ? r('CAC 40', ch(E.benchRows(W, X, cac))) : ''}${E.at(X[spx], today) != null && E.at(X[FX], today) != null ? r('S&amp;P 500 en euros', ch(E.benchRows(W, X, spx, FX))) : ''}</div></div>
    <section class="ck-card pv-sem"><div class="pv-mv${L.some(x => x.v < 0) ? L.some(x => x.v > 0) ? '' : ' bas' : ' haut'}">${L.map(x => `<div title="${esc(nomP(x.k))}"><span class="b"><i class="${(x.v || 0) >= 0 ? 'h' : 'l'}" style="height:${x.v == null ? 0 : Math.max(4, Math.abs(x.v) / mx * 46)}%"></i></span>${logo(lgP(x.k), nomP(x.k), 40)}<b class="${cl(x.v)}">${x.neuf ? 'Nouveau' : pc(x.v)}</b><small>${esc(nomP(x.k))}</small></div>`).join('')}</div>
    ${O.length ? `<div class="pv-ops"><b>Mes mouvements</b>${O.map(o => `<span>${logo(lgP(o.symbol), nomP(o.symbol), 28)}${ACT[o.type]} ${esc(nomP(o.symbol))}</span>`).join('')}</div>` : '<p class="dim">Aucun achat ni vente ces 7 derniers jours. Variation de chaque action en euros.</p>'}</section><div class="pv-page"></div>`;
  const pg = $('pageMesPortefeuilles'); if (!pg) return; MP_UI.video(true); emprunter(pg, s.querySelector('.pv-page')); pg.classList.add('active'); MP_UI.render();
}

/* l'espace d'une entreprise : cinq vues, sans quitter l'écran */
function entete(f, x){
  const e = isNum(f.juste) && isNum(f.cours) ? (f.cours / f.juste - 1) * 100 : null;
  return `<div class="pv-tete">${logo(f.logo, f.titre, 54)}<div><h2>${esc(f.titre)}</h2><span class="dim">${isNum(f.cours) ? px(f.cours, f.dev) : 'Cours absent'}${e == null ? '' : `, <span class="${e < 0 ? 'pos' : 'neg'}">${nf(Math.abs(e), 0)}${nb}% ${e < 0 ? 'sous' : 'au-dessus de'} mon prix juste</span>`}</span></div>${etape().camp ? `<span class="pv-camp ${etape().camp}">${etape().rg}</span>` : etiq(x)}<span class="pv-n dim"></span>
    <div class="ck-seg pv-seg" role="group" aria-label="Que montrer">${Object.entries(vues()).map(([k, n], i) => `<button type="button" data-pu="${k}" aria-pressed="${k === run.vue}">${n}<kbd>${i + 1}</kbd></button>`).join('')}</div></div><div class="pv-c"></div>`;
}
async function espace(x, s, ici){
  if (!FI[x.sym]) s.innerHTML = attend('Lecture de ' + x.name + '…'); const f = await fiche(x); if (!ici()) return; s.innerHTML = entete(f, x); const c = s.querySelector('.pv-c'), v = run.vue; c.className = 'pv-c pv-v' + v;
  if (v === 'g'){ c.innerHTML = '<div id="pvG"></div>'; return graphe(f); }
  if (v === 'd') return diapo(x, c, ici, f);
  if (v === 'a'){ const t = these(f), k = (h, L, non) => `<section class="ck-card"><h2>${h}</h2>${L.length ? `<ul>${L.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : `<p class="dim">${non}</p>`}</section>`; c.innerHTML = k('Pourquoi elle m’intéresse', t.pour, 'À écrire dans Mes thèses.') + k('J’achète si', t.si, 'Vient de ma fiche du loup, pas encore faite ou sans ce point.') + k('Je me trompe si', t.trompe, 'À écrire dans Mes thèses.'); return; }
  if (v === 'p') return lesPrix(f, c, ici);
  if (v === 'v'){ c.innerHTML = attend('Lecture du dividende…'); let h; try { h = await ecranDividende(x, f); } catch(e){ h = rate('Dividende indisponible', e); } if (ici()) c.innerHTML = h; return; }
  c.innerHTML = attend('Lecture des chiffres…'); let R; try { R = await ratios(f); } catch(e){ if (ici()) c.innerHTML = rate('Chiffres indisponibles', e); return; } if (!ici()) return;
  const dvc = await carteDiv(f); if (!ici()) return; const H = R.map(carte); H.splice(9, 0, dvc); c.innerHTML = H.join('');
}
function carte(r){   // un chiffre, son histoire en barres (h absent = pas d'histoire à montrer), une phrase
  const mx = Math.max(...(r.h || []).map(z => Math.abs(z.v)), 0); return `<section class="ck-card"><span class="dim">${r.t}</span><b class="n">${r.n}</b>${!r.h ? '' : r.h.length > 2 ? `<div class="pv-bars" role="img" aria-label="${r.h.map(z => z.a + ' : ' + nf(z.v, r.gros ? 0 : 1)).join(', ')}">${r.h.map(z => `<i class="${z.v < 0 ? 'moins' : ''}" title="${z.a} : ${r.gros ? nf(z.v / 1e9, 2) + ' Md' : nf(z.v, 1)}" style="height:${Math.max(3, Math.abs(z.v) / mx * 100)}%"></i>`).join('')}</div><small class="dim pv-an"><span>${r.h[0].a}</span><span>${r.h[r.h.length - 1].a}</span></small>` : '<p class="dim pv-sans">Historique non disponible</p>'}<span class="${r.c}">${r.s}</span></section>`;
}
/* mes prix : la courbe du cours et mes trois scénarios en dégradé, comme la page Analyse (js/analyse-v3.js) */
let grPrix = null; const finPrix = () => { if (grPrix){ grPrix.destroy(); grPrix = null; } }, ANS_P = [[1, '1 an'], [3, '3 ans'], [5, '5 ans'], [10, '10 ans']];
async function lesPrix(f, c, ici){
  const P = [['Pessimiste', f.pess, '#E5636B', '229,99,107'], ['Réaliste', f.juste, '#F2C43D', '242,196,61'], ['Optimiste', f.opt, '#3DC88C', '61,200,140']].filter(p => p[1] > 0).sort((a, b) => a[1] - b[1]), m = achatMax(f), k = (t, v) => `<div><span class="dim">${t}</span><b>${v > 0 ? px(v, f.dev) : '—'}</b></div>`;
  if (!P.length){ c.innerHTML = '<section class="ck-card pv-vide"><h2>Pas encore de prix juste</h2><p class="dim">Il se règle dans Prix par secteur ou dans Valorisation.</p></section>'; return; }
  c.innerHTML = attend('Lecture du cours…'); const h = await loadTvWeeklyPricesRaw(f.sym); if (!ici()) return; if (!h || h.closes.length < 10 || typeof Chart === 'undefined'){ c.innerHTML = rate('Courbe indisponible', 'le cours TradingView ne répond pas'); return; }
  const de = new Date(); de.setFullYear(de.getFullYear() - run.ans); const i0 = Math.max(0, h.dates.findIndex(d => d >= de.toISOString().slice(0, 10))), D = h.dates.slice(i0), V = h.closes.slice(i0); if (f.cours > 0){ D.push(PLANNING.today()); V.push(f.cours); }
  c.innerHTML = `<section class="ck-card pv-courbe"><div class="ck-seg" role="group" aria-label="Durée">${ANS_P.map(([n, t]) => `<button type="button" data-pz="${n}" aria-pressed="${n === run.ans}">${t}</button>`).join('')}</div><div><canvas role="img" aria-label="Cours et mes prix : ${esc(P.map(p => p[0] + ' ' + px(p[1], f.dev)).join(', '))}"></canvas></div></section><div class="pv-p3" style="--n:3">${k('Cours', f.cours)}${k('Mon prix juste', f.juste)}${k(`Max pour ${nf(m.r, m.r % 1 ? 1 : 0)}${nb}% par an`, m.v)}</div>`;
  finPrix(); const lo = P[0], hi = P[P.length - 1], T = V.concat(P.map(p => p[1])), mn = Math.min(...T), mx = Math.max(...T), marge = (mx - mn) * 0.08 || mx * 0.05;
  const degrade = x => { const a = x.chart.chartArea, y = x.chart.scales.y; if (!a || !y || lo === hi) return 'transparent'; const b = y.getPixelForValue(lo[1]), t = y.getPixelForValue(hi[1]); if (!isFinite(b) || !isFinite(t) || b === t) return 'transparent'; const g = x.chart.ctx.createLinearGradient(0, b, 0, t); P.forEach(p => g.addColorStop((p[1] - lo[1]) / (hi[1] - lo[1]), `rgba(${p[3]},.38)`)); return g; };
  const etiquettes = { id: 'pvPrix', afterDatasetsDraw(ch){
    const g = ch.ctx, a = ch.chartArea, y = ch.scales.y, tag = (t, X, Y, fond, enc) => { const w = g.measureText(t).width + 22; g.fillStyle = fond; g.beginPath(); g.roundRect(X, Y - 17, w, 34, 10); g.fill(); g.fillStyle = enc; g.fillText(t, X + 11, Y + 1); };
    g.save(); g.font = '800 18px Manrope, sans-serif'; g.textBaseline = 'middle'; const L = P.map(p => ({ p, y: y.getPixelForValue(p[1]) })).sort((q, r) => q.y - r.y); for (let n = 1; n < L.length; n++) L[n].y = Math.max(L[n].y, L[n - 1].y + 38); for (let n = L.length - 1, bas = a.bottom - 18; n >= 0; n--, bas -= 38) L[n].y = Math.max(a.top + 18, Math.min(bas, L[n].y));
    L.forEach(l => tag(l.p[0] + ' ' + px(l.p[1], f.dev), a.left + 10, l.y, 'rgba(17,20,22,.92)', l.p[2])); const M = ch.getDatasetMeta(P.length).data, z = M[M.length - 1]; if (z){ const t = px(V[V.length - 1], f.dev), w = g.measureText(t).width + 22; tag(t, a.right - w, Math.max(a.top + 18, Math.min(...M.filter(q => q.x > a.right - w - 8).map(q => q.y)) - 28), '#F1EFEA', '#111416'); } g.restore(); } };
  grPrix = new Chart(c.querySelector('canvas'), { type: 'line', plugins: [etiquettes], data: { labels: D, datasets: P.map((p, n) => ({ label: p[0], order: 1, data: D.map(() => p[1]), borderColor: p[2], borderDash: [10, 7], borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 0, fill: n && n === P.length - 1 ? 0 : false, backgroundColor: degrade })).concat({ label: 'Cours', order: 0, data: V, borderColor: '#FFFFFF', backgroundColor: '#FFFFFF', borderWidth: 3, pointRadius: V.map((_, n) => n === V.length - 1 ? 6 : 0), tension: 0, fill: false }) },
    options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, layout: { padding: { right: 8 } }, plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { title: L => L[0] ? L[0].label.split('-').reverse().join('/') : '', label: l => l.dataset.label + ' : ' + px(l.raw, f.dev) } } },
      scales: { x: { grid: { display: false }, border: { color: '#343B41' }, ticks: { color: '#A3A9AD', autoSkip: false, maxRotation: 0, font: { size: 15, family: 'Manrope' }, callback(v, n){ const d = D[n], q = D[n - 1]; if (!d || !q) return ''; return run && run.ans === 1 ? d.slice(0, 7) !== q.slice(0, 7) && (+d.slice(5, 7) - 1) % 3 === 0 ? d.slice(5, 7) + '/' + d.slice(2, 4) : '' : d.slice(0, 4) !== q.slice(0, 4) ? d.slice(0, 4) : ''; } } },
        y: { position: 'right', grid: { color: '#2B3136' }, border: { display: false }, suggestedMin: Math.max(0, mn - marge), suggestedMax: mx + marge, ticks: { color: '#A3A9AD', font: { size: 15, family: 'Manrope' }, callback: v => mx >= 100 ? px(v, f.dev).replace(/,00(?=\D*$)/, '') : px(v, f.dev) } } } } });
}
/* le dividende de chaque année : montant de TradingView (monnaie du cours, livres pour un cours en pence) et part du cours de fin d'exercice. Monnaie pas sûre = montant seul, sans signe ni pourcentage */
const DA = {};
function divAns(f){
  return DA[f.sym] = DA[f.sym] || (async () => {
    const s = await SOLIDITE.get(f.sym); if (!s || s.err) throw new Error((s && s.err) || 'historique absent'); const R = s.rows.slice(-10).filter(r => isNum(r.dps)), q = f.dev, mon = q === 'GBX' || q === 'GBp' ? 'GBP' : q; if (!R.some(r => r.dps > 0)) return { R: [], mon };
    const [o, h] = await Promise.all([K.scan([f.sym].concat(mon === 'USD' ? [] : 'FX_IDC:' + mon + 'USD'), ['dps_common_stock_prim_issue_fy', 'fiscal_period_end_fy', 'close']), loadTvWeeklyPricesRaw(f.sym)]), v = o[f.sym] || {}, fx = mon === 'USD' ? 1 : (o['FX_IDC:' + mon + 'USD'] || {}).close, der = R[R.length - 1].dps, rap = der > 0 ? v.dps_common_stock_prim_issue_fy / der : 0, loin = t => Math.abs(Math.log(rap / t));
    const sur = rap > 0 && fx > 0 && loin(fx) < 0.2 && loin(fx) <= loin(1), fin = v.fiscal_period_end_fy ? new Date(v.fiscal_period_end_fy * 1000) : null;
    return { mon, sur, R: R.map(r => { let c = null; if (sur && h && fin){ const d = new Date(fin); d.setUTCFullYear(d.getUTCFullYear() - (s.fy - r.annee)); const t = d.toISOString().slice(0, 10), n = h.dates.map(z => z <= t).lastIndexOf(true); if (n >= 0 && Date.parse(t) - Date.parse(h.dates[n]) < 21 * 864e5) c = h.closes[n]; } return { a: r.annee, v: r.dps, p: c > 0 ? r.dps * (mon !== q ? 100 : 1) / c * 100 : null }; }) };
  })().catch(e => { delete DA[f.sym]; throw e; });
}
async function carteDiv(f){
  const t = '<span class="dim">Dividende versé chaque année, par action</span>'; let D; try { D = await divAns(f); } catch(e){ return `<section class="ck-card pv-da">${t}<p class="dim pv-sans">Indisponible : ${esc(e.message)}</p></section>`; }
  if (!D.R.length) return `<section class="ck-card pv-da">${t}<p class="dim pv-sans">Pas de dividende connu</p></section>`; const mx = Math.max(...D.R.map(r => r.v)), prix = D.R.some(r => r.p != null), mt = v => nf(v, v < 0.1 && v ? 3 : v >= 100 ? 0 : 2);
  return `<section class="ck-card pv-da">${t}<div class="b">${D.R.map(r => `<div><b>${mt(r.v)}</b><i style="height:${Math.max(3, r.v / mx * 100) * 0.6}%"></i><em>${isNum(r.p) ? nf(r.p, 1) + nb + '%' : '—'}</em><small>${r.a}</small></div>`).join('')}</div><span class="dim">${D.sur ? `En ${{ EUR: 'euros', USD: 'dollars', GBP: 'livres', CHF: 'francs suisses' }[D.mon] || esc(D.mon)}` : 'Monnaie non confirmée'}${prix ? ', et en % du cours de fin d’exercice' : '. Pourcentage non calculé'}</span></section>`;
}
async function diapo(x, c, ici, f0){
  if (!f0) c.innerHTML = attend('Ouverture du diaporama…'); const f = f0 || await fiche(x); if (!ici()) return; await ATELIER_UI.ensure(); if (!ici()) return;
  if (!aDiapo(noms(f)) || !await ATELIER_UI.presenter(noms(f), c)){ if (ici()) c.innerHTML = `<section class="ck-card pv-vide"><h2>Pas encore de diaporama pour ${esc(f.titre)}</h2><p class="dim">Demande à Claude : « fais le diaporama de ${esc(f.titre)} ».</p></section>`; return; } if (!ici()) return ATELIER_UI.fermer(); ecran();
}
function vue(v, clavier){ if (!etape().co || !vues()[v]) return; run.vue = v; scene().then(() => { const b = run && (clavier ? $('pvSc') : pv.querySelector(`[data-pu="${v}"]`)); if (b) b.focus({ preventScroll: true }); }); }
function valeur(sym, clavier){ run.mac = sym; marche($('pvSc'), () => !!run).then(() => { const b = pv && (clavier ? $('pvSc') : pv.querySelector('[data-pm][aria-current]')); if (b) b.focus(); }); }
function sortie(e){   // un lien de la page empruntée ne quitte pas le tournage : il mène à l'étape de cette entreprise, ou ne fait rien
  const b = e.target.closest('.pv-page [data-open],.pv-page [data-valo],.pv-page [data-page]'); if (!b) return; e.stopPropagation(); const i = etapes().findIndex(x => x.co && x.co.sym === (b.dataset.open || b.dataset.valo)); if (i >= 0) aller(i);
}
function clic(e){
  const b = e.target.closest('button'); if (!b || b.disabled){ if (slide() && e.target.closest('.aw-ecr-stage') && !document.fullscreenElement) pas(1); return; } const d = b.dataset;
  if (d.pt) gestePtf(d.pt, d.sym); else if (d.pn) pas(+d.pn); else if (d.pe) aller(+d.pe); else if (d.pu) vue(d.pu); else if (d.pm) valeur(d.pm); else if (d.pf){ run.fl = d.pf; scene(); } else if (d.pz){ run.ans = +d.pz; scene().then(() => { const z = pv && pv.querySelector(`[data-pz="${d.pz}"]`); if (z) z.focus({ preventScroll: true }); }); }
  else if (d.scrGo != null) ecran();   // chapitre du diaporama cliqué
  else if (d.pa === 'fin') quitter(); else if (d.pa === 're') scene(); else if (d.pa === 'plein'){ if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
}
window.addEventListener('keydown', e => {   // avant tous les autres raccourcis de l'appli (liste du graphique, diaporama, Atelier)
  if (!run || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, k = e.key; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
  const fait = f => { e.preventDefault(); e.stopImmediatePropagation(); f(); };
  if (k === 'Escape' && $('mpZoom')) return;   // camembert agrandi : Échap le referme d'abord
  if (k === 'Escape'){ const b = pv.contains(BOUGIES.cote) ? BOUGIES._test.etat() : {}; if (b.outil || b.sel || document.fullscreenElement) return; return fait(quitter); }   // un tracé en cours s'arrête d'abord
  if (k === 'ArrowRight' || k === 'PageDown') return fait(() => pas(1)); if (k === 'ArrowLeft' || k === 'PageUp') return fait(() => pas(-1));
  if (k === 'ArrowUp' || k === 'ArrowDown'){ if (etape().k !== 'mac' || !MAR) return e.stopImmediatePropagation(); const L = MAR.G.flatMap(g => g[1]); return fait(() => valeur(L[(L.indexOf(run.mac) + (k === 'ArrowDown' ? 1 : -1) + L.length) % L.length], true)); }
  if (/^[1-6]$/.test(k) && etape().co && !e.shiftKey) return fait(() => vue(Object.keys(vues())[k - 1], true));
}, true);
window.VIDEO_UI = { onShow, ouvrir, pubDe, _st: () => ({ S, run, prets, err, prix, theses, FI, RA, MAR }), _test: { calculPtf, ptf, bouger, description, chapitres, demandeMontage, regler, cfg, genre, aligner, fiche, ratios, achatMax, these, etapes, choisies, lancer, quitter, aller, pas, vue } };
})();
