/* ============================================================
   SCREENER → « 🌐 Mon univers » (2026-12-21, maquette https://claude.ai/artifact/EjqrC72kQh1njm6jDcPWdo, page « Version 3 »)
   L'univers = la watchlist TradingView « Wolf Univers Moteurs Ancres » (172 valeurs, 15 filières), relevée par Claude dans
   data/tv-univers.json (git-ignoré ; « mets à jour l'univers » = relire la watchlist et réécrire ce fichier).
   Chaque filière = une ligne, chaque entreprise tombe dans une des 4 cases, dans l'ordre voulu par l'utilisateur :
     À acheter (sous mon prix juste ET le cours repart) · Juste prix · Je surveille (sous mon prix juste mais ça baisse encore) · Trop chère.
   PRIX JUSTE = celui de l'utilisateur, jamais estimé ici : fiche de « Prix par secteur » (PRIX_UI.pubItems, scénario réaliste),
   sinon réglages de l'onglet Valorisation (objectifsFile.courant, base × multiple réaliste, comme l'étape 5 du Live).
   Sans prix juste : bande « À valoriser » de la filière. TENDANCE = cours vs moyenne 30 semaines et pente de cette moyenne,
   lues sur le scanner public TradingView (avec le cours, la semaine, l'année, le plus haut 52 semaines, le logo).
   Choix de l'utilisateur (étoiles ★, case forcée à la main ✎, affichage) : localStorage `wolfUnivers` (copié dans le fichier
   navigateur.json par js/stockage-fichier.js). Rien n'est écrit dans les portefeuilles, la Valorisation ni Prix par secteur.
   ============================================================ */
(function(){
'use strict';
const PAGE_ID = 'pageUnivers';
const SOUS = -0.05, TROP = 0.10;          // écart au prix juste : < −5 % = « sous », > +10 % = « trop chère », entre = juste prix
const CASES = [
  { k: 'acheter', name: 'À acheter', rule: 'sous mon prix juste · ça repart', color: '#4FD1A5', mine: true },
  { k: 'juste', name: 'Juste prix', rule: 'autour de mon prix juste', color: '#8B93A0', mine: false },
  { k: 'surveiller', name: 'Je surveille', rule: 'sous mon prix juste · ça baisse encore', color: '#D9A441', mine: true },
  { k: 'trop', name: 'Trop chère', rule: 'au-dessus de mon prix juste', color: '#E5636B', mine: false } ];
const COLS = ['description', 'close', 'currency', 'Perf.W', 'Perf.1M', 'Perf.3M', 'Perf.Y', 'price_52_week_high', 'logoid', 'base-currency-logoid', 'SMA30|1W', 'SMA30[1]|1W',
  'net_debt_fq', 'total_shares_outstanding_fundamental'];
const CUR = { EUR: '€', USD: '$', GBP: '£', GBX: 'p', JPY: '¥', CHF: 'CHF', HKD: 'HK$', SEK: 'kr', NOK: 'kr', DKK: 'kr', CAD: 'C$', AUD: 'A$' };
const LS = 'wolfUnivers';
const IDX = [['TVC:CAC40', 'CAC 40'], ['SP:SPX', 'S&P 500']];
const HP = [['Perf.W', 'Cette semaine', 6], ['Perf.1M', 'Sur 1 mois', 12], ['Perf.3M', 'Sur 3 mois', 20], ['Perf.Y', 'Sur 1 an', 40]];
const U = { stars: {}, over: {}, mine: true, closed: {}, view: 'cases', hp: 'Perf.W' };
try{ Object.assign(U, JSON.parse(localStorage.getItem(LS) || '{}')); }catch(e){}
if (!U.mineV){ U.mine = true; U.mineV = 1; }   // « Seulement ce qui m'intéresse » au départ (2026-12-23), une seule fois : ensuite son choix est gardé
const saveU = () => { try{ localStorage.setItem(LS, JSON.stringify(U)); return true; }catch(e){ return false; } };
let tire = null, mot = '', pile = [];   // logo tiré à la souris ; dernier message ; déplacements annulables
let D = null, err = null, quotes = {}, idx = {}, quotesAt = 0, fair = {}, fairAt = 0, sel = null, loading = false;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const isNum = v => typeof v === 'number' && isFinite(v);
const num = v => { const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return isNum(n) ? n : null; };
const nf = (v, d = 2) => !isNum(v) ? '—' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v, d = 1) => !isNum(v) ? '—' : (v = Math.round(v * 10 ** d) / 10 ** d, v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %';
const px = (v, ccy) => !isNum(v) ? '—' : nf(v, v >= 1000 ? 0 : 2) + ' ' + (CUR[ccy] || ccy || '');
const norm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\b(the|group|groupe|company|inc|ltd|ag|sa|se|nv|asa|plc|corp|corporation|holdings?|co|kgaa|spa|s\.p\.a|ab|oyj|a\/s|n\.v)\b/g, '').replace(/[^a-z0-9+]+/g, ' ').trim();

/* Dernière copie des cours (2026-12-23) : affichée tout de suite avec sa date, puis remplacée par TradingView. Gardée par le navigateur hors de localStorage
   (place réservée à mes données) ; recalculable, donc jamais sauvegardée. Ne sert qu'à l'écran, jamais à un export ni à la mémoire des semaines. */
const COPIE = window.WOLF_COPIE = {
  lire: async k => { try { const c = await caches.open('wolf-copies'), r = await c.match('/copie/' + k); return r ? await r.json() : null; } catch(e){ return null; } },
  garder: async (k, v) => { try { const c = await caches.open('wolf-copies'); await c.put('/copie/' + k, new Response(JSON.stringify(v))); } catch(e){ console.warn('Copie ' + k + ' non gardée', e); } },
  quand: t => { const d = new Date(t), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? 'de ' + h : 'du ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' à ' + h; }
};
let vieux = false;   // vrai tant que l'écran montre la copie
async function lireCopie(){
  if (Object.keys(quotes).length) return; const c = await COPIE.lire('univers'); if (!c || !c.quotes || Object.keys(quotes).length) return;
  quotes = c.quotes; idx = c.idx || {}; quotesAt = c.at; vieux = true; if (!fairAt && c.fair) fair = c.fair;
}
async function loadUniverse(){
  if (D) return D;
  try{
    let r = await fetch('data/tv-univers.json?_=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) r = await fetch('data/public/tv-univers.json?_=' + Date.now(), { cache: 'no-store' });   // site en ligne : copie publiée
    if (!r.ok) throw new Error('fichier data/tv-univers.json introuvable');
    D = await r.json(); err = null;
  }catch(e){ err = e.message; D = null; }
  return D;
}
async function loadQuotes(force){
  if (!force && Date.now() - quotesAt < 60000 && Object.keys(quotes).length) return;
  const syms = D.familles.flatMap(f => f.symbols), out = {};
  const lots = []; for (let i = 0; i < syms.length; i += 150) lots.push(syms.slice(i, i + 150));
  await Promise.all(lots.map(async part => {
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ symbols: { tickers: part }, columns: COLS }) });
    const j = await r.json();
    (j.data || []).forEach(row => { const o = {}; COLS.forEach((c, k) => { o[c] = row.d[k]; }); out[row.s] = o; });
  }));
  if (!Object.keys(out).length) throw new Error('aucun cours reçu');
  try{
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ symbols: { tickers: IDX.map(x => x[0]) }, columns: ['Perf.W', 'Perf.1M', 'Perf.3M', 'Perf.Y'] }) });
    const j = await r.json(); const o = {}; (j.data || []).forEach(row => { o[row.s] = { 'Perf.W': row.d[0], 'Perf.1M': row.d[1], 'Perf.3M': row.d[2], 'Perf.Y': row.d[3] }; }); idx = o;
  }catch(e){}
  quotes = out; quotesAt = Date.now(); vieux = false;
}
// Prix justes de l'utilisateur, par symbole ou par nom normalisé.
async function loadFair(force){
  if (!force && Date.now() - fairAt < 60000) return;
  const bySym = {}, byName = {};
  // 1) Valorisation (réglages en cours, puis dernier objectif enregistré) : base × multiple réaliste (− dette nette en EV/EBITDA).
  const C = (typeof objectifsFile !== 'undefined' && objectifsFile && objectifsFile.courant) || {};
  Object.entries(C).forEach(([nom, ms]) => {
    let best = null;
    Object.entries(ms || {}).forEach(([m, e]) => { const r = e && e.scenarios && e.scenarios.realiste; if (!r || !isNum(num(r.fcf)) || !isNum(num(r.multiple))) return;
      if (!best || String(e.at || '') > String(best.at || '')) best = { m, base: num(r.fcf), mult: num(r.multiple), at: e.at }; });
    // Méthode réglée en dernier sans base écrite : la base vient de la fiche, calculée comme dans Valorisation (2026-12-23). Avant, un vieux
    // réglage d'une AUTRE méthode prenait sa place (Bureau Veritas : 22,38 € en P/B au lieu de 27,12 € en FCF).
    let der = null; Object.entries(ms || {}).forEach(([m, e]) => { if (e && e.scenarios && e.scenarios.realiste && (!der || String(e.at || '') > der.at)) der = { m, at: String(e.at || '') }; });
    if (der && ['fcf', 'ocf', 'per'].includes(der.m) && (!best || best.m !== der.m) && window.valoTargetsFor){
      const T = valoTargetsFor(nom), R = T && T.meth === der.m && T.sc.realiste; best = R && isNum(R.base) && R.base > 0 ? { m: der.m, base: R.base, mult: R.M, at: der.at } : null;   // chiffres pas encore lus : pas de prix, jamais celui d'une autre méthode
    }
    if (best) byName[norm(nom)] = { src: 'valo', nom, meth: best.m, base: best.base, mult: best.mult, at: best.at };
  });
  // 2) Prix par secteur (prioritaire : c'est la fiche « envoyée » par l'utilisateur).
  try{
    if (window.PRIX_UI && PRIX_UI.pubItems){
      (await PRIX_UI.pubItems()).forEach(it => { if (!isNum(it.juste) || it.juste <= 0) return;
        const o = { src: 'prix', nom: it.nom, juste: it.juste, at: it.maj, pess: it.sc && it.sc.pess, opt: it.sc && it.sc.opt, metric: it.metric };
        if (it.sym) bySym[it.sym] = o; byName[norm(it.nom)] = o; });
    }
  }catch(e){}
  fair = { bySym, byName }; fairAt = Date.now();
}
function trackedName(sym){
  if (typeof companies === 'undefined') return null;
  for (const n of Object.keys(companies)){ const h = companies[n], l = h && h[h.length - 1]; if (l && (l.ticker === sym || l.tvSymbol === sym)) return n; }
  return null;
}
function fairOf(sym, q){
  const tn = trackedName(sym), names = [tn, q && q.description].filter(Boolean).map(norm);
  let f = fair.bySym && fair.bySym[sym];
  if (!f) for (const n of names){ if (fair.byName && fair.byName[n]){ f = fair.byName[n]; break; } }
  if (!f) return null;
  let juste = f.juste;
  if (f.src === 'valo'){
    const sh = q && q.total_shares_outstanding_fundamental, dette = f.meth === 'ev' && q && isNum(q.net_debt_fq) && sh ? q.net_debt_fq / sh : 0;
    juste = Math.max(0, f.base * f.mult - dette);
  }
  if (!isNum(juste) || juste <= 0) return null;
  if (q && q.currency === 'GBX' && juste * 30 < q.close) juste *= 100;   // fiche saisie en livres, cours en pence
  return Object.assign({}, f, { juste });
}
function info(sym, q0){   // q0 : cours lus ailleurs (page Entreprises, valeurs hors univers)
  const q = q0 || quotes[sym] || {}, f = fairOf(sym, q), c = q.close;
  const sma = q['SMA30|1W'], sma1 = q['SMA30[1]|1W'];
  const baisse = isNum(c) && isNum(sma) && isNum(sma1) ? (c < sma && sma < sma1) : null;
  const tend = baisse == null ? '—' : baisse ? 'baissière' : c >= sma && sma >= sma1 ? 'haussière' : 'reprise';
  const ecart = f && isNum(c) ? c / f.juste - 1 : null;
  let auto = null;
  if (isNum(ecart)) auto = ecart > TROP ? 'trop' : ecart >= SOUS ? 'juste' : baisse ? 'surveiller' : 'acheter';
  const o = U.over[sym], kase = o && o.k ? o.k : auto;
  const hi = q.price_52_week_high, drop = isNum(c) && isNum(hi) && hi > 0 ? c / hi - 1 : null;
  return { sym, q, f, ecart, auto, kase, manual: !!(o && o.k), tend, drop, star: !!U.stars[sym],
    name: q.description || sym.split(':')[1], logo: q.logoid || q['base-currency-logoid'] };
}
const SUFFIX = /^(inc|incorporated|corporation|corp|holdings?|n\.?v|s\.?a|se|sa|ag|plc|ltd|limited|co|s\.?p\.?a|spa|group|company|class|a|b|adr|sponsored|the|kgaa|ab|asa|oyj|a\/s|international|&)$/i;
function short(n){
  const w = String(n || '').replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean);
  while (w.length > 1 && SUFFIX.test(w[w.length - 1].replace(/\.+$/, ''))) w.pop();
  return w.join(' ').replace(/[.,\s]+$/, '');
}

function tileHtml(it, size){
  const col = it.kase ? CASES.find(c => c.k === it.kase).color : '#3A434D';
  const tk = it.sym.split(':')[1] || it.sym;
  const img = it.logo ? `<img class="un-logo" draggable="false" loading="lazy" alt="" src="https://s3-symbol-logo.tradingview.com/${esc(it.logo)}--big.svg" style="--c:${col}">`
    : `<span class="un-logo un-ini" style="--c:${col}">${esc(tk.slice(0, 2))}</span>`;
  const e = it.ecart, sub = isNum(e) ? pct(e * 100, 0) : it.drop != null ? pct(it.drop * 100, 0) + ' haut' : '';
  const ec = isNum(e) ? (e < SOUS ? 'pos' : e > TROP ? 'neg' : '') : 'dim';
  const w = it.q['Perf.W'];
  return `<button type="button" class="un-tile un-${size}${it.kase === 'acheter' ? ' glow' : ''}${sel === it.sym ? ' sel' : ''}" data-sym="${esc(it.sym)}" draggable="true"
      title="${esc(it.name)}${it.manual ? ' · case choisie à la main' : ''} · tire le logo dans une autre case">${img}${it.star ? '<span class="un-star">★</span>' : ''}${it.manual ? '<span class="un-man">✎</span>' : ''}${window.PIPELINE ? PIPELINE.point(it.sym) : ''}
    <span class="un-nm">${esc(short(it.name))}</span><span class="un-ec ${ec}">${esc(sub)}</span>
    <span class="un-wk ${isNum(w) ? (w >= 0 ? 'pos' : 'neg') : ''}">sem. ${pct(w)}</span></button>`;
}
function sortItems(a){
  return a.sort((x, y) => (y.star - x.star) || ((isNum(x.ecart) ? x.ecart : 9) - (isNum(y.ecart) ? y.ecart : 9)) || ((x.drop ?? 0) - (y.drop ?? 0)));
}
const sizeFor = n => n <= 4 ? 'l' : n <= 9 ? 'm' : 's';
const avg = a => { const v = a.filter(isNum); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

function render(){
  const page = $(PAGE_ID); if (!page) return;
  if (!D){ page.innerHTML = `<div class="un-empty">${err ? '⚠ ' + esc(err) + '. Demande à Claude : « mets à jour l\'univers ».' : 'Chargement de l\'univers…'}</div>`; return; }
  const fams = famsAll();   // toute la liste : le filtre par état ne change pas ces totaux
  const nVal = fams.reduce((s, x) => s + x.items.filter(it => it.f).length, 0), nAll = fams.reduce((s, x) => s + x.items.length, 0);
  page.innerHTML = `<div class="un-head"><div><h1 class="un-title">Wolf Univers</h1>
      <p class="un-sub">${nAll} entreprises · ${D.familles.length} filières · ${nVal} avec mon prix juste · cours TradingView ${quotesAt ? COPIE.quand(quotesAt) : '…'}${loading && vieux ? ', mise à jour en cours…' : ''}${!loading && err ? `. <b>⚠ Cours non mis à jour : ${esc(err)}</b>` : ''}</p></div>
      <div class="un-tools"><div class="un-seg" role="group" aria-label="Vue">
        <button type="button" class="${U.view === 'chaleur' || U.view === 'prix' ? '' : 'on'}" data-view="cases">Mes 4 cases</button>
        <button type="button" class="${U.view === 'prix' ? 'on' : ''}" data-view="prix">Face à mes prix</button>
        <button type="button" class="${U.view === 'chaleur' ? 'on' : ''}" data-view="chaleur">🔥 Carte de chaleur</button></div>
        <button type="button" class="un-btn" data-act="refresh" title="Relire cours et prix justes">↻</button></div></div>
    ${U.view === 'chaleur' ? heatPage() : U.view === 'prix' ? prixPage() : (window.PIPELINE ? PIPELINE.barre() : '') + casesPage()}
    <div class="un-toast" role="status"${mot ? '' : ' hidden'}><span>${esc(mot)}</span>${pile.length ? '<button type="button" class="un-btn" data-act="undo">↶ Annuler</button>' : ''}<button type="button" class="un-btn" data-act="toast" aria-label="Fermer le message">✕</button></div>
    <div id="unPanel" class="un-panel" hidden></div>`;
  if (U.view === 'prix' && window.CLASSEMENT_UNIVERS) CLASSEMENT_UNIVERS.monterPrix(U.mine);
  if (sel) openPanel(sel);
}
const segMine = () => `<div class="un-seg" role="group" aria-label="Affichage">
        <button type="button" class="${U.mine ? '' : 'on'}" data-mine="0">Tout voir</button>
        <button type="button" class="${U.mine ? 'on' : ''}" data-mine="1">Seulement ce qui m'intéresse</button></div>`;
// Le cours face à mes prix justes : dessiné par js/classement-univers.js, venu de l'onglet Classement le 2026-12-23
const prixPage = () => `<div class="un-tools un-tools2">${segMine()}</div><div id="unPrix" class="ck-page cl"></div>`;
function casesPage(){
  const show = CASES.filter(c => !U.mine || c.mine);
  const fams = famsAll(window.PIPELINE && PIPELINE.passe), filtre = !!(window.PIPELINE && PIPELINE.filtre());
  const total = {}; CASES.forEach(c => { total[c.k] = fams.reduce((s, x) => s + x.by[c.k].length, 0); });
  const chips = [...fams].filter(x => isNum(x.week)).sort((a, b) => b.week - a.week);
  const chip = x => `<button type="button" class="un-chip ${x.week >= 0 ? 'pos' : 'neg'}" data-jump="${x.i}">${esc(x.f.court)} ${pct(x.week)}</button>`;
  const famsShown = U.mine ? fams.filter(x => show.some(c => x.by[c.k].length)) : filtre ? fams.filter(x => x.items.length) : fams;
  return `<div class="un-tools un-tools2">${segMine()}
        <button type="button" class="un-btn" data-act="fold" title="Replier ou déplier toutes les filières">${Object.keys(U.closed).length ? 'Tout déplier' : 'Tout replier'}</button>
        <button type="button" class="un-btn" data-act="pdf" title="PDF : carte de chaleur + mes 4 cases">⬇ PDF</button><button type="button" class="un-btn un-gold" data-act="lead" title="Le guide à offrir : les entreprises de l’univers, filière par filière, avec leurs logos (sans tes prix justes)">📘 Guide PDF à offrir</button></div>
    <div class="un-week"><span>Cette semaine :</span>${chips.slice(0, 3).map(chip).join('')}<span class="un-dots">…</span>${chips.slice(-2).map(chip).join('')}</div>
    <div class="un-grid un-colhead" style="--n:${show.length}"><div class="un-fam-lab" data-case="auto"><span class="a">Filière</span><span class="b">Dépose ici : rangement automatique</span></div>${show.map(c => `<div class="un-ch" style="--c:${c.color}" data-case="${c.k}">
      <div><span class="un-dot"></span><b>${c.name}</b><em>${total[c.k]}</em></div><small>${c.rule}</small></div>`).join('')}</div>
    ${famsShown.map(x => famHtml(x, show)).join('')}
    ${filtre && !famsShown.length ? '<div class="un-empty">Aucune entreprise dans cet état avec cet affichage.</div>' : U.mine && !famsShown.length ? '<div class="un-empty">Rien à acheter ni à surveiller cette semaine. Fais tes prix justes dans l\'onglet Valorisation ou Prix par secteur pour que tes entreprises se rangent.</div>' : ''}
    <p class="un-foot">Rangement automatique : écart à mon prix juste (sous −5 % / au-dessus de +10 %) et tendance (cours face à sa moyenne de 30 semaines). Tire un logo dans une autre case pour le classer toi-même (✎), ou clique dessus pour l'épingler ★.</p>`;
}
function famsAll(garde){
  return D.familles.map((f, i) => {
    const tout = f.symbols.map(s => info(s)), items = garde ? tout.filter(it => garde(it.sym)) : tout, by = {};
    CASES.forEach(c => { by[c.k] = sortItems(items.filter(it => it.kase === c.k)); });
    return { i, f, items, by, none: sortItems(items.filter(it => !it.kase)), week: avg(tout.map(it => it.q['Perf.W'])) };
  });
}
function famHtml(x, show){
  const closed = !!U.closed[x.i], counts = show.map(c => x.by[c.k].length);
  const head = `<button type="button" class="un-fam" data-fold="${x.i}" aria-expanded="${!closed}"><span class="un-fn"><span class="un-car">${closed ? '▸' : '▾'}</span> ${esc(x.f.court)}</span><small>${x.items.length} entreprise${x.items.length > 1 ? 's' : ''}</small>
      ${isNum(x.week) ? `<span class="un-pill ${x.week >= 0 ? 'pos' : 'neg'}">Semaine ${pct(x.week)}</span>` : ''}</button>`;
  if (closed) return `<section class="un-grid un-row folded" id="unFam${x.i}" style="--n:${show.length}">${head}${show.map((c, k) => `<div class="un-cell" style="--c:${c.color}" data-case="${c.k}"><b class="un-cnt${counts[k] ? '' : ' zero'}">${counts[k]}</b></div>`).join('')}</section>`;
  const cells = show.map(c => { const a = x.by[c.k], s = sizeFor(a.length);
    return `<div class="un-cell" style="--c:${c.color}" data-case="${c.k}"><span class="un-cell-lab">${c.name} · ${a.length}</span>${a.map(it => tileHtml(it, s)).join('') || '<span class="un-vide">—</span>'}</div>`; }).join('');
  const none = !U.mine && x.none.length ? `<div class="un-none" data-case="auto"><span class="un-none-lab">À valoriser · ${x.none.length}</span>${x.none.map(it => tileHtml(it, 'xs')).join('')}</div>` : '';
  return `<section class="un-grid un-row" id="unFam${x.i}" style="--n:${show.length}">${head}${cells}${none}</section>`;
}
// Seule porte pour changer une case à la main (glisser-déposer et boutons du panneau). k = 'auto' ou la case où l'appli la mettrait
// d'elle-même : le choix à la main est retiré, l'entreprise suit de nouveau le cours et mon prix juste.
function placer(sym, k, retour){
  const avant = U.over[sym] || null, i0 = info(sym), n = short(i0.name), nom = x => x ? CASES.find(c => c.k === x).name : 'À valoriser';
  if (retour){ if (retour.avant) U.over[sym] = retour.avant; else delete U.over[sym]; }
  else if (k === 'auto' || k === i0.auto){ if (!avant){ mot = k === 'auto' ? n + ' est déjà rangée automatiquement.' : ''; return render(); } delete U.over[sym]; }
  else { if (i0.manual && i0.kase === k) return; U.over[sym] = { k, at: new Date().toISOString() }; }
  if (!saveU()){ if (avant) U.over[sym] = avant; else delete U.over[sym]; mot = 'Case non enregistrée : mémoire du navigateur pleine.'; return render(); }
  if (!retour) pile.push({ sym, avant }); const i = info(sym);
  mot = n + ' : ' + nom(i.kase) + (i.manual ? ', choisi à la main. Elle y reste jusqu’à ce que tu la changes.' : ', rangement automatique.');
  recordWeek(); render(); window.dispatchEvent(new Event('wolf:univers'));
}
function openPanel(sym){
  const p = $('unPanel'); if (!p) return;
  const it = info(sym), q = it.q, f = it.f, ccy = q.currency;
  sel = sym;
  const caseBtn = (k, lab, col) => `<button type="button" class="un-cb${(k === 'auto' ? !it.manual : it.manual && it.kase === k) ? ' on' : ''}" data-setcase="${k}" style="--c:${col}">${lab}</button>`;
  const autoLab = it.auto ? CASES.find(c => c.k === it.auto).name : 'à valoriser';
  const fsrc = f ? (f.src === 'prix' ? 'Prix par secteur' : 'Valorisation · ' + ({ fcf: 'FCF', ocf: 'OCF', per: 'PER', ev: 'EV/EBITDA', pb: 'P/B' }[f.meth] || f.meth))
    + (f.at ? ' · ' + new Date(f.at).toLocaleDateString('fr-FR') : '') : '';
  p.innerHTML = `<button type="button" class="un-x" data-act="close" aria-label="Fermer">✕</button>
    <div class="un-ph">${it.logo ? `<img alt="" src="https://s3-symbol-logo.tradingview.com/${esc(it.logo)}--big.svg">` : ''}<div><b>${esc(it.name)}</b><small>${esc(sym)}</small></div>
      <button type="button" class="un-starbtn${it.star ? ' on' : ''}" data-act="star" title="Épingler">${it.star ? '★ Épinglée' : '☆ Épingler'}</button></div>
    <div class="un-kv"><span>Cours</span><b>${px(q.close, ccy)}</b><span>Cette semaine</span><b class="${(q['Perf.W'] || 0) >= 0 ? 'pos' : 'neg'}">${pct(q['Perf.W'])}</b>
      <span>Sur 1 an</span><b class="${(q['Perf.Y'] || 0) >= 0 ? 'pos' : 'neg'}">${pct(q['Perf.Y'])}</b><span>Depuis le plus haut 52 sem.</span><b>${it.drop != null ? pct(it.drop * 100, 0) : '—'}</b>
      <span>Tendance (30 sem.)</span><b>${esc(it.tend)}</b>
      <span>Mon prix juste</span><b>${f ? px(f.juste, ccy) : '<i>pas encore fait</i>'}</b>
      ${f ? `<span>Écart</span><b class="${it.ecart < SOUS ? 'pos' : it.ecart > TROP ? 'neg' : ''}">${pct(it.ecart * 100, 0)}</b>` : ''}</div>
    ${f ? `<p class="un-src">${esc(fsrc)}</p>` : ''}
    ${window.PIPELINE && PIPELINE.actif() ? `<div class="un-plab">Son état</div>${PIPELINE.select(sym, 'big')}` : ''}<div class="un-plab">Sa case</div>
    <div class="un-cbs">${caseBtn('auto', 'Auto (' + autoLab + ')', '#4A9FE0')}${CASES.map(c => caseBtn(c.k, c.name, c.color)).join('')}</div>
    <div class="un-pact"><button type="button" class="un-btn" data-act="analyse">Ouvrir l'analyse</button><button type="button" class="un-btn gold" data-act="valo">${f ? 'Revoir ma valorisation' : 'Faire ma valorisation'}</button></div>`;
  p.hidden = false;
  document.querySelectorAll('#' + PAGE_ID + ' .un-tile.sel').forEach(b => b.classList.remove('sel'));
  document.querySelectorAll('#' + PAGE_ID + ' .un-tile[data-sym="' + CSS.escape(sym) + '"]').forEach(b => b.classList.add('sel'));
}
async function openCompany(sym, page){
  const it = info(sym), tn = trackedName(sym);
  if (tn && typeof selectCompany === 'function') await selectCompany(tn);
  else if (typeof selectTvCompany === 'function') await selectTvCompany(sym, it.name);
  if (typeof switchPage === 'function') switchPage(page);
  window.scrollTo(0, 0);
}
/* ---------- CARTE DE CHALEUR (2026-12-21) : vue de la page + images JPEG (écran 1920×1080, short 1080×1920) + PDF ---------- */
function mixHex(a, b, t){ const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b);
  return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join(''); }
function heatColor(v, lim){ if (!isNum(v)) return '#22282F'; const t = Math.pow(Math.min(1, Math.abs(v) / lim), 0.8); return mixHex('#262C33', v >= 0 ? '#2FA57E' : '#C2434C', t); }
function heatData(){
  const per = HP.find(p => p[0] === U.hp) || HP[0], k = per[0];
  const fams = D.familles.map(f => { const items = f.symbols.map(s => info(s)).sort((a, b) => (b.q[k] ?? -999) - (a.q[k] ?? -999));
    return { f, items, avg: avg(items.map(it => it.q[k])) }; }).sort((a, b) => (b.avg ?? -999) - (a.avg ?? -999));
  return { k, lab: per[1], lim: per[2], fams, all: avg(fams.flatMap(x => x.items.map(it => it.q[k]))), idx: IDX.map(([s, n]) => ({ n, v: idx[s] && idx[s][k] })) };
}
function heatPage(){
  const H = heatData();
  const fam = x => `<section class="un-hf" style="flex:${x.items.length} 1 ${Math.max(240, x.items.length * 46)}px"><header><span>${esc(x.f.court)}</span>
      <em style="background:${heatColor(x.avg, H.lim * 0.6)}">${pct(x.avg)}</em></header><div class="un-hg">${x.items.map(it => { const v = it.q[H.k];
      return `<button type="button" class="un-ht" data-hsym="${esc(it.sym)}" title="${esc(it.name)} · ${esc(it.sym)} · ${pct(v)}" style="background:${heatColor(v, H.lim)}">
        ${it.logo ? `<img alt="" loading="lazy" src="https://s3-symbol-logo.tradingview.com/${esc(it.logo)}--big.svg">` : ''}<b>${esc(short(it.name))}</b><i>${pct(v)}</i></button>`; }).join('')}</div></section>`;
  return `<div class="un-tools un-tools2"><div class="un-seg" role="group" aria-label="Période">${HP.map(p => `<button type="button" class="${H.k === p[0] ? 'on' : ''}" data-hp="${p[0]}">${p[1].replace('Sur ', '').replace('Cette semaine', 'Semaine')}</button>`).join('')}</div>
      <button type="button" class="un-btn" data-act="jpg-ecran" title="Image 1920 × 1080 pour la vidéo">⬇ Image vidéo</button>
      <button type="button" class="un-btn" data-act="jpg-short" title="Image verticale 1080 × 1920 pour un short">⬇ Image short</button>
      <button type="button" class="un-btn" data-act="pdf" title="PDF : carte de chaleur + mes 4 cases">⬇ PDF</button><button type="button" class="un-btn un-gold" data-act="lead" title="Le guide à offrir : les entreprises de l’univers, filière par filière, avec leurs logos (sans tes prix justes)">📘 Guide PDF à offrir</button></div>
    <div class="un-hsum"><span>Wolf Univers ${H.lab.toLowerCase()} : <b class="${(H.all || 0) >= 0 ? 'pos' : 'neg'}">${pct(H.all)}</b></span>${H.idx.map(x => `<span>${x.n} <b class="${(x.v || 0) >= 0 ? 'pos' : 'neg'}">${pct(x.v)}</b></span>`).join('')}
      <span class="un-hleg">Baisse <i></i> Hausse · couleur pleine à ±${H.lim} %</span></div>
    <div class="un-hwrap">${H.fams.map(fam).join('')}</div>
    <p class="un-foot">Chaque entreprise pèse pareil. Variations en devise locale (TradingView). Clique sur une case pour sa fiche.</p>`;
}
function squarify(list, x, y, w, h){
  const tot = list.reduce((s, o) => s + o.v, 0), sc = w * h / tot, items = list.map(o => ({ o, a: o.v * sc })), out = [];
  let row = [], rx = x, ry = y, rw = w, rh = h;
  const worst = (r, len) => { const s = r.reduce((t, o) => t + o.a, 0), mx = Math.max(...r.map(o => o.a)), mn = Math.min(...r.map(o => o.a)); return Math.max(len * len * mx / (s * s), s * s / (len * len * mn)); };
  const lay = () => { if (!row.length) return; const s = row.reduce((t, o) => t + o.a, 0);
    if (rw >= rh){ const cw = s / rh; let yy = ry; row.forEach(r => { const hh = r.a / cw; out.push({ o: r.o, x: rx, y: yy, w: cw, h: hh }); yy += hh; }); rx += cw; rw -= cw; }
    else { const ch = s / rw; let xx = rx; row.forEach(r => { const ww = r.a / ch; out.push({ o: r.o, x: xx, y: ry, w: ww, h: ch }); xx += ww; }); ry += ch; rh -= ch; }
    row = []; };
  while (items.length){ const len = Math.min(rw, rh), it = items[0];
    if (!row.length || worst([...row, it], len) <= worst(row, len)){ row.push(it); items.shift(); } else lay(); }
  lay(); return out;
}
const imgCache = {};
function loadImg(src){
  if (imgCache[src]) return imgCache[src];
  return imgCache[src] = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; let done = false;
    const fin = v => { if (!done){ done = true; res(v); } }; im.onload = () => fin(im); im.onerror = () => fin(null); setTimeout(() => fin(null), 6000); im.src = src; });
}
function rr(g, x, y, w, h, r){ r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function fitText(g, t, maxW){ if (g.measureText(t).width <= maxW) return t; while (t.length > 2 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; }
async function drawHeat(W, Hh, vertical){
  const H = heatData(), c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  try{ await Promise.all(['700 60px "Space Grotesk"', '800 30px "Plus Jakarta Sans"', '400 60px "Anton"'].map(f => document.fonts.load(f))); }catch(e){}
  const logos = {}; await Promise.all(H.fams.flatMap(x => x.items).filter(it => it.logo).map(async it => { logos[it.sym] = await loadImg('https://s3-symbol-logo.tradingview.com/' + it.logo + '--big.svg'); }));
  const wolf = await loadImg(typeof WOLF_LOGO_URL !== 'undefined' ? WOLF_LOGO_URL : 'data/wolf-tete.png');
  const U0 = W / 1920 * (vertical ? 1.55 : 1);   // unité de taille
  const bgG = g.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, W * 1.1); bgG.addColorStop(0, '#2A2550'); bgG.addColorStop(0.6, '#0D1013'); g.fillStyle = '#0D1013'; g.fillRect(0, 0, W, Hh); g.fillStyle = bgG; g.fillRect(0, 0, W, Hh);
  const M = 40 * U0;
  const top = vertical ? 300 * W / 1080 : 150 * W / 1920, foot = vertical ? 120 * W / 1080 : 70 * W / 1920, s = vertical ? W / 1080 : W / 1920;
  // titre
  g.fillStyle = '#F0C877'; g.textBaseline = 'alphabetic';
  g.font = `400 ${vertical ? 96 * s : 72 * s}px Anton, "Space Grotesk", sans-serif`; g.fillText('WOLF UNIVERS', M, (vertical ? 130 : 88) * s);
  g.fillStyle = '#E9EBEE'; g.font = `700 ${vertical ? 44 * s : 32 * s}px "Space Grotesk", sans-serif`;
  const dt = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  g.fillText(`${H.lab} · ${dt}`, M, (vertical ? 190 : 128) * s);
  // résumé : univers vs indices
  const sum = [['Wolf Univers', H.all, '#F0C877'], ...H.idx.map(x => [x.n, x.v, '#C9CED6'])];
  g.font = `800 ${vertical ? 34 * s : 30 * s}px "Plus Jakarta Sans", sans-serif`;
  let sx = vertical ? M : W - M, sy = vertical ? 262 * s : 88 * s;
  if (vertical){ sum.forEach(([n, v, col]) => { const t1 = n + ' ', t2 = pct(v); g.fillStyle = col; g.fillText(t1, sx, sy); const w1 = g.measureText(t1).width; g.fillStyle = (v || 0) >= 0 ? '#4FD1A5' : '#F08A90'; g.fillText(t2, sx + w1, sy); sx += w1 + g.measureText(t2).width + 34 * s; }); }
  else { g.textAlign = 'right'; [...sum].reverse().forEach(([n, v, col]) => { const t2 = pct(v), t1 = n + ' '; g.fillStyle = (v || 0) >= 0 ? '#4FD1A5' : '#F08A90'; g.fillText(t2, sx, sy); const w2 = g.measureText(t2).width; g.fillStyle = col; g.fillText(t1, sx - w2, sy); sx -= w2 + g.measureText(t1).width + 36 * s; }); g.textAlign = 'left'; }
  // carte
  const rects = squarify(H.fams.map(x => ({ v: x.items.length, x })), M, top, W - 2 * M, Hh - top - foot - 10 * s);
  rects.forEach(r => {
    const x = r.o.x, gap = 5 * s, X = r.x + gap / 2, Y = r.y + gap / 2, Wd = r.w - gap, Ht = r.h - gap;
    g.fillStyle = '#12171C'; rr(g, X, Y, Wd, Ht, 14 * s); g.fill();
    const hh = 40 * s; g.font = `700 ${22 * s}px "Space Grotesk", sans-serif`; g.fillStyle = '#E9EBEE'; g.textBaseline = 'middle';
    const pt = pct(x.avg); g.font = `800 ${20 * s}px "Plus Jakarta Sans", sans-serif`; const pw = g.measureText(pt).width + 18 * s;
    g.fillStyle = heatColor(x.avg, H.lim * 0.6); rr(g, X + Wd - pw - 8 * s, Y + 7 * s, pw, hh - 14 * s, 13 * s); g.fill(); g.fillStyle = '#E9EBEE'; g.fillText(pt, X + Wd - pw - 8 * s + 9 * s, Y + hh / 2);
    let fz = 22; const room = Wd - pw - 30 * s; do { g.font = `700 ${fz * s}px "Space Grotesk", sans-serif`; } while (g.measureText(x.f.court).width > room && --fz > 15);
    g.fillText(fitText(g, x.f.court, room), X + 12 * s, Y + hh / 2);
    const ix = X + 6 * s, iy = Y + hh, iw = Wd - 12 * s, ih = Ht - hh - 6 * s, n = x.items.length;
    let best = 1, bs = 0; for (let cc = 1; cc <= n; cc++){ const rws = Math.ceil(n / cc), cw = iw / cc, ch = ih / rws, sc2 = Math.min(cw, ch * 1.25); if (sc2 > bs){ bs = sc2; best = cc; } }
    const cols = best, rows = Math.ceil(n / cols), cw = iw / cols, ch = ih / rows, tg = 3 * s;
    x.items.forEach((it, k) => { const tx = ix + (k % cols) * cw, ty = iy + Math.floor(k / cols) * ch, v = it.q[H.k];
      g.fillStyle = heatColor(v, H.lim); rr(g, tx + tg / 2, ty + tg / 2, cw - tg, ch - tg, 8 * s); g.fill();
      const m = Math.min(cw, ch), cx = tx + cw / 2; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const lr = Math.min(m * 0.2, 34 * s), showLogo = m > 62 * s && logos[it.sym];
      const fsN = Math.max(11 * s, Math.min(17 * s, m * 0.15)), fsP = Math.max(12 * s, Math.min(24 * s, m * 0.2));
      const blockH = (showLogo ? lr * 2 + 8 * s : 0) + fsN + 6 * s + fsP; let yy = ty + (ch - blockH) / 2;
      if (showLogo){ g.save(); g.beginPath(); g.arc(cx, yy + lr, lr, 0, Math.PI * 2); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.clip(); g.drawImage(logos[it.sym], cx - lr, yy, lr * 2, lr * 2); g.restore(); yy += lr * 2 + 8 * s; }
      g.fillStyle = '#F3F4F6'; g.font = `700 ${fsN}px "Plus Jakarta Sans", sans-serif`; g.fillText(fitText(g, short(it.name), cw - 10 * s), cx, yy + fsN);
      g.font = `800 ${fsP}px "Plus Jakarta Sans", sans-serif`; g.fillText(pct(v), cx, yy + fsN + 6 * s + fsP);
      g.textAlign = 'left'; });
  });
  // signature
  g.textBaseline = 'middle'; const fy = Hh - foot / 2; const ws = 44 * s;
  if (wolf) g.drawImage(wolf, M, fy - ws / 2, ws, ws);
  g.fillStyle = '#C9CED6'; g.font = `700 ${22 * s}px "Plus Jakarta Sans", sans-serif`; g.fillText('Wolf Academy Invest', M + ws + 12 * s, fy);
  g.textAlign = 'right'; g.fillStyle = '#8B93A0'; g.font = `500 ${17 * s}px "Plus Jakarta Sans", sans-serif`;
  g.fillText(`${H.fams.reduce((t, x) => t + x.items.length, 0)} entreprises à parts égales · TradingView`, W - M, fy); g.textAlign = 'left';
  return c;
}
function dl(url, name){ const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
async function exportHeat(act, btn){
  const old = btn.textContent; btn.disabled = true; btn.textContent = '⏳ Préparation…';
  try{
    if (vieux) throw new Error('les cours affichés sont une copie, attends la mise à jour');
    const H = heatData(), slug = H.lab.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), day = new Date().toISOString().slice(0, 10);
    if (act === 'jpg-ecran') dl((await drawHeat(1920, 1080, false)).toDataURL('image/jpeg', 0.92), `wolf-univers-${slug}-${day}.jpg`);
    else if (act === 'jpg-short') dl((await drawHeat(1080, 1920, true)).toDataURL('image/jpeg', 0.92), `wolf-univers-short-${slug}-${day}.jpg`);
    else {
      const img = (await drawHeat(2400, 1600, false)).toDataURL('image/jpeg', 0.9);
      const fams = famsAll(), rows = CASES.map(c => { const its = fams.flatMap(x => x.by[c.k].map(it => ({ it, fam: x.f.court })));
        return `<div class="print-section"><h3 style="color:${c.color}">${c.name} · ${its.length}</h3>${its.length ? `<table class="print-table"><thead><tr><th>Entreprise</th><th>Filière</th><th>Cours</th><th>Mon prix juste</th><th>Écart</th><th>Semaine</th></tr></thead><tbody>
          ${its.sort((a, b) => a.it.ecart - b.it.ecart).map(({ it, fam }) => `<tr><td>${it.star ? '★ ' : ''}${esc(short(it.name))}</td><td>${esc(fam)}</td><td>${px(it.q.close, it.q.currency)}</td><td>${it.f ? px(it.f.juste, it.q.currency) : '—'}</td><td>${isNum(it.ecart) ? pct(it.ecart * 100, 0) : '—'}</td><td>${pct(it.q['Perf.W'])}</td></tr>`).join('')}</tbody></table>` : '<p>Aucune.</p>'}</div>`; }).join('');
      const nv = fams.reduce((t, x) => t + x.none.length, 0);
      const body = `<div class="print-section"><img src="${img}" alt="Carte de chaleur" style="width:100%;border-radius:10px"></div>
        <div style="page-break-before:always"></div>${rows}<p style="color:#8B93A0;font-size:11px">${nv} entreprises sans prix juste (à valoriser) ne figurent pas dans les cases.</p>`;
      if (typeof exportSectionAsPdf === 'function') exportSectionAsPdf('Wolf Univers', `${H.lab} · ${new Date().toLocaleDateString('fr-FR')}`, body, null, 'Wolf Univers');
    }
    btn.disabled = false; btn.textContent = old;
  }catch(e){ console.error('Export Wolf Univers', e); btn.disabled = false; btn.textContent = '⚠ Échec : ' + e.message; setTimeout(() => { btn.textContent = old; }, 5000); }
}
/* ---------- GUIDE PDF « Wolf Univers » (lead magnet) ----------
   Pages A4 dessinées sur canvas (les mêmes images servent au PDF et au short du Studio) :
   couverture, les 15 filières, une page par filière (logo, nom, place, pays, capitalisation en €), page « Et maintenant ? ».
   Aucun chiffre perso (ni prix juste, ni case) : c'est un document à donner. */
const LEAD_DESC = [
  ['electrification', 'Câbles, transformateurs, automatismes : les entreprises qui électrifient le monde.'],
  ['semi', 'Des machines aux puces : la chaîne qui fabrique le cerveau de l’électronique.'],
  ['peages', 'Cartes, bourses, données, notations : une commission sur chaque échange.'],
  ['logiciels', 'Des logiciels indispensables, payés chaque année par leurs clients.'],
  ['luxe', 'Des marques rares, des prix qui montent, une clientèle fidèle.'],
  ['certification', 'Tester, contrôler, certifier : un passage obligé dans chaque industrie.'],
  ['courtiers', 'Ils placent les risques des entreprises sans les porter eux-mêmes.'],
  ['dechets', 'Collecter, traiter, nettoyer : des services dont personne ne peut se passer.'],
  ['sante', 'Médicaments, équipements, diagnostics : une demande qui grandit avec l’âge.'],
  ['consommation', 'Ce que l’on achète chaque semaine, quoi qu’il arrive.'],
  ['dividendes', 'Des entreprises solides qui reversent une large part de leurs profits.'],
  ['mineraux', 'Cuivre, lithium, uranium, gaz industriels : les matières de la transition.'],
  ['robotique', 'Automatiser, aller dans l’espace, protéger les données.'],
  ['immobilier', 'Tours, entrepôts, réseaux : des actifs réels loués sur des années.'],
  ['industrie', 'Des leaders discrets, champions mondiaux de leur créneau.']
];
const leadDesc = court => { const n = norm(court).replace(/\s/g, ''); const h = LEAD_DESC.find(([k]) => n.startsWith(k)); return h ? h[1] : ''; };
const PAYS = { 'United States': 'États-Unis', France: 'France', Germany: 'Allemagne', Netherlands: 'Pays-Bas', 'United Kingdom': 'Royaume-Uni', Switzerland: 'Suisse',
  Japan: 'Japon', Taiwan: 'Taïwan', Denmark: 'Danemark', Sweden: 'Suède', Italy: 'Italie', Spain: 'Espagne', Ireland: 'Irlande', Canada: 'Canada', Australia: 'Australie',
  Belgium: 'Belgique', Finland: 'Finlande', Norway: 'Norvège', 'Korea, Republic of': 'Corée du Sud', 'South Korea': 'Corée du Sud', 'Hong Kong': 'Hong Kong', China: 'Chine',
  Luxembourg: 'Luxembourg', Jersey: 'Jersey', Bermuda: 'Bermudes', Israel: 'Israël', Austria: 'Autriche', Portugal: 'Portugal', Brazil: 'Brésil', India: 'Inde', Singapore: 'Singapour' };
let leadMeta = null;
async function loadLeadMeta(){
  if (leadMeta) return leadMeta;
  const syms = D.familles.flatMap(f => f.symbols), out = {};
  for (let i = 0; i < syms.length; i += 150){
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ symbols: { tickers: syms.slice(i, i + 150) }, columns: ['market_cap_basic', 'country', 'description', 'logoid'], price_conversion: { to_currency: 'eur' } }) });
    const j = await r.json(); (j.data || []).forEach(row => { out[row.s] = { cap: row.d[0], pays: row.d[1], nom: row.d[2], logo: row.d[3] }; });
  }
  return leadMeta = out;
}
const capTxt = v => !isNum(v) ? '' : v >= 1e9 ? nf(v / 1e9, v >= 1e11 ? 0 : 1) + ' Md€' : nf(v / 1e6, 0) + ' M€';
const upNoAcc = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const LEAD_W = 1240, LEAD_H = 1754;   // A4 à 150 points par pouce, dessiné ensuite à l'échelle k
const LEAD_LINKS = [
  ['▶', 'Mes analyses chaque semaine', 'YouTube · Wolf Academy Invest', null],
  ['🐺', 'Le Discord des loups', 'masterclass.wolfacademy.fr/discord', 'https://masterclass.wolfacademy.fr/discord'],
  ['📄', 'Mes fiches d’analyse gratuites', 'masterclass.wolfacademy.fr/fiche-analyse', 'https://masterclass.wolfacademy.fr/fiche-analyse']
];

async function drawLeadPages(k = 1.4){
  await loadUniverse(); if (!D) throw new Error('univers introuvable'); if (vieux) await loadQuotes(true);
  const meta = await loadLeadMeta();
  try{ await Promise.all(['700 60px "Space Grotesk"', '800 30px "Plus Jakarta Sans"', '400 60px "Anton"'].map(f => document.fonts.load(f))); }catch(e){}
  const allSyms = D.familles.flatMap(f => f.symbols);
  const logoOf = s => (meta[s] && meta[s].logo) || (quotes[s] && (quotes[s].logoid || quotes[s]['base-currency-logoid'])) || null;
  const logos = {}; await Promise.all(allSyms.filter(logoOf).map(async s => { logos[s] = await loadImg('https://s3-symbol-logo.tradingview.com/' + logoOf(s) + '--big.svg'); }));
  const wolf = await loadImg(typeof WOLF_LOGO_URL !== 'undefined' ? WOLF_LOGO_URL : 'data/wolf-tete.png');
  const nameOf = s => short((meta[s] && meta[s].nom) || (quotes[s] && quotes[s].description) || s.split(':')[1]);
  const fams = D.familles.map((f, i) => ({ f, i, items: f.symbols.slice().sort((a, b) => ((meta[b] || {}).cap || 0) - ((meta[a] || {}).cap || 0)) }));
  const total = allSyms.length, nF = fams.length, pages = [], nPages = nF + 3;
  const month = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const GOLD = '#F0C877', GOLD2 = '#D9A441', INK = '#E9EBEE', DIM = '#8B93A0', CARD = '#151A20';
  const page = () => { const c = document.createElement('canvas'); c.width = Math.round(LEAD_W * k); c.height = Math.round(LEAD_H * k); const g = c.getContext('2d'); g.scale(k, k);
    g.fillStyle = '#0D1013'; g.fillRect(0, 0, LEAD_W, LEAD_H);
    const a = g.createRadialGradient(LEAD_W * 0.95, -80, 0, LEAD_W * 0.95, -80, 1100); a.addColorStop(0, 'rgba(139,127,232,0.38)'); a.addColorStop(1, 'rgba(13,16,19,0)'); g.fillStyle = a; g.fillRect(0, 0, LEAD_W, LEAD_H);
    const b = g.createRadialGradient(LEAD_W * 0.1, LEAD_H + 60, 0, LEAD_W * 0.1, LEAD_H + 60, 900); b.addColorStop(0, 'rgba(217,164,65,0.12)'); b.addColorStop(1, 'rgba(13,16,19,0)'); g.fillStyle = b; g.fillRect(0, 0, LEAD_W, LEAD_H);
    pages.push(c); return g; };
  const font = (w, sz, f) => `${w} ${sz}px ${f === 'A' ? 'Anton, "Space Grotesk", sans-serif' : f === 'S' ? '"Space Grotesk", sans-serif' : '"Plus Jakarta Sans", sans-serif'}`;
  const text = (g, t, x, y, sz, col, w = 700, f = 'B', align = 'left', max = 0) => { g.font = font(w, sz, f); if (max) while (g.measureText(t).width > max && sz > 10){ sz--; g.font = font(w, sz, f); }
    g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); g.textAlign = 'left'; return sz; };
  const wrapLines = (g, t, max) => { const out = []; let line = ''; String(t).split(/\s+/).forEach(w => { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > max && line){ out.push(line); line = w; } else line = tt; }); if (line) out.push(line); return out; };
  const disc = (g, s, cx, cy, r) => { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.clip();
    if (logos[s]) g.drawImage(logos[s], cx - r, cy - r, r * 2, r * 2); else { g.fillStyle = '#20252C'; g.fillRect(cx - r, cy - r, r * 2, r * 2); text(g, upNoAcc(nameOf(s)).slice(0, 2), cx, cy + r * 0.32, r * 0.85, GOLD, 400, 'A', 'center'); }
    g.restore(); };
  const foot = (g, n) => { if (wolf) g.drawImage(wolf, 70, LEAD_H - 92, 44, 44); text(g, 'Wolf Academy Invest · Wolf Univers', 126, LEAD_H - 61, 20, DIM, 700);
    text(g, n + ' / ' + nPages, LEAD_W - 70, LEAD_H - 61, 20, DIM, 700, 'B', 'right'); };

  // 1. couverture
  { const g = page();
    if (wolf) g.drawImage(wolf, 80, 80, 70, 70); text(g, 'WOLF ACADEMY INVEST', 166, 128, 26, INK, 800);
    text(g, 'LA LISTE DU LOUP', 80, 300, 34, GOLD2, 800);
    text(g, 'WOLF', 74, 520, 230, GOLD, 400, 'A'); text(g, 'UNIVERS', 74, 760, 230, INK, 400, 'A');
    text(g, total + ' entreprises de qualité', 80, 860, 52, INK, 800); text(g, 'rangées en ' + nF + ' filières', 80, 930, 52, DIM, 800);
    // mosaïque : les plus grosses de chaque filière, en quinconce
    const pick = []; for (let r = 0; pick.length < 40 && r < 6; r++) fams.forEach(x => { if (x.items[r] && pick.length < 40 && logos[x.items[r]]) pick.push(x.items[r]); });
    const cols = 8, rad = 52, gx = (LEAD_W - 160) / cols, y0 = 1080;
    pick.forEach((s, i) => { const r = Math.floor(i / cols), c = i % cols, cx = 80 + gx * c + gx / 2 + (r % 2 ? gx / 4 : -gx / 4), cy = y0 + r * 118;
      g.save(); g.globalAlpha = 1 - r * 0.13; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; disc(g, s, cx, cy, rad); g.restore(); });
    const fade = g.createLinearGradient(0, 1500, 0, LEAD_H); fade.addColorStop(0, 'rgba(13,16,19,0)'); fade.addColorStop(1, 'rgba(13,16,19,1)'); g.fillStyle = fade; g.fillRect(0, 1500, LEAD_W, LEAD_H - 1500);
    text(g, 'Édition ' + month, 80, LEAD_H - 110, 26, INK, 800); text(g, 'Ceci n’est pas un conseil en investissement : une liste pour chercher, pas pour acheter les yeux fermés.', 80, LEAD_H - 70, 19, DIM, 600); }

  // 2. les filières
  { const g = page(); text(g, 'LES ' + nF + ' FILIÈRES', 80, 170, 96, INK, 400, 'A'); text(g, 'Là où je cherche mes entreprises. Une page pour chacune.', 80, 226, 28, DIM, 700);
    const top = 290, rh = (LEAD_H - 140 - top) / nF;
    fams.forEach((x, j) => { const y = top + j * rh;
      g.fillStyle = j % 2 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.045)'; rr(g, 60, y + 4, LEAD_W - 120, rh - 8, 16); g.fill();
      text(g, String(j + 1).padStart(2, '0'), 84, y + rh * 0.66, 44, GOLD, 400, 'A');
      text(g, x.f.court, 160, y + rh * 0.45, 28, INK, 800, 'B', 'left', 560); text(g, x.items.length + ' entreprises · page ' + (j + 3), 160, y + rh * 0.78, 18, DIM, 700);
      const n = Math.min(5, x.items.length), r = Math.min(30, rh * 0.32); x.items.slice(0, n).forEach((s, i) => disc(g, s, LEAD_W - 100 - (n - 1 - i) * (r * 2.25), y + rh / 2, r)); });
    foot(g, 2); }

  // 3. une page par filière
  fams.forEach((x, j) => { const g = page();
    text(g, String(j + 1).padStart(2, '0'), 74, 210, 170, GOLD, 400, 'A');
    const sz = text(g, upNoAcc(x.f.court), 270, 150, 72, INK, 400, 'A', 'left', LEAD_W - 340);
    g.font = font(600, 26, 'B'); wrapLines(g, leadDesc(x.f.court) || ' ', LEAD_W - 340).slice(0, 2).forEach((l, i) => text(g, l, 272, 196 + i * 34, 26, DIM, 600));
    text(g, x.items.length + ' entreprises · classées par taille', 272, 196 + 2 * 34 + 8, 20, GOLD2, 800);
    const n = x.items.length, cols = n <= 8 ? 2 : 3, rows = Math.ceil(n / cols), top = 330, gap = 18, cw = (LEAD_W - 120 - gap * (cols - 1)) / cols;
    const ch = Math.min(n <= 8 ? 280 : 250, (LEAD_H - 150 - top - gap * (rows - 1)) / rows);
    x.items.forEach((s, i) => { const c = i % cols, r = Math.floor(i / cols), X = 60 + c * (cw + gap), Y = top + r * (ch + gap), m = meta[s] || {};
      g.fillStyle = CARD; rr(g, X, Y, cw, ch, 22); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1.5; rr(g, X, Y, cw, ch, 22); g.stroke();
      const lr = Math.min(54, ch * 0.3); disc(g, s, X + 26 + lr, Y + ch / 2, lr);
      const tx = X + 26 + lr * 2 + 22, tw = cw - (tx - X) - 18;
      g.font = font(800, 28, 'B'); const L = wrapLines(g, nameOf(s), tw).slice(0, 2); const lh = 32, blockH = L.length * lh + 30 + (m.cap ? 30 : 0); let yy = Y + (ch - blockH) / 2 + 26;
      L.forEach((l, li) => text(g, l, tx, yy + li * lh, 28, INK, 800, 'B', 'left', tw)); yy += (L.length - 1) * lh + 32;
      const [bx, tk] = s.split(':'); text(g, [tk, bx, PAYS[m.pays] || m.pays].filter(Boolean).join(' · '), tx, yy, 18, DIM, 700, 'B', 'left', tw);
      if (m.cap) text(g, capTxt(m.cap), tx, yy + 32, 21, GOLD, 800, 'B', 'left', tw); });
    foot(g, j + 3); });

  // 4. et maintenant ?
  const links = [];
  { const g = page(); text(g, 'ET MAINTENANT ?', 80, 260, 120, INK, 400, 'A');
    g.font = font(600, 30, 'B'); wrapLines(g, 'Une liste ne suffit pas : une bonne entreprise achetée trop cher reste un mauvais placement. Chaque semaine, je passe cet univers au crible et je te dis lesquelles entrent dans ma zone d’achat.', LEAD_W - 160)
      .forEach((l, i) => text(g, l, 80, 340 + i * 44, 30, DIM, 600));
    LEAD_LINKS.forEach(([ic, t1, t2, url], i) => { const Y = 620 + i * 230;
      g.fillStyle = CARD; rr(g, 70, Y, LEAD_W - 140, 190, 28); g.fill(); g.strokeStyle = 'rgba(217,164,65,0.45)'; g.lineWidth = 2; rr(g, 70, Y, LEAD_W - 140, 190, 28); g.stroke();
      g.fillStyle = GOLD2; g.beginPath(); g.arc(175, Y + 95, 58, 0, Math.PI * 2); g.fill(); text(g, ic, 175, Y + 115, 54, '#111', 400, 'B', 'center');
      text(g, t1, 265, Y + 85, 40, INK, 800); text(g, t2, 265, Y + 135, 28, GOLD, 700);
      if (url) links.push({ url, x: 70 / LEAD_W, y: Y / LEAD_H, w: (LEAD_W - 140) / LEAD_W, h: 190 / LEAD_H }); });
    if (wolf) g.drawImage(wolf, LEAD_W / 2 - 70, 1340, 140, 140);
    text(g, 'Investis comme un loup : patient, sélectif, discipliné.', LEAD_W / 2, 1540, 30, INK, 800, 'B', 'center');
    text(g, 'Document éducatif. Ceci n’est pas un conseil en investissement. Capitalisations en euros : TradingView, ' + month + '.', LEAD_W / 2, LEAD_H - 70, 18, DIM, 600, 'B', 'center');
  }
  pages.links = links;
  return pages;
}
async function exportLead(btn){
  const old = btn.textContent; btn.disabled = true; btn.textContent = '⏳ Préparation du guide…';
  try{
    const P = await drawLeadPages(1.4), area = document.getElementById('printArea');
    const last = P.length - 1;
    area.innerHTML = P.map((c, i) => `<div class="un-lead-pg"><img src="${c.toDataURL('image/jpeg', 0.9)}" alt="Page ${i + 1}">${i === last ? P.links.map(l => `<a href="${l.url}" style="left:${l.x * 100}%;top:${l.y * 100}%;width:${l.w * 100}%;height:${l.h * 100}%"></a>`).join('') : ''}</div>`).join('');
    area.classList.add('un-lead-print');
    const t0 = document.title; document.title = 'Wolf Univers - la liste du loup';
    const done = () => { document.title = t0; area.classList.remove('un-lead-print'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    await Promise.all([...area.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    btn.disabled = false; btn.textContent = old; window.print();
  }catch(e){ console.error('Guide Wolf Univers', e); btn.disabled = false; btn.textContent = '⚠ Échec : ' + e.message; setTimeout(() => { btn.textContent = old; }, 5000); }
}
window.UNIVERS_EXPORT = { drawHeat, drawLeadPages, heatData: () => heatData(), ready: async () => { await loadUniverse(); if (!D) return false; await Promise.all([Object.keys(quotes).length && Date.now() - quotesAt < 600000 ? null : loadQuotes(false).catch(() => { if (vieux){ quotes = {}; quotesAt = 0; vieux = false; } }), loadFair(false)]); if (!vieux) recordWeek(); return true; } };
function wire(){
  const page = $(PAGE_ID); if (!page || page.dataset.wired) return;
  page.dataset.wired = '1';
  page.addEventListener('click', async e => {
    const t = e.target;
    const m = t.closest('[data-mine]'); if (m){ U.mine = m.dataset.mine === '1'; saveU(); render(); return; }
    const vw = t.closest('[data-view]'); if (vw){ U.view = vw.dataset.view; saveU(); render(); return; }
    const hp = t.closest('[data-hp]'); if (hp){ U.hp = hp.dataset.hp; saveU(); render(); return; }
    const hs = t.closest('[data-hsym]'); if (hs){ openPanel(hs.dataset.hsym); return; }
    const fo = t.closest('[data-fold]'); if (fo){ const i = fo.dataset.fold; if (U.closed[i]) delete U.closed[i]; else U.closed[i] = 1; saveU(); render(); return; }
    const j = t.closest('[data-jump]'); if (j){ const i = j.dataset.jump; if (U.closed[i]){ delete U.closed[i]; saveU(); render(); } const el = $('unFam' + i); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const tile = t.closest('.un-tile'); if (tile){ openPanel(tile.dataset.sym); return; }
    const sc = t.closest('[data-setcase]'); if (sc && sel){ const k = sc.dataset.setcase; placer(sel, k); return; }
    const a = t.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'close'){ sel = null; $('unPanel').hidden = true; document.querySelectorAll('#' + PAGE_ID + ' .un-tile.sel').forEach(b => b.classList.remove('sel')); }
    else if (act === 'star' && sel){ if (U.stars[sel]) delete U.stars[sel]; else U.stars[sel] = 1; saveU(); render(); }
    else if (act === 'fold'){ if (Object.keys(U.closed).length) U.closed = {}; else D.familles.forEach((f, i) => { U.closed[i] = 1; }); saveU(); render(); }
    else if (act === 'undo'){ const u = pile.pop(); if (u) placer(u.sym, null, u); }
    else if (act === 'toast'){ mot = ''; pile = []; render(); }
    else if (act === 'refresh') refresh(true);
    else if (act === 'jpg-ecran' || act === 'jpg-short' || act === 'pdf') exportHeat(act, a);
    else if (act === 'lead') exportLead(a);
    else if (act === 'analyse' && sel) openCompany(sel, 'pageAnalyse');
    else if (act === 'valo' && sel) openCompany(sel, 'pageValorisation');
  });
  const zone = e => { const z = tire && e.target.closest && e.target.closest('[data-case]'); return z && page.contains(z) ? z : null; }, efface = () => page.querySelectorAll('.un-sur').forEach(x => x.classList.remove('un-sur'));
  page.addEventListener('dragstart', e => { const t = e.target.closest && e.target.closest('.un-tile'); if (!t) return; tire = t.dataset.sym; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', tire);
    const im = t.querySelector('.un-logo'); if (im) e.dataTransfer.setDragImage(im, im.offsetWidth / 2, im.offsetHeight / 2); setTimeout(() => page.classList.add('un-tirer'), 0); });
  page.addEventListener('dragover', e => { const z = zone(e); if (!z){ efface(); return; } e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (!z.classList.contains('un-sur')){ efface(); z.classList.add('un-sur'); } });
  page.addEventListener('drop', e => { const z = zone(e); if (!z) return; e.preventDefault(); const s = tire; tire = null; efface(); page.classList.remove('un-tirer'); placer(s, z.dataset.case); });
  page.addEventListener('dragend', () => { tire = null; efface(); page.classList.remove('un-tirer'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sel && $(PAGE_ID) && $(PAGE_ID).classList.contains('active')){ sel = null; const p = $('unPanel'); if (p) p.hidden = true; } });
}
async function refresh(force){
  if (loading) return; loading = true;
  try{
    await Promise.all([loadUniverse(), lireCopie()]); wire(); render();
    if (!D) return; err = null;
    await Promise.all([loadQuotes(force).catch(e => { err = 'TradingView injoignable (' + e.message + ')'; }), loadFair(force)]);
    loading = false; if (!vieux){ recordWeek(); COPIE.garder('univers', { at: quotesAt, quotes, idx, fair }); }
    render(); window.dispatchEvent(new Event('wolf:univers'));
  } finally { loading = false; }
}

// Mémoire des cases semaine par semaine (8 semaines) : sert à « ce qui a changé de case » (Studio › Analyse hebdo).
function weekKey(d = new Date()){ const j = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = j.getUTCDay() || 7; j.setUTCDate(j.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(j.getUTCFullYear(), 0, 1)); return j.getUTCFullYear() + '-S' + String(Math.ceil(((j - y0) / 864e5 + 1) / 7)).padStart(2, '0'); }
window.addEventListener('wolf:pipeline', () => { if ($(PAGE_ID) && $(PAGE_ID).classList.contains('active')) render(); });
function casesNow(){ const cur = {}; if (D) D.familles.flatMap(f => f.symbols).forEach(s => { const k = info(s).kase; if (k) cur[s] = k; }); return cur; }
function recordWeek(){
  if (!D || !Object.keys(quotes).length) return; const cur = casesNow(); if (!Object.keys(cur).length) return;   // prix justes pas encore lus : on n'écrase rien
  U.hist = U.hist || {}; const wk = weekKey(); if (JSON.stringify(U.hist[wk]) === JSON.stringify(cur)) return;
  U.hist[wk] = cur; Object.keys(U.hist).sort().slice(0, -8).forEach(k => { delete U.hist[k]; }); saveU();
}
function changes(){
  const keys = Object.keys(U.hist || {}).sort(), wk = weekKey(), prev = keys.filter(k => k < wk).pop(); if (!prev) return null;
  const before = U.hist[prev], now = casesNow(), out = [];
  new Set(Object.keys(before).concat(Object.keys(now))).forEach(s => { if (before[s] !== now[s]) out.push(Object.assign(info(s), { from: before[s] || null, to: now[s] || null })); });
  return { prev, list: out };
}
window.UNIVERS_UI = { refresh, _info: info, _state: () => ({ D, quotes, fair, U }), CASES, weekKey, changes, casesNow, short,
  setEtat(sym, k){ if (window.PIPELINE && PIPELINE.actif()) return PIPELINE.ancien(sym, k); U.etats = U.etats || {}; if (k) U.etats[sym] = k; else delete U.etats[sym]; saveU(); },   // page Entreprises : « analyse » ou « ecartee »
  etats: () => window.PIPELINE && PIPELINE.actif() ? PIPELINE.anciens() : U.etats || {},
  setView(v){ U.view = v; if ($(PAGE_ID)) render(); },   // pendant le tournage : ne change pas la vue mémorisée
  famOf(sym){ const f = D && D.familles.find(x => x.symbols.includes(sym)); return f ? f.court : null; } };
})();
