/* ============================================================
   BLOCS (2026-12-22, voir docs/cockpit.md) : hauts de page simples au-dessus des pages existantes.
   - Fiche entreprise (#ficheTop) : décision, scénarios, concurrentes directes, secteur, étapes de l'analyse.
   - Portefeuille : appelé par js/mes-portefeuilles.js (BLOCS.portefeuille), positions en clair, le reste se déplie.
   - Marché (#marcheTop) : où va l'argent, mes positions de face, mes entreprises en solde.
   - YouTube (#pageYoutube) : programme de la semaine, live en cours, ce qui a bougé.
   Lecture seule. Rien de ce qui existait n'est supprimé : « Chiffres », « Tous les détails » et la suite des pages le montrent.
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit, EN = window.ENTREPRISES_UI;
if (!K || !EN) return;
const $ = id => document.getElementById(id);
const { esc, isNum, nf, sg, px, logo, windOf } = K;
const pc = (v, d = 0) => isNum(v) ? sg(v, d) + '\u00a0%' : '—';
const eur = v => isNum(v) ? v.toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + '\u00a0€' : '—';
const cl = v => !isNum(v) ? '' : v >= 0 ? 'pos' : 'neg';
const bad = (t, act) => `<p class="ck-note err">${esc(t)}. <button type="button" class="ck-link" data-b="${act}">Réessayer</button></p>`;
const COLS = [...new Set(EN.COLS.concat(['Perf.1M', 'Perf.3M', 'price_free_cash_flow_ttm']))];
const Q = {}, QA = {};
async function quotes(syms, force){   // cours et ratios TradingView, gardés 5 minutes
  const need = [...new Set(syms)].filter(s => s && (force || !QA[s] || Date.now() - QA[s] > 5 * 60000));
  for (let i = 0; i < need.length; i += 150){ const o = await K.scan(need.slice(i, i + 150), COLS); Object.keys(o).forEach(s => { Q[s] = o[s]; QA[s] = Date.now(); }); }
}
async function base(){
  const ok = await UNIVERS_EXPORT.ready(); if (!ok) throw new Error('liste Wolf Univers introuvable');
  await K.loadEtf().catch(() => {});
}
const rows = syms => EN.rows(syms, Q);
const btnName = r => `<button type="button" class="en-name" data-open="${esc(r.sym)}">${esc(r.nom)}</button>`;
const co = (r, sub, size = 34) => `<div class="en-co">${logo(r.logo, r.nom, size)}<div>${btnName(r)}${sub ? `<small>${sub}</small>` : ''}</div></div>`;

/* ======================= FICHE ENTREPRISE ======================= */
let fNom = null, fMode = 'chi', fTok = 0;
const symOf = nom => { try { const h = companies[nom], l = h[h.length - 1]; return String(l.ticker || '').includes(':') ? l.ticker : String(l.tvSymbol || '').includes(':') ? l.tvSymbol : null; } catch(e){ return null; } };
const disp = nom => typeof fmpDisplayName === 'function' ? fmpDisplayName(nom) : nom;
function setMode(m){
  const p = $('pageAnalyse'); if (!p) return; fMode = m;
  p.classList.toggle('f-dec', m === 'dec');
  document.querySelectorAll('#ficheTabs [data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === m));
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);   // les graphiques reprennent leur taille
}
async function fiche(nom){
  const el = $('ficheTop'); if (!el || !nom) return;
  const change = nom !== fNom, tok = ++fTok; fNom = nom;
  if (change){ el.innerHTML = `<div class="ck-page"><section class="ck-card"><p class="ck-note" role="status">Lecture de ${esc(disp(nom))}…</p></section></div>`; setMode('chi'); }
  const sym = symOf(nom);
  if (window.PIPELINE) PIPELINE.bandeau(nom, sym);
  if (!sym){ el.innerHTML = '<div class="ck-page"><section class="ck-card"><p class="ck-note">Symbole TradingView inconnu : la décision ne peut pas être affichée. L’onglet « Chiffres » reste disponible.</p></section></div>'; return; }
  try {
    await base(); const D = UNIVERS_UI._state().D, f = D.familles.find(x => x.symbols.includes(sym));
    await quotes([sym]); const riv = await rivales(sym).catch(e => ({ err: e.message }));
    await Promise.all([quotes(riv.L || []), window.FICHES_UI ? FICHES_UI.load().catch(() => {}) : null, window.ATELIER_UI ? ATELIER_UI.ensure().catch(() => {}) : null, MP_UI.preload().catch(() => {})]);
    if (tok !== fTok) return;
    if (!Q[sym]) throw new Error('TradingView ne connaît pas ' + sym);
    drawFiche(el, nom, sym, f, riv);
  } catch(e){ if (tok === fTok) el.innerHTML = `<div class="ck-page"><section class="ck-card">${bad('Décision indisponible : ' + e.message, 'fiche')}</section></div>`; }
}
let PE = null, PEat = 0;
async function perfEtf(){   // performances des fonds sectoriels et du S&P 500 sur 1 mois, 3 mois, 1 an
  if (PE && Date.now() - PEat < 5 * 60000) return PE;
  const T = Object.keys(K.ETF).concat('SPY', Object.keys(K.SUB)), tv = t => K.SUB[t] ? K.SUB[t][0] : 'AMEX:' + t, o = await K.scan(T.map(tv), ['Perf.1M', 'Perf.3M', 'Perf.Y']), r = {};
  T.forEach(t => { r[t] = o[tv(t)] || {}; }); if (!isNum(r.SPY['Perf.3M'])) throw new Error('S&P 500 indisponible');
  PE = r; PEat = Date.now(); return r;
}
function steps(r, nom){
  const fs = window.FICHES_UI ? FICHES_UI.fichesDe(disp(nom)).concat(FICHES_UI.fichesDe(nom)) : [], doc = !!(window.ATELIER_UI && (ATELIER_UI.hasDoc(nom) || ATELIER_UI.hasDoc(disp(nom))));
  const ec = window.ATELIER_UI && ATELIER_UI.hasEcrans && (ATELIER_UI.hasEcrans(nom) || ATELIER_UI.hasEcrans(disp(nom))), pdf = fs[0] && fs[0].pdf;
  const pi = !!(window.PIPELINE && PIPELINE.actif());   // l'état se change alors dans le bandeau Décision
  if ((pi ? r.etat === 'Univers' : r.etat !== 'En analyse') && !r.held && !r.f && !doc && !fs.length) return `<section class="ck-card bl-go"><div><h2>Pas encore analysée</h2><p class="dim">Six étapes : présélection, analyse détaillée, mes prix, décision, diaporama, vidéo.</p></div><button type="button" class="bl-main" data-b="go">C’est parti, je l’analyse</button></section>`;
  const liens = { v2: [['comptes', 'Lire les comptes']], prix: [['valo', r.f ? 'Revoir mes prix' : 'Faire mes prix']], dec: [['these', fs.length ? 'Voir ma fiche' : 'Voir mes fiches']].concat(pdf ? [['pdf', 'Ouvrir le PDF']] : []), diapo: ec ? [['diapo', 'Lancer le diaporama']] : [] };
  return `<section class="ck-card"><div class="ck-top"><h2>Mon analyse</h2>${pi ? '' : r.held ? '<span class="dim">En portefeuille</span>' : r.etat === 'En analyse' ? `<div class="bl-acts"><button type="button" class="ck-link" data-b="fini">Analyse terminée</button><button type="button" class="ck-link" data-b="ecarter">Écarter</button></div>` : r.etat === 'Écartée' ? '<button type="button" class="ck-link" data-b="go">Reprendre l’analyse</button>' : '<button type="button" class="ck-link" data-b="go">Marquer « En analyse »</button>'}</div>
    ${PLANNING.bloc(r.sym, r.nom, r.logo, liens)}</section>`;
}
/* Concurrentes (2026-12-22). Dans l'ordre : mes corrections (`wolfConcurrentes`), puis un groupe de rivales connues (`RIVAUX`), puis même
   métier TradingView et taille proche. Le métier TradingView seul mélange Nike et le luxe ; la filière Wolf Univers mélange assureurs et pétrole. */
const RIVAUX = ['EURONEXT:MC EURONEXT:RMS SIX:CFR EURONEXT:KER MIL:MONC MIL:BC LSE:BRBY', 'NYSE:NKE XETR:ADS NYSE:ONON NYSE:DECK XETR:PUM NASDAQ:LULU', 'EURONEXT:AI NASDAQ:LIN NYSE:APD TSE:4091',
  'EURONEXT:OR NYSE:EL XETR:BEI NYSE:PG LSE:ULVR', 'EURONEXT:SU EURONEXT:LR SIX:ABBN XETR:SIE NYSE:ETN NYSE:HUBB', 'MIL:PRY EURONEXT:NEX OMXCOP:NKT', 'SIX:SGSN EURONEXT:BVI LSE:ITRK EURONEXT:ERF',
  'NYSE:SPGI NYSE:MCO NYSE:MSCI NYSE:FICO NASDAQ:VRSK', 'EURONEXT:ENX XETR:DB1 LSE:LSEG NASDAQ:CME NYSE:ICE NASDAQ:NDAQ', 'NYSE:V NYSE:MA NYSE:AXP EURONEXT:ADYEN NASDAQ:PYPL', 'OMXHEX:KNEBV SIX:SCHP NYSE:OTIS',
  'EURONEXT:ASML EURONEXT:ASM NASDAQ:AMAT NASDAQ:LRCX NASDAQ:KLAC TSE:8035 EURONEXT:BESI', 'EURONEXT:DG EURONEXT:FGR EURONEXT:EN BME:ACS BME:FER', 'EURONEXT:VIE NYSE:WM NYSE:RSG NYSE:WCN', 'NYSE:AJG NYSE:BRO NYSE:AON NYSE:MRSH NASDAQ:WTW', 'EURONEXT:EDEN EURONEXT:PLX NYSE:WEX NYSE:CPAY'].map(x => x.split(' '));
const RV = {}, PLACES = ['NYSE', 'NASDAQ', 'EURONEXT', 'LSE', 'XETR', 'SIX', 'MIL', 'BME', 'OMXSTO', 'OMXCOP', 'OMXHEX', 'OSL', 'TSX', 'TSE'], FLOU = /miscellaneous|^other |^industrial conglomerates|^finance\/rental/i, LSC = 'wolfConcurrentes';
const corr = () => { try { return JSON.parse(localStorage.getItem(LSC)) || {}; } catch(e){ return {}; } };
function corrige(sym, f){ const C = corr(), x = C[sym] = Object.assign({ add: [], del: [] }, C[sym]); f(x); if (!x.add.length && !x.del.length) delete C[sym]; localStorage.setItem(LSC, JSON.stringify(C)); }
let rvEdit = null, rvHits = null, rvErr = null;
async function rivales(sym){
  const me = Q[sym], X = Object.assign({ add: [], del: [] }, corr()[sym]), fin = b => ({ L: X.add.concat(b.L.filter(s => !X.del.includes(s) && !X.add.includes(s)).slice(0, Math.max(0, 6 - X.add.length))), src: b.src, flou: b.flou, mod: X.add.length + X.del.length > 0 });
  if (RV[sym]) return fin(RV[sym]);
  const g = RIVAUX.find(x => x.includes(sym)); if (g) return fin(RV[sym] = { L: g.filter(s => s !== sym), src: 'groupe' });
  if (!me || !me.industry){ if (X.add.length) return fin({ L: [] }); throw new Error('métier inconnu chez TradingView'); }
  const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ columns: ['market_cap_basic', 'exchange'], range: [0, 150], sort: { sortBy: 'market_cap_basic', sortOrder: 'desc' },
    filter: [{ left: 'industry', operation: 'equal', right: me.industry }, { left: 'is_primary', operation: 'equal', right: true }, { left: 'typespecs', operation: 'has', right: ['common'] }, { left: 'exchange', operation: 'in_range', right: PLACES }] }) });
  if (!r.ok) throw new Error('réponse ' + r.status);
  const all = ((await r.json()).data || []).filter(x => isNum(x.d[0])), F = UNIVERS_UI._state().D.familles, fam = F.find(f => f.symbols.includes(sym)), mine = new Set(F.flatMap(f => f.symbols)), self = all.find(x => x.s === sym), cap = self ? self.d[0] : me.market_cap_basic;
  const near = all.filter(x => x.s !== sym).map(x => ({ s: x.s, k: Math.abs(Math.log(x.d[0] / (cap || x.d[0]))) - (fam && fam.symbols.includes(x.s) ? 2 : mine.has(x.s) ? 1 : 0) })).sort((a, b) => a.k - b.k).slice(0, 12).map(x => x.s);
  return fin(RV[sym] = { L: near, src: 'metier', flou: FLOU.test(me.industry) });
}
function rivEdit(sym, riv){   // corriger la liste : retirer, ajouter, revenir au choix automatique
  if (rvEdit !== sym) return `<button type="button" class="ck-link" data-rv="edit">Corriger la liste</button>`;
  return `<form class="bl-rv" data-rvform><label>Ajouter une concurrente<input type="search" name="q" placeholder="Nom de l’entreprise" autocomplete="off"></label><button type="submit" class="bl-dark">Chercher</button><button type="button" class="ck-link" data-rv="fin">Terminé</button>${riv.mod ? '<button type="button" class="ck-link" data-rv="auto">Revenir au choix automatique</button>' : ''}</form>
    ${rvErr ? `<p class="ck-note err" role="status">${esc(rvErr)}</p>` : rvHits ? `<div class="bl-acts">${rvHits.map(x => `<button type="button" class="ck-chip" data-rvadd="${esc(x.symbol)}">${esc(x.name || x.symbol)} <small class="dim">${esc(x.symbol.split(':')[0])}</small></button>`).join('') || '<p class="ck-note">Rien trouvé.</p>'}</div>` : ''}`;
}
// Cotation principale d'abord (Paris pour Sodexo) : la recherche TradingView, seule, propose surtout des places secondaires.
async function chercher(q){
  q = q.trim(); const mots = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), M = mots(q), cle = [...M].sort((a, b) => b.length - a.length)[0]; if (!cle) return [];
  const S = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ columns: ['description'], range: [0, 60], sort: { sortBy: 'market_cap_basic', sortOrder: 'desc' },
    filter: [{ left: 'is_primary', operation: 'equal', right: true }, { left: 'type', operation: 'equal', right: 'stock' }, { left: 'name,description', operation: 'match', right: cle }] }) }).then(r => r.ok ? r.json() : null).catch(() => null);
  const L = ((S && S.data) || []).filter(x => { const W = mots(x.d[0]).concat(mots(x.s.split(':')[1])); return M.every(m => W.some(v => m.length < 3 ? v === m : v.startsWith(m))); }); if (L.length) return L.slice(0, 6).map(x => ({ symbol: x.s, name: x.d[0] }));
  const r = await fetch('/api/tv/search?q=' + encodeURIComponent(q), { cache: 'no-store' }); if (!r.ok) throw new Error('réponse ' + r.status); const j = await r.json(); return (j.results || j.data || []).slice(0, 6);
}
async function rvSearch(q){
  rvErr = null; rvHits = null; if (!q.trim()) return;
  try { rvHits = await chercher(q); } catch(e){ rvErr = 'Recherche impossible : ' + e.message; }
}
function rivalesHtml(sym, riv){
  let peers = '';
  if (riv.L && riv.L.length){
    const P = rows([sym].concat(riv.L.filter(s => Q[s]))), me = P.find(x => x.sym === sym), rest = riv.L.map(s => P.find(x => x.sym === s)).filter(Boolean);
    peers = `<div class="en-scroll"><table class="en-t bl-peer"><thead><tr><th scope="col">Entreprise</th><th scope="col">Écart à mon prix</th><th scope="col">P/FCF</th><th scope="col">Marge</th><th scope="col">Croissance</th><th scope="col">Cours, 1 an</th><th scope="col">Graphique</th></tr></thead><tbody>${[me].concat(rest).map(x => `<tr class="${x.sym === sym ? 'me' : ''}"><th scope="row">${co(x, '', 30)}${rvEdit === sym && x.sym !== sym ? `<button type="button" class="en-rm" data-rvdel="${esc(x.sym)}" aria-label="Retirer ${esc(x.nom)}">Retirer</button>` : ''}</th><td>${x.f ? EN.gapBar(x) : '<span class="dim">À faire</span>'}</td><td class="nw">${x.q.price_free_cash_flow_ttm > 0 ? nf(x.q.price_free_cash_flow_ttm, 1) + 'x' : '—'}</td><td class="nw">${isNum(x.q.operating_margin_ttm) ? nf(x.q.operating_margin_ttm, 0) + '\u00a0%' : '—'}</td><td class="nw">${pc(x.q.total_revenue_cagr_5y)}</td><td class="nw">${pc(x.q['Perf.Y'])}</td><td>${x.sym === sym || !window.FACE_SECTEUR ? '' : `<button type="button" class="ck-chip fs-cmp" data-fsc="${esc(x.sym)}" data-mot="1" aria-label="${esc(x.nom)} sur le graphique" aria-pressed="${FACE_SECTEUR.affichee(sym, x.sym)}">${FACE_SECTEUR.affichee(sym, x.sym) ? 'Affichée' : 'Comparer'}</button>`}</td></tr>`).join('')}</tbody></table></div>
      <p class="dim small">${riv.src === 'groupe' ? 'Rivales directes, choisies à la main dans l’appli.' : 'Même métier selon TradingView, taille proche.'}${riv.mod ? ' Liste corrigée par moi.' : ''} Croissance : ventes par an sur 5 ans.${riv.flou ? ' <b>TradingView range ici des métiers assez différents : compare avec prudence.</b>' : ''}</p>`;
  } else peers = `<p class="ck-note">${riv.err ? 'Concurrentes indisponibles : ' + esc(riv.err) + '.' : 'Aucune concurrente cotée trouvée.'}</p>`;
  return `<h2>Face à ses concurrentes</h2>${peers}${rivEdit(sym, riv)}`;
}
async function majRivales(){   // la liste seule : le graphique et la page ne bougent pas
  const sym = symOf(fNom), tok = fTok, riv = await rivales(sym).catch(e => ({ err: e.message })); await quotes(riv.L || []).catch(e => console.warn('Concurrentes', e));
  if (tok !== fTok || !$('blPeers')) return; $('blPeers').innerHTML = rivalesHtml(sym, riv); if (window.FACE_SECTEUR) FACE_SECTEUR.rivales(sym, riv.L || []);
}
function ajouterRivale(sym, s){ corrige(sym, x => { x.del = x.del.filter(y => y !== s); if (s !== sym && !x.add.includes(s)) x.add.push(s); }); return majRivales(); }
function drawFiche(el, nom, sym, fam, riv){
  const r = rows([sym])[0], q = r.q, c = q.close, up = v => isNum(v) && c > 0 ? (v / c - 1) * 100 : null, e = isNum(r.ecart) ? r.ecart * 100 : null;
  const tag = r.f ? (e < -5 ? ['or', 'Sous mon prix'] : e > 10 ? ['corail', 'Trop chère'] : ['gris', 'Autour de mon prix']) : ['gris', 'Prix juste à faire'];
  const d = q.earnings_release_next_date, dec = `<section class="ck-card gold bl-dec"><h2>Ma décision</h2>${r.f ? `<div class="bl-big">${pc(e)}</div><p>${e < 0 ? 'sous' : 'au-dessus de'} mon prix juste de ${px(r.juste, q.currency)}</p>` : '<p>Tu n’as pas encore de prix juste pour cette entreprise.</p><button type="button" class="bl-dark" data-b="valo">Faire mon prix juste</button>'}
      ${isNum(r.pess) || isNum(r.opt) ? `<dl>${[['Pessimiste', r.pess], ['Réaliste', r.juste], ['Optimiste', r.opt]].filter(x => isNum(x[1])).map(x => `<div><dt>${x[0]}, ${px(x[1], q.currency)}</dt><dd>${pc(up(x[1]))}</dd></div>`).join('')}</dl>${isNum(r.pess) && isNum(r.opt) && r.pess > r.opt ? '<p><b>Scénarios inversés, à vérifier.</b></p>' : ''}` : ''}
      <dl><div><dt>Résultats</dt><dd>${d * 1000 > Date.now() - 864e5 ? new Date(d * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : 'date inconnue'}</dd></div></dl></section>`;
  // Ordre voulu (2026-12-23) : mon graphique, la comparaison, les concurrentes, puis régression, valorisation et tous les chiffres (index.html). La décision a son onglet.
  el.innerHTML = `<div class="ck-page"><div class="bl-vc"><div class="bl-fh"><span class="ck-tag ${tag[0]}">${tag[1]}</span>${r.f ? `<span>Prix juste <b>${px(r.juste, q.currency)}</b>, cours <b class="${e < 0 ? 'pos' : 'neg'}">${pc(e)}</b></span>` : '<button type="button" class="ck-link" data-b="valo">Faire mon prix juste</button>'}${r.w ? `<span class="en-w ${r.w}">${K.WIND[r.w]}</span>` : ''}<span class="dim">${esc(fam ? fam.court : 'Hors Wolf Univers')}, ${r.etat.toLowerCase()}${d * 1000 > Date.now() - 864e5 ? ', résultats le ' + new Date(d * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : ''}</span><button type="button" class="ck-link" data-f="dec">Voir ma décision</button></div>
    <div id="bgSlot"></div><div id="fsSlot" class="fs"></div><section class="ck-card" id="blPeers">${rivalesHtml(sym, riv)}</section></div>
    <div class="bl-vd">${steps(r, nom)}${dec}</div></div>`;
  if (window.BOUGIES) BOUGIES.monter($('bgSlot'), { sym, nom, logo: r.logo, dev: q.currency, pess: r.pess, juste: r.juste, opt: r.opt });
  if (window.FACE_SECTEUR) FACE_SECTEUR.monter($('fsSlot'), { sym, nom, fam, r, riv: riv.L || [] });
}
function ficheClick(b){
  const sym = symOf(fNom), k = b.dataset.b;
  if (k === 'fiche'){ fiche(fNom); return; }
  if (k === 'go'){ const r = rows([sym])[0]; PLANNING.commencer(sym, r.nom, r.logo); fiche(fNom); return; }
  if (k === 'fini'){ PLANNING.clore(sym, true); fiche(fNom); return; }
  if (k === 'ecarter'){ PLANNING.ecarter(sym, rows([sym])[0].nom); fiche(fNom); return; }
  if (k === 'valo'){ switchPage('pageValorisation'); window.scrollTo(0, 0); return; }
  if (k === 'comptes'){ switchPage('pageDocuments'); window.scrollTo(0, 0); return; }
  if (k === 'pdf'){ const f = FICHES_UI.fichesDe(disp(fNom)).concat(FICHES_UI.fichesDe(fNom))[0]; if (f && f.pdf) window.open('/api/atelier/media?f=' + encodeURIComponent(f.pdf), '_blank', 'noopener'); return; }
  if (k === 'these'){ const t = $('fichesThese'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (k === 'diapo') ATELIER_UI.presenter([fNom, disp(fNom)]);
}

/* ======================= PORTEFEUILLE ======================= */
let pfErr = null, pfBusy = false;
let pfSort = 'gain';
const MOIS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'], seur = v => (v >= 0 ? '+' : '−') + eur(Math.abs(v));
function calendrier(G){   // une ligne par année, un mois par colonne : janvier se compare au janvier d'avant
  const Y = [...new Set(G.mois.map(x => x.y))].sort((a, b) => b - a), mx = Math.max(1, ...G.mois.map(x => Math.abs(x.r)).filter(isFinite)), cel = (g, r, miss, t) => `<td class="${cl(g)}" style="background:rgba(${g >= 0 ? '127,198,164' : '236,148,131'},${(0.08 + Math.min(1, Math.abs(r) / mx) * 0.3).toFixed(2)})"${miss ? ' title="Cours manquant : incomplet"' : ''}><b>${seur(g)}${miss ? ' ⚠' : ''}</b><small>${pc(r * 100, 1)}</small></td>`;
  // Une ligne par indice sous chaque année ; masquée si l'indice n'est pas chargé du tout (téléphone).
  const ind = (L, k, l) => { if (!L.some(x => isNum(x[k]))) return ''; const c = v => `<td>${isNum(v) ? pc(v * 100, 1) : '—'}</td>`; return `<tr class="bl-idx"><th scope="row">${l}</th>${MOIS.map((_, i) => { const x = L.find(z => z.m === i + 1); return x ? c(x[k]) : '<td></td>'; }).join('')}${c(L.every(x => isNum(x[k])) ? L.reduce((s, x) => s * (1 + x[k]), 1) - 1 : null)}</tr>`; };
  return `<section class="ck-card"><h2>Mes gains, mois par mois</h2><div class="en-scroll"><table class="bl-cal"><thead><tr><th scope="col">Année</th>${MOIS.map(m => `<th scope="col">${m}</th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${Y.map(y => { const L = G.mois.filter(x => x.y === y); return `<tr><th scope="row">${y}</th>${MOIS.map((_, i) => { const x = L.find(z => z.m === i + 1); return x ? cel(x.gain, x.r, x.miss) : '<td></td>'; }).join('')}${cel(L.reduce((s, x) => s + x.gain, 0), L.reduce((s, x) => s * (1 + x.r), 1) - 1, L.some(x => x.miss))}</tr>${ind(L, 'cac', 'CAC 40')}${ind(L, 'spx', 'S&amp;P 500')}`; }).join('')}</tbody></table></div><p class="dim small">Gain ou perte du mois en euros, puis en pourcentage, sans compter l’argent versé ou retiré.${G.mois.some(x => isNum(x.cac) || isNum(x.spx)) ? ' Les indices comptent les dividendes, comme mon portefeuille. S&amp;P 500 en euros, suivi par le fonds BNP Paribas Easy (ESE).' : ''}</p></section>`;
}
function portefeuille(c, P, cash, pie, G){   // P = positionRows() ; renvoie '' tant que rien n'est prêt côté cours
  const syms = P.map(p => p.sym), ready = syms.every(s => Q[s]) && K.etf() && UNIVERS_UI._state().D;
  if (!ready && !pfErr && !pfBusy){ pfBusy = true;
    (async () => { await base(); await quotes(syms); const miss = syms.filter(s => !Q[s]); miss.forEach(s => { Q[s] = {}; QA[s] = Date.now(); }); if (!K.etf()) throw new Error('fonds sectoriels indisponibles'); })().catch(e => { pfErr = e.message; }).finally(() => { pfBusy = false; MP_UI.render(); }); }
  const tot = c.now.value || 0, R = {}; if (ready) rows(syms).forEach(r => { R[r.sym] = r; });
  const T = P.filter(p => isNum(p.val)), stock = T.reduce((s, p) => s + p.val, 0), cost = T.reduce((s, p) => s + p.p.cost, 0), gain = stock - cost;
  const W = ['dos', 'neutre', 'face'].map(k => { const L = T.filter(p => R[p.sym] && (R[p.sym].w || 'neutre') === k); return { k, L, p: stock ? L.reduce((s, p) => s + p.val, 0) / stock * 100 : 0 }; }).filter(x => x.p > 0.05);
  const wl = { dos: 'dans le dos', neutre: 'neutre', face: 'de face' };
  const nom = p => (R[p.sym] && R[p.sym].q.close ? R[p.sym].nom : p.nom);
  const wait = pfErr ? `<p class="ck-note err">Indisponible : ${esc(pfErr)}. <button type="button" class="ck-link" data-b="pf">Réessayer</button></p>` : '<p class="ck-note" role="status">Calcul en cours…</p>';
  const A = G.all, pos = P.slice().sort((a, b) => pfSort === 'gain' ? (b.pv ?? -1e12) - (a.pv ?? -1e12) : (b.val || 0) - (a.val || 0));
  return `<div class="ck-page bl-pf"><div class="bl-top"><section class="ck-card bl-pie">${pie}</section><div class="bl-side"><section class="ck-card bl-c1"><h2>Valeur</h2><div class="bl-big">${eur(tot)}</div>${A ? `<dl class="bl-mis"><div><dt>J’ai mis</dt><dd>${eur(A.mis)}</dd></div><div><dt>J’ai gagné</dt><dd class="${cl(A.gain)}">${seur(A.gain)}${isNum(A.tri) ? ' <small>' + pc(A.tri, 1) + '</small>' : ''}</dd></div><div><dt>Dont positions actuelles</dt><dd class="${cl(gain)}">${seur(gain)}</dd></div><div><dt>Liquidités</dt><dd>${eur(cash)}</dd></div></dl>` : ''}</section>
    <section class="ck-card bl-c1"><h2>Gagné ou perdu</h2><table class="bl-perf"><thead><tr><th scope="col"><span class="sr">Période</span></th><th scope="col">Gain</th><th scope="col">Rendement</th></tr></thead><tbody>${G.per.map(x => `<tr><th scope="row">${x.l}</th><td class="${cl(x.gain)}">${seur(x.gain)}</td><td>${isNum(x.tri) ? pc(x.tri, 1) : '—'}</td></tr>`).join('')}</tbody></table>
      <p class="dim bl-perf-n">Rendement de mon argent, compté depuis le jour de chaque versement (TRI).</p></section>
    <section class="ck-card bl-c2"><h2>D’où vient le vent</h2>${ready ? `<div class="bl-wind">${W.map(x => `<div style="flex:${Math.max(x.p, 14)} 1 0"><i class="${x.k}"></i><b>${Math.round(x.p)}\u00a0%</b><span>${wl[x.k]}</span><div>${x.L.slice(0, 6).map(p => logo(R[p.sym].logo, nom(p), 26)).join('')}</div></div>`).join('')}</div>` : wait}</section></div></div>
    <div class="ck-top"><h2 class="ck-h">${P.length > 1 ? 'Mes ' + P.length + ' positions' : 'Ma position'}</h2><div class="ck-seg" role="group" aria-label="Trier les positions">${[['gain', 'Par gain'], ['poids', 'Par poids']].map(([k, l]) => `<button type="button" data-pfs="${k}" aria-pressed="${pfSort === k}">${l}</button>`).join('')}</div></div>
    <div class="bl-cards">${pos.map(p => { const r = R[p.sym], ok = isNum(p.pv); return `<section class="ck-card bl-pc ${ok ? cl(p.pv) + '-bg' : ''}"><div class="en-co">${logo((r && r.logo) || p.logo, nom(p), 44)}<div><button type="button" class="en-name" data-open="${esc(p.sym)}">${esc(nom(p))}</button><small>${nf(p.p.qty, p.p.qty % 1 ? 2 : 0)} titre${p.p.qty > 1 ? 's' : ''}, payé ${p.p.qty ? nf(p.p.cost / p.p.qty, 2) + '\u00a0€' : '—'}${p.acc ? ', ' + p.acc : ''}</small></div></div>
      ${ok ? `<div class="bl-pv ${cl(p.pv)}">${seur(p.pv)} <small>${pc(p.pvPct, 1)}</small></div>` : '<div class="bl-pv"><small>Cours manquant</small></div>'}
      <dl class="bl-mis"><div><dt>Valeur</dt><dd>${isNum(p.val) ? eur(p.val) : '—'}</dd></div><div><dt>Poids</dt><dd>${isNum(p.val) && tot ? nf(p.val / tot * 100, 0) + '\u00a0%' : '—'}</dd></div><div><dt>Mon prix juste</dt><dd>${!r ? '…' : r.f && isNum(r.ecart) ? pc(Math.abs(r.ecart) * 100).replace('+', '') + (r.ecart < 0 ? ' en dessous' : ' au-dessus') : `<button type="button" class="ck-link" data-valo="${esc(p.sym)}">À faire</button>`}</dd></div></dl>${r && r.w ? `<span class="en-w ${r.w}">${K.WIND[r.w]}, ${esc(r.vent.nom)}</span>` : ''}</section>`; }).join('')}</div>
    ${calendrier(G)}</div>`;
}

/* ======================= MARCHÉ ======================= */
let mPer = 'Perf.3M', mErr = null; const mOpen = {};
const PER = { 'Perf.1M': '1 mois', 'Perf.3M': '3 mois', 'Perf.Y': '1 an' };
async function marche(){
  const el = $('marcheTop'); if (!el) return; if (!PE) el.innerHTML = '<div class="ck-page"><section class="ck-card"><p class="ck-note" role="status">Lecture des fonds sectoriels…</p></section></div>';
  mErr = null;
  try { await Promise.all([perfEtf(), base()]); await MP_UI.preload().catch(() => {}); await quotes(K.heldAll().concat(UNIVERS_UI._state().D.familles.flatMap(f => f.symbols))); } catch(e){ mErr = e.message; }
  drawMarche();
}
function drawMarche(){
  const el = $('marcheTop'); if (!el) return;
  if (!PE){ el.innerHTML = `<div class="ck-page"><section class="ck-card">${bad('Marché indisponible : ' + mErr, 'marche')}</section></div>`; return; }
  const S = Object.keys(K.ETF).map(t => ({ t, v: isNum(PE[t][mPer]) ? PE[t][mPer] - PE.SPY[mPer] : null })).sort((a, b) => (b.v ?? -99) - (a.v ?? -99)), mx = Math.max(2, ...S.map(s => Math.abs(s.v || 0)));
  const held = K.heldAll().filter(s => Q[s]), H = held.length ? rows(held) : [], bySec = {}; H.forEach(r => { const t = r.vent ? r.vent.t : K.etfOf(r.q.sector, r.q.industry); if (t) (bySec[t] = bySec[t] || []).push(r); });
  const LE = { XLK: 'la technologie', XLV: 'la santé', XLP: 'la conso. de base', XLY: 'la conso. et les loisirs', XLF: 'la finance', XLI: 'l’industrie', XLE: 'l’énergie', XLB: 'les matériaux', XLU: 'les services publics', XLRE: 'l’immobilier', XLC: 'la communication' }, n = s => LE[s.t], topS = S.filter(s => s.v > 1).slice(0, 2), low = S.filter(s => s.v < -1).slice(-2).reverse();
  const face = H.filter(r => r.w === 'face'), D = UNIVERS_UI._state().D, sold = D ? rows(D.familles.flatMap(f => f.symbols).filter(s => Q[s])).filter(EN.isGold).slice(0, 5) : [];
  el.innerHTML = `<div class="ck-page"><header><h1 class="bl-h1">${topS.length ? 'L’argent va vers ' + topS.map(n).join(' et ') : 'Aucun secteur ne se détache'}</h1><p class="dim" style="margin:6px 0 0">${low.length ? 'Il quitte ' + low.map(n).join(' et ') + '. ' : ''}Sur ${PER[mPer]}, face au S&amp;P 500 (${pc(PE.SPY[mPer], 1)}).</p></header><div class="fs-climat ck-card"></div>${mErr ? bad('Données incomplètes : ' + mErr, 'marche') : ''}
    <div class="ck-row"><section class="ck-card bl-m1"><div class="ck-top"><h2>Où va l’argent</h2><div class="ck-seg" role="group" aria-label="Période">${Object.entries(PER).map(([k, l]) => `<button type="button" data-per="${k}" aria-pressed="${k === mPer}">${l}</button>`).join('')}</div></div>
      ${S.map(s => { const kids = Object.keys(K.SUB).filter(k => K.SUB[k][2] === s.t && PE[k] && isNum(PE[k][mPer])).map(k => ({ t: k, v: PE[k][mPer] - PE.SPY[mPer] })).sort((a, b) => b.v - a.v), held = kids.some(k => bySec[k.t]), open = mOpen[s.t] != null ? mOpen[s.t] : held;
        const line = (x, nom, sub) => `<div class="bl-row${sub ? ' sub' : ''}"><span>${sub || !kids.length ? nom : `<button type="button" class="bl-car" data-sec="${s.t}" aria-expanded="${open}">${nom}</button>`}</span><i><u class="${windOf(x.v) || 'neutre'}" style="left:${x.v < 0 ? 50 - Math.min(50, Math.abs(x.v) / mx * 50) : 50}%;width:${Math.min(50, Math.abs(x.v || 0) / mx * 50)}%"></u></i><b>${sg(x.v)}</b><em>${(bySec[x.t] || []).slice(0, 5).map(r => `<button type="button" data-open="${esc(r.sym)}" title="${esc(r.nom)}" aria-label="${esc(r.nom)}">${logo(r.logo, r.nom, 28)}</button>`).join('')}</em></div>`;
        return line(s, K.ETF[s.t]) + (open ? kids.map(k => line(k, K.SUB[k.t][1], true)).join('') : ''); }).join('')}
      <p class="dim small">Écart de chaque fonds sectoriel américain avec le marché, en points. Gris : moins d’un point. Un clic sur un secteur ouvre ses métiers. Les logos sont mes positions, rangées dans leur métier.</p></section>
    <div class="bl-m2"><section class="ck-card"><h2>${face.length ? 'Chez toi, vent de face' : 'Aucune position face au vent'}</h2>${face.map(r => `<div class="bl-li">${co(r, isNum(r.q['Perf.3M']) ? 'Elle : ' + pc(r.q['Perf.3M']) + ' sur 3 mois' : '')}<span class="en-w face">${esc(r.vent.nom)}</span></div>`).join('')}<button type="button" class="ck-ask" data-page="pageMesPortefeuilles">Voir mes positions</button><p class="dim small">Le vent est celui du métier, sur 3 mois. Une entreprise peut monter malgré un vent de face.</p></section>
      <section class="ck-card"><h2>Sous mon prix, vent dans le dos</h2>${sold.length ? sold.map(r => `<div class="bl-li">${co(r, '')}<b class="pos">${pc(r.ecart * 100)}</b></div>`).join('') : '<p class="ck-note">Aucune en ce moment.</p>'}<button type="button" class="ck-ask" data-page="pageEntreprises">Voir les entreprises</button></section></div></div>
    <div id="fsRot" class="fs"></div><h2 class="ck-h">Pour aller plus loin</h2></div>`;
  if (window.FACE_SECTEUR) FACE_SECTEUR.rotation();
}

/* ======================= YOUTUBE ======================= */
let yErr = [];
async function youtube(){
  if (window.PLANNING) PLANNING.page();   // planning et idées : affichés tout de suite, sans attendre les cours
  const el = $('ytReste'); if (!el) return; if (!el.innerHTML.trim()) el.innerHTML = '<div class="ck-page"><section class="ck-card"><p class="ck-note" role="status">Lecture du programme…</p></section></div>';
  yErr = []; let prog = null; const P = window.STUDIO_UI && STUDIO_UI.prog, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  try { if (P){ await STUDIO_UI.ensure(); prog = P.list()[0] || null; } } catch(e){ yErr.push('Programme illisible : ' + e.message); }
  const items = prog ? (prog.port || []).map(x => Object.assign({ k: 'Portefeuille' }, x)).concat((prog.watch || []).map(x => Object.assign({ k: 'À surveiller' }, x))) : [];
  try { await base(); await quotes(items.map(x => x.sym).filter(Boolean).concat(UNIVERS_UI._state().D.familles.flatMap(f => f.symbols))); } catch(e){ yErr.push('Cours indisponibles : ' + e.message); }
  const D = UNIVERS_UI._state().D, all = D ? rows(D.familles.flatMap(f => f.symbols).filter(s => Q[s])).filter(r => isNum(r.q['Perf.W'])).sort((a, b) => b.q['Perf.W'] - a.q['Perf.W']) : [], mv = all.slice(0, 3).concat(all.slice(-3));
  const L = x => { const q = Q[x.sym]; return logo(q && (q.logoid || q['base-currency-logoid']) ? K.tvLogo(q.logoid || q['base-currency-logoid']) : x.logo && /^https?:|^\/|^data:/.test(x.logo) ? x.logo : null, x.name || x.nom, 40); };
  const go = [['pageStudio', 'Studio', 'Miniatures, shorts, analyse hebdo'], ['pagePublications', 'Publications', 'Posts et images'], ['pageTierList', 'Tier List', 'Classer et exporter']];
  el.innerHTML = `<div class="ck-page">${yErr.map(e => bad(e, 'yt')).join('')}
    <div class="ck-row"><section class="ck-card ck-w2"><div class="ck-top"><h2>Analyse hebdo du samedi</h2><button type="button" class="ck-link" data-page="pageVideo">Préparer ma vidéo</button></div>${items.length ? `<div class="bl-prog">${items.map(x => `<div>${L(x)}<div><b>${esc(x.name || x.sym)}</b><small>${x.k}</small></div></div>`).join('')}</div>` : '<p class="ck-note">Choisis tes entreprises dans « Préparer ma vidéo ».</p>'}<button type="button" class="ck-ask" data-page="pageVideo">Modifier le sommaire</button></section></div>
    <div class="bl-go4">${go.map(g => `<button type="button" class="ck-card" data-page="${g[0]}"><b>${g[1]}</b><span>${g[2]}</span></button>`).join('')}</div>
    ${mv.length ? `<section class="ck-card"><h2>Ce qui a bougé cette semaine, pour tes idées de vidéo</h2><div class="bl-mv">${mv.map(r => `<div class="bl-li">${co(r, esc(r.fam || ''))}<b class="${cl(r.q['Perf.W'])}">${pc(r.q['Perf.W'], 1)}</b></div>`).join('')}</div></section>` : ''}</div>`;
}

/* ======================= DOCUMENTS FINANCIERS : à quoi ils servent ======================= */
// Quatre questions, dans l'ordre de l'analyse. Lit seulement les séries TradingView déjà chargées (companies[nom]).
// La dernière ligne de l'année en cours = 12 derniers mois : elle dit si la tendance continue après le dernier exercice clos.
function comptes(nom){
  const el = $('docTop'), H = (companies[nom] || []).filter(x => x.annee); if (!el) return;
  const ttm = H.length > 2 && H[H.length - 1].annee >= new Date().getFullYear() ? H[H.length - 1] : null, R = ttm ? H.slice(0, -1) : H, L = R[R.length - 1];
  if (R.length < 2){ el.innerHTML = '<div class="ck-page"><section class="ck-card"><p class="ck-note">TradingView ne donne pas encore l’historique annuel de cette entreprise : la lecture guidée n’est pas possible. Les 12 derniers mois restent visibles plus bas.</p></section></div>'; return; }
  const cur = pxSym(H[H.length - 1]), B = R.find(x => x.annee === L.annee - 5) || R[0], n = L.annee - B.annee;
  const cagr = k => B[k] > 0 && L[k] > 0 && n > 0 ? (Math.pow(L[k] / B[k], 1 / n) - 1) * 100 : null, ch = k => ttm && isNum(ttm[k]) && isNum(L[k]) && L[k] !== 0 ? (ttm[k] - L[k]) / Math.abs(L[k]) * 100 : null;
  const spark = (k, neg) => { const s = R.concat(ttm || []).filter(x => isNum(x[k])).slice(-11); if (s.length < 3) return ''; const v = s.map(x => x[k]), lo = Math.min(0, ...v), hi = Math.max(0, ...v), h = 64, z = hi - lo || 1;
    return `<div class="bl-sp" role="img" aria-label="${s.map(x => x.annee + ' : ' + nf(x[k], 1)).join(', ')}">${s.map(x => `<i title="${x === ttm ? '12 derniers mois' : x.annee} : ${nf(x[k], 2)}"><u class="${x === ttm ? 'now' : ''}" style="bottom:${(Math.min(0, x[k]) - lo) / z * h}px;height:${Math.max(2, Math.abs(x[k]) / z * h)}px"></u></i>`).join('')}</div><small class="dim">${s[0].annee} à ${ttm ? 'aujourd’hui (en or : 12 derniers mois)' : L.annee}</small>`; };
  const pt = (a, b) => isNum(a) && isNum(b) ? sg(a - b, 1) + ' point' + (Math.abs(a - b) >= 2 ? 's' : '') : '—', per = `par an sur ${n} an${n > 1 ? 's' : ''}`;
  const mk = isNum(L.margeEbitda) ? 'margeEbitda' : 'margeNette', dn = [L, ttm].filter(Boolean).map(x => x.detteEbitda).filter(isNum).pop(), act = cagr('actions');
  const ques = [
    ['L’entreprise grandit-elle\u00a0?', pc(cagr('ca'), 1), 'de ventes ' + per, ttm ? `12 derniers mois : <b class="${cl(ch('ca'))}">${pc(ch('ca'), 1)}</b> face à ${L.annee}` : '', 'ca', 'Sert à juger si ma croissance réaliste est tenable.'],
    ['Gagne-t-elle bien sa vie\u00a0?', isNum(L[mk]) ? nf(L[mk], 1) + '\u00a0%' : '—', (mk === 'margeEbitda' ? 'de marge EBITDA' : 'de marge nette') + ' en ' + L.annee, `<b>${pt(L[mk], B[mk])}</b> depuis ${B.annee}${ttm && isNum(ttm[mk]) ? `, <b>${pt(ttm[mk], L[mk])}</b> depuis la clôture` : ''}`, mk, 'Une marge qui baisse doit me rendre prudent sur le multiple.'],
    ['L’argent rentre-t-il vraiment\u00a0?', isNum(L.fcfParAction) ? nf(L.fcfParAction, 2) + '\u00a0' + cur : '—', 'de FCF par action en ' + L.annee, `<b class="${cl(cagr('fcfParAction'))}">${pc(cagr('fcfParAction'), 1)}</b> ${per}${ttm && isNum(ttm.fcfParAction) ? `, <b>${nf(ttm.fcfParAction, 2)}\u00a0${cur}</b> sur 12 mois` : ''}`, 'fcfParAction', 'C’est la base de mes trois scénarios. S’il saute d’une année à l’autre, je prends une moyenne (méthode cyclique).'],
    ['Est-elle solide\u00a0?', isNum(dn) ? nf(dn, 1) + 'x' : '—', 'de dette sur EBITDA', isNum(act) ? `Nombre d’actions : <b>${pc(act, 1)}</b> ${per}` : 'Nombre d’actions inconnu', 'detteEbitda', 'Dette qui monte ou actions qui augmentent : à noter dans « Je me trompe si ».']];
  const yld = [ttm, L].filter(Boolean).map(x => x.rendementDiv).find(isNum), pay = [L, ttm].filter(Boolean).map(x => x.payoutRatio).find(isNum), pM = R.slice(-10).map(x => x.pFcf).filter(v => isNum(v) && v > 0).sort((a, b) => a - b), med = pM.length > 4 ? (pM[Math.floor((pM.length - 1) / 2)] + pM[Math.ceil((pM.length - 1) / 2)]) / 2 : null, last = H[H.length - 1], pN = last.pFcf > 0 ? last.pFcf : null;
  const dv = isNum(L.dividende) && L.dividende > 0, kp = (t, v, s, c) => `<div><span>${t}</span><b class="${c || ''}">${v}</b><small>${s}</small></div>`;
  const divi = dv ? `<div class="bl-kp">${kp('Payout ratio', isNum(pay) ? nf(pay, 0) + '\u00a0%' : '—', isNum(pay) ? (pay > 100 ? 'plus que tout le bénéfice' : 'du bénéfice versé aux actionnaires') : 'non donné par TradingView', isNum(pay) && pay > 100 ? 'neg' : '')}${kp('Dividende par action', nf(L.dividende, 2) + '\u00a0' + cur, 'versé en ' + L.annee)}${kp('Croissance du dividende', pc(cagr('dividende'), 1), per, cl(cagr('dividende')))}${kp('Rendement', isNum(yld) ? nf(yld, 2) + '\u00a0%' : '—', 'par an, au cours du moment')}</div>` : null;
  ques.push(['Que me rend-elle\u00a0?', isNum(L.dividende) && L.dividende > 0 ? nf(L.dividende, 2) + '\u00a0' + cur : 'Pas de dividende connu', isNum(L.dividende) && L.dividende > 0 ? 'de dividende par action en ' + L.annee : 'l’argent peut servir à grandir ou à racheter des actions', isNum(L.dividende) && L.dividende > 0 ? `<b class="${cl(cagr('dividende'))}">${pc(cagr('dividende'), 1)}</b> ${per}${isNum(pay) ? `, soit ${nf(pay, 0)}\u00a0% du bénéfice` : ''}` : isNum(act) ? `Nombre d’actions : <b>${pc(act, 1)}</b> ${per}` : '', 'dividende', 'Mon rendement à 5 ans ne compte pas le dividende : il s’ajoute.', divi],
    ['Est-elle chère face à son passé\u00a0?', pN ? nf(pN, 1) + 'x' : '—', 'le free cash flow par action, aujourd’hui', med ? `Médiane sur ${pM.length} ans : <b>${nf(med, 1)}x</b>${pN ? `, donc <b class="${pN <= med ? 'pos' : 'neg'}">${pN <= med ? 'moins chère' : 'plus chère'} que d’habitude</b>` : ''}` : 'Historique trop court', 'pFcf', 'Repère pour choisir mon P/FCF réaliste.']);
  const g = [cagr('ca'), cagr('fcfParAction')], T = ttm ? [['Ventes', ch('ca')], ['FCF par action', ch('fcfParAction')], ['Bénéfice par action', ch('eps')]].filter(x => isNum(x[1])) : [], up = T.filter(x => x[1] > 0).length;
  el.innerHTML = `<div class="ck-page"><section class="ck-card gold"><div class="bl-go"><div><h2>À retenir pour ma valorisation</h2><p>${isNum(g[0]) ? `Ventes ${pc(g[0], 1)} et FCF par action ${pc(g[1], 1)} ${per}. ` : ''}${T.length ? (up === T.length ? 'Les 12 derniers mois continuent de monter.' : up ? 'Les 12 derniers mois sont partagés.' : 'Les 12 derniers mois reculent : à comprendre avant de valoriser.') : 'Pas de chiffres sur 12 mois à comparer.'}${ttm && ttm.fcfParAction > 0 && L.fcfParAction > 0 && (ttm.fcfParAction / L.fcfParAction > 1.4 || ttm.fcfParAction / L.fcfParAction < 0.7) ? `<br><b>Attention : le FCF par action est passé de ${nf(L.fcfParAction, 2)} à ${nf(ttm.fcfParAction, 2)}\u00a0${cur} en 12 mois. Ma valorisation part de ce dernier chiffre : est-il normal ou exceptionnel\u00a0?</b>` : ''}</p></div><button type="button" class="bl-main" data-b="valo">Passer à la valorisation</button></div></section>
    <div class="bl-q">${ques.map((x, i) => `<section class="ck-card"><h2>${i + 1}. ${x[0]}</h2>${x[6] || `<div class="bl-big">${x[1]}</div><p>${x[2]}<br>${x[3]}</p>`}${spark(x[4])}<p class="bl-use">${x[5]}</p></section>`).join('')}</div>
    <h2 class="ck-h">Les tableaux complets</h2></div>`;
}

/* ======================= COMPARER : courbes ======================= */
const COL = ['#E0AE4A', '#7FC6A4', '#8FB4D9', '#EC9483', '#C3A6E0', '#F1EFEA'], HC = {};
let cYears = 1;
async function hist(syms, y){
  const from = new Date(Date.now() - y * 365.25 * 864e5).toISOString().slice(0, 10), key = s => s + '|' + y, need = syms.filter(s => !HC[key(s)]);
  if (need.length){ const r = await fetch('/api/tv/history?symbols=' + need.map(encodeURIComponent).join(',') + '&from=' + from + '&adj=1', { cache: 'no-store' }); if (!r.ok) throw new Error('réponse ' + r.status); const j = await r.json(); if (!j.data) throw new Error(j.error || 'réponse vide');
    need.forEach(s => { const b = j.data[s] && j.data[s].bars; HC[key(s)] = b ? b.filter(x => isNum(x[1]) && x[0] * 1000 >= Date.parse(from)) : []; }); }
  return syms.map(s => HC[key(s)]);
}
async function courbes(box, C){
  if (!box || !C.length) return;
  const head = `<div class="ck-top"><h2>Le cours, base 100</h2><div class="ck-seg" role="group" aria-label="Durée">${[1, 3, 5, 10].map(y => `<button type="button" data-cy="${y}" aria-pressed="${y === cYears}">${y} an${y > 1 ? 's' : ''}</button>`).join('')}</div></div>`;
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){ box.innerHTML = '<h2>Le cours, base 100</h2><p class="ck-note">Ce graphique a besoin du serveur du PC : il n’est pas disponible en ligne.</p>'; return; }
  box.innerHTML = head + '<p class="ck-note" role="status">Lecture des cours…</p>'; const tok = box.dataset.tok = String(Math.random());
  try {
    const H = await hist(C.map(r => r.sym), cYears); if (box.dataset.tok !== tok) return;
    const ok = H.map((h, i) => ({ h, r: C[i], col: COL[i] })).filter(x => x.h.length > 1); if (!ok.length) throw new Error('aucun historique');
    const t0 = Math.max(...ok.map(x => x.h[0][0])), t1 = Math.max(...ok.map(x => x.h[x.h.length - 1][0])), S = ok.map(x => { const h = x.h.filter(b => b[0] >= t0), st = Math.max(1, Math.floor(h.length / 260)), p = h.filter((b, i) => i % st === 0 || i === h.length - 1); return Object.assign(x, { p: p.map(b => [b[0], b[1] / h[0][1] * 100]) }); });
    const all = S.flatMap(s => s.p.map(p => p[1])), lo = Math.min(...all), hi = Math.max(...all), W = 1000, HH = 300, X = t => (t - t0) / ((t1 - t0) || 1) * W, Y = v => HH - 10 - (v - lo) / ((hi - lo) || 1) * (HH - 20), miss = C.filter(r => !ok.some(x => x.r === r));
    box.innerHTML = head + `<svg class="ck-curve bl-cv" viewBox="0 0 ${W} ${HH}" preserveAspectRatio="none" role="img" aria-label="${S.map(s => esc(s.r.nom) + ' ' + pc(s.p[s.p.length - 1][1] - 100)).join(', ')}"><path d="M0 ${Y(100)}H${W}" stroke="#56616A" stroke-dasharray="5 6" vector-effect="non-scaling-stroke"/>${S.map(s => `<path d="M${s.p.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${s.col}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
      <div class="ck-leg">${S.map(s => `<span><i style="background:${s.col}"></i>${esc(s.r.nom)} <b>${pc(s.p[s.p.length - 1][1] - 100)}</b></span>`).join('')}</div><p class="dim small">Du ${new Date(t0 * 1000).toLocaleDateString('fr-FR')} à aujourd’hui, chacune dans sa devise.${miss.length ? ' Historique absent : ' + miss.map(r => esc(r.nom)).join(', ') + '.' : ''}</p>`;
  } catch(e){ box.innerHTML = head + bad('Cours indisponibles : ' + e.message, 'courbes'); }
  box._C = C;
}

/* ======================= CLICS ======================= */
document.addEventListener('click', e => {
  const host = e.target.closest && e.target.closest('#docTop,#ficheTop,#ficheTabs,#marcheTop,#pageYoutube,.bl-pf,#enCourbes'); if (!host) return;
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.f){ setMode(d.f); return; }
  if (d.rv || d.rvadd || d.rvdel){ const s = symOf(fNom);
    if (d.rv === 'edit'){ rvEdit = s; rvHits = rvErr = null; } else if (d.rv === 'fin') rvEdit = null; else if (d.rv === 'auto') corrige(s, x => { x.add = []; x.del = []; });
    else if (d.rvadd){ corrige(s, x => { x.del = x.del.filter(y => y !== d.rvadd); if (d.rvadd !== s && !x.add.includes(d.rvadd)) x.add.push(d.rvadd); }); rvHits = null; } else corrige(s, x => { x.add = x.add.filter(y => y !== d.rvdel); if (!x.del.includes(d.rvdel)) x.del.push(d.rvdel); });
    majRivales(); return; }
  if (d.pfs){ pfSort = d.pfs; MP_UI.render(); const n = document.querySelector('[data-pfs="' + pfSort + '"]'); if (n) n.focus(); return; }
  if (d.per){ mPer = d.per; drawMarche(); return; }
  if (d.sec){ mOpen[d.sec] = b.getAttribute('aria-expanded') !== 'true'; drawMarche(); const n = document.querySelector('[data-sec="' + d.sec + '"]'); if (n) n.focus(); return; }
  if (d.cy){ cYears = +d.cy; courbes(host, host._C); return; }
  if (d.yt){ K.go('pageStudio'); setTimeout(() => { if (window.STUDIO_UI) STUDIO_UI.tab(d.yt); }, 400); return; }
  if (host.id === 'pageYoutube' || host.id === 'marcheTop' || host.classList.contains('bl-pf')) if (d.page){ K.go(d.page); return; }
  if (d.open || d.valo){ const s = d.open || d.valo; K.openCompany(s, d.valo ? 'pageValorisation' : 'pageAnalyse', Q[s] && UNIVERS_UI.short(Q[s].description)); return; }
  if (d.b === 'marche'){ marche(); return; } if (d.b === 'yt'){ youtube(); return; } if (d.b === 'courbes'){ courbes(host, host._C); return; }
  if (d.b === 'pf'){ pfErr = null; MP_UI.render(); return; }
  if (d.b){ if (!fNom && typeof activeCompany !== 'undefined') fNom = activeCompany; ficheClick(b); }
});
// Export PDF de la fiche demandé depuis la vue « Décision » : les graphiques doivent d'abord être affichés, sinon ils sortent vides.
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#pageAnalyse [onclick*="exportAnalyseFullAsPdf"]'); if (!t || fMode !== 'dec') return;
  e.stopImmediatePropagation(); e.preventDefault(); setMode('chi'); setTimeout(() => exportAnalyseFullAsPdf(), 900);
}, true);
function onPage(p){ if (p === 'pageMacroSecteur') marche(); else if (p === 'pageYoutube') youtube(); else if (p === 'pageAnalyse' && fNom) fiche(fNom); }
setMode('chi');
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-rvform]'); if (!f) return; e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Recherche…'; rvSearch(f.elements.q.value).then(majRivales); });
window.BLOCS = { _base: base, _quotes: quotes, _rows: rows, comptes, fiche, portefeuille, courbes, onPage, setMode, ajouterRivale, chercher, _Q: Q };
})();
