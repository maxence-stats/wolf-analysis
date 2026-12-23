/* =====================================================================================================================
   CLASSEMENT DU WOLF UNIVERS (2026-12-21, demande de l'utilisateur)
   Onglet Screener › Classement, limité aux entreprises du Wolf Univers (data/tv-univers.json).
   Deux vues en cartes : 1) ici, 2) dans Wolf Univers depuis le 2026-12-23 (`monterPrix`, vue « Face à mes prix »).
   1) Dividendes : rendement, croissance du dividende sur 5 ans, années de hausse d'affilée, payout ratio (part du bénéfice versée),
      et un verdict d'un coup d'œil (Solide / À surveiller / Fragile). Chiffres : scanner public TradingView (navigateur).
   2) Valorisation : cours face à MES prix justes. D'abord la fiche de Prix par secteur (mêmes chiffres que là-bas et que Wolf Univers,
      avec les 3 scénarios et le prix max à payer) ; sinon les objectifs de l'onglet Valorisation (réglages en cours, puis dernier
      objectif enregistré), scénario RÉALISTE : prix juste = base × multiple, comme la case « Prix si le multiple s'appliquait
      aujourd'hui ». Base : celle que l'utilisateur a corrigée, sinon le chiffre TradingView du jour, ramené par le ratio
      (FCF/action = cours ÷ P/FCF, etc. : même valeur que l'onglet Valorisation, vérifié LVMH 30,43 €, sans souci de devise).
      Une entreprise sans objectif est listée à part (« à valoriser »). Rien d'estimé par l'appli.
   L'ancien Classement (scanner de ~2 600 entreprises) reste dans le code, masqué.
   ===================================================================================================================== */
(function(){
'use strict';
const ROOT = 'cluRoot';
const isNum = v => typeof v === 'number' && isFinite(v);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const norm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9+]+/g, ' ')
  .replace(/\b(sa|se|nv|ag|plc|inc|corp|corporation|company|companies|co|ltd|limited|group|holding|holdings|international|the|class [a-c]|kgaa|asa|ab|oyj|spa|s p a|public)\b/g, ' ')
  .replace(/\s+/g, ' ').trim();
const fr = (v, d = 1) => isNum(v) ? v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const pct = (v, d = 1) => isNum(v) ? (v > 0 ? '+' : '') + fr(v, d) + ' %' : '—';
const COLS = ['description', 'logoid', 'close', 'currency', 'dividends_yield_current', 'dividend_payout_ratio_ttm', 'dividend_payout_ratio_fy', 'continuous_dividend_growth',
  'dps_common_stock_prim_issue_fy_h', 'price_free_cash_flow_ttm', 'price_earnings_ttm', 'price_to_cash_f_operating_activities_ttm',
  'price_book_fq', 'industry', 'sector', 'dps_common_stock_prim_issue_fy', 'country_code_fund', 'enterprise_value_ebitda_current', 'enterprise_value_current', 'market_cap_basic'];
const METH = { fcf: 'FCF', ocf: 'OCF', per: 'PER', ev: 'EV/EBITDA', pb: 'P/B' };
const PREF = 'wolfClassementUnivers';   // simple confort (tri, filière) : pas dans KEYS

let D = null, Q = {}, loadedAt = 0, busy = null;
let P = { sym: {}, nom: {} };   // fiches de Prix par secteur
let S = { sort: 'yield', fam: '', only: 'all', cpte: 'all', src: 'univers', sect: '', valoDir: 1 }, tout = false;   // tout : toutes les cartes, sinon les 24 premières
try { Object.assign(S, JSON.parse(localStorage.getItem(PREF)) || {}); } catch(e){}
delete S.vue;   // la vue des prix est dans Wolf Univers depuis le 2026-12-23
const HOTE_PRIX = 'unPrix'; let proches = true, errPrix = null;   // proches : sans les entreprises trop chères
const saveS = () => { try { localStorage.setItem(PREF, JSON.stringify(S)); } catch(e){} };

// « Tout le marché » (demande du 2026-12-23) : Wolf Univers + les grandes entreprises qui versent un dividende depuis longtemps.
// Taille : 5 Md€ et plus dans les pays du PEA, 10 Md€ ailleurs ; dividende versé au moins 8 des 10 derniers exercices (2020 : beaucoup de banques n'ont rien versé).
const AILLEURS = ['US', 'GB', 'CH', 'CA', 'JP', 'AU'];
const SECT = { 'Finance': 'Finance', 'Utilities': 'Eau, gaz, électricité', 'Energy Minerals': 'Pétrole et gaz', 'Health Technology': 'Santé (pharma, matériel)', 'Health Services': 'Services de santé',
  'Consumer Non-Durables': 'Consommation courante', 'Consumer Durables': 'Autos et biens durables', 'Consumer Services': 'Loisirs, médias, restauration', 'Retail Trade': 'Commerce', 'Distribution Services': 'Distribution en gros',
  'Producer Manufacturing': 'Industrie', 'Industrial Services': 'Construction et services industriels', 'Process Industries': 'Chimie et matériaux', 'Non-Energy Minerals': 'Mines et métaux', 'Electronic Technology': 'Électronique et défense',
  'Technology Services': 'Logiciels et services tech', 'Communications': 'Télécoms', 'Transportation': 'Transport', 'Commercial Services': 'Services aux entreprises', 'Miscellaneous': 'Divers' };
const sectFr = sym => { const s = (Q[sym] || {}).sector; return SECT[s] || s || ''; };
let M = { syms: null, at: 0, busy: null, err: null }, MQ = {};
async function scan(body){
  const res = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('TradingView ne répond pas (' + res.status + ')');
  return (await res.json()).data || [];
}
async function chiffres(syms){
  const q = {};
  for (let i = 0; i < syms.length; i += 200) (await scan({ symbols: { tickers: syms.slice(i, i + 200) }, columns: COLS })).forEach(row => { const o = {}; COLS.forEach((c, k) => { o[c] = row.d[k]; }); q[row.s] = o; });
  return q;
}
let FX = {};   // valeur d'une unité en dollars ; ne sert qu'à l'avertissement « À vérifier »
async function changes(){
  const m = ['EUR', 'GBP', 'CHF', 'CAD', 'JPY', 'AUD', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'HKD'];
  const L = await scan({ symbols: { tickers: m.map(c => 'FX_IDC:' + c + 'USD') }, columns: ['close'] }).catch(() => []);
  L.forEach(r => { if (r.d[0] > 0) FX[r.s.slice(7, 10)] = r.d[0]; });
}
async function loadMarche(force){
  if (!force && M.syms && Date.now() - M.at < 5 * 60 * 1000) return;
  if (M.busy) return M.busy;
  M.busy = (async () => {
    const liste = (pays, taille) => scan({ filter: [{ left: 'country_code_fund', operation: 'in_range', right: pays }, { left: 'is_primary', operation: 'equal', right: true }, { left: 'type', operation: 'equal', right: 'stock' },
      { left: 'market_cap_basic', operation: 'greater', right: taille }, { left: 'dividends_yield_current', operation: 'greater', right: 0 }], columns: ['description'], price_conversion: { to_currency: 'eur' }, range: [0, 3000] });
    const L = (await Promise.all([liste([...PEA_ELIGIBLE_COUNTRIES], 5e9), liste(AILLEURS, 10e9)])).flat();
    if (!L.length) throw new Error('TradingView n’a renvoyé aucune entreprise');
    const uni = new Set(D.familles.flatMap(f => f.symbols)), noms = new Set([...uni].map(s => norm((Q[s] || {}).description)));
    const q = await chiffres(L.filter(r => !uni.has(r.s) && !noms.has(norm(r.d[0]))).map(r => r.s));
    const verse = s => { const h = q[s].dps_common_stock_prim_issue_fy_h; return Array.isArray(h) && h.slice(0, 10).filter(v => v > 0).length >= 8; };
    M.syms = Object.keys(q).filter(verse); MQ = q; Q = Object.assign({}, MQ, Q); M.at = Date.now();
  })();
  try { await M.busy; } finally { M.busy = null; }
}
async function chargerMarche(force){
  M.err = null; render();
  try { await loadMarche(force); } catch(e){ M.err = e.message || 'chargement impossible'; }
  render();
}

async function lireFiches(){
  const F = { sym: {}, nom: {} };
  if (window.PRIX_UI) (await PRIX_UI.pubItems().catch(() => [])).forEach(it => { if (!(it.juste > 0)) return; if (it.sym) F.sym[it.sym] = it; F.nom[norm(it.nom)] = it; });
  return F;
}
let vieux = false;
const quandCours = () => !loadedAt ? '' : (window.WOLF_COPIE ? WOLF_COPIE.quand(loadedAt) : 'à ' + new Date(loadedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })) + (vieux ? busy ? ', mise à jour en cours…' : ' (pas à jour)' : '');
function dessinerTout(){ if (document.getElementById(HOTE_PRIX)) renderPrix(); const r = document.getElementById(ROOT); if (r && r.offsetParent) render(); }
async function load(force){
  if (!force && D && Date.now() - loadedAt < 5 * 60 * 1000) return;
  if (busy) return busy;
  busy = (async () => {
    if (!D && window.WOLF_COPIE){ const c = await WOLF_COPIE.lire('classement'); if (c && c.D && c.Q){ D = c.D; Q = Object.assign({}, MQ, c.Q); P = c.P; FX = c.FX || {}; loadedAt = c.at; vieux = true; dessinerTout(); } }   // dernière copie tout de suite, datée
    let r = await fetch('data/tv-univers.json?_=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) r = await fetch('data/public/tv-univers.json?_=' + Date.now(), { cache: 'no-store' });   // site en ligne : copie publiée
    if (!r.ok) throw new Error('fichier data/tv-univers.json introuvable');
    D = await r.json();
    const syms = [...new Set(D.familles.flatMap(f => f.symbols))];
    const [q] = await Promise.all([chiffres(syms), changes()]);
    const F = await lireFiches();
    if (!Object.keys(q).length) throw new Error('TradingView n’a renvoyé aucun cours');
    P = F; Q = Object.assign({}, MQ, q); loadedAt = Date.now(); vieux = false; if (window.WOLF_COPIE) WOLF_COPIE.garder('classement', { at: loadedAt, D, Q: q, P, FX });
  })();
  try { await busy; } finally { busy = null; }
}

/* ---------- noms et logos ---------- */
function trackedName(sym){
  if (typeof companies === 'undefined') return null;
  for (const n of Object.keys(companies)){ const h = companies[n], l = h && h[h.length - 1]; if (l && (l.ticker === sym || l.tvSymbol === sym)) return n; }
  return null;
}
function displayName(sym, q = Q[sym]){
  const tn = trackedName(sym); if (tn) return tn;
  const d = (q || {}).description || sym.split(':')[1];
  return d.replace(/\s+(Inc\.?|Corporation|Corp\.?|plc|PLC|SE|S\.A\.|SA|N\.V\.|AG|Limited|Ltd\.?|Company|Companies, Inc\.)$/i, '').replace(/,$/, '');
}
const logoUrl = sym => { const l = (Q[sym] || {}).logoid; return l ? 'https://s3-symbol-logo.tradingview.com/' + l + '--big.svg' : ''; };
const logoHtml = sym => { const u = logoUrl(sym); return u ? `<img class="clu-logo" src="${u}" alt="" loading="lazy">` : `<span class="clu-logo clu-ini">${esc(displayName(sym).slice(0, 1))}</span>`; };
const famOf = sym => { const i = D.familles.findIndex(f => f.symbols.includes(sym)); return i < 0 ? null : { i, court: D.familles[i].court || D.familles[i].titre }; };

/* ---------- 1) dividendes ---------- */
function divRow(sym, q = Q[sym]){
  if (!q) return null;
  const y = q.dividends_yield_current; if (!isNum(y) || y <= 0) return null;
  const h = Array.isArray(q.dps_common_stock_prim_issue_fy_h) ? q.dps_common_stock_prim_issue_fy_h : [];
  const g5 = isNum(h[0]) && isNum(h[5]) && h[5] > 0 && h[0] > 0 ? (Math.pow(h[0] / h[5], 1 / 5) - 1) * 100 : null;
  const yrs = isNum(q.continuous_dividend_growth) ? q.continuous_dividend_growth : null;
  // Part du bénéfice versée : champ TradingView 12 mois, sinon dernier exercice, sinon rendement × PER (= dividende ÷ BPA, même chose). PER absent ou négatif
  // = bénéfice nul ou en perte sur 12 mois : rien à afficher, et jamais « Solide ».
  const pe = q.price_earnings_ttm, loss = !(isNum(pe) && pe > 0);
  const pay = isNum(q.dividend_payout_ratio_ttm) && q.dividend_payout_ratio_ttm > 0 ? q.dividend_payout_ratio_ttm
    : isNum(q.dividend_payout_ratio_fy) && q.dividend_payout_ratio_fy > 0 ? q.dividend_payout_ratio_fy : (!loss ? y * pe : null);
  // Verdict « d'un coup d'œil » : Solide = versement couvert (≤ 70 % du bénéfice), dividende en hausse sur 5 ans (≥ 3 %/an)
  // et au moins 5 hausses d'affilée ; Fragile = plus de 90 % du bénéfice versé ou dividende en baisse sur 5 ans.
  // Foncière cotée (REIT) : elle reverse par construction l'essentiel de son bénéfice (amortissements énormes) -> la part
  // versée du bénéfice comptable ne dit rien ; jugée seulement sur la hausse du dividende.
  const reit = /real estate investment trust/i.test(q.industry || '');
  const payOk = reit ? true : pay != null && pay <= 70, payBad = !reit && pay != null && pay > 90;
  let v = 'mid';
  if (payBad || (g5 != null && g5 < 0)) v = 'bad';
  else if (payOk && g5 != null && g5 >= 3 && yrs != null && yrs >= 5) v = 'good';
  // Rendement peut-être gonflé : versements des 12 derniers mois bien au-dessus du dernier exercice, ou dernier exercice très au-dessus des 3 d'avant.
  // L'historique est dans la monnaie des comptes, pas toujours celle du cours : TradingView donne aussi le dernier dividende en dollars, le rapport des deux
  // dit quelle est cette monnaie. Comparé seulement si c'est celle du cours (à 15 % près : change d'une autre date, et plus près d'elle que du dollar).
  const tx = q.currency === 'USD' ? 1 : q.currency === 'GBX' ? FX.GBP : FX[q.currency], rap = h[0] > 0 ? q.dps_common_stock_prim_issue_fy / h[0] : 0, loin = t => Math.abs(Math.log(rap / t));
  const meme = tx > 0 && rap > 0 && loin(tx) < 0.15 && loin(tx) <= loin(1);
  const yEx = meme && q.close > 0 ? h[0] / q.close * (q.currency === 'GBX' ? 1e4 : 100) : null, avant = h.slice(1, 4).filter(x => x > 0).sort((a, b) => a - b);
  let alerte = '';
  if (y >= 2 && yEx != null && y > yEx * 1.25) alerte = `À vérifier : environ ${fr(yEx, yEx < 2 ? 1 : 0)} % sur le dernier exercice`;
  else if (y >= 2 && avant.length === 3 && h[0] > avant[1] * 1.5) alerte = 'À vérifier : dividende bien plus haut que d’habitude';
  if (alerte && v === 'good') v = 'mid';
  return { sym, y, g5, yrs, pay, loss, reit, v, alerte };
}
const VERD = { good: ['Solide', 'Versé ≤ 70 % du bénéfice, dividende en hausse d\'au moins 3 %/an sur 5 ans, 5 hausses d\'affilée ou plus'],
  mid: ['À surveiller', 'Ni clairement solide, ni fragile : regarde le détail'],
  bad: ['Fragile', 'Plus de 90 % du bénéfice versé, ou dividende en baisse sur 5 ans'] };

/* ---------- 2) valorisation : mes objectifs de prix ---------- */
function objectifIndex(){
  const out = {};
  const put = (nom, o) => { const k = norm(nom); if (!k) return; if (!out[k] || String(o.at || '') > String(out[k].at || '')) out[k] = Object.assign({ nom }, o); };
  const file = (typeof objectifsFile !== 'undefined' && objectifsFile) || {};
  // dernier objectif ENREGISTRÉ
  const saved = file.objectifs || (typeof objectifsStore !== 'undefined' ? objectifsStore : {}) || {};
  Object.entries(saved).forEach(([nom, l]) => { const e = Array.isArray(l) && l[l.length - 1]; const r = e && e.scenarios && e.scenarios.realiste;
    if (r && isNum(+r.multiple)) put(nom, { meth: e.metric || 'fcf', mult: +r.multiple, cagr: +r.cagr, rachat: +r.rachat || 0, base: isNum(+r.fcf) && r.fcf !== null && r.fcf !== '' ? +r.fcf : null, at: e.date || '', kind: 'enregistré' }); });
  // réglages EN COURS (prioritaires : repris en premier par l'onglet Valorisation), méthode réglée le plus récemment
  Object.entries(file.courant || {}).forEach(([nom, ms]) => {
    let best = null;
    Object.entries(ms || {}).forEach(([m, e]) => { const r = e && e.scenarios && e.scenarios.realiste; if (!r || !isNum(+r.multiple) || r.multiple === null) return;
      if (!best || String(e.at || '') > String(best.at || '')) best = { meth: m, mult: +r.multiple, cagr: r.cagr == null ? NaN : +r.cagr, rachat: +r.rachat || 0, base: r.fcf != null && r.fcf !== '' && isNum(+r.fcf) ? +r.fcf : null, at: e.at || '', kind: 'en cours' }; });
    if (best){ const k = norm(nom); out[k] = Object.assign({ nom }, best); }   // toujours prioritaire sur l'enregistré
  });
  return out;
}
function findObjectif(idx, sym, q = Q[sym]){
  const cands = [trackedName(sym), (q || {}).description, displayName(sym, q)].filter(Boolean).map(norm).filter(Boolean);
  for (const c of cands) if (idx[c]) return idx[c];
  for (const c of cands){ if (c.length < 4) continue;
    const k = Object.keys(idx).find(k => k.length >= 4 && (k.startsWith(c + ' ') || c.startsWith(k + ' '))); if (k) return idx[k]; }
  return null;
}
// Fiche de Prix par secteur ; saisie en livres et cours en pence : ramenée en pence.
function fichePrix(sym, q = Q[sym], F = P){
  const it = F.sym[sym] || [trackedName(sym), q.description, displayName(sym, q)].filter(Boolean).map(n => F.nom[norm(n)]).find(Boolean); if (!it || !isNum(q.close)) return null;
  const k = q.currency === 'GBX' && it.juste * 30 < q.close ? 100 : 1, sc = {}; ['pess', 'real', 'opt'].forEach(s => { sc[s] = it.sc[s] > 0 ? { juste: it.sc[s] * k } : null; });
  return { juste: it.juste * k, ecart: (q.close / (it.juste * k) - 1) * 100, sc, max: it.max > 0 ? it.max * k : null, p5: it.p5 > 0 ? it.p5 * k : null, cagr: parseFloat(String(((it.saisie || {}).real || {}).cagr).replace(',', '.')), src: 'Prix par secteur', at: it.maj };
}
function fairOf(sym, o, q = Q[sym]){
  if (!q || !isNum(q.close) || !o || !(o.mult > 0)) return null;
  const close = q.close, gbx = q.currency === 'GBX';
  let juste = null, src = '', p5 = null; const crois = Math.pow(1 + o.cagr / 100, 5);
  // base corrigée par l'utilisateur (champ de la carte, ou FCF/OCF/BPA « actuel » modifié dans le résumé)
  let base = o.base;
  try { const ov = typeof valorisationFcfOverrides !== 'undefined' && valorisationFcfOverrides[o.nom]; if (base == null && ov && isNum(ov[o.meth])) base = ov[o.meth]; } catch(e){}
  if (base != null && o.meth !== 'ev'){
    juste = base * o.mult; if (gbx && juste * 30 < close) juste *= 100; src = 'base corrigée';
  } else if (o.meth === 'fcf' && q.price_free_cash_flow_ttm > 0) juste = close * o.mult / q.price_free_cash_flow_ttm;
  else if (o.meth === 'per' && q.price_earnings_ttm > 0) juste = close * o.mult / q.price_earnings_ttm;
  else if (o.meth === 'ocf' && q.price_to_cash_f_operating_activities_ttm > 0) juste = close * o.mult / q.price_to_cash_f_operating_activities_ttm;
  else if (o.meth === 'pb' && q.price_book_fq > 0) juste = close * o.mult / q.price_book_fq;
  else if (o.meth === 'ev' && q.enterprise_value_ebitda_current > 0 && q.enterprise_value_current > 0 && q.market_cap_basic > 0){
    // (EBITDA × multiple − dette nette) ÷ actions, ramené au cours : tout en rapport, donc sans souci de devise
    const ev = q.enterprise_value_current, mc = q.market_cap_basic;
    juste = close * (o.mult * ev / q.enterprise_value_ebitda_current - (ev - mc)) / mc;
    p5 = close * (o.mult * crois * ev / q.enterprise_value_ebitda_current - (ev - mc)) / mc;
  }
  if (!isNum(juste) || juste <= 0) return null;
  p5 = (p5 == null ? juste * crois : p5) * Math.pow(1 + (o.rachat || 0) / 100, 5);
  return { juste, ecart: (close - juste) / juste * 100, src, p5: p5 > 0 ? p5 : null, cagr: o.cagr };
}

/* ---------- rendu ---------- */
const ccy = sym => { const c = (Q[sym] || {}).currency; return c === 'EUR' ? '€' : c === 'USD' ? '$' : c === 'GBX' ? 'p' : (c || ''); };
const px = (sym, v) => isNum(v) ? fr(v, v >= 100 ? 0 : 2) + ' ' + ccy(sym) : '—';
function famSelect(){
  return `<select class="en-sel big" data-clu="fam" aria-label="Filière"><option value="">Toutes les filières</option>${D.familles.map((f, i) =>
    `<option value="${i}" ${String(S.fam) === String(i) ? 'selected' : ''}>${String(i + 1).padStart(2, '0')} · ${esc(f.court || f.titre)}</option>`).join('')}</select>`;
}
const seg = (key, lab, opts) => `<div class="ck-seg" role="group" aria-label="${lab}">${opts.map(([v, l, t]) => `<button type="button" data-clu="${key}" data-v="${v}" aria-pressed="${String(S[key]) === String(v)}"${t ? ` title="${esc(t)}"` : ''}>${l}</button>`).join('')}</div>`;
// Tout le marché : toutes les cartes d'un coup (à 24, BNP 29e et TotalEnergies 75e semblaient avoir disparu, 2026-12-23).
const LOT = 24, coupe = (L, lot = LOT) => tout ? L : L.slice(0, lot), suite = (n, lot = LOT) => !tout && n > lot ? `<button type="button" class="ck-link" data-clu="tout">Voir les ${n - lot} autres</button>` : '';
const tete = (sym, sous, bout) => `<span class="cl-t">${logoHtml(sym)}<span><b>${esc(displayName(sym))}</b><small>${esc(sous)}</small></span>${bout || ''}</span>`;
const filiere = sym => { const f = famOf(sym); return f ? f.court : sectFr(sym); };

// Compte possible (demande du 2026-12-23) : PEA = siège dans l'UE ou l'EEE (même liste de pays que l'ancien Classement), hors foncières cotées, exclues du PEA.
// Approximation, à vérifier chez le courtier. Pays inconnu : null, visible seulement dans « Les deux ».
function peaOk(sym){
  const q = Q[sym] || {}, c = q.country_code_fund; if (!c) return null;
  return PEA_ELIGIBLE_COUNTRIES.has(c) && !/real estate investment trust/i.test(q.industry || '');
}
// Portefeuille dividendes (js/dividendes.js) : un bouton par carte, et une barre en bas qui mène au portefeuille.
const btnAjout = sym => { if (!window.DIVIDENDES) return ''; const oui = !!DIVIDENDES.nomDe(sym), n = esc(displayName(sym));
  return `<button type="button" class="cl-add" data-clu="ajout" data-v="${esc(sym)}" aria-pressed="${oui}" aria-label="${oui ? 'Retirer ' + n + ' du portefeuille dividendes' : 'Ajouter ' + n + ' au portefeuille dividendes'}">${oui ? '✓ Dans mon portefeuille' : '+ Ajouter au portefeuille'}</button>`; };
const barre = () => window.DIVIDENDES ? DIVIDENDES.barre() : '';
function majAjouts(){
  const root = document.getElementById(ROOT); if (!root) return;
  root.querySelectorAll('.cl-add').forEach(b => { const oui = !!DIVIDENDES.nomDe(b.dataset.v); if (String(oui) !== b.getAttribute('aria-pressed')) b.outerHTML = btnAjout(b.dataset.v); });
  const z = root.querySelector('.cl-bar'); if (z) z.innerHTML = barre();
}
function vueDiv(syms){
  if (S.cpte === 'pea') syms = syms.filter(s => peaOk(s) === true); else if (S.cpte === 'cto') syms = syms.filter(s => peaOk(s) === false);
  let L = syms.map(s => divRow(s)).filter(Boolean); const non = syms.filter(s => Q[s]).length - L.length;
  if (S.only === 'good') L = L.filter(r => r.v === 'good'); else if (S.only === 'y2') L = L.filter(r => r.y >= 2);
  const key = { growth: r => r.g5 == null ? -1e9 : r.g5, years: r => r.yrs == null ? -1 : r.yrs }[S.sort] || (r => r.y); L.sort((a, b) => key(b) - key(a));
  const marche = S.src === 'marche', lot = marche ? Infinity : LOT, nUni = marche ? L.filter(r => famOf(r.sym)).length : 0;
  const carte = (r, i) => {
    const pc = r.reit || r.pay == null ? '' : r.pay <= 70 ? 'g' : r.pay <= 90 ? 'o' : 'r';
    const po = r.pay != null ? fr(r.pay, 0) + ' %' : r.loss ? 'perte' : '—';
    const note = r.reit ? 'Foncière : elle verse presque tout, ce chiffre n’est pas jugé.' : r.loss && r.pay == null ? 'Bénéfice nul ou en perte sur 12 mois' : 'Part du bénéfice versée en dividende';
    return `<div class="ck-card cl-c cl-d"><button type="button" class="cl-in" data-sym="${esc(r.sym)}" title="Ouvrir la fiche">${tete(r.sym, (marche && famOf(r.sym) ? '★ ' : '') + filiere(r.sym), `<span class="cl-k${i < 3 ? ' or' : ''}">${i + 1}</span>`)}
      <span class="cl-y"><b>${fr(r.y, 1)} %</b><span class="cl-v ${r.v}" title="${esc(VERD[r.v][1])}">${VERD[r.v][0]}</span><small>de rendement</small></span>${r.alerte ? `<small class="o" title="Versement exceptionnel ou compté en plus : ce rendement peut ne pas se répéter">${r.alerte}</small>` : ''}
      <span class="cl-3"><span title="${note}"><small>Payout ratio</small><b class="${pc}">${po}</b></span><span title="Croissance du dividende par an sur 5 ans"><small>Croissance</small><b class="${r.g5 == null ? '' : r.g5 < 0 ? 'r' : r.g5 >= 5 ? 'g' : ''}">${pct(r.g5, 1)}</b></span><span title="Années de hausse d’affilée"><small>Hausses</small><b>${r.yrs == null ? '—' : r.yrs + ' an' + (r.yrs > 1 ? 's' : '')}</b></span></span></button>${btnAjout(r.sym)}</div>`; };
  return `<div class="cl-o">${seg('cpte', 'Compte', [['all', 'Les deux', 'Toutes les entreprises'], ['pea', 'PEA', 'Siège dans l’Union européenne, en Norvège, en Islande ou au Liechtenstein, hors foncières cotées'], ['cto', 'CTO seulement', 'Pas possible dans un PEA : États-Unis, Royaume-Uni, Suisse, Canada, Japon… et foncières cotées']])}${seg('sort', 'Classer par', [['yield', 'Rendement'], ['growth', 'Croissance'], ['years', 'Hausses d’affilée']])}${seg('only', 'Garder', [['all', 'Tous'], ['y2', '2 % et plus'], ['good', 'Solides', VERD.good[1]]])}</div>
    <p class="ck-note">${L.length} entreprise${L.length > 1 ? 's' : ''}${marche ? `, dont ${nUni} de Wolf Univers (marquées ★)` : ''}${non ? ', ' + non + ' ne versent pas de dividende' : ''}. ${S.cpte === 'all' ? '' : 'PEA ou CTO : déduit du pays du siège, à vérifier chez ton courtier avant d’acheter. '}<b>Payout ratio</b> : la part du bénéfice versée en dividende. <b class="g">Solide</b> : 70 % ou moins, dividende en hausse d’au moins 3 % par an sur 5 ans et 5 hausses d’affilée. <b class="r">Fragile</b> : plus de 90 %, ou dividende en baisse sur 5 ans. <b>Croissance</b> : par an, sur 5 ans.</p>
    ${L.length ? `<div class="cl-g">${coupe(L, lot).map(carte).join('')}</div>${suite(L.length, lot)}` : '<section class="ck-card"><p style="margin:0">Aucune entreprise pour ce choix.</p></section>'}`;
}

// Ma ligne des prix : le milieu = mon prix juste, chaque logo à sa place ; bornée à ±60 %, les logos trop proches s'empilent.
const BORNE = 60;
function ligneDesPrix(V, large){
  const D0 = 38, R = [], W = Math.max(280, large - 56), pos = V.slice().sort((a, b) => a.f.ecart - b.f.ecart).map(r => { const x = (Math.max(-BORNE, Math.min(BORNE, r.f.ecart)) / BORNE + 1) / 2 * W; let k = R.findIndex(d => x - d >= D0); if (k < 0) k = R.push(0) - 1; R[k] = x; return { r, x, k }; });
  const h = Math.max(2, R.length) * D0 + 14;
  return `<section class="ck-card cl-l"><h2>Où en est le cours face à mon prix juste ?</h2><div class="cl-x" style="height:${h}px"><i style="left:50%"></i>${pos.map(({ r, x, k }) => `<button type="button" data-sym="${esc(r.sym)}" data-page="pageValorisation" style="left:${(x / W * 100).toFixed(2)}%;bottom:${k * D0 + 6}px" title="${esc(displayName(r.sym))} : ${pct(r.f.ecart, 0)}" aria-label="${esc(displayName(r.sym))}, ${pct(r.f.ecart, 0)} face à mon prix juste">${logoHtml(r.sym)}</button>`).join('')}</div>
    <div class="cl-a"><span>${BORNE} % dessous</span><span>30 %</span><b>Mon prix juste</b><span>30 %</span><span>${BORNE} % au-dessus</span></div></section>`;
}
const TROP = 10;   // plus de 10 % au-dessus de mon prix juste = « Trop chère », même limite que les 4 cases
function vueValo(syms, large){
  const idx = objectifIndex(), V = [], sans = [];
  syms.forEach(s => { if (!Q[s]) return; const p = fichePrix(s); if (p) return V.push({ sym: s, f: p, sous: 'Prix par secteur' });
    const o = findObjectif(idx, s), f = o && fairOf(s, o); if (f) V.push({ sym: s, f, sous: 'Valorisation, ' + (METH[o.meth] || o.meth) + ' × ' + fr(o.mult, o.mult % 1 ? 1 : 0) + (f.src ? ', ' + f.src : '') }); else sans.push(s); });
  const chers = proches ? V.filter(r => r.f.ecart > TROP).length : 0; if (chers) V.splice(0, V.length, ...V.filter(r => r.f.ecart <= TROP));
  V.sort((a, b) => S.valoDir * (a.f.ecart - b.f.ecart)); const O = window.PRIX_UI ? PRIX_UI.cible() : null;
  // Couleurs reprises de l'ancien Classement, choisies par l'utilisateur : sous le prix juste en ROUGE, au-dessus en VERT.
  const carte = r => { const f = r.f, c = Q[r.sym].close, e = f.ecart;
    return `<button type="button" class="ck-card cl-c" data-sym="${esc(r.sym)}" data-page="pageValorisation" title="Ouvrir ma valorisation">${tete(r.sym, r.sous)}
      <span class="cl-y"><b class="${e < 0 ? 'r' : 'g'}">${fr(Math.abs(e), 0)} %</b> ${e < 0 ? 'sous mon prix juste' : 'au-dessus du prix juste'}</span>
      <span class="cl-3"><span><small>Cours</small>${px(r.sym, c)}</span><span><small>Mon prix juste</small><b>${px(r.sym, f.juste)}</b></span>${f.max ? `<span><small>Max pour ${O.t}</small>${px(r.sym, f.max)}</span>` : ''}</span>
      ${window.PRIX_UI ? PRIX_UI.reglette(f.sc || { real: f }, c, ccy(r.sym)) : ''}</button>`; };
  const bloc = (t, L) => L.length ? `<h2 class="cl-h">${t} <small>${L.length}</small></h2><div class="cl-g">${coupe(L).map(carte).join('')}</div>${suite(L.length)}` : '', B = [bloc('Sous mon prix juste', V.filter(r => r.f.ecart < 0)), bloc('Au-dessus de mon prix juste', V.filter(r => r.f.ecart >= 0))];
  return (V.length ? ligneDesPrix(V, large) + `<div class="cl-o">${seg('valoDir', 'Ordre', [['1', 'Les moins chères d’abord'], ['-1', 'Les plus chères d’abord']])}${chers ? `<span class="dim">${chers} trop chère${chers > 1 ? 's' : ''}, masquée${chers > 1 ? 's' : ''}</span>` : ''}</div>` + (S.valoDir > 0 ? B : B.reverse()).join('') : `<section class="ck-card"><p style="margin:0">${chers ? 'Tout est trop cher pour ce choix. Clique « Tout voir » pour les afficher.' : 'Aucun prix juste pour ce choix. Fais-les dans Prix par secteur ou dans Valorisation.'}</p></section>`)
    + (sans.length ? `<details class="ck-card cl-s"><summary>${sans.length} entreprise${sans.length > 1 ? 's' : ''} sans prix juste, à valoriser</summary><div class="ck-chips">${sans.map(s => `<button type="button" class="ck-chip" data-sym="${esc(s)}" data-page="pageValorisation" title="Faire ma valorisation">${logoHtml(s)}${esc(displayName(s))}</button>`).join('')}</div></details>` : '');
}

function render(){
  const root = document.getElementById(ROOT); if (!root) return;
  if (!D){ root.innerHTML = '<div class="ck-page"><section class="ck-card"><p class="ck-note" role="status">Lecture du Wolf Univers et des chiffres TradingView…</p></section></div>'; return; }
  const all = [...new Set(D.familles.flatMap(f => f.symbols))], marche = S.src === 'marche';
  let syms = S.fam === '' ? all : (D.familles[+S.fam] || { symbols: [] }).symbols, choix = famSelect(), etat = '';
  if (marche){
    const tous = all.concat(M.syms || []), sects = [...new Set(tous.map(s => (Q[s] || {}).sector).filter(Boolean))].sort((a, b) => (SECT[a] || a).localeCompare(SECT[b] || b, 'fr'));
    syms = S.sect ? tous.filter(s => (Q[s] || {}).sector === S.sect) : tous;
    choix = `<select class="en-sel big" data-clu="sect" aria-label="Secteur"><option value="">Tous les secteurs</option>${sects.map(s => `<option value="${esc(s)}" ${S.sect === s ? 'selected' : ''}>${esc(SECT[s] || s)}</option>`).join('')}</select>`;
    etat = M.err ? `<p class="ck-note err">Le reste du marché n’a pas pu être ${M.syms ? 'mis à jour' : 'chargé'} : ${esc(M.err)}. <button type="button" class="ck-link" data-clu="reload">Réessayer</button></p>`
      : !M.syms ? '<p class="ck-note" role="status">Recherche des grandes entreprises à dividende sur TradingView…</p>' : '<p class="ck-note">Wolf Univers, plus les entreprises de 5 Md€ et plus (10 Md€ hors pays du PEA) qui ont versé un dividende au moins 8 des 10 dernières années.</p>';
  }
  root.innerHTML = `<div class="ck-page cl"><div class="cl-top">${seg('src', 'Entreprises', [['univers', 'Wolf Univers'], ['marche', 'Tout le marché', 'Ajoute les grandes entreprises qui versent un dividende depuis longtemps']])}${choix}
      <span class="dim">${syms.length} entreprises${marche ? '' : ' de Wolf Univers'}, TradingView ${quandCours()}</span><button type="button" class="ck-link" data-clu="reload">Actualiser</button></div>
    ${etat}${marche && !M.syms && !M.err ? '' : vueDiv(syms)}<div class="cl-bar" role="status">${barre()}</div></div>`;
}
// « Face à mes prix », dessinée dans Wolf Univers (js/univers.js, vue « prix ») : même liste, mêmes prix justes, un seul endroit.
function renderPrix(){
  const el = document.getElementById(HOTE_PRIX); if (!el) return;
  if (!D){ el.innerHTML = errPrix ? `<p class="ck-note err">Prix indisponibles : ${esc(errPrix)}. <button type="button" class="ck-link" data-clu="reload">Réessayer</button></p>` : '<p class="ck-note" role="status">Lecture des cours et de mes prix justes…</p>'; return; }
  const all = [...new Set(D.familles.flatMap(f => f.symbols))], syms = S.fam === '' ? all : (D.familles[+S.fam] || { symbols: [] }).symbols, d0 = el.querySelector('.cl-s[open]');
  el.innerHTML = `${errPrix ? `<p class="ck-note err">Cours non mis à jour : ${esc(errPrix)}.</p>` : ''}<div class="cl-top">${famSelect()}${vieux ? `<span class="dim" role="status">Cours ${quandCours()}</span>` : ''}</div>${vueValo(syms, el.clientWidth || 1000)}`;
  if (d0){ const d = el.querySelector('.cl-s'); if (d) d.open = true; }
}
async function monterPrix(p, force){
  proches = p; renderPrix();
  try { await load(force); errPrix = null; } catch(e){ errPrix = e.message || 'chargement impossible'; }
  renderPrix();
}
const dessiner = root => root.id === HOTE_PRIX ? renderPrix() : render();
const racine = t => t.closest && t.closest('#' + ROOT + ', #' + HOTE_PRIX);

async function refresh(force){
  render();
  try { await load(force); }
  catch(e){ const root = document.getElementById(ROOT); if (vieux) return render(); if (root) root.innerHTML = `<div class="ck-page"><section class="ck-card"><p class="ck-note err">Classement indisponible : ${esc(e.message || 'chargement impossible')}. <button type="button" class="ck-link" data-clu="reload">Réessayer</button></p></section></div>`; return; }
  if (S.src === 'marche') await chargerMarche(force); else render();
}
async function open(sym, page){
  const tn = trackedName(sym);
  if (tn && typeof selectCompany === 'function') await selectCompany(tn);
  else if (typeof selectTvCompany === 'function') await selectTvCompany(sym, displayName(sym));
  if (typeof switchPage === 'function') switchPage(page || 'pageAnalyse');
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const root = racine(e.target); if (!root) return;
  const b = e.target.closest('[data-clu]');
  if (b){
    const k = b.dataset.clu;
    if (k === 'reload') return root.id === HOTE_PRIX ? monterPrix(proches, true) : refresh(true);
    if (k === 'ajout'){ const v = b.dataset.v; DIVIDENDES.basculer(v, displayName(v)); majAjouts(); const n = root.querySelector(`.cl-add[data-v="${v}"]`); if (n) n.focus({ preventScroll: true }); return; }
    if (k === 'tout'){ tout = true; return dessiner(root); }
    if (b.tagName === 'BUTTON'){ const v = b.dataset.v; S[k] = k === 'valoDir' ? +v : v; tout = false; saveS(); dessiner(root); const n = root.querySelector(`[data-clu="${k}"][data-v="${v}"]`); if (n) n.focus({ preventScroll: true }); if (k === 'src' && v === 'marche') chargerMarche(false); }
    return;
  }
  const r = e.target.closest('[data-sym]'); if (r) open(r.dataset.sym, r.dataset.page || 'pageAnalyse');
});
document.addEventListener('change', e => { const root = racine(e.target); if (root && e.target.matches('select[data-clu]')){ const k = e.target.dataset.clu; S[k] = e.target.value; tout = false; saveS(); dessiner(root); const n = root.querySelector(`select[data-clu="${k}"]`); if (n) n.focus({ preventScroll: true }); } });

let taille = null;
window.addEventListener('resize', () => { clearTimeout(taille); taille = setTimeout(() => { const r = document.getElementById(HOTE_PRIX); if (D && r && r.offsetParent) renderPrix(); }, 200); });
// Mêmes chiffres et même verdict pour le portefeuille dividendes : { symbole: { nom, logo, sous, d } } ; d = null si elle ne verse rien.
async function lireDividendes(syms){
  const [q] = await Promise.all([chiffres(syms), FX.EUR ? null : changes()]), out = {};
  Object.keys(q).forEach(s => { const x = q[s]; out[s] = { nom: displayName(s, x), logo: x.logoid ? 'https://s3-symbol-logo.tradingview.com/' + x.logoid + '--big.svg' : '', sous: SECT[x.sector] || x.sector || '', cours: x.close, ccy: x.currency === 'EUR' ? '€' : x.currency === 'USD' ? '$' : x.currency === 'GBX' ? 'p' : x.currency || '', d: divRow(s, x), q: x }; });
  return out;
}
// Mon scénario RÉALISTE pour une entreprise : prix dans 5 ans et croissance. Prix par secteur d'abord, puis Valorisation, comme partout ailleurs.
// q : chiffres TradingView (lireDividendes) ; F : lireFiches(). null si rien n'est réglé : l'appli n'invente pas de prix.
function realiste(sym, q, F){
  if (!q || !(q.close > 0)) return null;
  const p = fichePrix(sym, q, F); let x = p && p.p5 && isNum(p.cagr) ? p : null;
  if (!x){ const o = findObjectif(objectifIndex(), sym, q), f = o && isNum(o.cagr) && fairOf(sym, o, q); if (f && f.p5) x = Object.assign({}, f, { src: 'Valorisation, ' + (METH[o.meth] || o.meth) }); }
  return x ? { juste: x.juste, p5: x.p5, cagr: x.cagr, src: x.src } : null;
}
window.CLASSEMENT_UNIVERS = { lireFiches, realiste, lireDividendes, trackedName, open, majAjouts, VERD, refresh, monterPrix, _state: () => ({ D, Q, S }), _objectifs: objectifIndex };
})();
