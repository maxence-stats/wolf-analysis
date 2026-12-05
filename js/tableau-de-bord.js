/* Tableaux de bord SUR MESURE par entreprise (2026-12-05) — onglet Analyse › « 📟 Tableau de bord ».
   Le bouton n'apparaît que pour une entreprise qui a un tableau de bord (registre DASHBOARDS ci-dessous) ; on y arrive en
   tapant l'entreprise dans la recherche, comme d'habitude. Premier tableau : Strategy (MSTR).

   MSTR — données :
   - data/tableaux-de-bord/mstr.json : BTC détenus, achats (129 lignes), actions, dette convertible, préférentielles, trésorerie,
     relevés par Claude sur strategy.com (« mets à jour MSTR »). strategy.com refuse le terminal : relevé par le navigateur.
   - EN DIRECT TradingView : cours MSTR (NASDAQ:MSTR), bitcoin (BITSTAMP:BTCUSD), euro (FX_IDC:EURUSD) pour STRE, cours des
     préférentielles. Historique : /api/tv/history (serveur local).
   Choix de l'utilisateur : « je veux vraiment la net asset value, les vrais chiffres » → NAV NETTE = BTC + trésorerie − dette − préférentielles
   (à leur nominal), par action de base ; les mNAV « maison » de Strategy sont montrées à côté, jamais à la place.
   Scénarios : localStorage wolfTdbMstr (recopié dans le fichier par js/stockage-fichier.js). */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fr = (v, d) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const usd = (v, d) => v == null || !isFinite(v) ? '—' : fr(v, d == null ? 2 : d) + ' $';
  const bn = v => v == null || !isFinite(v) ? '—' : (Math.abs(v) >= 1e9 ? fr(v / 1e9, 2) + ' Md$' : fr(v / 1e6, 0) + ' M$');
  const pct = (v, d) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + fr(v * 100, d == null ? 1 : d) + ' %';
  const frDate = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '—';

  const DASHBOARDS = [
    { key: 'mstr', match: tv => /(^|:)MSTR$/i.test(tv || ''), titre: 'Strategy (MSTR) — trésorerie Bitcoin', render: renderMstr }
  ];
  let current = null, currentNom = null, charts = {};

  function tvOf(nom){
    const h = (typeof companies !== 'undefined' && companies[nom]) || null, last = h && h[h.length - 1];
    if (!last) return '';
    return String(last.ticker || '').includes(':') ? last.ticker : (last.tvSymbol || last.ticker || '');
  }
  function onCompany(nom){
    currentNom = nom;
    const tv = tvOf(nom), dash = DASHBOARDS.find(d => d.match(tv)) || null;
    const btn = $('tdbSubnavBtn'); if (btn) btn.style.display = dash ? '' : 'none';
    current = dash;
    const page = $('pageTableauBord');
    if (!dash && page && page.classList.contains('active') && typeof switchPage === 'function') switchPage('pageAnalyse');
    if (dash && page && page.classList.contains('active')) onShow();
  }
  function onShow(){
    const root = $('tdbRoot'); if (!root) return;
    if (!current){ root.innerHTML = '<p class="valo-intro">Pas de tableau de bord pour cette entreprise.</p>'; return; }
    current.render(root);
  }

  /* ------------------------------------------------------------------ MSTR ------------------------------------------------------------------ */
  const M = { data: null, live: {}, hist: null, liveAt: null, loading: false };
  const SC_KEY = 'wolfTdbMstr';
  function readSc(){ try { return JSON.parse(localStorage.getItem(SC_KEY) || '{}'); } catch(e){ return {}; } }
  function writeSc(o){ try { localStorage.setItem(SC_KEY, JSON.stringify(o)); } catch(e){} }

  async function snap(sym){
    try { const d = await tvRawSnapshot(sym); return d && typeof d.close === 'number' ? d.close : null; } catch(e){ return null; }
  }
  async function loadMstr(force){
    if (!M.data || force){
      const r = await fetch('data/tableaux-de-bord/mstr.json?_=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('data/tableaux-de-bord/mstr.json introuvable');
      M.data = await r.json();
    }
    if (!M.liveAt || force || Date.now() - M.liveAt > 60000){
      const syms = ['NASDAQ:MSTR', 'BITSTAMP:BTCUSD', 'FX_IDC:EURUSD'].concat(Object.values(M.data.pref).map(p => p.tv).filter(Boolean));
      const out = {};
      for (const s of syms) out[s] = await snap(s);   // le serveur local traite une demande à la fois : en série
      M.live = out; M.liveAt = Date.now();
    }
  }
  async function loadHist(){
    if (M.hist) return M.hist;
    if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return null;   // site en ligne : pas d'historique (serveur local absent)
    try {
      const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent('BITSTAMP:BTCUSD,NASDAQ:MSTR') + '&from=2018-01-01&adj=1', { cache: 'no-store' });
      const j = await r.json(); if (!j.ok) return null;
      const iso = ts => new Date(ts * 1000).toISOString().slice(0, 10);
      const w = s => { const d = j.data[s]; return d && d.bars ? resampleWeekly(d.bars.map(b => iso(b[0])), d.bars.map(b => b[1])) : null; };
      M.hist = { btc: w('BITSTAMP:BTCUSD'), mstr: w('NASDAQ:MSTR') };
      return M.hist;
    } catch(e){ return null; }
  }

  // Tous les chiffres de l'instant. P = prix du BTC (permet de rejouer le calcul pour un scénario).
  function calc(P, prixMstr, btcOverride){
    const d = M.data, b = d.bilan, eur = M.live['FX_IDC:EURUSD'] || b.fxStre || 1.08;
    const btc = btcOverride || b.btc;
    const prefRows = Object.entries(d.pref).map(([k, p]) => {
      const fx = p.ccy === 'EUR' ? eur : 1, nominal = p.n * p.nominal * fx;
      const px = p.tv ? M.live[p.tv] : null;
      return { k, nom: p.nom, type: p.type, n: p.n, div: p.div, nominal, cout: nominal * p.div / 100, px, marche: px ? px * p.n * fx : null, ccy: p.ccy, convertible: !!p.convertible };
    });
    const pref = prefRows.reduce((s, r) => s + r.nominal, 0);
    const prefHorsStrk = prefRows.filter(r => !r.convertible).reduce((s, r) => s + r.nominal, 0);
    const cash = b.cashReserve + b.cashOperation, dette = b.dette;
    const interets = d.converts.reduce((s, c) => s + c.notional * c.coupon / 100, 0);
    const btcValue = btc * P;
    const navAvantPref = btcValue + cash - dette;
    const nav = navAvantPref - pref;
    const navDil = btcValue + cash - prefHorsStrk;       // tout converti : la dette convertible et STRK deviennent des actions
    const capi = prixMstr * b.basic;
    const ev = capi + dette + pref - cash;
    return {
      btc, P, prixMstr, eur, prefRows, pref, cash, dette, interets, btcValue, navAvantPref, nav, navDil, capi, ev,
      chargesAn: b.dividendesAnnuels + interets,
      btcParActionBase: btc / b.basic, btcParActionDil: btc / b.diluted,
      navPS: nav / b.basic, navPSavantPref: navAvantPref / b.basic, btcPS: btcValue / b.basic, navDilPS: navDil / b.diluted,
      mnavSimple: capi / btcValue, mnavStrategy: ev / btcValue,
      prime: nav > 0 ? prixMstr / (nav / b.basic) - 1 : null,
      btcPointMort: (dette + pref - cash) / btc,
      btcImplicite: ev / btc,
      levier: (dette + pref) / btcValue
    };
  }

  function tile(k, v, sub, cls){ return '<div class="ratio-card tdb-tile' + (cls ? ' ' + cls : '') + '"><div class="k">' + k + '</div><div class="v">' + v + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }

  async function renderMstr(root){
    if (!M.data) root.innerHTML = '<div class="section-label">📟 Tableau de bord — Strategy (MSTR)</div><p class="valo-intro">Chargement des chiffres strategy.com et des cours TradingView…</p>';
    try { await loadMstr(); } catch(e){ root.innerHTML = '<p class="tdb-warn">⚠ ' + esc(e.message) + '</p>'; return; }
    const d = M.data, b = d.bilan, P = M.live['BITSTAMP:BTCUSD'], px = M.live['NASDAQ:MSTR'];
    const ageJ = Math.round((Date.now() - Date.parse(d.asOf)) / 864e5);
    const miss = [!P && 'bitcoin', !px && 'cours MSTR'].filter(Boolean);
    if (miss.length){ root.innerHTML = '<p class="tdb-warn">⚠ Cours TradingView indisponible (' + miss.join(', ') + ') : impossible de calculer la NAV sans chiffre faux. Vérifie que le serveur local tourne (raccourci « Wolf Analysis »).</p>'; return; }
    const c = calc(P, px);
    const sc = readSc();
    const head = '<div class="tdb-head"><div><div class="section-label" style="margin:0">📟 Tableau de bord — Strategy (MSTR)</div>' +
      '<p class="tdb-meta">Bilan strategy.com au <b>' + frDate(d.asOf) + '</b> (relevé le ' + frDate(d.releve) + ')' + (ageJ > 10 ? ' <span class="tdb-warn-inline">· vieux de ' + ageJ + ' jours : demande à Claude « mets à jour MSTR »</span>' : '') +
      ' · cours TradingView en direct à ' + new Date(M.liveAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '</p></div>' +
      '<button class="zoom-btn tdb-refresh" id="tdbRefresh" title="Relire les cours TradingView">↻ Actualiser</button></div>';

    const tiles = '<div class="ratio-grid">' +
      tile('Cours MSTR', usd(px), 'capitalisation ' + bn(c.capi)) +
      tile('Bitcoin', usd(P, 0), 'prix de revient moyen ' + usd(b.pru, 0) + ' · ' + pct(P / b.pru - 1), P >= b.pru ? 'pos' : 'neg') +
      tile('BTC détenus', fr(b.btc), 'valeur ' + bn(c.btcValue) + ' · coût ' + bn(b.coutTotal)) +
      tile('BTC par action', fr(c.btcParActionBase * 1e8) + ' sats', fr(c.btcParActionDil * 1e8) + ' sats en dilué (tout converti)') +
      tile('NAV nette par action', usd(c.navPS), 'BTC + trésorerie − dette − préférentielles', c.navPS > 0 ? '' : 'neg') +
      tile('Ce que tu paies', c.prime == null ? '—' : pct(c.prime), c.prime == null ? 'actif net négatif' : (c.prime >= 0 ? 'de PRIME sur l\'actif net réel' : 'de DÉCOTE sur l\'actif net réel'), c.prime == null ? 'neg' : (c.prime > 0 ? 'neg' : 'pos')) +
      tile('mNAV (définition Strategy)', fr(c.mnavStrategy, 2) + '×', 'valeur d\'entreprise ÷ valeur des BTC · simple : ' + fr(c.mnavSimple, 2) + '×') +
      tile('BTC « point mort »', usd(c.btcPointMort, 0), 'sous ce prix, l\'actif net des actionnaires est nul · le cours suppose un BTC à ' + usd(c.btcImplicite, 0)) +
      '</div>';

    // Cascade : de la valeur des BTC par action au cours
    const steps = [
      { l: 'Valeur des BTC par action', v: c.btcPS, cls: 'btc' },
      { l: '+ Trésorerie en dollars', v: c.cash / b.basic, cls: 'pos' },
      { l: '− Dette convertible', v: -c.dette / b.basic, cls: 'neg' },
      { l: '− Actions préférentielles', v: -c.pref / b.basic, cls: 'neg' },
      { l: '= NAV nette par action', v: c.navPS, cls: 'tot' },
      { l: 'Cours MSTR', v: px, cls: 'px' }
    ];
    const maxV = Math.max(...steps.map(s => Math.abs(s.v)));
    const casc = '<div class="tdb-card"><h3>De la valeur des bitcoins au cours : où passe l\'argent de l\'actionnaire</h3>' +
      steps.map(s => '<div class="tdb-wf-row"><span class="tdb-wf-l">' + s.l + '</span><span class="tdb-wf-bar"><i class="' + s.cls + '" style="width:' + (Math.abs(s.v) / maxV * 100).toFixed(1) + '%"></i></span><b class="tdb-wf-v ' + (s.v < 0 ? 'neg' : '') + '">' + (s.v < 0 ? '−' : '') + usd(Math.abs(s.v)) + '</b></div>').join('') +
      '<p class="tdb-note">Les préférentielles retirent <b>' + usd(c.pref / b.basic) + '</b> par action et la dette <b>' + usd(c.dette / b.basic) + '</b>. Sans les préférentielles, la NAV serait de ' + usd(c.navPSavantPref) +
      ' par action ; avec, elle tombe à ' + usd(c.navPS) + ' (−' + fr(c.pref / c.navAvantPref * 100, 0) + ' %). Elles ne se remboursent pas (perpétuelles) mais coûtent ' + bn(b.dividendesAnnuels) + ' de dividendes par an, et passent AVANT l\'action ordinaire.</p>' +
      '<p class="tdb-note">En « tout converti » (dette convertible et STRK changées en actions, ' + fr(b.diluted / 1e6, 1) + ' M d\'actions) : NAV ' + usd(c.navDilPS) + ' par action. Au cours actuel, aucune obligation convertible n\'est dans la monnaie (prix de conversion le plus bas : ' + usd(Math.min(...d.converts.map(x => x.strike))) + ') : c\'est donc la NAV de base qui compte aujourd\'hui.</p></div>';

    // Préférentielles + dette
    const prefT = '<div class="tdb-card"><h3>Préférentielles et dette : ce qui passe avant l\'action</h3><div class="tdb-table-wrap"><table class="tdb-table"><thead><tr><th>Titre</th><th>Nature</th><th>Nombre</th><th>Nominal total</th><th>Dividende / coupon</th><th>Coût par an</th><th>Cours</th><th>Valeur de marché</th></tr></thead><tbody>' +
      c.prefRows.map(r => '<tr><td><b>' + r.k + '</b> <span class="at-faint">' + esc(r.nom) + '</span></td><td>' + esc(r.type) + '</td><td>' + fr(r.n) + '</td><td>' + bn(r.nominal) + (r.ccy === 'EUR' ? ' <span class="at-faint">(en €)</span>' : '') + '</td><td>' + fr(r.div, 1) + ' %</td><td>' + bn(r.cout) + '</td><td>' + (r.px ? fr(r.px, 2) + (r.ccy === 'EUR' ? ' €' : ' $') : '—') + '</td><td>' + bn(r.marche) + '</td></tr>').join('') +
      '<tr class="tdb-sum"><td colspan="3">Total préférentielles</td><td>' + bn(c.pref) + '</td><td></td><td>' + bn(c.prefRows.reduce((s, r) => s + r.cout, 0)) + '</td><td></td><td>' + bn(c.prefRows.reduce((s, r) => s + (r.marche || 0), 0)) + '</td></tr>' +
      d.converts.map(x => '<tr><td><b>' + esc(x.nom) + '</b></td><td>Obligation convertible · échéance ' + frDate(x.echeance) + ' (remboursement possible au ' + frDate(x.put) + ')</td><td></td><td>' + bn(x.notional) + '</td><td>' + fr(x.coupon, 3) + ' %</td><td>' + bn(x.notional * x.coupon / 100) + '</td><td colspan="2">conversion à ' + usd(x.strike) + (px >= x.strike ? ' <span class="pos">dans la monnaie</span>' : ' <span class="at-faint">hors de la monnaie</span>') + '</td></tr>').join('') +
      '<tr class="tdb-sum"><td colspan="3">Total dette</td><td>' + bn(c.dette) + '</td><td></td><td>' + bn(c.interets) + '</td><td colspan="2"></td></tr></tbody></table></div>' +
      '<p class="tdb-note">Charges fixes : <b>' + bn(c.chargesAn) + ' par an</b> (dividendes ' + bn(b.dividendesAnnuels) + ' + intérêts ' + bn(c.interets) + '). Trésorerie ' + bn(c.cash) + ' = ' + fr(c.cash / c.chargesAn, 1) + ' ans de charges (Strategy annonce 3,3 ans). Levier : dette + préférentielles = ' + fr(c.levier * 100, 0) + ' % de la valeur des BTC.</p></div>';

    // Scénarios NAV
    // Valeurs proposées le 2026-12-05 (BTC 42 968 $, MSTR 64,40 $), justifiées dans WHY. Changer DEF_V remet tout le monde sur les nouvelles valeurs.
    const DEF_V = 1;
    const def = { pess: { p: 30000, m: 0.9 }, real: { p: 60000, m: 1.15 }, opti: { p: 100000, m: 1.4 } };
    const WHY = {
      pess: "Rechute comme 2022 (−77 % depuis le plus haut de 126 272 $ = 29 000 $). Le marché paie moins que l'actif net : Strategy dit racheter ses actions sous 1×.",
      real: "Retour vers le prix de revient moyen du réseau (« realized price », ~52 000 $) et la moyenne 200 semaines (~68 500 $) ; Standard Chartered vise 60 000 $ fin 2026. Prime proche d'aujourd'hui (1,25× au creux), un peu rognée par les dividendes.",
      opti: "Standard Chartered vise 100 000 $ en 2027 (cible divisée par 2 le 04/12/2026) ; Bernstein 150 000 $. En marché haussier la prime revient (mNAV brut 2 à 3× en 2024-2025) : 1,4× reste prudent."
    };
    const scOk = sc.defV === DEF_V;
    const S = { pess: Object.assign({}, def.pess, scOk ? sc.pess : null), real: Object.assign({}, def.real, scOk ? sc.real : null), opti: Object.assign({}, def.opti, scOk ? sc.opti : null) };
    const scHtml = '<div class="tdb-card"><h3>Valorisation : prix du bitcoin × actif net réel</h3><p class="tdb-note">Prix de l\'action = NAV nette par action (BTC détenus aujourd\'hui × prix du BTC + trésorerie − dette − préférentielles) × le multiple que le marché paie. Multiple 1 = l\'actif net, sans prime. Aucun achat futur de BTC compté.</p><div class="tdb-sc-grid">' +
      [['pess', 'Pessimiste', 'neg'], ['real', 'Réaliste', 'mid'], ['opti', 'Optimiste', 'pos']].map(([k, l, cls]) =>
        '<div class="tdb-sc ' + cls + '" data-sc="' + k + '"><h4>' + l + '</h4><label>Prix du bitcoin ($)<input type="number" step="1000" class="at-in" data-scf="p" value="' + S[k].p + '"></label><label>Multiple de l\'actif net (×)<input type="number" step="0.05" class="at-in" data-scf="m" value="' + S[k].m + '"></label><div class="tdb-sc-out" data-out="' + k + '"></div><p class="tdb-note tdb-sc-why">' + esc(WHY[k]) + '</p></div>').join('') +
      '</div><div class="tdb-chart-box sm"><canvas id="tdbSensCanvas"></canvas></div><p class="tdb-note" id="tdbSensNote"></p></div>';

    const histHtml = '<div class="tdb-grid2">' +
      '<div class="tdb-card"><h3>BTC détenus et BTC par action</h3><div class="tdb-chart-box"><canvas id="tdbHoldCanvas"></canvas></div><p class="tdb-note">Actions diluées publiées par Strategy (fin d\'année avant 2025, à chaque achat ensuite). La hausse des BTC par action = ce qu\'ils appellent « BTC Yield » : ' + fr(b.btcYieldYtd, 1) + ' % depuis le 1er janvier.</p></div>' +
      '<div class="tdb-card"><h3>Cours MSTR face à la valeur de ses BTC par action</h3><div class="tdb-chart-box"><canvas id="tdbMnavCanvas"></canvas></div><p class="tdb-note" id="tdbMnavNote">Historique hebdomadaire TradingView…</p></div>' +
      '</div><div class="tdb-card"><h3>Achats et ventes de bitcoins, par mois</h3><div class="tdb-chart-box"><canvas id="tdbBuyCanvas"></canvas></div></div>';

    const years = [...new Set(d.achats.map(a => a[0].slice(0, 4)))].reverse();
    const ledger = '<div class="tdb-card"><h3>Historique des achats <span class="at-faint">(' + d.achats.length + ' opérations · source : 8-K publiés par Strategy)</span></h3>' +
      '<div class="tdb-filters"><select id="tdbYear" class="at-sel"><option value="">Toutes les années</option>' + years.map(y => '<option>' + y + '</option>').join('') + '</select><a href="https://www.strategy.com/purchases" target="_blank" rel="noopener">strategy.com/purchases ↗</a></div>' +
      '<div class="tdb-table-wrap tall"><table class="tdb-table"><thead><tr><th>Date</th><th>BTC</th><th>Prix payé</th><th>Montant</th><th>BTC détenus</th><th>Prix de revient moyen</th><th>BTC par action dilué</th><th>BTC Yield (année)</th></tr></thead><tbody id="tdbLedgerBody"></tbody></table></div></div>';

    root.innerHTML = head + tiles + casc + scHtml + histHtml + prefT + ledger;
    $('tdbRefresh').onclick = async () => { M.liveAt = null; await renderMstr(root); };
    const fillLedger = () => {
      const y = $('tdbYear').value;
      $('tdbLedgerBody').innerHTML = d.achats.slice().reverse().filter(a => !y || a[0].startsWith(y)).map(a => '<tr' + (a[1] < 0 ? ' class="tdb-sale"' : '') + '><td>' + frDate(a[0]) + '</td><td>' + (a[1] < 0 ? 'Vente ' : '') + fr(Math.abs(a[1])) + '</td><td>' + usd(a[2], 0) + '</td><td>' + bn(Math.abs(a[3])) + '</td><td>' + fr(a[4]) + '</td><td>' + usd(a[5], 0) + '</td><td>' + (a[6] ? fr(a[4] / a[6] * 1e8) + ' sats' : '—') + '</td><td>' + (a[8] == null ? '—' : fr(a[8], 1) + ' %') + '</td></tr>').join('');
    };
    $('tdbYear').onchange = fillLedger; fillLedger();

    // Scénarios : recalcul en direct
    const upd = () => {
      const all = { defV: DEF_V };
      root.querySelectorAll('.tdb-sc').forEach(el => {
        const k = el.dataset.sc, p = parseFloat(el.querySelector('[data-scf=p]').value), m = parseFloat(el.querySelector('[data-scf=m]').value);
        all[k] = { p, m };
        const r = calc(p, px), prix = r.navPS * m;
        el.querySelector('[data-out]').innerHTML = '<div><span>NAV nette / action</span><b>' + usd(r.navPS) + '</b></div><div><span>Prix de l\'action</span><b class="big">' + (prix > 0 ? usd(prix) : '0 $') + '</b></div><div><span>Face au cours (' + usd(px) + ')</span><b class="' + (prix >= px ? 'pos' : 'neg') + '">' + pct(prix / px - 1) + '</b></div><div class="at-faint">' + (r.nav <= 0 ? 'Actif net négatif : la dette et les préférentielles dépassent les BTC.' : 'BTC à ' + usd(p, 0) + ' → valeur des BTC ' + bn(r.btcValue)) + '</div>';
      });
      writeSc(all); drawSens(all);
    };
    root.querySelectorAll('.tdb-sc input').forEach(i => i.addEventListener('input', upd));

    if (typeof ensureChartJs === 'function') await ensureChartJs();
    upd();
    drawHoldings();
    const h = await loadHist();
    drawMnav(h); drawBuys(h);
  }

  function mk(id, cfg){ if (charts[id]) { charts[id].destroy(); delete charts[id]; } const el = $(id); if (!el || typeof Chart === 'undefined') return null; charts[id] = new Chart(el, cfg); return charts[id]; }
  const T = () => (typeof THEME !== 'undefined' ? THEME : { gold: '#D9A441', blue: '#4A9FE0', green: '#4FD1A5', red: '#E5636B', dim: '#8B93A0', hair: '#262E36' });
  const gridY = () => ({ color: 'rgba(255,255,255,0.05)' });

  function drawSens(all){
    const d = M.data, px = M.live['NASDAQ:MSTR'], P = M.live['BITSTAMP:BTCUSD'];
    const xs = []; for (let p = 10000; p <= 300000; p += 5000) xs.push(p);
    const nav = xs.map(p => Math.max(0, calc(p, px).navPS));
    const pts = Object.entries(all).filter(([k]) => k !== 'defV').map(([k, s]) => ({ x: s.p, y: Math.max(0, calc(s.p, px).navPS * s.m), k }));
    const col = { pess: T().red, real: T().gold, opti: T().green };
    mk('tdbSensCanvas', { type: 'line', data: { datasets: [
      { label: 'Prix de l\'action à 1× l\'actif net', data: xs.map((x, i) => ({ x, y: nav[i] })), borderColor: T().blue, borderWidth: 2, pointRadius: 0 },
      { label: 'Cours actuel', data: [{ x: xs[0], y: px }, { x: xs[xs.length - 1], y: px }], borderColor: '#E9EBEE', borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0 },
      { label: 'Tes scénarios', type: 'scatter', data: pts, pointRadius: 7, pointBackgroundColor: pts.map(p => col[p.k]), borderColor: '#0D1013' },
      { label: 'Bitcoin aujourd\'hui', data: [{ x: P, y: 0 }, { x: P, y: Math.max(...nav) }], borderColor: T().gold, borderDash: [2, 3], borderWidth: 1, pointRadius: 0 }
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: c => c.dataset.label + ' : ' + usd(c.parsed.y) + ' (BTC ' + usd(c.parsed.x, 0) + ')' } } },
      scales: { x: { type: 'linear', grid: { display: false }, title: { display: true, text: 'Prix du bitcoin ($)' }, ticks: { callback: v => fr(v / 1000) + ' k' } }, y: { grid: gridY(), title: { display: true, text: 'Prix de l\'action MSTR ($)' } } } } });
    const n = $('tdbSensNote');
    if (n){ const be = calc(P, px).btcPointMort, eq = (px * d.bilan.basic + calc(P, px).dette + calc(P, px).pref - calc(P, px).cash) / d.bilan.btc;
      n.innerHTML = 'Chaque tranche de 10 000 $ sur le bitcoin ajoute ' + usd(d.bilan.btc * 10000 / d.bilan.basic) + ' de NAV par action. Sous ' + usd(be, 0) + ' le BTC, l\'action ne vaut plus rien en actif net ; il faut un BTC à ' + usd(eq, 0) + ' pour que l\'actif net seul justifie le cours de ' + usd(px) + '.'; }
  }

  // BTC par action dilué dans le temps : points publiés (fin d'année jusqu'en 2024, puis à chaque achat)
  function dilutedPoints(){
    const d = M.data, pts = d.actions.map(a => ({ d: a.d, dil: a.diluted, btc: a.btc }));
    d.achats.forEach(a => { if (a[6]) pts.push({ d: a[0], dil: a[6], btc: a[4] }); });
    return pts.sort((x, y) => x.d.localeCompare(y.d));
  }
  function dilutedAt(pts, iso){ let r = null; for (const p of pts){ if (p.d <= iso) r = p.dil; else break; } return r || (pts[0] && pts[0].dil); }
  function holdingsAt(iso){ let r = 0; for (const a of M.data.achats){ if (a[0] <= iso) r = a[4]; else break; } return r; }

  function drawHoldings(){
    const d = M.data, pts = dilutedPoints();
    const hold = d.achats.map(a => ({ x: a[0], y: a[4] }));
    const sats = pts.map(p => ({ x: p.d, y: p.btc / p.dil * 1e8 }));
    mk('tdbHoldCanvas', { type: 'line', data: { datasets: [
      { label: 'BTC détenus', data: hold, stepped: true, borderColor: T().gold, backgroundColor: 'rgba(217,164,65,0.10)', fill: true, borderWidth: 2, pointRadius: 0, yAxisID: 'y' },
      { label: 'BTC par action dilué (sats)', data: sats, borderColor: T().blue, borderWidth: 2, pointRadius: 2, yAxisID: 'y1' }
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: true, plugins: { legend: { labels: { boxWidth: 12 } } },
      scales: { x: { type: 'category', labels: [...new Set(hold.map(p => p.x).concat(sats.map(p => p.x)))].sort(), grid: { display: false }, ticks: { maxTicksLimit: 8, callback(v){ const l = this.getLabelForValue(v); return l.slice(0, 7); } } },
        y: { grid: gridY(), ticks: { callback: v => fr(v / 1000) + ' k' }, title: { display: true, text: 'BTC détenus' } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: 'sats par action' } } } } });
  }

  function drawMnav(h){
    const note = $('tdbMnavNote');
    if (!h || !h.btc || !h.mstr){ if (note) note.textContent = 'Historique indisponible (serveur local nécessaire).'; return; }
    const pts = dilutedPoints(), bm = {}; h.btc.dates.forEach((dt, i) => { bm[dt] = h.btc.closes[i]; });
    const btcNear = iso => { if (bm[iso]) return bm[iso]; const k = h.btc.dates.findIndex(x => x >= iso); return k >= 0 ? h.btc.closes[k] : null; };
    const labels = [], px = [], val = [], ratio = [];
    h.mstr.dates.forEach((dt, i) => {
      if (dt < '2021-01-01') return;   // avant : l'activité logiciel pesait encore lourd face à 21 000 BTC (multiple trompeur)
      const btc = holdingsAt(dt), dil = dilutedAt(pts, dt), b = btcNear(dt);
      if (!btc || !dil || !b) return;
      const v = btc * b / dil;
      labels.push(dt); px.push(h.mstr.closes[i]); val.push(v); ratio.push(h.mstr.closes[i] / v);
    });
    mk('tdbMnavCanvas', { type: 'line', data: { labels, datasets: [
      { label: 'Cours MSTR', data: px, borderColor: T().gold, borderWidth: 2, pointRadius: 0, yAxisID: 'y' },
      { label: 'Valeur des BTC par action (dilué)', data: val, borderColor: T().blue, borderWidth: 2, pointRadius: 0, yAxisID: 'y' },
      { label: 'Multiple (cours ÷ BTC par action)', data: ratio, borderColor: 'rgba(233,235,238,0.55)', borderWidth: 1.2, pointRadius: 0, yAxisID: 'y1' }
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { labels: { boxWidth: 12 } },
      tooltip: { callbacks: { label: c => c.dataset.yAxisID === 'y1' ? c.dataset.label + ' : ' + fr(c.parsed.y, 2) + '×' : c.dataset.label + ' : ' + usd(c.parsed.y) } } },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 8, callback(v){ return this.getLabelForValue(v).slice(0, 7); } } },
        y: { type: 'logarithmic', grid: gridY(), title: { display: true, text: '$ (échelle log)' } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: 'multiple' }, suggestedMin: 0 } } } });
    const last = ratio[ratio.length - 1], max = Math.max(...ratio), imax = ratio.indexOf(max);
    if (note) note.innerHTML = 'Multiple BRUT (sans dette ni préférentielles, dont l\'historique n\'est pas publié) : ' + fr(last, 2) + '× aujourd\'hui, ' + fr(max, 2) + '× au plus haut (' + frDate(labels[imax]) + '). Sous 1×, l\'action vaut moins que ses seuls bitcoins.';
  }

  function drawBuys(h){
    const d = M.data, byM = {};
    d.achats.forEach(a => { const m = a[0].slice(0, 7); const o = byM[m] = byM[m] || { btc: 0, usd: 0, buyBtc: 0, buyUsd: 0 }; o.btc += a[1]; if (a[1] > 0){ o.buyBtc += a[1]; o.buyUsd += a[3]; } });
    const months = Object.keys(byM).sort();
    const btcM = {}; if (h && h.btc) h.btc.dates.forEach((dt, i) => { btcM[dt.slice(0, 7)] = h.btc.closes[i]; });
    mk('tdbBuyCanvas', { type: 'bar', data: { labels: months, datasets: [
      { label: 'BTC achetés (ventes en rouge)', data: months.map(m => byM[m].btc), backgroundColor: months.map(m => byM[m].btc < 0 ? T().red : T().gold), yAxisID: 'y', order: 2 },
      { type: 'line', label: 'Prix moyen payé', data: months.map(m => byM[m].buyBtc ? byM[m].buyUsd / byM[m].buyBtc : null), borderColor: T().green, borderWidth: 0, pointRadius: 3, pointBackgroundColor: T().green, showLine: false, yAxisID: 'y1', order: 1 },
      { type: 'line', label: 'Bitcoin (fin de mois)', data: months.map(m => btcM[m] || null), borderColor: T().blue, borderWidth: 1.5, pointRadius: 0, spanGaps: true, yAxisID: 'y1', order: 0 }
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { labels: { boxWidth: 12 } },
      tooltip: { callbacks: { label: c => c.dataset.yAxisID === 'y' ? c.dataset.label.split(' (')[0] + ' : ' + fr(c.parsed.y) + ' BTC' : c.dataset.label + ' : ' + usd(c.parsed.y, 0) } } },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 12 } }, y: { grid: gridY(), title: { display: true, text: 'BTC' } }, y1: { position: 'right', grid: { display: false }, title: { display: true, text: 'prix du BTC ($)' } } } } });
  }

  window.TDB = { onCompany, onShow, _mstr: { M, calc } };
})();
