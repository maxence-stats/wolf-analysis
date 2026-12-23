/* ============================================================
   MON GRAPHIQUE EN BOUGIES (2026-12-22, voir docs/analyse.md), dans la fiche entreprise.
   Dessin : Lightweight Charts, la bibliothèque gratuite de TradingView (le widget gratuit, lui, ne sait ni afficher mes prix ni
   ouvrir toutes les actions européennes). Cours : TradingView, /api/tv/history&ohlc=1, bougies quotidiennes regroupées ici.
   Lignes : les achats max de mes trois scénarios et mon prix juste réaliste en pointillé, tous LUS dans Prix par secteur (jamais recalculés ici), mon prix payé.
   `wolfNiveaux` { '<symbole>': [{ id, p, t }] } = mes niveaux. `wolfTraces` { '<symbole>': [zone | canal], corbeille: [{ sym, at, x }] } :
     zone  { id, k: 'zone', s: 'sup' | 'res', d: date de départ, h, b, t }
     canal { id, k: 'canal', a: [date, prix], b: [date, prix], c: [date, prix], ext, extg, t } : a et b sur une branche, c sur l'autre ;
     ty : 'hausse' | 'neutre' | 'baisse' choisi à la main (absent = lu dans la pente) ; ext : prolongé à droite (absent = oui), extg : prolongé à gauche (absent = non). La médiane est toujours calculée, jamais enregistrée.
     stylo { id, k: 'stylo', c: couleur, w: épaisseur, p: [[jour, prix], ...] } : trait à main levée, jour = nombre de jours depuis 1970, avec décimales.
   La même carte sert à la fiche, à la page Graphique et au plein écran ; sa liste de valeurs (`cote`) est remplie par js/graphique.js.
   Les deux sont dans KEYS (js/stockage-fichier.js). `wolfBougies` = réglages d'affichage seulement.
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit; if (!K) return;
const { esc, isNum, nf, px } = K, LN = 'wolfNiveaux', LT = 'wolfTraces', LB = 'wolfBougies';
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch(e){ return d; } };
const V = Object.assign({ tf: 'S', ans: 5, mm: true, log: false, aim: true, off: [], fond: 'sombre', cote: true }, lire(LB, {}));
if (!Array.isArray(V.mms)) V.mms = V.mm ? [200] : [];   // ancien réglage « Moyenne 200 semaines »
if (!Array.isArray(V.off)) V.off = [];
const TF = [['J', 'J', 'Une bougie par jour'], ['S', 'S', 'Une bougie par semaine'], ['M', 'M', 'Une bougie par mois']];
const ANS = [[1, '1 an'], [3, '3 ans'], [5, '5 ans'], [10, '10 ans'], [99, 'Tout']];
const MM = [[20, '#3FD67C'], [30, '#F4DE4F'], [50, '#F6932F'], [100, '#F25C54'], [200, '#B07CF7']], MM_SEM = '#9DB7D5';
const COUL = { sup: '#7FC6A4', res: '#EC9483', canal: '#B4B9BD', niv: '#F1EFEA' }, UNITE = { J: 'jours', S: 'semaines', M: 'mois' };
// Bougies de baisse en gris (fond sombre) ou en noir (fond clair) : son choix du 2026-12-22, le rouge attirait trop l'œil.
const FONDS = { sombre: { fond: '#0F1214', texte: '#C9CDCF', grille: '#1D2226', bord: '#343B41', haut: '#7FC6A4', bas: '#AEB5BA', encre: '#F1EFEA' }, clair: { fond: '#FFFFFF', texte: '#3B4248', grille: '#EEF0F1', bord: '#D5D9DC', haut: '#2FA37A', bas: '#1B1F22', encre: '#1B1F22', clair: true } };
// Fonds au choix (2026-12-23, le blanc fait mal aux yeux). V.fond = 'sombre', 'clair' ou une couleur '#rrggbb' : le reste de la palette en est déduit.
const CHOIX_FOND = [['sombre', 'Noir', '#0F1214'], ['#20262B', 'Gris foncé', '#20262B'], ['#D5D9DB', 'Gris clair', '#D5D9DB'], ['#EFE8D8', 'Crème', '#EFE8D8'], ['clair', 'Blanc', '#FFFFFF']];
const palettes = {};
function palette(h){
  if (palettes[h]) return palettes[h];
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), l = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), clair = .2126 * l[0] + .7152 * l[1] + .0722 * l[2] > .18;
  const vers = (x, p) => '#' + c.map(v => Math.round(v + (x - v) * p).toString(16).padStart(2, '0')).join('');
  return palettes[h] = Object.assign({}, clair ? FONDS.clair : FONDS.sombre, { fond: h, grille: vers(clair ? 0 : 255, .07), bord: vers(clair ? 0 : 255, .18) });
}
let fondOuvert = false;
const CLAIR = { '#EC9483': '#C94F3D', '#E0AE4A': '#A87408', '#7FC6A4': '#23805A', '#C9A2F2': '#8145C6', '#9DB7D5': '#44688F', '#B4B9BD': '#6B7278', '#F1EFEA': '#1B1F22', '#3FD67C': '#12A150', '#F4DE4F': '#D9B400', '#F6932F': '#EE7A00', '#F25C54': '#D92D20', '#B07CF7': '#7A35D0' };
// Couleurs des bougies (2026-12-23, sa demande) : un choix pour les fonds foncés, un autre pour les fonds clairs. V.bou = { sombre: [hausse, baisse], clair: [hausse, baisse] }, absent = couleurs de FONDS.
const BOUGIE = { sombre: [['Vert et gris', '#7FC6A4', '#AEB5BA'], ['Vert et rouge', '#3FBF8A', '#F2645A'], ['Blanc et gris', '#FFFFFF', '#6F7A83'], ['Or et gris', '#E0AE4A', '#8B959C'], ['Bleu et orange', '#5AA9E6', '#F0934E']],
  clair: [['Vert et noir', '#2FA37A', '#1B1F22'], ['Vert et rouge', '#16946A', '#D63A2F'], ['Gris et noir', '#9AA3AA', '#111416'], ['Or et noir', '#B98412', '#1B1F22'], ['Bleu et orange', '#1F78C1', '#D9660F']] };
const F0 = () => FONDS[V.fond] || (/^#[0-9a-f]{6}$/i.test(V.fond) ? palette(V.fond) : FONDS.sombre), genre = () => F0().clair ? 'clair' : 'sombre';
const F = () => { const f = F0(), b = V.bou && V.bou[genre()]; return Array.isArray(b) && b.length === 2 && b.every(c => /^#[0-9a-f]{6}$/i.test(c)) ? Object.assign({}, f, { haut: b[0], bas: b[1] }) : f; }, T = c => F().clair ? CLAIR[c] || c : c;
const AIDE = { niv: ['Clique à la hauteur de ton niveau'], sup: ['Support : clique un bord de la zone', 'Clique l’autre bord'], res: ['Résistance : clique un bord de la zone', 'Clique l’autre bord'],
  mesure: ['Mesurer : clique le point de départ', 'Clique le point d’arrivée, plus haut ou plus bas', 'Clique ailleurs pour une nouvelle mesure'],
  canal: ['Canal : clique un 1er creux ou sommet', 'Clique un 2e point sur la même branche. Garde Maj enfoncée pour un canal horizontal', 'Clique un point sur l’autre branche'] };
const PC = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const el = document.createElement('section'); el.className = 'ck-card bg-card'; const main = document.createElement('div'), cote = document.createElement('aside'); main.className = 'bg-main'; cote.className = 'bg-cote'; cote.hidden = true; el.append(main, cote);
let roue = null;   // canal dont les réglages (engrenage) sont ouverts
let hote = null, page = false;   // hote : l'entreprise de la fiche, retrouvée en sortant du plein écran ; page : la carte est dans la page Graphique
let cur = null, bars = {}, chart = null, serie = null, prim = null, A = [], dec = 2, courbes = [], lignes = {}, etat = '', err = null, vu = null, attente = null;
let outil = null, pts = [], fantome = null, sel = null, glisse = null, brouillon = null, pile = [], Z = { niv: [], tr: [], cor: [] }, appui = null, recul = 0.08, PX = [], aCadrer = false, observe = null, remonte = false, ouvert = false;

/* ---------- données ---------- */
const sur = k => { const r = localStorage.getItem(k); if (!r) return {}; const o = JSON.parse(r); if (!o || typeof o !== 'object') throw new Error('format inattendu'); return o; };   // illisible = on n'écrit pas par-dessus
function relire(){ if (!cur) return; const T = lire(LT, {}); Z = { niv: lire(LN, {})[cur.sym] || [], tr: T[cur.sym] || [], cor: (T.corbeille || []).filter(c => c.sym === cur.sym) }; }
const tous = () => Z.niv.concat(Z.tr).map(x => brouillon && brouillon.id === x.id ? brouillon : x);
const trouve = id => tous().find(x => x.id === id) || null;
const neuf = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function changer(id, apres, sansPile){   // seule porte d'écriture : ajoute, remplace ou retire UN tracé (retiré = corbeille)
  try {
    const N = sur(LN), T = sur(LT), s = cur.sym, niv = apres ? !apres.k : (N[s] || []).some(x => x.id === id), O = niv ? N : T, L = (O[s] || []).slice(), i = L.findIndex(x => x.id === id), avant = i < 0 ? null : L[i];
    if (!apres && !avant) return false;
    if (!apres){ L.splice(i, 1); T.corbeille = (T.corbeille || []).concat({ sym: s, at: new Date().toISOString(), x: avant }); }
    else if (i < 0){ L.push(apres); if (T.corbeille) T.corbeille = T.corbeille.filter(c => !(c.sym === s && c.x.id === id)); }
    else L[i] = apres;
    if (L.length) O[s] = L; else delete O[s];
    const t = JSON.stringify(T); if (!apres || !niv || t !== (localStorage.getItem(LT) || '{}')) localStorage.setItem(LT, t);   // la corbeille d'abord : jamais de disparition sans copie
    if (niv) localStorage.setItem(LN, JSON.stringify(N));
    if (!sansPile){ pile.push({ id, avant }); if (pile.length > 80) pile.shift(); }
    err = null; relire(); return true;
  } catch(e){ err = 'Tracé non enregistré : ' + (/quota/i.test(e.name + e.message) ? 'mémoire du navigateur pleine' : e.message); relire(); return false; }
}
const garder = () => { V.mm = V.mms.includes(200); try { localStorage.setItem(LB, JSON.stringify(V)); } catch(e){} };

/* ---------- bougies et dates ---------- */
const iso = t => new Date(t * 1000).toISOString().slice(0, 10), J = d => Date.parse(d) / 864e5, isoJ = j => new Date(j * 864e5).toISOString().slice(0, 10);
function grouper(B, tf){   // B = [[t, o, h, b, c]] quotidiens ; jo, jh, jb, jc = jour exact de chaque extrême, pour accrocher un tracé au bon jour
  const out = []; let last = null;
  B.forEach(b => {
    const d = new Date(b[0] * 1000), j = iso(b[0]), k = tf === 'J' ? j : tf === 'M' ? j.slice(0, 7) : iso(b[0] - ((d.getUTCDay() + 6) % 7) * 86400);
    if (last && last.k === k){ if (b[2] > last.high){ last.high = b[2]; last.jh = j; } if (b[3] < last.low){ last.low = b[3]; last.jb = j; } last.close = b[4]; last.jc = j; }
    else out.push(last = { k, time: tf === 'M' ? k + '-01' : k, open: b[1], high: b[2], low: b[3], close: b[4], jo: j, jh: j, jb: j, jc: j });
  });
  return out;
}
function moyenne(A, n){ const out = []; let s = 0; A.forEach((x, i) => { s += x.close; if (i >= n) s -= A[i - n].close; if (i >= n - 1) out.push({ time: x.time, value: s / n }); }); return out; }
const pas = () => ({ J: 1.4, S: 7, M: 30.4375 })[V.tf];
function idx(d){   // date -> numéro de bougie (la bougie qui contient ce jour ; au-delà des cours : prolongé)
  const n = A.length; if (d < A[0].time) return -Math.max(1, Math.floor((J(A[0].time) - J(d)) / pas() + 1e-9));
  if (d >= A[n - 1].time) return n - 1 + Math.floor((J(d) - J(A[n - 1].time)) / pas() + 1e-9);
  let a = 0, b = n - 1; while (b - a > 1){ const m = (a + b) >> 1; if (A[m].time <= d) a = m; else b = m; } return a;
}
function dateDe(i){ const n = A.length; return i < 0 ? isoJ(J(A[0].time) - Math.ceil(-i * pas())) : i > n - 1 ? isoJ(J(A[n - 1].time) + Math.ceil((i - n + 1) * pas())) : A[i].time; }

/* ---------- comparer plusieurs entreprises (2026-12-23) ----------
   Comme sur TradingView : l'entreprise affichée garde ses bougies, chaque entreprise ajoutée est une ligne, et l'échelle passe en pourcentage depuis le bord
   gauche de l'écran. Chacune dans sa devise. Rien n'est enregistré ; la comparaison suit quand on change d'entreprise dans la liste. */
const CPAL = [['#4A9FE0', '#1F78C1'], ['#F0934E', '#C9590F'], ['#E58AC0', '#B83280'], ['#4FD0E0', '#0E8A9A'], ['#A9C34F', '#64801A']];
let CMP = [], cOuvert = false, cHits = null, cMot = '', cSeq = 0, cT = null;   // CMP : [{ sym, nom, i (couleur), v (valeurs alignées sur A), s (série dessinée) }]
const actives = () => CMP.filter(c => !cur || c.sym !== cur.sym), enLog = () => V.log && !actives().length, echelle = () => actives().length ? 2 : V.log ? 1 : 0;   // 0 normale, 1 logarithmique, 2 pourcentage
const teinteC = c => CPAL[c.i][F().clair ? 1 : 0];
function aligner(sym){   // une valeur par bougie affichée : aucune date ajoutée à l'axe, sinon mes tracés se décaleraient
  const B = grouper(bars[sym], V.tf); let i = -1; return A.map((b, k) => { const n = A[k + 1] ? A[k + 1].time : '9999'; while (B[i + 1] && B[i + 1].time < n) i++; return i >= 0 && J(b.time) - J(B[i].time) < pas() * 3 + 7 ? B[i].close : null; });
}
function comparaisons(){   // lignes sur le graphique
  if (!chart) return; const L = window.LightweightCharts, ici = actives();
  CMP.forEach(c => { if (c.s && (c.ch !== chart || !ici.includes(c))){ if (c.ch === chart) chart.removeSeries(c.s); c.s = null; } c.v = null; });
  ici.forEach(c => { if (!bars[c.sym]) return; c.v = aligner(c.sym); if (!c.s){ c.s = chart.addLineSeries({ priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: true }); c.ch = chart; } c.s.applyOptions({ color: teinteC(c), lineWidth: 2 }); c.s.setData(A.map((b, k) => c.v[k] == null ? { time: b.time } : { time: b.time, value: c.v[k] })); });
  chart.priceScale('right').applyOptions({ mode: echelle() }); puces();
}
function gain(v){   // variation sur la partie visible du graphique
  const r = chart && ts().getVisibleLogicalRange(); if (!r || !v) return null; const n = A.length - 1, z = Math.min(n, Math.floor(r.to)); let a = Math.max(0, Math.floor(r.from));   // même départ que l'axe : la bougie qui touche le bord gauche
   while (a < z && v[a] == null) a++; return a < z && v[a] > 0 && v[z] != null ? (v[z] / v[a] - 1) * 100 : null;
}
function puces(){
  const b = q('.bg-cmp'); if (!b) return; const L = actives(), pc = v => v == null ? '' : ` <b class="${v < 0 ? 'neg' : 'pos'}">${v < 0 ? '−' : '+'}${nf(Math.abs(v), 0)}\u00a0%</b>`; b.hidden = !L.length || etat !== 'ok';
  remplir(b, !L.length ? '' : `<span class="bg-c"><i style="background:${F().haut}"></i>${esc(cur.titre || cur.nom)}${pc(gain(A.map(x => x.close)))}</span>${L.map(c => `<span class="bg-c"><i style="background:${teinteC(c)}"></i>${esc(c.nom)}${c.v ? pc(gain(c.v)) : rate[c.sym] ? ' <small>cours indisponibles</small>' : ' <small>lecture…</small>'}<button type="button" data-bg="cdel" data-v="${esc(c.sym)}" title="Retirer" aria-label="Retirer ${esc(c.nom)}">×</button></span>`).join('')}<button type="button" class="ck-link" data-bg="cvide">Tout retirer</button><small class="dim">Variation sur la période visible, chacune dans sa devise, sans les dividendes.${PX.some(x => x.p) ? ' Mes lignes de prix reviennent dès que je retire la comparaison.' : ''}</small>`);
}
function panneauC(){   // recherche « Comparer »
  const p = q('.bg-cp'); if (!p) return; p.hidden = !cOuvert; const b = q('[data-bg="cmp"]'); if (b){ b.setAttribute('aria-expanded', cOuvert); b.disabled = etat !== 'ok'; } if (!cOuvert) return;
  const plein = actives().length >= CPAL.length, R = cHits || [{ symbol: 'TVC:CAC40', name: 'CAC 40' }, { symbol: 'TVC:SXXP', name: 'STOXX 600' }, { symbol: 'SP:SPX', name: 'S&P 500' }];
  remplir(q('.bg-cr'), plein ? `<p class="dim small">${CPAL.length} entreprises au plus : retires-en une pour en ajouter une autre.</p>` : cMot ? `<p class="dim small" role="status">${esc(cMot)}</p>` : R.map(x => { const deja = x.symbol === cur.sym || CMP.some(c => c.sym === x.symbol); return `<button type="button" data-bg="cadd" data-v="${esc(x.symbol)}" data-nom="${esc(x.name || '')}"${deja ? ' disabled' : ''}><span>${esc(x.name || x.symbol)}</span><small>${deja ? 'déjà affichée' : esc(x.symbol)}</small></button>`; }).join('') || '<p class="dim small">Rien trouvé.</p>');
}
async function chercherC(t){
  const n = ++cSeq; if (t.trim().length < 2){ cHits = null; cMot = ''; return panneauC(); } cMot = 'Recherche sur TradingView…'; panneauC();
  try { const R = await BLOCS.chercher(t); if (n !== cSeq) return; cHits = R; cMot = ''; } catch(e){ if (n !== cSeq) return; cHits = []; cMot = 'Recherche impossible : ' + e.message + '.'; } panneauC();
}
function ajouterC(sym, nom){
  if (sym === cur.sym || CMP.some(c => c.sym === sym) || actives().length >= CPAL.length) return; const pris = CMP.map(c => c.i); let i = CPAL.findIndex((_, k) => !pris.includes(k)); if (i < 0){ CMP = actives(); i = CPAL.findIndex((_, k) => !CMP.some(c => c.i === k)); }
  const court = nom && window.UNIVERS_UI ? UNIVERS_UI.short(nom) : nom; CMP.push({ sym, nom: court || sym.split(':')[1], i }); delete rate[sym]; comparaisons(); maj(); precharger([sym]);
}
function retirerC(sym){ CMP.forEach(c => { if ((!sym || c.sym === sym) && c.s && c.ch === chart) chart.removeSeries(c.s); }); CMP = sym ? CMP.filter(c => c.sym !== sym) : []; comparaisons(); maj(); }

/* ---------- mes prix ---------- */
function paye(){   // prix payé en euros, positions visibles seulement (PEA et CTO : code entré, voir heldAll)
  if (cur.dev !== 'EUR' || !K.heldAll().includes(cur.sym)) return null;
  const C = MP_UI._state().D.accounts; let q = 0, c = 0;
  ['wolf'].concat(typeof persoUnlocked !== 'undefined' && persoUnlocked ? ['pea', 'cto'] : []).forEach(k => { const p = MP_ENGINE.replay((C[k] || {}).ops || []).pos[cur.sym]; if (p && p.qty > 0){ q += p.qty; c += p.cost; } });
  return q ? c / q : null;
}
function achats(nom, sym, dev){   // tout est LU dans Prix par secteur, jamais recalculé ici : { p (réaliste), pess, opt, juste, r, m, meth } ou { non: raison }
  let t = window.PRIX_UI && PRIX_UI.achatsMax ? PRIX_UI.achatsMax(nom, sym) : { non: 'Prix par secteur non chargé' }; const dv = d => d === 'GBp' ? 'GBX' : d;
  if (dev && t.devise && dv(t.devise) !== dv(dev)){
    if (dv(dev) !== 'GBX' || t.devise !== 'GBP') return { non: 'fiche en ' + t.devise + ', cours en ' + dev };
    t = Object.assign({}, t); ['p', 'pess', 'opt', 'juste'].forEach(k => { if (t[k]) t[k] *= 100; });   // fiche en livres, cours en pence
  }
  return t;
}
const achatMax = () => achats(cur.nom, cur.sym, cur.dev);
function prix(){   // mes prix automatiques, dans l'ordre de la légende
  const m = achatMax(), pc = v => nf(v, Number.isInteger(+v) ? 0 : 1) + '\u00a0%', taux = pc(m.p ? m.r : 12) + (m.m > 0 ? ', marge ' + pc(m.m) : '');
  const L = [['pess', 'pessimiste', m.pess, '#EC9483'], ['max', 'réaliste', m.p, '#E0AE4A'], ['opt', 'optimiste', m.opt, '#7FC6A4']].map(([k, t, p, c]) => ({ k, t: 'Achat max ' + t, p: isNum(p) && p > 0 ? p : null, c, non: m.non || 'ce scénario ne donne pas de prix', charge: m.charge,
    info: 'Prix à payer pour gagner ' + taux + ' par an si mon scénario ' + t + ' arrive' }));
  Object.assign(L[1], { taux, meth: m.p ? m.meth : '', attente: window.valoNonEnvoyee && !m.charge ? valoNonEnvoyee(cur.nom, m.sc ? m : null) : null, autre: m.p && +m.r !== 12 ? pc(m.r) : null });
  L.push({ k: 'juste', t: 'Prix juste réaliste', p: m.juste || null, c: '#E0AE4A', tirets: true, non: m.non || 'pas de prix', charge: m.charge, info: 'Ce que l’entreprise vaut aujourd’hui dans mon scénario réaliste (Prix par secteur)' });
  const q = paye(); if (q) L.push({ k: 'paye', t: 'Prix payé', p: q, c: '#9DB7D5' });
  L.forEach(x => { x.c = T(x.c); }); return L;
}
const visible = k => !V.off.includes(k);
const TYPES = [['hausse', 'Haussier'], ['neutre', 'Neutre'], ['baisse', 'Baissier']], CTY = { hausse: COUL.sup, neutre: COUL.canal, baisse: COUL.res };
function typeCanal(c){   // choisi à la main, sinon la pente : neutre quand le canal monte ou baisse peu par rapport à sa largeur
  if (c.ty) return c.ty; const f = Math.log, [a, b] = J(c.a[0]) <= J(c.b[0]) ? [c.a, c.b] : [c.b, c.a], l = J(b[0]) - J(a[0]) || 1, dy = f(b[1]) - f(a[1]), e = Math.abs(f(c.c[1]) - f(a[1]) - dy * (J(c.c[0]) - J(a[0])) / l);
  return Math.abs(dy) < e * 0.35 ? 'neutre' : dy > 0 ? 'hausse' : 'baisse';
}
const nomDe = x => x.t || (x.k === 'stylo' ? 'Trait au stylo' : !x.k ? 'Mon niveau' : x.k === 'canal' ? 'Canal ' + TYPES.find(t => t[0] === typeCanal(x))[1].toLowerCase() : x.s === 'sup' ? 'Support' : 'Résistance'), coul = x => T(x.k === 'stylo' ? x.c : !x.k ? COUL.niv : x.k === 'canal' ? CTY[typeCanal(x)] : COUL[x.s]);
function canalPrix(c, i){   // les trois branches au numéro de bougie i, de bas en haut (droites dans l'échelle affichée)
  const f = enLog() ? Math.log : v => v, g = enLog() ? Math.exp : v => v, ia = idx(c.a[0]), ib = idx(c.b[0]), m = (f(c.b[1]) - f(c.a[1])) / (ib - ia), base = k => f(c.a[1]) + m * (k - ia), e = f(c.c[1]) - base(idx(c.c[0]));
  return [base(i), base(i) + e / 2, base(i) + e].map(g).sort((a, b) => a - b);
}

/* ---------- géométrie à l'écran ---------- */
const ts = () => chart.timeScale(), X = i => ts().logicalToCoordinate(i), Y = p => serie.priceToCoordinate(p), ecart = () => X(1) - X(0), idxA = x => (x - X(0)) / ecart();
const prixA = y => { const v = serie.coordinateToPrice(y); return v == null ? null : +(+v).toFixed(dec + 2); };
function canalPx(c){
  const ia = idx(c.a[0]), ib = idx(c.b[0]), xa = X(ia), xb = X(ib), xc = X(idx(c.c[0])), ya = Y(c.a[1]), yb = Y(c.b[1]), yc = Y(c.c[1]);
  if ([xa, xb, xc, ya, yb, yc].some(v => v == null || !isFinite(v)) || ia === ib) return null;
  const m = (yb - ya) / (xb - xa), f = x => ya + m * (x - xa), e = yc - f(xc);
  const xm = (xa + xb) / 2, ym = (ya + yb) / 2, g = Math.min(xa, xb), d = Math.max(xa, xb);   // six poignées : quatre coins, un milieu par barre
  return { P: { a: [xa, ya], b: [xb, yb], a2: [xa, ya + e], b2: [xb, yb + e], m1: [xm, ym], m2: [xm, ym + e] }, x0: c.extg ? Math.min(0, g) : g, x1: c.ext === false ? d : Math.max(ts().width(), d), br: [f, x => f(x) + e / 2, x => f(x) + e], e };
}
/* Stylo (2026-12-23) : trait libre, sans aimant, gardé en jours et en prix, donc il suit le zoom et la durée des bougies. */
const ENCRES = [['#E0AE4A', 'Or'], ['#EC9483', 'Rouge'], ['#7FC6A4', 'Vert'], ['#9DB7D5', 'Bleu'], ['#F1EFEA', 'Blanc ou noir, selon le fond']], MINES = [[2, 'Fin'], [4, 'Moyen'], [7, 'Épais']];
const encre = () => V.sty && ENCRES.some(e => e[0] === V.sty.c) && MINES.some(m => m[0] === V.sty.w) ? V.sty : { c: ENCRES[0][0], w: 4 };
let gomme = false, main0 = null;   // main0 : le trait en cours, en pixels, ou [] quand la gomme passe
const Xf = i => X(0) + i * ecart();   // la bibliothèque n'accepte que des numéros de bougie entiers
function jourDe(i){ const n = A.length - 1, k = Math.floor(i); return i <= 0 ? J(A[0].time) + i * pas() : i >= n ? J(A[n].time) + (i - n) * pas() : J(A[k].time) + (i - k) * (J(A[k + 1].time) - J(A[k].time)); }
function rangDe(j){ const n = A.length - 1, a = J(A[0].time), z = J(A[n].time); if (j <= a) return (j - a) / pas(); if (j >= z) return n + (j - z) / pas(); const k = idx(isoJ(Math.floor(j))), d = J(A[k].time); return k + (j - d) / (J(A[k + 1].time) - d); }
const styloPx = s => s.p.map(([j, p]) => [Xf(rangDe(j)), Y(p)]);
function alleger(P){   // garde la forme avec bien moins de points (Douglas-Peucker, moins d'un pixel d'écart)
  if (P.length < 3) return P; const [a, z] = [P[0], P[P.length - 1]]; let m = 0, k = 0;
  for (let i = 1; i < P.length - 1; i++){ const d = loinDe(P[i], a, z); if (d > m){ m = d; k = i; } }
  return m < .7 ? [a, z] : alleger(P.slice(0, k + 1)).slice(0, -1).concat(alleger(P.slice(k)));
}
function loinDe(p, a, b){ const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function styloSous(x, y, marge){   // le trait le plus récent sous la souris
  if (!visible('stylo')) return null; const L = tous().filter(t => t.k === 'stylo').reverse();
  return L.find(s => { const P = styloPx(s), r = marge + s.w / 2; return P.some((q, i) => loinDe([x, y], q, P[i + 1] || q) < r); }) || null;
}
function traitLibre(c, P, col, w){
  if (!P.length || P.some(q => q[0] == null || q[1] == null || !isFinite(q[0] + q[1]))) return; c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(P[0][0], P[0][1]);
  if (P.length === 1) c.lineTo(P[0][0] + .1, P[0][1]);
  for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
  if (P.length > 1) c.lineTo(P[P.length - 1][0], P[P.length - 1][1]); c.stroke(); c.restore();
}
function ecrire(e){   // souris enfoncée avec le stylo ou la gomme
  const b = q('#bgBox'), p = lieu(e), x = Math.max(0, Math.min(ts().width(), p.x)), y = Math.max(0, Math.min(b.clientHeight - ts().height(), p.y));
  if (gomme){ const s = styloSous(x, y, 6); if (s){ changer(s.id, null); maj(); } return; }
  const d = main0[main0.length - 1]; if (!d || Math.hypot(d[0] - x, d[1] - y) >= 1.5) main0.push([x, y]); redessine();
}
const ecrit = e => { e.preventDefault(); e.stopPropagation(); if (main0 && chart && outil === 'stylo') ecrire(e); };
function leve(e){
  document.removeEventListener('mousemove', ecrit, true); document.removeEventListener('mouseup', leve, true); e.stopPropagation();
  const P = main0; main0 = null; if (!P || !chart || outil !== 'stylo') return; if (gomme || !P.length) return maj();
  const p = alleger(P).map(([x, y]) => [+jourDe(idxA(x)).toFixed(3), prixA(y)]).filter(k => k[1] > 0);
  if (p.length){ err = null; const id = neuf('s'); changer(id, Object.assign({ id, k: 'stylo' }, encre(), { p, t: '' })); } maj();
}
function effacerDessins(){   // tout part à la corbeille, un seul « Annuler » remet tout
  const lot = []; for (const s of Z.tr.filter(t => t.k === 'stylo')){ if (!changer(s.id, null, true)) break; lot.push(s); } if (lot.length) pile.push({ lot });
}
const zonePx = z => ({ x0: X(idx(z.d)), yh: Y(z.h), yb: Y(z.b) });
function aimant(x, y, sauf){   // le point visé, accroché à la bougie ou à la branche de canal la plus proche
  const i = Math.round(idxA(x)), r = { d: dateDe(i), p: prixA(y), x: X(i), y, quoi: '' }; if (!V.aim && outil !== 'mesure') return r;   // la mesure est toujours aimantée
  let mieux = 15; const n = Math.min(80, Math.max(1, Math.ceil(9 / ecart())));
  for (let j = Math.max(0, i - n); j <= Math.min(A.length - 1, i + n); j++){
    const b = A[j], xj = X(j); [['high', 'jh', 'plus haut'], ['low', 'jb', 'plus bas'], ['open', 'jo', 'ouverture'], ['close', 'jc', 'clôture']].forEach(([k, d, t]) => {
      const yj = Y(b[k]), q = Math.hypot(xj - x, yj - y); if (q < mieux - 0.01){ mieux = q; Object.assign(r, { d: b[d], p: b[k], x: xj, y: yj, quoi: t }); } });
  }
  if (visible('traces')) Z.tr.forEach(c => { if (c.k !== 'canal' || c.id === sauf) return; const g = canalPx(c), xi = X(i); if (!g || xi < g.x0 - 1 || xi > g.x1 + 1) return;
    const Q = g.br.map(f => f(xi)), haut = Math.min(...Q), bas = Math.max(...Q);
    Q.forEach((yb, k) => { const q = Math.abs(yb - y); if (q < Math.min(mieux, 12)){ mieux = q; Object.assign(r, { d: dateDe(i), p: prixA(yb), x: xi, y: yb, quoi: k === 1 ? 'médiane du canal' : yb === haut ? 'haut du canal' : yb === bas ? 'bas du canal' : 'canal' }); } }); });
  return r;
}
function sous(x, y){   // ce qui est sous la souris : { id, h } ; les poignées du tracé choisi d'abord
  const s = sel && trouve(sel), vt = visible('traces');
  if (s && s.k === 'canal' && vt){ const g = canalPx(s); if (g) for (const h of Object.keys(g.P)) if (Math.hypot(g.P[h][0] - x, g.P[h][1] - y) < 10) return { id: s.id, h }; }
  if (s && s.k === 'zone' && vt){ const g = zonePx(s); if (x > g.x0 - 6) for (const h of ['h', 'b']) if (Math.abs((h === 'h' ? g.yh : g.yb) - y) < 6) return { id: s.id, h }; }
  if (visible('miens')) for (const n of tous()) if (!n.k && Math.abs(Y(n.p) - y) < 6) return { id: n.id, h: 'p' };
  const st = styloSous(x, y, 5); if (st) return { id: st.id, h: 'tout' };
  if (vt){
    const T = tous().filter(t => t.k); if (s && s.k) T.unshift(s);
    for (const c of T) if (c.k === 'canal'){ const g = canalPx(c); if (g && x > g.x0 - 6 && x < g.x1 + 6 && g.br.some(f => Math.abs(f(x) - y) < 7)) return { id: c.id, h: 'tout' }; }
    for (const z of T) if (z.k === 'zone'){ const g = zonePx(z); if (x > g.x0 - 4 && y > g.yh - 4 && y < g.yb + 4) return { id: z.id, h: 'tout' }; }
  }
  return null;
}

/* ---------- dessin des zones et des canaux ---------- */
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
function enCours(){   // le tracé en train d'être posé
  const P = pts.concat(fantome ? [fantome] : []); if (!outil || !P.length) return null;
  if ((outil === 'sup' || outil === 'res') && pts.length && P.length > 1) return { k: 'zone', s: outil, d: P[0].d < P[1].d ? P[0].d : P[1].d, h: Math.max(P[0].p, P[1].p), b: Math.min(P[0].p, P[1].p) };
  if (outil === 'canal' && pts.length === 2 && P.length > 2) return { k: 'canal', a: [P[0].d, P[0].p], b: [P[1].d, P[1].p], c: [P[2].d, P[2].p] };
  return null;
}
/* Mesurer (2026-12-23) : deux points aimantés, rien n'est enregistré. Lue du plus ancien au plus récent, quel que soit l'ordre des clics ;
   sur une même bougie, l'ordre des clics donne le sens. Jours = jours de calendrier entre les dates exactes des deux points. */
function mesure(){
  const P = pts.concat(pts.length === 1 && fantome ? [fantome] : []); if (outil !== 'mesure' || P.length < 2) return null;
  let [a, b] = P; const n = idx(b.d) - idx(a.d); if (n < 0) [a, b] = [b, a];
  return { a, b, dp: b.p - a.p, pc: (b.p / a.p - 1) * 100, jours: Math.round(Math.abs(J(b.d) - J(a.d))), n: Math.abs(n) };
}
function texteMesure(m){
  const s = m.dp < 0 ? '−' : '+', u = { J: m.n > 1 ? 'séances' : 'séance', S: m.n > 1 ? 'semaines' : 'semaine', M: 'mois' }[V.tf], bout = z => (z.quoi ? z.quoi + ' ' : '') + nf(z.p, dec);
  return [`${s}${nf(Math.abs(m.pc), 1)}\u00a0%   ${s}${px(Math.abs(m.dp), cur.dev)}`, m.jours ? `${nf(m.jours, 0)} jour${m.jours > 1 ? 's' : ''}${m.n ? ` (${nf(m.n, 0)} ${u})` : ''}` : 'Même jour', bout(m.a) + ' → ' + bout(m.b)];
}
function peindreMesure(c, fond, W, H, trait){
  const m = mesure(); if (!m) return; const x0 = X(idx(m.a.d)), x1 = X(idx(m.b.d)), y0 = Y(m.a.p), y1 = Y(m.b.p); if ([x0, x1, y0, y1].some(v => v == null || !isFinite(v))) return;
  const col = T(m.dp < 0 ? COUL.res : COUL.sup), g = Math.min(x0, x1), d = Math.max(x0, x1), h = Math.min(y0, y1), b = Math.max(y0, y1), xm = (g + d) / 2, ym = (h + b) / 2;
  if (fond){ c.fillStyle = rgba(col, .16); c.fillRect(g, h, Math.max(1, d - g), Math.max(1, b - h)); return; }
  const pointe = (x, y, dx, dy) => { trait(x, y, x - dx * 6 + dy * 4, y - dy * 6 + dx * 4, col, 1.6); trait(x, y, x - dx * 6 - dy * 4, y - dy * 6 - dx * 4, col, 1.6); };
  trait(g, y0, d, y0, col, 1); trait(g, y1, d, y1, col, 1); trait(g, h, g, b, rgba(col, .5), 1); trait(d, h, d, b, rgba(col, .5), 1);
  if (b - h > 8){ trait(xm, y0, xm, y1, col, 1.6); pointe(xm, y1, 0, Math.sign(y1 - y0)); }
  if (d - g > 8){ trait(g, ym, d, ym, col, 1.6); pointe(d, ym, 1, 0); }
  const L = texteMesure(m), police = i => (i === 2 ? '600 12px' : i ? '700 14px' : '800 15px') + ' Manrope, sans-serif', w = Math.max(...L.map((t, i) => { c.font = police(i); return c.measureText(t).width; })) + 24, ht = 68;
  // l'étiquette se pose au bout de la mesure, au-dessus d'une hausse et sous une baisse ; de l'autre côté si la place manque
  const libre = y => y >= 50 && y + ht <= H - 4, [ya, yb] = m.dp < 0 ? [b + 10, h - ht - 10] : [h - ht - 10, b + 10], y = libre(ya) ? ya : libre(yb) ? yb : Math.max(50, Math.min(H - ht - 4, ya)), x = Math.max(4, Math.min(W - w - 4, xm - w / 2));
  c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, ht, 10); else c.rect(x, y, w, ht); c.fill();
  c.fillStyle = F().clair ? '#FFFFFF' : '#111416'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; L.forEach((t, i) => { c.font = police(i); c.fillText(t, x + w / 2, y + [21, 41, 59][i]); }); c.textAlign = 'start';
}
function peindre(c, fond, W, H){
  if (!chart || !serie || !cur) return; const L = tous().filter(x => x.k && visible(x.k === 'stylo' ? 'stylo' : 'traces')), e = enCours(); if (e) L.push(e);
  const trait = (x0, y0, x1, y1, col, w, tir) => { c.beginPath(); c.setLineDash(tir || []); c.strokeStyle = col; c.lineWidth = w; c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); };
  const rond = (x, y, col) => { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = F().fond; c.fill(); c.lineWidth = 2; c.strokeStyle = col; c.stroke(); };
  const mot = (t, x, y, col) => { c.font = '600 12px Manrope, sans-serif'; c.textBaseline = 'alphabetic'; c.lineWidth = 3; c.strokeStyle = rgba(F().fond, .85); c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  L.forEach(x => {
    const col = coul(x), on = x.id && x.id === sel;
    if (x.k === 'stylo'){ if (fond) return; const P = styloPx(x); if (on) traitLibre(c, P, rgba(col, .3), x.w + 10); return traitLibre(c, P, col, x.w); }
    if (x.k === 'zone'){ const g = zonePx(x), x0 = Math.max(-5, g.x0); if (g.yh == null || g.yb == null || x0 > W) return;
      if (fond){ c.fillStyle = rgba(col, on ? 0.24 : 0.15); c.fillRect(x0, g.yh, W - x0 + 5, Math.max(1, g.yb - g.yh)); return; }
      trait(x0, g.yh, W, g.yh, rgba(col, 0.85), 1); trait(x0, g.yb, W, g.yb, rgba(col, 0.85), 1);
      if (x.t) mot(x.t, Math.max(8, x0 + 8), g.yb - g.yh > 22 ? g.yh + 15 : g.yh - 5, col);   // rien d'écrit sans nom donné à la main : le graphique reste lisible
      if (on){ const xm = (Math.max(0, x0) + W) / 2; rond(xm, g.yh, col); rond(xm, g.yb, col); }
    } else { const g = canalPx(x); if (!g || g.x0 > W) return; const [f, m, h] = g.br, cs = T(COUL.sup), cr = T(COUL.res), [cf, ch] = g.e < 0 ? [cs, cr] : [cr, cs];   // barre du haut = résistance (rouge), barre du bas = support (vert), quel que soit le type
      if (fond){ c.fillStyle = rgba(col, on ? 0.2 : 0.13); c.beginPath(); c.moveTo(g.x0, f(g.x0)); c.lineTo(g.x1, f(g.x1)); c.lineTo(g.x1, h(g.x1)); c.lineTo(g.x0, h(g.x0)); c.fill(); return; }
      trait(g.x0, f(g.x0), g.x1, f(g.x1), cf, on ? 2 : 1.4); trait(g.x0, h(g.x0), g.x1, h(g.x1), ch, on ? 2 : 1.4); trait(g.x0, m(g.x0), g.x1, m(g.x1), rgba(col, 0.9), 1, [6, 5]);
      if (x.t) mot(x.t, Math.max(8, g.x0 + 6), Math.min(f(Math.max(8, g.x0)), h(Math.max(8, g.x0))) - 7, col);
      if (on) Object.keys(g.P).forEach(k => rond(g.P[k][0], g.P[k][1], k[1] === '2' ? ch : cf));
    }
  });
  if (fond) return peindreMesure(c, true, W, H, trait);
  const co = outil && T(COUL[outil] || COUL.niv), P = pts.map(p => [X(idx(p.d)), Y(p.p)]);
  if (outil === 'canal' && P.length === 1 && fantome) trait(P[0][0], P[0][1], fantome.x, fantome.y, co, 1.4);
  P.forEach(p => rond(p[0], p[1], co));
  const v = fantome || (glisse && glisse.pt); if (v){ if (outil === 'niv') trait(0, v.y, W, v.y, co, 1, [6, 5]); if (outil || v.quoi) rond(v.x, v.y, co || T(COUL.niv)); if (outil !== 'mesure' || pts.length !== 1) mot(nf(v.p, dec) + (v.quoi ? '  ' + v.quoi : ''), Math.min(v.x + 12, W - 170), v.y - 10, F().encre); }
  if (main0 && !gomme) traitLibre(c, main0, T(encre().c), encre().w);
  peindreMesure(c, false, W, H, trait);
}
class Traceur {   // module (« primitive ») accroché à la série : redessiné avec le graphique à chaque zoom ou déplacement
  constructor(){ const vue = (fond, z) => ({ zOrder: () => z, renderer: () => ({ draw: t => t.useMediaCoordinateSpace(s => peindre(s.context, fond, s.mediaSize.width, s.mediaSize.height)) }) }); this.vues = [vue(true, 'bottom'), vue(false, 'top')]; }
  attached(p){ this.maj = p.requestUpdate; } detached(){ this.maj = null; } updateAllViews(){} paneViews(){ return this.vues; }
}
const redessine = () => { if (prim && prim.maj) prim.maj(); };

/* ---------- la page ---------- */
const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  choix: S('<path d="M6 3l12 9-6 1.2L9 19z"/>'), niv: S('<path d="M3 12h18" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="2.4"/>'),
  sup: S('<rect x="3" y="14" width="18" height="5" rx="1" class="v"/><path d="M4 5l5 7 4-4 7 4"/>'), res: S('<rect x="3" y="5" width="18" height="5" rx="1" class="r"/><path d="M4 19l5-7 4 4 7-4"/>'),
  mesure: S('<path d="M3 16.500L16.500 3 21 7.500 7.500 21z"/><path d="M6.500 13l2 2M9.500 10l3 3M12.500 7l2 2"/>'),
  stylo: S('<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19z"/><path d="M14 6.500l3.500 3.500"/>'), gomme: S('<path d="M9 19l-5-5L14 4l6 6-9 9zM8.500 9.500l6 6M9 19h11"/>'),
  canal: S('<path d="M3 14L17 4M7 20L21 10"/><path d="M5 17L19 7" stroke-dasharray="2.5 2.5"/>'), aim: S('<path d="M6 4v8a6 6 0 0012 0V4h-4v8a2 2 0 01-4 0V4zM6 8h4M14 8h4"/>'),
  undo: S('<path d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3"/>'), plus: S('<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M8 11h6M11 8v6"/>'), moins: S('<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M8 11h6"/>'),
  cadre: S('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2"/>'), grand: S('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>'), petit: S('<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>'),
  roue: S('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/><circle cx="12" cy="12" r="6"/>'),
  fond: S('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>'), cote: S('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16M17 9h1.500M17 13h1.500"/>'),
  oeil: S('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), ferme: S('<path d="M4 4l16 16M9.5 5.4A10 10 0 0112 5c6 0 10 7 10 7a18 18 0 01-3 3.700M6 7.500A18 18 0 002 12s4 7 10 7a10 10 0 004-.9"/>'), poub: S('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>') };
const ico = (a, i, t, x) => `<button type="button" class="bg-i" data-bg="${a}" title="${t}" aria-label="${t}"${x || ''}>${IC[i]}</button>`;
const seg = (nom, L, k) => `<div class="ck-seg" role="group" aria-label="${nom}">${L.map(([a, t, l]) => `<button type="button" data-bg="${k}" data-v="${a}"${l ? ` title="${l}" aria-label="${l}"` : ''}>${t}</button>`).join('')}</div>`;
const q = s => el.querySelector(s), grand = () => el.classList.contains('bg-grand');
function cadre(){
  main.innerHTML = `<div class="bg-tete"><h2></h2>${seg('Durée d’une bougie', TF, 'tf')}${seg('Période', ANS, 'ans')}<span class="dim small bg-maj" role="status" hidden></span><span class="bg-vide"></span>${ico('log', 'canal', 'Échelle logarithmique : une même hausse en % a toujours la même hauteur').replace(IC.canal, '<b>log</b>')}<span class="bg-fd">${ico('fond', 'fond', 'Couleurs : fond et bougies')}<span class="bg-fs"${fondOuvert ? '' : ' hidden'}><span class="bg-fl" role="group" aria-label="Couleur du fond"><b>Fond</b>${CHOIX_FOND.map(([v, t, c]) => `<button type="button" data-bg="fondc" data-v="${v}" title="${t}" aria-label="${t}" style="background:${c}"></button>`).join('')}<label title="Choisir ma couleur">Ma couleur<input type="color" data-fondc value="${F().fond}"></label></span><span class="bg-fl bg-fb" role="group" aria-label="Couleur des bougies"></span></span></span><span class="bg-cw"><button type="button" class="bg-cb" data-bg="cmp" aria-expanded="${cOuvert}">+ Comparer</button><span class="bg-cp"${cOuvert ? '' : ' hidden'}><input type="search" class="bg-ci" placeholder="Ajouter une entreprise" aria-label="Ajouter une entreprise au graphique" autocomplete="off"><span class="bg-cr"></span></span></span>${ico('cote', 'cote', 'Liste de valeurs')}${ico('grand', 'grand', 'Agrandir')}<button type="button" class="ck-link bg-fiche" data-bg="fiche">Voir la fiche</button></div>
    <div class="bg-cmp" role="group" aria-label="Entreprises comparées" hidden></div>
    <div class="bg-corps"${etat === 'ok' ? '' : ' hidden'}><div class="bg-rail" role="toolbar" aria-label="Outils de tracé">
      ${ico('outil', 'choix', 'Choisir et déplacer un tracé', ' data-v=""')}${ico('outil', 'niv', 'Niveau de prix', ' data-v="niv"')}${ico('outil', 'sup', 'Zone de support', ' data-v="sup"')}${ico('outil', 'res', 'Zone de résistance', ' data-v="res"')}${ico('outil', 'canal', 'Canal parallèle avec sa médiane', ' data-v="canal"')}${ico('outil', 'mesure', 'Mesurer : variation en %, en prix et en jours', ' data-v="mesure"')}${ico('outil', 'stylo', 'Stylo : dessiner à main levée', ' data-v="stylo"')}
      <i></i>${ico('aim', 'aim', 'Aimant : accroche les bougies et les branches des canaux')}${ico('undo', 'undo', 'Annuler la dernière action')}<i></i>${ico('zoom', 'moins', 'Prendre du recul', ' data-v="-"')}${ico('zoom', 'plus', 'Se rapprocher', ' data-v="+"')}${ico('zoom', 'cadre', 'Revenir à la période choisie', ' data-v="0"')}</div>
      <div class="bg-scene"><div class="bg-box" id="bgBox"></div><p class="bg-aide" role="status" hidden></p><div class="bg-sel" hidden></div></div></div>
    ${etat === 'ok' ? '' : `<p class="ck-note bg-attente${etat ? ' err' : ''}" role="status">${etat ? esc(etat) + '. <button type="button" class="ck-link" data-bg="re">Réessayer</button>' : 'Lecture des bougies TradingView…'}</p>`}
    <p class="ck-note err bg-err" role="alert" hidden></p><div class="bg-leg"></div><div class="bg-note"></div><details class="bg-mes"${ouvert ? ' open' : ''}><summary></summary><div></div></details>
    <p class="dim small bg-src">Mes prix viennent tous de Prix par secteur. Cours TradingView ajustés des divisions, dessinés avec Lightweight Charts de TradingView.</p>`;
  q('.bg-mes').addEventListener('toggle', e => { ouvert = e.target.open; });
}
function remplir(box, html){   // remplace sans perdre le bouton que le clavier tenait
  const a = document.activeElement, f = box.contains(a) && a.dataset ? [a.dataset.bg, a.dataset.v, a.dataset.id] : null; if (box.innerHTML !== html) box.innerHTML = html;
  if (f && !box.contains(document.activeElement)){ const b = [...box.querySelectorAll('[data-bg]')].find(x => x.dataset.bg === f[0] && x.dataset.v === f[1] && x.dataset.id === f[2]); if (b) b.focus(); }
}
const memeCouleur = (a, b) => a.toLowerCase() === b.toLowerCase();
function choixBougies(){   // réglages prêts à l'emploi pour le fond affiché, ou mes deux couleurs
  const b = q('.bg-fb'); if (!b) return; const f = F(), g = genre();
  remplir(b, `<b>Bougies, sur fond ${g === 'clair' ? 'clair' : 'foncé'}</b>${BOUGIE[g].map(([t, h, s], i) => `<button type="button" class="bg-bo" data-bg="bou" data-v="${i}" title="${t}" aria-label="${t}" aria-pressed="${memeCouleur(h, f.haut) && memeCouleur(s, f.bas)}" style="background:${f.fond}"><i style="background:${h}"></i><i style="background:${s}"></i></button>`).join('')}<label>Hausse<input type="color" data-bouc="0" value="${f.haut}"></label><label>Baisse<input type="color" data-bouc="1" value="${f.bas}"></label>`);
}
function changerBougies(c){
  V.bou = Object.assign({}, V.bou, { [genre()]: c }); garder(); if (serie) serie.applyOptions({ upColor: c[0], downColor: c[1], wickUpColor: c[0], wickDownColor: c[1] }); boutons();
}
function boutons(){
  choixBougies(); puces(); panneauC(); const lg0 = q('[data-bg="log"]'); if (lg0) lg0.disabled = actives().length > 0;   // en comparaison, l'échelle est en pourcentage
  const on = (a, f) => el.querySelectorAll(`[data-bg="${a}"]`).forEach(b => b.setAttribute('aria-pressed', !!f(b.dataset.v)));
  on('tf', v => v === V.tf); on('ans', v => +v === V.ans); on('log', enLog); on('fond', () => fondOuvert); on('fondc', v => v === V.fond); const fs = q('.bg-fs'); if (fs) fs.hidden = !fondOuvert; on('cote', () => V.cote); on('aim', () => V.aim); on('outil', v => v === (outil || ''));
  const large = page || grand(); cote.hidden = !large || !V.cote; el.classList.toggle('bg-page', page); const t2 = q('.bg-tete h2'), tx = large ? cur.titre || cur.nom : 'Mon graphique'; const lg = large ? K.logo(cur.logo, tx, 32) : ''; if (t2 && t2.dataset.v !== lg + tx){ t2.dataset.v = lg + tx; t2.innerHTML = lg + `<span>${esc(tx)}</span>`; t2.title = large ? tx : ''; }
  const bc = q('[data-bg="cote"]'), bf = q('.bg-fiche'); if (bc) bc.hidden = !large; if (bf) bf.hidden = !large;
  const mj = q('.bg-maj'); if (mj){ const s = cur.sym, B = bars[s], v = etat === 'ok' && B && !frais(s), j = v && new Date(B[B.length - 1][0] * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }), t = !v ? '' : attendu.has(s) ? 'Cours du ' + j + ', mise à jour…' : rate[s] ? 'Cours du ' + j + ', TradingView ne répond pas' : ''; mj.hidden = !t; if (mj.textContent !== t) mj.textContent = t; }   // une vieille copie se dit toujours
  const u = q('[data-bg="undo"]'); if (u) u.disabled = !pile.length && !pts.length;
  const g = q('[data-bg="grand"]'), t = grand() ? 'Rétrécir' : 'Agrandir'; if (g && g.title !== t){ g.title = t; g.setAttribute('aria-label', t); g.innerHTML = grand() ? IC.petit : IC.grand; }
  const a = q('.bg-aide'); if (a){ const m = outil && (AIDE[outil] || [])[pts.length]; a.hidden = !m; a.textContent = m ? m + '. Échap pour arrêter.' : ''; }
  const x = q('.bg-err'); if (x){ x.hidden = !err; x.textContent = err ? err + '.' : ''; }
  const b = q('#bgBox'); if (b) b.classList.toggle('vise', !!outil);
}
function legende(){
  const P = PX = prix(), oeil = k => visible(k) ? IC.oeil : IC.ferme, puce = (k, t, c, p, i, s, d) => `<button type="button" class="bg-p" data-bg="voir" data-v="${k}" aria-pressed="${visible(k)}" title="${esc((visible(k) ? 'Masquer' : 'Afficher') + ' : ' + t + (i ? '. ' + i : ''))}"><i style="background:${d ? `repeating-linear-gradient(90deg,${c} 0 4px,transparent 4px 7px)` : c}"></i>${esc(t)}${p ? ` <b>${p}</b>` : ''}${s ? `<small>${s}</small>` : ''}${oeil(k)}</button>`;
  const n = Z.niv.length, m = Z.tr.filter(x => x.k !== 'stylo').length, s = Z.tr.length - m, ok = etat === 'ok';
  remplir(q('.bg-leg'), `<div class="bg-l" role="group" aria-label="Niveaux de prix">${P.map(x => x.p ? puce(x.k, x.t, x.c, px(x.p, cur.dev), x.info, '', x.tirets) : `<span class="bg-p non" title="${esc(x.non)}"><i style="background:${x.c}"></i>${esc(x.t)} <b>${x.charge ? 'lecture…' : 'manquant'}</b></span>`).join('')}${n ? puce('miens', n > 1 ? 'Mes ' + n + ' niveaux' : 'Mon niveau', T(COUL.niv)) : ''}${m ? puce('traces', 'Zones et canaux (' + m + ')', T(COUL.canal)) : ''}${s ? puce('stylo', 'Dessins (' + s + ')', T(encre().c)) : ''}</div>
    ${ok ? `<div class="bg-l" role="group" aria-label="Moyennes mobiles"><span class="dim">Moyennes, en ${UNITE[V.tf]}</span>${MM.map(([k, c]) => A.length < k ? `<span class="bg-p non" title="Pas assez d’historique">${k}</span>` : `<button type="button" class="bg-p mm" data-bg="mm" data-v="${k}" aria-pressed="${V.mms.includes(k)}" title="Moyenne mobile ${k} ${UNITE[V.tf]}"><i style="background:${T(c)}"></i>${k}</button>`).join('')}${V.tf === 'S' ? '' : `<button type="button" class="bg-p mm" data-bg="mm" data-v="sem" aria-pressed="${V.mms.includes('sem')}" title="Moyenne mobile 200 semaines"><i style="background:${T(MM_SEM)}"></i>200 semaines</button>`}</div>` : ''}`);
  const M = P.find(x => x.k === 'max');
  remplir(q('.bg-note'), (!M.p ? `<p class="dim small">Achat max 12\u00a0% ${M.charge ? 'en attente' : 'manquant'} : ${esc(M.non)}.</p>` : `<p class="dim small">Achats max pour gagner ${M.taux} par an, hors dividendes${M.meth ? ', calculés sur : ' + esc(M.meth) : ''}.</p>` + (M.autre ? `<p class="small"><b>Ton rendement visé est réglé sur ${M.autre} dans Valorisation, pas sur 12\u00a0%.</b> Les lignes montrent donc l’achat max pour ${M.autre}.</p>` : '')) + (M.attente ? `<p class="small"><b>Ta Valorisation du ${new Date(M.attente.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} (${esc(M.attente.meth)}) n’est pas dans Prix par secteur.</b> Pour la voir ici, ouvre Valorisation et clique sur « Envoyer dans Prix par secteur ».</p>` : ''));
}
function liste(){
  const c = A.length ? A[A.length - 1].close : null, D = q('.bg-mes'), n = Z.niv.length + Z.tr.length, ec = p => c ? `<small>${p >= c ? '+' : '−'}${nf(Math.abs(p / c - 1) * 100, 0)}\u00a0% du cours</small>` : ''; D.hidden = !n && !Z.cor.length; const W = window.WOLF_FICHIER, garde = !W || W.status.state !== 'erreur'; D.firstElementChild.textContent = 'Mes tracés (' + n + '), ' + (garde ? 'enregistrés tout seuls' : 'gardés dans ce navigateur, le fichier de sauvegarde ne répond pas');
  const ligne = x => { let d = '', e = ''; if (!x.k){ d = px(x.p, cur.dev); e = ec(x.p); } else if (x.k === 'zone'){ d = px(x.b, cur.dev) + ' à ' + px(x.h, cur.dev); e = ec((x.b + x.h) / 2); } else if (etat === 'ok' && A.length){ const v = canalPrix(x, A.length - 1); d = v[0] > 0 ? 'aujourd’hui : bas ' + px(v[0], cur.dev) + ', médiane ' + px(v[1], cur.dev) + ', haut ' + px(v[2], cur.dev) : 'à redessiner dans cette échelle'; } return [d, e]; };
  const sty = Z.tr.filter(x => x.k === 'stylo').length, jourC = k => new Date(k.at).toLocaleDateString('fr-FR'), lots = {}; Z.cor.forEach(k => { if (k.x.k === 'stylo') lots[jourC(k)] = (lots[jourC(k)] || 0) + 1; });   // traits effacés : une ligne par jour
  const haut = x => !x.k ? x.p : x.k === 'zone' ? x.h : 0;
  remplir(D.lastElementChild, `<ul class="bg-niv">${Z.niv.concat(Z.tr.filter(x => x.k !== 'stylo')).sort((a, b) => haut(b) - haut(a)).map(x => { const [d, e] = ligne(x); return `<li><i style="background:${coul(x)}"></i><button type="button" class="ck-link" data-bg="choisir" data-id="${esc(x.id)}">${esc(nomDe(x))}</button><span>${d}</span>${e}<button type="button" class="ck-link" data-bg="del" data-id="${esc(x.id)}">Retirer</button></li>`; }).join('')}${sty ? `<li><i style="background:${T(encre().c)}"></i><span>Dessins au stylo</span><span>${sty} trait${sty > 1 ? 's' : ''}</span><button type="button" class="ck-link" data-bg="sefface">Tout effacer</button></li>` : ''}</ul>${Z.cor.length ? `<h3>Corbeille</h3><ul class="bg-niv">${Object.keys(lots).reverse().map(j => `<li><i style="background:${T(encre().c)}"></i><span>Dessins au stylo, effacés le ${j}</span><span>${lots[j]} trait${lots[j] > 1 ? 's' : ''}</span><button type="button" class="ck-link" data-bg="sremet" data-v="${j}">Remettre</button></li>`).join('')}${Z.cor.filter(k => k.x.k !== 'stylo').reverse().map(k => `<li><i style="background:${coul(k.x)}"></i><span>${esc(nomDe(k.x))}, retiré le ${new Date(k.at).toLocaleDateString('fr-FR')}</span><span>${!k.x.k ? px(k.x.p, cur.dev) : k.x.k === 'zone' ? px(k.x.b, cur.dev) + ' à ' + px(k.x.h, cur.dev) : ''}</span><button type="button" class="ck-link" data-bg="remettre" data-id="${esc(k.x.id)}">Remettre</button></li>`).join('')}</ul>` : ''}`);
}
const champ = v => nf(v, dec).replace(/[\s\u202f\u00a0]/g, ''), nombre = t => parseFloat(String(t).replace(/[\s\u202f\u00a0]/g, '').replace(',', '.'));
function reglage(){   // petite barre du tracé choisi, posée sur le graphique
  const b = q('.bg-sel'); if (!b) return;
  if (outil === 'stylo'){ const e = encre(); b.hidden = false; return remplir(b, `<span class="bg-enc" role="group" aria-label="Couleur du trait">${ENCRES.map(([c, t]) => `<button type="button" data-bg="sc" data-v="${c}" title="${t}" aria-label="${t}" aria-pressed="${!gomme && e.c === c}" style="background:${T(c)}"></button>`).join('')}</span>${MINES.map(([w, t]) => `<button type="button" class="bg-t" data-bg="sw" data-v="${w}" aria-pressed="${!gomme && e.w === w}">${t}</button>`).join('')}${ico('gomme', 'gomme', 'Gomme : passe sur un trait pour l’effacer', ` aria-pressed="${gomme}"`)}<button type="button" class="bg-t" data-bg="sefface"${Z.tr.some(t => t.k === 'stylo') ? '' : ' disabled'}>Tout effacer</button><button type="button" class="bg-t" data-bg="sfin">Terminé</button>`); }
  const x = sel && trouve(sel); b.hidden = !x || !!glisse; if (!x){ b.innerHTML = ''; return; }
  const ch = (n, l, v, w) => `<label>${l}<input data-ch="${n}" value="${esc(v)}" ${w ? 'inputmode="decimal" class="p"' : 'maxlength="30" autocomplete="off" placeholder="Facultatif"'}></label>`;
  b.innerHTML = `${x.k === 'stylo' ? '<span class="bg-pr">Trait au stylo : tire-le pour le déplacer</span>' : !x.k ? ch('p', 'Prix', champ(x.p), 1) : x.k === 'zone' ? ch('b', 'Bas', champ(x.b), 1) + ch('h', 'Haut', champ(x.h), 1) : ''}${x.k === 'stylo' ? '' : ch('t', 'Nom', x.t || '')}${x.k === 'zone' ? `<button type="button" class="bg-t" data-bg="sens">${x.s === 'sup' ? 'Passer en résistance' : 'Passer en support'}</button>` : x.k === 'canal' ? `<button type="button" class="bg-t" data-bg="extg" aria-pressed="${!!x.extg}" title="Prolonger à gauche" aria-label="Prolonger à gauche">←</button><span class="bg-pr">Prolonger</span><button type="button" class="bg-t" data-bg="ext" aria-pressed="${x.ext !== false}" title="Prolonger à droite" aria-label="Prolonger à droite">→</button>` : ''}${x.k === 'canal' ? ico('roue', 'roue', 'Type de canal : haussier, neutre ou baissier', ` aria-expanded="${roue === x.id}"`) : ''}${ico('del', 'poub', 'Retirer', ` data-id="${esc(x.id)}"`)}${x.k === 'canal' && roue === x.id ? `<div class="bg-ty" role="group" aria-label="Type de canal">${TYPES.map(([k, t]) => `<button type="button" class="bg-t" data-bg="type" data-v="${k}" aria-pressed="${typeCanal(x) === k}"><i style="background:${T(CTY[k])}"></i>${t}</button>`).join('')}</div>` : ''}`;
}
function lignesPrix(){   // lignes horizontales : achats max (pleines, réaliste plus épais), prix juste et mes niveaux (tirets)
  if (!serie) return; const L = window.LightweightCharts.LineStyle, veut = {};
  if (!actives().length) PX.forEach(x => { if (x.p && visible(x.k)) veut[x.k] = { price: x.p, color: x.c, lineWidth: x.k === 'max' ? 2 : 1, lineStyle: x.tirets ? L.LargeDashed : L.Solid, title: '' }; });
  if (visible('miens')) tous().forEach(n => { if (!n.k) veut[n.id] = { price: n.p, color: T(COUL.niv), lineWidth: n.id === sel ? 2 : 1, lineStyle: L.Dashed, title: n.t || '' }; });
  Object.keys(lignes).forEach(k => { if (!veut[k]){ serie.removePriceLine(lignes[k]); delete lignes[k]; } });
  Object.keys(veut).forEach(k => { if (lignes[k]) lignes[k].applyOptions(veut[k]); else lignes[k] = serie.createPriceLine(Object.assign({ axisLabelVisible: true }, veut[k])); });
}
function moyennes(){
  courbes.forEach(s => chart.removeSeries(s)); courbes = []; const P = { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, autoscaleInfoProvider: () => null };
  MM.forEach(([n, c]) => { if (!V.mms.includes(n) || A.length < n) return; const s = chart.addLineSeries(Object.assign({ color: T(c), lineWidth: n === 200 ? 2 : 1 }, P)); s.setData(moyenne(A, n)); courbes.push(s); });
  if (V.tf !== 'S' && V.mms.includes('sem')){   // moyenne 200 semaines, une valeur par bougie : pas de trou dans l'axe du temps
    const s = chart.addLineSeries(Object.assign({ color: T(MM_SEM), lineWidth: 2 }, P)), M = moyenne(grouper(bars[cur.sym], 'S'), 200), R = []; let i = -1;
    A.forEach((b, k) => { const n = A[k + 1] ? A[k + 1].time : '9999'; while (M[i + 1] && M[i + 1].time < n) i++; if (i >= 0) R.push({ time: b.time, value: M[i].value }); }); s.setData(R); courbes.push(s); }
}
function maj(){ if (!cur || !q('.bg-leg')) return; boutons(); legende(); liste(); reglage(); if (chart){ lignesPrix(); redessine(); } }
function periode(){ tenue = null;   // recadre sur la période choisie, avec un peu de vide à droite pour prolonger les canaux
  if (!chart) return; const box = q('#bgBox'); if (!box || !box.clientWidth){ aCadrer = true; return; } aCadrer = false;
  const n = A.length, d = new Date(A[n - 1].time); d.setFullYear(d.getFullYear() - V.ans); const deb = d.toISOString().slice(0, 10), i = V.ans > 50 || deb <= A[0].time ? 0 : idx(deb);
  recul = 0.08; chart.priceScale('right').applyOptions({ autoScale: true, scaleMargins: { top: recul, bottom: recul } }); ts().setVisibleLogicalRange({ from: i - 0.5, to: n - 1 + Math.max(3, (n - i) * 0.07) });
}
function zoomer(v){
  if (!chart) return; if (v === '0') return periode(); const r = ts().getVisibleLogicalRange(); if (!r) return;
  const l = r.to - r.from, f = v === '-' ? 1.4 : 1 / 1.4, k = l * f; if (v === '+' && k < 8) return;
  recul = v === '-' ? Math.min(0.2, recul + 0.04) : Math.max(0.08, recul - 0.04); chart.priceScale('right').applyOptions({ scaleMargins: { top: recul, bottom: recul } });
  ts().setVisibleLogicalRange({ from: Math.max(-A.length * 0.3 - 20, r.to - l * 0.05 - (k - l * 0.05 * f)), to: r.to + l * 0.05 * (f - 1) });
}
function dessiner(){
  if (observe){ observe.disconnect(); observe = null; } if (chart){ chart.remove(); chart = null; } serie = prim = null; courbes = []; lignes = {}; fantome = glisse = brouillon = null;
  cadre(); if (etat !== 'ok'){ A = []; maj(); return; }
  const box = q('#bgBox'), L = window.LightweightCharts; A = grouper(bars[cur.sym], V.tf); const max = A.reduce((m, x) => Math.max(m, x.high), 0); dec = max < 5 ? 3 : 2;
  chart = L.createChart(box, { autoSize: true, layout: { background: { color: F().fond }, textColor: F().texte, fontFamily: 'Manrope, sans-serif', fontSize: 13 }, grid: { vertLines: { visible: false }, horzLines: { color: F().grille } },
    rightPriceScale: { borderColor: F().bord, mode: echelle(), scaleMargins: { top: recul, bottom: recul } }, timeScale: { borderColor: F().bord, minBarSpacing: 0.05 }, localization: { locale: 'fr-FR', priceFormatter: v => nf(v, dec), percentageFormatter: v => nf(v, 1) + '\u00a0%' }, crosshair: { mode: L.CrosshairMode.Normal } });
  const c = A[A.length - 1].close;
  serie = chart.addCandlestickSeries({ upColor: F().haut, downColor: F().bas, borderVisible: false, wickUpColor: F().haut, wickDownColor: F().bas, priceLineStyle: L.LineStyle.Dotted, priceFormat: { type: 'price', precision: dec, minMove: Math.pow(10, -dec) },
    autoscaleInfoProvider: o => { const r = o(); if (!r || !r.priceRange || glisse || actives().length) return r;   // un niveau très loin, ou masqué, n'écrase pas les bougies
      const P = PX.filter(x => x.p && visible(x.k)).map(x => x.p).concat(visible('miens') ? Z.niv.map(n => n.p) : []).filter(p => p > c / 3 && p < c * 3);
      if (P.length){ r.priceRange.minValue = Math.min(r.priceRange.minValue, ...P); r.priceRange.maxValue = Math.max(r.priceRange.maxValue, ...P); } return r; } });
  serie.setData(A.map(({ time, open, high, low, close }) => ({ time, open, high, low, close })));
  prim = new Traceur(); serie.attachPrimitive(prim); moyennes(); comparaisons(); ts().subscribeVisibleLogicalRangeChange(() => { if (!actives().length) return; clearTimeout(cT); cT = setTimeout(puces, 120); }); souris(box); PX = prix(); periode(); maj();
  observe = new ResizeObserver(() => { if (aCadrer && box.clientWidth) periode(); else recadre(); }); observe.observe(box);
}

/* ---------- souris : poser, choisir, déplacer ---------- */
const lieu = e => { const r = q('#bgBox').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, maj: e.shiftKey }; };
let survol = null;   // dernière position de la souris : appuyer ou relâcher Maj redresse le tracé sans bouger la souris
const droit = (m, p) => p.maj && outil === 'canal' && pts.length === 1 ? Object.assign(m, { p: pts[0].p, y: Y(pts[0].p), quoi: 'horizontal' }) : m;   // Maj = 2e point au même prix que le 1er
const dedans = p => chart && p.x >= 0 && p.x < ts().width() && p.y >= 0 && p.y < q('#bgBox').clientHeight - ts().height();
function poser(p){
  const m = droit(aimant(p.x, p.y), p); if (!(m.p > 0)) return; let x = null; err = null;
  if (outil === 'mesure'){   // l'outil reste actif : le clic suivant recommence une mesure
    if (pts.length > 1) pts = []; if (pts.length && Math.hypot(X(idx(pts[0].d)) - m.x, Y(pts[0].p) - m.y) < 3){ err = 'Clique un 2e point plus loin du départ'; return maj(); }
    pts.push(m); fantome = null; return maj();
  }
  if (outil === 'niv') x = { id: neuf('n'), p: m.p, t: '' };
  else { const n = pts.length;
    if (outil === 'canal' && n === 1 && idx(pts[0].d) === idx(m.d)){ err = 'Choisis un 2e point sur une autre bougie'; return maj(); }
    if (outil !== 'canal' && n === 1 && Math.abs(Y(pts[0].p) - Y(m.p)) < 2){ err = 'Clique un peu plus haut ou plus bas pour donner une épaisseur à la zone'; return maj(); }
    if (outil === 'canal' && n === 2){ const g = canalPx({ a: [pts[0].d, pts[0].p], b: [pts[1].d, pts[1].p], c: [m.d, m.p] }); if (!g || Math.abs(g.e) < 3){ err = 'Clique plus loin de la 1re branche'; return maj(); } }
    pts.push(m); fantome = m; const e = pts.length === (outil === 'canal' ? 3 : 2) ? (fantome = null, pts.length === 3 ? { k: 'canal', a: [pts[0].d, pts[0].p], b: [pts[1].d, pts[1].p], c: [pts[2].d, pts[2].p], ext: true } : { k: 'zone', s: outil, d: pts[0].d < pts[1].d ? pts[0].d : pts[1].d, h: Math.max(pts[0].p, pts[1].p), b: Math.min(pts[0].p, pts[1].p) }) : null;
    if (e) x = Object.assign({ id: neuf('t') }, e, { t: '' }); }
  if (x){ const k = x.k ? 'traces' : 'miens'; if (!visible(k)){ V.off = V.off.filter(o => o !== k); garder(); } outil = fantome = null; pts = []; if (changer(x.id, x)) sel = x.id; }
  maj();
}
function deplace(p){   // tracé tiré à la souris : brouillon seulement, enregistré au relâchement
  if (glisse.avant.k === 'stylo'){ const s = glisse.avant, dx = p.x - glisse.x, dy = p.y - glisse.y, P = styloPx(s).map(([x, y]) => [+jourDe(idxA(x + dx)).toFixed(3), prixA(y + dy)]); if (P.some(k => !(k[1] > 0))) return; brouillon = Object.assign({}, s, { p: P }); glisse.bouge = true; return redessine(); }
  const g = glisse, a = g.avant, m = aimant(p.x, p.y, g.id), n = JSON.parse(JSON.stringify(a)); if (!(m.p > 0)) return; g.pt = m;
  if (g.h === 'p') n.p = m.p;
  else if (a.k === 'zone' && (g.h === 'h' || g.h === 'b')) n[g.h] = m.p;
  else if (a.k === 'canal' && g.h !== 'tout'){   // coin : la barre pivote, l'autre reste parallèle ; milieu : la barre s'écarte ou se rapproche, l'autre ne bouge pas
    const G = canalPx(a); if (!G) return; const k = g.h[0], bas = g.h[1] === '2';
    if (k === 'm'){ const dy = m.y - G.br[0](m.x); if (g.h === 'm2') n.c = [m.d, m.p]; else ['a', 'b'].forEach(z => { n[z] = [a[z][0], prixA(G.P[z][1] + dy)]; }); }
    else if (p.maj){ const v = a[k === 'a' ? 'b' : 'a'][1]; n[k] = [m.d, v]; n.c = [m.d, prixA(Y(v) + G.e)]; g.pt = null; }   // Maj : la barre se met à plat, au prix de l'autre coin
    else { n[k] = [m.d, bas ? prixA(m.y - G.e) : m.p]; n.c = [m.d, bas ? m.p : prixA(m.y + G.e)]; }
  }
  else { const di = idx(m.d) - g.i, dy = m.y - g.y, b = v => prixA(Y(v) + dy);
    if (a.k === 'zone'){ n.h = b(a.h); n.b = b(a.b); n.d = dateDe(idx(a.d) + di); } else ['a', 'b', 'c'].forEach(k => { n[k] = [dateDe(idx(a[k][0]) + di), b(a[k][1])]; }); }
  if (n.k === 'canal'){ const c = idx(n.a[0]) !== idx(n.b[0]) && canalPx(n); if (!c || Math.abs(c.e) < 3 || ['a', 'b', 'c'].some(k => !(n[k][1] > 0))) return; }
  if (n.k === 'zone' && !(n.b > 0)) return;
  brouillon = n; g.bouge = true; if (!n.k) lignesPrix(); redessine();
}
function finir(){
  document.removeEventListener('mousemove', tire, true); document.removeEventListener('mouseup', lache, true);
  const b = brouillon, g = glisse; glisse = brouillon = null; if (!g) return;
  if (g.bouge && b){ if (b.k === 'zone' && b.h < b.b) [b.h, b.b] = [b.b, b.h]; changer(b.id, b); } maj();
}
const tire = e => { e.preventDefault(); e.stopPropagation(); if (glisse && (glisse.bouge || Math.hypot(e.clientX - glisse.cx, e.clientY - glisse.cy) > 3)) deplace(lieu(e)); }, lache = e => { e.stopPropagation(); finir(); };
function souris(box){
  box.addEventListener('mousedown', e => {
    if (e.button) return; const p = lieu(e); appui = { x: e.clientX, y: e.clientY };
    if (outil === 'stylo' && dedans(p)){ e.preventDefault(); e.stopPropagation(); if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur(); main0 = []; document.addEventListener('mousemove', ecrit, true); document.addEventListener('mouseup', leve, true); return ecrire(e); }
    if (outil || !dedans(p)) return;
    const s = sous(p.x, p.y); if (!s || s.id !== sel) return;   // seul le tracé déjà choisi se déplace : glisser ailleurs fait défiler le graphique
    e.preventDefault(); e.stopPropagation(); if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
    const x = trouve(s.id), i = Math.round(idxA(p.x)); let y = p.y; if (x.k === 'canal' && s.h === 'tout'){ const g = canalPx(x), xi = X(i); y = g.br.map(f => f(xi)).sort((a, b) => Math.abs(a - p.y) - Math.abs(b - p.y))[0]; }   // la branche tenue suit l'aimant
    glisse = { id: s.id, h: s.h, avant: x, i, x: p.x, y, cx: e.clientX, cy: e.clientY }; document.addEventListener('mousemove', tire, true); document.addEventListener('mouseup', lache, true); reglage();
  }, true);
  box.addEventListener('click', e => { const p = lieu(e), loin = appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 5; appui = null; if (loin || !dedans(p)) return;
    if (outil === 'stylo') return; if (outil) return poser(p); const s = sous(p.x, p.y), v = s ? s.id : null; if (v !== sel){ sel = v; maj(); } });
  box.addEventListener('mousemove', e => { if (glisse) return; const p = lieu(e), d = dedans(p); survol = d ? p : null; if (outil === 'stylo') return; if (outil){ fantome = d ? droit(aimant(p.x, p.y), p) : null; if (fantome && !(fantome.p > 0)) fantome = null; redessine(); return; }
    const s = d && !e.buttons && sous(p.x, p.y); box.classList.toggle('main', !!s); });
  box.addEventListener('mouseleave', () => { survol = null; if (fantome){ fantome = null; redessine(); } });
}
function annuler(){ err = null; if (pts.length){ pts.pop(); fantome = null; return; } const u = pile.pop(); if (!u) return; if (u.lot){ const reste = u.lot.filter(s => !changer(s.id, s, true)); if (reste.length) pile.push({ lot: reste }); return; } if (!changer(u.id, u.avant, true) && err) pile.push(u); if (!trouve(sel)) sel = null; }
let tenue = null;   // { r, fin } : bornes à garder pendant que le navigateur change de taille (plein écran, en plusieurs temps)
function recadre(){ if (tenue && Date.now() < tenue.fin) setTimeout(() => { if (tenue && chart) ts().setVisibleLogicalRange(tenue.r); }, 30); }
function agrandir(v){   // la carte entière passe en plein écran : tous les outils restent là
  if (v === grand()) return; const r = chart && ts().getVisibleLogicalRange(); el.classList.toggle('bg-grand', v); document.documentElement.classList.toggle('bg-fige', v);
  if (v && el.requestFullscreen) el.requestFullscreen().catch(() => {}); else if (!v && document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
  if (!v && !page && hote && cur.sym !== hote.sym) return prendre(hote);   // la fiche reprend son entreprise
  boutons(); window.dispatchEvent(new Event('wolf:graphique')); if (r){ tenue = { r, fin: Date.now() + 4000 }; recadre(); setTimeout(recadre, 400); }
}
document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) return; if (remonte){ remonte = false; return; } if (grand()) agrandir(false); });

/* ---------- commandes ---------- */
function changerFond(v){   // le choix reste ouvert pour comparer les teintes
  const g = chart && ts().getVisibleLogicalRange(); V.fond = v; garder(); if (etat !== 'ok') return boutons();
  dessiner(); if (g) ts().setVisibleLogicalRange(g); const n = q(`[data-bg="fondc"][data-v="${v}"]`) || q('[data-fondc]'); if (n) n.focus();
}
el.addEventListener('change', e => { if (e.target.matches('[data-bouc]')){ e.stopImmediatePropagation(); const c = [F().haut, F().bas]; c[+e.target.dataset.bouc] = e.target.value; return changerBougies(c); } if (!e.target.matches('[data-fondc]')) return; e.stopImmediatePropagation(); changerFond(e.target.value); });
document.addEventListener('click', e => { if (fondOuvert && el.isConnected && e.target.isConnected && !(e.target.closest && e.target.closest('.bg-fd'))){ fondOuvert = false; boutons(); } });
el.addEventListener('input', e => { if (!e.target.classList.contains('bg-ci')) return; const t = e.target.value; clearTimeout(cT); cSeq++; cT = setTimeout(() => chercherC(t), 300); });
document.addEventListener('click', e => { if (cOuvert && el.isConnected && e.target.isConnected && !(e.target.closest && e.target.closest('.bg-cw'))){ cOuvert = false; panneauC(); } });
el.addEventListener('keydown', e => {
  if (e.key === 'Escape' && cOuvert){ e.stopPropagation(); cOuvert = false; panneauC(); const b = q('[data-bg="cmp"]'); if (b) b.focus(); }
  else if (e.key === 'Enter' && e.target.classList.contains('bg-ci')){ e.preventDefault(); const b = cHits && !cMot && q('.bg-cr [data-bg="cadd"]:not(:disabled)'); if (b) b.click(); }   // Entrée : le premier résultat
});
el.addEventListener('keydown', e => { if (e.key === 'Escape' && fondOuvert){ e.stopPropagation(); fondOuvert = false; boutons(); const n = q('[data-bg="fond"]'); if (n) n.focus(); } });
el.addEventListener('click', e => {
  const b = e.target.closest('[data-bg]'); if (!b || b.disabled) return; const a = b.dataset.bg, v = b.dataset.v, id = b.dataset.id;
  if (a === 're') return charger();
  if (a === 'grand') return agrandir(!grand());
  tenue = null; if (a === 'zoom') return zoomer(v);
  if (a === 'fiche'){ const x = cur; if (grand()) agrandir(false); return K.openCompany(x.sym, 'pageAnalyse', x.titre || x.nom); }
  if (a === 'cote'){ V.cote = !V.cote; garder(); return boutons(); }
  if (a === 'fond'){ fondOuvert = !fondOuvert; return boutons(); }
  if (a === 'fondc') return changerFond(v);
  if (a === 'cmp'){ cOuvert = !cOuvert; if (cOuvert){ cHits = null; cMot = ''; } panneauC(); const i = q('.bg-ci'); if (cOuvert && i){ i.value = ''; i.focus(); } return; }
  if (a === 'cadd'){ ajouterC(v, b.dataset.nom); cHits = null; cMot = ''; cSeq++; const i = q('.bg-ci'); if (i){ i.value = ''; i.focus(); } return panneauC(); }
  if (a === 'cdel') return retirerC(v);
  if (a === 'cvide') return retirerC();
  if (a === 'bou') return changerBougies(BOUGIE[genre()][+v].slice(1));
  if (a === 'tf' || a === 'ans'){ const c = a === 'tf' ? V.tf !== v : V.ans !== +v; if (a === 'tf') V.tf = v; else V.ans = +v; garder(); if (etat !== 'ok') return boutons(); if (a === 'tf' && c){ if (outil !== 'mesure' && outil !== 'stylo'){ outil = null; pts = []; } dessiner(); const n = q(`[data-bg="tf"][data-v="${v}"]`); if (n) n.focus(); } else { boutons(); periode(); } return; }
  err = null;
  if (a === 'log'){ V.log = !V.log; if (chart) chart.priceScale('right').applyOptions({ mode: echelle() }); }
  else if (a === 'aim') V.aim = !V.aim;
  else if (a === 'mm'){ const k = v === 'sem' ? v : +v; V.mms = V.mms.includes(k) ? V.mms.filter(x => x !== k) : V.mms.concat(k); if (chart) moyennes(); }
  else if (a === 'voir'){ V.off = visible(v) ? V.off.concat(v) : V.off.filter(x => x !== v); if (v === 'miens' || v === 'traces' || v === 'stylo') sel = null; }
  else if (a === 'outil'){ outil = v && v !== outil ? v : null; pts = []; fantome = null; gomme = false; if (outil) sel = null; if (outil === 'stylo') V.off = V.off.filter(o => o !== 'stylo'); }
  else if (a === 'sc' || a === 'sw'){ V.sty = Object.assign({}, encre(), a === 'sc' ? { c: v } : { w: +v }); gomme = false; }
  else if (a === 'gomme') gomme = !gomme;
  else if (a === 'sefface'){ effacerDessins(); if (!trouve(sel)) sel = null; }
  else if (a === 'sremet'){ const L = Z.cor.filter(c => c.x.k === 'stylo' && new Date(c.at).toLocaleDateString('fr-FR') === v); for (const c of L) if (!changer(c.x.id, c.x)) break; }
  else if (a === 'sfin') outil = null;
  else if (a === 'undo') annuler();
  else if (a === 'del'){ if (changer(id, null) && sel === id) sel = null; }
  else if (a === 'remettre'){ const c = Z.cor.find(x => x.x.id === id); if (c) changer(id, c.x); }
  else if (a === 'choisir'){ sel = id; const x = trouve(id), k = x && x.k ? 'traces' : 'miens'; V.off = V.off.filter(o => o !== k); outil = null; pts = []; if (!grand()) q('.bg-corps').scrollIntoView({ block: 'center' }); }
  else if (a === 'roue') roue = roue === sel ? null : sel;
  else if (a === 'type'){ const x = trouve(sel); if (x) changer(x.id, Object.assign({}, x, { ty: v })); }
  else if (a === 'sens' || a === 'ext' || a === 'extg'){ const x = trouve(sel); if (x) changer(x.id, Object.assign({}, x, a === 'sens' ? { s: x.s === 'sup' ? 'res' : 'sup' } : a === 'extg' ? { extg: !x.extg } : { ext: x.ext === false })); }
  garder(); maj();
});
el.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.ch, x = k && trouve(sel); if (!x) return; err = null; const n = Object.assign({}, x);
  if (k === 't') n.t = e.target.value.trim(); else { const v = nombre(e.target.value); if (!(v > 0)){ err = 'Écris un prix, par exemple 52,30'; return maj(); } n[k] = v; if (n.k === 'zone' && n.h < n.b) [n.h, n.b] = [n.b, n.h]; }
  changer(x.id, n); const suite = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.ch; maj(); if (suite){ const i = q(`[data-ch="${suite}"]`); if (i) i.focus(); }
});
document.addEventListener('keydown', e => {
  if (!cur || !el.isConnected || !el.offsetParent && !grand()) return; const t = e.target, saisie = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  if (saisie){ if (el.contains(t) && (e.key === 'Enter' || e.key === 'Escape')) t.blur(); return; }
  if (e.key === 'Escape'){ if (outil){ outil = fantome = null; pts = []; maj(); } else if (sel){ sel = null; maj(); } else if (grand() && !document.fullscreenElement) agrandir(false); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !glisse){ e.preventDefault(); if (changer(sel, null)) sel = null; maj(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && (sel || outil || grand()) && !e.shiftKey){ e.preventDefault(); annuler(); maj(); }
});
['keydown', 'keyup'].forEach(n => document.addEventListener(n, e => { if (e.key !== 'Shift' || e.repeat || outil !== 'canal' || pts.length !== 1 || !survol) return; survol.maj = n === 'keydown'; fantome = droit(aimant(survol.x, survol.y), survol); if (!(fantome.p > 0)) fantome = null; redessine(); }));
document.addEventListener('mousedown', e => { if (sel && !el.contains(e.target)){ sel = null; maj(); } });
window.addEventListener('wolf:valo', () => { if (cur && el.isConnected) setTimeout(maj, 0); });   // réglage changé dans Valorisation
window.addEventListener('storage', e => { if (cur && !glisse && (e.key === LN || e.key === LT)){ relire(); maj(); } });   // autre onglet

/* Lecture des bougies (refaite le 2026-12-23, c'était trop lent pendant un tournage) : la dernière copie gardée sur le PC s'affiche tout de
   suite, la version à jour la remplace dès que TradingView a répondu. La file lit 3 valeurs par demande ; celle qu'on regarde passe devant.
   precharger([...]) la remplit d'avance (page « Préparer ma vidéo »). */
const FRAIS = 30 * 60000, lu = {}, rate = {}, attendu = new Set(); let file = [], sert = null;
const frais = s => bars[s] && lu[s] && Date.now() - lu[s] < FRAIS;
const lireBougies = async (L, copie) => { const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(L.join(',')) + '&from=2000-01-01&adj=1&ohlc=1' + (copie ? '&stale=1' : ''), { cache: 'no-store' }); return r.json(); };
const propre = d => d && d.bars && d.bars.length >= 5 && d.bars[0].length >= 5 ? d.bars.filter(b => b.slice(1, 5).every(isNum)) : null;
async function servir(){
  while (file.length){
    const vue = cur && file.includes(cur.sym) ? cur.sym : null, G = vue ? [vue] : file.slice(0, 3); file = file.filter(s => !G.includes(s));
    let j; try { j = await lireBougies(G); } catch(e){ j = { error: e.message }; }
    G.forEach(s => { const B = j.ok && propre(j.data && j.data[s]), avant = bars[s], e = j.errors && j.errors[s]; attendu.delete(s);
      if (B){ bars[s] = B; if (e) rate[s] = e; else { lu[s] = Date.now(); delete rate[s]; } } else rate[s] = e || j.error || 'cours absents chez TradingView';   // B avec une erreur = vieille copie rendue par le serveur
      arrivee(s, B && (!avant || avant.length !== B.length || String(avant[avant.length - 1]) !== String(B[B.length - 1]))); });
  }
}
function arrivee(s, change){   // redessine seulement si les cours ont bougé, sans perdre le zoom ni gêner un tracé en cours
  if (cur && cur.sym !== s && el.isConnected && etat === 'ok' && CMP.some(c => c.sym === s)){ if (change || rate[s] || !CMP.find(c => c.sym === s).v) comparaisons(); return; }   // une entreprise comparée
  if (!cur || cur.sym !== s || !el.isConnected) return; if (glisse || pts.length || outil) return void setTimeout(() => arrivee(s, change), 1500);
  if (!bars[s]){ etat = 'Graphique indisponible : ' + rate[s]; return dessiner(); } if (!window.LightweightCharts) return;
  if (etat === 'ok' && chart && !change) return maj(); const r = etat === 'ok' && chart ? ts().getVisibleLogicalRange() : null, n = A.length; etat = 'ok'; dessiner();
  if (r && chart){ const k = A.length - n; ts().setVisibleLogicalRange({ from: r.from + k, to: r.to + k }); }
}
async function precharger(L){
  if (PC) return; L = [...new Set(L)].filter(s => s && !frais(s) && !attendu.has(s)); if (!L.length) return; L.forEach(s => attendu.add(s)); ensureLightweightCharts();
  const N = L.filter(s => !bars[s]); for (let i = 0; i < N.length; i += 8){ try { const G = N.slice(i, i + 8), j = await lireBougies(G, true); G.forEach(s => { const B = j.ok && propre(j.data && j.data[s]); if (B && !bars[s]){ bars[s] = B; arrivee(s, true); } }); } catch(e){} }   // pas de copie : la lecture normale suit
  file = file.concat(L); relancer();
}
function relancer(){ if (!sert && file.length) sert = servir().finally(() => { sert = null; relancer(); }); }
async function charger(){
  const s = cur.sym; if (bars[s] && window.LightweightCharts){ etat = 'ok'; dessiner(); return void precharger([s]); }
  etat = ''; dessiner(); const fin = m => { if (cur.sym === s){ etat = m; dessiner(); } };
  if (PC) return fin('Le graphique en bougies marche sur le PC seulement');
  delete rate[s]; precharger([s]); if (!await ensureLightweightCharts()) return fin('Graphique indisponible : outil de dessin non chargé, vérifie ta connexion internet');
  if (cur.sym === s && etat === '' && bars[s]) fin('ok');
}
function attendrePrix(n){ clearTimeout(attente); if (n > 0 && cur && achatMax().charge) attente = setTimeout(() => { if (!achatMax().charge) maj(); else attendrePrix(n - 1); }, 1000); }
function prendre(x){   // change d'entreprise sur place, sans bouger la carte (liste de valeurs)
  if (glisse) finir(); cur = x; if (page) hote = x; outil = sel = fantome = err = null; pts = []; pile = []; relire(); attendrePrix(20); if (vu) vu.disconnect(); charger(); window.dispatchEvent(new Event('wolf:graphique'));
}
window.BOUGIES = { achats, precharger, cote, prendre, cur: () => cur, ouvert: () => !!cur && el.isConnected && (page && !!el.offsetParent || grand()), fonds: F, teinte: T, COUL, MM, typeCanal, CTY, idxJour: J, reglages: () => V, _test: { deplace: (h, p, id) => { const x = trouve(id || sel); glisse = { id: x.id, h, avant: x, i: 0, y: p.y }; deplace(p); finir(); }, canalPx, grouper, moyenne, idx, dateDe, canalPrix, aimant, mesure, texteMesure, X, Y, achatMax: () => achatMax(), prix: () => prix(), comparer: ajouterC, styloPx, jourDe, rangDe, alleger, etat: () => ({ CMP, echelle: echelle(), etat, cur, V, Z, sel, outil, pts, err, lignes: Object.keys(lignes), mm: courbes.length, vue: chart && ts().getVisibleLogicalRange(), n: A.length, A }) },
  monter(slot, x, dansPage){   // x = { sym, nom, dev, pess, juste, opt } ; la carte est gardée d'un dessin de la fiche à l'autre
    if (!slot || !dansPage && page && el.isConnected && el.offsetParent) return;   // une fiche qui se rafraîchit en arrière-plan ne prend pas la carte de la page Graphique
    if (!dansPage && grand() && hote && hote.sym === x.sym && cur.sym !== x.sym){ remonte = !!document.fullscreenElement || remonte; hote = x; slot.replaceWith(el); return; }   // autre valeur regardée en plein écran
    const autre = page !== !!dansPage || slot.id !== 'gqSlot'; page = !!dansPage; hote = x; const meme = cur && cur.sym === x.sym; cOuvert = false; if (CMP.length && (!meme || autre)) retirerC();   // une comparaison ne passe pas de la page Graphique à une fiche ou à la vidéo
    if (grand()) remonte = !!document.fullscreenElement || remonte;
    slot.replaceWith(el); cur = x; if (!meme){ if (glisse) finir(); outil = sel = fantome = err = null; pts = []; pile = []; if (grand()){ remonte = false; agrandir(false); } }
    relire(); attendrePrix(20); if (vu) vu.disconnect(); if (meme && chart) return maj();
    etat = ''; dessiner();
    vu = new IntersectionObserver(E => { if (E.some(i => i.isIntersecting)){ vu.disconnect(); charger(); } }, { rootMargin: '300px' }); vu.observe(el);   // rien n'est chargé tant que la carte n'approche pas de l'écran
    window.dispatchEvent(new Event('wolf:graphique'));
  } };
})();
