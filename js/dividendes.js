/* =====================================================================================================================
   PORTEFEUILLE DIVIDENDES (2026-12-23, demande de l'utilisateur : ajouter depuis le Classement, page plus simple)
   Page #dividendeRoot : ce que les entreprises choisies versent par mois, la part de chacune, et la suite dans 5 à 20 ans.
   C'est un essai de portefeuille : rien n'est lu dans les vrais comptes (PEA, CTO).
   Données : dividendPortfolioStore (js/app.js, localStorage wolfAnalysisDividendPortfolio, recopié dans le fichier).
   Chiffres : TradingView, par CLASSEMENT_UNIVERS.lireDividendes (mêmes rendements et mêmes verdicts que le Classement).
   Projection (2026-12-23, 2e version) : chaque entreprise à part, avec SON scénario réaliste (Prix par secteur, puis Valorisation).
   Cours : rejoint le prix à 5 ans du scénario, puis monte à la croissance du scénario (multiple stable). Dividende : même croissance.
   Sans scénario : cours et dividende stables, sauf taux saisis à la main. Deux périodes : durée, versement, réinvestir ou garder.
   ===================================================================================================================== */
(function(){
'use strict';
const isNum = v => typeof v === 'number' && isFinite(v);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const nf = (v, d = 0) => isNum(v) ? v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const eur = (v, d = 0) => isNum(v) ? nf(v, d) + ' €' : '—';
const pc = (v, d = 1) => isNum(v) ? nf(v, d) + ' %' : '—';
const $ = id => document.getElementById(id);
const S = () => dividendPortfolioStore;
const FRAIS = 5 * 60 * 1000;

let F = { sym: {}, nom: {} };   // fiches de Prix par secteur
let C = {}, lu = 0, enCours = null, err = null, errSave = false;   // C : chiffres par symbole
let undo = null, tU = null, tS = null;
let R = { q: '', L: [], n: 0, etat: '' }, tR = null;

/* ---------- calculs (sans page : testés par tests/dividendes.test.html) ---------- */
// L : [{ w part %, y rendement %, p1 cours par an jusqu'à 5 ans, p2 ensuite, g dividende par an }]
// o : { C0 capital, A et B : { n années, m versement par mois, re réinvestir }, tax % d'impôt sur les dividendes }
// Pendant l'année t, les parts détenues versent leur dividende ; versements et dividendes réinvestis achètent au cours de fin d'année, selon les parts.
function simuler(L, o){
  const W = L.reduce((s, r) => s + r.w, 0), u = L.map(r => o.C0 * r.w / 100), net = 1 - (o.tax || 0) / 100, N = o.A.n + o.B.n;
  const cours = (r, t) => Math.pow(1 + r.p1 / 100, Math.min(t, 5)) * Math.pow(1 + r.p2 / 100, Math.max(0, t - 5));
  let mis = u.reduce((s, v) => s + v, 0), cr = 0, cp = 0; const R = [{ t: 0, div: 0, re: 0, poche: 0, mis, val: mis, cr, cp, par: L.map(() => 0) }];
  for (let t = 1; t <= N; t++){
    const ph = t <= o.A.n ? 'A' : 'B', f = o[ph], par = L.map((r, i) => u[i] * r.y / 100 * Math.pow(1 + r.g / 100, t - 1) * net), div = par.reduce((s, v) => s + v, 0);
    const re = f.re ? div : 0, neuf = W > 0 ? f.m * 12 : 0; if (W > 0) L.forEach((r, i) => { u[i] += (neuf + re) * r.w / W / cours(r, t); });
    mis += neuf; cr += re; cp += div - re;
    R.push({ t, ph, div, re, poche: div - re, mis, cr, cp, par, val: L.reduce((s, r, i) => s + u[i] * cours(r, t), 0) });
  }
  return R;
}
// Objectif en € par an : année où il est atteint, et versement mensuel de la 1re période pour l'avoir dès la 1re année de la 2e (calcul direct : c'est proportionnel).
function objectif(L, o, but){
  const fin = m => simuler(L, Object.assign({}, o, { A: Object.assign({}, o.A, { m }), B: Object.assign({}, o.B, { n: 1 }) }))[o.A.n + 1].div, a = fin(0), b = fin(1) - a, x = simuler(L, o).find(r => r.t && r.div >= but);
  return { annee: x ? x.t : null, mois: b > 1e-9 ? Math.max(0, (but - a) / b) : null };
}
// Total du portefeuille. Une entreprise sans chiffre compte pour zéro, et la page le dit.
function total(L, capital){
  const part = L.reduce((t, r) => t + (r.pct || 0), 0), place = capital * part / 100, an = L.reduce((t, r) => t + (r.an || 0), 0);
  const G = L.filter(r => isNum(r.g5) && r.pct > 0), w = G.reduce((t, r) => t + r.pct, 0);
  return { part, place, an, y: place > 0 ? an / place * 100 : null, g5: w ? G.reduce((t, r) => t + r.g5 * r.pct, 0) / w : null };
}

/* ---------- entreprises du portefeuille ---------- */
const symDe = nom => { const s = S().syms[nom]; if (s) return s; const h = typeof companies !== 'undefined' && companies[nom], l = h && h[h.length - 1]; return l ? (String(l.ticker || '').includes(':') ? l.ticker : l.tvSymbol) || null : null; };
const noms = () => Object.keys(S().positions);
const nomDe = sym => noms().find(n => symDe(n) === sym) || null;
const lignes = () => noms().map(nom => { const sym = symDe(nom), c = C[sym] || null, d = c && c.d, pct = S().positions[nom] || 0, mt = (S().totalCapital || 0) * pct / 100;
  const sc = c ? CLASSEMENT_UNIVERS.realiste(sym, c.q, F) : null, main = (S().sim.par || {})[sym] || {}, p5 = sc ? (Math.pow(sc.p5 / c.cours, 1 / 5) - 1) * 100 : 0, auto = { p: p5, g: sc ? sc.cagr : 0 };
  const h = { p1: isNum(main.p) ? main.p : auto.p, p2: isNum(main.p) ? main.p : auto.g, g: isNum(main.g) ? main.g : auto.g };
  return { nom, sym, c, d, pct, mt, sc, main, auto, h, y: d ? d.y : null, g5: d ? d.g5 : null, an: d ? mt * d.y / 100 : c ? 0 : null }; });

function enregistrer(){ errSave = persistDividendPortfolioLocal() === false; }
function changer(f, mot){   // geste annulable
  const avant = JSON.stringify(S()); f(); enregistrer();
  undo = { t: mot, avant }; clearTimeout(tU); tU = setTimeout(() => { undo = null; signaler(); }, 15000);
}
function signaler(){ render(); if (window.CLASSEMENT_UNIVERS) CLASSEMENT_UNIVERS.majAjouts(); }
function annuler(){ if (!undo) return; dividendPortfolioStore = JSON.parse(undo.avant); undo = null; enregistrer(); signaler(); charger(); }
function ajouter(sym, nom){ changer(() => addDividendPosition(nom, sym), nom + ' ajoutée.'); }
function retirer(nom){ changer(() => { const s = S(); delete s.positions[nom]; delete s.syms[nom]; if (s.egal) dividendPartsEgales(); }, nom + ' retirée.'); }
function basculer(sym, nom){ const n = nomDe(sym); if (n) retirer(n); else ajouter(sym, nom); }
const msgSave = () => errSave ? '<span class="r" role="alert">Le navigateur refuse d’enregistrer : ce changement sera perdu en fermant la page.</span>' : '';
// Barre collée en bas du Classement
function barre(){
  const n = noms().length; if (!n && !undo) return '';
  return `<span>${undo ? esc(undo.t) + ' ' : ''}<b>${n} entreprise${n > 1 ? 's' : ''}</b> dans mon portefeuille dividendes</span>${msgSave()}
    <span class="dv-g">${undo ? '<button type="button" class="ck-link" data-dv="undo">↶ Annuler</button>' : ''}<button type="button" class="pn-b main" data-dv="voir">Régler les parts</button></span>`;
}

/* ---------- chiffres ---------- */
async function charger(force){
  const syms = [...new Set(noms().map(symDe).filter(Boolean))], manque = syms.filter(s => !(s in C));
  if (!syms.length || (!force && !manque.length && Date.now() - lu < FRAIS)) return;
  if (enCours) return enCours.then(() => { if (noms().map(symDe).some(s => s && !(s in C))) return charger(); });
  enCours = (async () => { const r = await CLASSEMENT_UNIVERS.lireDividendes(syms); if (!Object.keys(r).length) throw new Error('TradingView n’a renvoyé aucun chiffre'); syms.forEach(s => { C[s] = r[s] || null; }); F = await CLASSEMENT_UNIVERS.lireFiches(); lu = Date.now(); })();
  err = null; render();
  try { await enCours; } catch(e){ err = e.message || 'chargement impossible'; }
  enCours = null; render();
}

/* ---------- réglages de la projection ---------- */
const borne = (v, d, max) => isNum(v) ? Math.max(0, Math.min(max, v)) : d;
function reglages(){
  const s = S().sim, a = s.A || {}, b = s.B || {};
  return { C0: S().totalCapital || 0, A: { n: Math.round('n' in a ? borne(a.n, 0, 30) : borne(s.n, 10, 30)), m: borne(a.m, borne(s.m, 0, 1e6), 1e6), re: (a.re != null ? a.re : s.re) !== false }, B: { n: Math.round(borne(b.n, 10, 30)), m: borne(b.m, 0, 1e6), re: b.re === true }, tax: borne(s.tax, 0, 60) };
}
const pourSim = L => L.map(r => ({ w: r.pct, y: r.y || 0, p1: r.h.p1, p2: r.h.p2, g: r.h.g }));

/* ---------- rendu ---------- */
const logo = (c, nom) => c && c.logo ? `<img class="clu-logo" src="${esc(c.logo)}" alt="" loading="lazy">` : '<span class="clu-logo clu-ini" aria-hidden="true">' + esc(String(nom).slice(0, 1)) + '</span>';
function haut(T, L){
  const muets = L.filter(r => !r.c || !r.d), attend = !!enCours && !lu;
  return `<section class="ck-card gold"><h2>Elles me versent</h2><p class="dv-big">${attend ? '…' : eur(T.an / 12)} <small>par mois</small></p><p class="dv-s">${attend ? 'Lecture des dividendes…' : eur(T.an) + ' par an, avant impôts'}</p></section>
    <section class="ck-card"><h2>Rendement moyen</h2><p class="dv-big">${pc(T.y)}</p><p class="dv-s">${isNum(T.g5) ? `Dividende ${T.g5 < 0 ? 'en baisse' : 'en hausse'} de ${pc(Math.abs(T.g5))} par an sur 5 ans` : 'Hausse du dividende inconnue'}</p></section>
    ${muets.length && !enCours ? `<p class="ck-note dv-w">Comptée${muets.length > 1 ? 's' : ''} à zéro : ${muets.map(r => esc(r.nom) + (r.c ? ' (ne verse pas de dividende)' : ' (chiffres introuvables)')).join(', ')}.</p>` : ''}`;
}
function jauge(T){
  const p = Math.round(T.part * 10) / 10, reste = Math.round((100 - p) * 10) / 10, juste = reste === 0;
  return `<div class="dv-j${p > 100 ? ' trop' : ''}"><i style="width:${Math.min(100, p)}%"></i></div>
    <div class="dv-jt"><span>${juste ? 'Tout est réparti' : reste > 0 ? `Il reste <b>${pc(reste)}</b> à répartir, soit ${eur((S().totalCapital || 0) * reste / 100)}` : `<b class="r">Tu dépasses de ${pc(-reste)}</b>`}</span>
    <span class="dv-g">${!juste && p > 0 ? '<button type="button" class="pn-b" data-dv="cent">Ramener à 100 %</button>' : ''}<button type="button" class="pn-b" data-dv="egal">Parts égales</button></span></div>`;
}
const sommes = r => `<b>${isNum(r.an) ? eur(r.an) + ' par an' : '—'}</b><small>${eur(r.mt)} placés</small>`;
function ligne(r){
  const V = r.d && CLASSEMENT_UNIVERS.VERD[r.d.v], n = esc(r.nom);
  const sous = r.d ? `${pc(r.y)} de rendement <span class="cl-v ${r.d.v}" title="${esc(V[1])}">${V[0]}</span>` : r.c ? 'Ne verse pas de dividende' : enCours ? 'Lecture…' : 'Chiffres introuvables';
  return `<div class="dv-l" data-nom="${n}"><button type="button" class="dv-co" data-dv="fiche"${r.sym ? '' : ' disabled'} title="Ouvrir la fiche">${logo(r.c, r.nom)}<span><b>${n}</b><small>${sous}</small>${r.d && r.d.alerte ? `<small class="o">${esc(r.d.alerte)}</small>` : ''}</span></button>
    <input type="range" min="0" max="100" step="1" value="${r.pct}" data-dvp="r" aria-label="Part de ${n}"><label class="dv-p"><input type="number" min="0" max="100" step="0.1" value="${r.pct}" data-dvp="n" aria-label="Part de ${n} en pourcentage"> %</label>
    <span class="dv-m">${sommes(r)}</span><button type="button" class="dv-x" data-dv="retirer" aria-label="Retirer ${n}">✕</button></div>`;
}
const ans = n => n + ' an' + (n > 1 ? 's' : '');
function periode(k, titre, o){
  const f = o[k], b = (v, l) => `<button type="button" data-dv="re" data-k="${k}" data-n="${v}" aria-pressed="${f.re === (v === '1')}">${l}</button>`;
  return `<div class="dv-ph ${f.re ? 'ra' : 've'}"><h3>${titre}</h3><label class="dv-f">Pendant <input type="number" min="0" max="30" step="1" data-dvs="${k}.n" value="${f.n}" placeholder="0"> ans</label>
    <label class="dv-f">J’ajoute <input type="number" min="0" step="50" data-dvs="${k}.m" value="${f.m || ''}" placeholder="0"> € par mois</label>
    <div class="ck-seg" role="group" aria-label="Dividendes, ${titre}">${b('1', 'Je réinvestis les dividendes')}${b('0', 'Je les prends pour moi')}</div></div>`;
}
function resultat(T, L){
  const o = reglages(), N = o.A.n + o.B.n; if (!(T.an > 0)) return '<p class="ck-note">La simulation s’affichera dès qu’une entreprise qui verse un dividende aura une part.</p>';
  if (!N) return '<p class="ck-note">Donne une durée à au moins une des deux périodes.</p>';
  const X = pourSim(L), R = simuler(X, o), f = R[N], un = R[1], mx = Math.max(...R.map(r => r.div)), net = o.tax > 0 ? 'après impôt' : 'avant impôts', gain = f.val - f.mis - f.cr;
  const B0 = o.A.n && o.B.n ? R[o.A.n + 1] : null, but = S().sim.but, G = but > 0 ? objectif(X, o, but * 12) : null;
  const tuile = (t, r, c) => `<div class="${c || ''}"><small>${t}</small><b>${eur(r.div / 12)}</b><span>par mois${r.t > 1 ? `, ${r.div >= un.div ? '+' : '−'}${eur(Math.abs(r.div - un.div) / 12)}` : ''}</span></div>`;
  const pas = N > 30 ? 10 : N > 10 ? 5 : N > 5 ? 2 : 1, col = r => r.re > 0 ? '' : ' class="ve"';
  const sans = L.filter(r => !r.sc && !isNum(r.main.p) && !isNum(r.main.g) && r.pct > 0);
  return `<div class="dv-t">${tuile('La 1re année', un)}${B0 ? tuile(o.B.re === o.A.re ? `Année ${B0.t}` : o.B.re ? `Année ${B0.t}, je me remets à réinvestir` : `Année ${B0.t}, je les prends pour moi`, B0, 'fort') : ''}${N > 1 && (!B0 || B0.t < N) ? tuile('Année ' + N + ', à la fin', f, B0 ? '' : 'fort') : ''}</div>
    ${sans.length ? `<p class="ck-note"><b class="o">${sans.length} entreprise${sans.length > 1 ? 's' : ''} sans scénario</b> : cours et dividende supposés stables (${sans.map(r => esc(r.nom)).join(', ')}). Règle-les dans « Mes scénarios », plus bas.</p>` : ''}
    <div class="dv-lg"><b>Ce que je reçois chaque année</b>${R.some(r => r.re > 0) ? '<span><i></i>réinvesti</span>' : ''}${R.some(r => r.poche > 0) ? '<span><i class="ve"></i>dans ma poche</span>' : ''}<span class="dim">${net}</span></div>
    <div class="dv-b" role="img" aria-label="Dividendes par an, de ${eur(un.div)} la première année à ${eur(f.div)} l’année ${N}">${R.slice(1).map(r => `<span title="Année ${r.t} : ${eur(r.div)} (${eur(r.div / 12)} par mois), ${r.re > 0 ? 'réinvestis' : 'dans ma poche'}"><i${col(r)} style="height:calc((100% - 24px) * ${Math.max(.02, r.div / mx).toFixed(4)})"></i><small>${r.t === 1 || r.t % pas === 0 ? r.t : ''}</small></span>`).join('')}</div>
    <div class="dv-bi"><h3>Au bout de ${ans(N)}</h3>
      <p><span>J’ai mis de ma poche</span><b>${eur(f.mis)}</b></p><p><span>Dividendes réinvestis</span><b>${f.cr > 0 ? '+ ' : ''}${eur(f.cr)}</b></p><p><span>${gain >= 0 ? 'Hausse' : 'Baisse'} des cours</span><b class="${gain >= 0 ? 'g' : 'r'}">${gain >= 0 ? '+ ' : '− '}${eur(Math.abs(gain))}</b></p>
      <p class="tot"><span>Mon portefeuille vaut</span><b>${eur(f.val)}</b></p><p class="tot"><span>Et j’ai touché en plus, dans ma poche</span><b class="g">${eur(f.cp)}</b></p></div>
    ${G ? `<p class="dv-but">${G.annee ? `Tes <b>${eur(but)} par mois</b> arrivent l’année <b>${G.annee}</b>.` : `Tu n’arrives pas à ${eur(but)} par mois en ${ans(N)}.`}${G.mois != null && o.A.n && !(G.annee && G.annee <= o.A.n + 1) ? ` Pour les avoir l’année ${o.A.n + 1}, ajoute <b>${eur(Math.ceil(G.mois))}</b> par mois pendant la première période.` : ''}</p>` : ''}
    <details class="dv-h" data-d="an"${ouvert.an ? ' open' : ''}><summary>Voir année par année</summary><div class="en-scroll dv-an"><table class="en-t"><thead><tr><th scope="col">Année</th><th scope="col">J’ai mis en tout</th><th scope="col">Je reçois</th><th scope="col">Par mois</th><th scope="col">De plus qu’avant</th><th scope="col">Les dividendes</th><th scope="col">Portefeuille</th></tr></thead><tbody>
      ${R.slice(1).map((r, i) => `<tr><th scope="row">${r.t}</th><td>${eur(r.mis)}</td><td><b>${eur(r.div)}</b></td><td>${eur(r.div / 12)}</td><td>${i ? (r.div >= R[i].div ? '+ ' : '− ') + eur(Math.abs(r.div - R[i].div)) : ''}</td><td class="${r.re > 0 ? 'o' : 'g'}">${r.re > 0 ? 'réinvestis' : 'pour moi'}</td><td>${eur(r.val)}</td></tr>`).join('')}</tbody></table></div></details>`;
}
// Les prix derrière la simulation : un tableau, avec deux taux que l'utilisateur peut remplacer.
const finDe = (L, i) => { const o = reglages(), N = o.A.n + o.B.n; if (!N) return '—'; const R = simuler(pourSim(L), o); return `${eur(R[1].par[i])} → <b>${eur(R[N].par[i])}</b>`; };
function scenarios(L){
  const px = (r, v) => isNum(v) ? nf(v, v >= 100 ? 0 : 2) + ' ' + esc(r.c.ccy) : '—';
  const champ = (r, k, l) => `<label class="dv-p"><input type="number" step="0.5" min="-30" max="30" data-dvt="${k}" data-s="${esc(r.sym)}" value="${isNum(r.main[k]) ? r.main[k] : ''}" placeholder="${nf(r.auto[k], 1)}" aria-label="${l}, ${esc(r.nom)}"> %</label>`;
  return `<section class="ck-card"><h2>Mes scénarios</h2><p class="ck-note">Le cours rejoint en 5 ans le prix de ton scénario réaliste, puis monte avec la croissance que tu as choisie. Le dividende suit cette même croissance. Tape un taux pour remplacer celui du scénario ; vide la case pour y revenir.</p>
    <div class="en-scroll"><table class="en-t dv-sc"><thead><tr><th scope="col">Entreprise</th><th scope="col">Cours</th><th scope="col">Prix réaliste dans 5 ans</th><th scope="col">Cours, par an</th><th scope="col">Dividende, par an</th><th scope="col">Me verse, 1re → dernière année</th></tr></thead><tbody>
    ${L.map((r, i) => `<tr><th scope="row"><b>${esc(r.nom)}</b><small class="dim">${r.sc ? esc(r.sc.src) : 'Pas de scénario'}</small></th><td class="nw">${r.c ? px(r, r.c.cours) : '—'}</td><td class="nw">${r.sc ? `<b>${px(r, r.sc.p5)}</b>` : '—'} ${r.sym ? `<button type="button" class="ck-link" data-dv="valo" data-s="${esc(r.sym)}" aria-label="${r.sc ? 'Revoir' : 'Faire'} ma valorisation de ${esc(r.nom)}">${r.sc ? 'Revoir' : 'Faire ma valorisation'}</button>` : ''}</td>
      <td>${r.sym ? champ(r, 'p', 'Hausse du cours par an') : ''}</td><td>${r.sym ? champ(r, 'g', 'Hausse du dividende par an') : ''}</td><td class="nw dv-fin">${finDe(L, i)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
const suggestions = () => !R.q ? '' : R.L.map(x => { const deja = nomDe(x.symbol); return `<button type="button" class="ck-chip" data-dv="choisir" data-s="${esc(x.symbol)}" data-n="${esc(x.name)}"${deja ? ' disabled' : ''}>${esc(x.name)} <small>${esc(x.symbol)}${deja ? ', déjà ajoutée' : ''}</small></button>`; }).join('') + (R.etat ? `<span class="ck-note">${esc(R.etat)}</span>` : '');

let ouvert = { an: true };
function render(){
  const root = $('dividendeRoot'); if (!root || typeof dividendPortfolioStore === 'undefined') return;
  if (typeof deferIfHidden === 'function' && deferIfHidden('dividendeRoot', render)) return;
  const L = lignes(), T = total(L, S().totalCapital || 0), o = reglages(), s = S().sim;
  const tete = `<div class="en-head"><div><h1>Portefeuille dividendes</h1><p class="dim">Choisis tes entreprises, règle leur part, regarde ce qu’elles te versent.</p></div>
      <button type="button" class="pn-b main" data-dv="classement">+ Choisir dans le classement</button></div>
    <div class="dv-r"><input type="search" class="en-search" id="dvQ" value="${esc(R.q)}" placeholder="Ou cherche une entreprise…" aria-label="Chercher une entreprise à ajouter" autocomplete="off"><div class="ck-chips" id="dvHits">${suggestions()}</div></div>
    ${undo ? `<p class="pn-undo" role="status">${esc(undo.t)} <button type="button" class="ck-link" data-dv="undo">↶ Annuler</button></p>` : ''}<div id="dvSave">${msgSave()}</div>
    ${err ? `<p class="ck-note err" role="alert">Chiffres ${lu ? 'non mis à jour' : 'indisponibles'} : ${esc(err)}. <button type="button" class="ck-link" data-dv="relire">Réessayer</button></p>` : ''}`;
  if (!L.length){ root.innerHTML = `<div class="ck-page cl dv">${tete}<section class="ck-card dv-vide"><h2>Aucune entreprise pour l’instant</h2><p>Dans le classement, clique sur « + Ajouter au portefeuille » sous celles qui t’intéressent. Elles arrivent ici, à parts égales.</p></section></div>`; return; }
  root.innerHTML = `<div class="ck-page cl dv">${tete}
    <div class="dv-top"><section class="ck-card"><h2><label for="dvCap">Je place</label></h2><p class="dv-big"><input type="number" id="dvCap" min="0" step="500" value="${S().totalCapital || ''}" placeholder="0"> €</p><p class="dv-s">C’est un essai, tes vrais comptes ne sont pas touchés</p></section><div id="dvHaut">${haut(T, L)}</div></div>
    <section class="ck-card"><h2>${L.length} entreprise${L.length > 1 ? 's' : ''}</h2><div id="dvJauge">${jauge(T)}</div><div class="dv-ls">${L.map(ligne).join('')}</div></section>
    <section class="ck-card"><h2>Ma simulation</h2>
      <div class="dv-phs">${periode('A', '1. D’abord', o)}${periode('B', '2. Ensuite', o)}</div>
      <div class="cl-o dv-bas"><label class="dv-f">Mon objectif <input type="number" min="0" step="50" data-dvs="but" value="${s.but > 0 ? s.but : ''}" placeholder="500"> € par mois</label>
        <label class="dv-f" title="Dans un PEA, 0 % tant que l’argent y reste. Sur un CTO, mets ton taux d’imposition.">Impôt sur les dividendes <input type="number" min="0" max="60" step="1" data-dvs="tax" value="${s.tax > 0 ? s.tax : ''}" placeholder="0"> %</label><span class="dim small">0 % dans un PEA, ton taux sur un CTO</span></div>
      <div id="dvRes">${resultat(T, L)}</div><p class="ck-note small">Une simulation, pas une promesse. Tes scénarios vont jusqu’à 5 ans ; après, leur croissance est simplement prolongée, et la réalité est toujours moins régulière.</p></section>
    ${scenarios(L)}
    <div class="dv-pied"><span class="dim small">TradingView${lu ? ', ' + new Date(lu).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}</span><button type="button" class="ck-link" data-dv="relire">Actualiser</button><button type="button" class="ck-link" data-dv="export">Exporter</button></div></div>`;
}
// Pendant une saisie : seuls les chiffres changent, les champs gardent le curseur.
function peindre(){
  const L = lignes(), T = total(L, S().totalCapital || 0), root = $('dividendeRoot');
  $('dvHaut').innerHTML = haut(T, L); $('dvJauge').innerHTML = jauge(T); $('dvRes').innerHTML = resultat(T, L);
  root.querySelectorAll('.dv-l').forEach((el, i) => { el.querySelector('.dv-m').innerHTML = sommes(L[i]); });
  root.querySelectorAll('.dv-fin').forEach((el, i) => { el.innerHTML = finDe(L, i); });
  clearTimeout(tS); tS = setTimeout(sauver, 400);
}
function sauver(){ clearTimeout(tS); tS = null; enregistrer(); const z = $('dvSave'); if (z) z.innerHTML = msgSave(); }

/* ---------- gestes ---------- */
const lire = el => { const v = parseFloat(String(el.value).replace(',', '.')); return isNum(v) ? v : null; };
document.addEventListener('input', e => {
  const t = e.target; if (!t.closest || !t.closest('#dividendeRoot')) return;
  if (t.id === 'dvQ') return chercher(t.value);
  if (t.id === 'dvCap') S().totalCapital = Math.max(0, lire(t) || 0);
  else if (t.dataset.dvp){
    const l = t.closest('.dv-l'), v = Math.max(0, Math.min(100, lire(t) || 0)); S().positions[l.dataset.nom] = v; S().egal = false;
    l.querySelectorAll('[data-dvp]').forEach(x => { if (x !== t) x.value = v; });
  } else if (t.dataset.dvs){
    const [k, c] = t.dataset.dvs.split('.'), v = lire(t), z = c ? (S().sim[k] = S().sim[k] || {}) : S().sim, cle = c || k; if (v == null && !c) delete z[cle]; else z[cle] = Math.max(0, v || 0);   // durée ou versement vidé = 0
  } else if (t.dataset.dvt){
    const P = S().sim.par = S().sim.par || {}, x = P[t.dataset.s] = P[t.dataset.s] || {}, v = lire(t); if (v == null) delete x[t.dataset.dvt]; else x[t.dataset.dvt] = Math.max(-30, Math.min(30, v));
  } else return;
  undo = null; const u = document.querySelector('#dividendeRoot .pn-undo'); if (u) u.remove();   // annuler effacerait aussi ce réglage
  peindre();
});
window.addEventListener('pagehide', () => { if (tS) sauver(); });
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('dv-h')) ouvert[e.target.dataset.d] = e.target.open; }, true);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-dv]'); if (!b) return;
  const k = b.dataset.dv, l = b.closest('.dv-l'), nom = l && l.dataset.nom;
  if (tS) sauver();
  if (k === 'undo') annuler();
  else if (k === 'voir' || k === 'classement'){ switchPage(k === 'voir' ? 'pageDividende' : 'pageClassement'); window.scrollTo(0, 0); }
  else if (k === 'fiche') CLASSEMENT_UNIVERS.open(symDe(nom));
  else if (k === 'retirer'){ retirer(nom); signaler(); }
  else if (k === 'egal'){ changer(() => { S().egal = true; dividendPartsEgales(); }, 'Parts égales.'); render(); }
  else if (k === 'cent'){ changer(() => { const P = S().positions, N = noms(), t = N.reduce((x, n) => x + P[n], 0); let r = 100; N.forEach(n => { P[n] = Math.round(P[n] / t * 1000) / 10; r -= P[n]; });
    const g = N.reduce((a, n) => P[n] > P[a] ? n : a, N[0]); P[g] = Math.round((P[g] + r) * 10) / 10; }, 'Ramené à 100 %.'); render(); }
  else if (k === 're'){ const z = S().sim[b.dataset.k] = S().sim[b.dataset.k] || {}; z.re = b.dataset.n === '1'; undo = null; enregistrer(); render(); const n = document.querySelector(`#dividendeRoot [data-dv="re"][data-k="${b.dataset.k}"][data-n="${b.dataset.n}"]`); if (n) n.focus({ preventScroll: true }); }
  else if (k === 'valo') CLASSEMENT_UNIVERS.open(b.dataset.s, 'pageValorisation');
  else if (k === 'choisir'){ const s = b.dataset.s, tn = CLASSEMENT_UNIVERS.trackedName(s); R = { q: '', L: [], n: R.n + 1, etat: '' }; ajouter(s, tn || b.dataset.n); signaler(); charger(); }
  else if (k === 'relire') charger(true);
  else if (k === 'export') exportDividendPortfolio();
});
function chercher(q){
  R.q = q.trim(); R.L = []; const n = ++R.n; clearTimeout(tR); R.etat = R.q ? 'Recherche…' : ''; const pose = () => { const h = $('dvHits'); if (h) h.innerHTML = suggestions(); }; pose(); if (!R.q) return;
  tR = setTimeout(async () => {
    try { const r = await fetch('/api/tv/search?q=' + encodeURIComponent(R.q.slice(0, 50)), { cache: 'no-store' }), j = await r.json(); if (n !== R.n) return; if (!j.ok) throw new Error(j.error || 'réponse ' + r.status); R.L = (j.results || []).slice(0, 6); R.etat = R.L.length ? '' : 'Aucune entreprise trouvée.'; }
    catch(e){ if (n !== R.n) return; R.etat = 'Recherche impossible : ' + (e.message || 'serveur injoignable') + '.'; }
    pose();
  }, 300);
}
async function onShow(){ render(); await charger(); if (Date.now() - lu > 2000 && noms().length){ F = await CLASSEMENT_UNIVERS.lireFiches(); render(); } }   // un prix changé entre-temps est repris tout de suite
window.DIVIDENDES = { render, onShow, nomDe, basculer, barre, _calc: { simuler, objectif, total } };
})();
