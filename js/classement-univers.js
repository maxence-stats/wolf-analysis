/* =====================================================================================================================
   CLASSEMENT DU WOLF UNIVERS (2026-12-21, demande de l'utilisateur)
   Onglet Screener › Classement, limité aux entreprises du Wolf Univers (data/tv-univers.json).
   1) Dividendes : rendement, croissance du dividende sur 5 ans, années de hausse d'affilée, part du bénéfice versée,
      et un verdict d'un coup d'œil (Solide / À surveiller / Fragile). Chiffres : scanner public TradingView (navigateur).
   2) Valorisation : cours face à MES objectifs de prix de l'onglet Valorisation (réglages en cours, sinon dernier objectif
      enregistré), scénario RÉALISTE : prix juste = base × multiple, comme la case « Prix si le multiple s'appliquait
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
  'price_book_fq', 'industry', 'enterprise_value_ebitda_current', 'enterprise_value_current', 'market_cap_basic'];
const METH = { fcf: 'FCF', ocf: 'OCF', per: 'PER', ev: 'EV/EBITDA', pb: 'P/B' };
const PREF = 'wolfClassementUnivers';   // simple confort (tri, filière) : pas dans KEYS

let D = null, Q = {}, loadedAt = 0, busy = null;
let S = { sort: 'yield', fam: '', only: 'all', valoDir: 1 };
try { Object.assign(S, JSON.parse(localStorage.getItem(PREF)) || {}); } catch(e){}
const saveS = () => { try { localStorage.setItem(PREF, JSON.stringify(S)); } catch(e){} };

async function load(force){
  if (!force && D && Date.now() - loadedAt < 5 * 60 * 1000) return;
  if (busy) return busy;
  busy = (async () => {
    let r = await fetch('data/tv-univers.json?_=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) r = await fetch('data/public/tv-univers.json?_=' + Date.now(), { cache: 'no-store' });   // site en ligne : copie publiée
    if (!r.ok) throw new Error('fichier data/tv-univers.json introuvable');
    D = await r.json();
    const syms = [...new Set(D.familles.flatMap(f => f.symbols))];
    const q = {};
    for (let i = 0; i < syms.length; i += 200){
      const res = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ symbols: { tickers: syms.slice(i, i + 200) }, columns: COLS }) });
      const j = await res.json();
      (j.data || []).forEach(row => { const o = {}; COLS.forEach((c, k) => { o[c] = row.d[k]; }); q[row.s] = o; });
    }
    Q = q; loadedAt = Date.now();
  })();
  try { await busy; } finally { busy = null; }
}

/* ---------- noms et logos ---------- */
function trackedName(sym){
  if (typeof companies === 'undefined') return null;
  for (const n of Object.keys(companies)){ const h = companies[n], l = h && h[h.length - 1]; if (l && (l.ticker === sym || l.tvSymbol === sym)) return n; }
  return null;
}
function displayName(sym){
  const tn = trackedName(sym); if (tn) return tn;
  const d = (Q[sym] || {}).description || sym.split(':')[1];
  return d.replace(/\s+(Inc\.?|Corporation|Corp\.?|plc|PLC|SE|S\.A\.|SA|N\.V\.|AG|Limited|Ltd\.?|Company|Companies, Inc\.)$/i, '').replace(/,$/, '');
}
const logoUrl = sym => { const l = (Q[sym] || {}).logoid; return l ? 'https://s3-symbol-logo.tradingview.com/' + l + '--big.svg' : ''; };
const logoHtml = sym => { const u = logoUrl(sym); return u ? `<img class="clu-logo" src="${u}" alt="" loading="lazy">` : `<span class="clu-logo clu-ini">${esc(displayName(sym).slice(0, 1))}</span>`; };
const famOf = sym => { const i = D.familles.findIndex(f => f.symbols.includes(sym)); return i < 0 ? null : { i, court: D.familles[i].court || D.familles[i].titre }; };

/* ---------- 1) dividendes ---------- */
function divRow(sym){
  const q = Q[sym]; if (!q) return null;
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
  return { sym, y, g5, yrs, pay, loss, reit, v };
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
    if (r && isNum(+r.multiple)) put(nom, { meth: e.metric || 'fcf', mult: +r.multiple, base: isNum(+r.fcf) && r.fcf !== null && r.fcf !== '' ? +r.fcf : null, at: e.date || '', kind: 'enregistré' }); });
  // réglages EN COURS (prioritaires : repris en premier par l'onglet Valorisation), méthode réglée le plus récemment
  Object.entries(file.courant || {}).forEach(([nom, ms]) => {
    let best = null;
    Object.entries(ms || {}).forEach(([m, e]) => { const r = e && e.scenarios && e.scenarios.realiste; if (!r || !isNum(+r.multiple) || r.multiple === null) return;
      if (!best || String(e.at || '') > String(best.at || '')) best = { meth: m, mult: +r.multiple, base: r.fcf != null && r.fcf !== '' && isNum(+r.fcf) ? +r.fcf : null, at: e.at || '', kind: 'en cours' }; });
    if (best){ const k = norm(nom); out[k] = Object.assign({ nom }, best); }   // toujours prioritaire sur l'enregistré
  });
  return out;
}
function findObjectif(idx, sym){
  const cands = [trackedName(sym), (Q[sym] || {}).description, displayName(sym)].filter(Boolean).map(norm).filter(Boolean);
  for (const c of cands) if (idx[c]) return idx[c];
  for (const c of cands){ if (c.length < 4) continue;
    const k = Object.keys(idx).find(k => k.length >= 4 && (k.startsWith(c + ' ') || c.startsWith(k + ' '))); if (k) return idx[k]; }
  return null;
}
function fairOf(sym, o){
  const q = Q[sym]; if (!q || !isNum(q.close) || !o || !(o.mult > 0)) return null;
  const close = q.close, gbx = q.currency === 'GBX';
  let juste = null, src = '';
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
  }
  if (!isNum(juste) || juste <= 0) return null;
  return { juste, ecart: (close - juste) / juste * 100, src };
}

/* ---------- rendu ---------- */
const ccy = sym => { const c = (Q[sym] || {}).currency; return c === 'EUR' ? '€' : c === 'USD' ? '$' : c === 'GBX' ? 'p' : (c || ''); };
const px = (sym, v) => isNum(v) ? fr(v, v >= 100 ? 0 : 2) + ' ' + ccy(sym) : '—';
function famSelect(){
  return `<select class="clu-sel" data-clu="fam"><option value="">Toutes les filières</option>${D.familles.map((f, i) =>
    `<option value="${i}" ${String(S.fam) === String(i) ? 'selected' : ''}>${String(i + 1).padStart(2, '0')} · ${esc(f.court || f.titre)}</option>`).join('')}</select>`;
}
function seg(key, opts){ return `<div class="clu-seg">${opts.map(([v, l, t]) => `<button type="button" data-clu="${key}" data-v="${v}" class="${String(S[key]) === String(v) ? 'on' : ''}" ${t ? `title="${esc(t)}"` : ''}>${l}</button>`).join('')}</div>`; }

function render(){
  const root = document.getElementById(ROOT); if (!root) return;
  if (!D){ root.innerHTML = '<p class="clu-wait">Lecture du Wolf Univers et des chiffres TradingView…</p>'; return; }
  const all = [...new Set(D.familles.flatMap(f => f.symbols))];
  const syms = S.fam === '' ? all : (D.familles[+S.fam] || { symbols: [] }).symbols;

  // dividendes
  let divs = syms.map(divRow).filter(Boolean);
  const noDiv = syms.filter(s => Q[s] && !divRow(s)).length;
  if (S.only === 'good') divs = divs.filter(r => r.v === 'good');
  else if (S.only === 'y2') divs = divs.filter(r => r.y >= 2);
  const key = { yield: r => r.y, growth: r => r.g5 == null ? -1e9 : r.g5, years: r => r.yrs == null ? -1 : r.yrs }[S.sort] || (r => r.y);
  divs.sort((a, b) => key(b) - key(a));
  const payCls = p => p == null ? '' : p <= 60 ? 'g' : p <= 80 ? 'o' : 'r';
  const divHtml = divs.length ? `<table class="clu-tab"><thead><tr><th>#</th><th>Entreprise</th><th>Rendement</th><th title="Croissance moyenne du dividende par an, sur les 5 derniers exercices">Croiss. 5 ans</th><th title="Années de hausse du dividende d'affilée">Hausses</th><th title="Part du bénéfice versée en dividende (12 mois)">Versé</th><th>Verdict</th></tr></thead><tbody>${
    divs.map((r, i) => { const f = famOf(r.sym);
      return `<tr data-sym="${esc(r.sym)}"><td class="clu-rk">${i + 1}</td><td><div class="clu-co">${logoHtml(r.sym)}<div><b>${esc(displayName(r.sym))}</b><small>${esc(f ? f.court : '')}</small></div></div></td>
      <td class="clu-num clu-y">${fr(r.y, 1)} %</td><td class="clu-num ${r.g5 == null ? '' : r.g5 >= 5 ? 'g' : r.g5 >= 0 ? '' : 'r'}">${pct(r.g5, 1)}</td>
      <td class="clu-num">${r.yrs == null ? '—' : r.yrs + ' an' + (r.yrs > 1 ? 's' : '')}</td><td class="clu-num ${r.reit ? '' : payCls(r.pay)}" ${r.reit ? 'title="Foncière cotée : elle reverse presque tout son bénéfice comptable par construction, ce chiffre n\'est pas jugé"' : ''}>${r.reit ? '<small>foncière</small> ' : ''}${r.pay == null ? (r.loss ? '<span title="Bénéfice nul ou en perte sur 12 mois">perte</span>' : '—') : fr(r.pay, 0) + ' %'}</td>
      <td><span class="clu-v clu-v-${r.v}" title="${esc(VERD[r.v][1])}">${VERD[r.v][0]}</span></td></tr>`; }).join('')}</tbody></table>`
    : '<p class="clu-empty">Aucune entreprise pour ce choix.</p>';

  // valorisation
  const idx = objectifIndex(), valo = [], sans = [];
  syms.forEach(s => { if (!Q[s]) return; const o = findObjectif(idx, s), f = o && fairOf(s, o);
    if (f) valo.push({ sym: s, o, f }); else sans.push(s); });
  valo.sort((a, b) => S.valoDir * (a.f.ecart - b.f.ecart));
  const under = valo.filter(r => r.f.ecart < 0), over = valo.filter(r => r.f.ecart >= 0);
  // Couleurs reprises de l'ancien Classement, choisies par l'utilisateur : sous le prix juste en ROUGE, au-dessus en VERT.
  const vRow = (r, i, cls) => `<div class="clu-vrow" data-sym="${esc(r.sym)}" data-page="pageValorisation" title="Ouvrir ma valorisation">
      <span class="clu-rk">${i + 1}</span>${logoHtml(r.sym)}
      <div class="clu-vname"><b>${esc(displayName(r.sym))}</b><small>${METH[r.o.meth] || r.o.meth} × ${fr(r.o.mult, r.o.mult % 1 ? 1 : 0)} · ${r.o.kind}${r.o.at ? ' ' + esc(String(r.o.at).slice(0, 10).split('-').reverse().join('/')) : ''}${r.f.src ? ' · ' + r.f.src : ''}</small></div>
      <div class="clu-vpx"><span>${px(r.sym, Q[r.sym].close)}</span><small>prix juste ${px(r.sym, r.f.juste)}</small></div>
      <b class="clu-ec ${cls}">${pct(r.f.ecart, 0)}</b></div>`;
  const valoHtml = `<div class="clu-vcols">
      <div><div class="clu-sub">Sous mon prix juste <span>${under.length}</span></div>${under.length ? under.map((r, i) => vRow(r, i, 'neg')).join('') : '<p class="clu-empty">Aucune.</p>'}</div>
      <div><div class="clu-sub">Au-dessus de mon prix juste <span>${over.length}</span></div>${over.length ? over.map((r, i) => vRow(r, i, 'pos')).join('') : '<p class="clu-empty">Aucune.</p>'}</div></div>
    ${sans.length ? `<details class="clu-sans"><summary>${sans.length} entreprise${sans.length > 1 ? 's' : ''} sans objectif de prix : à valoriser</summary><div class="clu-chips">${
      sans.map(s => `<button type="button" class="clu-chip" data-sym="${esc(s)}" data-page="pageValorisation" title="Faire ma valorisation">${logoHtml(s)}<span>${esc(displayName(s))}</span></button>`).join('')}</div></details>` : ''}`;

  root.innerHTML = `
    <div class="clu-bar">${famSelect()}<span class="clu-note">${syms.length} entreprises du Wolf Univers · chiffres TradingView ${loadedAt ? 'de ' + new Date(loadedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
      <button type="button" class="clu-btn" data-clu="reload">↻ Actualiser</button></div>
    <div class="clu-grid">
      <section class="clu-card"><div class="clu-head"><h3>💶 Dividendes</h3>
        ${seg('sort', [['yield', 'Rendement'], ['growth', 'Croissance'], ['years', 'Hausses d\'affilée']])}
        ${seg('only', [['all', 'Tous'], ['y2', '≥ 2 %'], ['good', 'Solides', VERD.good[1]]])}</div>
        <p class="clu-hint">${divs.length} versent un dividende${noDiv ? ' · ' + noDiv + ' n\'en versent pas' : ''}. Verdict : <span class="clu-v clu-v-good">Solide</span> ${esc(VERD.good[1].toLowerCase())} ; <span class="clu-v clu-v-bad">Fragile</span> ${esc(VERD.bad[1].toLowerCase())}.</p>
        <div class="clu-scroll">${divHtml}</div></section>
      <section class="clu-card"><div class="clu-head"><h3>🎯 Valorisation : cours face à mes objectifs de prix</h3>
        <button type="button" class="clu-btn" data-clu="valoDir" title="Inverser l'ordre des deux listes">⇅</button></div>
        <p class="clu-hint">Prix juste = base × multiple de MON scénario réaliste (onglet Valorisation : réglages en cours, sinon dernier objectif enregistré), base du jour TradingView sauf si je l'ai corrigée. Écart = cours ÷ prix juste − 1.</p>
        <div class="clu-scroll">${valoHtml}</div></section>
    </div>`;
}

async function refresh(force){
  render();
  try { await load(force); }
  catch(e){ const root = document.getElementById(ROOT); if (root) root.innerHTML = `<p class="clu-wait">⚠ ${esc(e.message || 'Chargement impossible')}</p>`; return; }
  render();
}
async function open(sym, page){
  const tn = trackedName(sym);
  if (tn && typeof selectCompany === 'function') await selectCompany(tn);
  else if (typeof selectTvCompany === 'function') await selectTvCompany(sym, displayName(sym));
  if (typeof switchPage === 'function') switchPage(page || 'pageAnalyse');
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const root = document.getElementById(ROOT); if (!root || !root.contains(e.target)) return;
  const b = e.target.closest('[data-clu]');
  if (b){
    const k = b.dataset.clu;
    if (k === 'reload') return refresh(true);
    if (k === 'valoDir'){ S.valoDir *= -1; saveS(); return render(); }
    if (b.tagName === 'BUTTON'){ S[k] = b.dataset.v; saveS(); render(); }
    return;
  }
  const r = e.target.closest('[data-sym]'); if (r) open(r.dataset.sym, r.dataset.page || 'pageAnalyse');
});
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('#' + ROOT + ' [data-clu="fam"]')){ S.fam = e.target.value; saveS(); render(); } });

window.CLASSEMENT_UNIVERS = { refresh, _state: () => ({ D, Q, S }), _objectifs: objectifIndex };
})();
