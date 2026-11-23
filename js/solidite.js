/* Rentabilité & solidité financière (2026-11-23, demande de l'utilisateur).
   Lu en DIRECT sur le scanner public TradingView depuis le navigateur (comme les capitalisations du Live et les Listes
   TradingView : POST en text/plain, pas de pré-vérification CORS, marche aussi sur le site public, aucun changement du serveur).
   Vérifié le 2026-11-23 : TradingView publie en valeur ACTUELLE le ROIC, les marges, le quick ratio, le ratio de liquidité,
   la dette / fonds propres et la rotation des actifs ; en HISTORIQUE annuel seulement le CA, la marge brute, l'EBITDA, le
   résultat net, le BPA, le dividende, le FCF, la dette totale et le total de l'actif. On en DÉDUIT : marges nette / brute /
   EBITDA / FCF par année, rotation des actifs (CA ÷ actif de fin d'année), actions en circulation (résultat ÷ BPA dilué),
   payout (dividende ÷ BPA). Pas d'historique public du ROIC, de la marge opérationnelle, du quick ratio ni des fonds propres.
   Expose window.SOLIDITE = { get, peek, derive, RULES, judge, fmtRatio, subOf, barsSvg, renderAnalyse }. */
(function(){
  const COLS = ['currency', 'fiscal_period_fy',
    'return_on_invested_capital_fq', 'return_on_invested_capital_fy', 'return_on_equity_fq',
    'operating_margin_ttm', 'operating_margin_fy', 'net_margin_ttm', 'net_margin_fy', 'gross_margin_ttm', 'ebitda_margin_ttm', 'free_cash_flow_margin_ttm',
    'quick_ratio_fq', 'current_ratio_fq', 'debt_to_equity_fq', 'asset_turnover_current', 'asset_turnover_fy',
    'total_revenue_fy_h', 'gross_profit_fy_h', 'ebitda_fy_h', 'net_income_fy_h', 'earnings_per_share_diluted_fy_h',
    'dps_common_stock_prim_issue_fy_h', 'free_cash_flow_fy_h', 'total_debt_fy_h', 'total_assets_fy_h'];
  const TTL = 10 * 60e3, cache = {}, inflight = {};
  const isNum = v => typeof v === 'number' && isFinite(v);
  const okSym = s => /^[A-Z0-9_]+:[A-Z0-9._\-!]+$/i.test(String(s || ''));

  async function get(sym, force){
    sym = String(sym || '').trim(); if (!okSym(sym)) return null;
    const c = cache[sym]; if (c && !force && Date.now() - c.at < TTL) return c;
    if (inflight[sym]) return inflight[sym];
    inflight[sym] = (async () => {
      try {
        const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({ symbols: { tickers: [sym] }, columns: COLS }) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json(), x = (j.data || [])[0]; if (!x) throw new Error('symbole inconnu du scanner');
        const o = {}; COLS.forEach((k, i) => { o[k] = x.d[i]; });
        const res = Object.assign({ sym, at: Date.now() }, derive(o));
        cache[sym] = res; return res;
      } catch(e){ return c || { sym, at: Date.now(), err: e.message || 'échec' }; }
      finally { delete inflight[sym]; }
    })();
    return inflight[sym];
  }
  const peek = sym => cache[String(sym || '').trim()] || null;

  // Valeurs actuelles + séries annuelles déduites (ordre chronologique, années = exercice fiscal_period_fy pour l'indice 0).
  function derive(o){
    const pick = (...a) => { for (const v of a) if (isNum(v)) return v; return null; };
    const cur = {
      roic: pick(o.return_on_invested_capital_fq, o.return_on_invested_capital_fy), roicFy: pick(o.return_on_invested_capital_fy),
      roe: pick(o.return_on_equity_fq),
      mOp: pick(o.operating_margin_ttm, o.operating_margin_fy), mOpFy: pick(o.operating_margin_fy),
      mNet: pick(o.net_margin_ttm, o.net_margin_fy), mNetFy: pick(o.net_margin_fy),
      mBrute: pick(o.gross_margin_ttm), mEbitda: pick(o.ebitda_margin_ttm), mFcf: pick(o.free_cash_flow_margin_ttm),
      quick: pick(o.quick_ratio_fq), current: pick(o.current_ratio_fq), de: pick(o.debt_to_equity_fq),
      rot: pick(o.asset_turnover_current, o.asset_turnover_fy), rotFy: pick(o.asset_turnover_fy)
    };
    const fy = parseInt(o.fiscal_period_fy, 10) || new Date().getFullYear() - 1;
    const S = k => Array.isArray(o[k]) ? o[k] : [];
    const n = Math.max(S('total_revenue_fy_h').length, S('net_income_fy_h').length, S('dps_common_stock_prim_issue_fy_h').length);
    const rows = [];
    for (let i = n - 1; i >= 0; i--){
      const g = k => { const v = S(k)[i]; return isNum(v) ? v : null; };
      const ca = g('total_revenue_fy_h'), ni = g('net_income_fy_h'), eps = g('earnings_per_share_diluted_fy_h'), dps = g('dps_common_stock_prim_issue_fy_h'),
        gp = g('gross_profit_fy_h'), eb = g('ebitda_fy_h'), fcf = g('free_cash_flow_fy_h'), debt = g('total_debt_fy_h'), ta = g('total_assets_fy_h');
      const div = (a, b, k) => isNum(a) && isNum(b) && b !== 0 ? a / b * (k || 1) : null;
      let actions = null; if (isNum(ni) && isNum(eps) && Math.abs(eps) > 1e-4){ const q = ni / eps; if (q > 0) actions = q; }
      rows.push({ annee: fy - i, ca, ni, eps, dps, fcf, debt, ta,
        mNet: ca > 0 ? div(ni, ca, 100) : null, mBrute: ca > 0 ? div(gp, ca, 100) : null, mEbitda: ca > 0 ? div(eb, ca, 100) : null, mFcf: ca > 0 ? div(fcf, ca, 100) : null,
        rot: ta > 0 ? div(ca, ta) : null, dta: ta > 0 && isNum(debt) ? debt / ta * 100 : null, actions, payout: isNum(dps) && eps > 0 ? dps / eps * 100 : null });
    }
    // on retire les années vides au début (séries plus courtes que 20 ans)
    while (rows.length && !isNum(rows[0].ca) && !isNum(rows[0].ni) && !isNum(rows[0].dps)) rows.shift();
    return { cur, fy, rows, ccy: o.currency === 'GBX' || o.currency === 'GBp' ? 'GBP' : (o.currency || '') };
  }

  // Seuils simples (repères de lecture, pas des vérités : une banque ou un distributeur se lisent autrement).
  const RULES = {
    roic:  { l: 'ROIC', u: '%', d: 1, good: 15, bad: 8, hi: true, sub: 'rentabilité du capital investi', help: 'Ce que rapporte chaque euro investi dans l’entreprise. Au-dessus de 15 % : un vrai avantage.' },
    mOp:   { l: 'Marge opérationnelle', u: '%', d: 1, good: 15, bad: 5, hi: true, sub: '12 derniers mois', help: 'Ce qui reste de 100 € de ventes une fois le métier payé (avant intérêts et impôts).' },
    mNet:  { l: 'Marge nette', u: '%', d: 1, good: 10, bad: 3, hi: true, sub: '12 derniers mois', help: 'Ce qui reste vraiment pour l’actionnaire sur 100 € de ventes.' },
    quick: { l: 'Quick ratio', u: '', d: 2, good: 1, bad: 0.7, hi: true, sub: 'liquidités ÷ dettes à court terme', help: 'Peut-elle payer ses dettes à moins d’un an sans vendre ses stocks ? Au-dessus de 1 : oui.' },
    de:    { l: 'Dette / fonds propres', u: '', d: 2, good: 0.5, bad: 1, hi: false, sub: 'dette totale ÷ capitaux propres', help: 'Combien elle doit pour 1 € qui appartient aux actionnaires. Sous 0,5 : prudent ; au-dessus de 1 : chargé.' },
    rot:   { l: 'Rotation des actifs', u: '×', d: 2, good: 1, bad: 0.5, hi: true, sub: 'CA ÷ total de l’actif', help: 'Combien d’euros de ventes chaque euro d’actif produit. Faible dans l’industrie lourde, élevé dans la distribution.' }
  };
  // Sous-titre d'une carte : rappelle la valeur du dernier EXERCICE quand elle s'écarte nettement du chiffre sur 12 mois
  // (ex. K+S : marge nette +23,7 % sur 12 mois mais −29,5 % en 2025, dépréciation puis reprise).
  function subOf(k, r){
    const R = RULES[k], c = (r && r.cur) || {}, fyk = { roic: 'roicFy', mOp: 'mOpFy', mNet: 'mNetFy', rot: 'rotFy' }[k], v = c[k], f = fyk ? c[fyk] : null;
    if (isNum(v) && isNum(f) && Math.abs(v - f) > (R.u === '%' ? 5 : 0.1)) return R.sub + ' · exercice ' + r.fy + ' : ' + fmtRatio(k, f);
    return R.sub;
  }
  function judge(k, v){ const r = RULES[k]; if (!r || !isNum(v)) return '';
    return r.hi ? (v >= r.good ? 'pos' : v < r.bad ? 'neg' : 'warn') : (v <= r.good ? 'pos' : v > r.bad ? 'neg' : 'warn'); }
  function fmtRatio(k, v){ const r = RULES[k]; if (!isNum(v)) return '—';
    return v.toLocaleString('fr-FR', { minimumFractionDigits: r.d, maximumFractionDigits: r.d }) + (r.u === '%' ? ' %' : r.u === '×' ? ' ×' : ''); }

  // Petit graphique SVG (barres + courbe facultative sur un 2e axe), sans dépendance : utilisé par le Live.
  function barsSvg(years, vals, o){
    o = Object.assign({ w: 640, h: 260, color: '#F2C43D', fmt: v => String(v), line: null, kind: 'bars' }, o || {});
    const W = o.w, H = o.h, pl = 8, pr = 8, pt = 26, pb = 28, iw = W - pl - pr, ih = H - pt - pb, n = years.length;
    if (!n) return '';
    const vs = vals.filter(isNum); if (!vs.length) return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}"><text x="${W / 2}" y="${H / 2}" fill="#9AA3AE" font-size="16" text-anchor="middle">Pas de données</text></svg>`;
    const mx = Math.max(0, ...vs), mn = Math.min(0, ...vs), span = (mx - mn) || 1;
    const y = v => pt + (mx - v) / span * ih, bw = iw / n, x0 = i => pl + i * bw;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" font-family="Plus Jakarta Sans,sans-serif">`;
    s += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="#3A414B" stroke-width="1"/>`;
    if (o.kind === 'bars') vals.forEach((v, i) => { if (!isNum(v)) return; const a = y(Math.max(v, 0)), b = y(Math.min(v, 0));
      s += `<rect x="${x0(i) + bw * 0.14}" y="${a}" width="${bw * 0.72}" height="${Math.max(1, b - a)}" rx="3" fill="${v < 0 ? '#E5636B' : o.color}"/>`; });
    else { const pts = vals.map((v, i) => isNum(v) ? `${x0(i) + bw / 2},${y(v)}` : null).filter(Boolean);
      s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${o.color}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
      vals.forEach((v, i) => { if (isNum(v)) s += `<circle cx="${x0(i) + bw / 2}" cy="${y(v)}" r="4" fill="${o.color}"/>`; }); }
    if (o.line){ const lv = o.line.vals.filter(isNum);
      if (lv.length){ const lmx = Math.max(...lv, 0), lmn = Math.min(...lv, 0), ls = (lmx - lmn) || 1, ly = v => pt + (lmx - v) / ls * ih;
        const pts = o.line.vals.map((v, i) => isNum(v) ? `${x0(i) + bw / 2},${ly(v)}` : null).filter(Boolean);
        s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${o.line.color}" stroke-width="3.5" stroke-linejoin="round"/>`;
        o.line.vals.forEach((v, i) => { if (isNum(v)) s += `<circle cx="${x0(i) + bw / 2}" cy="${ly(v)}" r="4" fill="${o.line.color}"/>`; });
        const li = o.line.vals.map(isNum).lastIndexOf(true);
        if (li >= 0) s += `<text x="${Math.min(W - pr - 2, x0(li) + bw / 2 + 6)}" y="${ly(o.line.vals[li]) - 8}" fill="${o.line.color}" font-size="15" font-weight="800" text-anchor="end">${o.line.fmt(o.line.vals[li])}</text>`; } }
    // étiquettes : première et dernière valeur, années aux extrémités et tous les ~5 ans
    const step = n > 12 ? 5 : n > 6 ? 2 : 1;
    years.forEach((yr, i) => { if (i % step === 0 || i === n - 1) s += `<text x="${x0(i) + bw / 2}" y="${H - 8}" fill="#9AA3AE" font-size="13" text-anchor="middle">${yr}</text>`; });
    const fi = vals.findIndex(isNum), la = vals.map(isNum).lastIndexOf(true);
    [fi, la].filter((v, i, a) => v >= 0 && a.indexOf(v) === i).forEach(i => s += `<text x="${x0(i) + bw / 2}" y="${Math.max(16, y(Math.max(vals[i], 0)) - 7)}" fill="#E9EBEE" font-size="15" font-weight="800" text-anchor="middle">${o.fmt(vals[i])}</text>`);
    return s + '</svg>';
  }

  // Onglet Analyse : 6 cartes sous les ratios clés (#solidGrid), pour toutes les entreprises.
  let seq = 0;
  async function renderAnalyse(sym){
    const box = document.getElementById('solidGrid'), note = document.getElementById('solidNote'); if (!box) return;
    const my = ++seq;
    const paint = r => {
      const c = (r && r.cur) || {};
      box.innerHTML = Object.keys(RULES).map(k => { const R = RULES[k], v = c[k];
        return `<div class="ratio-card" title="${R.help.replace(/"/g, '&quot;')}"><div class="k">${R.l}</div><div class="v ${judge(k, v)}">${fmtRatio(k, v)}</div><div class="sub">${subOf(k, r)}</div></div>`; }).join('');
      if (note) note.textContent = !sym ? 'Symbole TradingView inconnu pour cette entreprise.' : r && r.err ? 'TradingView indisponible (' + r.err + ').'
        : r ? 'TradingView en direct · vert = solide, or = moyen, rouge = fragile (repères généraux, à lire selon le secteur).' : 'Lecture TradingView…';
    };
    paint(sym ? peek(sym) : null); paintHist(sym, sym ? peek(sym) : null);
    if (!sym) return;
    const r = await get(sym); if (my !== seq) return; paint(r); paintHist(sym, r);
  }
  // Onglet Analyse : « L'évolution » de la rentabilité et de la solidité, une série au choix (comme l'écran du Live).
  // Séries TradingView déduites + séries relevées dans les rapports annuels pour une entreprise préparée dans 🎙 Le Live.
  let histKey = null, histYrs = 10;
  function paintHist(sym, r){
    const box = document.getElementById('solidHist'); if (!box) return;
    if (!r || !r.rows || !r.rows.length){ box.innerHTML = ''; box.style.display = 'none'; return; }
    box.style.display = '';
    const rows = histYrs ? r.rows.slice(-histYrs) : r.rows, Y = rows.map(x => x.annee), opts = [];
    const LU = window.LIVE_UI, RH = LU && LU.ratiosHistFor ? LU.ratiosHistFor(sym) : null;
    if (RH === undefined && LU.ratiosHistPrefetch && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) LU.ratiosHistPrefetch().then(() => { if (LU.ratiosHistFor(sym) !== undefined) paintHist(sym, r); });
    ((RH && RH.series) || []).forEach(x => { if ((x.vals || []).some(isNum)) opts.push({ k: 'p:' + x.k, l: x.l, u: x.u || '', Y: RH.annees || [], vals: x.vals, src: RH.source || 'rapports annuels', help: x.help || '' }); });
    [['mNet', 'Marge nette', '%'], ['mEbitda', 'Marge EBITDA', '%'], ['mBrute', 'Marge brute', '%'], ['mFcf', 'Marge FCF', '%'], ['rot', 'Rotation des actifs', '×'], ['dta', 'Dette totale / actif', '%']].forEach(([k, l, u]) => {
      const v = rows.map(x => x[k]); if (v.some(isNum)) opts.push({ k, l, u, Y, vals: v, src: 'TradingView (séries annuelles)' }); });
    if (!opts.length){ box.innerHTML = ''; return; }
    const cur = opts.find(o => o.k === histKey) || opts[0];
    const fr = (v, d) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
    const f = v => cur.u === '%' ? fr(v, 1) + ' %' : cur.u === '×' ? fr(v, 2) + ' ×' : cur.u ? fr(v, Math.abs(v) >= 100 ? 0 : 1) + ' ' + cur.u : fr(v, 2);
    const bars = cur.u === '%' || cur.u === 'M€', e = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    box.innerHTML = `<div class="chart-card-head"><div><h3>L'évolution : rentabilité et solidité</h3><p>${e(cur.help ? cur.help + ' · ' : '')}Source : ${e(cur.src)}</p></div>
      <div class="solid-hist-yrs">${[10, 20, 0].map(y => `<button class="${histYrs === y ? 'on' : ''}" data-sh-y="${y}">${y ? y + ' ans' : 'Max'}</button>`).join('')}</div></div>
      <div class="solid-hist-pills">${opts.map(o => `<button class="${o === cur ? 'on' : ''}" data-sh-k="${e(o.k)}">${e(o.l)}</button>`).join('')}</div>
      ${barsSvg(cur.Y, cur.vals, { h: 260, w: 1100, kind: bars ? 'bars' : 'line', color: bars ? '#D9A441' : '#4A9FE0', fmt: f })}`;
    box.onclick = ev => { const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.shK) histKey = b.dataset.shK; if (b.dataset.shY != null) histYrs = parseInt(b.dataset.shY, 10) || 0; paintHist(sym, r); };
  }

  window.SOLIDITE = { get, peek, derive, RULES, judge, fmtRatio, subOf, barsSvg, renderAnalyse };
})();
