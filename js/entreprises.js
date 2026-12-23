/* ============================================================
   ENTREPRISES (2026-12-22, maquette « Blocs », voir docs/cockpit.md)
   Une page, quatre vues : Ma liste · Par filière · Graphiques (js/grille-filiere.js) · Comparer. Lecture seule, sauf l'ÉTAT choisi à la main
   (« En analyse » / « Écartée »), gardé avec les étoiles de Wolf Univers (localStorage `wolfUnivers`, clé `etats`).
   Liste = Wolf Univers + mes positions + les fiches de « Prix par secteur ». Prix justes : ceux de l'utilisateur, jamais estimés ici.
   ============================================================ */
(function(){
'use strict';
const PAGE = 'pageEntreprises', K = window.COCKPIT && COCKPIT.kit;
if (!K) return;
const $ = id => document.getElementById(id);
const { esc, isNum, nf, sg, px, logo, tvLogo, etfOf, windOf } = K;
const COLS = ['description', 'close', 'currency', 'Perf.W', 'Perf.Y', 'price_52_week_high', 'logoid', 'base-currency-logoid', 'SMA30|1W', 'SMA30[1]|1W', 'net_debt_fq', 'total_shares_outstanding_fundamental',
  'sector', 'industry', 'earnings_release_next_date', 'total_revenue_cagr_5y', 'operating_margin_ttm', 'ebitda_ttm', 'price_free_cash_flow_ttm', 'price_earnings_ttm', 'dividends_yield', 'return_on_invested_capital_fq', 'market_cap_basic'];
const ETATS = ['En portefeuille', 'Valorisée', 'En analyse', 'Écartée', 'À découvrir'];
const pipe = () => !!(window.PIPELINE && PIPELINE.actif()), etatsL = () => pipe() ? PIPELINE.ETATS : ETATS;   // états du pipeline (js/pipeline.js) dès qu'il est en place
const WL = { dos: 'Dans le dos', face: 'De face', neutre: 'Neutre' };
const ui = { v: 'L', q: '', e: 'Toutes', gold: false, all: false, fam: 0, cmp: null };
const st = { rows: [], at: 0, busy: false, err: null, mpErr: null, etfErr: null };
const pc = v => isNum(v) ? sg(v, 0) + '\u00a0%' : '';
const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* ---------- données ---------- */
async function load(force){
  if (st.busy || (!force && Date.now() - st.at < 5 * 60000)) return;
  st.busy = true; st.err = st.mpErr = st.etfErr = null; render();
  try {
    const [ok] = await Promise.all([UNIVERS_EXPORT.ready(),
      K.loadEtf(force).catch(e => { st.etfErr = e.message; }),
      MP_UI.preload().then(() => { if (!MP_UI._state().D) throw new Error('fichier illisible'); }).catch(e => { st.mpErr = e.message; })]);
    if (!ok) throw new Error('liste Wolf Univers introuvable');
    const s = UNIVERS_UI._state(), syms = [...new Set(s.D.familles.flatMap(f => f.symbols).concat(K.heldAll(), Object.keys((s.fair && s.fair.bySym) || {})))];
    const q = {};
    for (let i = 0; i < syms.length; i += 150) Object.assign(q, await K.scan(syms.slice(i, i + 150), COLS));
    if (!Object.keys(q).length) throw new Error('TradingView ne répond pas');
    st.syms = syms; st.q = q; st.at = st.mpErr || st.etfErr ? 0 : Date.now();
  } catch(e){ st.err = e.message; }
  st.busy = false; render();
}
function build(syms, Q){   // syms et Q : cours lus par js/blocs.js (fiche, portefeuille, marché)
  if (!syms) return [];
  const E0 = UNIVERS_UI.etats(), PI = pipe(), ordre = etatsL(), held = new Set(K.heldAll()), etf = K.etf(), now = Date.now() / 1000 - 43200;
  const back = new Set(((UNIVERS_UI.changes() || { list: [] }).list).filter(x => x.to === 'acheter').map(x => x.sym));
  return syms.map(sym => {
    const q = Q[sym] || {}, i = UNIVERS_UI._info(sym, q), f = i.f, man = E0[sym];
    const vent = etf && q.sector ? K.ventDe(q, sym) : null, gap = vent ? vent.v : null, w = windOf(gap);   // vent du métier, pas du grand secteur
    const etat = PI ? PIPELINE.etat(sym) : held.has(sym) ? ETATS[0] : man === 'analyse' ? ETATS[2] : man === 'ecartee' ? ETATS[3] : f ? ETATS[1] : ETATS[4];
    const k = f && q.currency === 'GBX' && isNum(f.pess) && f.pess * 30 < q.close ? 100 : 1;   // fiche en livres, cours en pence
    const d = q.earnings_release_next_date, res = d > now && d < now + 21 * 86400 ? 'Résultats ' + new Date(d * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : null;
    let sig = ['', ''];
    if (!isNum(q.close)) sig = ['Cours manquant', 'neg'];
    else if (back.has(sym)) sig = ['Repart à la hausse', 'pos'];
    else if (res) sig = [res, ''];
    else if (i.kase === 'acheter') sig = ['Dans ma zone', 'or'];
    else if (i.kase === 'surveiller') sig = ['Baisse encore', ''];
    else if (i.kase === 'trop') sig = ['Trop chère', 'neg'];
    else if (!f) sig = etat === ETATS[4] || etat === 'Univers' ? ['Pas encore regardée', '', true] : ['Prix juste à faire', '', false];
    else sig = ['Rien', ''];
    return { sym, q, nom: UNIVERS_UI.short(i.name), logo: tvLogo(i.logo), f, juste: f ? f.juste : null, ecart: i.ecart, w, gap, vent, etat, man, held: held.has(sym), fam: UNIVERS_UI.famOf(sym), sig,
      pess: f && isNum(f.pess) ? f.pess * k : null, opt: f && isNum(f.opt) ? f.opt * k : null };
  }).sort((a, b) => (a.ecart ?? 9) - (b.ecart ?? 9) || ordre.indexOf(a.etat) - ordre.indexOf(b.etat) || a.nom.localeCompare(b.nom, 'fr'));
}
const isGold = r => isNum(r.ecart) && r.ecart < 0 && r.w === 'dos' && r.etat !== ETATS[3];
const match = r => !ui.q || plain(r.nom + ' ' + r.sym + ' ' + (r.fam || '')).includes(plain(ui.q));

const lib = e => pipe() ? PIPELINE.lib(e) : e;   // nom de l'état à l'écran

/* ---------- morceaux ---------- */
const name = (r, sub) => `<div class="en-co">${logo(r.logo, r.nom, 38)}<div><button type="button" class="en-name" data-open="${esc(r.sym)}">${esc(r.nom)}</button><small>${sub}</small></div></div>`;
const wind = r => r.w ? `<span class="en-w ${r.w}" title="${esc(r.vent.nom)} : ${sg(r.gap)} points face au S&amp;P 500 sur 3 mois">${WL[r.w]}</span><small class="en-wn">${esc(r.vent.nom)}</small>` : '<span class="dim">Non classé</span>';
function gapBar(r){
  if (!isNum(r.ecart)) return '';
  const p = r.ecart * 100, a = Math.min(50, Math.abs(p) * 1.2);
  return `<div class="en-gap"><b>${pc(p)}</b><span aria-hidden="true"><i class="${p < 0 ? 'g' : 'c'}" style="left:${p < 0 ? 50 - a : 50}%;width:${a}%"></i><u></u></span></div>`;
}
function etatCell(r){
  if (pipe()) return PIPELINE.select(r.sym);
  if (r.held) return '<span class="nw">En portefeuille</span>';
  const auto = r.f ? 'Valorisée' : 'À découvrir';
  return `<select class="en-sel" data-etat="${esc(r.sym)}" aria-label="État de ${esc(r.nom)}"><option value="">${auto}</option><option value="analyse"${r.man === 'analyse' ? ' selected' : ''}>En analyse</option><option value="ecartee"${r.man === 'ecartee' ? ' selected' : ''}>Écartée</option></select>`;
}

/* ---------- Ma liste ---------- */
function viewList(){
  const R = st.rows, n = R.filter(isGold).length, cnt = e => e === 'Toutes' ? R.length : R.filter(r => r.etat === e).length;
  return `<button type="button" class="en-gold" data-act="gold" aria-pressed="${ui.gold}"><b>Sous mon prix juste, avec le vent dans le dos</b><span>${ui.gold ? 'Filtre actif, tout revoir' : n ? n + (n > 1 ? ' sociétés, les voir' : ' société, la voir') : 'Aucune en ce moment'}</span></button>
    <section class="ck-card"><div class="en-chips" role="group" aria-label="État">${['Toutes'].concat(etatsL()).map(e => `<button type="button" data-e="${e}" aria-pressed="${ui.e === e}">${lib(e)} <span>${cnt(e)}</span></button>`).join('')}</div><div id="enBody">${listBody()}</div></section>`;
}
function listBody(){
  const L = st.rows.filter(r => match(r) && (ui.e === 'Toutes' || r.etat === ui.e) && (!ui.gold || isGold(r))), cut = ui.all ? L : L.slice(0, 40);
  if (!L.length) return `<p class="ck-note">Aucune société ne passe ce filtre.${ui.q ? ' La recherche tout en haut de l’appli trouve les entreprises hors de ta liste.' : ''}</p>`;
  return `<div class="en-scroll"><table class="en-t en-list"><thead><tr><th scope="col">Entreprise</th><th scope="col">État</th><th scope="col">Cours</th><th scope="col">Prix juste</th><th scope="col" style="width:20%">Écart à mon prix</th><th scope="col">Vent</th><th scope="col">Signal</th></tr></thead><tbody>
    ${cut.map(r => `<tr><th scope="row">${name(r, esc(r.fam || 'Hors Wolf Univers'))}</th><td>${etatCell(r)}</td><td class="nw">${isNum(r.q.close) ? px(r.q.close, r.q.currency) : 'Manquant'}</td>
      <td class="nw">${r.f ? `<b class="or">${px(r.juste, r.q.currency)}</b>` : `<button type="button" class="ck-link" data-valo="${esc(r.sym)}">À faire</button>`}</td><td>${gapBar(r)}</td><td>${wind(r)}</td><td class="${r.sig[1]}">${r.sig[2] ? `<button type="button" class="en-an" data-an="${esc(r.sym)}">Je l’analyse</button>` : r.sig[0]}</td></tr>`).join('')}</tbody></table></div>
    ${cut.length < L.length ? `<button type="button" class="en-more" data-act="all">Afficher les ${L.length - cut.length} autres</button>` : ''}
    <p class="dim small">Trait or : mon prix juste. À gauche, sous mon prix. À droite, au-dessus.</p>`;
}

/* ---------- Par filière ---------- */
function fams(){
  const by = new Map(st.rows.map(r => [r.sym, r]));
  return UNIVERS_UI._state().D.familles.map(f => { const L = f.symbols.map(s => by.get(s)).filter(Boolean), g = L.map(r => r.gap).filter(isNum);
    return { nom: f.court, L, w: g.length ? windOf(g.reduce((a, b) => a + b, 0) / g.length) : null }; });
}
function rangeBar(r, max){
  if (!isNum(r.pess) || !isNum(r.opt) || !isNum(r.q.close)) return '';
  const X = v => Math.max(2, Math.min(98, 50 + (v / r.juste - 1) / max * 48)), a = X(Math.min(r.pess, r.opt)), b = X(Math.max(r.pess, r.opt));
  return `<div class="en-rg" role="img" aria-label="Cours ${pc(r.ecart * 100)} par rapport au prix juste"><i style="left:${a}%;width:${b - a}%"></i><u></u><s style="left:${X(r.q.close)}%"></s></div>`;
}
function viewFam(){
  const F = fams(), x = F[ui.fam] || F[0], V = x.L.filter(r => r.f && match(r)), rest = x.L.filter(r => !r.f && r.etat !== ETATS[3]);
  const max = Math.max(0.3, ...V.flatMap(r => [r.pess, r.opt, r.q.close].filter(isNum).map(v => Math.abs(v / r.juste - 1)))), P = (v, r) => isNum(v) ? px(v, r.q.currency) : '—';
  return `<div class="ck-row"><section class="ck-card en-fl"><h2>${F.length} filières</h2>${F.map((f, i) => `<button type="button" data-fam="${i}" aria-pressed="${f === x}"><i class="${f.w || 'neutre'}"></i><span>${esc(f.nom)}</span><em>${f.L.length}</em></button>`).join('')}
      <p class="dim small">Vert : vent dans le dos. Gris : neutre. Corail : vent de face.</p></section>
    <section class="ck-card en-fr"><div class="en-ft"><h2>${esc(x.nom)}</h2>${x.w ? `<span class="en-w ${x.w}">${K.WIND[x.w]}</span>` : ''}</div>
      ${V.length ? `<div class="en-scroll"><table class="en-t" style="min-width:640px"><thead><tr><th scope="col">Entreprise</th><th scope="col">Pessimiste</th><th scope="col">Prix juste</th><th scope="col">Optimiste</th><th scope="col">Cours</th><th scope="col" style="width:24%">Où est le cours</th></tr></thead><tbody>
        ${V.map(r => `<tr><th scope="row">${name(r, isNum(r.pess) && isNum(r.opt) && r.pess > r.opt ? '<span class="neg">Scénarios inversés, à vérifier</span>' : lib(r.etat))}</th><td class="nw">${P(r.pess, r)}</td><td class="nw"><b class="or">${P(r.juste, r)}</b></td><td class="nw">${P(r.opt, r)}</td><td class="nw">${P(r.q.close, r)}</td><td>${rangeBar(r, max)}</td></tr>`).join('')}</tbody></table></div>
        <p class="dim small">Trait or : prix juste. Point blanc : cours. Barre grise : du pessimiste à l’optimiste.</p>` : `<p class="ck-note">Aucun prix juste ${ui.q ? 'ne correspond à ta recherche ' : ''}dans cette filière.</p>`}
      ${rest.length ? `<div class="en-next"><div><b>${rest.length} société${rest.length > 1 ? 's' : ''} sans prix juste</b><div class="en-logos">${rest.slice(0, 14).map(r => `<button type="button" data-open="${esc(r.sym)}" title="${esc(r.nom)}" aria-label="${esc(r.nom)}">${logo(r.logo, r.nom, 34)}</button>`).join('')}</div></div><button type="button" class="en-line" data-valo="${esc(rest[0].sym)}">Valoriser ${esc(rest[0].nom)}</button></div>` : ''}
    </section></div>`;
}

/* ---------- Comparer ---------- */
const up = (v, c) => isNum(v) && isNum(c) && c > 0 ? (v / c - 1) * 100 : null;
const LINES = [['Écart à mon prix juste', r => isNum(r.ecart) ? r.ecart * 100 : null, pc, -1], ['Si mon scénario pessimiste arrive', r => up(r.pess, r.q.close), pc, 1], ['Si mon scénario réaliste arrive', r => up(r.juste, r.q.close), pc, 1],
  ['Si mon scénario optimiste arrive', r => up(r.opt, r.q.close), pc, 1], ['Croissance des ventes par an, sur 5 ans', r => r.q.total_revenue_cagr_5y, v => sg(v) + '\u00a0%', 1], ['Marge opérationnelle', r => r.q.operating_margin_ttm, v => nf(v, 1) + '\u00a0%', 1],
  ['Dette nette, en années d’EBITDA', r => isNum(r.q.net_debt_fq) && r.q.ebitda_ttm > 0 ? r.q.net_debt_fq / r.q.ebitda_ttm : null, v => v <= 0 ? 'Aucune' : nf(v, 1), -1], ['Cours sur un an', r => r.q['Perf.Y'], pc, 1]];
const MORE = [['P/FCF', r => r.q.price_free_cash_flow_ttm > 0 ? r.q.price_free_cash_flow_ttm : null, v => nf(v, 1) + 'x', -1], ['PER', r => r.q.price_earnings_ttm > 0 ? r.q.price_earnings_ttm : null, v => nf(v, 1) + 'x', -1],
  ['Rendement du dividende', r => r.q.dividends_yield, v => nf(v, 1) + '\u00a0%', 1], ['ROIC', r => r.q.return_on_invested_capital_fq, v => nf(v, 1) + '\u00a0%', 1]];
function best(C, get, dir){ const v = C.map(get), ok = v.filter(isNum); if (ok.length < 2) return null; const b = dir > 0 ? Math.max(...ok) : Math.min(...ok); return ok.every(x => x === b) ? null : b; }
function phrase(C){
  const V = C.filter(r => isNum(r.ecart)).sort((a, b) => a.ecart - b.ecart), g = r => r.q.total_revenue_cagr_5y, G = C.filter(r => isNum(g(r))).sort((a, b) => g(b) - g(a)), out = [];
  if (V.length) out.push(V[0].ecart < 0 ? `${V[0].nom} est la plus loin sous ton prix juste (${pc(V[0].ecart * 100)}).` : 'Aucune n’est sous ton prix juste.');
  else out.push('Aucune n’a encore de prix juste : commence par les valoriser.');
  if (G.length > 1 && sg(g(G[0])) !== sg(g(G[1]))){ const t = G[0]; out.push(t === V[0] ? 'C’est aussi celle dont les ventes grandissent le plus vite.' : `Les ventes de ${t.nom} grandissent le plus vite${!isNum(t.ecart) ? ', mais elle n’a pas encore de prix juste' : t.ecart > 0 ? ', mais son cours est au-dessus de ton prix juste' : ''}.`); }
  return out.join(' ');
}
function viewCmp(){
  if (!ui.cmp) ui.cmp = st.rows.filter(r => r.f && r.etat !== ETATS[3]).slice(0, 3).map(r => r.sym);
  const C = ui.cmp.map(s => st.rows.find(r => r.sym === s)).filter(Boolean), opts = st.rows.filter(r => !ui.cmp.includes(r.sym)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  return `<section class="ck-card"><div class="ck-top"><h2 class="en-h">Laquelle choisir\u00a0?</h2><div class="bl-acts"><select class="en-sel big" data-fill aria-label="Comparer une filière"><option value="">Comparer une filière</option>${UNIVERS_UI._state().D.familles.map((f, i) => `<option value="${i}">${esc(f.court)}</option>`).join('')}</select>${C.length < 6 ? `<select class="en-sel big" data-add aria-label="Ajouter une société"><option value="">Ajouter une société</option>${opts.map(r => `<option value="${esc(r.sym)}">${esc(r.nom)}</option>`).join('')}</select>` : '<span class="dim">6 sociétés au plus</span>'}</div></div>
    ${C.length ? `<div class="en-scroll"><table class="en-t en-cmpt" style="min-width:${220 + C.length * 120}px"><thead><tr><td></td>${C.map(r => `<th scope="col"><div class="en-co">${logo(r.logo, r.nom, 38)}<div><button type="button" class="en-name" data-open="${esc(r.sym)}">${esc(r.nom)}</button><button type="button" class="en-rm" data-rm="${esc(r.sym)}" aria-label="Retirer ${esc(r.nom)}">Retirer</button></div></div></th>`).join('')}</tr></thead><tbody>
      ${LINES.concat(ui.more ? MORE : []).map(([l, get, fmt, dir]) => { const b = best(C, get, dir); return `<tr><th scope="row" class="lab">${l}</th>${C.map(r => { const v = get(r); return `<td class="${b != null && isNum(v) && fmt(v) === fmt(b) ? 'pos b' : ''}">${isNum(v) ? fmt(v) : '<span class="dim">—</span>'}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>
      <button type="button" class="en-more" data-act="more">${ui.more ? 'Moins de critères' : 'Plus de critères : P/FCF, PER, dividende, ROIC'}</button>
      <p class="dim small">En vert : la meilleure sur chaque ligne. Tiret : chiffre absent chez TradingView, ou prix juste à faire.</p>` : '<p class="ck-note">Ajoute deux ou trois sociétés pour les comparer.</p>'}</section>
    ${C.length > 1 ? `<section class="ck-card gold"><h2>En une phrase</h2><p style="margin:0">${esc(phrase(C))}</p></section>` : ''}${C.length ? '<section class="ck-card" id="enCourbes"></section>' : ''}`;
}

/* ---------- page ---------- */
function render(){
  const el = $(PAGE); if (!el || !el.classList.contains('active')) return;
  let body;
  try {
    st.rows = build(st.syms, st.q); const D = st.syms && UNIVERS_UI._state().D;
    body = st.rows.length ? (ui.v === 'L' ? viewList() : ui.v === 'F' ? viewFam() : ui.v === 'G' ? '<div id="enGrille"></div>' : viewCmp()) : st.err ? '' : '<section class="ck-card"><p class="ck-note" role="status">Chargement de tes entreprises et de leurs cours…</p></section>';
    const warn = [st.err && 'Entreprises non mises à jour : ' + st.err, st.mpErr && 'Portefeuille illisible, l’état « En portefeuille » peut manquer : ' + st.mpErr, st.etfErr && 'Vent des secteurs indisponible : ' + st.etfErr].filter(Boolean);
    el.innerHTML = `<div class="ck-page"><header class="en-head"><div><h1>Entreprises</h1><p class="dim">${D && st.rows.length ? (() => { const u = new Set(D.familles.flatMap(f => f.symbols)), a = st.rows.filter(r => u.has(r.sym)).length, x = st.rows.filter(r => !u.has(r.sym) && r.f).length, y = st.rows.length - a - x; return `${st.rows.length} valeurs : ${a} de Wolf Univers${x ? `, ${x} ajoutée${x > 1 ? 's' : ''} parce que j’ai déjà un prix juste` : ''}${y ? `, ${y} parce qu’elle${y > 1 ? 's sont' : ' est'} en portefeuille` : ''}`; })() : 'Wolf Univers, mes positions et mes prix'}${st.busy && st.rows.length ? ', mise à jour…' : ''}</p></div>
        ${ui.v === 'C' || ui.v === 'G' ? '' : `<input type="search" id="enSearch" class="en-search" placeholder="Filtrer ma liste" aria-label="Filtrer ma liste" value="${esc(ui.q)}">`}</header>
      <div class="en-tabs"><div role="group" aria-label="Vue">${[['L', 'Ma liste'], ['F', 'Par filière'], ['G', 'Graphiques'], ['C', 'Comparer']].map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${ui.v === k}">${l}</button>`).join('')}</div>
        <div class="en-tools">${[['pagePrix', 'Saisir mes prix'], ['pageComparaison', 'Graphiques comparés'], ['pageAtelier', 'Atelier']].map(([p, l]) => `<button type="button" class="ck-link" data-page="${p}">${l}</button>`).join('')}</div></div>
      ${warn.map(w => `<p class="ck-note err">${esc(w)}. <button type="button" class="ck-link" data-act="again">Réessayer</button></p>`).join('')}${body}
      ${K.persoOpen() || !st.rows.length ? '' : '<p class="dim small" style="margin:0">PEA et CTO verrouillés : seules les positions du Wolf Portfolio sont marquées « En portefeuille ».</p>'}</div>`;
    if (ui.v === 'G' && $('enGrille')){ if (window.GRILLE) GRILLE.monter($('enGrille'), fams(), ui.fam, i => { ui.fam = i; }); else $('enGrille').innerHTML = '<p class="ck-note err">Les graphiques n’ont pas pu être chargés. Recharge la page.</p>'; }
    if (ui.v === 'C' && window.BLOCS) BLOCS.courbes($('enCourbes'), (ui.cmp || []).map(row).filter(Boolean));
  } catch(e){ console.error('Entreprises', e); el.innerHTML = `<div class="ck-page"><p class="ck-note err">La page n’a pas pu s’afficher (${esc(e.message)}).</p></div>`; }
}
function onShow(){ render(); load(false); }
const row = s => st.rows.find(r => r.sym === s);
function init(){
  const el = $(PAGE); if (!el) return;
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.an){ UNIVERS_UI.setEtat(d.an, 'analyse'); K.openCompany(d.an, 'pageAnalyse', row(d.an) && row(d.an).nom); return; }
    if (d.open || d.valo){ const s = d.open || d.valo; K.openCompany(s, d.valo ? 'pageValorisation' : 'pageAnalyse', row(s) && row(s).nom); return; }
    if (d.page){ K.go(d.page); return; }
    if (d.act === 'again'){ load(true); return; }
    if (d.v){ ui.v = d.v; } else if (d.e){ ui.e = d.e; ui.all = false; } else if (d.fam){ ui.fam = +d.fam; } else if (d.rm){ ui.cmp = ui.cmp.filter(s => s !== d.rm); }
    else if (d.act === 'gold'){ ui.gold = !ui.gold; ui.e = 'Toutes'; } else if (d.act === 'all') ui.all = true; else if (d.act === 'more') ui.more = !ui.more; else return;
    render();
    const again = d.v ? `[data-v="${d.v}"]` : d.e ? `[data-e="${d.e}"]` : d.fam ? `[data-fam="${d.fam}"]` : d.act === 'gold' ? '[data-act="gold"]' : null;   // garde le clavier au même endroit
    if (again && el.querySelector(again)) el.querySelector(again).focus({ preventScroll: true });
  });
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.etat){ UNIVERS_UI.setEtat(t.dataset.etat, t.value || null); render(); }
    else if (t.dataset.fill != null && t.value !== ''){ ui.cmp = UNIVERS_UI._state().D.familles[+t.value].symbols.map(row).filter(r => r && r.etat !== ETATS[3]).sort((a, b) => (a.ecart ?? 9) - (b.ecart ?? 9) || (b.held ? 1 : 0) - (a.held ? 1 : 0)).slice(0, 6).map(r => r.sym); render(); }
    else if (t.dataset.add != null && t.value){ ui.cmp.push(t.value); render(); }
  });
  el.addEventListener('input', e => { if (e.target.id !== 'enSearch') return; ui.q = e.target.value;
    if (ui.v === 'L'){ $('enBody').innerHTML = listBody(); return; }
    const p = e.target.selectionStart; render(); const i = $('enSearch'); if (i){ i.focus(); i.setSelectionRange(p, p); } });
}
window.addEventListener('wolf:pipeline', render);
init();
window.ENTREPRISES_UI = { COLS, rows: build, gapBar, wind, isGold, onShow, _st: st, _ui: ui };
})();
