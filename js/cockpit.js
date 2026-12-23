/* ============================================================
   COCKPIT (2026-12-22, maquettes https://claude.ai/artifact/215DxVStBZNbx8pHuTbQdJ, style 2 « Blocs »)
   1) MENU À GAUCHE : deux cockpits « Investir » et « YouTube », plus la Réserve (pages peu utilisées, rien de supprimé).
      Les boutons portent data-page : chaque onglet garde son propre chargement (clic délégué sur [data-page]).
   2) PAGE ACCUEIL (#pageAccueil) : portefeuille, vent des secteurs, 3 entreprises à regarder, fonds sectoriels, résultats à venir.
   Rien n'est écrit dans les données : la page lit Mes portefeuilles (MP_UI / MP_ENGINE), Wolf Univers (UNIVERS_UI) et le
   scanner public TradingView. PEA + CTO n'apparaissent QUE si l'utilisateur les a déverrouillés ; sinon Wolf Portfolio.
   VENT = écart sur 3 mois entre le fonds sectoriel américain du secteur et le S&P 500 (SPY) : plus de 1 point = dans le dos,
   moins de −1 = de face. C'est un repère : il ne change jamais le prix juste.
   ============================================================ */
(function(){
'use strict';
const PAGE = 'pageAccueil';
const LS_MENU = 'wolfMenuReplie', LS_RESERVE = 'wolfMenuReserve';   // simples réglages d'affichage
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const isNum = v => typeof v === 'number' && isFinite(v);
const nf = (v, d) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const sg = (v, d = 1) => { if (!isNum(v)) return '—'; const r = Math.round(v * 10 ** d) / 10 ** d; return (r > 0 ? '+' : r < 0 ? '−' : '') + nf(Math.abs(r), d); };
const CUR = { EUR: '€', USD: '$', GBP: '£', GBX: 'p', JPY: '¥', HKD: 'HK$', SEK: 'kr', NOK: 'kr', DKK: 'kr', CAD: 'C$', AUD: 'A$' };
const px = (v, c) => nf(v, v >= 1000 ? 0 : 2) + '\u00a0' + (CUR[c] || c || '');
const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch(e){ return d; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };

/* ======================= MENU ======================= */
const IC = {
  graphique: 'M7 4v3M7 15v4M5 7h4v8H5zM16 5v4M16 16v3M14 9h4v7h-4z',
  accueil: 'M4 11.5 12 5l8 6.5V20H4zM10 20v-5h4v5', entreprises: 'M4 20V9h6v11M10 20V4h10v16M13.5 8h3M13.5 12h3M13.5 16h3M4 20h16',
  portefeuille: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', marche: 'M4 18l5-6 4 3 7-9M15 6h5v5', studio: 'M4 7h11v10H4zM15 11l5-3v8l-5-3',
  video: 'M4 5h16v14H4zM10 9v6l5-3z', live: 'M9 5h6v9H9zM6 12a6 6 0 0 0 12 0M12 18v3', publications: 'M5 5h14v14H5zM8 15l3-4 2 2 3-4', tier: 'M5 6h14M5 12h10M5 18h6', reserve: 'M4 6h16v4H4zM5.5 10v9h13v-9M10 13.5h4',
  pubs: 'M4 10v4h4l8 4V6l-8 4zM19 9.5a4 4 0 0 1 0 5', prix: 'M4 12V4h8l8 8-8 8zM8 8h.01', univers: 'M4 4h9v9H4zM15 4h5v5h-5zM15 11h5v9h-5zM4 15h9v5H4z', theses: 'M6 4h9l4 4v12H6zM9 12h7M9 16h5', classement: 'M4 20v-7h5v7M9.5 20V5h5v15M15 20v-9h5v9' };
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const COCKPITS = {
  investir: [
    { page: PAGE, label: 'Accueil', ic: 'accueil', pages: [PAGE] },
    { page: 'pageEntreprises', label: 'Entreprises', ic: 'entreprises', pages: ['pageEntreprises', 'pageComparaison', 'pageAtelier', 'pageSecteur', 'pageWatchlist', 'pageTvListes'] },
    { page: 'pageGraphique', label: 'Graphique', ic: 'graphique', sub: true, pages: ['pageGraphique'] },
    { page: 'pagePrix', label: 'Prix par secteur', ic: 'prix', sub: true, pages: ['pagePrix'] },
    { page: 'pageUnivers', label: 'Wolf Univers', ic: 'univers', sub: true, pages: ['pageUnivers'] },
    { page: 'pageClassement', label: 'Classement', ic: 'classement', sub: true, pages: ['pageClassement'] },
    { page: 'pageMesPortefeuilles', label: 'Portefeuille', ic: 'portefeuille', pages: ['pageMesPortefeuilles', 'pageDividende', 'pagePortefeuilleIA', 'pageConstruction', 'pagePortfolio', 'pagePerso'] },
    { page: 'pageTheses', label: 'Mes thèses', ic: 'theses', sub: true, pages: ['pageTheses'] },
    { page: 'pageMacroSecteur', label: 'Marché', ic: 'marche', pages: ['pageMacroSecteur', 'pageMacroCredit', 'pageMacroEco', 'pageMacroCycleRead', 'pageMacroTaux'] } ],
  youtube: [
    { page: 'pageYoutube', label: 'Planning', ic: 'accueil', pages: ['pageYoutube'] },
    { page: 'pageVideo', label: 'Ma vidéo', ic: 'video', pages: ['pageVideo'] },
    { page: 'pagePubs', label: 'Mes pubs', ic: 'pubs', pages: ['pagePubs'] },
    { page: 'pageStudio', label: 'Studio', ic: 'studio', pages: ['pageStudio'] },
    { page: 'pagePublications', label: 'Publications', ic: 'publications', pages: ['pagePublications'] },
    { page: 'pageTierList', label: 'Tier List', ic: 'tier', pages: ['pageTierList'] } ] };
const FICHE = ['pageAnalyse', 'pageValorisation', 'pageDocuments', 'pageRevenus', 'pageTableauBord'];
const RESERVE = [['pageLive', 'Le Live'], ['pageFiltres', 'Filtres'], ['pageRevue', 'Revue de la semaine'], ['pageWolfLabo', 'Wolf Labo'], ['pagePdfEditor', 'Éditeur PDF'],
  ['pageIdees', 'Idées'], ['pageAlertes', 'Alertes'], ['pageCerveau', 'Cerveau numérique']];
let mode = 'investir', page = PAGE, company = null, reserve = get(LS_RESERVE, '0') === '1';

function companyBtn(){
  if (!company) return '';
  const nom = typeof fmpDisplayName === 'function' ? fmpDisplayName(company) : company;
  let u = null; try { u = companyLogoUrl(company); } catch(e){}
  return `<button type="button" class="ck-item ck-sub${FICHE.includes(page) ? ' on' : ''}" data-page="pageAnalyse" title="Fiche de ${esc(nom)}">${logo(u, nom, 24)}<span>${esc(nom)}</span></button>`;
}
function renderMenu(){
  const n = $('ckNav'); if (!n) return;
  const items = COCKPITS[mode].map(x => `<button type="button" class="ck-item${x.sub ? ' ck-sub' : ''}${x.pages.includes(page) ? ' on' : ''}"${x.pages.includes(page) ? ' aria-current="page"' : ''} data-page="${x.page}" title="${x.label}">${ic(x.ic)}<span>${x.label}</span></button>`
    + (x.label === 'Entreprises' ? companyBtn() : '')).join('');
  n.innerHTML = `<div class="ck-brand"><img src="data/wolf-tete.png" alt=""><b>Wolf Analysis</b></div>
    <div class="ck-switch" role="group" aria-label="Cockpit">${[['investir', 'Investir'], ['youtube', 'YouTube']].map(([k, l]) => `<button type="button" data-ck="${k}" aria-pressed="${mode === k}" title="${l}"><span class="l">${l}</span><span class="s" aria-hidden="true">${l[0]}</span></button>`).join('')}</div>
    <nav aria-label="Menu principal">${items}</nav>
    <div class="ck-foot"><button type="button" class="ck-item dim" data-ck="reserve" aria-expanded="${reserve}" title="Réserve">${ic('reserve')}<span>Réserve</span></button>
      ${reserve ? `<div class="ck-res">${RESERVE.map(([p, l]) => `<button type="button" class="ck-item dim${page === p ? ' on' : ''}" data-page="${p}">${l}</button>`).join('')}</div>` : ''}
      <button type="button" class="ck-item dim" data-ck="plier" title="Replier ou déplier le menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg><span>Replier</span></button></div>`;
}
function setFold(v){ document.body.classList.toggle('ck-plie', v); setTimeout(() => window.dispatchEvent(new Event('resize')), 220); }   // les graphiques reprennent la bonne largeur
function onPage(p){
  page = p;
  if (COCKPITS.youtube.some(x => x.pages.includes(p))) mode = 'youtube';
  else if (COCKPITS.investir.some(x => x.pages.includes(p)) || FICHE.includes(p)) mode = 'investir';
  if (RESERVE.some(x => x[0] === p)) reserve = true;
  document.body.classList.toggle('ck-home', p === PAGE);
  renderMenu();
  if (p === PAGE) onShow();
  if (p === 'pageEntreprises' && window.ENTREPRISES_UI) ENTREPRISES_UI.onShow();
  if (p === 'pageGraphique' && window.GRAPHIQUE_UI) GRAPHIQUE_UI.onShow();
  if (p === 'pageMacroTaux' && window.TAUX_UI) TAUX_UI.onShow();
  if (p === 'pageVideo' && window.VIDEO_UI) VIDEO_UI.onShow();
  if (p === 'pagePubs' && window.PUBS) PUBS.onShow();
  if (p === 'pageDividende' && window.DIVIDENDES) DIVIDENDES.onShow();
  if (p === 'pageTheses' && window.THESES_UI) THESES_UI.onShow();
  if (window.BLOCS) BLOCS.onPage(p);
}
function onCompany(nom){ company = nom; renderMenu(); if (window.BLOCS) BLOCS.fiche(nom); }
function wireMenu(){
  const n = $('ckNav'); if (!n) return;
  n.addEventListener('click', e => {
    const c = e.target.closest('[data-ck]');
    if (c){
      const k = c.dataset.ck;
      if (k === 'reserve'){ if (document.body.classList.contains('ck-plie')){ setFold(false); put(LS_MENU, '0'); reserve = true; } else reserve = !reserve; put(LS_RESERVE, reserve ? '1' : '0'); renderMenu(); }
      else if (k === 'plier'){ const v = !document.body.classList.contains('ck-plie'); setFold(v); put(LS_MENU, v ? '1' : '0'); }
      else { const b = COCKPITS[k][0]; go(b.page); }
      return;
    }
    const b = e.target.closest('[data-page]');
    if (b){ switchPage(b.dataset.page); window.scrollTo(0, 0); }
  });
  setFold(get(LS_MENU, window.innerWidth < 1100 ? '1' : '0') === '1');
  renderMenu();
}
// Ouvre un onglet comme un clic du menu : le chargement propre à chaque onglet est déclenché par un clic sur [data-page].
function go(p){ const b = document.createElement('button'); b.dataset.page = p; b.hidden = true; $('ckNav').appendChild(b); b.click(); b.remove(); }

/* ======================= LOGOS ======================= */
function logo(url, nom, size){
  const ini = `<span class="ck-logo ini" style="--s:${size}px" aria-hidden="true">${esc(String(nom || '?').charAt(0).toUpperCase())}</span>`;
  return url ? `<img class="ck-logo" style="--s:${size}px" src="${esc(url)}" alt="" decoding="async" loading="lazy" data-ini="${esc(String(nom || '?').charAt(0).toUpperCase())}">` : ini;
}
document.addEventListener('error', e => { const t = e.target; if (t && t.classList && t.classList.contains('ck-logo') && t.dataset.ini){
  if (!t.dataset.re){ t.dataset.re = '1'; const u = t.src; setTimeout(() => { t.src = u + (u.includes('?') ? '&' : '?') + 'r=1'; }, 700); return; }   // échec passager : un 2e essai avant la lettre
  const s = document.createElement('span'); s.className = 'ck-logo ini'; s.style.cssText = t.style.cssText; s.textContent = t.dataset.ini; t.replaceWith(s); } }, true);
const tvLogo = id => id ? 'https://s3-symbol-logo.tradingview.com/' + id + '--big.svg' : null;

/* ======================= VENT DES SECTEURS ======================= */
const ETF = { XLK: 'Technologie', XLV: 'Santé', XLP: 'Conso. de base', XLY: 'Conso. et loisirs', XLF: 'Finance', XLI: 'Industrie', XLE: 'Énergie', XLB: 'Matériaux', XLU: 'Services publics', XLRE: 'Immobilier', XLC: 'Communication' };
const SECT = { 'Commercial Services': 'XLI', 'Communications': 'XLC', 'Consumer Durables': 'XLY', 'Consumer Non-Durables': 'XLP', 'Consumer Services': 'XLY', 'Distribution Services': 'XLI',
  'Electronic Technology': 'XLK', 'Energy Minerals': 'XLE', 'Finance': 'XLF', 'Health Services': 'XLV', 'Health Technology': 'XLV', 'Industrial Services': 'XLI', 'Non-Energy Minerals': 'XLB',
  'Process Industries': 'XLB', 'Producer Manufacturing': 'XLI', 'Retail Trade': 'XLY', 'Technology Services': 'XLK', 'Transportation': 'XLI', 'Utilities': 'XLU' };
const INDU = [[/financial publishing/i, 'XLF'], [/aerospace|defense/i, 'XLI'], [/real estate/i, 'XLRE'], [/oil|gas (?!dist)|pipeline|drilling/i, 'XLE'], [/apparel|footwear/i, 'XLY'], [/broadcast|cable|movies|publishing|media|advertising/i, 'XLC'],
  [/food (retail|distributors)|drugstore|agricultural/i, 'XLP'], [/medical distributors/i, 'XLV'], [/auto parts/i, 'XLY']];
function etfOf(sector, industry){ const r = INDU.find(x => x[0].test(industry || '')); return r ? r[1] : SECT[sector] || null; }
// Sous-secteurs (2026-12-22) : un secteur mélange des métiers qui vont en sens contraire (logiciels et puces). Le vent d'une entreprise
// se lit d'abord sur le fonds de son métier ; sans fonds adapté, on garde le grand secteur. t = symbole TradingView, s = grand secteur.
const SUB = { SMH: ['NASDAQ:SMH', 'Semi-conducteurs', 'XLK'], IGV: ['CBOE:IGV', 'Logiciels', 'XLK'], CIBR: ['NASDAQ:CIBR', 'Cybersécurité', 'XLK'],
  KBE: ['AMEX:KBE', 'Banques', 'XLF'], KIE: ['AMEX:KIE', 'Assurance', 'XLF'], IAI: ['AMEX:IAI', 'Bourses et courtiers', 'XLF'], IPAY: ['AMEX:IPAY', 'Paiements', 'XLF'],
  IBB: ['NASDAQ:IBB', 'Biotechs', 'XLV'], IHI: ['AMEX:IHI', 'Matériel médical', 'XLV'], PPH: ['NASDAQ:PPH', 'Pharmacie', 'XLV'],
  ITA: ['CBOE:ITA', 'Aéronautique et défense', 'XLI'], GRID: ['NASDAQ:GRID', 'Réseaux électriques', 'XLI'], PAVE: ['CBOE:PAVE', 'Construction', 'XLI'], EVX: ['AMEX:EVX', 'Déchets', 'XLI'], IYT: ['CBOE:IYT', 'Transport', 'XLI'],
  GDX: ['AMEX:GDX', 'Mines d’or', 'XLB'], XME: ['AMEX:XME', 'Métaux et mines', 'XLB'], PHO: ['NASDAQ:PHO', 'Eau', 'XLU'],
  XRT: ['AMEX:XRT', 'Magasins', 'XLY'], PEJ: ['AMEX:PEJ', 'Restaurants et loisirs', 'XLY'], PBJ: ['AMEX:PBJ', 'Alimentation et boissons', 'XLP'] };
const SUBI = [[/packaged software|information technology services|internet software|data processing/i, 'IGV'], [/^semiconductors/i, 'SMH'], [/banks$/i, 'KBE'], [/insurance/i, 'KIE'], [/investment banks|brokers/i, 'IAI'],
  [/biotechnology/i, 'IBB'], [/medical specialties/i, 'IHI'], [/pharmaceuticals/i, 'PPH'], [/aerospace/i, 'ITA'], [/electrical products/i, 'GRID'], [/engineering & construction/i, 'PAVE'], [/environmental services/i, 'EVX'],
  [/railroads|trucking|air freight|airlines|marine shipping|other transportation/i, 'IYT'], [/precious metals/i, 'GDX'], [/other metals|steel|aluminum/i, 'XME'], [/water utilities/i, 'PHO'],
  [/restaurants|casinos|hotels|recreational/i, 'PEJ'], [/department stores|specialty stores|discount stores|apparel\/footwear retail/i, 'XRT'], [/^food: |beverages/i, 'PBJ']];
const CYBER = /palo alto|crowdstrike|zscaler|fortinet|check point|cloudflare|sentinelone|okta|cyberark|rapid7|tenable|qualys/i;
function subOf(q, sym){
  const i = (q && q.industry) || '', d = (q && q.description) || '';
  if (/software|information technology services/i.test(i) && CYBER.test(d)) return 'CIBR';
  if (/^industrial machinery|electronic production/i.test(i)) return window.UNIVERS_UI && UNIVERS_UI.famOf(sym) === 'Semi-conducteurs' ? 'SMH' : null;   // machines à fabriquer les puces
  if (/^finance\/rental/i.test(i)) return /visa|mastercard|american express|paypal/i.test(d) ? 'IPAY' : null;
  const r = SUBI.find(x => x[0].test(i)); return r ? r[1] : null;
}
// { t: fonds retenu, nom, v: écart 3 mois avec le S&P 500 } ; null si inconnu
function ventDe(q, sym){
  if (!EF.v || !q) return null;
  const s = subOf(q, sym), e = etfOf(q.sector, q.industry);
  if (s && isNum(EF.s[s])) return { t: s, nom: SUB[s][1], v: EF.s[s] };
  return e && isNum(EF.v[e]) ? { t: e, nom: ETF[e], v: EF.v[e] } : null;
}
const windOf = v => !isNum(v) ? null : v > 1 ? 'dos' : v < -1 ? 'face' : 'neutre';
const WIND = { dos: 'Vent dans le dos', face: 'Vent de face', neutre: 'Vent neutre' };

/* ======================= DONNÉES ======================= */
const st = { q: {}, etf: null, qErr: null, uErr: null, mpErr: null, busy: false, at: 0, acc: 'wolf', per: 365, fp: 'Perf.3M' };
async function scan(symbols, columns){
  const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ symbols: { tickers: symbols }, columns }) });
  if (!r.ok) throw new Error('réponse ' + r.status);
  const j = await r.json(), out = {};
  (j.data || []).forEach(x => { const o = {}; columns.forEach((c, i) => { o[c] = x.d[i]; }); out[x.s] = o; });
  return out;
}
const COLS = ['description', 'close', 'currency', 'sector', 'industry', 'logoid', 'base-currency-logoid', 'earnings_release_next_date', 'earnings_release_date'];
const persoOpen = () => { try { return !!persoUnlocked; } catch(e){ return false; } };
function account(){
  const s = window.MP_UI && MP_UI._state(); if (!s || !s.D) return null;
  const has = k => (s.D.accounts[k] && s.D.accounts[k].ops || []).length > 0;
  const perso = has('pea') || has('cto');   // perso : pourcentages seulement, même verrouillé (demande du 2026-12-22) ; jamais de montant ici
  const acc = perso && st.acc === 'perso' ? 'perso' : 'wolf';
  const ops = acc === 'perso' ? ['pea', 'cto'].flatMap(k => (s.D.accounts[k] || {}).ops || []) : (s.D.accounts.wolf || { ops: [] }).ops;
  return { acc, perso, ops, D: s.D, S: s.S, err: s.histErr };
}
const PF = { key: null, v: [] };
function portfolio(){
  const a = account(); if (!a || !a.ops.length || !Object.keys(a.S).length) return a ? { a, empty: !a.ops.length } : null;
  const E = MP_ENGINE, today = E.isoToday(), y = st.per ? E.addDays(today, -st.per) : undefined, w = E.addDays(today, -7), [IC, IS] = MP_UI._indices();   // mêmes indices et même calcul (TRI) que Portefeuille et le Bilan de l'année
  const rows = E.periodRows(a.ops, a.S, { today, from: y, step: st.per === 30 ? 'day' : 'week' }), wk = E.periodRows(a.ops, a.S, { today, from: w, step: 'day' });
  const cum = (rs, x) => E.triCurve(a.ops, a.S, rs, x && x.s, x && x.fx), fin = (rs, x) => { const c = cum(rs, x); return c ? c[c.length - 1] : null; };
  const now = E.valueAt(a.ops, a.S, today), lk = a.acc === 'perso' && !persoOpen(), shown = lk ? E.valueAt((a.D.accounts.wolf || { ops: [] }).ops, a.S, today) : now;   // verrouillé : aucune position perso nommée
  const lines = Object.keys(shown.state.pos).map(sym => { const p = E.priceEur(a.S, sym, today); return { sym, v: p == null ? null : shown.state.pos[sym].qty * p, nom: (a.D.symbols[sym] && a.D.symbols[sym].nom) || (a.S[sym] && a.S[sym].name) || sym }; });
  // Le résultat de chaque durée, calculé une fois par lecture des cours : les quatre chiffres restent affichés ensemble.
  const ms = window.MP_UI._state(), key = [a.acc, a.D.revision, +ms.histAt, today].join('|');
  if (PF.key !== key){ PF.key = key; PF.v = PER.map(([d, l]) => {
    const from = d ? E.addDays(today, -d) : undefined, rs = E.periodRows(a.ops, a.S, { today, from, step: d === 30 ? 'day' : 'week' });
    return { d, l, me: fin(rs), cac: fin(rs, IC), spx: fin(rs, IS), late: d && rs.length && rs[0].from > E.addDays(from, 7) ? rs[0].from : null }; }); }
  return { a, perfs: PF.v, stale: ms.histStaleAt, loading: ms.histLoading, value: now.value, cash: now.cash, missing: [...new Set(now.missing.concat(...rows.map(r => r.missing || [])))], lines, me: cum(rows) || [0], cac: cum(rows, IC), spx: cum(rows, IS), sansDiv: !!IS.fx, wkSpx: fin(wk, IS),
    wk: fin(wk), wkCac: fin(wk, IC), from: rows.length ? rows[0].from : null, dates: rows.length ? [rows[0].from].concat(rows.map(r => r.to)) : [] };
}
function heldSyms(){ return heldAll(); }
const uInfo = () => { const s = window.UNIVERS_UI && UNIVERS_UI._state(); return s && s.D && Object.keys(s.quotes).length ? s.D.familles.flatMap(f => f.symbols).map(x => UNIVERS_UI._info(x)) : []; };

const EF = { v: null, s: {}, at: 0 };   // écart 3 mois de chaque fonds sectoriel avec SPY, partagé avec la page Entreprises
async function loadEtf(force){
  if (EF.v && !force && Date.now() - EF.at < 5 * 60000) return EF.v;
  const o = await scan(Object.keys(ETF).concat('SPY').map(t => 'AMEX:' + t).concat(Object.values(SUB).map(x => x[0])), ['Perf.3M']), s = o['AMEX:SPY'] && o['AMEX:SPY']['Perf.3M'];
  if (!isNum(s)) throw new Error('S&P 500 indisponible');
  const r = {}; Object.keys(ETF).forEach(t => { const v = o['AMEX:' + t] && o['AMEX:' + t]['Perf.3M']; r[t] = isNum(v) ? v - s : null; });
  EF.s = {}; Object.keys(SUB).forEach(t => { const x = o[SUB[t][0]], v = x && x['Perf.3M']; EF.s[t] = isNum(v) ? v - s : null; });
  EF.v = r; EF.at = Date.now(); return r;
}
// Toutes les positions visibles : Wolf Portfolio, plus PEA et CTO seulement s'ils sont déverrouillés.
function heldAll(){
  const s = window.MP_UI && MP_UI._state(); if (!s || !s.D) return [];
  const out = new Set(); ['wolf'].concat(persoOpen() ? ['pea', 'cto'] : []).forEach(k => { const o = (s.D.accounts[k] || {}).ops || []; if (o.length) Object.keys(MP_ENGINE.replay(o).pos).forEach(x => out.add(x)); });
  return [...out];
}
async function load(force){
  if (st.busy || (!force && Date.now() - st.at < 5 * 60000)) return;
  st.busy = true; st.mpErr = st.uErr = st.qErr = null; render();
  st.wait = true;   // « À regarder » n'attend plus les cours du portefeuille : seulement la liste des positions
  const mp = (async () => { if (!window.MP_UI) throw new Error('module absent'); await MP_UI.preload(); if (!MP_UI._state().D) throw new Error('fichier des portefeuilles illisible ou serveur arrêté'); })().catch(e => { st.mpErr = e.message; }).then(render);
  await Promise.all([
    window.MP_UI ? MP_UI.ready().catch(() => {}) : null,
    (async () => { if (!await UNIVERS_EXPORT.ready()) throw new Error('liste des entreprises introuvable'); if (!uInfo().length) throw new Error('TradingView ne répond pas'); })().catch(e => { st.uErr = e.message; }).then(render),
    loadEtf(force).then(v => { st.etf = v; }).catch(e => { st.qErr = e.message; }).then(render)
  ]);
  const syms = [...new Set(heldSyms().concat(uInfo().filter(i => i.kase === 'acheter' || i.star).map(i => i.sym)))];
  try { if (syms.length) st.q = Object.assign({}, st.q, await scan(syms, COLS)); } catch(e){ st.qErr = e.message; }
  if (window.PLANNING) try { PLANNING.voir(uInfo().filter(i => i.f), st.q); } catch(e){ console.error('Dernière visite', e); }
  st.wait = false; render(); await mp;
  st.at = st.mpErr || st.uErr || st.qErr ? 0 : Date.now(); st.busy = false; render();
}
const windSym = sym => { const q = st.q[sym]; if (!q || !st.etf) return null; const v = ventDe(q, sym); return v ? windOf(v.v) : null; };
function nameOf(sym, fallback){ const q = st.q[sym]; return UNIVERS_UI.short(fallback || (q && q.description) || sym.split(':')[1]); }
function logoOf(sym, nom, size){ const q = st.q[sym] || {}, i = window.UNIVERS_UI ? UNIVERS_UI._info(sym) : {}; return logo(tvLogo(q.logoid || q['base-currency-logoid'] || i.logo), nom, size); }

/* Trois entreprises au plus, chacune avec sa raison. Seuls les prix justes de l'utilisateur comptent. */
function toWatch(){
  const all = uInfo(), held = new Set(heldSyms()), out = [], seen = new Set();
  const add = (i, tag, col, ask) => { if (out.length < 3 && !seen.has(i.sym)){ seen.add(i.sym); out.push({ i, tag, col, ask, held: held.has(i.sym) }); } };
  const ch = (UNIVERS_UI.changes() || { list: [] }).list.filter(x => x.to === 'acheter' && isNum(x.ecart)).sort((a, b) => a.ecart - b.ecart);
  const buy = all.filter(i => i.kase === 'acheter' && isNum(i.ecart)).sort((a, b) => a.ecart - b.ecart);
  const dear = all.filter(i => held.has(i.sym) && i.kase === 'trop' && isNum(i.ecart)).sort((a, b) => b.ecart - a.ecart);
  const q = i => held.has(i.sym) ? 'Est-ce que tu renforces\u00a0?' : 'Est-ce que tu achètes une première partie\u00a0?';
  const wind = buy.filter(i => windSym(i.sym) === 'dos');
  if (wind[0]) add(wind[0], 'Sous ton prix, vent dans le dos', 'or', q(wind[0]));
  if (dear[0]) add(dear[0], 'Au-dessus de ton prix juste', 'corail', 'Est-ce que tu gardes\u00a0?');
  if (ch[0]) add(ch[0], 'Repart à la hausse', 'vert', q(ch[0]));
  wind.concat(buy).forEach(i => add(i, windSym(i.sym) === 'dos' ? 'Sous ton prix, vent dans le dos' : 'Sous ton prix juste', 'or', q(i)));
  return out;
}

/* ======================= PAGE ======================= */
const wait = t => `<p class="ck-note" role="status">${t}</p>`;
const bad = (t, e) => `<p class="ck-note err">${t} (${esc(e)}). <button type="button" class="ck-link" data-act="again">Réessayer</button></p>`;
const PER = [[30, '1 mois'], [182, '6 mois'], [365, '1 an'], [0, 'Depuis le début']];
// Courbe douce qui ne dépasse jamais les vrais points (pentes monotones de Fritsch et Carlson).
function douce(p){
  const n = p.length; if (n < 3) return 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join(' L');
  const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  let s = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
  for (let i = 0; i < n - 1; i++){ const h = (p[i + 1][0] - p[i][0]) / 3; s += 'C' + [p[i][0] + h, p[i][1] + m[i] * h, p[i + 1][0] - h, p[i + 1][1] - m[i + 1] * h, p[i + 1][0], p[i + 1][1]].map(v => v.toFixed(1)).join(' '); }
  return s;
}
function curve(P){   // échelle à gauche, dates en bas, résultat au bout de chaque courbe (refait le 2026-12-23)
  const W = 1000, H = 300, L = [['Portefeuille', P.me, '#E0AE4A', 4], ['CAC 40', P.cac, '#8FB4D9', 2], ['S&amp;P 500', P.spx, '#7FC6A4', 2]].filter(x => x[1]), v = L.flatMap(x => x[1]).concat(0), mn = Math.min(...v), mx = Math.max(...v), e = Math.max(mx - mn, 0.4);
  const brut = e / 4, dix = Math.pow(10, Math.floor(Math.log10(brut))), pas = [1, 2, 2.5, 5, 10].map(k => k * dix).find(k => k >= brut), lo = mn - e * 0.06, hi = mx + e * 0.08, y = x => (hi - x) / (hi - lo) * 100, G = []; for (let g = Math.ceil(lo / pas) * pas; g <= hi; g += pas) G.push(Math.abs(g) < pas / 1e3 ? 0 : g);
  const pt = s => s.map((x, i) => [i / Math.max(1, s.length - 1) * W, y(x) * H / 100]), end = s => sg(s[s.length - 1]) + '\u00a0%', d = douce(pt(P.me));
  const B = L.map(x => ({ c: x[2], t: end(x[1]), y: y(x[1][x[1].length - 1]), y0: y(x[1][x[1].length - 1]) })).sort((a, b) => a.y - b.y); for (let i = 1; i < B.length; i++) if (B[i].y - B[i - 1].y < 10) B[i].y = B[i - 1].y + 10;
  const trop = B[B.length - 1].y - 97; if (trop > 0) for (let i = B.length - 1, lim = 97; i >= 0; i--, lim -= 10) B[i].y = Math.min(B[i].y, lim);   // étiquettes écartées, jamais sorties du cadre
  const D = P.dates || [], n = Math.min(5, D.length), J = n > 2 ? Array.from({ length: n }, (_, i) => Math.round(i * (D.length - 1) / (n - 1))) : [], court = D.length && (new Date(D[D.length - 1]) - new Date(D[0])) / 864e5 < 200;
  return `<div class="ck-cv"><div class="ck-cvb" role="img" aria-label="Performance : ${L.map(x => x[0] + ' ' + end(x[1])).join(', ')}">${G.map(g => `<i class="${g === 0 ? 'z' : ''}" style="top:${y(g).toFixed(1)}%"><span>${g > 0 ? '+' : g < 0 ? '−' : ''}${Math.abs(g).toLocaleString('fr-FR', { maximumFractionDigits: pas < 1 ? 1 : pas === 2.5 ? 1 : 0 })}\u00a0%</span></i>`).join('')}
      <svg class="ck-curve" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ckGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0AE4A" stop-opacity=".34"/><stop offset="1" stop-color="#E0AE4A" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L${W} ${H} L0 ${H}Z" fill="url(#ckGrad)"/>${L.slice().reverse().map(x => `<path d="${x[1] === P.me ? d : douce(pt(x[1]))}" fill="none" stroke="${x[2]}" stroke-width="${x[3]}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
      ${B.map(b => `<u style="top:${b.y0.toFixed(1)}%;background:${b.c}"></u><b style="top:${b.y.toFixed(1)}%;color:${b.c}">${b.t}</b>`).join('')}</div>
      ${J.length ? `<div class="ck-gx">${J.map(i => `<span>${new Date(D[i] + 'T12:00:00').toLocaleDateString('fr-FR', court ? { day: 'numeric', month: 'short' } : { month: 'short', year: '2-digit' })}</span>`).join('')}</div>` : ''}</div>
    <div class="ck-leg">${L.map(x => `<span><i style="background:${x[2]}"></i>${x[0]}</span>`).join('')}${!P.cac ? '<span class="dim">CAC 40 indisponible</span>' : ''}${!P.spx ? '<span class="dim">S&amp;P 500 indisponible</span>' : ''}<span class="dim">depuis le ${new Date(P.from + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}. Rendement de mon argent (TRI) ; indices avec le même argent aux mêmes dates, dividendes ${P.sansDiv ? 'non compris' : 'compris'}, S&amp;P 500 en euros</span></div>`;
}
function cardPortfolio(P){
  const a = P && P.a, perso = a && a.acc === 'perso', title = perso ? 'Portefeuille perso (PEA + CTO), en pourcentage seulement' : 'Wolf Portfolio';
  const seg = (L, attr, on, lab) => `<div class="ck-seg" role="group" aria-label="${lab}">${L.map(([k, l]) => `<button type="button" data-${attr}="${k}" aria-pressed="${on === k}">${l}</button>`).join('')}</div>`;
  const tog = a && a.perso ? seg([['wolf', 'Wolf Portfolio'], ['perso', 'Perso']], 'acc', a.acc, 'Portefeuille affiché') : '';
  let body;
  if (st.mpErr) body = bad('Portefeuille indisponible', st.mpErr);
  else if (!P || (!P.empty && P.value == null)) body = a && a.err && a.err._ ? bad('Cours indisponibles', a.err._) : wait('Chargement du portefeuille et de ses cours…');
  else if (P.empty) body = wait('Aucune opération dans ce portefeuille.');
  else { const last = P.me[P.me.length - 1];
    body = `<div class="ck-ph"><h1>${perso ? sg(last) + '\u00a0%' : P.value.toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + '\u00a0€'}</h1><div class="ck-wk"><b class="${P.wk >= 0 ? 'pos' : 'neg'}">${sg(P.wk)} % sur 7 jours</b>${isNum(P.wkCac) ? `<span>CAC 40 : ${sg(P.wkCac)} %</span>` : ''}${isNum(P.wkSpx) ? `<span>S&amp;P 500 : ${sg(P.wkSpx)} %</span>` : ''}</div></div>
    ${P.stale ? `<p class="ck-note">Cours gardés du ${P.stale.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${P.stale.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}. ${P.loading ? 'Mise à jour en cours…' : 'TradingView ne répond pas pour le moment.'}</p>` : ''}
    ${P.missing.length ? `<p class="ck-note err">⚠ ${perso ? P.missing.length + ' cours manquant' + (P.missing.length > 1 ? 's' : '') : 'Cours manquant : ' + esc(P.missing.join(', '))}. Le résultat affiché est incomplet.</p>` : ''}${P.me.length > 2 ? curve(P) : ''}<div class="ck-perf" role="group" aria-label="Performance par durée">${P.perfs.map(x => `<button type="button" data-per="${x.d}" aria-pressed="${st.per === x.d}"><span>${x.l}</span><b class="${x.me >= 0 ? 'pos' : 'neg'}">${isNum(x.me) ? sg(x.me) + '\u00a0%' : '—'}</b><small>CAC 40 ${isNum(x.cac) ? sg(x.cac) + '\u00a0%' : '—'}<br>S&amp;P 500 ${isNum(x.spx) ? sg(x.spx) + '\u00a0%' : '—'}${x.late ? `<br>depuis le ${new Date(x.late + 'T12:00:00').toLocaleDateString('fr-FR')}` : ''}</small></button>`).join('')}</div>`; }
  return `<section class="ck-card ck-w2"><div class="ck-top"><span class="dim">${title}</span>${tog}</div>${body}</section>`;
}
// Camembert de ce que je détiens, à la place du vent (demande du 2026-12-22). Suit le bouton Wolf / Perso. PEA et CTO : rien tant que le
// code n'est pas entré, puis logos et pourcentages, jamais de montant.
let pie = null;
function cardPie(P){
  const perso = P && P.a && P.a.acc === 'perso', page = 'pageMesPortefeuilles', lien = t => `<button type="button" class="ck-link" data-page="${page}">${t}</button>`; let body;
  if (st.mpErr) body = wait('Le portefeuille n’a pas pu être lu.');
  else if (!P) body = wait('Chargement de tes positions…');
  else if (P.empty) body = wait('Aucune opération dans ce portefeuille.');
  else if (perso && !persoOpen()) body = `<p>Tes positions PEA et CTO sont masquées.</p><p class="dim">Entre ton code dans Portefeuille pour voir leur répartition, en pourcentage seulement.</p>${lien('Entrer mon code')}`;
  else if (!P.lines) body = P.a.err && P.a.err._ ? bad('Cours indisponibles', P.a.err._) : wait('Chargement des cours…');
  else if (P.lines.some(l => l.v > 0)) body = `<div class="ck-pie"><canvas id="ckPie" role="img" aria-label="Répartition du portefeuille"></canvas></div><div class="ck-pie-l" id="ckPieL"></div>${P.lines.some(l => l.v == null) ? `<p class="ck-note err">Sans ${P.lines.filter(l => l.v == null).length} position dont le cours manque.</p>` : ''}${lien('Voir le portefeuille')}`;
  else body = P.lines.length ? wait('Chargement des cours…') : wait('Aucune action en portefeuille.');
  return `<section class="ck-card ck-w1"><h2>${perso ? 'Mon portefeuille perso' : 'Ce que contient le Wolf Portfolio'}</h2>${body}</section>`;
}
function drawPie(P){
  const cv = $('ckPie'); if (!cv) return;
  if (typeof Chart === 'undefined'){ $('ckPieL').innerHTML = bad('Graphique indisponible', 'module absent'); return; }
  const r = MP_UI.camembert(cv, P.lines, P.cash, P.a.acc !== 'perso'); pie = r.chart;
  const L = r.items.slice(0, 6), n = r.items.length - L.length;
  $('ckPieL').innerHTML = L.map(x => `<${x.sym ? `button type="button" data-open="${esc(x.sym)}"` : 'div'}><i style="background:${x.coul}"></i><span>${esc(x.sym ? UNIVERS_UI.short(x.nom) : x.nom)}</span><b>${nf(x.pct, 1)}\u00a0%</b></${x.sym ? 'button' : 'div'}>`).join('') + (n > 0 ? `<div class="dim"><i></i><span>${n} autre${n > 1 ? 's' : ''}</span><b>${nf(r.items.slice(6).reduce((t, x) => t + x.pct, 0), 1)}\u00a0%</b></div>` : '');
}
function watchBlock(){
  if (st.uErr) return `<section class="ck-card">${bad('Wolf Univers indisponible', st.uErr)}</section>`;
  if (!uInfo().length || st.wait) return `<section class="ck-card">${wait('Recherche des entreprises à regarder…')}</section>`;
  const L = toWatch();
  if (!L.length) return `<section class="ck-card"><p style="margin:0">Rien d’urgent : aucune entreprise n’est sous ton prix juste avec un cours qui repart.</p></section>`;
  return `<div class="ck-row">${L.map(x => `<section class="ck-card ck-w3"><div class="ck-co">${logoOf(x.i.sym, x.i.name, 52)}<div><span class="ck-tag ${x.col}">${x.tag}</span><h3>${esc(UNIVERS_UI.short(x.i.name))}</h3></div></div>
    <p>${px(x.i.q.close, x.i.q.currency)} pour un prix juste de ${px(x.i.f.juste, x.i.q.currency)} (${sg(x.i.ecart * 100, 0)}\u00a0%)${x.held ? '<br><span class="dim">Déjà en portefeuille</span>' : ''}</p>
    <button type="button" class="ck-ask" data-open="${esc(x.i.sym)}">${x.ask}</button></section>`).join('')}</div>`;
}
const FP = [['Perf.W', '1 sem.'], ['Perf.1M', '1 mois'], ['2M', '2 mois'], ['Perf.3M', '3 mois'], ['Perf.6M', '6 mois'], ['Perf.Y', '1 an']], FL = { v: {}, err: null, busy: false }, PC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// Écart de chaque secteur avec SPY sur la durée choisie. 2 mois n'existe pas chez TradingView : calculé sur l'historique des cours (serveur du PC).
async function loadFlows(k){
  if (FL.v[k] || FL.busy) return; FL.busy = true; FL.err = null;
  try {
    const T = Object.keys(ETF).concat('SPY'), S = T.map(x => 'AMEX:' + x), gap = P => { if (!isNum(P.SPY)) throw new Error('S&P 500 indisponible'); const o = {}; Object.keys(ETF).forEach(x => { o[x] = isNum(P[x]) ? P[x] - P.SPY : null; }); return o; }, P = {};
    if (k === '2M'){
      const d = new Date(); d.setMonth(d.getMonth() - 2); const t0 = d.getTime() / 1000, from = new Date(d - 20 * 864e5).toISOString().slice(0, 10);
      const res = await fetch('/api/tv/history?symbols=' + S.map(encodeURIComponent).join(',') + '&from=' + from + '&adj=1', { cache: 'no-store' }); if (!res.ok) throw new Error('réponse ' + res.status);
      const j = await res.json(); T.forEach((x, i) => { const b = ((j.data || {})[S[i]] || {}).bars || [], a = b.filter(q => q[0] <= t0).pop(), z = b[b.length - 1]; P[x] = a && z && a !== z ? (z[1] / a[1] - 1) * 100 : null; });
      FL.v[k] = gap(P);
    } else { const keys = FP.map(x => x[0]).filter(x => x !== '2M'), o = await scan(S, keys); keys.forEach(q => { const R = {}; T.forEach((x, i) => { R[x] = o[S[i]] && o[S[i]][q]; }); try { FL.v[q] = gap(R); } catch(e){ if (q === k) throw e; } }); }
  } catch(e){ FL.err = e.message; }
  FL.busy = false; render();
}
function cardFlows(){
  const v = FL.v[st.fp]; if (!v && !FL.err && !FL.busy && started) setTimeout(() => loadFlows(st.fp), 0);
  const body = v ? `<div class="ck-tiles">${Object.entries(v).sort((a, b) => (b[1] ?? -99) - (a[1] ?? -99)).map(([t, x]) => `<div class="ck-tile ${windOf(x) || 'neutre'}"><span>${ETF[t]}</span><b>${isNum(x) ? sg(x) : '—'}</b></div>`).join('')}</div>
    <p class="dim small">Écart de chaque fonds sectoriel américain avec le S&amp;P 500, en points. Vert : l’argent y va. Corail : il en sort.</p>` : FL.err ? bad('Fonds sectoriels indisponibles', FL.err) : wait('Chargement des fonds sectoriels…');
  return `<section class="ck-card ck-w2"><div class="ck-top"><h2>Où va l’argent</h2><div class="ck-seg" role="group" aria-label="Durée">${FP.filter(x => PC || x[0] !== '2M').map(([k, l]) => `<button type="button" data-fp="${k}" aria-pressed="${st.fp === k}">${l}</button>`).join('')}</div></div>${body}<button type="button" class="ck-link" data-page="pageMacroSecteur">Voir le marché en détail</button></section>`;
}
function cardResults(P){
  const now = Date.now() / 1000 - 43200, max = now + 60 * 86400;
  const syms = [...new Set(heldSyms().concat(uInfo().filter(i => i.star).map(i => i.sym)))];
  const L = syms.map(s => ({ s, d: st.q[s] && st.q[s].earnings_release_next_date })).filter(x => x.d > now && x.d < max).sort((a, b) => a.d - b.d).slice(0, 5);
  const nom = s => { const l = P && P.lines && P.lines.find(x => x.sym === s); return nameOf(s, l && l.nom); };
  return `<section class="ck-card ck-w1 gold"><h2>Résultats à venir</h2>${L.length ? L.map(x => `<button type="button" class="ck-res-l" data-open="${esc(x.s)}">${logoOf(x.s, nom(x.s), 30)}<b>${esc(nom(x.s))}</b><span>${new Date(x.d * 1000).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</span></button>`).join('')
    : `<p style="margin:0">${st.busy || (!st.at && !st.qErr) ? 'Chargement…' : st.qErr ? 'Dates indisponibles pour le moment.' : 'Aucune date connue dans les 60 jours pour tes positions et tes entreprises épinglées.'}</p>`}</section>`;
}
function render(){
  const el = $(PAGE); if (!el || !el.classList.contains('active')) return;
  let P = null; try { P = portfolio(); } catch(e){ console.error('Accueil, portefeuille', e); st.mpErr = e.message; }
  if (pie){ pie.destroy(); pie = null; }
  el.innerHTML = `<div class="ck-page"><div class="ck-row">${cardPortfolio(P)}${cardPie(P)}</div>${window.PLANNING ? `<div class="ck-row"><div id="plReprise"></div>${PLANNING.cardVisite()}</div>` : ''}<h2 class="ck-h">À regarder cette semaine</h2><p class="dim ck-sub">Choisies parmi mes entreprises qui ont un prix juste : la plus loin sous mon prix avec le vent dans le dos, une position devenue trop chère, une qui repart à la hausse.</p>${watchBlock()}<div class="ck-row">${cardFlows()}${cardResults(P)}</div></div>`;
  try { if (P) drawPie(P); } catch(e){ console.error('Accueil, camembert', e); const l = $('ckPieL'); if (l) l.innerHTML = bad('Camembert indisponible', e.message); }
  const ph = $('plReprise'); if (ph) PLANNING.monter(ph);
}
async function openCompany(sym, target, nom){
  let tn = null; try { tn = tvFullNameForTicker(sym); } catch(e){}
  switchPage(target || 'pageAnalyse'); window.scrollTo(0, 0);
  if (tn) await selectCompany(tn); else await selectTvCompany(sym, nom || nameOf(sym));
}
let started = false;
function onShow(){ render(); if (started) load(false); }
function ready(){ if (started) return; started = true; if ($(PAGE) && $(PAGE).classList.contains('active')) onShow(); }   // appelé par app.js quand les entreprises sont lues
function init(){
  wireMenu();
  document.body.classList.toggle('ck-home', !!($(PAGE) && $(PAGE).classList.contains('active')));
  const el = $(PAGE); if (!el) return;
  const d = $('dashboard'); if (d && d.style.display === 'block') ready();   // entreprises lues avant ce fichier
  el.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o){ openCompany(o.dataset.open); return; }
    const a = e.target.closest('[data-acc]'); if (a){ st.acc = a.dataset.acc; render(); return; }
    const pr = e.target.closest('[data-per]'); if (pr){ st.per = +pr.dataset.per; render(); return; }
    const fp = e.target.closest('[data-fp]'); if (fp){ st.fp = fp.dataset.fp; FL.err = null; render(); return; }
    if (e.target.closest('[data-act="again"]')){ FL.err = null; FL.v = {}; load(true); return; }
    const p = e.target.closest('[data-page]'); if (p){ switchPage(p.dataset.page); window.scrollTo(0, 0); }
  });
}
window.addEventListener('wolf:cours', render);   // dernière copie des cours prête : affichée tout de suite
init();
window.COCKPIT = { kit: { esc, isNum, nf, sg, px, logo, tvLogo, etfOf, windOf, WIND, ETF, SUB, subOf, ventDe, scan, loadEtf, etf: () => EF.v, heldAll, persoOpen, openCompany, go, curve }, onPage, onCompany, onShow, ready, etfOf, windOf, _st: st, _toWatch: toWatch };
})();
