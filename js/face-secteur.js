/* ============================================================
   FACE À SON SECTEUR (2026-12-23, voir docs/face-secteur.md), maquette validée le même jour.
   1. Panneau de la fiche (#fsSlot, monté par js/blocs.js) : l'entreprise face aux entreprises de mon choix, à sa famille Wolf Univers et au marché.
   2. Classement des familles (#fsRot, page Marché) : écart au STOXX 600, de la plus forte à la plus faible.
   3. Ligne de climat (.fs-climat) : offensif ou défensif, sens des taux. Contexte seulement.
   Tout est en euros et en prix seul (sans dividendes). La vue dit où regarder, jamais quoi acheter.
   ============================================================ */
(function(){
'use strict';
/* ======================= CALCULS (sans page, testés par tests/face-secteur.test.html) ======================= */
const ok = v => typeof v === 'number' && isFinite(v), JOUR = 86400;
const EUROPE = /^(EURONEXT|XETR|FWB|LSE|SIX|MIL|BME|OMX[A-Z]+|OSL|VIE|GPW|ATHEX|TRADEGATE):/;
const MARCHES = { eu: ['TVC:SXXP', 'STOXX 600'], us: ['SP:SPX', 'S&P 500 en euros'] };
const marcheDe = s => EUROPE.test(s) ? MARCHES.eu : MARCHES.us;
const SOUS = { GBX: 'GBP', GBp: 'GBP', ZAC: 'ZAR', ZAc: 'ZAR', ILA: 'ILS' };   // centimes : une base 100 ne change pas
const devise = c => SOUS[c] || c;
const PETITE = 9, SEUIL = 5;   // sous 9 entreprises, pas de bande ; sous 5 points, rien de net
function quantile(a, q){ const s = a.filter(ok).sort((x, y) => x - y); if (!s.length) return NaN; const k = (s.length - 1) * q, i = Math.floor(k); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (k - i); }
const mediane = a => quantile(a, .5);
const grille = (fin, n) => Array.from({ length: n + 1 }, (_, i) => fin - (n - i) * 7 * JOUR);   // n semaines finissant à `fin` (secondes)
function semaines(B, G){   // dernière clôture connue à chaque date, NaN si elle a plus de 12 jours
  let i = -1; return G.map(t => { while (i + 1 < B.length && B[i + 1][0] <= t) i++; return i < 0 || t - B[i][0] > 12 * JOUR || !(B[i][1] > 0) ? NaN : B[i][1]; });
}
const perf = (v, w) => { const n = v.length - 1; return (v[n] / v[n - w] - 1) * 100; };
function rang(x, autres){ return ok(x) ? 1 + autres.filter(v => ok(v) && v > x).length : null; }
// D'où vient l'écart : la part des bénéfices dans l'écart de cours, en logarithmes (les deux parts s'additionnent).
function explique(c, f){   // c, f : { cours, bpa } en %, l'entreprise et la médiane de sa famille
  if (![c.cours, c.bpa, f.cours, f.bpa].every(ok) || c.bpa <= -100 || f.bpa <= -100) return null;
  const l = (a, b) => Math.log((100 + a) / (100 + b)), g = l(c.cours, f.cours), e = l(c.bpa, f.bpa);
  if (Math.abs(c.cours - f.cours) <= SEUIL) return { t: 'Pas d’écart net', d: 'Son cours suit celui de sa famille.' };
  const p = e / g, bas = g < 0;
  if (p > .7) return { t: 'Les bénéfices', d: bas ? 'Ils évoluent moins bien que ceux de la famille.' : 'Ils évoluent mieux que ceux de la famille.' };
  if (p >= .3) return { t: 'Les deux', d: 'Les bénéfices et le prix payé comptent chacun pour une bonne part.' };
  if (p < -.1) return { t: 'Le cours', d: bas ? 'Ses bénéfices font pourtant mieux que ceux de la famille.' : 'Ses bénéfices font pourtant moins bien que ceux de la famille.' };
  return { t: 'Le cours', d: bas ? 'Bénéfices proches de la famille, mais le marché la paie moins cher.' : 'Bénéfices proches de la famille, mais le marché la paie plus cher.' };
}
function lecture(x){   // a : entreprise − famille, b : famille − marché (points, 1 an) ; ecart : cours / prix juste en %
  if (!ok(x.a) || !ok(x.b)) return ['Pas encore de lecture', 'Il manque un an de cours pour comparer.'];
  const m = []; if (!ok(x.ecart)) m.push('ton prix juste'); if (!ok(x.bpa)) m.push('une évolution des bénéfices utilisable (absents, négatifs ou trop exceptionnels)');
  if (m.length) return ['Pas encore de lecture', 'Il manque ' + m.join(' et ') + '. Sans cela, impossible de dire si l’écart est une occasion ou un problème.'];
  const tard = x.a < -SEUIL, tete = x.a > SEUIL, forte = x.b > SEUIL, faible = x.b < -SEUIL, sous = x.ecart < 0;
  if (tard && faible && x.bpa < 0) return ['Piège possible', 'Elle est en retard, sa famille aussi, et ses bénéfices baissent. ' + (sous ? 'Être sous ton prix juste ne suffit pas : vérifie' : 'Vérifie') + ' d’abord ce qui casserait ta thèse, et si ton prix juste tient encore.'];
  if (tard && forte && sous) return ['À regarder de près', 'Elle est en retard dans une famille forte, et sous ton prix juste. ' + (x.bpa < 0 ? 'Attention, ses bénéfices baissent : c’est peut-être la raison.' : 'Le marché la boude peut-être à tort : cherche ce qui lui est reproché.')];
  if (tete && forte && !sous) return ['Belle dynamique, sans marge de sécurité', 'Elle mène une famille qui mène, mais elle dépasse ton prix juste. Attends ta zone.'];
  return ['Rien de net', 'Aucun des trois cas types. Reviens à l’entreprise et à ton prix juste.'];
}
function indice(M){   // indice équipondéré : moyenne des variations de chaque semaine (un saut de plus de 60 % est ignoré)
  const n = M[0].length, o = [100]; for (let i = 1; i < n; i++){ const r = M.map(v => v[i] / v[i - 1] - 1).filter(x => ok(x) && Math.abs(x) < .6); if (!r.length) return null; o.push(o[i - 1] * (1 + r.reduce((a, b) => a + b, 0) / r.length)); } return o;
}
const MOIS = 4, SEM_ROT = 26 + MOIS;   // 6 mois au plus, et le même calcul un mois plus tôt
function classement(R, w){   // R : [{ n, r }], r = indice de la famille ÷ STOXX 600 ; écart en % sur w semaines, places gagnées en un mois
  const g = (r, k) => (r[k] / r[k - w] - 1) * 100, L = R.filter(f => f.r).map(f => ({ n: f.n, nb: f.nb, e: g(f.r, f.r.length - 1), av: g(f.r, f.r.length - 1 - MOIS) })).filter(f => ok(f.e) && ok(f.av));
  const avant = [...L].sort((a, b) => b.av - a.av).map(f => f.n); return L.sort((a, b) => b.e - a.e).map((f, i) => ({ n: f.n, nb: f.nb, e: f.e, rg: i + 1, mv: avant.indexOf(f.n) - i }));
}
function climat(dr, dt){   // dr : variation sur 6 mois du ratio offensif / défensif (%), dt : du taux américain à 10 ans (points)
  const m = dr > 1 ? 'Marché offensif' : dr < -1 ? 'Marché défensif' : 'Marché partagé', t = dt > .1 ? 'taux en hausse' : dt < -.1 ? 'taux en baisse' : 'taux stables';
  return m + ', ' + t + ' : ' + (dr < -1 && dt > .1 ? 'prudence sur le rythme.' : 'aucun signal particulier sur le rythme.');
}
window.FACE_SECTEUR = { calc: { quantile, mediane, grille, semaines, perf, rang, explique, lecture, indice, classement, climat, marcheDe, devise, SEM_ROT } };

const K = window.COCKPIT && COCKPIT.kit, EN = window.ENTREPRISES_UI; if (!K || !EN) return;
const { esc, isNum, nf, sg, px, logo } = K, $ = id => document.getElementById(id), PC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const pc = (v, d = 0) => isNum(v) ? sg(v, d) + '\u00a0%' : '—', net = v => ok(v) && Math.round(v) !== 0 ? v > 0 ? 'pos' : 'neg' : '', pt = v => ok(v) ? sg(v, 0) : '—';
const points = v => Math.abs(Math.round(v)) + (Math.abs(Math.round(v)) > 1 ? ' points' : ' point'), jour = t => new Date(t * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const nomDe = (q, s) => q && q.description ? UNIVERS_UI.short(q.description) : s.split(':')[1];

/* ======================= COURS ======================= */
const COURS = {}, DEV_INDICE = { 'SP:SPX': 'USD', 'TVC:SXXP': 'EUR', 'TVC:CAC40': 'EUR' };   // symbole → { from, bars, ccy, at } ; TradingView ne donne pas toujours la devise d'un indice
async function demande(L, from, copie){
  const r = await fetch('/api/tv/history?symbols=' + L.map(encodeURIComponent).join(',') + '&from=' + from + '&adj=1' + (copie ? '&stale=1' : ''), { cache: 'no-store' }), j = await r.json(); if (!j.ok) throw new Error(j.error || 'réponse ' + r.status); return j;
}
const depuis = sem => new Date(Date.now() - (sem * 7 + 20) * 864e5).toISOString().slice(0, 10);
const range = (j, from, at) => Object.keys(j.data || {}).forEach(s => { const d = j.data[s]; if (d && d.bars && d.bars.length > 1) COURS[s] = { from, at, ccy: DEV_INDICE[s] || d.ccy, bars: d.bars }; });
// La copie du PC de moins de 12 h suffit (courbes à la semaine) ; sinon TradingView, par petits lots pour laisser passer « Mon graphique ».
async function cours(syms, sem, suivi, vivant){
  const from = depuis(sem), bon = s => COURS[s] && COURS[s].from <= from && Date.now() - COURS[s].at < 12 * 36e5; let reste = [...new Set(syms)].filter(s => !bon(s)), rate = 0; const total = reste.length;
  for (let i = 0; i < reste.length; i += 6){
    if (vivant && !vivant()) return false; const X = reste.slice(i, i + 6); if (suivi) suivi(i, total);
    let j = null; try { j = await demande(X, from, true); if (Object.keys(j.data || {}).length === X.length && Date.now() - j.at * 1000 < 12 * 36e5) range(j, from, j.at * 1000); else j = null; } catch(e){ j = null; }
    if (!j){ try { range(await demande(X, from), from, Date.now()); rate = 0; } catch(e){ if (++rate > 2) throw e; } }
  }
  return true;
}
async function changes(syms, sem, vivant){ const D = [...new Set(syms.map(s => COURS[s] && devise(COURS[s].ccy)).filter(c => c && c !== 'EUR'))].map(c => 'FX_IDC:EUR' + c); return D.length ? cours(D, sem, null, vivant) : true; }
function enEuros(s, G){
  const c = COURS[s]; if (!c || !c.ccy) return null; const v = semaines(c.bars, G), d = devise(c.ccy); if (d === 'EUR') return v;
  const x = COURS['FX_IDC:EUR' + d]; if (!x) return null; const f = semaines(x.bars, G); return v.map((p, i) => p / f[i]);
}
const local = (s, G) => COURS[s] ? semaines(COURS[s].bars, G) : null;

/* ======================= CLIMAT ======================= */
const OFF = ['XLK', 'XLF', 'XLI'], DEF = ['XLV', 'XLP', 'XLU']; let CL = null, clRun = null;
async function lireClimat(){
  const L = OFF.concat(DEF).map(t => 'AMEX:' + t).concat('TVC:US10Y'); await cours(L, 157);
  const abs = L.filter(s => !COURS[s]); if (abs.length) throw new Error('série absente : ' + abs.join(', '));
  const fin = Math.min(...L.map(s => COURS[s].bars[COURS[s].bars.length - 1][0])), G = grille(fin, 156), W = L.map(s => local(s, G));
  const som = (T, i) => T.reduce((a, t) => { const v = W[L.indexOf('AMEX:' + t)]; return a + v[i] / v[0]; }, 0), R = i => som(OFF, i) / som(DEF, i), y = W[6], dr = (R(156) / R(130) - 1) * 100, dt = y[156] - y[130];
  if (!ok(dr) || !ok(dt)) throw new Error('historique incomplet'); CL = { fin, dr, dt, t: climat(dr, dt), at: Date.now() };
}
function dessineClimat(e){
  document.querySelectorAll('.fs-climat').forEach(el => { el.innerHTML = e ? `<b class="or">Climat</b><span>indisponible : ${esc(e.message)}. <button type="button" class="ck-link" data-fs="climat">Réessayer</button></span>`
    : !CL ? '<b class="or">Climat</b><span class="dim" role="status">Lecture…</span>'
    : `<b class="or">Climat</b><b>${CL.t}</b><small class="dim">Au ${jour(CL.fin)}, sur 6 mois : secteurs offensifs ${pc(CL.dr, 1)} face aux défensifs, taux américain à 10 ans ${sg(CL.dt, 2)} point. Deux signaux fragiles, simple contexte : ils ne changent aucun prix.</small>`; });
}
function climatMonte(){
  if (!PC){ document.querySelectorAll('.fs-climat').forEach(el => { el.hidden = true; }); return; }
  dessineClimat(); if (CL && Date.now() - CL.at < 6 * 36e5) return; if (!clRun) clRun = lireClimat().then(() => dessineClimat(), e => { console.warn('Climat', e); dessineClimat(CL ? null : e); }).finally(() => { clRun = null; });
}

/* ======================= PANNEAU DE LA FICHE ======================= */
const DUREES = [[13, '3 mois'], [52, '1 an'], [156, '3 ans'], [260, '5 ans']], BPA = 'earnings_per_share_diluted_yoy_growth_ttm', EPS = 'earnings_per_share_diluted_ttm';
const vue = { w: 52, on: { co: true, fa: true, mk: true, cac: false, etf: false, tous: false }, sel: {}, grand: false, fam: false, plus: false }; let P = null, oeil = null;   // sel : { symbole de la fiche: [entreprises affichées] }
const COUL = { co: '#E0AE4A', fa: '#4A9FE0', mk: '#D5D8DA', cac: '#D5D8DA', etf: '#A3A9AD' }, PAL = ['#EC7A66', '#4FC3A1', '#B48CF2', '#A9C34F', '#E58AC0', '#4FD0E0'], CAC = 'TVC:CAC40';
const sel = () => P ? vue.sel[P.o.sym] || [] : [], titre = '<h2>Face aux autres</h2>';
function monter(slot, o){   // o : { sym, nom, fam, r, riv } ; lu seulement quand le panneau approche de l'écran
  if (!P || P.o.sym !== o.sym) grand(false); P = null; if (oeil) oeil.disconnect(); if (!slot) return;
  if (!PC){ slot.innerHTML = `<section class="ck-card">${titre}<p class="ck-note">Cette comparaison a besoin du serveur du PC : elle n’est pas disponible en ligne.</p></section>`; return; }
  slot.innerHTML = `<div id="fsBody"><section class="ck-card">${titre}<p class="ck-note" role="status">Prêt à lire les cours…</p></section></div><div id="fsBas"></div><div class="fs-climat ck-card"></div>`;
  P = { o, R: o.riv || [], M: [], S: {}, col: {}, noms: {}, q: {}, manque: [], pret: false, fam: o.fam ? 'attente' : 'non' }; if (!vue.sel[o.sym]) vue.sel[o.sym] = P.R.slice(0, 3);
  const moi = P; sel().forEach(s => couleur(moi, s)); oeil = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)){ oeil.disconnect(); lire(moi); } }, { rootMargin: '400px' }); oeil.observe(slot);
}
function couleur(p, s){ if (p.col[s] == null){ const pris = Object.values(p.col); p.col[s] = PAL.findIndex((_, i) => !pris.includes(i)); } }   // une entreprise garde sa couleur tant qu'elle est affichée
const nomP = (p, s) => p.noms[s] || nomDe(p.q[s], s);
const autresDe = p => p.o.fam ? p.o.fam.symbols.filter(s => s !== p.o.sym) : [];
async function identites(p, L){ const m = L.filter(s => !p.q[s]); if (!m.length) return; try { Object.assign(p.q, await K.scan(m, ['description', 'logoid', BPA, EPS])); } catch(e){ p.bpaErr = e.message; } }
async function lire(p){   // d'abord l'entreprise, les indices et celles que j'affiche ; la famille entière ensuite, sans bloquer le graphique
  const { sym, r } = p.o, vivant = () => P === p && !!$('fsBody'), etf = K.etfOf(r.q.sector, r.q.industry), mk = marcheDe(sym);
  try {
    $('fsBody').innerHTML = `<section class="ck-card">${titre}<p class="ck-note" role="status">Lecture de cinq ans de cours…</p></section>`; climatMonte();
    const L = [sym, mk[0], CAC].concat(etf ? ['AMEX:' + etf] : [], sel()), id = identites(p, [...new Set([sym].concat(sel(), p.R, autresDe(p)))]);
    if (!await cours(L, 261, null, vivant) || !await changes(L, 261, vivant)) return; await id; if (!vivant()) return;
    if (!COURS[sym]) throw new Error('cours de l’entreprise absents'); const b = COURS[sym].bars, G = p.G = grille(b[b.length - 1][0] + JOUR / 2, 260);
    Object.assign(p, { mk, etf, co: enEuros(sym, G), m: enEuros(mk[0], G), c40: enEuros(CAC, G), e: etf ? enEuros('AMEX:' + etf, G) : null }); if (!p.co || !ok(p.co[260])) throw new Error('taux de change absent'); if (!p.m) throw new Error(mk[1] + ' indisponible');
    p.pret = true; if (!ok(p.co[260 - vue.w])) vue.w = (DUREES.filter(d => ok(p.co[260 - d[0]])).pop() || [13])[0]; dessine();
  } catch(e){ console.warn('Face à son secteur', e); if (vivant()) $('fsBody').innerHTML = `<section class="ck-card">${titre}<p class="ck-note err">Comparaison impossible : ${esc(e.message)}. <button type="button" class="ck-link" data-fs="re">Réessayer</button></p></section>`; return; }
  await lireFamille(p);
}
async function lireFamille(p){
  const L = autresDe(p), vivant = () => P === p && !!$('fsBody'); if (!L.length) return; p.fam = 'attente'; p.famErr = null; dessineBas();
  try {
    if (!await cours(L, 261, (i, n) => { p.prog = [i, n]; const x = $('fsProg'); if (x && P === p) x.textContent = `Lecture de la famille : ${i} valeurs sur ${n}. Tu peux déjà utiliser le graphique.`; }, vivant) || !await changes(L, 261, vivant) || !vivant()) return;
    p.manque = []; p.M = L.map(s => ({ s, nom: nomP(p, s), v: enEuros(s, p.G) })).filter(x => { const bien = x.v && ok(x.v[260]); if (!bien) p.manque.push(x.nom); return bien; });
    if (!p.M.length) throw new Error('aucun cours reçu'); p.fam = 'ok';
  } catch(e){ console.warn('Famille', e); p.fam = 'err'; p.famErr = e.message; }
  if (vivant()){ dessineBas(); courbes(); }
}
async function basculer(s, force){   // affiche ou retire une entreprise du graphique
  const p = P; if (!p) return; let L = sel(); p.msg = null;
  if (L.includes(s) && !force){ vue.sel[p.o.sym] = L.filter(x => x !== s); delete p.col[s]; }
  else if (!L.includes(s)){ if (L.length >= PAL.length) p.msg = `${PAL.length} entreprises au plus à la fois, sinon le graphique devient illisible. Retires-en une d’abord.`; else { vue.sel[p.o.sym] = L.concat(s); couleur(p, s); } }
  majBoutons(); courbes(); if (!p.pret || !sel().includes(s) || COURS[s]) return;
  try { await Promise.all([identites(p, [s]), cours([s], 261)]); await changes([s], 261); if (!COURS[s]) throw new Error('cours absents chez TradingView'); }
  catch(e){ p.msg = `${nomP(p, s)} : ${e.message}.`; vue.sel[p.o.sym] = (vue.sel[p.o.sym] || []).filter(x => x !== s); delete p.col[s]; }
  if (P === p){ majBoutons(); courbes(); }
}
function rivales(sym, L){ if (P && P.o.sym === sym){ P.R = L; const p = P; identites(p, L).then(() => { if (P === p) courbes(); }); } }   // la liste de concurrentes a changé dans le tableau
const affichee = (sym, s) => (vue.sel[sym] || []).includes(s);
function majBoutons(){ document.querySelectorAll('[data-fsc]').forEach(b => { const on = sel().includes(b.dataset.fsc); b.setAttribute('aria-pressed', on); if (b.dataset.mot) b.textContent = on ? 'Affichée' : 'Comparer'; }); }
function ecarts(p, w){ const A = p.M.map(x => perf(x.v, w)), x = perf(p.co, w), f = mediane(A), m = perf(p.m, w), n = 1 + A.filter(ok).length; return { x, f, m, a: x - f, b: f - m, r: rang(x, A), n }; }
const bpaDe = q => q && isNum(q[BPA]) && q[EPS] > 0 && q[BPA] > -100 && q[BPA] < 200 ? q[BPA] : NaN;   // perte, ou bond exceptionnel : pas interprétable
function origine(p){   // chaque entreprise dans sa devise de cotation : le change n'est pas du bénéfice
  const l = s => { const v = local(s, p.G); return v ? perf(v, 52) : NaN; }, un = s => { const cours = l(s), bpa = bpaDe(p.q[s]); return { cours, bpa, prix: ((100 + cours) / (100 + bpa) - 1) * 100 }; };
  const c = un(p.o.sym), A = p.M.map(x => un(x.s)).filter(x => ok(x.prix)), f = { cours: mediane(A.map(x => x.cours)), bpa: mediane(A.map(x => x.bpa)), prix: mediane(A.map(x => x.prix)) }; return { c, f, n: A.length, t: A.length >= 3 ? explique(c, f) : null };
}
function dessine(){   // la carte du graphique ; le reste est dans dessineBas
  const p = P, el = $('fsBody'); if (!p || !p.pret || !el) return; const nom = esc(p.o.r.nom);
  el.innerHTML = `<section class="ck-card fs-carte${vue.grand ? ' fs-grand' : ''}"><div class="ck-top"><h2>${nom} face aux autres</h2><div class="fs-outils"><div class="ck-seg" role="group" aria-label="Durée">${DUREES.map(([w, l]) => `<button type="button" data-fsw="${w}" aria-pressed="${w === vue.w}"${ok(p.co[260 - w]) ? '' : ' disabled title="Pas assez d’historique"'}>${l}</button>`).join('')}</div><button type="button" class="ck-chip" data-fs="grand">${vue.grand ? 'Rétrécir' : 'Agrandir'}</button></div></div>
    <div class="fs-leg" id="fsLeg"></div><div class="fs-choix" id="fsChoix"></div>
    <div class="fs-plot"><svg id="fsG" role="img" aria-label="Courbes base 100 : ${nom} et les entreprises choisies"></svg><div class="fs-tip" id="fsTip" hidden></div></div>
    <p class="dim small fs-pied">Tout part de 100 : à 120, le cours a pris 20 %. En euros, sans les dividendes.</p>
    <details class="fs-d"><summary>Voir les chiffres du graphique</summary><div class="en-scroll"><table class="fs-t" id="fsT"></table></div></details></section>`;
  courbes(); dessineBas(); const pl = $('fsG').parentNode, ro = new ResizeObserver(() => { if (!pl.isConnected) ro.disconnect(); else if (P === p) courbes(); }); ro.observe(pl);
}
function choix(){   // les entreprises que je peux afficher : concurrentes, famille, ajout libre
  const p = P, el = $('fsChoix'); if (!p || !el) return; const nom = p.o.r.nom, L = sel(), hors = L.filter(s => !p.R.includes(s)), F = autresDe(p).filter(s => !p.R.includes(s) && !L.includes(s)).map(s => [s, nomP(p, s)]).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  const puce = s => { const on = L.includes(s); return `<button type="button" class="ck-chip fs-p" data-fsc="${esc(s)}" aria-pressed="${on}"${on ? ` style="--c:${PAL[p.col[s]]}"` : ''}><i></i>${esc(nomP(p, s))}${on && !COURS[s] ? '…' : ''}</button>`; };
  const h = `<div class="fs-ps" role="group" aria-label="Entreprises à comparer"><b>Comparer avec</b>${p.R.concat(hors).map(puce).join('')}${F.length ? `<button type="button" class="ck-link" data-fs="fam" aria-expanded="${vue.fam}">${vue.fam ? 'Refermer sa famille' : `Toute sa famille (${F.length})`}</button>` : ''}<button type="button" class="ck-link" data-fs="plus" aria-expanded="${vue.plus}">${vue.plus ? 'Fermer la recherche' : '+ Ajouter une entreprise'}</button></div>
    ${vue.fam && F.length ? `<div class="fs-ps fs-fam" role="group" aria-label="Famille ${esc(p.o.fam.court)}">${F.map(x => puce(x[0])).join('')}</div>` : ''}
    ${vue.plus ? `<form class="bl-rv" data-fsform><label>Nom de l’entreprise<input type="search" name="q" value="${esc(p.rech || '')}" autocomplete="off"></label><button type="submit" class="bl-dark">Chercher</button></form>${p.hits ? `<div class="fs-ps">${p.hits.map(x => `<button type="button" class="ck-chip" data-fsadd="${esc(x.symbol)}" data-nom="${esc(x.name || '')}">${esc(x.name || x.symbol)} <small class="dim">${esc(x.symbol.split(':')[0])}</small></button>`).join('') || '<p class="ck-note">Rien trouvé.</p>'}</div>` : ''}<p class="dim small">L’entreprise ajoutée rejoint aussi la liste des concurrentes de ${esc(nom)}.</p>` : ''}
    ${p.msg ? `<p class="ck-note err" role="status">${esc(p.msg)}</p>` : ''}`;
  if (el.dataset.h !== h){ const a = document.activeElement, k = el.contains(a) ? a.dataset.fsc || a.dataset.fs : null; if (el.contains(a) && a.name === 'q') p.rech = a.value; el.dataset.h = h; el.innerHTML = h; if (k){ const n = [...el.querySelectorAll('button')].find(b => b.dataset.fsc === k || b.dataset.fs === k); if (n) n.focus(); } }
}
async function chercher(q){
  const p = P; if (!p) return; p.rech = q; p.msg = null; p.hits = null; if (!q.trim()) return choix();
  try { p.hits = (await BLOCS.chercher(q)).filter(x => x.symbol !== p.o.sym); } catch(e){ p.msg = 'Recherche impossible : ' + e.message + '.'; }
  if (P === p) choix();
}
function grand(v){ if (vue.grand === v) return; vue.grand = v; document.documentElement.classList.toggle('fs-fixe', v); const c = document.querySelector('.fs-carte'); if (!c) return; c.classList.toggle('fs-grand', v); const b = c.querySelector('[data-fs="grand"]'); b.textContent = v ? 'Rétrécir' : 'Agrandir'; b.focus({ preventScroll: true }); courbes(); }
function dessineBas(){   // une phrase, trois constats, et le détail replié
  const p = P, el = $('fsBas'); if (!p || !p.pret || !el) return;
  if (p.fam === 'non'){ el.innerHTML = '<section class="ck-card"><p class="ck-note">Cette entreprise n’est pas dans Wolf Univers : pas de famille à laquelle la situer. Tu peux quand même la comparer aux entreprises de ton choix.</p></section>'; return; }
  if (p.fam === 'attente'){ el.innerHTML = '<section class="ck-card"><p class="ck-note" id="fsProg" role="status">Lecture de la famille… Tu peux déjà utiliser le graphique.</p></section>'; return; }
  if (p.fam === 'err'){ el.innerHTML = `<section class="ck-card"><p class="ck-note err">Famille indisponible : ${esc(p.famErr)}. <button type="button" class="ck-link" data-fs="refam">Réessayer</button></p></section>`; return; }
  const { r, fam } = p.o, nom = esc(r.nom), E = ecarts(p, 52), O = origine(p), ec = isNum(r.ecart) ? r.ecart * 100 : NaN, Lc = lecture({ a: E.a, b: E.b, ecart: ec, bpa: O.c.bpa }), ouvert = !!el.querySelector('.fs-det[open]');
  const fait = (t, g, c, s) => `<div><h3>${t}</h3><b class="${c}">${g}</b><p class="dim">${s}</p></div>`, ecT = (v, egal) => !ok(v) ? 'Pas encore un an de cours' : Math.abs(v) <= SEUIL ? egal : points(v) + (v < 0 ? ' de moins' : ' de plus'), ecC = v => ok(v) && Math.abs(v) > SEUIL ? net(v) : '';
  const dix = [4, 13, 52].map(w => ecarts(p, w)), lig = (l, k) => `<tr><th scope="row">${l}</th>${dix.map(d => `<td class="${net(d[k])}">${pt(d[k])}</td>`).join('')}</tr>`;
  const mx = Math.max(1, ...['cours', 'bpa', 'prix'].flatMap(k => [O.c[k], O.f[k]]).filter(ok).map(Math.abs)), barre = (n, v, c) => `<div class="fs-b"><span class="dim">${n}</span><b>${pc(v)}</b><i>${ok(v) ? `<u style="${v < 0 ? 'right' : 'left'}:50%;width:${Math.abs(v) / mx * 50}%;background:${c}"></u>` : ''}</i></div>`;
  const Q = p.q[p.o.sym] || {}, manqB = p.bpaErr ? 'Bénéfices indisponibles : ' + esc(p.bpaErr) + '.' : Q[EPS] <= 0 ? `${nom} est en perte sur 12 mois : son bénéfice ne peut pas être comparé.` : !isNum(Q[BPA]) ? 'TradingView ne donne pas l’évolution de son bénéfice sur un an.' : !ok(O.c.bpa) ? `Son bénéfice a varié de ${pc(Q[BPA])} en un an, un cas exceptionnel qui fausserait la comparaison.` : O.n < 3 ? 'Trop peu de bénéfices comparables dans la famille.' : !ok(O.c.cours) ? 'Moins d’un an de cours.' : '';
  el.innerHTML = `<section class="ck-card gold"><h2>${Lc[0]}</h2><p class="fs-lec">${Lc[1]}</p><div class="fs-3 fs-faits">${fait('Face à sa famille, sur 1 an', ecT(E.a, 'Comme elle'), ecC(E.a), `${nom} ${pc(E.x)}, ${esc(fam.court)} ${pc(E.f)}`)}${fait('Sa famille face au marché', ecT(E.b, 'Comme lui'), ecC(E.b), `${esc(fam.court)} ${pc(E.f)}, ${esc(p.mk[1])} ${pc(E.m)}`)}${fait('Ce qui explique l’écart', O.t && !manqB ? O.t.t : 'Impossible à dire', '', O.t && !manqB ? O.t.d : manqB || 'Bénéfices non comparables.')}</div>
    <details class="fs-d fs-det"${ouvert ? ' open' : ''}><summary>Voir le détail : écarts, prix juste, bénéfices</summary><div class="fs-3">
      <div><h3>Écarts, en points</h3><table class="fs-t"><thead><tr><td></td><th scope="col">1 mois</th><th scope="col">3 mois</th><th scope="col">1 an</th></tr></thead><tbody>${lig('Face à la famille', 'a')}${lig('Famille, face au marché', 'b')}<tr><th scope="row">Rang sur ${dix[2].n}</th><td></td>${dix.slice(1).map(d => `<td>${d.r ? `${d.r}${d.r === 1 ? 'er' : 'e'}${d.n === dix[2].n ? '' : ' sur ' + d.n}` : '—'}</td>`).join('')}</tr></tbody></table></div>
      <div><h3>Ton prix et ton dossier</h3><dl class="fs-kv"><div><dt>Cours</dt><dd>${isNum(r.q.close) ? px(r.q.close, r.q.currency) : '—'}</dd></div><div><dt>Ton prix juste</dt><dd>${r.f ? px(r.juste, r.q.currency) : 'À renseigner'}</dd></div><div><dt>Écart</dt><dd class="${ok(ec) ? ec < 0 ? 'pos' : 'neg' : ''}">${ok(ec) ? pc(ec) : '—'}</dd></div><div><dt>Dossier</dt><dd>${esc(r.etat || 'À renseigner')}</dd></div></dl></div>
      <div><h3>D’où vient l’écart, sur 1 an</h3>${manqB ? `<p class="ck-note">${manqB}</p>` : `${[['Le cours', 'cours'], ['Le bénéfice par action', 'bpa'], ['Le prix payé pour ce bénéfice', 'prix']].map(([l, k]) => `<h4>${l}</h4>${barre(nom, O.c[k], COUL.co)}${barre('Famille', O.f[k], COUL.fa)}`).join('')}`}</div></div>
      <p class="dim small">« Famille » est la médiane des autres entreprises de ${esc(fam.court)} : la moitié fait mieux, la moitié fait moins bien. Bénéfices des 12 derniers mois, chaque entreprise dans sa devise. Ces entreprises sont choisies aujourd’hui : leur passé collectif paraît meilleur qu’il ne l’était.${p.manque.length ? ' <b>Cours absents : ' + p.manque.map(esc).join(', ') + '.</b>' : ''}</p></details></section>`;
}
// Courbes proposées : les repères (allumés ou non), puis les entreprises que j'ai choisies.
function series(p){
  const L = [{ k: 'co', nom: p.o.r.nom, c: COUL.co, l: 4, v: p.co }]; if (p.M.length) L.push({ k: 'fa', nom: 'Milieu de la famille', court: 'Famille', c: COUL.fa, l: 2 });
  L.push({ k: 'mk', nom: p.mk[1], court: p.mk[1].replace(' en euros', ' (€)'), c: COUL.mk, l: 2, v: p.m }); if (p.c40) L.push({ k: 'cac', nom: 'CAC 40', c: COUL.cac, l: 2, d: '2 4', v: p.c40 }); if (p.e) L.push({ k: 'etf', nom: 'Secteur aux États-Unis : ' + K.ETF[p.etf], court: 'Secteur US', c: COUL.etf, l: 2, d: '7 4', v: p.e });
  L.forEach(z => { z.on = vue.on[z.k]; z.rep = true; }); sel().forEach(s => { if (!p.S[s] && COURS[s]) p.S[s] = enEuros(s, p.G); if (p.S[s]) L.push({ k: s, nom: nomP(p, s), c: PAL[p.col[s]], l: 2.5, v: p.S[s], on: true }); }); return L;
}
let geo = null;
function courbes(){
  const p = P, el = $('fsG'); if (!p || !p.pret || !el) return; choix(); const X = el.parentNode.clientWidth; if (!X) return;
  const w = vue.w, d = 260 - w, petit = X < 560, H = vue.grand ? Math.max(300, el.parentNode.clientHeight) : petit ? 340 : 500, l = 44, R = petit ? 50 : 178, t = 12, b = 30, rb = v => { const o = v.slice(d); return o.map(x => x / o[0] * 100); };
  const M = p.M.map(x => ({ nom: x.nom, v: rb(x.v) })).filter(x => ok(x.v[0])), Z = k => M.map(m => m.v[k]), I = Array.from({ length: w + 1 }, (_, k) => k), bande = vue.on.fa && M.length >= PETITE - 1, tous = vue.on.tous && M.length > 0;
  const LG = series(p); LG.forEach(z => { z.v = z.k === 'fa' ? I.map(k => mediane(Z(k))) : rb(z.v); }); const act = LG.filter(z => z.on && z.v.some(ok)), courte = LG.filter(z => !z.rep && !z.v.some(ok));
  const bas = bande ? I.map(k => quantile(Z(k), .25)) : [], haut = bande ? I.map(k => quantile(Z(k), .75)) : [], V = act.flatMap(z => z.v).concat(bas, haut, tous ? M.flatMap(m => m.v) : [], 100).filter(ok), mn = Math.min(...V), mx = Math.max(...V), pad = (mx - mn) * .05 || 1, y0 = mn - pad, y1 = mx + pad;
  const x = k => l + k / w * (X - l - R), y = v => t + (y1 - v) / (y1 - y0) * (H - t - b), ln = a => { let u = false; return a.map((v, k) => { if (!ok(v)){ u = false; return ''; } const s = (u ? 'L' : 'M') + x(k).toFixed(1) + ',' + y(v).toFixed(1); u = true; return s; }).join(''); };
  const pas = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000].find(z => (y1 - y0) / z <= 6) || 1e4; let o = '';
  for (let v = Math.ceil(y0 / pas) * pas; v <= y1; v += pas) o += `<line x1="${l}" x2="${X - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 100 ? '#6B757D' : '#333A40'}"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${nf(v, 0)}</text>`;
  const nt = petit ? 2 : 4; for (let i = 0; i <= nt; i++){ const k = Math.round(i * w / nt); o += `<text x="${x(k)}" y="${H - 6}" text-anchor="${i ? i === nt ? 'end' : 'middle' : 'start'}">${new Date(p.G[d + k] * 1000).toLocaleDateString('fr-FR', w < 40 ? { day: 'numeric', month: 'short' } : { month: 'short', year: '2-digit' })}</text>`; }
  if (bande) o += `<path d="${ln(haut)}L${bas.map((v, k) => x(k).toFixed(1) + ',' + y(v).toFixed(1)).reverse().join('L')}Z" fill="${COUL.fa}" opacity=".13"/>`;
  if (tous) o += M.map(m => `<path d="${ln(m.v)}" fill="none" stroke="#7B858D" opacity=".6"/>`).join('');
  o += [...act].reverse().map(z => `<path d="${ln(z.v)}" fill="none" stroke="${z.c}" stroke-width="${z.l}" stroke-dasharray="${z.d || ''}" stroke-linejoin="round"/>`).join('');
  const crt = z => { const n = z.court || z.nom; return n.length > 15 ? n.slice(0, 14) + '…' : n; }, B = act.filter(z => ok(z.v[w])).map(z => ({ z, v: z.v[w], y: y(z.v[w]) })).sort((a, c) => a.y - c.y);
  B.forEach((e, i) => { if (i) e.y = Math.max(e.y, B[i - 1].y + 18); }); const trop = B.length ? B[B.length - 1].y - (H - b - 4) : 0; if (trop > 0) for (let i = B.length - 1, m = H - b - 4; i >= 0; i--){ B[i].y = Math.min(B[i].y, m); m = B[i].y - 18; }
  o += B.map(e => `<rect x="${X - R + 7}" y="${e.y - 5}" width="8" height="8" rx="2" fill="${e.z.c}"/><text class="n" x="${X - R + 20}" y="${e.y + 4}">${petit ? '' : esc(crt(e.z)) + ' '}${nf(e.v, 0)}</text>`).join('') + '<g id="fsCur"></g>';
  el.setAttribute('width', X); el.setAttribute('height', H); el.innerHTML = o; geo = { p, w, d, l, R, X, H, t, b, x, y, M, act, tous, ln };
  const a = document.activeElement, foc = a && a.dataset ? a.dataset.fsl : null;
  $('fsLeg').innerHTML = '<b>Repères</b>' + LG.filter(z => z.rep).map(z => `<button type="button" data-fsl="${z.k}" aria-pressed="${!!z.on}"${z.k === 'etf' ? ' title="Un fonds coté à New York qui regroupe les grandes entreprises américaines du même secteur. Un repère, pas une comparaison directe."' : z.k === 'fa' ? ' title="La médiane : la moitié de la famille fait mieux, la moitié fait moins bien. Zone bleue : la moitié centrale."' : ''}><svg width="26" height="10" aria-hidden="true"><line x2="26" y1="5" y2="5" stroke="${z.c}" stroke-width="${z.l}" stroke-dasharray="${z.d || ''}"/></svg>${esc(z.nom)}</button>`).join('') + (M.length ? `<button type="button" class="t" data-fsl="tous" aria-pressed="${vue.on.tous}">Toute la famille en gris</button>` : '') + (courte.length ? `<span class="dim small">Pas assez d’historique sur cette durée : ${courte.map(z => esc(z.nom)).join(', ')}.</span>` : '');
  if (foc){ const n = $('fsLeg').querySelector(`[data-fsl="${foc}"]`); if (n) n.focus(); }
  const pasT = Math.max(1, Math.round(w / 12)), ks = I.filter(k => (w - k) % pasT === 0); $('fsT').innerHTML = `<thead><tr><th scope="col">Date</th>${act.map(z => `<th scope="col">${esc(z.court || z.nom)}</th>`).join('')}</tr></thead><tbody>${ks.map(k => `<tr><th scope="row">${jour(p.G[d + k])}</th>${act.map(z => `<td>${ok(z.v[k]) ? nf(z.v[k], 0) : '—'}</td>`).join('')}</tr>`).join('')}</tbody>`;
}
function survol(e){
  const g = geo, s = $('fsG'); if (!g || !s) return; const r = s.getBoundingClientRect(), py = e.clientY - r.top, k = Math.max(0, Math.min(g.w, Math.round((e.clientX - r.left - g.l) / (g.X - g.l - g.R) * g.w))), T = $('fsTip'), A = g.act.filter(z => ok(z.v[k])).sort((a, b) => b.v[k] - a.v[k]);
  let o = `<line x1="${g.x(k)}" x2="${g.x(k)}" y1="${g.t}" y2="${g.H - g.b}" stroke="#8B949B"/>` + A.map(z => `<circle cx="${g.x(k)}" cy="${g.y(z.v[k])}" r="5" fill="${z.c}" stroke="#22272C" stroke-width="2"/>`).join(''), plus = '';
  if (g.tous){ const m = g.M.filter(z => ok(z.v[k])).map(z => ({ z, e: Math.abs(g.y(z.v[k]) - py) })).sort((a, b) => a.e - b.e)[0]; if (m && m.e < 14){ o += `<path d="${g.ln(m.z.v)}" fill="none" stroke="#fff" stroke-width="2"/>`; plus = `<div><i style="background:#fff"></i>${esc(m.z.nom)} <b>${pc(m.z.v[k] - 100)}</b></div>`; } }
  $('fsCur').innerHTML = o; T.innerHTML = `<b>${jour(g.p.G[g.d + k])}</b>` + A.map(z => `<div><i style="background:${z.c}"></i>${esc(z.court || z.nom)} <b>${pc(z.v[k] - 100)}</b></div>`).join('') + plus; T.hidden = false;
  const q = g.x(k) + 14, tw = T.offsetWidth; T.style.left = Math.max(0, q + tw > g.X ? g.x(k) - tw - 14 : q) + 'px';
}

/* ======================= CLASSEMENT DES FAMILLES (remplace les quatre cadrans, illisibles, 2026-12-23) ======================= */
const LS = 'wolfRotation', VER = 2, RD = [[4, '1 mois'], [13, '3 mois'], [26, '6 mois']]; let ROT = null, rBusy = false, rErr = null, rProg = null, rSel = null, rW = 13;   // résultat recalculable, hors KEYS
// Dernier vendredi terminé, à 22 h UTC (à minuit, l'heure de Paris afficherait samedi) : le classement ne bouge qu'une fois par semaine.
function vendredi(){ const d = new Date(), j = (d.getUTCDay() + 1) % 7; return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - j) / 1000) - 7200; }
const visible = () => { const p = $('pageMacroSecteur'); return !!p && p.classList.contains('active') && !!$('fsRot'); };
async function calculRot(){
  if (rBusy) return; rBusy = true; rErr = null; const fin = vendredi(), F = UNIVERS_UI._state().D.familles;
  try {
    const L = ['TVC:SXXP'].concat(F.flatMap(f => f.symbols)), S = SEM_ROT + 3; if (!await cours(L, S + 1, (i, n) => { rProg = [i, n]; suiviRot(); }, visible) || !await changes(L, S + 1, visible)) return;
    const G = grille(fin, SEM_ROT), B = COURS['TVC:SXXP'] && enEuros('TVC:SXXP', G); if (!B || !B.every(ok)) throw new Error('STOXX 600 indisponible');
    const manque = [], R = F.map(f => { const M = f.symbols.map(s => { const v = enEuros(s, G); if (!v || !ok(v[SEM_ROT])){ manque.push(s); return null; } return v; }).filter(Boolean), i = M.length ? indice(M) : null; return { n: f.court, nb: f.symbols.length, r: i ? i.map((v, k) => +(v / B[k]).toFixed(6)) : null }; });
    if (manque.length > L.length / 3) throw new Error('TradingView n’a pas répondu pour trop d’entreprises');
    ROT = { ver: VER, fin, manque, R }; try { localStorage.setItem(LS, JSON.stringify(ROT)); } catch(e){ console.warn('Rotation non gardée', e); }
  } catch(e){ rErr = e.message; console.warn('Rotation des familles', e); }
  finally { rBusy = false; rProg = null; dessineRot(); }
}
function rotMonte(){
  const el = $('fsRot'); climatMonte(); if (!el) return; if (!PC){ el.innerHTML = '<section class="ck-card"><h2>Mes familles, de la plus forte à la plus faible</h2><p class="ck-note">Ce classement a besoin du serveur du PC : il n’est pas disponible en ligne.</p></section>'; return; }
  if (!ROT){ try { const x = JSON.parse(localStorage.getItem(LS)); if (x && x.ver === VER) ROT = x; } catch(e){} }
  dessineRot(); if ((!ROT || ROT.fin < vendredi()) && !rBusy && !rErr && UNIVERS_UI._state().D) calculRot();
}
function suiviRot(){ const p = $('fsRP'); if (p){ p.hidden = !rBusy; p.textContent = rProg ? `Lecture des cours : ${rProg[0]} valeurs sur ${rProg[1]}. ${ROT ? 'Le classement affiché est celui du ' + jour(ROT.fin) + '.' : 'Environ une minute la première fois, puis une fois par semaine.'}` : 'Lecture des cours…'; } }
function dessineRot(){
  const el = $('fsRot'); if (!el) return; const err = rErr ? `<p class="ck-note err">Classement ${ROT ? 'non mis à jour' : 'indisponible'} : ${esc(rErr)}. <button type="button" class="ck-link" data-fs="rot">Réessayer</button></p>` : '';
  if (!ROT){ el.innerHTML = `<section class="ck-card"><h2>Mes familles, de la plus forte à la plus faible</h2>${err || '<p class="ck-note" id="fsRP" role="status">Lecture des cours…</p>'}</section>`; if (!err) suiviRot(); return; }
  const V = classement(ROT.R, rW), sans = ROT.R.filter(f => !V.some(x => x.n === f.n)), mx = Math.max(1, ...V.map(f => Math.abs(f.e))); if (!V.some(f => f.n === rSel)) rSel = V.length ? V[0].n : null;
  const mv = f => f.mv ? `<span class="${f.mv > 0 ? 'pos' : 'neg'}">${f.mv > 0 ? '▲ gagne' : '▼ perd'} ${Math.abs(f.mv)} place${Math.abs(f.mv) > 1 ? 's' : ''}</span>` : '<span class="dim">même place</span>';
  el.innerHTML = `<div class="fs-2"><section class="ck-card"><div class="ck-top"><h2>Mes familles, de la plus forte à la plus faible</h2><div class="ck-seg" role="group" aria-label="Durée">${RD.map(([w, l]) => `<button type="button" data-fsr="${w}" aria-pressed="${w === rW}">${l}</button>`).join('')}</div></div>${err}<p class="ck-note" id="fsRP" role="status" hidden></p>
    <p class="dim small" style="margin-top:0">Ce que chaque famille a fait de mieux (vert) ou de moins bien (corail) que le STOXX 600 sur ${RD.find(x => x[0] === rW)[1]}. À droite, les places gagnées ou perdues depuis un mois.</p>
    <ol class="fs-rg">${V.map(f => `<li><button type="button" data-fsf="${esc(f.n)}" aria-pressed="${f.n === rSel}"><span class="dim">${f.rg}</span><b>${esc(f.n)}</b><i><u class="${f.e < 0 ? 'm' : 'p'}" style="width:${(Math.abs(f.e) / mx * 50).toFixed(1)}%"></u></i><strong>${pc(f.e)}</strong><small>${mv(f)}</small></button></li>`).join('')}</ol>
    <p class="dim small">Semaine arrêtée au ${jour(ROT.fin)}, en euros, chaque entreprise compte autant. Une famille en tête n’a pas mieux monté ensuite dans nos essais : ce classement dit où regarder, pas quoi acheter.${sans.length ? ' Calcul impossible : ' + sans.map(f => esc(f.n)).join(', ') + '.' : ''}${ROT.manque.length ? ' Cours absents : ' + ROT.manque.map(s => esc(s.split(':')[1])).join(', ') + '.' : ''}</p></section><section class="ck-card" id="fsRL"></section></div>`;
  suiviRot(); listeRot();
}
function listeRot(){
  const el = $('fsRL'), f = ROT.R.find(x => x.n === rSel), D = UNIVERS_UI._state().D, F = D && D.familles.find(x => x.court === rSel); if (!el) return; if (!f || !F){ el.innerHTML = '<p class="ck-note">Choisis une famille dans le classement.</p>'; return; }
  const Q = BLOCS._Q, L = EN.rows(F.symbols.filter(s => Q[s]), Q), A = L.filter(r => r.f && isNum(r.ecart)), mot = e => e < -.05 ? 'sous mon prix' : e > .1 ? 'trop chère' : 'autour de mon prix';
  el.innerHTML = `<h2>${esc(f.n)}</h2><p class="dim">${f.nb} entreprises, dont ${A.length} avec mon prix juste.</p>${A.slice(0, 8).map(r => `<div class="bl-li"><div class="en-co">${logo(r.logo, r.nom, 34)}<div><button type="button" class="en-name" data-open="${esc(r.sym)}">${esc(r.nom)}</button><small>${esc(r.etat)}, ${mot(r.ecart)}</small></div></div><b class="${r.ecart < 0 ? 'pos' : 'neg'}">${pc(r.ecart * 100)}</b></div>`).join('') || '<p class="ck-note">Aucun prix juste dans cette famille pour l’instant.</p>'}
    ${A.length > 8 ? `<p class="dim small">Les 8 plus loin sous mon prix juste, sur ${A.length}.</p>` : ''}<button type="button" class="ck-ask" data-page="pageEntreprises">Voir les entreprises</button><p class="dim small">Une famille qui faiblit n’est jamais, à elle seule, une raison d’alléger.</p>`;
}

/* ======================= CLICS ======================= */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-fs],[data-fsw],[data-fsl],[data-fsf],[data-fsc],[data-fsadd],[data-fsr]'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.fsw){ vue.w = +d.fsw; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); courbes(); }
  else if (d.fsl){ vue.on[d.fsl] = !vue.on[d.fsl]; courbes(); }
  else if (d.fsc) basculer(d.fsc);
  else if (d.fsadd){ const p = P; if (!p) return; p.noms[d.fsadd] = d.nom ? UNIVERS_UI.short(d.nom) : ''; p.hits = null; p.rech = ''; vue.plus = false; if (window.BLOCS) BLOCS.ajouterRivale(p.o.sym, d.fsadd); if (!p.R.includes(d.fsadd)) p.R = [d.fsadd].concat(p.R); basculer(d.fsadd, true); }
  else if (d.fsf){ rSel = d.fsf; document.querySelectorAll('.fs-rg button').forEach(x => x.setAttribute('aria-pressed', x === b)); listeRot(); }
  else if (d.fsr){ rW = +d.fsr; dessineRot(); const n = document.querySelector(`[data-fsr="${rW}"]`); if (n) n.focus(); }
  else if (d.fs === 're'){ if (P) lire(P); }
  else if (d.fs === 'refam'){ if (P) lireFamille(P); }
  else if (d.fs === 'grand') grand(!vue.grand);
  else if (d.fs === 'fam'){ vue.fam = !vue.fam; choix(); }
  else if (d.fs === 'plus'){ vue.plus = !vue.plus; choix(); const n = document.querySelector('[data-fsform] input'); if (n) n.focus(); }
  else if (d.fs === 'climat') climatMonte();
  else if (d.fs === 'rot'){ rErr = null; calculRot(); dessineRot(); }
});
document.addEventListener('submit', e => { if (!e.target.matches('[data-fsform]')) return; e.preventDefault(); const b = e.target.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Recherche…'; $('fsChoix').dataset.h = ''; chercher(e.target.elements.q.value); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && vue.grand) grand(false); });
document.addEventListener('pointermove', e => { if (e.target.closest && e.target.closest('#fsG')) survol(e); else { const t = $('fsTip'); if (t && !t.hidden){ t.hidden = true; const c = $('fsCur'); if (c) c.innerHTML = ''; } } });
Object.assign(window.FACE_SECTEUR, { monter, rivales, affichee, rotation: rotMonte, _etat: () => ({ P, ROT, CL, rErr }) });
})();
