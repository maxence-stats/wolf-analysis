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
    const btn = $('tdbSubnavBtn'); if (btn) btn.style.display = 'none';   // déplacé dans l'onglet Valorisation (méthode « ₿ Bitcoin »), 2026-12-05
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
  // Scénarios par défaut (proposés le 2026-12-05). Changer SC_DEF_V remet tout le monde sur ces valeurs.
  const SC_DEF_V = 1, SC_DEF = { pess: { p: 30000, m: 0.9 }, real: { p: 60000, m: 1.15 }, opti: { p: 100000, m: 1.4 } };
  function scenarios(){ const sc = readSc(), ok = sc.defV === SC_DEF_V; const o = {}; ['pess', 'real', 'opti'].forEach(k => { o[k] = Object.assign({}, SC_DEF[k], ok ? sc[k] : null); }); return o; }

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
  const COL = { pess: '#E5636B', real: '#F2C43D', opti: '#4FD1A5' }, LAB = { pess: 'Pessimiste', real: 'Réaliste', opti: 'Optimiste' };
  const WHY = {
    pess: "Rechute comme 2022 (−77 % depuis le plus haut de 126 272 $ ≈ 29 000 $). La Bourse paie un peu moins que l'actif net.",
    real: "Retour vers le prix de revient moyen du réseau (~52 000 $) et la moyenne 200 semaines (~68 500 $) ; Standard Chartered vise 60 000 $. Multiple proche d'aujourd'hui.",
    opti: "Standard Chartered vise 100 000 $ en 2027 ; Bernstein 150 000 $. En marché haussier la prime revient (2 à 3× en 2024-2025) : 1,4× reste prudent."
  };
  let card = null;   // élément racine affiché

  /* Tableau de valorisation MSTR (2026-12-05, 2e version, demande de l'utilisateur) : affiché dans l'onglet VALORISATION (méthode « ₿ Bitcoin »).
     Le calcul pas à pas, les 3 multiples expliqués (P/actif net, mNAV de Strategy, capitalisation ÷ bitcoins), les scénarios en phrases,
     l'historique du multiple avec sa moyenne, les achats en graphique (points = achats, taille = volume, trait = prix de revient moyen),
     ce qui passe avant l'action en barres. Chaque graphique s'agrandit (⤢). */
  async function renderMstr(root){
    card = root;
    if (!M.data) root.innerHTML = '<p class="valo-intro">Chargement des chiffres strategy.com et des cours TradingView…</p>';
    try { await loadMstr(); } catch(e){ root.innerHTML = '<p class="tdb-warn">⚠ ' + esc(e.message) + '</p>'; return; }
    const d = M.data, b = d.bilan, P = M.live['BITSTAMP:BTCUSD'], px = M.live['NASDAQ:MSTR'];
    const ageJ = Math.round((Date.now() - Date.parse(d.asOf)) / 864e5);
    const miss = [!P && 'bitcoin', !px && 'cours MSTR'].filter(Boolean);
    if (miss.length){ root.innerHTML = '<p class="tdb-warn">⚠ Cours TradingView indisponible (' + miss.join(', ') + ') : impossible de calculer l\'actif net sans chiffre faux. Vérifie que le serveur local tourne (raccourci « Wolf Analysis »).</p>'; return; }
    const c = calc(P, px), S = scenarios(), bps = c.btcParActionBase;
    const head = '<div class="tdb-head"><div><h2 class="vv-h2" style="margin:0">₿ Valorisation d\'une trésorerie bitcoin</h2>' +
      '<p class="tdb-meta">Bilan strategy.com au <b>' + frDate(d.asOf) + '</b>' + (ageJ > 10 ? ' <span class="tdb-warn-inline">· vieux de ' + ageJ + ' jours : demande à Claude « mets à jour MSTR »</span>' : '') +
      ' · bitcoin et cours TradingView en direct à ' + new Date(M.liveAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '</p></div>' +
      '<button class="zoom-btn tdb-refresh" id="tdbRefresh" title="Relire les cours TradingView">↻ Actualiser</button></div>';

    // 1. Le calcul, pas à pas
    const eq = (k, v, sub, cls) => '<div class="tdb-eq-b ' + (cls || '') + '"><span>' + k + '</span><b>' + v + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
    const op = s => '<div class="tdb-eq-op">' + s + '</div>';
    const calcHtml = '<div class="tdb-card"><h3>Le prix juste d\'une action, pas à pas</h3><div class="tdb-eq">' +
      eq('Bitcoin par action', fr(bps, 6) + ' BTC', fr(bps * 1e8) + ' satoshis · ' + fr(b.btc) + ' BTC ÷ ' + fr(b.basic / 1e6, 1) + ' M d\'actions') + op('×') +
      eq('Prix du bitcoin', usd(P, 0), 'en direct', 'gold') + op('=') +
      eq('Bitcoins par action', usd(c.btcPS), '', 'blue') + op('+') +
      eq('Trésorerie', usd(c.cash / b.basic), bn(c.cash)) + op('−') +
      eq('Dette', usd(c.dette / b.basic), bn(c.dette), 'red') + op('−') +
      eq('Préférentielles', usd(c.pref / b.basic), bn(c.pref) + ' au nominal', 'red') + op('=') +
      eq('Actif net par action', usd(c.navPS), 'ce que vaut vraiment une action', 'tot') + '</div>' +
      '<p class="tdb-note">Cours <b>' + usd(px) + '</b> = <b>' + fr(px / c.navPS, 2) + '×</b> l\'actif net : ' + (px >= c.navPS ? 'tu paies ' + pct(px / c.navPS - 1, 0) + ' de plus que ce que vaut l\'action.' : 'tu paies ' + pct(1 - px / c.navPS, 0).replace('+', '') + ' de moins que ce que vaut l\'action.') +
      ' Prix de l\'action dans un scénario = actif net par action (au prix du bitcoin choisi) × le multiple que la Bourse voudra payer.</p></div>';

    // 2. Indicateurs
    const pnav = px / c.navPS;
    const tiles = '<div class="ratio-grid tdb-ind">' +
      tile('Cours MSTR', usd(px), 'capitalisation ' + bn(c.capi)) +
      tile('Bitcoin', usd(P, 0), 'payé ' + usd(b.pru, 0) + ' en moyenne par Strategy · ' + pct(P / b.pru - 1, 0), P >= b.pru ? 'pos' : 'neg') +
      tile('Actif net par action', usd(c.navPS), 'bitcoins + trésorerie − dette − préférentielles', c.navPS > 0 ? '' : 'neg') +
      tile('BTC par action', fr(bps * 1e8) + ' sats', 'BTC Yield ' + fr(b.btcYieldYtd, 1) + ' % depuis le 1er janvier', b.btcYieldYtd >= 0 ? 'pos' : 'neg') +
      tile('BTC « point mort »', usd(c.btcPointMort, 0), 'sous ce prix, l\'actif net vaut 0 · le BTC peut encore perdre ' + pct(c.btcPointMort / P - 1, 0).replace('+', ''), 'neg') +
      tile('Levier', fr(c.levier * 100, 0) + ' %', 'dette + préférentielles ÷ valeur des bitcoins') +
      tile('Charges par an', bn(c.chargesAn), 'dividendes + intérêts · trésorerie = ' + fr(c.cash / c.chargesAn, 1) + ' ans') +
      tile('BTC implicite', usd(c.btcImplicite, 0), 'le prix du bitcoin que paie le cours (valeur d\'entreprise ÷ BTC)') + '</div>';
    const mult = (k, v, f, txt, main) => '<div class="tdb-mx3' + (main ? ' main' : '') + '"><div class="k">' + k + '</div><div class="v">' + fr(v, 2) + '×</div><div class="f">' + f + '</div><p>' + txt + '</p></div>';
    const multHtml = '<div class="tdb-card"><h3>Trois façons de mesurer la « prime » — à ne pas mélanger</h3><div class="tdb-mx3-g">' +
      mult('Cours ÷ actif net', pnav, usd(px) + ' ÷ ' + usd(c.navPS), 'Le seul qui compte pour toi, actionnaire : la dette et les préférentielles sont payées AVANT toi. C\'est le multiple des scénarios.', true) +
      mult('mNAV de Strategy', c.mnavStrategy, '(capitalisation + dette + préférentielles − trésorerie) ÷ bitcoins', 'Le chiffre que Strategy publie sur strategy.com (« mNAV »). Mesure toute l\'entreprise, pas la part de l\'actionnaire.') +
      mult('Capitalisation ÷ bitcoins', c.mnavSimple, bn(c.capi) + ' ÷ ' + bn(c.btcValue), 'Le multiple « brut » : il oublie la dette. Sous 1×, l\'action SEMBLE valoir moins que ses bitcoins, mais ce n\'est pas le cas une fois la dette retirée. C\'est le seul dont on a l\'historique (graphique plus bas).') +
      '</div></div>';

    // 3. Scénarios
    const scCards = ['pess', 'real', 'opti'].map(k => '<div class="tdb-sc2" data-sc="' + k + '" style="border-top-color:' + COL[k] + '"><h4 style="color:' + COL[k] + '">' + LAB[k] + '</h4>' +
      '<div class="tdb-sc2-in"><label>Si le bitcoin vaut <input type="number" step="1000" data-scf="p" value="' + S[k].p + '"> $</label><label>et que la Bourse paie <input type="number" step="0.05" data-scf="m" value="' + S[k].m + '"> × l\'actif net</label></div>' +
      '<div class="tdb-sc2-out" data-out="' + k + '"></div><p class="tdb-note">' + esc(WHY[k]) + '</p></div>').join('');
    const scHtml = '<div class="tdb-card"><h3>Mes 3 scénarios (dans 2 à 3 ans)</h3><div class="tdb-sc2-g">' + scCards + '</div>' +
      '<p class="tdb-note">Bilan d\'aujourd\'hui : aucun achat ni aucune émission future comptés. Ce ne sont pas des prévisions.</p></div>';

    // 4. Graphiques
    const box = (id, t, note, tools) => '<div class="tdb-card"><div class="tdb-ch-head"><h3>' + t + '</h3><span class="tdb-grow"></span>' + (tools || '') + '<button class="zoom-btn tdb-zbtn" data-zoom="' + id + '" title="Agrandir">⤢</button></div><div class="tdb-chart-box"><canvas id="' + id + '"></canvas></div>' + (note ? '<p class="tdb-note" id="' + id + 'Note">' + note + '</p>' : '') + '</div>';
    const rng = M.rng || 3, rTools = [1, 2, 3, 5, 0].map(y => '<button class="tdb-seg' + (rng === y ? ' on' : '') + '" data-rng="' + y + '">' + (y ? y + ' an' + (y > 1 ? 's' : '') : 'Max') + '</button>').join('');
    const charts1 = box('tdbPxCanvas', 'Cours MSTR et mes scénarios', 'Cours hebdomadaire TradingView ; lignes = prix de l\'action dans chaque scénario, trait bleu = actif net par action aujourd\'hui.', rTools) +
      '<div class="tdb-grid2">' + box('tdbMultCanvas', 'Combien la Bourse a payé ses bitcoins, dans le temps', 'Chargement de l\'historique TradingView…') +
      box('tdbHoldCanvas', 'Combien de bitcoin dans une action', 'Chargement…', ['sats', 'pct', 'btc'].map(m => '<button class="tdb-seg' + ((M.hm || 'sats') === m ? ' on' : '') + '" data-hm="' + m + '">' + { sats: 'En satoshis', pct: 'En % par an', btc: 'BTC détenus' }[m] + '</button>').join('')) + '</div>' +
      box('tdbBuyCanvas', 'Ses achats de bitcoin (cours du bitcoin en blanc)', 'Chaque point = un achat, au prix payé (taille = nombre de BTC achetés ; rouge = vente). Trait or = son prix de revient moyen. Barres en bas = BTC achetés par mois.') +
      (d.financement && d.financement.length ? box('tdbFinCanvas', 'D\'où vient l\'argent, et où il va', 'Chargement…', ['m', 'q'].map(g => '<button class="tdb-seg' + ((M.fg || 'm') === g ? ' on' : '') + '" data-fg="' + g + '">' + (g === 'm' ? 'Par mois' : 'Par trimestre') + '</button>').join('')) : '');

    // 5. Ce qui passe avant l'action
    const items = d.converts.map(x => ({ k: x.nom.replace('Convert', 'Obligation'), v: x.notional, t: 'coupon ' + fr(x.coupon, 3) + ' % · remboursable dès le ' + frDate(x.put), col: '#8B93A0' }))
      .concat(c.prefRows.map(r => ({ k: r.k + ' · ' + r.nom, v: r.nominal, t: fr(r.div, 1) + ' % par an' + (r.ccy === 'EUR' ? ' (en €)' : '') + ' · coûte ' + bn(r.cout), col: '#4A9FE0' })));
    const maxI = Math.max(...items.map(x => x.v));
    const seniorHtml = '<div class="tdb-card"><h3>Ce qui passe avant l\'action : ' + bn(c.dette + c.pref) + '</h3><div class="tdb-sn">' +
      items.map(x => '<div class="tdb-sn-r"><span class="l">' + esc(x.k) + '</span><i><u style="width:' + (x.v / maxI * 100).toFixed(1) + '%;background:' + x.col + '"></u></i><b>' + bn(x.v) + '</b><span class="t">' + esc(x.t) + '</span></div>').join('') + '</div>' +
      '<p class="tdb-note">Gris = obligations convertibles (dette, remboursées en premier) ; bleu = actions préférentielles (perpétuelles, jamais remboursées mais payées avant l\'action). Aucune obligation n\'est convertible au cours actuel (prix de conversion le plus bas ' + usd(Math.min(...d.converts.map(x => x.strike))) + ').</p></div>';

    root.innerHTML = head + calcHtml + multHtml + tiles + scHtml + charts1 + seniorHtml;
    $('tdbRefresh').onclick = async () => { M.liveAt = null; await renderMstr(root); };
    root.querySelectorAll('[data-rng]').forEach(x => x.onclick = () => { M.rng = +x.dataset.rng; root.querySelectorAll('[data-rng]').forEach(y => y.classList.toggle('on', y === x)); drawPx(); });
    root.querySelectorAll('[data-fg]').forEach(x => x.onclick = () => { M.fg = x.dataset.fg; root.querySelectorAll('[data-fg]').forEach(y => y.classList.toggle('on', y === x)); drawFin(); });
    root.querySelectorAll('[data-hm]').forEach(x => x.onclick = () => { M.hm = x.dataset.hm; root.querySelectorAll('[data-hm]').forEach(y => y.classList.toggle('on', y === x)); drawHoldings(); });
    root.querySelectorAll('[data-zoom]').forEach(x => x.onclick = () => zoom(x.dataset.zoom, x.closest('.tdb-card').querySelector('h3').textContent));
    const upd = () => {
      const all = { defV: SC_DEF_V };
      root.querySelectorAll('.tdb-sc2').forEach(el => {
        const k = el.dataset.sc, p = parseFloat(el.querySelector('[data-scf=p]').value), m = parseFloat(el.querySelector('[data-scf=m]').value);
        all[k] = { p, m };
        const r = calc(p, px), prix = Math.max(0, r.navPS) * m;
        el.querySelector('[data-out]').innerHTML = '<div class="tdb-sc2-l"><span>Actif net par action</span><b>' + usd(r.navPS) + '</b></div><div class="tdb-sc2-l"><span>× ' + fr(m, 2) + '</span></div>' +
          '<div class="tdb-sc2-p">' + usd(prix) + '</div><div class="tdb-sc2-v ' + (prix >= px ? 'pos' : 'neg') + '">' + pct(prix / px - 1, 0) + ' par rapport au cours de ' + usd(px) + '</div>';
      });
      writeSc(all); drawPx();
    };
    root.querySelectorAll('.tdb-sc2 input').forEach(i => i.addEventListener('input', upd));
    if (typeof ensureChartJs === 'function') await ensureChartJs();
    upd(); drawHoldings(); drawFin();
    const h = await loadHist(); M.h = h;
    drawPx(); drawMult(); drawBuys();
  }

  function mk(id, cfg){ if (charts[id]) { charts[id].destroy(); delete charts[id]; } const el = $(id); if (!el || typeof Chart === 'undefined') return null; charts[id] = new Chart(el, cfg); BUILD[id] = cfg; return charts[id]; }
  const BUILD = {};
  const T = () => (typeof THEME !== 'undefined' ? THEME : { gold: '#D9A441', blue: '#4A9FE0', green: '#4FD1A5', red: '#E5636B', dim: '#8B93A0', hair: '#262E36' });
  const gridY = () => ({ color: 'rgba(255,255,255,0.05)' });
  const dateTick = v => { const t = new Date(v); return ('0' + (t.getMonth() + 1)).slice(-2) + '/' + t.getFullYear(); };
  const ts = iso => Date.parse(iso + 'T00:00:00Z');

  // Agrandir : la même configuration redessinée dans une fenêtre plein écran.
  function zoom(id, titre){
    const cfg = BUILD[id]; if (!cfg) return;
    let ov = $('tdbZoom');
    if (!ov){ ov = document.createElement('div'); ov.id = 'tdbZoom'; ov.className = 'tdb-zoom'; document.body.appendChild(ov);
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) close(); }); }
    const close = () => { ov.classList.remove('on'); if (charts.__zoom){ charts.__zoom.destroy(); delete charts.__zoom; } ov.innerHTML = ''; };
    ov.innerHTML = '<div class="tdb-zoom-p"><div class="tdb-ch-head"><h3>' + esc(titre) + '</h3><span class="tdb-grow"></span><button class="zoom-btn" id="tdbZoomX">✕ Fermer</button></div><div class="tdb-zoom-c"><canvas id="tdbZoomCanvas"></canvas></div></div>';
    ov.classList.add('on'); $('tdbZoomX').onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
    requestAnimationFrame(() => {
      const z = Object.assign({}, cfg, { data: { labels: cfg.data.labels, datasets: cfg.data.datasets.map(x => Object.assign({}, x, x.borderWidth ? { borderWidth: x.borderWidth * 1.4 } : {})) } });
      charts.__zoom = new Chart($('tdbZoomCanvas'), z);
    });
  }

  function drawPx(){
    const h = M.h, px = M.live['NASDAQ:MSTR'], note = $('tdbPxCanvasNote');
    if (!h || !h.mstr){ if (note) note.textContent = 'Historique indisponible (serveur local nécessaire).'; return; }
    const S = scenarios(), rng = M.rng || 3, from = rng ? new Date(Date.now() - rng * 365.25 * 864e5).toISOString().slice(0, 10) : '2020-08-01';
    const pts = []; h.mstr.dates.forEach((dt, i) => { if (dt >= from) pts.push({ x: ts(dt), y: h.mstr.closes[i] }); });
    pts.push({ x: Date.now(), y: px });
    const x0 = pts[0].x, x1 = pts[pts.length - 1].x, P = M.live['BITSTAMP:BTCUSD'];
    const hl = (v, col, lab, dash, fill) => ({ label: lab, data: [{ x: x0, y: v }, { x: x1, y: v }], borderColor: col, borderDash: dash || [8, 5], borderWidth: 2, pointRadius: 0, fill: fill || false, backgroundColor: 'rgba(242,196,61,0.07)' });
    const v = k => Math.max(0, calc(S[k].p, px).navPS) * S[k].m;
    mk('tdbPxCanvas', { type: 'line', data: { datasets: [
      { label: 'Cours MSTR', data: pts, borderColor: '#E9EBEE', borderWidth: 2, pointRadius: 0 },
      hl(v('opti'), COL.opti, 'Optimiste ' + usd(v('opti'), 0)), hl(v('real'), COL.real, 'Réaliste ' + usd(v('real'), 0), null, '-1'), hl(v('pess'), COL.pess, 'Pessimiste ' + usd(v('pess'), 0), null, '-1'),
      hl(calc(P, px).navPS, T().blue, 'Actif net aujourd\'hui ' + usd(calc(P, px).navPS), [3, 4])
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'nearest', intersect: false }, plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { title: it => new Date(it[0].parsed.x).toLocaleDateString('fr-FR'), label: c => c.dataset.label.split(' ')[0] + ' : ' + usd(c.parsed.y) } } },
      scales: { x: { type: 'linear', min: x0, max: x1, grid: { display: false }, ticks: { maxTicksLimit: 8, callback: dateTick } }, y: { grid: gridY(), ticks: { callback: v => fr(v) + ' $' } } } } });
  }

  // Multiple brut (capitalisation ÷ valeur des bitcoins) depuis 2021, avec moyenne et médiane.
  function basicAt(iso){ let r = null; const pts = M.data.actions.map(a => [a.d, a.basic]).concat(M.data.achats.filter(a => a[7]).map(a => [a[0], a[7]])).sort((x, y) => x[0].localeCompare(y[0]));
    for (const p of pts){ if (p[0] <= iso) r = p[1]; else break; } return r || (pts[0] && pts[0][1]); }
  function drawMult(){
    const h = M.h, note = $('tdbMultCanvasNote');
    if (!h || !h.btc || !h.mstr){ if (note) note.textContent = 'Historique indisponible (serveur local nécessaire).'; return; }
    const bm = {}; h.btc.dates.forEach((dt, i) => { bm[dt] = h.btc.closes[i]; });
    const btcNear = iso => { if (bm[iso]) return bm[iso]; const k = h.btc.dates.findIndex(x => x >= iso); return k >= 0 ? h.btc.closes[k] : null; };
    const pts = [];
    h.mstr.dates.forEach((dt, i) => { if (dt < '2021-01-01') return; const btc = holdingsAt(dt), sh = basicAt(dt), bp = btcNear(dt); if (btc && sh && bp) pts.push({ x: ts(dt), y: h.mstr.closes[i] * sh / (btc * bp) }); });
    const now = calc(M.live['BITSTAMP:BTCUSD'], M.live['NASDAQ:MSTR']).mnavSimple; pts.push({ x: Date.now(), y: now });
    const ys = pts.map(p => p.y), avg = ys.reduce((s, v) => s + v, 0) / ys.length, med = ys.slice().sort((a, b) => a - b)[Math.floor(ys.length / 2)];
    const y1 = ys.slice(-53), avg1 = y1.reduce((s, v) => s + v, 0) / y1.length, x0 = pts[0].x, x1 = pts[pts.length - 1].x;
    const max = Math.max(...ys), min = Math.min(...ys);
    const hl = (v, col, lab, dash) => ({ label: lab, data: [{ x: x0, y: v }, { x: x1, y: v }], borderColor: col, borderDash: dash, borderWidth: 1.6, pointRadius: 0 });
    mk('tdbMultCanvas', { type: 'line', data: { datasets: [
      { label: 'Capitalisation ÷ bitcoins', data: pts, borderColor: T().gold, backgroundColor: 'rgba(242,196,61,0.08)', fill: 'origin', borderWidth: 2, pointRadius: 0 },
      hl(avg, '#E9EBEE', 'Moyenne depuis 2021 ' + fr(avg, 2) + '×', [8, 5]), hl(med, T().blue, 'Médiane ' + fr(med, 2) + '×', [3, 4]), hl(1, T().red, '1× = ses seuls bitcoins', [2, 3])
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'nearest', intersect: false }, plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { title: it => new Date(it[0].parsed.x).toLocaleDateString('fr-FR'), label: c => c.dataset.label.split(' ')[0] + ' : ' + fr(c.parsed.y, 2) + '×' } } },
      scales: { x: { type: 'linear', min: x0, max: x1, grid: { display: false }, ticks: { maxTicksLimit: 7, callback: dateTick } }, y: { grid: gridY(), suggestedMin: 0, ticks: { callback: v => fr(v, 1) + '×' } } } } });
    if (note) note.innerHTML = '<span class="tdb-stat">Aujourd\'hui <b>' + fr(now, 2) + '×</b></span><span class="tdb-stat">Moyenne depuis 2021 <b>' + fr(avg, 2) + '×</b></span><span class="tdb-stat">Médiane <b>' + fr(med, 2) + '×</b></span><span class="tdb-stat">Moyenne sur 1 an <b>' + fr(avg1, 2) + '×</b></span><span class="tdb-stat">Plus haut <b>' + fr(max, 2) + '×</b></span><span class="tdb-stat">Plus bas <b>' + fr(min, 2) + '×</b></span><br>' +
      'Multiple BRUT, sans la dette (son historique n\'est pas publié semaine par semaine). Aujourd\'hui, avec la dette et les préférentielles, le cours vaut ' + fr(M.live['NASDAQ:MSTR'] / calc(M.live['BITSTAMP:BTCUSD'], M.live['NASDAQ:MSTR']).navPS, 2) + '× l\'actif net.';
  }

  function holdingsAt(iso){ let r = 0; for (const a of M.data.achats){ if (a[0] <= iso) r = a[4]; else break; } return r; }
  /* Bitcoin dans une action (2026-12-16, demande de l'utilisateur : « un endroit en pourcentage, un endroit en chiffres »).
     Mesure = satoshis par action DILUÉE (BTC détenus ÷ actions diluées de strategy.com), la même que le « BTC Yield » de Strategy.
     3 vues : en satoshis (courbe), en % par an (BTC Yield de chaque année, l'année en cours depuis le 1er janvier), BTC détenus. */
  function satsSeries(){
    const d = M.data, byD = {};
    d.actions.forEach(a => { if (a.diluted) byD[a.d] = { d: a.d, btc: a.btc, sh: a.diluted }; });
    d.achats.forEach(a => { if (a[6]) byD[a[0]] = { d: a[0], btc: a[4], sh: a[6] }; });
    return Object.values(byD).sort((x, y) => x.d.localeCompare(y.d)).map(p => Object.assign(p, { s: p.btc / p.sh * 1e8 }));
  }
  function drawHoldings(){
    const d = M.data, mode = M.hm || 'sats', S = satsSeries(), note = $('tdbHoldCanvasNote'), last = S[S.length - 1];
    const peak = S.reduce((m, p) => p.s > m.s ? p : m, S[0]);
    const yEnd = y => { let r = null; S.forEach(p => { if (p.d <= y + '-12-31') r = p; }); return r; };
    const y0 = +S[0].d.slice(0, 4), yN = +last.d.slice(0, 4), years = [];
    for (let y = y0 + 1; y <= yN; y++){ const a = yEnd(y - 1), b = yEnd(y); if (a && b && b !== a) years.push({ y, a, b, v: b.s / a.s - 1, ytd: y === yN && b.d < y + '-12-31' }); }
    const tip = { title: it => new Date(it[0].parsed.x).toLocaleDateString('fr-FR') };
    const base = { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'nearest', intersect: false }, plugins: { legend: { display: false } } };
    if (mode === 'pct'){
      mk('tdbHoldCanvas', { type: 'bar', data: { labels: years.map(o => o.y + (o.ytd ? ' (depuis le 1er janv.)' : '')), datasets: [
        { label: 'Bitcoin par action sur l\'année', data: years.map(o => o.v * 100), backgroundColor: years.map(o => o.v >= 0 ? 'rgba(79,209,165,0.75)' : 'rgba(229,99,107,0.8)'), borderRadius: 4 }
      ] }, options: Object.assign({}, base, { interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => { const o = years[c.dataIndex]; return [pct(o.v, 1) + ' de bitcoin par action', fr(o.a.s) + ' → ' + fr(o.b.s) + ' satoshis', 'BTC ' + pct(o.b.btc / o.a.btc - 1, 0) + ' · actions ' + pct(o.b.sh / o.a.sh - 1, 0)]; } } } },
        scales: { x: { grid: { display: false } }, y: { grid: gridY(), ticks: { callback: v => fr(v) + ' %' } } } }) });
    } else if (mode === 'btc'){
      mk('tdbHoldCanvas', { type: 'line', data: { datasets: [
        { label: 'BTC détenus', data: d.achats.map(a => ({ x: ts(a[0]), y: a[4] })), stepped: true, borderColor: T().gold, backgroundColor: 'rgba(242,196,61,0.10)', fill: 'origin', borderWidth: 2, pointRadius: 0 }
      ] }, options: Object.assign({}, base, { plugins: { legend: { display: false }, tooltip: { callbacks: Object.assign({ label: c => fr(c.parsed.y) + ' BTC' }, tip) } },
        scales: { x: { type: 'linear', grid: { display: false }, ticks: { maxTicksLimit: 7, callback: dateTick } }, y: { grid: gridY(), ticks: { callback: v => fr(v / 1000) + ' k BTC' } } } }) });
    } else {
      mk('tdbHoldCanvas', { type: 'line', data: { datasets: [
        { label: 'Satoshis par action', data: S.map(p => ({ x: ts(p.d), y: p.s, p })), borderColor: T().blue, backgroundColor: 'rgba(74,159,224,0.10)', fill: 'origin', borderWidth: 2.2, pointRadius: 0, pointHoverRadius: 4 },
        { label: 'Plus haut', data: [{ x: ts(peak.d), y: peak.s, p: peak }], borderColor: T().green, backgroundColor: T().green, pointRadius: 5, showLine: false },
        { label: 'Aujourd\'hui', data: [{ x: ts(last.d), y: last.s, p: last }], borderColor: T().gold, backgroundColor: T().gold, pointRadius: 5, showLine: false }
      ] }, options: Object.assign({}, base, { plugins: { legend: { display: false }, tooltip: { callbacks: Object.assign({ label: c => { const p = c.raw.p; return [fr(p.s) + ' satoshis par action', fr(p.btc) + ' BTC ÷ ' + fr(p.sh / 1e6, 1) + ' M d\'actions']; } }, tip) } },
        scales: { x: { type: 'linear', grid: { display: false }, ticks: { maxTicksLimit: 7, callback: dateTick } }, y: { grid: gridY(), suggestedMin: 0, ticks: { callback: v => fr(v / 1000) + ' k sats' } } } }) });
    }
    if (!note) return;
    const cur = years[years.length - 1], stat = (k, v, cls) => '<span class="tdb-stat">' + k + ' <b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></span>';
    const dP = last.s / peak.s - 1;
    note.innerHTML = stat('Aujourd\'hui', fr(last.s) + ' sats') + stat('Plus haut (' + frDate(peak.d) + ')', fr(peak.s) + ' sats') +
      stat('Depuis le plus haut', pct(dP, 1), dP >= 0 ? 'pos' : 'neg') + (cur ? stat(cur.ytd ? 'Depuis le 1er janvier' : String(cur.y), pct(cur.v, 1), cur.v >= 0 ? 'pos' : 'neg') : '') + '<br>' +
      (last === peak ? 'Le bitcoin par action est à son plus haut.' :
        'Depuis le plus haut : bitcoins <b>' + pct(last.btc / peak.btc - 1, 1) + '</b>, actions <b>' + pct(last.sh / peak.sh - 1, 1) + '</b>. ' +
        (last.sh / peak.sh > last.btc / peak.btc ? 'Strategy a créé des actions plus vite qu\'elle n\'a acheté de bitcoins : chaque action contient moins de bitcoin. C\'est ce chiffre que l\'actionnaire doit voir monter.' : 'Chaque action contient plus de bitcoin.')) +
      ' <span class="tdb-dim">Satoshis par action diluée (1 BTC = 100 millions de satoshis), comme le « BTC Yield » de Strategy · relevé strategy.com du ' + frDate(last.d) + '.</span>';
  }

  /* D'où vient l'argent (2026-12-16, demande de l'utilisateur : « comment elle lève son argent, je dois voir l'évolution »).
     Source : les 8-K hebdomadaires de Strategy (tableau « ATM Update » = actions vendues et produit net par titre, « Repurchase » = rachats,
     note de bas de page = usage). Relevés par Claude dans mstr.json « financement » : {d, du, au, src:{MSTR,STRC,STRF,STRK,STRD,STRE,CONV,AUTRE} M$,
     rach:{titre: M$}, btc: M$, divReserve: M$ (réserve USD utilisée pour les dividendes), usdReserve, usdCash}. Au-dessus de zéro = argent levé ;
     en dessous = rachats ; trait vert = argent mis dans le bitcoin. Les semaines sans 8-K ne sont pas couvertes (signalé). */
  const FIN_SRC = [['MSTR', 'Actions MSTR (ordinaires)', '#D9A441'], ['STRC', 'STRC', '#4A9FE0'], ['STRF', 'STRF', '#7FB8EA'], ['STRK', 'STRK', '#2E6FA8'],
    ['STRD', 'STRD', '#A9CDEF'], ['STRE', 'STRE (en euros)', '#5AA0A8'], ['CONV', 'Obligations convertibles', '#8B93A0'], ['BTCV', 'Ventes de bitcoin', '#F08A4B'], ['AUTRE', 'Autre', '#5C6470']];
  function drawFin(){
    const d = M.data, F = d.financement, note = $('tdbFinCanvasNote'); if (!F || !F.length || !$('tdbFinCanvas')) return;
    const g = M.fg || 'm', key = iso => g === 'm' ? iso.slice(0, 7) : iso.slice(0, 4) + '-T' + (Math.floor((+iso.slice(5, 7) - 1) / 3) + 1);
    const lab = k => g === 'm' ? ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][+k.slice(5, 7) - 1] + ' ' + k.slice(2, 4) : k.slice(5) + ' ' + k.slice(0, 4);
    const B = {};
    F.forEach(f => { const k = key(f.au || f.d), o = B[k] || (B[k] = { src: {}, rach: 0, btc: 0, div: 0 });
      Object.entries(f.src || {}).forEach(([s, v]) => { const t = FIN_SRC.some(x => x[0] === s) ? s : 'AUTRE'; o.src[t] = (o.src[t] || 0) + (+v || 0); });
      Object.values(f.rach || {}).forEach(v => { o.rach += +v || 0; }); o.btc += +f.btc || 0; o.div += +f.divReserve || 0; });
    const K = Object.keys(B).sort();
    const ds = FIN_SRC.filter(x => K.some(k => B[k].src[x[0]])).map(x => ({ label: x[1], data: K.map(k => B[k].src[x[0]] || 0), backgroundColor: x[2], stack: 's', order: 2 }));
    if (K.some(k => B[k].rach)) ds.push({ label: 'Rachats de STRC', data: K.map(k => -B[k].rach), backgroundColor: 'rgba(229,99,107,0.85)', stack: 's', order: 2 });
    ds.push({ label: 'Mis dans le bitcoin', type: 'line', data: K.map(k => B[k].btc), borderColor: '#4FD1A5', backgroundColor: '#4FD1A5', borderWidth: 2.5, pointRadius: 3, order: 1 });
    mk('tdbFinCanvas', { type: 'bar', data: { labels: K.map(lab), datasets: ds }, options: { responsive: true, maintainAspectRatio: false, animation: false,
      interaction: { mode: 'index', intersect: false }, plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { filter: c => Math.abs(c.parsed.y) > 0.05, callbacks: { label: c => c.dataset.label + ' : ' + fr(Math.abs(c.parsed.y), 0) + ' M$' + (c.parsed.y < 0 ? ' (sortie)' : '') } } },
      scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid: gridY(), ticks: { callback: v => (Math.abs(v) >= 1000 ? fr(v / 1000, 1) + ' Md' : fr(v)) + ' $' } } } } });
    if (!note) return;
    // Synthèse sur 3 mois glissants
    const last = F.map(f => f.au || f.d).sort().pop(), from = new Date(Date.parse(last) - 91 * 864e5).toISOString().slice(0, 10);
    const R = F.filter(f => (f.au || f.d) > from), tot = {}; let lev = 0, rach = 0, btc = 0, div = 0;
    R.forEach(f => { Object.entries(f.src || {}).forEach(([s, v]) => { tot[s] = (tot[s] || 0) + (+v || 0); lev += +v || 0; }); Object.values(f.rach || {}).forEach(v => { rach += +v || 0; }); btc += +f.btc || 0; div += +f.divReserve || 0; });
    const share = s => lev ? fr((tot[s] || 0) / lev * 100, 0) + ' %' : '—';
    const mstrM = tot.MSTR || 0, prefM = lev - mstrM - (tot.CONV || 0) - (tot.BTCV || 0);
    const lr = F.filter(f => f.usdReserve != null).sort((a, b) => (a.au || a.d).localeCompare(b.au || b.d)).pop();
    const stat = (k, v, cls) => '<span class="tdb-stat">' + k + ' <b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></span>';
    note.innerHTML = '<b>Sur les 3 derniers mois</b> (8-K du ' + frDate(from) + ' au ' + frDate(last) + ') :<br>' +
      stat('Argent levé', bn(lev * 1e6)) + stat('dont actions MSTR', share('MSTR')) + stat('dont préférentielles', lev ? fr(prefM / lev * 100, 0) + ' %' : '—') + (tot.BTCV ? stat('dont ventes de bitcoin', share('BTCV'), 'neg') : '') +
      stat('Rachats de préférentielles', bn(rach * 1e6), rach ? 'neg' : '') + stat('Mis dans le bitcoin', bn(btc * 1e6), 'pos') + (div ? stat('Dividendes payés par la réserve', bn(div * 1e6)) : '') +
      (lr ? stat('Réserve USD', bn(lr.usdReserve * 1e6)) : '') + '<br>' +
      'Au-dessus de zéro : l\'argent levé, titre par titre. En dessous : les rachats. Trait vert : ce qui a vraiment acheté du bitcoin. ' +
      '<span class="tdb-dim">Source : déclarations 8-K hebdomadaires de Strategy (produit net des ventes « ATM »), relevées par Claude. Une semaine sans déclaration n\'apparaît pas.</span>';
  }

  // Achats : cours du bitcoin, un point par achat (taille = volume), prix de revient moyen, volume mensuel en barres.
  function drawBuys(){
    const d = M.data, h = M.h, A = d.achats, maxB = Math.max(...A.map(a => Math.abs(a[1])));
    const rad = a => 3 + Math.sqrt(Math.abs(a[1]) / maxB) * 17;
    const byM = {}; A.forEach(a => { if (a[1] > 0){ const m = a[0].slice(0, 7); byM[m] = (byM[m] || 0) + a[1]; } });
    const mv = Object.entries(byM).map(([m, v]) => ({ x: ts(m + '-15'), y: v })), maxM = Math.max(...mv.map(p => p.y));
    const line = h && h.btc ? h.btc.dates.map((dt, i) => ({ x: ts(dt), y: h.btc.closes[i] })).filter(p => p.x >= ts('2020-06-01')) : [];
    const buys = A.filter(a => a[1] > 0), sells = A.filter(a => a[1] < 0);
    mk('tdbBuyCanvas', { type: 'line', data: { datasets: [
      { label: 'Bitcoin', data: line, borderColor: '#C9CED6', borderWidth: 1.8, pointRadius: 0, yAxisID: 'y', order: 3 },
      { label: 'Prix de revient moyen', data: A.map(a => ({ x: ts(a[0]), y: a[5] })), stepped: true, borderColor: T().gold, borderWidth: 2.5, pointRadius: 0, yAxisID: 'y', order: 2 },
      { label: 'Achats', type: 'bubble', data: buys.map(a => ({ x: ts(a[0]), y: a[2], r: rad(a), btc: a[1], usd: a[3] })), backgroundColor: 'rgba(79,209,165,0.28)', borderColor: '#4FD1A5', borderWidth: 1, yAxisID: 'y', order: 1 },
      { label: 'Ventes', type: 'bubble', data: sells.map(a => ({ x: ts(a[0]), y: a[2], r: rad(a), btc: a[1], usd: a[3] })), backgroundColor: 'rgba(229,99,107,0.6)', borderColor: '#E5636B', borderWidth: 1, yAxisID: 'y', order: 1 },
      { label: 'BTC achetés par mois', type: 'bar', data: mv, backgroundColor: 'rgba(74,159,224,0.45)', barThickness: 5, yAxisID: 'y2', order: 4 }
    ] }, options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { labels: { boxWidth: 12 } },
      tooltip: { callbacks: { title: it => new Date(it[0].parsed.x).toLocaleDateString('fr-FR'), label: c => { const r = c.raw;
        if (r && r.btc != null) return (r.btc < 0 ? 'Vente de ' : 'Achat de ') + fr(Math.abs(r.btc)) + ' BTC à ' + usd(c.parsed.y, 0) + ' (' + bn(Math.abs(r.usd)) + ')';
        if (c.dataset.yAxisID === 'y2') return fr(c.parsed.y) + ' BTC achetés ce mois-là';
        return c.dataset.label + ' : ' + usd(c.parsed.y, 0); } } } },
      scales: { x: { type: 'linear', min: ts('2020-07-01'), max: Date.now(), grid: { display: false }, ticks: { maxTicksLimit: 8, callback: dateTick } },
        y: { grid: gridY(), ticks: { callback: v => fr(v / 1000) + ' k$' }, title: { display: true, text: 'prix du bitcoin' } },
        y2: { display: false, min: 0, max: maxM * 4 } } } });
  }

  // NAV nette par action au prix du BTC du moment (utilisée par 🎙 Le Live, étape « Combien elle vaut », type « Trésorerie bitcoin »).
  async function navNow(sym){
    if (sym !== 'NASDAQ:MSTR') return null;
    await loadMstr(); const P = M.live['BITSTAMP:BTCUSD'], px = M.live['NASDAQ:MSTR']; if (!P) return null;
    const c = calc(P, px); return { navPS: c.navPS, btc: c.btc, P, prixMstr: px, nav: c.nav, at: M.liveAt, asOf: M.data.asOf, c, data: M.data, navAt: p => calc(p, px).navPS, scen: scenarios() };
  }

  /* Onglet Valorisation : méthode « ₿ Bitcoin » pour une trésorerie bitcoin (MSTR). Choisie d'office quand on ouvre MSTR
     (sauf si l'utilisateur a cliqué une autre méthode pour elle) ; une autre entreprise retrouve sa méthode habituelle. */
  let prevMetric = null, mstrChoice = null;
  const isMstrNom = nom => !!nom && /(^|:)MSTR$/i.test(tvOf(nom));
  function hookValo(){
    if (typeof window.renderValorisation !== 'function' || window.renderValorisation._tdb) return;
    const origR = window.renderValorisation, origS = window.setValorisationMetric;
    const wrapped = function(nom){
      const page = $('pageValorisation'), btn = $('vvBtcBtn'), root = $('valoBtcRoot'), mstr = isMstrNom(nom);
      if (btn) btn.style.display = mstr ? '' : 'none';
      if (mstr){ const want = mstrChoice || 'btc'; if (valorisationMetric !== want){ if (want === 'btc') prevMetric = valorisationMetric; valorisationMetric = want; } }
      else if (valorisationMetric === 'btc') valorisationMetric = prevMetric && prevMetric !== 'btc' ? prevMetric : 'fcf';
      document.querySelectorAll('#valoMetricToggle button[data-metric]').forEach(b => b.classList.toggle('active', b.dataset.metric === valorisationMetric));
      if (mstr && valorisationMetric === 'btc'){ if (page) page.classList.add('vv-btc-mode'); const h = companies[nom]; if (h && h.length && typeof renderValoHeader === 'function') try { renderValoHeader(nom, h[h.length - 1]); } catch(e){} if (root) renderMstr(root); return; }
      if (page) page.classList.remove('vv-btc-mode');
      return origR.apply(this, arguments);
    };
    wrapped._tdb = true; window.renderValorisation = wrapped;
    if (typeof origS === 'function') window.setValorisationMetric = function(m){ if (isMstrNom(activeCompany)) mstrChoice = m; else if (m === 'btc') return; return origS.apply(this, arguments); };
  }
  hookValo();
  window.TDB = { onCompany, onShow, navNow, has: sym => sym === 'NASDAQ:MSTR', _mstr: { M, calc } };
})();
