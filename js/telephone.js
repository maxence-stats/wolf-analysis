/* ================================================================================================
   TÉLÉPHONE (2026-12-19) : le site en ligne n'a pas le serveur du PC. Ce relais répond À SA PLACE aux deux demandes dont le
   Studio (shorts) a besoin, en lecture seule :
     - /api/tv/history?...&adj=1  -> clôtures hebdomadaires envoyées par le PC (branche donnees-publiques, prices/<SYMBOLE>.json,
                                     sinon data/public/prices/) + le cours du moment relu sur le scanner public TradingView ;
     - /api/tv/search             -> recherche sur le scanner public TradingView (seul service TradingView ouvert aux autres sites).
   Sur le PC (localhost) ce fichier ne fait rien. Le reste (/api/store/save…) n'est jamais simulé : rien ne s'écrit en ligne.
   ================================================================================================ */
(function(){
'use strict';
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
const PUB = 'https://raw.githubusercontent.com/maxence-stats/wolf-analysis/donnees-publiques/';
const SCAN = 'https://scanner.tradingview.com/global/scan';
const safe = s => s.replace(/[^A-Za-z0-9_.-]/g, '_');
const json = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: { 'Content-Type': 'application/json' } });
const orig = window.fetch.bind(window);
const MEMO = {};
async function weekly(sym){
  if (MEMO[sym]) return MEMO[sym];
  return MEMO[sym] = (async () => {
    for (const u of [PUB + 'prices/' + safe(sym) + '.json', 'data/public/prices/' + safe(sym) + '.json']){
      try { const r = await orig(u + '?_=' + Math.floor(Date.now() / 600000), { cache: 'no-store' }); if (r.ok){ const j = await r.json(); if (j.w && j.w.length) return j; } } catch(e){}
    }
    return null;
  })().then(v => { if (!v) delete MEMO[sym]; return v; });
}
async function live(syms){
  try { const r = await orig(SCAN, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ symbols: { tickers: syms }, columns: ['close', 'update_time', 'currency', 'description'] }) });
    const j = await r.json(), out = {}; (j.data || []).forEach(x => { out[x.s] = { c: x.d[0], t: x.d[1], ccy: x.d[2], name: x.d[3] }; }); return out; } catch(e){ return {}; }
}
async function history(u){
  const syms = String(u.searchParams.get('symbols') || '').split(',').filter(Boolean).slice(0, 40);
  const from = Date.parse(u.searchParams.get('from') || '2000-01-01') / 1000 || 0;
  const [ws, L] = await Promise.all([Promise.all(syms.map(weekly)), live(syms)]);
  const data = {}, errors = {};
  syms.forEach((s, i) => {
    const w = ws[i], l = L[s];
    if (!w){ errors[s] = 'cours pas encore envoyés par le PC (ajoute ce titre à une watchlist TradingView, à Prix par secteur ou à une miniature, puis laisse le PC allumé)'; return; }
    const bars = w.w.filter(p => p[0] >= from).map(p => [p[0], p[1]]);
    if (l && l.c > 0 && l.t > 0 && (!bars.length || l.t > bars[bars.length - 1][0])) bars.push([l.t, l.c]);   // cours du moment
    data[s] = { bars, ccy: w.ccy || (l && l.ccy) || null, name: w.name || (l && l.name) || s };
  });
  return json({ ok: Object.keys(data).length > 0, data, errors, error: Object.keys(data).length ? undefined : Object.values(errors)[0] });
}
async function search(u){
  const q = String(u.searchParams.get('q') || '').trim().slice(0, 50);
  if (q.length < 2) return json({ ok: true, results: [] });
  const body = { columns: ['name', 'description', 'exchange', 'logoid', 'currency', 'type'], range: [0, 12],
    filter: [{ left: 'description,name', operation: 'match', right: q }, { left: 'is_primary', operation: 'equal', right: true }, { left: 'type', operation: 'in_range', right: ['stock', 'fund', 'dr', 'index'] }],
    sort: { sortBy: 'market_cap_basic', sortOrder: 'desc', nullsFirst: false } };
  try { const r = await orig(SCAN, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) }); const j = await r.json();
    return json({ ok: true, results: (j.data || []).filter(x => !/^(OTC|LSIN|NEO|BMV|BCBA|SET):/.test(x.s)).map(x => ({ symbol: x.s, name: x.d[1] || x.d[0], exchange: x.d[2], logoid: x.d[3], currency: x.d[4], type: x.d[5] })) });
  } catch(e){ return json({ ok: false, error: 'TradingView injoignable' }); }
}
window.fetch = function(input, init){
  try {
    const raw = typeof input === 'string' ? input : input && input.url;
    if (raw && raw.startsWith('/api/tv/')){
      const u = new URL(raw, location.href);
      if (u.pathname === '/api/tv/history' && u.searchParams.get('adj') === '1') return history(u);
      if (u.pathname === '/api/tv/search') return search(u);
    }
  } catch(e){ /* demande ordinaire */ }
  return orig(input, init);
};
window.WOLF_TEL = { PUB, weekly };
})();
