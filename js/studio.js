/* ======================= WOLF STUDIO (2026-11-12) =======================
   Onglet « 🎬 Studio » : 1) MINIATURES YouTube (17 modèles, 45 mises en page validés avec l'utilisateur sur maquette :
   https://claude.ai/artifact/B4bfYADeVQL6G83Q4kJ6WX) ; 2) SHORT « Wolf Portfolio de la semaine » enregistré avec la webcam et
   le micro du bureau (maquette https://claude.ai/artifact/Gg5cj3sSavP5FRYf14QgSL).
   Règles : textes SANS accents (up()), coin bas droit libre (durée YouTube), chiffres calculés (cours TradingView, Mes portefeuilles)
   mais toujours modifiables à la main (champs « calculé, modifiable » : vide = calcul). Loups = banque de l'utilisateur, lue par le
   serveur (/api/studio/wolves, /api/studio/wolf, versions allégées en cache), jamais modifiée. Images ajoutées = /api/atelier/media.
   Données = FICHIER data/mes-portefeuilles/studio.json (store « studio ») : miniatures enregistrées (items, jamais effacées sans
   déclaration), réglages du short, corbeille. Logos TradingView chargés en CORS (sinon export PNG impossible). */
(function(){
'use strict';
const PAGE_ID = 'pageStudio';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isNum = v => typeof v === 'number' && isFinite(v);
const fr = (v, d = 0) => isNum(v) ? v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[  ]/g, ' ') : '—';
const sgn = (v, d = 0) => isNum(v) ? (v >= 0 ? '+' : '−') + fr(Math.abs(v), d) + ' %' : '—';
const up = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const dt = s => new Date(s + 'T12:00:00');
const addD = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const Y = '#EEFF41', AF = 'Anton, Impact, "Arial Narrow", sans-serif', BF = '"Plus Jakarta Sans", "Segoe UI", sans-serif';

/* ---------- loups : banque de l'utilisateur ---------- */
const POSES = {"pointe": "IMAGE HORIZONTALE/ChatGPT Image 14 août 2026, 23_53_57.png", "loupe": "IMAGE HORIZONTALE/ChatGPT Image 16 août 2026, 13_49_27.png", "jumelles": "IMAGE HORIZONTALE/Loup analyste au cœur des marchés d’or.png", "calculatrice": "IMAGE HORIZONTALE/ChatGPT Image 20 août 2026, 23_34_38.png", "journal": "IMAGE HORIZONTALE/Loup analyste et marchés financiers.png", "calendrier": "IMAGE HORIZONTALE/Loup analyste et calendrier financier.png", "casque": "IMAGE HORIZONTALE/ChatGPT Image 15 août 2026, 00_14_00.png", "casque_rouge": "IMAGE HORIZONTALE/ChatGPT Image 21 août 2026, 10_58_57.png", "portefeuille": "IMAGE HORIZONTALE/ChatGPT Image 14 août 2026, 23_42_55.png", "billets": "IMAGE HORIZONTALE/ChatGPT Image 15 août 2026, 00_01_07.png", "eventail": "IMAGE HORIZONTALE/revenus.png", "coffre": "IMAGE HORIZONTALE/ChatGPT Image 16 août 2026, 13_48_34.png", "bouclier": "IMAGE HORIZONTALE/substituabilite.png", "question": "IMAGE HORIZONTALE/Loup penseur et point d’interrogation doré.png", "pensif": "IMAGE HORIZONTALE/ChatGPT Image 14 août 2026, 23_52_03.png", "explique": "IMAGE HORIZONTALE/ChatGPT Image 14 août 2026, 23_45_27.png", "bras_ouverts": "IMAGE HORIZONTALE/ChatGPT Image 20 août 2026, 13_10_29.png", "bras_croises": "IMAGE HORIZONTALE/conclusion.png", "boxe": "IMAGE HORIZONTALE/concurrents.png", "stop": "IMAGE HORIZONTALE/ChatGPT Image 14 août 2026, 23_46_23.png", "pancarte": "IMAGE HORIZONTALE/ChatGPT Image 15 août 2026, 00_03_48.png", "panique": "IMAGE HORIZONTALE/ChatGPT Image 15 août 2026, 14_09_16.png", "crash": "IMAGE HORIZONTALE/ChatGPT Image 21 août 2026, 10_56_54.png", "risques": "IMAGE HORIZONTALE/ChatGPT Image 6 sept. 2026, 16_16_30.png", "chaines": "IMAGE HORIZONTALE/ChatGPT Image 14 août 2026, 23_56_45 (1).png", "facepalm": "IMAGE HORIZONTALE/ChatGPT Image 14 août 2026, 23_51_12.png", "rire": "IMAGE HORIZONTALE/actionnariat.png", "hausse": "IMAGE HORIZONTALE/perspectives.png"};
const wolfUrl = (ref, small) => {
  if (!ref) return '';
  if (ref.startsWith('media:')) return '/api/atelier/media?f=' + encodeURIComponent(ref.slice(6));
  return '/api/studio/wolf?s=' + (small ? 't' : 'f') + '&f=' + encodeURIComponent(POSES[ref] || ref);
};
// Téléphone (2026-12-19) : site en ligne, sans le serveur du PC. Cours et recherche passent par js/telephone.js, les loups
// des shorts par la copie envoyée par le PC (stk/<clé>.png), les réglages restent sur le téléphone (localStorage).
const PHONE = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const TEL_KEY = 'wolfStudioTel';
let bankList = null, bankAt = 0;   // fichiers des banques (chemins relatifs) ; relus à chaque ouverture de l'onglet (images ajoutées entre-temps)
async function loadBank(force){
  if (bankList && !force && Date.now() - bankAt < 20000) return bankList; bankAt = Date.now();
  try { const r = await fetch('/api/studio/wolves', { cache: 'no-store' }); const j = await r.json(); bankList = j.ok ? j.files || [] : []; } catch(e){ bankList = []; }
  return bankList;
}

/* ---------- images : CORS pour les logos (sinon export impossible) ---------- */
const IMGC = {};
function loadImg(url){
  if (!url) return Promise.resolve(null);
  if (!IMGC[url]) IMGC[url] = new Promise(res => {
    const im = new Image();
    if (/^https?:/.test(url) && !url.startsWith(location.origin)) im.crossOrigin = 'anonymous';
    im.onload = () => { im._ok = true; res(im); }; im.onerror = () => res(null); im.src = url;
  });
  return IMGC[url];
}
const imgNow = url => { const p = IMGC[url]; return p && p._v ? p._v : null; };
async function img(url){ const im = await loadImg(url); if (IMGC[url]) IMGC[url]._v = im; return im; }
const tvLogo = id => id ? 'https://s3-symbol-logo.tradingview.com/' + id + '--big.svg' : '';
const SPECIAL = { chatgpt: ['ChatGPT', 'data/ai-logos/chatgpt.svg'], claude: ['Claude', 'data/ai-logos/claude.svg'], gemini: ['Gemini', 'data/ai-logos/gemini.svg'], grok: ['Grok', 'data/ai-logos/grok.svg'], WOLF: ['Wolf Portfolio', 'data/wolf-tete.png'], EUR: ['Euro', ''], CAC: ['CAC 40', ''], SPX: ['S&P 500', ''] };
const logoUrl = it => !it ? '' : it.k ? (SPECIAL[it.k] ? SPECIAL[it.k][1] : '') : tvLogo(it.logoid);
const nameOf = it => !it ? '' : it.alias ? it.alias : it.k ? (SPECIAL[it.k] ? SPECIAL[it.k][0] : it.k) : (it.name || (it.sym || '').split(':')[1] || '');
// Matières premières (2026-11-20) : la recherche du serveur ne renvoie que des actions et des ETF ; ces lignes sont proposées
// EN PREMIER quand le texte tapé correspond (nom français ou anglais, sans accents). Symboles et logos vérifiés sur TradingView.
const COMMOS = [
  ['TVC:GOLD', 'Or', 'metal/gold', 'or gold xau'], ['TVC:SILVER', 'Argent', 'metal/silver', 'argent silver xag'],
  ['TVC:USOIL', 'Pétrole WTI', 'crude-oil', 'petrole wti oil brut crude'], ['TVC:UKOIL', 'Pétrole Brent', 'crude-oil', 'petrole brent oil brut crude'],
  ['COMEX:HG1!', 'Cuivre', 'metal/copper', 'cuivre copper'], ['NYMEX:NG1!', 'Gaz naturel', 'natural-gas', 'gaz naturel natural gas'],
  ['TVC:PLATINUM', 'Platine', 'metal/platinum', 'platine platinum'], ['TVC:PALLADIUM', 'Palladium', 'metal/palladium', 'palladium'],
  ['CBOT:ZW1!', 'Blé', 'commodity/wheat', 'ble wheat'], ['CBOT:ZC1!', 'Maïs', 'commodity/corn', 'mais corn'],
  ['CBOT:ZS1!', 'Soja', 'commodity/soybean', 'soja soybean'], ['ICEUS:KC1!', 'Café', 'commodity/coffee', 'cafe coffee'],
  ['ICEUS:CC1!', 'Cacao', 'cocoa', 'cacao cocoa'], ['ICEUS:SB1!', 'Sucre', 'commodity/sugar', 'sucre sugar'],
  ['BITSTAMP:BTCUSD', 'Bitcoin', 'crypto/XTVCBTC', 'bitcoin btc crypto'], ['BITSTAMP:ETHUSD', 'Ethereum', 'crypto/XTVCETH', 'ethereum eth ether crypto']
].map(([symbol, name, logoid, kw]) => ({ symbol, name, logoid, type: 'commodity', kw: kw + ' matieres premieres commodities' }));
// Raccourcis du Sommaire hebdo (boutons « ＋ » sous la recherche)
const QUICK = ['TVC:GOLD', 'TVC:SILVER', 'TVC:USOIL', 'TVC:UKOIL', 'COMEX:HG1!', 'NYMEX:NG1!', 'TVC:PLATINUM', 'BITSTAMP:BTCUSD', 'BITSTAMP:ETHUSD'];
const noAcc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function commoMatches(q){
  const t = noAcc(q); if (t.length < 2) return [];
  return COMMOS.filter(c => noAcc(c.name).startsWith(t) || c.kw.split(' ').some(w => w.startsWith(t)) || (t.length >= 3 && c.kw.includes(t)))
    .map(({ symbol, name, logoid, type }) => ({ symbol, name, logoid, type }));
}
// Recherche TradingView (actions + ETF via le serveur) + matières premières en tête. Même forme de résultat partout.
async function tvSearch(q){
  const mine = commoMatches(q);
  let rest = [];
  try { const r = await fetch('/api/tv/search?all=1&q=' + encodeURIComponent(q.trim().slice(0, 50)), { cache: 'no-store' }); const j = await r.json(); rest = j.ok ? (j.results || []) : []; } catch(e){ if (!mine.length) throw e; }
  return mine.concat(rest.filter(r => !mine.some(m => m.symbol === r.symbol))).slice(0, 8);
}
async function ensureLogo(it){
  if (!it || it.k) return;
  if (!it.logoid && it.sym){ const s = await snap(it.sym); if (s && s.logoid) it.logoid = s.logoid; }
}

/* ---------- données TradingView ---------- */
const SNAP = {};
function snap(sym){
  if (!sym || typeof tvFetchSnapshot !== 'function') return Promise.resolve(null);
  if (!SNAP[sym]) SNAP[sym] = tvFetchSnapshot(sym, true).catch(() => null);
  return SNAP[sym];
}
const HIST = {};
function history(sym){
  if (!HIST[sym]) HIST[sym] = (async () => {
    const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(sym) + '&from=2000-01-01&adj=1', { cache: 'no-store' });
    const j = await r.json(); const h = j.ok && j.data && j.data[sym];
    if (!h || !h.bars || !h.bars.length) throw new Error('cours indisponibles pour ' + sym);
    const w = [], wd = []; let last = null;   // une clôture par semaine (la dernière) + sa date (secondes)
    h.bars.forEach(([t, c]) => { const d = new Date(t * 1000), k = d.getUTCFullYear() + '-' + Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 6048e5); if (k !== last){ w.push(c); wd.push(t); last = k; } else { w[w.length - 1] = c; wd[wd.length - 1] = t; } });
    HIST[sym]._d = wd; HIST[sym]._ccy = h.ccy || null; HIST[sym]._v = w; return w;
  })().catch(e => { delete HIST[sym]; throw e; });
  return HIST[sym];
}
const histNow = sym => (sym && HIST[sym] && HIST[sym]._v) || [];
const histD = sym => (sym && HIST[sym] && HIST[sym]._d) || [];
const availY = it => Math.max(0, (histNow(it && it.sym).length - 1) / 52);
// Duel : même période pour les deux actions (bornée par l'historique le plus court, sinon comparaison injuste).
function duelY(s){ const a = availY(s.a && s.a[0]), b = availY(s.b && s.b[0]), m = Math.min(a || 99, b || 99); return Math.min(+s.yrs || 10, m); }
const yTxt = y => { const r = Math.round(y); return r <= 1 ? '1 an' : r + ' ans'; };
function hs(it, yrs){ const c = histNow(it && it.sym); return c.slice(-Math.round(yrs * 52) - 1); }
function drop(it, yrs){ const s = hs(it, yrs); if (s.length < 2) return { v: null, lab: '' }; const mx = Math.max(...s), l = s[s.length - 1];
  return l < mx * 0.97 ? { v: (l / mx - 1) * 100, lab: 'depuis son plus haut' } : { v: (l / s[0] - 1) * 100, lab: 'en ' + yrs + ' an' + (yrs > 1 ? 's' : '') }; }
function mult(it, yrs){ const s = hs(it, yrs); return s.length > 1 ? s[s.length - 1] / s[0] : null; }
const perf = (it, yrs) => { const m = mult(it, yrs); return m == null ? null : (m - 1) * 100; };
const yld = it => { const s = it && it.sym && SNAP[it.sym] && SNAP[it.sym]._v; return s && isNum(s.dividends_yield_current) ? s.dividends_yield_current : null; };
const OV = (s, k, auto) => (s[k] != null && String(s[k]).trim() !== '') ? String(s[k]) : auto;

/* ---------- Wolf Portfolio (lecture seule, via « Mes portefeuilles ») ---------- */
async function wolf(){
  if (!window.MP_UI || !window.MP_ENGINE) throw new Error('Mes portefeuilles n\'est pas chargé.');
  let st = MP_UI._state();
  if (!st.D || !st.S || !Object.keys(st.S).length){ await MP_UI.reload(); st = MP_UI._state(); }
  if (!st.D) throw new Error('Données du Wolf Portfolio indisponibles (serveur local ?).');
  const D2 = st.D, ops = (D2.accounts.wolf && D2.accounts.wolf.ops) || [];
  const sym = s => { const m = D2.symbols[s] || {}; return { sym: s, name: m.nom || s.split(':')[1] || s, logoid: m.logoid || null }; };
  return { D: D2, S: st.S || {}, ops, E: MP_ENGINE, sym, cac: D2.config.cac || 'EURONEXT:PX1', spx: D2.config.spx || 'SP:SPX' };
}
const WOLFC = { v: null, at: 0 };
async function wolfFacts(){
  if (WOLFC.v && Date.now() - WOLFC.at < 120000) return WOLFC.v;
  const w = await wolf(), t = today(), E = w.E, ops = E.sortOps(w.ops);
  const first = ops.length ? ops[0].date : t, st = E.replay(w.ops, t);
  const items = Object.keys(st.pos).map(s => { const pe = E.priceEur(w.S, s, t); return pe == null ? null : Object.assign(w.sym(s), { v: st.pos[s].qty * pe }); }).filter(Boolean);
  const value = items.reduce((a, b) => a + b.v, 0) + Math.max(0, st.cash);
  const flows = w.ops.filter(o => ['DEPOT', 'RETRAIT', 'INIT'].includes(o.type)).reduce((a, o) => a + (o.eur || 0), 0);
  const per = from => { try { const rows = E.periodRows(w.ops, w.S, { from, to: t, step: 'day' }); if (!rows.length) return null;
    return { wolf: E.chain(rows) * 100, cac: E.chain(E.benchRows(rows, w.S, w.cac)) * 100, spx: E.chain(E.benchRows(rows, w.S, w.spx, 'FX_IDC:EURUSD')) * 100 }; } catch(e){ return null; } };
  const m0 = addD(t.slice(0, 8) + '01', -1), y0 = addD(t.slice(0, 5) + '01-01', -1);
  const wdN = (dt(t).getDay() + 6) % 7, mon = addD(t, -wdN), wk = (() => { const d = dt(t), j = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); j.setUTCDate(j.getUTCDate() + 4 - (j.getUTCDay() || 7)); const y1 = new Date(Date.UTC(j.getUTCFullYear(), 0, 1)); return Math.ceil(((j - y1) / 864e5 + 1) / 7); })();
  const wOps = [...new Set(ops.filter(o => o.date >= mon && (o.type === 'BUY' || o.type === 'SELL')).map(o => o.symbol))].map(s0 => w.sym(s0));
  const v = { value, gain: value - flows, items: items.map(x => Object.assign(x, { w: x.v / value * 100 })).sort((a, b) => b.w - a.w), cashW: Math.max(0, st.cash) / value * 100,
    since: per(addD(first, -1)), month: per(m0), year: per(y0 < first ? addD(first, -1) : y0), first, week: per(addD(mon, -1)), wk, weekOps: wOps };
  WOLFC.v = v; WOLFC.at = Date.now(); return v;
}

/* ---------- Tier list (onglet Screener > Tier List) ---------- */
function tierData(){
  const store = (typeof tierListStore !== 'undefined' && tierListStore) || {};
  const rows = ['S', 'A', 'B', 'C', 'D', 'F'].map(k => [k, Object.keys(store).filter(n => store[n] === k)]);
  // logos : ceux trouvés par l'onglet Tier list (tierListLogos, ex. TSMC ajoutée par la recherche TradingView), sinon la fiche suivie
  const LG = (typeof tierListLogos !== 'undefined' && tierListLogos) || {};
  return rows.map(([k, noms]) => [k, noms.map(nom => { const h = (typeof companies !== 'undefined' && companies[nom]) || [], last = h[h.length - 1] || {}, m = LG[nom] || {};
    const sym = last.tvSymbol || (String(last.ticker || '').includes(':') ? last.ticker : null) || m.sym || null; return { sym, name: tierClean(nom), logoid: m.logoid || null }; })]);
}
// nom lisible (« Taiwan Semiconductor Manufacturing Co Ltd ADR Cert… » -> « Taiwan Semiconductor Manufacturing »)
const tierClean = n => String(n || '').replace(/\s+(Shs|ADR|ADS|Cert|Sponsored|Unsponsored|American Depositary|Canadian Depositary|Depository)\b.*$/i, '').replace(/\s+(Co\.?\s+)?(Ltd\.?|Inc\.?|Corp\.?|Corporation|plc|S\.?A\.?|SE|AG|N\.?V\.?)$/i, '').trim() || String(n || '');
const TIER_L = ['S', 'A', 'B', 'C', 'D', 'F'];
// Tier list de la miniature : celle modifiée dans le panneau (s.tier) ou, à défaut, la Tier list de l'onglet Screener
const tierOf = s => s && s.tier ? TIER_L.map(L => [L, (s.tier[L] || []).slice()]) : tierData();
function tierEditorHtml(s, l){
  const rows = tierOf(s), C = { S: '#FF7F7F', A: '#FFBF7F', B: '#FFDF7F', C: '#BFFF7F', D: '#7FBFFF', F: '#BF7FBF' }, rep = ui.tierRep;
  const chip = (it, L, i, n) => { const q = it && it.k === 'Q', on = rep && rep.L === L && rep.i === i;
    return `<span class="sd-chip ${on ? 'on' : ''}" ${on ? 'style="outline:2px solid #F2C43D"' : ''}>${q ? '<i style="background:#EEFF41;color:#000">?</i>' : logoUrl(it) ? `<img src="${esc(logoUrl(it))}" alt="">` : '<i>' + esc(up(nameOf(it)).slice(0, 1)) + '</i>'}${esc(q ? (it.was ? '? (' + nameOf(it.was) + ')' : '?') : nameOf(it))}`
      + `<button type="button" data-sd-tr="q|${L}|${i}" title="${q ? 'Remettre le logo' : 'Remplacer par un point d’interrogation'}" aria-label="Point d’interrogation">${q ? '↺' : '?'}</button>`
      + `<button type="button" data-sd-tr="rep|${L}|${i}" title="Remplacer par une autre entreprise" aria-label="Changer">⇄</button>`
      + `<button type="button" data-sd-tr="mv|${L}|${i}|-1" title="Avancer" aria-label="Avancer" ${i ? '' : 'disabled'}>‹</button><button type="button" data-sd-tr="mv|${L}|${i}|1" title="Reculer" aria-label="Reculer" ${i < n - 1 ? '' : 'disabled'}>›</button>`
      + `<button type="button" data-sd-tr="up|${L}|${i}" title="Monter d’un rang" aria-label="Monter" ${L === 'S' ? 'disabled' : ''}>▲</button><button type="button" data-sd-tr="dn|${L}|${i}" title="Descendre d’un rang" aria-label="Descendre" ${L === 'F' ? 'disabled' : ''}>▼</button>`
      + `<button type="button" data-sd-tr="rm|${L}|${i}" title="Retirer" aria-label="Retirer">✕</button></span>`; };
  return `<div class="sd-grp"><span>${esc(l)}${s.tier ? ' · modifiée pour cette miniature' : ' · ta Tier list (Screener)'}</span>
    ${s.tier ? '<button type="button" class="sd-clear" data-sd-tr="reset">↺ Reprendre ma Tier list</button>' : '<p class="sd-sub">Toute modification ici ne touche que cette miniature, jamais ta Tier list.</p>'}
    ${rows.map(([L, ks]) => `<div style="display:flex;gap:8px;align-items:flex-start;margin:8px 0"><b style="flex:0 0 34px;height:34px;border-radius:6px;background:${C[L]};color:#111;display:grid;place-items:center;font-family:Anton,Impact,sans-serif;font-size:20px">${L}</b>
      <div style="flex:1;min-width:0"><div class="sd-chips">${ks.map((it, i) => chip(it, L, i, ks.length)).join('') || '<span class="sd-sub">vide</span>'}</div>
      <div style="display:flex;gap:6px"><input class="sd-search" data-sd-q="tierrow" data-sd-slot="${L}" placeholder="${rep && rep.L === L ? 'Remplacer « ' + esc(nameOf(ks[rep.i]) || '?') + ' » par…' : '＋ Ajouter en ' + L + ' (TradingView)…'}" autocomplete="off" style="flex:1">
      <button type="button" data-sd-tr="addq|${L}" title="Ajouter un point d’interrogation">＋ ?</button>${rep && rep.L === L ? '<button type="button" data-sd-tr="norep">Annuler</button>' : ''}</div>
      <div class="sd-sugg" id="sdSugg_tierrow_${L}"></div></div></div>`).join('')}</div>`;
}
// actions de l'éditeur : la première modification copie la Tier list dans la miniature (s.tier)
function tierAct(a){
  const [op, L, i0, d] = a.split('|'), i = +i0, s = ui.st;
  if (op === 'reset'){ s.tier = null; ui.tierRep = null; return; }
  if (op === 'norep'){ ui.tierRep = null; return; }
  if (!s.tier){ s.tier = {}; tierData().forEach(([k, ks]) => { s.tier[k] = JSON.parse(JSON.stringify(ks)); }); }
  const row = s.tier[L] = s.tier[L] || [], it = row[i];
  if (op === 'addq'){ row.push(K_('Q')); return; }
  if (op === 'q'){ if (!it) return; row[i] = it.k === 'Q' ? (it.was || null) : Object.assign(K_('Q'), { was: it }); if (!row[i]) row.splice(i, 1); return; }
  if (op === 'rep'){ ui.tierRep = ui.tierRep && ui.tierRep.L === L && ui.tierRep.i === i ? null : { L, i }; return; }
  if (op === 'rm'){ row.splice(i, 1); if (ui.tierRep && ui.tierRep.L === L) ui.tierRep = null; return; }
  if (op === 'mv'){ const j = i + +d; if (j < 0 || j >= row.length) return; [row[i], row[j]] = [row[j], row[i]]; return; }
  if (op === 'up' || op === 'dn'){ const t = TIER_L[TIER_L.indexOf(L) + (op === 'up' ? -1 : 1)]; if (!t) return; row.splice(i, 1); (s.tier[t] = s.tier[t] || []).push(it); ui.tierRep = null; }
}
function tierPick(L, it){ const s = ui.st; if (!s.tier){ s.tier = {}; tierData().forEach(([k, ks]) => { s.tier[k] = JSON.parse(JSON.stringify(ks)); }); } const row = s.tier[L] = s.tier[L] || [], rep = ui.tierRep;
  if (rep && rep.L === L && row[rep.i]) row[rep.i] = it; else row.push(it); ui.tierRep = null; }

/* ======================= DESSIN ======================= */
let x;
function rr(X, Yy, w, h, r){ x.beginPath(); x.moveTo(X + r, Yy); x.arcTo(X + w, Yy, X + w, Yy + h, r); x.arcTo(X + w, Yy + h, X, Yy + h, r); x.arcTo(X, Yy + h, X, Yy, r); x.arcTo(X, Yy, X + w, Yy, r); x.closePath(); }
function fitSize(s, size, max){ x.font = `400 ${size}px ${AF}`; let z = size; while (x.measureText(s).width > max && z > 18){ z -= 2; x.font = `400 ${z}px ${AF}`; } return z; }
function txt(s, X, Yy, size, o = {}){ s = up(s); const z = fitSize(s, size, o.max || 600); x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic';
  x.lineJoin = 'round'; x.strokeStyle = '#000'; x.lineWidth = z * 0.13; x.strokeText(s, X, Yy); x.fillStyle = o.color || '#fff'; x.fillText(s, X, Yy); const w = x.measureText(s).width; x.textAlign = 'left'; return w; }
function ybox(s, X, Yy, size, o = {}){ s = up(s); const z = fitSize(s, size, (o.max || 600) - size * 0.34); const w = x.measureText(s).width, pad = z * 0.16, h = z * 1.08;
  const L = o.align === 'center' ? X - w / 2 - pad : X; rr(L, Yy - z * 0.93, w + pad * 2, h, z * 0.1); x.fillStyle = o.bg || Y; x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke();
  x.textAlign = 'left'; x.fillStyle = o.ink || '#000'; x.fillText(s, L + pad, Yy); return w + pad * 2; }
function mixed(parts, X, Yy, size, max = 600){ let cx = X; parts.forEach(([s, yel]) => { const room = max - (cx - X); cx += (yel ? ybox(s, cx, Yy, size, { max: room }) : txt(s, cx, Yy, size, { max: room })) + size * 0.18; }); }
function tile(it, X, Yy, s, o = {}){
  const H = !!(o.hid || (it && it.hid));
  x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 18; x.shadowOffsetY = 6; rr(X, Yy, s, s, s * 0.2); x.fillStyle = '#fff'; x.fill(); x.restore();
  x.save(); rr(X + s * 0.07, Yy + s * 0.07, s * 0.86, s * 0.86, s * 0.16); x.clip();
  const k = it && it.k;
  if (k === 'Q'){ x.restore(); qtile(X, Yy, s); return; }
  if (k === 'EUR' || k === 'CAC' || k === 'SPX'){ x.fillStyle = '#14161a'; x.fillRect(X, Yy, s, s); const t = k === 'EUR' ? '€' : k === 'CAC' ? 'CAC' : 'S&P';
    x.fillStyle = Y; x.font = `400 ${s * (k === 'EUR' ? 0.62 : 0.36)}px ${AF}`; x.textAlign = 'center'; x.fillText(t, X + s / 2, Yy + s * (k === 'EUR' ? 0.72 : 0.62)); x.textAlign = 'left'; }
  else { const im = imgNow(logoUrl(it));
    if (k === 'WOLF'){ x.fillStyle = '#14161a'; x.fillRect(X, Yy, s, s); if (im) x.drawImage(im, X + s * 0.12, Yy + s * 0.12, s * 0.76, s * 0.76); }
    else if (im && H){ const e = s * 0.08; x.filter = `blur(${Math.max(6, s * 0.06)}px) saturate(1.3)`; x.drawImage(im, X - e, Yy - e, s + 2 * e, s + 2 * e); x.filter = 'none'; }
    else if (im) x.drawImage(im, X + s * 0.07, Yy + s * 0.07, s * 0.86, s * 0.86);
    else { x.fillStyle = '#20252C'; x.fillRect(X, Yy, s, s); x.fillStyle = Y; x.font = `400 ${s * 0.5}px ${AF}`; x.textAlign = 'center'; x.fillText(up(nameOf(it)).slice(0, 1) || '?', X + s / 2, Yy + s * 0.68); x.textAlign = 'left'; } }
  if (H){ x.fillStyle = 'rgba(10,12,16,.32)'; x.fillRect(X, Yy, s, s); }
  x.restore();
  if (H){ x.save(); x.font = `400 ${s * 0.58}px ${AF}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = s * 0.06; x.strokeStyle = '#000'; x.strokeText('?', X + s / 2, Yy + s * 0.72); x.fillStyle = '#fff'; x.fillText('?', X + s / 2, Yy + s * 0.72); x.restore(); return; }
  if (o.cross){ x.save(); x.strokeStyle = '#E5262E'; x.lineWidth = s * 0.055; x.lineCap = 'round'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 6; x.beginPath(); x.arc(X + s / 2, Yy + s / 2, s * 0.42, 0, 7); x.stroke(); x.beginPath(); x.moveTo(X + s * 0.2, Yy + s * 0.2); x.lineTo(X + s * 0.8, Yy + s * 0.8); x.stroke(); x.restore(); }
  if (o.q){ const r = s * 0.2; x.beginPath(); x.arc(X + s - r * 0.4, Yy + r * 0.4, r, 0, 7); x.fillStyle = Y; x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#000'; x.font = `400 ${r * 1.4}px ${AF}`; x.textAlign = 'center'; x.fillText('?', X + s - r * 0.4, Yy + r * 0.4 + r * 0.5); x.textAlign = 'left'; }
}
function qtile(X, Yy, t){ x.fillStyle = Y; rr(X, Yy, t, t, t * 0.16); x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#000'; x.font = `400 ${t * 0.75}px ${AF}`; x.textAlign = 'center'; x.fillText('?', X + t / 2, Yy + t * 0.78); x.textAlign = 'left'; }
// loupe dessinée (anneau doré + manche vers le bas à droite), le logo remplit le verre
function loupeLogo(it, cx, cy, R){ x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#fff'; x.fill(); x.restore();
  x.lineCap = 'round'; x.strokeStyle = '#000'; x.lineWidth = R * 0.26; x.beginPath(); x.moveTo(cx + R * 0.74, cy + R * 0.74); x.lineTo(cx + R * 1.2, cy + R * 1.2); x.stroke(); x.strokeStyle = '#2A2118'; x.lineWidth = R * 0.19; x.stroke();
  const im = imgNow(logoUrl(it)), r = R - R * 0.14; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip();
  if (im){ const k2 = it && it.logoid ? 1 : 0.72; x.drawImage(im, cx - r * k2, cy - r * k2, 2 * r * k2, 2 * r * k2); }
  else { x.fillStyle = '#20252C'; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); x.fillStyle = Y; x.font = `400 ${R}px ${AF}`; x.textAlign = 'center'; x.fillText(up(nameOf(it)).slice(0, 1) || '?', cx, cy + R * 0.36); x.textAlign = 'left'; }
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = R * 0.05; x.beginPath(); x.arc(cx, cy, r * 0.8, Math.PI * 1.08, Math.PI * 1.42); x.stroke(); x.restore();
  x.lineWidth = R * 0.14; x.strokeStyle = '#D9A441'; x.beginPath(); x.arc(cx, cy, R - R * 0.07, 0, 7); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#000'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); }
// tampon rouge penché (cadre + texte), fond légèrement assombri
function stampBox(t, cx, cy, size, deg = -12, col = '#FF3B3B'){ t = up(t); if (!t.trim()) return; x.save(); x.translate(cx, cy); x.rotate(deg * Math.PI / 180); const z = fitSize(t, size, 520);
  const w = x.measureText(t).width, pw = z * 0.24, h = z * 1.14; rr(-w / 2 - pw, -h / 2, w + 2 * pw, h, z * 0.14); x.fillStyle = 'rgba(0,0,0,.42)'; x.fill(); x.lineWidth = z * 0.1; x.strokeStyle = col; x.stroke();
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, z * 0.05); x.restore(); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; }
// flèche droite « pleine » (corps + pointe), jaune contour noir : nette, jamais biscornue
function blockArrow(x1, y1, x2, y2, o = {}){ const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), w = o.w || 34, hw = o.head || w * 1.9, hl = Math.min(L * 0.55, o.hl || w * 1.7);
  x.save(); x.translate(x1, y1); x.rotate(a); x.beginPath(); x.moveTo(0, -w / 2); x.lineTo(L - hl, -w / 2); x.lineTo(L - hl, -hw / 2); x.lineTo(L, 0); x.lineTo(L - hl, hw / 2); x.lineTo(L - hl, w / 2); x.lineTo(0, w / 2); x.closePath();
  x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 14; x.shadowOffsetY = 4; x.fillStyle = o.color || Y; x.fill(); x.shadowColor = 'transparent'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#000'; x.stroke(); x.restore(); }
// logo dans un grand rond blanc, anneau doré (barré en option)
function discLogo(it, cx, cy, R, o = {}){ x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#fff'; x.fill(); x.restore();
  const im = imgNow(logoUrl(it)); x.save(); x.beginPath(); x.arc(cx, cy, R - 16, 0, 7); x.clip();
  if (im){ const k2 = it && it.logoid ? 1 : 0.72; x.drawImage(im, cx - (R - 16) * k2, cy - (R - 16) * k2, 2 * (R - 16) * k2, 2 * (R - 16) * k2); }
  else { x.fillStyle = '#20252C'; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); x.fillStyle = Y; x.font = `400 ${R}px ${AF}`; x.textAlign = 'center'; x.fillText(up(nameOf(it)).slice(0, 1) || '?', cx, cy + R * 0.36); x.textAlign = 'left'; }
  x.restore(); x.lineWidth = 12; x.strokeStyle = o.ring || Y; x.beginPath(); x.arc(cx, cy, R - 4, 0, 7); x.stroke(); x.lineWidth = 3; x.strokeStyle = '#000'; x.beginPath(); x.arc(cx, cy, R + 2, 0, 7); x.stroke();
  if (o.cross){ x.save(); x.strokeStyle = '#E5262E'; x.lineCap = 'round'; x.lineWidth = R * 0.11; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 6; x.beginPath(); x.arc(cx, cy, R * 0.86, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx - R * 0.6, cy - R * 0.6); x.lineTo(cx + R * 0.6, cy + R * 0.6); x.stroke(); x.restore(); } }
function arrow(x1, y1, x2, y2, bend = 0.3){ const mx = (x1 + x2) / 2 + (y2 - y1) * bend, my = (y1 + y2) / 2 - (x2 - x1) * bend; x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  for (const [c, w] of [['#000', 20], ['#fff', 11]]){ x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(x1, y1); x.quadraticCurveTo(mx, my, x2, y2); x.stroke();
    const a = Math.atan2(y2 - my, x2 - mx), L = 34; x.beginPath(); x.moveTo(x2 - L * Math.cos(a - 0.5), y2 - L * Math.sin(a - 0.5)); x.lineTo(x2, y2); x.lineTo(x2 - L * Math.cos(a + 0.5), y2 - L * Math.sin(a + 0.5)); x.stroke(); } x.restore(); }
function pct(s, X, Yy, size, o = {}){ const neg = /^\s*[−-]/.test(s); return txt(s, X, Yy, size, Object.assign({ color: neg ? '#FF3B3B' : '#3DFF7A' }, o)); }
function check(X, Yy, s){ x.fillStyle = Y; rr(X, Yy, s, s, s * 0.18); x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); x.lineWidth = s * 0.14; x.lineCap = 'round'; x.beginPath(); x.moveTo(X + s * 0.24, Yy + s * 0.52); x.lineTo(X + s * 0.43, Yy + s * 0.72); x.lineTo(X + s * 0.78, Yy + s * 0.3); x.stroke(); }
function chart(it, yrs, X0, Y0, W, H, o = {}){
  const s = hs(it, yrs); if (s.length < 2) return null; const card = !o.bare;
  if (card){ x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 20; rr(X0, Y0, W, H, 16); x.fillStyle = '#fff'; x.fill(); x.restore(); }
  const mn = Math.min(...s) * 0.97, mx = Math.max(...s) * 1.02, px = i => X0 + 18 + (W - 36) * i / (s.length - 1), py = v => Y0 + H - 16 - (H - 32) * (v - mn) / (mx - mn), im = s.indexOf(Math.max(...s)), l = s.length - 1, down = s[l] < s[im] * 0.97;
  if (!card){ x.beginPath(); s.forEach((v, i) => i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v))); x.lineTo(px(l), Y0 + H); x.lineTo(px(0), Y0 + H); x.closePath();
    const g = x.createLinearGradient(0, Y0, 0, Y0 + H); g.addColorStop(0, down ? 'rgba(229,38,46,.45)' : 'rgba(61,255,122,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fill(); }
  else if (down){ x.beginPath(); x.moveTo(px(im), py(s[im])); for (let i = im; i <= l; i++) x.lineTo(px(i), py(s[i])); x.lineTo(px(l), py(s[im])); x.closePath(); x.fillStyle = 'rgba(229,38,46,.16)'; x.fill(); }
  x.strokeStyle = card ? '#111' : '#fff'; x.lineWidth = card ? 4 : 6; x.lineJoin = 'round'; x.beginPath(); s.forEach((v, i) => i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v))); x.stroke();
  if (down){ x.strokeStyle = '#E5262E'; x.lineWidth = card ? 5 : 8; x.beginPath(); for (let i = im; i <= l; i++) i === im ? x.moveTo(px(i), py(s[i])) : x.lineTo(px(i), py(s[i])); x.stroke();
    x.setLineDash([10, 8]); x.lineWidth = 3; x.strokeStyle = card ? '#E5262E' : '#fff'; x.beginPath(); x.moveTo(px(im), py(s[im])); x.lineTo(px(l), py(s[im])); x.stroke(); x.setLineDash([]); }
  for (const [i, c] of [[l, down ? '#E5262E' : '#1B9E55']].concat(card ? [] : [[im, '#fff']])){ x.fillStyle = c; x.beginPath(); x.arc(px(i), py(s[i]), card ? 8 : 12, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); }
  return { px, py, im, l, s };
}
function treemap(items, X, Yy, W, H){ const out = []; let rest = items.slice(), x0 = X, y0 = Yy, w = W, h = H;
  while (rest.length){ const tot = rest.reduce((a, b) => a + b[1], 0), horiz = w >= h; let row = [], best = 1e9;
    for (let i = 1; i <= rest.length; i++){ const r = rest.slice(0, i), sum = r.reduce((a, b) => a + b[1], 0), side = horiz ? h : w, len = (horiz ? w : h) * sum / tot;
      const worst = Math.max(...r.map(e => { const l2 = side * e[1] / sum; return Math.max(len / l2, l2 / len); })); if (worst <= best){ best = worst; row = r; } else break; }
    const sum = row.reduce((a, b) => a + b[1], 0), len = (horiz ? w : h) * sum / tot; let off = 0;
    row.forEach(e => { const l2 = (horiz ? h : w) * e[1] / sum; out.push(horiz ? [e, x0, y0 + off, len, l2] : [e, x0 + off, y0, l2, len]); off += l2; });
    if (horiz){ x0 += len; w -= len; } else { y0 += len; h -= len; } rest = rest.slice(row.length); } return out; }
function bars(rows, X, Yy, rh, maxW){ const mx = Math.max(...rows.map(r => Math.abs(r[1] || 0)), 1); rows.forEach(([it, v, lab], i) => { const yy = Yy + i * rh; tile(it, X, yy, rh - 16); const bw = Math.max(14, maxW * Math.abs(v || 0) / mx);
  x.fillStyle = (v || 0) >= 0 ? '#3DFF7A' : '#FF3B3B'; rr(X + rh + 4, yy + (rh - 16) * 0.22, bw, (rh - 16) * 0.56, 8); x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); pct(lab || sgn(v, 1), X + rh + 18 + bw, yy + (rh - 16) * 0.72, (rh - 16) * 0.62, { max: 220 }); }); }
function tierRows(rows, X, Yy, W, rh){ const C = { S: '#FF7F7F', A: '#FFBF7F', B: '#FFDF7F', C: '#BFFF7F', D: '#7FBFFF', F: '#BF7FBF' };
  rows.forEach(([L, ks], i) => { const yy = Yy + i * rh, h = rh - 8; x.fillStyle = 'rgba(20,20,22,.9)'; rr(X, yy, W, h, 8); x.fill(); x.fillStyle = C[L]; rr(X, yy, h, h, 8); x.fill();
    x.fillStyle = '#111'; x.font = `400 ${h * 0.62}px ${AF}`; x.textAlign = 'center'; x.fillText(L, X + h / 2, yy + h * 0.74); x.textAlign = 'left';
    const t = h - 12, maxN = Math.floor((W - h - 12) / (t + 10)); (ks.length ? ks : [null]).slice(0, maxN).forEach((it, j) => { const tx = X + h + 12 + j * (t + 10); if (!it) { if (L === 'F') qtile(tx, yy + 6, t); } else tile(it, tx, yy + 6, t); }); }); }
function bg(st){
  x.fillStyle = '#050608'; x.fillRect(0, 0, 1280, 720);
  const im = imgNow(wolfUrl(st.pose));
  if (im){ const z = +st.wz || 1, k = Math.max(1280 / im.width, 720 / im.height) * z, w = im.width * k, h = im.height * k;
    if (z < 1){ x.save(); x.filter = 'blur(10px) brightness(.75)'; x.drawImage(im, 0, 0, im.width * 0.3, im.height, -20, -20, 1320, 760); x.restore(); }
    // Images de la banque en 3:2 : plus hautes que le cadre 16:9. On garde le HAUT (oreilles, tête) par défaut ; « Position du loup » descend le cadrage.
    const wy = st.wy === '' || st.wy == null ? 0 : +st.wy, top = h > 720 ? -(h - 720) * wy : 720 - h;
    x.drawImage(im, 1280 - w + (+st.wx || 0), top, w, h); }
  // filtre de couleur translucide (rouge = baisse, vert = hausse), plus marqué côté texte que sur le loup
  const FL = { r: [229, 38, 46], v: [27, 190, 96] }[String(st.flt || '').toLowerCase()];
  // mode « écran » : les zones sombres (le fond) prennent la couleur, les zones claires (le loup blanc) restent claires
  if (FL){ const k = st.flt === st.flt.toUpperCase() ? 1 : 0.6, gf = x.createLinearGradient(0, 0, 1280, 0), c = FL.join(',');
    gf.addColorStop(0, `rgba(${c},${0.55 * k})`); gf.addColorStop(0.55, `rgba(${c},${0.42 * k})`); gf.addColorStop(1, `rgba(${c},${0.32 * k})`);
    x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = gf; x.fillRect(0, 0, 1280, 720); x.restore(); }
  const g = x.createLinearGradient(0, 0, 700, 0); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 700, 720);
}

/* ---------- « À contre-courant » (2026-11-28, maquettes S1 / T1-T4 validées : https://claude.ai/artifact/2jUPiwSMBoWXSTXz3asgXd)
   Fond = image de l'utilisateur (data/studio/a-contre-courant.webp, loup à droite), panneau sombre incliné à gauche bordé de
   la couleur d'accent ; texte sans contour, jamais sur le loup ; coin bas droit libre. ---------- */
const ACC_BG = 'data/studio/a-contre-courant.webp';
function accBg(s){
  x.fillStyle = '#0B0C0E'; x.fillRect(0, 0, 1280, 720);
  const im = imgNow(ACC_BG); if (im){ const k = 1588 / im.width; x.drawImage(im, -31, -96, im.width * k, im.height * k); }
  const poly = pts => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  x.fillStyle = '#0B0C0E'; poly([[0, 0], [640, 0], [537.6, 720], [0, 720]]);
  x.fillStyle = s.accent || Y; poly([[630.4, 0], [640, 0], [537.6, 720], [528, 720]]);
}
function accPl(s, X, Yb, size, color, max = 450){ s = up(s); const z = fitSize(s, size, max); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = color; x.fillText(s, X, Yb); return x.measureText(s).width; }
function accTag(s){ const A = s.accent || Y, se = up(s.serie || 'A contre-courant'); x.font = `400 30px ${AF}`; const w = Math.min(x.measureText(se).width, 330);
  x.fillStyle = A; x.fillRect(56, 56, w + 24, 44); accPl(se, 68, 91, 30, '#000', 330); if (s.ep) accPl('Ep. ' + s.ep, 56 + w + 38, 91, 30, A, 100); }
// titre sur 1 à 3 lignes (la 3e dans la couleur d'accent)
function accTitle(s, size){ const L = [[s.t1, '#fff'], [s.t2, '#fff'], [s.t3, s.accent || Y]].filter(l => String(l[0] || '').trim()); if (!L.length) return null;
  const lh = size * 0.98; return { h: L.length * lh - size * 0.14, g: 0, d: y => L.forEach(([t, c], i) => accPl(t, 56, y + size * 0.84 + i * lh, size, c)) }; }
// blocs empilés et centrés verticalement entre y0 et y1
function accMid(items, y0 = 130, y1 = 590){ items = items.filter(Boolean); const H = items.reduce((a, it, i) => a + it.h + (i < items.length - 1 ? it.g : 0), 0);
  let y = y0 + Math.max(0, (y1 - y0 - H) / 2); items.forEach(it => { it.d(y); y += it.h + it.g; }); }
function accFoot(s){ if (!s.acc) return; x.fillStyle = s.accent || Y; x.fillRect(56, 614, 450, 4); accPl(s.acc, 56, 664, 38, '#fff'); }

/* ======================= MODÈLES DE MINIATURES ======================= */
const S_ = (sym, name, logoid) => ({ sym, name, logoid: logoid || null });
const K_ = k => ({ k });
const NEED = { hist: 1, yield: 2, wolf: 3, tier: 4 };
const TP = id => T.find(z => z.id === id);
const T = [
 { id: 'question4', name: 'Lequel je vends ?', vid: 'Analyse hebdo · Portefeuille', pose: 'pointe',
  f: [['l1', 'Ligne blanche', 't'], ['l2', 'Encadré jaune', 'y'], ['logos', 'Logos', 'L', 4]], d: { l1: 'Lequel', l2: 'Je vends ?', logos: [S_('EURONEXT:ASML', 'ASML', 'asml'), S_('EURONEXT:TTE', 'TotalEnergies', 'total'), S_('EURONEXT:AI', 'Air Liquide', 'liquide'), S_('EURONEXT:BNP', 'BNP Paribas', 'paribas')] },
  v: [['A', 'Grille 2×2', s => { s.logos.slice(0, 4).forEach((k, i) => tile(k, 40 + (i % 2) * 190, 36 + Math.floor(i / 2) * 190, 170)); txt(s.l1, 40, 540, 130); ybox(s.l2, 40, 680, 120); }],
     ['B', 'Texte en haut, logos en ligne', s => { txt(s.l1, 40, 140, 130); ybox(s.l2, 40, 290, 125); s.logos.slice(0, 4).forEach((k, i) => tile(k, 40 + i * 150, 370, 136)); }],
     ['C', '3 logos marqués « ? »', s => { txt(s.l1, 40, 135, 130); ybox(s.l2, 40, 285, 125); s.logos.slice(0, 3).forEach((k, i) => tile(k, 40 + i * 200, 360, 176, { q: 1 })); }],
     ['D', 'Grand « ? » au centre', s => { s.logos.slice(0, 4).forEach((k, i) => tile(k, 40 + (i % 2) * 215, 30 + Math.floor(i / 2) * 215, 185)); x.beginPath(); x.arc(252, 242, 74, 0, 7); x.fillStyle = Y; x.fill(); x.lineWidth = 5; x.strokeStyle = '#000'; x.stroke();
      x.fillStyle = '#000'; x.font = `400 112px ${AF}`; x.textAlign = 'center'; x.fillText('?', 252, 282); x.textAlign = 'left'; txt(s.l1, 40, 560, 100); ybox(s.l2, 40, 680, 100); }]] },
 { id: 'rangee', name: "J'investis 10 000 € avec 4 IA", vid: 'Portefeuille IA', pose: 'portefeuille',
  f: [['l1', 'Ligne 1', 't'], ['l2', 'Encadré jaune', 'y'], ['l3', 'Ligne 3', 't'], ['logos', 'Logos en ligne', 'L', 5]], d: { l1: "J'investis", l2: '10 000 €', l3: 'Avec 4 IA', logos: [K_('chatgpt'), K_('claude'), K_('gemini'), K_('grok')] },
  v: [['A', 'Version validée', s => { txt(s.l1, 40, 150, 130); ybox(s.l2, 40, 300, 135); txt(s.l3, 40, 440, 110); s.logos.slice(0, 5).forEach((k, i) => tile(k, 40 + i * 138, 520, 124)); arrow(580, 430, 720, 540, -0.3); }],
     ['B', 'Logos en haut', s => { s.logos.slice(0, 5).forEach((k, i) => tile(k, 40 + i * 138, 36, 124)); txt(s.l1, 40, 330, 120); ybox(s.l2, 40, 480, 135); txt(s.l3, 40, 620, 110); }]] },
 { id: 'chute', name: 'Jusqu’où ?', vid: 'Analyse express', pose: 'crash', need: [NEED.hist], auto: { p: s => sgn(drop(s.logo[0], s.yrs).v) },
  f: [['l1', 'Encadré jaune', 'y'], ['logo', 'Action (le graphique suit)', 'L', 1], ['yrs', 'Période', 'sel', [1, 2, 3, 5, 10]], ['p', 'Chiffre', 'ov']], d: { l1: 'Jusqu’où ?', logo: [S_('EURONEXT:SU', 'Schneider Electric', 'schneider')], yrs: 2, p: '' },
  v: [['A', 'Graphique + logo + chiffre', s => { const p = OV(s, 'p', sgn(drop(s.logo[0], s.yrs).v)); ybox(s.l1, 40, 130, 120); chart(s.logo[0], s.yrs, 40, 170, 560, 300); tile(s.logo[0], 40, 500, 180); pct(p, 250, 650, 170, { max: 390 }); }],
     ['B', 'Chiffre géant en haut', s => { const p = OV(s, 'p', sgn(drop(s.logo[0], s.yrs).v)); pct(p, 40, 200, 200, { max: 560 }); chart(s.logo[0], s.yrs, 40, 250, 560, 280); tile(s.logo[0], 52, 262, 92); ybox(s.l1, 40, 680, 110); }],
     ['C', 'Sans graphique', s => { const r = drop(s.logo[0], s.yrs), p = OV(s, 'p', sgn(r.v)); tile(s.logo[0], 40, 40, 250); txt(r.lab, 320, 180, 56, { max: 300 }); pct(p, 40, 540, 230, { max: 600 }); ybox(s.l1, 40, 680, 100); }],
     ['D', 'Courbe en fond, sans cadre', s => { const p = OV(s, 'p', sgn(drop(s.logo[0], s.yrs).v)); const c = chart(s.logo[0], s.yrs, 20, 150, 640, 430, { bare: 1 }); tile(s.logo[0], 40, 30, 130); ybox(s.l1, 195, 140, 110, { max: 440 });
      if (c && c.s[c.l] < c.s[c.im] * 0.97){ arrow(c.px(c.im) + 30, c.py(c.s[c.im]) - 10, c.px(c.l) - 6, c.py(c.s[c.l]) - 26, -0.35); } pct(p, 40, 680, 130, { max: 420 }); }]] },
 { id: 'tier', name: 'Tier list', vid: 'Tier list', pose: 'question', need: [NEED.tier], note: 'Rempli avec ta Tier list (Screener > Tier List).',
  f: [['l0', 'Thème (jaune)', 'y'], ['l1', 'Question', 't'], ['l2', 'Question (jaune)', 'y'], ['tier', 'Entreprises de la Tier list', 'tier']], d: { l0: 'Luxe', l1: 'Qui est', l2: 'en F ?', tier: null },
  v: [['A', 'Grand classement', (s, c) => { mixed([['Tier list', 0], [s.l0, 1]], 40, 100, 96); tierRows(c.tier, 40, 128, 560, 90); }],
     ['B', 'Question en grand', (s, c) => { txt(s.l1, 40, 120, 110); ybox(s.l2, 40, 250, 115); tierRows(c.tier, 40, 285, 520, 70); }],
     ['C', 'En colonnes', (s, c) => { mixed([['Tier list', 0], [s.l0, 1]], 40, 100, 96); const CC = { S: '#FF7F7F', A: '#FFBF7F', B: '#FFDF7F', C: '#BFFF7F', D: '#7FBFFF', F: '#BF7FBF' }, mx = Math.min(4, Math.max(1, ...c.tier.map(r => r[1].length)));
      c.tier.forEach(([L, ks], i) => { const X = 40 + i * 100; x.fillStyle = CC[L]; rr(X, 140, 92, 80, 8); x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke();
        x.fillStyle = '#111'; x.font = `400 58px ${AF}`; x.textAlign = 'center'; x.fillText(L, X + 46, 202); x.textAlign = 'left'; x.fillStyle = 'rgba(20,20,22,.85)'; rr(X, 228, 92, 24 + mx * 88, 8); x.fill();
        (ks.length ? ks : (L === 'F' ? [null] : [])).slice(0, mx).forEach((k, j) => { k ? tile(k, X + 8, 240 + j * 88, 76) : qtile(X + 8, 240 + j * 88, 76); }); });
      mixed([[s.l1, 0], [s.l2, 1]], 40, 640, 110); }]] },
 { id: 'portefeuille', name: 'Mon portefeuille', vid: 'Portefeuille (mensuel)', pose: 'pensif', need: [NEED.wolf], note: 'Composition réelle du Wolf Portfolio.',
  auto: { v: (s, c) => c.wolf ? fr(c.wolf.value) + ' €' : '—', g: (s, c) => c.wolf ? (c.wolf.gain >= 0 ? '+' : '−') + fr(Math.abs(c.wolf.gain)) + ' €' : '—', cashP: (s, c) => c.wolf ? fr(c.wolf.cashW, c.wolf.cashW < 10 ? 1 : 0) + ' %' : '—' },
  f: [['l1', 'Encadré jaune', 'y'], ['l2', 'Ligne blanche', 't'], ['v', 'Valeur', 'ov'], ['g', 'Gain', 'ov'], ['cash', 'Liquidités (camembert)', 'sel', [['logo', 'Logo € seul'], ['pct', 'Logo € + pourcentage'], ['none', 'Rien (part grise seule)']]], ['cashP', 'Liquidités (%)', 'ov']], d: { l1: 'Mon portefeuille', l2: 'Je vends laquelle ?', v: '', g: '', cash: 'logo', cashP: '' },
  v: [['A', 'Mosaïque (taille = poids)', (s, c) => { ybox(s.l1, 40, 100, 92); txt(s.l2, 40, 200, 78); const W = c.wolf; if (!W) return;
      treemap(W.items.slice(0, 9).map(i => [i, i.w]).concat(W.cashW > 1 ? [[K_('EUR'), W.cashW]] : []).sort((a, b) => b[1] - a[1]), 40, 232, 580, 456).forEach(([e, X, Yy, w, h]) => {
        x.fillStyle = e[0].k === 'EUR' ? '#16181c' : 'rgba(255,255,255,.08)'; rr(X + 3, Yy + 3, w - 6, h - 6, 12); x.fill(); x.strokeStyle = 'rgba(238,255,65,.55)'; x.lineWidth = 2; x.stroke();
        const t = Math.min(130, w * 0.62, h * 0.5), fz = Math.min(46, h * 0.2, w * 0.24); tile(e[0], X + w / 2 - t / 2, Yy + h / 2 - t * 0.66, t); txt(e[0].k === 'EUR' ? OV(s, 'cashP', fr(e[1], e[1] < 10 ? 1 : 0) + ' %') : fr(e[1], e[1] < 10 ? 1 : 0) + ' %', X + w / 2, Yy + h / 2 + t * 0.34 + fz + 4, fz, { align: 'center', max: w - 12 }); }); }],
     ['B', 'Top 5 en barres', (s, c) => { ybox(s.l1, 40, 100, 92); txt(OV(s, 'v', TP('portefeuille').auto.v(s, c)), 40, 215, 100); pct(OV(s, 'g', TP('portefeuille').auto.g(s, c)), 40, 280, 54); const W = c.wolf; if (!W) return; const mx = Math.max(...W.items.slice(0, 5).map(i => i.w), 1);
      W.items.slice(0, 5).forEach((it, i) => { const yy = 320 + i * 76; tile(it, 40, yy, 64); const bw = 380 * it.w / mx; x.fillStyle = Y; rr(120, yy + 14, bw, 36, 8); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 3; x.stroke(); txt(fr(it.w, 1) + ' %', 134 + bw, yy + 48, 40, { max: 150 }); }); }],
     ['C', 'Grand camembert, logos dedans', (s, c) => { ybox(s.l1, 40, 96, 88); txt(s.l2, 40, 180, 70); const W = c.wolf; if (!W) return; const cx = 305, cy = 455, R = 240, r = 128; let a = -Math.PI / 2;
      const cols = ['#F2B33D', '#4A86C5', '#2EBD6B', '#B06BD0', '#E07A3A', '#3AA7B8', '#E5262E', '#8F7A5A', '#6E7F96', '#C46FA0'];
      const parts = W.items.map(i => [i, i.w]).concat(W.cashW > 0.5 ? [[K_('EUR'), W.cashW]] : []);
      parts.forEach(([it, v], i) => { const sw = 2 * Math.PI * v / 100; x.beginPath(); x.arc(cx, cy, R, a, a + sw); x.arc(cx, cy, r, a + sw, a, true); x.closePath(); x.fillStyle = it.k === 'EUR' ? '#2A2E35' : cols[i % cols.length]; x.fill(); x.strokeStyle = '#050608'; x.lineWidth = 4; x.stroke();
        const m = a + sw / 2, rm = (R + r) / 2; if (it.k === 'EUR'){ const mode = s.cash || 'logo';   // petit logo € fait maison, rien qui déborde de l'anneau
          const rt = mode === 'pct' ? rm + 22 : rm, ts = mode === 'pct' ? 44 : 50;
          if (mode !== 'none' && v >= 3) tile(it, cx + Math.cos(m) * rt - ts / 2, cy + Math.sin(m) * rt - ts / 2, ts);
          if (mode === 'pct' && v >= 3) txt(OV(s, 'cashP', fr(v, v < 10 ? 1 : 0) + ' %'), cx + Math.cos(m) * (rm - 34), cy + Math.sin(m) * (rm - 34) + 10, 28, { align: 'center', max: 70 }); }
        else if (v >= 5) tile(it, cx + Math.cos(m) * rm - 25, cy + Math.sin(m) * rm - 25, 50); a += sw; });
      txt(OV(s, 'v', TP('portefeuille').auto.v(s, c)), cx, cy + 10, 50, { align: 'center', max: 220 }); pct(OV(s, 'g', TP('portefeuille').auto.g(s, c)), cx, cy + 56, 36, { align: 'center', max: 200 }); }]] },
 { id: 'duel', name: 'Duel', vid: 'Analyse express · Duel', pose: 'boxe', need: [NEED.hist], auto: { na: s => nameOf(s.a[0]), nb: s => nameOf(s.b[0]), pa: s => sgn(perf(s.a[0], duelY(s))), pb: s => sgn(perf(s.b[0], duelY(s))) },
  f: [['a', 'Action A', 'L', 1], ['b', 'Action B', 'L', 1], ['na', 'Nom affiché A (raccourci)', 'ov'], ['nb', 'Nom affiché B (raccourci)', 'ov'], ['yrs', 'Période', 'sel', [1, 2, 3, 5, 7, 10, 15, 20, 25, [99, 'Max (historique commun)']]], ['pa', 'Chiffre A', 'ov'], ['pb', 'Chiffre B', 'ov']], d: { a: [S_('EURONEXT:MC', 'LVMH', 'lvmh')], b: [S_('EURONEXT:RMS', 'Hermès', 'hermes')], yrs: 10, na: '', nb: '', pa: '', pb: '' },
  v: [['A', 'Le ring : barres qui montent', s => { const Y2 = duelY(s), va = perf(s.a[0], Y2) || 0, vb = perf(s.b[0], Y2) || 0, pa = OV(s, 'pa', sgn(va)), pb = OV(s, 'pb', sgn(vb)), mx = Math.max(Math.abs(va), Math.abs(vb), 1);
      txt(OV(s, 'na', nameOf(s.a[0])) + ' ou ' + OV(s, 'nb', nameOf(s.b[0])) + ' ?', 40, 100, 86, { max: 580 }); [[s.a[0], va, pa, 40], [s.b[0], vb, pb, 350]].forEach(([k, v, p, X]) => { tile(k, X + 25, 130, 170); const h = Math.max(30, 250 * Math.abs(v) / mx), base = 700;
        x.fillStyle = v >= 0 ? '#3DFF7A' : '#FF3B3B'; rr(X + 45, base - h, 130, h, 10); x.fill(); x.lineWidth = 4; x.strokeStyle = '#000'; x.stroke(); txt(p, X + 110, base - h - 14, 62, { align: 'center', max: 220 }); });
      ybox('VS', 305, 240, 66, { align: 'center' }); txt('en ' + yTxt(Y2), 305, 345, 36, { align: 'center' }); }],
     ['B', 'Les deux courbes', s => { const Y2 = duelY(s), A = hs(s.a[0], Y2), B2 = hs(s.b[0], Y2); ybox('Qui gagne ?', 40, 130, 110); if (A.length < 2 || B2.length < 2) return;
      const n = Math.min(A.length, B2.length), a = A.slice(-n).map(v => v / A[A.length - n] * 100), b = B2.slice(-n).map(v => v / B2[B2.length - n] * 100);
      const all = a.concat(b), mn = Math.min(...all), mx = Math.max(...all), X0 = 40, W = 520, Y0 = 180, H = 430, px = i => X0 + W * i / (n - 1), py = v => Y0 + H - H * (v - mn) / (mx - mn);
      [[b, '#fff'], [a, Y]].forEach(([d, c]) => { x.strokeStyle = '#000'; x.lineWidth = 14; x.lineJoin = 'round'; x.beginPath(); d.forEach((v, i) => i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v))); x.stroke(); x.strokeStyle = c; x.lineWidth = 7; x.stroke(); });
      let ya = py(a[n - 1]) - 42, yb = py(b[n - 1]) - 42; if (Math.abs(ya - yb) < 92){ if (ya < yb) yb = ya + 92; else ya = yb + 92; } tile(s.a[0], 572, ya, 84); tile(s.b[0], 572, yb, 84);
      x.strokeStyle = Y; x.lineWidth = 4; x.strokeRect(568, ya - 4, 92, 92); txt('en ' + yTxt(Y2) + ' · base 100', 40, 680, 40); }],
     ['C', 'Multiplicateurs', s => { const Y2 = duelY(s), ma = mult(s.a[0], Y2) || 1, mb = mult(s.b[0], Y2) || 1, win = ma >= mb; txt('En ' + yTxt(Y2), 40, 100, 80);
      [[s.a[0], ma, 160, win], [s.b[0], mb, 400, !win]].forEach(([k, m, Yy, w]) => { tile(k, 40, Yy, 190); const t = 'x' + fr(m, 1); if (w) ybox(t, 260, Yy + 140, 150, { max: 340 }); else txt(t, 260, Yy + 140, 150, { max: 340 }); }); txt('Lequel ?', 40, 690, 70); }]] },
 { id: 'achete', name: 'Le loup achète', vid: 'Portefeuille · Opérations', pose: 'eventail',
  f: [['l1', 'Ligne blanche', 't'], ['l2', 'Encadré jaune', 'y'], ['logo', 'Vendu (barré)', 'L', 1], ['logos', 'Achetés', 'L', 3]], d: { l1: 'Le loup', l2: 'Achète', logo: [S_('EURONEXT:AI', 'Air Liquide', 'liquide')], logos: [S_('NYSE:SPGI', 'S&P Global', 's-and-p-global'), S_('NYSE:RMD', 'ResMed', 'resmed'), S_('MIL:RACE', 'Ferrari', 'ferrari')] },
  v: [['A', 'Vendu au-dessus, achats en dessous', s => { txt(s.l1, 40, 130, 120); ybox(s.l2, 40, 275, 130); tile(s.logo[0], 40, 320, 170, { cross: 1 }); arrow(222, 400, 256, 544, 0.42); s.logos.slice(0, 3).forEach((k, i) => tile(k, 40 + i * 150, 560, 132)); }],
     ['B', 'Échange gauche → droite', s => { txt(s.l1, 40, 130, 120); ybox(s.l2, 40, 275, 130); tile(s.logo[0], 40, 330, 190, { cross: 1 }); arrow(250, 425, 350, 425, 0.25); tile(s.logos[0], 370, 330, 190); }]] },
 { id: 'top5', name: 'Top rendement', vid: 'Dividendes', pose: 'coffre', need: [NEED.yield], note: 'Rendements TradingView du jour.',
  f: [['l1', 'Encadré jaune', 'y'], ['l2', 'Ligne blanche', 't'], ['logos', 'Entreprises', 'L', 5]], d: { l1: 'Top 5', l2: 'Rendement', logos: [S_('EURONEXT:BNP', 'BNP Paribas', 'paribas'), S_('EURONEXT:SAN', 'Sanofi'), S_('EURONEXT:DG', 'Vinci'), S_('EURONEXT:TTE', 'TotalEnergies', 'total'), S_('EURONEXT:MC', 'LVMH', 'lvmh')] },
  v: [['A', 'Liste numérotée', s => { mixed([[s.l1, 1], [s.l2, 0]], 40, 110, 100); s.logos.slice(0, 5).forEach((k, i) => { const yy = 150 + i * 112; txt('#' + (i + 1), 40, yy + 80, 66); tile(k, 130, yy, 96); if (yld(k) != null) pct('+' + fr(yld(k), 1) + ' %', 250, yy + 78, 72, { max: 300 }); }); }],
     ['B', 'Podium top 3', s => { mixed([['Top 3', 1], [s.l2, 0]], 40, 105, 96); const L = s.logos.slice(0, 3);
      [[1, 40, 420], [0, 232, 330], [2, 424, 480]].forEach(([i, X, top]) => { const k = L[i]; if (!k) return; x.fillStyle = ['#E8C35A', '#C9CED6', '#C98A4B'][i]; rr(X, top, 176, 705 - top, 10); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 3; x.stroke();
        tile(k, X + 28, top - 136, 120); x.fillStyle = '#111'; x.font = `400 58px ${AF}`; x.textAlign = 'center'; x.fillText('#' + (i + 1), X + 88, top + 66); x.textAlign = 'left'; if (yld(k) != null) pct('+' + fr(yld(k), 1) + ' %', X + 88, top + 126, 46, { align: 'center', max: 160 }); }); }],
     ['C', 'Le n°1 en grand', s => { const L = s.logos.slice(0, 5); mixed([['N°1', 1], [s.l2, 0]], 40, 110, 100); if (!L[0]) return; tile(L[0], 40, 150, 230); if (yld(L[0]) != null) pct('+' + fr(yld(L[0]), 1) + ' %', 300, 330, 150, { max: 330 });
      L.slice(1).forEach((k, i) => { tile(k, 40 + i * 140, 500, 100); if (yld(k) != null) txt(fr(yld(k), 1) + ' %', 90 + i * 140, 660, 40, { align: 'center', max: 130 }); }); }],
     ['D', 'Barres de rendement', s => { mixed([[s.l1, 1], [s.l2, 0]], 40, 110, 100); bars(s.logos.slice(0, 5).map(k => [k, yld(k) || 0, '+' + fr(yld(k) || 0, 1) + ' %']), 40, 150, 108, 280); }]] },
 { id: 'chiffre', name: 'Le chiffre choc', vid: 'Portefeuille · Analyse express', pose: 'bras_croises',
  f: [['l1', 'Ligne blanche', 't'], ['logo', 'Entreprise', 'L', 1], ['p', 'Encadré jaune (chiffre)', 'y'], ['l3', 'Ligne du bas', 't']], d: { l1: "J'ai vendu", logo: [S_('EURONEXT:AI', 'Air Liquide', 'liquide')], p: '+22,8 %', l3: 'En 8 mois' },
  v: [['A', 'Logo + chiffre à côté', s => { txt(s.l1, 40, 140, 128); tile(s.logo[0], 40, 190, 250); ybox(s.p, 320, 350, 150, { max: 420 }); txt(s.l3, 40, 600, 110); arrow(490, 575, 660, 500, -0.25); }],
     ['B', 'Chiffre géant', s => { txt(s.l1, 40, 130, 120); ybox(s.p, 40, 350, 200); tile(s.logo[0], 40, 430, 170); txt(s.l3, 240, 560, 96, { max: 400 }); }],
     ['C', 'Chiffre vert, durée en jaune', s => { tile(s.logo[0], 40, 40, 200); txt(s.l1, 270, 170, 96, { max: 360 }); pct(s.p, 40, 470, 230, { max: 600 }); ybox(s.l3, 40, 640, 100); }]] },
 { id: 'hebdo', name: "Je vends ou j'achète ?", vid: 'Analyse hebdo', pose: 'explique',
  f: [['l1', 'Encadré jaune', 'y'], ['l2', 'Ligne blanche', 't'], ['logos', 'Entreprises de la semaine', 'L', 6]], d: { l1: 'Je vends', l2: "Ou j'achète ?", logos: [S_('EURONEXT:AI', 'Air Liquide', 'liquide'), S_('NASDAQ:BKNG', 'Booking', 'booking'), S_('NASDAQ:META', 'Meta', 'meta-platforms'), S_('EURONEXT:DG', 'Vinci'), S_('NYSE:MCD', "McDonald's", 'mcdonalds')] },
  v: [['A', 'Grille sous le texte', s => { ybox(s.l1, 40, 125, 120); txt(s.l2, 40, 250, 110); s.logos.slice(0, 6).forEach((k, i) => tile(k, 40 + (i % 3) * 170, 300 + Math.floor(i / 3) * 170, 150)); }],
     ['B', 'Même grille, logos marqués « ? »', s => { ybox(s.l1, 40, 125, 120); txt(s.l2, 40, 250, 110); s.logos.slice(0, 6).forEach((k, i) => tile(k, 40 + (i % 3) * 175, 305 + Math.floor(i / 3) * 178, 148, { q: 1 })); }]] },
 { id: 'guide', name: 'Guide', vid: 'Pédagogie', pose: 'explique',
  f: [['l0', 'Petit titre', 't'], ['l2', 'Mot clé (jaune)', 'y'], ['l3', 'Sous-titre', 't'], ['s1', 'Étape 1', 't'], ['s2', 'Étape 2', 't'], ['s3', 'Étape 3', 't']], d: { l0: 'Guide 2026', l2: 'PEA', l3: 'Explique simplement', s1: 'Ouvrir', s2: 'Choisir', s3: 'Investir' },
  v: [['A', 'Mot géant', s => { txt(s.l0, 40, 110, 70); ybox(s.l2, 40, 400, 270, { max: 600 }); txt(s.l3, 40, 540, 72); }],
     ['B', '3 étapes cochées', s => { ybox(s.l2, 40, 140, 130); txt(s.l0, 40, 240, 64); [s.s1, s.s2, s.s3].forEach((t, i) => { check(40, 290 + i * 130, 96); txt(t, 160, 365 + i * 130, 92, { max: 440 }); }); }]] },
 { id: 'resultat', name: 'Résultat du Wolf Portfolio', vid: 'Wolf Portfolio (mensuel)', pose: 'hausse', need: [NEED.wolf], note: 'Performances calculées par Mes portefeuilles.',
  auto: { pw: (s, c) => { const p = c.wolf && c.wolf[s.per]; return p ? sgn(p.wolf, 1) : '—'; } },
  f: [['l2', 'Encadré jaune', 'y'], ['l1', 'Ligne blanche', 't'], ['per', 'Période', 'sel', [['month', 'Ce mois-ci'], ['year', 'Cette année'], ['since', 'Depuis le début']]], ['cmp', 'Comparer à', 'sel', [['cac', 'CAC 40'], ['both', 'CAC 40 + S&P 500']]], ['pw', 'Performance du Wolf', 'ov']],
  d: { l2: MOIS[new Date().getMonth()] + ' ' + new Date().getFullYear(), l1: 'Depuis le debut', per: 'since', cmp: 'cac', pw: '' },
  v: [['A', 'Wolf contre les indices', (s, c) => { ybox(s.l2, 40, 110, 100); txt(s.l1, 40, 210, 64); const p = c.wolf && c.wolf[s.per]; if (!p) return;
      const rows = [[K_('WOLF'), p.wolf, OV(s, 'pw', sgn(p.wolf, 1))], [K_('CAC'), p.cac]]; if (s.cmp === 'both') rows.push([K_('SPX'), p.spx]); bars(rows, 40, 260, 130, 300); }],
     ['B', 'Le chiffre du mois', (s, c) => { tile(K_('WOLF'), 40, 40, 150); txt('Wolf', 215, 110, 86); txt('Portfolio', 215, 185, 70); ybox(s.l2, 40, 330, 96); pct(OV(s, 'pw', TP('resultat').auto.pw(s, c)), 40, 560, 220, { max: 600 }); txt(s.l1, 40, 640, 56); }]] },
 { id: 'analyse', name: 'Analyse express', vid: 'Analyse express', pose: 'loupe',
  f: [['logo', 'Entreprise', 'L', 1], ['l1', 'Verdict (jaune)', 'y'], ['l2', 'Ligne blanche', 't'], ['l3', 'Ligne du bas', 't']], d: { logo: [S_('EURONEXT:SU', 'Schneider Electric', 'schneider')], l1: 'Sous-evaluee ?', l2: 'Analyse', l3: "A ce prix, j'achete ?" },
  v: [['A', 'Logo + verdict', s => { tile(s.logo[0], 40, 40, 230); txt(s.l2, 300, 170, 96, { max: 320 }); ybox(s.l1, 40, 430, 120); txt(s.l3, 40, 550, 64); }],
     ['B', 'Logo sous la loupe', s => { const cx = 300, cy = 370, R = 190; x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#fff'; x.fill(); x.restore();
      const im = imgNow(logoUrl(s.logo[0])); x.save(); x.beginPath(); x.arc(cx, cy, R - 26, 0, 7); x.clip(); if (im) x.drawImage(im, cx - R * 0.7, cy - R * 0.7, R * 1.4, R * 1.4); x.restore();
      x.lineWidth = 26; x.strokeStyle = '#C9A13A'; x.beginPath(); x.arc(cx, cy, R - 13, 0, 7); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#000'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
      x.lineCap = 'round'; x.strokeStyle = '#000'; x.lineWidth = 46; x.beginPath(); x.moveTo(cx - R * 0.72, cy + R * 0.72); x.lineTo(cx - R * 1.02, cy + R * 1.02); x.stroke(); x.strokeStyle = '#2A2118'; x.lineWidth = 34; x.stroke();
      txt(s.l2, 40, 100, 90); ybox(s.l1, 40, 690, 92, { max: 600 }); }],
     ['C', 'Tampon « à acheter ? »', s => { tile(s.logo[0], 40, 60, 260); txt(s.l2, 330, 190, 92, { max: 290 }); txt(nameOf(s.logo[0]), 330, 270, 64, { max: 290, color: Y });
      x.save(); x.translate(330, 470); x.rotate(-0.12); x.lineWidth = 10; x.strokeStyle = '#FF3B3B'; rr(-290, -80, 580, 150, 18); x.stroke(); x.lineWidth = 4; rr(-276, -66, 552, 122, 12); x.stroke();
      const st = up(s.l1 && /achet/i.test(s.l1) ? s.l1 : 'A acheter ?'); x.fillStyle = '#FF3B3B'; x.textAlign = 'center'; x.font = `400 ${fitSize(st, 104, 520)}px ${AF}`; x.fillText(st, 0, 30); x.textAlign = 'left'; x.restore(); txt('A ce prix ?', 40, 670, 70); }]] },
 { id: 'contre', name: 'À contre-courant', vid: 'Format « À contre-courant » (épisodes)', ownBg: s => accBg(s), need: [NEED.hist],
  note: 'Ton image (le loup qui rame à contre-courant) en fond, texte dans le panneau de gauche. Lignes vides = non affichées.',
  auto: { nom: s => nameOf(s.logos[0]), info: s => { const d = drop(s.logos[0], 10); return d.v == null ? '' : sgn(d.v, 0) + ' ' + d.lab; } },
  f: [['ep', 'Numéro d’épisode', 't'], ['serie', 'Nom de la série', 't'], ['t1', 'Titre · ligne 1', 't'], ['t2', 'Titre · ligne 2', 't'], ['t3', 'Titre · ligne 3 (en couleur)', 'y'],
      ['acc', 'Accroche (en bas ; phrase sous le secteur en C)', 't'], ['logos', 'Entreprises (B et D : la 1re · C : 4 · E : 2)', 'L', 4], ['nom', 'Nom affiché (B)', 'ov'],
      ['sect', 'Secteur · pays (B)', 't'], ['info', 'Petite ligne (C : au-dessus des logos · D : vide = baisse calculée)', 'ov'],
      ['accent', 'Couleur d’accent', 'sel', [['#EEFF41', 'Jaune'], ['#F2C43D', 'Or'], ['#FF8A1F', 'Orange coucher de soleil']]]],
  d: { ep: '3', serie: 'À contre-courant', t1: 'La', t2: 'Potasse', t3: 'Allemande', acc: 'Tout le monde la fuit', logos: [S_('XETR:SDF', 'K+S')], nom: '', sect: 'Engrais · Allemagne', info: '', accent: '#EEFF41' },
  v: [['A', 'Titre seul (S1)', s => { accTag(s); accMid([accTitle(s, 104)]); accFoot(s); }],
     ['B', 'Une entreprise : logo + secteur', s => { accTag(s); const it = s.logos[0];
        accMid([{ h: 120, g: 24, d: y => { tile(it, 56, y, 120); accPl(OV(s, 'nom', nameOf(it)), 196, y + 58, 56, '#fff', 310); if (s.sect) accPl(s.sect, 196, y + 98, 26, 'rgba(255,255,255,.6)', 310); } }, accTitle(s, 84)]); accFoot(s); }],
     ['C', 'Le secteur + ses logos', s => { accTag(s); const L = s.logos.slice(0, 4), tt = accTitle(s, 88); if (tt) tt.g = 22;
        accMid([{ h: 26, g: 20, d: y => accPl('Le secteur', 56, y + 24, 30, 'rgba(255,255,255,.6)') }, tt,s.acc ? { h: 30, g: 0, d: y => accPl(s.acc, 56, y + 28, 34, '#fff') } : null], 130, L.length ? 520 : 650);
        if (s.info) accPl(s.info, 56, L.length ? 552 : 664, 26, s.accent || Y); L.forEach((it, i) => tile(it, 56 + i * 106, 572, 92)); }],
     ['D', 'Question + logo', s => { accTag(s); const it = s.logos[0], inf = OV(s, 'info', TP('contre').auto.info(s));
        accMid([it ? { h: 150, g: 26, d: y => tile(it, 56, y, 150) } : null, accTitle(s, 92)], 130, inf ? 610 : 660); if (inf) accPl(inf, 56, 664, 30, 'rgba(255,255,255,.72)'); }],
     ['E', 'Match final : 2 logos', s => { accTag(s); const [a, b] = s.logos, tt = accTitle(s, 92); if (tt) tt.g = 34;   // les logos ne doivent pas toucher le titre
        accMid([tt,{ h: 110, g: 0, d: y => { tile(a, 56, y, 110); accPl('VS', 186, y + 74, 52, s.accent || Y); tile(b, 262, y, 110); } }]); accFoot(s); }]] },
 { id: 'focus', name: 'Entreprise à la une', vid: 'Analyse d’une entreprise', pose: 'loupe', need: [NEED.hist], note: 'Logo et nom en très grand. Chiffre facultatif (vide = rien ; en F, vide = baisse depuis le plus haut calculée).',
  auto: { nom: s => nameOf(s.logo[0]) },
  f: [['logo', 'Entreprise', 'L', 1], ['nom', 'Nom affiché (raccourci)', 'ov'], ['l1', 'Encadré jaune', 'y'], ['l2', 'Ligne blanche', 't'], ['p', 'Chiffre (ex. −35 %, x10, 250 €)', 't'],
      ['tp', 'Tampon (mise en page G)', 't'], ['yrs', 'Période du chiffre calculé (F)', 'sel', [1, 2, 3, 5, 10]]],
  d: { logo: [S_('EURONEXT:SU', 'Schneider Electric', 'schneider')], nom: '', l1: 'Je l’achète ?', l2: '', p: '', tp: 'Achat ?', yrs: 3, wx: '80' },
  v: [['A', 'Logo géant + nom', s => { const nm = OV(s, 'nom', nameOf(s.logo[0])); tile(s.logo[0], 40, 40, 380);
        if (s.p) bigFig(s.p, 450, 260, 130, 250); txt(nm, 40, 555, 130, { max: 660 }); ybox(s.l1, 40, 685, 92, { max: 660 }); if (s.l2) txt(s.l2, 450, 395, 60, { max: 260 }); }],
     ['B', 'Logo dans un grand rond', s => { const nm = OV(s, 'nom', nameOf(s.logo[0])); discLogo(s.logo[0], 285, 290, 245);
        txt(nm, 40, 625, 112, { max: 660 }); if (s.l1) ybox(s.l1, 40, 700, 62, { max: 640 }); if (s.p) bigFig(s.p, 560, 150, 110, 220); if (s.l2) txt(s.l2, 560, 225, 50, { max: 220 }); }],
     ['C', 'Nom en très grand, logo + chiffre', s => { const nm = OV(s, 'nom', nameOf(s.logo[0])); txt(nm, 40, 175, 170, { max: 680 }); tile(s.logo[0], 40, 225, 290);
        if (s.p) bigFig(s.p, 360, 420, 150, 340); else if (s.l2) txt(s.l2, 360, 400, 80, { max: 340 }); ybox(s.l1, 40, 685, 100, { max: 660 }); if (s.p && s.l2) txt(s.l2, 360, 500, 54, { max: 340 }); }],
     ['D', 'Logo XXL penché', s => { const nm = OV(s, 'nom', nameOf(s.logo[0])); txt(nm, 40, 150, 150, { max: 700 });
        x.save(); x.translate(300, 430); x.rotate(-6 * Math.PI / 180); tile(s.logo[0], -230, -230, 460); x.restore();
        if (s.p) bigFig(s.p, 575, 380, 110, 200); if (s.l2) txt(s.l2, 575, s.p ? 460 : 330, 58, { max: 200 }); if (s.l1) ybox(s.l1, 560, 668, 84, { max: 500 }); }],
     ['E', 'Logo sous la loupe + textes', s => { const nm = OV(s, 'nom', nameOf(s.logo[0])); loupeLogo(s.logo[0], 245, 250, 172);
        if (s.l2) txt(s.l2, 465, 150, 72, { max: 300 }); if (s.p) bigFig(s.p, 465, 330, 120, 300);
        txt(nm, 40, 588, 112, { max: 700 }); if (s.l1) ybox(s.l1, 40, 690, 76, { max: 700 }); }],
     ['F', 'Chiffre choc', s => { const it = s.logo[0], nm = OV(s, 'nom', nameOf(it)), r = drop(it, +s.yrs || 3), p = s.p || (r.v == null ? '' : sgn(r.v));
        tile(it, 40, 40, 300); if (p) bigFig(p, 380, 230, 200, 400); txt(s.l2 || r.lab, 386, 305, 50, { max: 380 });
        txt(nm, 40, 540, 150, { max: 700 }); if (s.l1) ybox(s.l1, 40, 680, 96, { max: 640 }); }],
     ['G', 'Tampon verdict', s => { const nm = OV(s, 'nom', nameOf(s.logo[0])); txt(nm, 40, 140, 130, { max: 700 }); tile(s.logo[0], 40, 175, 400);
        stampBox(s.tp == null ? 'Achat ?' : s.tp, 520, 420, 120); if (s.l2) txt(s.l2, 470, 230, 58, { max: 280 }); if (s.l1) ybox(s.l1, 40, 690, 72, { max: 640 }); }]] },
 { id: 'radar', name: 'Sur mon radar', vid: 'Analyse hebdo · Watchlist', pose: 'jumelles',
  f: [['l1', 'Encadré jaune', 'y'], ['logos', 'Entreprises', 'L', 4], ['l2', 'Ligne blanche', 't']], d: { l1: 'Sur mon radar', logos: [S_('EURONEXT:ASML', 'ASML', 'asml'), S_('MIL:RACE', 'Ferrari', 'ferrari'), S_('NASDAQ:NVDA', 'Nvidia', 'nvidia')], l2: "J'achete ?" },
  v: [['A', '3 logos à surveiller', s => { ybox(s.l1, 40, 120, 110); s.logos.slice(0, 3).forEach((k, i) => tile(k, 40 + i * 200, 190, 176, { q: 1 })); txt(s.l2, 40, 560, 120); }],
     ['B', 'Écran radar', s => { const cx = 320, cy = 440, R = 235; x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = 'rgba(10,30,14,.85)'; x.fill(); x.clip();
      if (x.createConicGradient){ const g = x.createConicGradient(-Math.PI / 2, cx, cy); g.addColorStop(0, 'rgba(61,255,122,.55)'); g.addColorStop(0.18, 'rgba(61,255,122,0)'); g.addColorStop(1, 'rgba(61,255,122,0)'); x.fillStyle = g; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); }
      x.strokeStyle = 'rgba(61,255,122,.6)'; x.lineWidth = 3; [1, 0.66, 0.33].forEach(f => { x.beginPath(); x.arc(cx, cy, R * f, 0, 7); x.stroke(); }); x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke(); x.restore();
      x.lineWidth = 6; x.strokeStyle = Y; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
      [[-0.55, 0.62], [0.5, 0.35], [-0.15, -0.62], [0.35, -0.25]].slice(0, s.logos.length).forEach(([a, b], i) => tile(s.logos[i], cx + a * R - 46, cy + b * R - 46, 92)); ybox(s.l1, 40, 120, 110); }]] },
 { id: 'dividende', name: 'Revenus de dividendes', vid: 'Dividendes', pose: 'calendrier',
  f: [['l1', 'Ligne blanche', 't'], ['l2', 'Encadré jaune', 'y'], ['l3', 'Ligne 3', 't'], ['logos', 'Payeurs', 'L', 4]], d: { l1: 'Je touche', l2: '250 € / mois', l3: 'de dividendes', logos: [S_('EURONEXT:TTE', 'TotalEnergies', 'total'), S_('EURONEXT:SAN', 'Sanofi'), S_('EURONEXT:BNP', 'BNP Paribas', 'paribas'), S_('EURONEXT:DG', 'Vinci')] },
  v: [['A', 'Montant + payeurs', s => { txt(s.l1, 40, 140, 120); ybox(s.l2, 40, 290, 125); txt(s.l3, 40, 400, 80); s.logos.slice(0, 4).forEach((k, i) => tile(k, 40 + i * 150, 470, 130)); }]] },
 { id: 'erreur', name: "L'erreur à éviter", vid: 'Pédagogie · Psychologie', pose: 'stop',
  f: [['l1', 'Encadré jaune', 'y'], ['l2', 'Ligne blanche', 't'], ['logo', 'Objet barré', 'L', 1]], d: { l1: "L'erreur", l2: 'Qui coute cher', logo: [K_('EUR')] },
  v: [['A', 'Objet barré sous le texte', s => { ybox(s.l1, 40, 170, 150); txt(s.l2, 40, 310, 100); tile(s.logo[0], 40, 370, 240, { cross: 1 }); }],
     ['B', 'Objet barré en haut', s => { tile(s.logo[0], 40, 40, 230, { cross: 1 }); ybox(s.l1, 40, 470, 150); txt(s.l2, 40, 610, 100); }],
     ['C', 'Objet barré à droite du texte', s => { ybox(s.l1, 40, 160, 140); txt(s.l2, 40, 290, 90); tile(s.logo[0], 360, 330, 250, { cross: 1 }); const w = txt('A eviter', 40, 480, 80, { color: '#FF3B3B', max: 210 });
      blockArrow(40 + w + 14, 452, 348, 452, { w: 26 }); }],
     ['D', 'Logo au centre, texte au-dessus', s => { ybox(s.l1, 640, 150, 130, { align: 'center', max: 900 }); tile(s.logo[0], 640 - 150, 200, 300, { cross: 1 }); txt(s.l2, 640, 650, 96, { align: 'center', max: 900 }); }],
     ['E', 'Logo au centre, texte en dessous', s => { tile(s.logo[0], 640 - 160, 30, 320, { cross: 1 }); ybox(s.l1, 640, 500, 130, { align: 'center', max: 900 }); txt(s.l2, 640, 640, 96, { align: 'center', max: 900 }); }]] },
 { id: 'investi', name: 'Si tu avais investi', vid: 'Analyse express · Pédagogie', pose: 'billets', need: [NEED.hist],
  auto: { r: s => { const m = mult(s.logo[0], s.yrs); return m == null ? '—' : fr(Math.round(s.m * m / 10) * 10) + ' €'; } },
  f: [['logo', 'Action (calcul réel)', 'L', 1], ['m', 'Montant de départ', 'sel', [[1000, '1 000 €'], [5000, '5 000 €'], [10000, '10 000 €']]], ['yrs', 'Il y a', 'sel', [3, 5, 10]], ['r', 'Résultat', 'ov']], d: { logo: [S_('EURONEXT:RMS', 'Hermès', 'hermes')], m: 1000, yrs: 10, r: '' },
  v: [['A', 'Montant de départ → résultat', s => { const r = OV(s, 'r', TP('investi').auto.r(s)); ybox(fr(+s.m) + ' €', 40, 150, 120); const dw = txt('dans', 40, 270, 90); tile(s.logo[0], 40 + dw + 44, 190, 110); txt('il y a ' + s.yrs + ' ans', 40, 380, 90); pct('= ' + r, 40, 560, 150); txt('hors dividendes', 40, 630, 40, { color: '#C9CED6' }); }],
     ['B', 'Résultat en très grand', s => { const r = OV(s, 'r', TP('investi').auto.r(s)); tile(s.logo[0], 40, 40, 170); txt(fr(+s.m) + ' € il y a ' + s.yrs + ' ans', 240, 150, 70, { max: 400 }); ybox(r, 40, 420, 190); txt("aujourd'hui", 40, 560, 90); }]] },
 { id: 'hebdoW', name: 'Analyse hebdo', vid: 'Analyse hebdo (samedi)', pose: 'casque', need: [NEED.wolf], note: 'Loup au casque : version DORÉE si le Wolf monte cette semaine, ROUGE s’il baisse (réglage « Ambiance »). Chiffres de la semaine en cours.',
  auto: { sem: (s, c) => c.wolf ? 'Semaine ' + c.wolf.wk : 'Semaine', p: (s, c) => c.wolf && c.wolf.week ? sgn(c.wolf.week.wolf, 1) : '—', cac: (s, c) => c.wolf && c.wolf.week ? 'CAC 40 : ' + sgn(c.wolf.week.cac, 1) : '' },
  poseOf: (s, c) => { if (s.pose !== 'casque' && s.pose !== 'casque_rouge') return s.pose; if (s.amb === 'or') return 'casque'; if (s.amb === 'rouge') return 'casque_rouge'; const v = c.wolf && c.wolf.week ? c.wolf.week.wolf : 0; return v >= 0 ? 'casque' : 'casque_rouge'; },
  f: [['l1', 'Titre', 't'], ['sem', 'Encadré jaune (semaine)', 'ov'], ['p', 'Performance de la semaine', 'ov'], ['cac', 'Ligne de l’indice', 'ov'], ['q', 'Question (mise en page C)', 'y'], ['logos', 'Entreprises (cases vides = opérations de la semaine)', 'L', 6, { slots: 1, fromProg: 1 }], ['amb', 'Ambiance du loup', 'sel', [['auto', 'Selon la semaine (or / rouge)'], ['or', 'Toujours dorée'], ['rouge', 'Toujours rouge']]]],
  d: { l1: 'Analyse hebdo', sem: '', p: '', cac: '', q: "J'achète ?", logos: [], amb: 'auto' },
  v: [['A', 'Semaine + performance', (s, c) => { const H = T.find(z => z.id === 'hebdoW'), L = hebdoLogos(s, c);
        txt(s.l1, 40, 105, 92); ybox(OV(s, 'sem', H.auto.sem(s, c)), 40, 205, 76); pct(OV(s, 'p', H.auto.p(s, c)), 40, 420, 200, { max: 580 }); txt(OV(s, 'cac', H.auto.cac(s, c)), 40, 495, 46, { color: '#C9CED6', max: 580 });
        const nA = Math.min(L.length, 6), tA = nA > 4 ? 92 : 130, gA = nA > 4 ? 100 : 145; L.slice(0, 6).forEach((k, i) => tile(k, 40 + i * gA, 540 + (130 - tA), tA)); }],
     ['B', 'Wolf contre le CAC 40', (s, c) => { const H = T.find(z => z.id === 'hebdoW'), w0 = c.wolf && c.wolf.week;
        txt(s.l1, 40, 105, 92); ybox(OV(s, 'sem', H.auto.sem(s, c)), 40, 205, 76);
        if (w0) bars([[K_('WOLF'), w0.wolf, OV(s, 'p', sgn(w0.wolf, 1))], [K_('CAC'), w0.cac, sgn(w0.cac, 1)]], 40, 290, 150, 330);
        const L = hebdoLogos(s, c), nB = Math.min(L.length, 6), tB = nB > 4 ? 78 : 95; L.slice(0, 6).forEach((k, i) => tile(k, 40 + i * (tB + 14), 700 - tB - 15, tB)); }],
     ['C', 'Question + logos « ? »', (s, c) => { const H = T.find(z => z.id === 'hebdoW'), L = hebdoLogos(s, c);
        txt(OV(s, 'sem', H.auto.sem(s, c)), 40, 100, 74); ybox(s.q, 40, 230, 120);
        const nC = Math.min(L.length, 6), cols = nC <= 2 ? nC : nC <= 4 ? 2 : 3, rows = Math.ceil(nC / Math.max(1, cols)), tC = nC <= 2 ? 190 : nC <= 4 ? 170 : 160, gC = tC + 22;
        L.slice(0, 6).forEach((k, i) => tile(k, 40 + (i % cols) * gC, 285 + Math.floor(i / cols) * (rows > 1 ? (700 - 285 - tC) / Math.max(1, rows - 1) : 0) , tC, { q: 1 }));
        if (!L.length) pct(OV(s, 'p', H.auto.p(s, c)), 40, 470, 180, { max: 560 }); }]] },
 /* --- Modèles nourris par le « 🗓 Sommaire hebdo » (programme de la vidéo) --- */
 { id: 'progW', name: 'Au programme', vid: 'Analyse hebdo (Sommaire)', pose: 'jumelles', prog: 1, note: 'Les entreprises viennent du programme composé dans l’onglet « 🗓 Sommaire hebdo » (étiquettes comprises).',
  auto: { sem: (s, c) => (c.prog && c.prog.sem) || '' },
  f: [['prog', 'Programme', 'prog'], ['src', 'Entreprises', 'sel', [['all', 'Watchlist + portefeuille'], ['watch', 'Watchlist seulement'], ['port', 'Portefeuille seulement']]], ['n', 'Combien (mises en page A et C)', 'sel', [[3, '3'], [4, '4'], [5, '5'], [6, '6']]],
      ['l1', 'Titre', 't'], ['sem', 'Encadré jaune (semaine)', 'ov'], ['q', 'Question (mise en page C)', 'y'], ['tags', 'Étiquettes', 'sel', [['on', 'Afficher'], ['off', 'Masquer']]]],
  d: { prog: '', src: 'all', n: 6, l1: 'Au programme', sem: '', q: "J'achete ?", tags: 'on' },
  v: [['A', 'Grille + étiquettes', (s, c) => { const L = progItems(s, c), n = L.length, t = n <= 3 ? 180 : 160, g = 26, tg = s.tags !== 'off';
        txt(s.l1, 40, 100, 88); ybox(OV(s, 'sem', T.find(z => z.id === 'progW').auto.sem(s, c)), 40, 195, 70);
        L.forEach((k, i) => { const X = 40 + (i % 3) * (t + g), Yy = 240 + Math.floor(i / 3) * (t + (tg ? 56 : 22)); tile(k, X, Yy, t); if (tg) tagChip(k.tag, X + t / 2, Yy + t + 8, 30); }); }],
     ['B', 'Watchlist | Portefeuille', (s, c) => { const pr = c.prog, W = ((pr && pr.watch) || []).slice(0, 4), P = ((pr && pr.port) || []).slice(0, 4), t = 130, tg = s.tags !== 'off';
        txt(s.l1, 40, 95, 84); txt(OV(s, 'sem', T.find(z => z.id === 'progW').auto.sem(s, c)), 40, 165, 54, { color: Y });
        [[W, 'Watchlist', 40], [P, 'Portefeuille', 365]].forEach(([arr, lab, X0]) => { ybox(lab, X0, 245, 46, { max: 300 });
          arr.forEach((k, i) => { const X = X0 + (i % 2) * (t + 20), Yy = 275 + Math.floor(i / 2) * (t + (tg ? 48 : 20)); tile(k, X, Yy, t); if (tg) tagChip(k.tag, X + t / 2, Yy + t + 6, 24); }); });
        x.save(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(345, 215); x.lineTo(345, 650); x.stroke(); x.restore(); }],
     ['C', 'Question + logos « ? »', (s, c) => { const L = progItems(s, c), n = L.length, cols = n <= 2 ? Math.max(1, n) : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), t = n <= 2 ? 190 : n <= 4 ? 165 : 155, g = t + 24, tg = s.tags !== 'off';
        txt(OV(s, 'sem', T.find(z => z.id === 'progW').auto.sem(s, c)), 40, 100, 74); ybox(s.q, 40, 230, 120);
        L.forEach((k, i) => { const X = 40 + (i % cols) * g, Yy = 280 + Math.floor(i / cols) * (rows > 1 ? (690 - 280 - t) / (rows - 1) : 0); tile(k, X, Yy, t, { q: !tg || !k.tag }); if (tg) tagChip(k.tag, X + t / 2, Yy + t - 18, 26); }); }]] },
 { id: 'progOps', name: 'Mes mouvements de la semaine', vid: 'Analyse hebdo (Sommaire) · Portefeuille', pose: 'portefeuille', progOpt: 1, note: 'Je vends → j’achète. Cases vides = lignes étiquetées Vendue / Allégée et Achetée / Renforcée dans le « 🗓 Sommaire hebdo ».',
  auto: { sem: (s, c) => (c.prog && c.prog.sem) || '' },
  f: [['sell', 'Je vends (barré)', 'L', 1], ['buy', "J'achète", 'L', 1], ['prog', 'Programme (cases vides)', 'prog'], ['l1', 'Titre', 't'], ['ls', 'Étiquette vente', 't'], ['lb', 'Étiquette achat', 't'], ['l2', 'Ligne du bas (vide = rien)', 't']],
  d: { sell: [], buy: [], prog: '', l1: 'Cette semaine', ls: 'Je vends', lb: "J'achete", l2: '', wx: '60' },
  v: [['A', 'Je vends → j’achète', (s, c) => { const [S, B] = moveLogos(s, c), t = 310, y0 = 165, X2 = 480;
        ybox(s.l1, 40, 125, 100, { max: 760 });
        if (S) tile(S, 40, y0, t, { cross: 1 }); if (B) tile(B, X2, y0, t); blockArrow(40 + t + 14, y0 + t / 2, X2 - 14, y0 + t / 2, { w: 30, head: 64, hl: 46 });
        ybox(s.ls, 40 + t / 2, y0 + t + 100, 80, { align: 'center', bg: '#E5262E', ink: '#fff', max: 380 }); ybox(s.lb, X2 + t / 2, y0 + t + 100, 80, { align: 'center', bg: '#3DFF7A', max: 380 });
        if (s.l2) txt(s.l2, 40, 700, 64, { max: 760 }); else [[S, 40], [B, X2]].forEach(([k, X]) => { if (k) txt(nameOf(k), X + t / 2, 690, 54, { align: 'center', max: 400 }); }); }],
     ['B', 'Logos en grand, nom dessous', (s, c) => { const [S, B] = moveLogos(s, c), t = 290;
        txt(s.l1, 40, 105, 96, { max: 660 });
        [[S, 40, s.ls, '#FF3B3B', 1], [B, 410, s.lb, '#3DFF7A', 0]].forEach(([k, X, lab, col, cr]) => { if (!k) return; tile(k, X, 150, t, { cross: cr }); if (!cr) check(X + t - 70, 130, 96);
          txt(lab, X + t / 2, 540, 74, { align: 'center', color: col, max: 320 }); txt(nameOf(k), X + t / 2, 610, 48, { align: 'center', max: 320 }); });
        blockArrow(40 + t + 10, 295, 410 - 10, 295, { w: 24, head: 52, hl: 40 }); if (s.l2) ybox(s.l2, 40, 690, 64, { max: 660 }); }],
     ['C', 'Flèche en arc, titre en bas', (s, c) => { const [S, B] = moveLogos(s, c), t = 250;
        if (S) tile(S, 40, 60, t, { cross: 1 }); if (B) tile(B, 420, 190, t);
        ybox(s.ls, 40 + t / 2, 60 + t + 70, 56, { align: 'center', bg: '#E5262E', ink: '#fff', max: 300 }); ybox(s.lb, 420 + t / 2, 190 + t + 70, 56, { align: 'center', bg: '#3DFF7A', max: 300 });
        arrow(40 + t + 12, 120, 410, 250, -0.28); txt(s.l1, 40, 650, 100, { max: 660 }); if (s.l2) txt(s.l2, 40, 705, 46, { max: 660, color: '#C9CED6' }); }]] },
 { id: 'progCount', name: 'X actions à la loupe', vid: 'Analyse hebdo (Sommaire)', pose: 'loupe', prog: 1, note: 'Logos : les cases remplies, sinon le programme du « 🗓 Sommaire hebdo ». « Flouter » cache un logo (flou + « ? »).',
  auto: { l0: (s, c) => loupeItems(s, c).length + ' actions', sem: (s, c) => (c.prog && c.prog.sem) || '' },
  f: [['logos', 'Entreprises (cases vides = programme)', 'L', 6, { slots: 1, fromProg: 1 }], ['prog', 'Programme', 'prog'], ['src', 'Entreprises du programme', 'sel', [['all', 'Watchlist + portefeuille'], ['watch', 'Watchlist seulement'], ['port', 'Portefeuille seulement']]], ['n', 'Combien', 'sel', [[3, '3'], [4, '4'], [5, '5'], [6, '6']]],
      ['blur', 'Flouter (flou + « ? »)', 'blur'], ['l0', 'Encadré jaune', 'ov'], ['l1', 'Ligne blanche', 't'], ['sem', 'Semaine', 'ov']],
  d: { logos: [], prog: '', src: 'all', n: 4, blur: [], l0: '', l1: 'A la loupe', sem: '' },
  v: [['A', 'Chiffre en haut, logos dessous', (s, c) => { const H = TP('progCount'), L = loupeItems(s, c), t = L.length <= 3 ? 170 : 150;
        ybox(OV(s, 'l0', H.auto.l0(s, c)), 40, 160, 140); txt(s.l1, 40, 290, 110);
        L.forEach((k, i) => tile(k, 40 + (i % 3) * (t + 24), 330 + Math.floor(i / 3) * (t + 14), t)); }],
     ['B', 'Logos en haut, chiffre dessous', (s, c) => { const H = TP('progCount'), L = loupeItems(s, c), t = 125;
        L.forEach((k, i) => tile(k, 40 + (i % 3) * (t + 22), 30 + Math.floor(i / 3) * (t + 16), t));
        ybox(OV(s, 'l0', H.auto.l0(s, c)), 40, 470, 125); txt(s.l1, 40, 590, 100); txt(OV(s, 'sem', H.auto.sem(s, c)), 40, 680, 58, { color: '#C9CED6' }); }],
     ['C', 'Titre sur une ligne, 2 × 2 géant (4 au plus)', (s, c) => { const H = TP('progCount'), L = loupeItems(s, c).slice(0, 4);
        ybox(OV(s, 'l0', H.auto.l0(s, c)) + ' ' + (s.l1 || ''), 40, 112, 74, { max: 780 }); L.forEach((k, i) => tile(k, 40 + (i % 2) * 292, 142 + Math.floor(i / 2) * 292, 272)); }],
     ['D', 'Titre géant + rangée', (s, c) => { const H = TP('progCount'), L = loupeItems(s, c), n = Math.max(1, L.length), t = Math.min(230, Math.floor((726 - 18 * (n - 1)) / n));
        ybox(OV(s, 'l0', H.auto.l0(s, c)), 40, 175, 150, { max: 740 }); txt(s.l1, 46, 345, 118, { max: 720 }); L.forEach((k, i) => tile(k, 40 + i * (t + 18), 405 + (230 - t) / 2, t)); }],
     ['E', 'Gros chiffre jaune', (s, c) => { const H = TP('progCount'), L = loupeItems(s, c), lab = OV(s, 'l0', H.auto.l0(s, c)), m = lab.match(/^\s*(\d+)\s*(.*)$/), X0 = 350;
        txt(m ? m[1] : String(L.length), 30, 560, 560, { color: Y, max: 300 }); ybox(m ? (m[2] || 'actions') : lab, X0, 165, 124, { max: 470 }); txt(s.l1, X0 + 4, 290, 108, { max: 440 });
        const big = L.length <= 4, t = big ? 180 : 132, g = big ? 18 : 14, cols = big ? 2 : 3; L.forEach((k, i) => tile(k, X0 + (i % cols) * (t + g), (big ? 316 : 330) + Math.floor(i / cols) * (t + g), t)); }]] }
];

// programme du « 🗓 Sommaire hebdo » choisi (vide = le plus récent) et ses entreprises
let finOpen = false;   // réglages fins du loup : repliés par défaut, l'état survit au redessin
const progOf = s => (typeof PROG === 'undefined' ? null : (s.prog && PROG.get(s.prog)) || PROG.list()[0] || null);
function progItems(s, c){ const pr = c.prog; if (!pr) return []; const w = pr.watch || [], p = pr.port || [];
  return (s.src === 'watch' ? w : s.src === 'port' ? p : w.concat(p)).slice(0, Math.min(6, +s.n || 6)); }
// logos de « X actions à la loupe » : les cases remplies, sinon le programme ; « Flouter » par position
function loupeItems(s, c){ const n = Math.min(6, +s.n || 6), m = (s.logos || []).filter(Boolean), L = m.length ? m.slice(0, n) : progItems(s, c), B = s.blur || [];
  return L.map((it, i) => B.includes(i) ? Object.assign({}, it, { hid: true }) : it); }
function progOps(c){ const p = (c.prog && c.prog.port) || [], m = p.filter(z => ['achat', 'vente', 'renfo', 'allege'].includes(z.tag)); return m.length ? m : p; }
// étiquette du programme (Achetée, Vendue…) en pastille sous un logo
function tagChip(tag, cx, Yy, size){ const tg = PROG.TAGS[tag || '']; if (!tg || !tg[1]) return; const s = up(tg[0]); x.font = `400 ${size}px ${AF}`;
  const w = x.measureText(s).width + size * 0.6, h = size * 1.15; rr(cx - w / 2, Yy, w, h, size * 0.18); x.fillStyle = tg[1]; x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke();
  x.fillStyle = tg[2]; x.textAlign = 'center'; x.fillText(s, cx, Yy + h * 0.8); x.textAlign = 'left'; }

// « Mes mouvements » : logos choisis, sinon ceux du programme (Vendue / Allégée → vente, Achetée / Renforcée → achat)
function moveLogos(s, c){ const p = (c.prog && c.prog.port) || [], f = tags => p.find(z => tags.includes(z.tag)) || null;
  return [(s.sell && s.sell[0]) || f(['vente', 'allege']), (s.buy && s.buy[0]) || f(['achat', 'renfo'])]; }
// chiffre en gros : vert / rouge s'il est signé, sinon encadré jaune
function bigFig(v, X, Yy, size, max){ return /^\s*[+−-]/.test(v) ? pct(v, X, Yy, size, { max }) : ybox(v, X, Yy, size, { max }); }
// logos de la miniature hebdo : ceux choisis, sinon les opérations de la semaine, sinon les 3 plus grosses lignes
function hebdoLogos(s, c){ if (s.logos && s.logos.length) return s.logos.slice(0, 6); const w = c.wolf; if (!w) return []; return (w.weekOps && w.weekOps.length ? w.weekOps : w.items.slice(0, 3)).slice(0, 6); }

/* ---------- préparation des données d'un modèle (avant dessin synchrone) ---------- */
async function prep(t, s){
  const ctx = {}, jobs = [img(wolfUrl(s.pose))];
  const items = [];
  t.f.forEach(([k, , ty]) => { if (ty === 'L' && Array.isArray(s[k])) items.push(...s[k]); });
  if (t.id === 'resultat' || t.id === 'portefeuille') items.push(K_('WOLF'));
  if (t.prog || t.progOpt){ const pr = progOf(s); ctx.prog = pr; if (t.prog && !(s.logos && s.logos.length) && (!pr || !((pr.watch || []).length + (pr.port || []).length))) ctx.err = 'Programme vide : compose-le dans l’onglet « 🗓 Sommaire hebdo » (watchlist + portefeuille).'; else if (pr) items.push(...(pr.watch || []), ...(pr.port || [])); }
  if ((t.need || []).includes(NEED.tier)){ ctx.tier = tierOf(s); ctx.tier.forEach(r => items.push(...r[1])); if (!s.tier && !ctx.tier.some(r => r[1].length)) ctx.err = 'Ta Tier list est vide : classe tes entreprises dans Screener > Tier List, elles apparaîtront ici.'; }
  await Promise.all(items.map(it => ensureLogo(it).catch(() => {})));
  items.forEach(it => { const u = logoUrl(it); if (u) jobs.push(img(u)); });
  if ((t.need || []).includes(NEED.hist)) t.f.forEach(([k, , ty]) => { if (ty === 'L' && s[k] && s[k][0] && s[k][0].sym) jobs.push(history(s[k][0].sym).catch(() => null)); });
  if ((t.need || []).includes(NEED.yield)) s.logos.forEach(it => { if (it.sym) jobs.push(snap(it.sym).then(v => { if (SNAP[it.sym]) SNAP[it.sym]._v = v; })); });
  if ((t.need || []).includes(NEED.wolf)) jobs.push(wolfFacts().then(v => { ctx.wolf = v; return Promise.all(v.items.concat(v.weekOps || []).map(it => img(tvLogo(it.logoid)))); }).catch(e => { ctx.err = e.message; }));
  if (t.poseOf) ['casque', 'casque_rouge'].forEach(k => jobs.push(img(wolfUrl(k))));
  if (t.ownBg) jobs.push(img(ACC_BG));
  await Promise.all(jobs);
  return ctx;
}
// Une miniature enregistrée redessinée en grand (1280×720) : short « Nouvelle vidéo » et envoi au téléphone (js/publier.js).
async function renderItemTo(cv, it){
  const t = T.find(z => z.id === it.tpl); if (!t) throw new Error('modèle inconnu');
  const st = Object.assign(newState(T.indexOf(t)), JSON.parse(JSON.stringify(it.state || {})));
  render(cv, t, st, await prep(t, st)); return cv;
}
const miniKey = (id, it) => 'mini_' + String(id).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) + '_' + String(Date.parse(it.updatedAt || it.createdAt || '') || 0).slice(-8);
async function miniFromPc(id, it){
  try {
    const sha = typeof publicDataSha === 'function' ? await publicDataSha() : null;
    const base = sha ? 'https://raw.githubusercontent.com/maxence-stats/wolf-analysis/' + sha + '/' : (window.WOLF_TEL ? WOLF_TEL.PUB : '');
    if (!base) return null;
    const im = await img(base + 'stk/' + miniKey(id, it) + '.jpg'); if (!im) return null;
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; cv.getContext('2d').drawImage(im, 0, 0, 1280, 720); return cv;
  } catch(e){ return null; }
}
function render(cv, t, st, ctx){ x = cv.getContext('2d'); x.setTransform(cv.width / 1280, 0, 0, cv.height / 720, 0, 0); x.filter = 'none';
  let ps = st; if (t.poseOf){ try { ps = Object.assign({}, st, { pose: t.poseOf(st, ctx || {}) || st.pose }); } catch(e){} } if (t.ownBg) t.ownBg(st); else bg(ps); try { t.v[st.vi][2](st, ctx || {}); } catch(e){ console.warn('Studio', e); } }

/* ======================= STOCKAGE (fichier studio.json) ======================= */
let D = null, serverOk = false, dirty = false, saving = false, saveTimer = null, conflict = false, saveErr = null, lastSaved = null, pendingDeleted = [];
// Textes du prompteur (js/tournage.js). Le PC les envoie CHIFFRÉS (studio.json -> tour, clé du coffre) ; ceux écrits ou modifiés
// sur le téléphone (`tel`) y restent. Modifié des deux côtés : la version du téléphone est gardée à part, jamais écrasée.
let tourErr = '';
async function telScripts(pub, loc){
  let pc = {}; tourErr = '';
  if (pub && pub.tour){ try { pc = (await WOLF_COFFRE.unlock(pub.tour)).scripts || {}; } catch(e){ tourErr = e.message || 'copie illisible'; } }
  else tourErr = 'aucun texte envoyé pour l’instant (écris-en un sur le PC, avec « 📱 Perso sur le téléphone » activé)';
  const out = Object.assign({}, pc);
  Object.entries(loc || {}).forEach(([id, s]) => { if (!s || !s.tel) return;
    if (pc[id] && pc[id].updatedAt !== s.base){ if (!s.del && (s.texte !== pc[id].texte || s.titre !== pc[id].titre)) out[id + '_tel'] = Object.assign({}, s, { titre: (s.titre || 'Sans titre') + ' (version du téléphone)' }); }
    else out[id] = s; });
  return out;
}
const telOnly = () => Object.fromEntries(Object.entries(D.scripts || {}).filter(([, s]) => s && s.tel));
async function load(){
  if (PHONE){   // miniatures et programmes : copie envoyée par le PC (lecture) ; réglages des shorts : ce téléphone
    let pub = null; try { pub = typeof wolfPublicCopy === 'function' ? await wolfPublicCopy('studio.json', 'at') : null; } catch(e){}
    let loc = {}; try { loc = JSON.parse(localStorage.getItem(TEL_KEY)) || {}; } catch(e){}
    D = { version: 1, revision: 0, items: (pub && pub.items) || {}, custom: [], fav: loc.fav || [], progs: (pub && pub.progs) || {}, progTrash: [], short: loc.short || {}, trash: [], scripts: await telScripts(pub, loc.scripts), prises: loc.prises || {}, suivi: loc.suivi || {} };
    serverOk = true; return;
  }
  try { const p = await fetch('/api/ia/ping', { cache: 'no-store' }); const j = await p.json(); serverOk = !!(j && j.ok && j.v >= 20); } catch(e){ serverOk = false; }
  if (!serverOk){ D = null; return; }
  try {
    const r = await fetch('/api/store/load?name=studio', { cache: 'no-store' }); const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'lecture impossible');
    D = j.data || { version: 1, revision: 0, items: {}, custom: [], short: {}, trash: [] };
    D.items = D.items || {}; D.custom = D.custom || []; D.fav = Array.isArray(D.fav) ? D.fav : []; D.progs = D.progs || {}; D.progTrash = D.progTrash || []; D.short = D.short || {}; D.trash = D.trash || [];
  } catch(e){ D = null; ui.err = e.message; }
}
function markDirty(){ if (!D) return; dirty = true; saveErr = null; status(); clearTimeout(saveTimer); saveTimer = setTimeout(save, 800); }
async function save(keepalive){
  if (!serverOk || !D || conflict || !dirty) return;
  if (PHONE){ try { localStorage.setItem(TEL_KEY, JSON.stringify({ short: D.short, fav: D.fav, scripts: telOnly(), prises: D.prises || {}, suivi: D.suivi || {} })); lastSaved = new Date(); saveErr = null; } catch(e){ saveErr = 'mémoire du téléphone pleine'; } dirty = false; status(); return; }
  if (saving){ clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); return; }
  saving = true; dirty = false; status();
  const deleted = pendingDeleted.slice();
  const body = JSON.stringify(Object.assign({}, D, { revision: (D.revision || 0) + 1, baseRevision: D.revision || 0, deleted, savedAt: new Date().toISOString() }));
  try {
    const r = await fetch('/api/store/save?name=studio', { method: 'POST', keepalive: !!keepalive && body.length < 60000, headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body });
    const j = await r.json().catch(() => ({}));
    if ((!r.ok || !j.ok) && window.wolfRescue && Date.now() - (window.__wolfRescued_studio || 0) > 60000){ window.__wolfRescued_studio = Date.now(); window.wolfRescue('studio', body); }
    if (r.status === 409){ conflict = true; dirty = true; throw new Error('Modifié depuis un autre onglet (ton travail est gardé dans le dossier secours).'); }
    if (!r.ok || !j.ok) throw new Error(j.error || 'enregistrement refusé');
    D.revision = j.revision; lastSaved = new Date(); pendingDeleted = pendingDeleted.filter(x2 => !deleted.includes(x2)); saveErr = null;
    window.dispatchEvent(new Event('wolf:saved'));   // js/publier.js : miniatures et programmes partent vers le téléphone (seulement s'ils ont changé)
  } catch(e){ saveErr = e.message || 'erreur'; dirty = true; if (!conflict){ clearTimeout(saveTimer); saveTimer = setTimeout(save, 4000); } }
  saving = false; status();
}
function status(){ window.dispatchEvent(new Event('wolf:studio-status'));   // js/tournage.js : « Script enregistré »
  const el = $('sdStatus'); if (!el) return;
  let t, c = '';
  if (PHONE && !saveErr){ t = '📱 Téléphone : réglages des shorts gardés sur ce téléphone · miniatures et programmes reçus du PC'; }
  else if (!serverOk){ t = '⚠ Serveur local absent : lance l’appli avec le raccourci « Wolf Analysis » (rien ne peut être enregistré)'; c = 'err'; }
  else if (conflict){ t = '⚠ Modifié dans un autre onglet'; c = 'err'; }
  else if (saveErr){ t = '⚠ Non enregistré : ' + saveErr + ' (nouvel essai…)'; c = 'err'; }
  else if (saving || dirty){ t = '… enregistrement'; c = 'wait'; }
  else t = lastSaved ? '💾 Enregistré à ' + lastSaved.toLocaleTimeString('fr-FR') : '💾 Tout est enregistré';
  el.textContent = t; el.className = 'sd-status ' + c; }
window.addEventListener('beforeunload', e => { if (dirty && D && !conflict){ save(true); e.preventDefault(); e.returnValue = ''; } });

/* ======================= INTERFACE ======================= */
const ui = { tab: 'thumb', cur: 0, st: null, itemId: null, wolfTab: 'fav', bankQ: '', sugg: {}, err: null, busy: false };
const newState = i => Object.assign({ pose: T[i].pose, vi: 0, wz: '', wy: '', wx: '', flt: '' }, JSON.parse(JSON.stringify(T[i].d)));
let drawSeq = 0;
async function draw(){
  const t = T[ui.cur], s = ui.st, cv = $('sdBig'); if (!cv || !t) return;
  const seq = ++drawSeq; cv.classList.add('busy');
  let ctx = {};
  try { ctx = await prep(t, s); } catch(e){ ctx = { err: e.message }; }
  if (seq !== drawSeq) return;
  render(cv, t, s, ctx); cv.classList.remove('busy');
  ['sdFeedD', 'sdFeedM'].forEach(id => { const c = $(id); if (!c) return; const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.clearRect(0, 0, c.width, c.height); cx.drawImage(cv, 0, 0, c.width, c.height); badge(c, cx); });
  if ($('sdZone') && $('sdZone').checked){ const z = cv.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.save(); z.setLineDash([12, 8]); z.strokeStyle = '#FF3B3B'; z.lineWidth = 4; z.strokeRect(1090, 630, 180, 80); z.fillStyle = 'rgba(255,59,59,.18)'; z.fillRect(1090, 630, 180, 80); z.restore(); }
  const warn = $('sdWarn'); if (warn) warn.textContent = ctx.err ? '⚠ ' + ctx.err : '';
  if (t.auto) Object.keys(t.auto).forEach(k => { const el = $('sdf_' + k); if (el){ try { el.placeholder = 'Auto : ' + t.auto[k](s, ctx); } catch(e){} } });
}
function badge(c, cx){ const w = c.width, h = c.height, k = w / 360, bw = 38 * k, bh = 17 * k; cx.fillStyle = 'rgba(0,0,0,.85)'; cx.beginPath(); cx.rect(w - bw - 5 * k, h - bh - 5 * k, bw, bh); cx.fill(); cx.fillStyle = '#fff'; cx.font = `600 ${11 * k}px ${BF}`; cx.textAlign = 'center'; cx.fillText('18:35', w - bw / 2 - 5 * k, h - 9 * k); cx.textAlign = 'left'; }

function shell(){
  const el = $(PAGE_ID); if (!el) return;
  el.innerHTML = `<div class="sd-wrap">
    <div class="sd-head"><h2>🎬 Wolf Studio</h2>
      <div class="sd-tabs" role="tablist"><button type="button" data-sd-tab="thumb" class="${ui.tab === 'thumb' ? 'on' : ''}">🖼 Miniatures</button><button type="button" data-sd-tab="short" class="${ui.tab === 'short' ? 'on' : ''}">📱 Shorts</button><button type="button" data-sd-tab="tour" class="${ui.tab === 'tour' ? 'on' : ''}">🎥 Tournage</button><button type="button" data-sd-tab="prog" class="${ui.tab === 'prog' ? 'on' : ''}">🗓 Sommaire hebdo</button><button type="button" data-sd-tab="hebdo" class="${ui.tab === 'hebdo' ? 'on' : ''}">🎥 Analyse hebdo</button><button type="button" data-sd-tab="parc" class="${ui.tab === 'parc' ? 'on' : ''}">🎞 Parcours vidéo</button></div>
      <span id="sdStatus" class="sd-status"></span></div>
    <div id="sdBody"></div></div>`;
  status();
  ui.tab === 'thumb' ? thumbView() : ui.tab === 'prog' ? PROG.view() : ui.tab === 'hebdo' ? (window.HEBDO_UI ? HEBDO_UI.view($('sdBody')) : null) : ui.tab === 'parc' ? PARC.view() : ui.tab === 'tour' ? (window.TOURNAGE_UI ? TOURNAGE_UI.view($('sdBody')) : null) : SHORT.view();
}

/* ---------- Miniatures ---------- */
function thumbView(){
  const b = $('sdBody'); if (!b) return;
  if (!ui.st) ui.st = newState(ui.cur);
  b.innerHTML = `<div class="sd-editor">
    <div class="sd-left">
      <canvas id="sdBig" width="1280" height="720" aria-label="Aperçu de la miniature"></canvas>
      <p id="sdWarn" class="sd-warn"></p>
      <div class="sd-under">
        <div class="sd-feed"><canvas id="sdFeedD" width="360" height="202"></canvas><span><b>Fil YouTube, ordinateur</b></span></div>
        <div class="sd-feed"><canvas id="sdFeedM" width="168" height="94"></canvas><span><b>Suggestions, téléphone</b></span></div>
        <div class="sd-actions">
          <label class="sd-tog"><input type="checkbox" id="sdZone"> Zone de la durée</label>
          <label class="sd-f sd-title">Nom dans ta bibliothèque<input id="sdItemTitle" value="${esc(ui.itemId && D && D.items[ui.itemId] ? D.items[ui.itemId].title : '')}" placeholder="Ex. Analyse hebdo 46"></label>
          ${window.PLANNING && !PHONE ? `<label class="sd-f">Date de publication (facultatif)<input type="date" id="sdItemDate" value="${esc(ui.itemId ? PLANNING.dateMini(ui.itemId) : ui.datePub || '')}"></label><p id="sdPlan" class="sd-sub" role="status">${esc(ui.plan || '')}</p>` : ''}
          <div class="sd-btns"><button type="button" class="sd-main" data-sd-act="save">💾 ${ui.itemId ? 'Mettre à jour' : 'Enregistrer'}</button>${ui.itemId ? '<button type="button" data-sd-act="saveas">＋ Enregistrer une copie</button>' : ''}<button type="button" data-sd-act="png">⬇ Télécharger le PNG</button>${ui.itemId ? '<button type="button" data-sd-act="parc">🎞 Parcours vidéo</button>' : ''}</div>
        </div>
      </div>
    </div>
    <div class="sd-panel" id="sdPanel"></div>
   </div>
   <div class="sd-gal" id="sdGal"><h3>Tous les modèles <small>clique sur un modèle pour l'ouvrir</small></h3>
    <div class="sd-tplgrid">${T.map((t, i) => [t, i]).sort((a, b) => { const r = t => t.id === 'hebdoW' ? 0 : (t.prog || t.progOpt) ? 1 : 2; return r(a[0]) - r(b[0]) || a[1] - b[1]; }).map(([t, i]) => `<button type="button" data-sd-tpl="${i}" class="${i === ui.cur ? 'on' : ''}"><canvas data-sd-th="${i}" width="320" height="180"></canvas><b>${esc(t.name)}</b><small>${esc(t.vid)} · ${t.v.length} mise${t.v.length > 1 ? 's' : ''} en page</small></button>`).join('')}</div></div>
   <div class="sd-lib"><h3>Ma bibliothèque de miniatures</h3><div id="sdLib"></div></div>`;
  panel(); lib(); draw(); galThumbs();
}
// Aperçus de la galerie : chaque modèle dessiné une fois (réglages par défaut), gardé en mémoire.
const THUMBS = {}; let galRun = 0;
async function galThumbs(){
  const run = ++galRun;
  const put = i => { const c = document.querySelector(`[data-sd-th="${i}"]`); if (c && THUMBS[i]) c.getContext('2d').drawImage(THUMBS[i], 0, 0, 320, 180); };
  T.forEach((t, i) => put(i));
  for (let i = 0; i < T.length; i++){
    if (THUMBS[i]) continue;
    const st = newState(i); let ctx = {};
    try { ctx = await prep(T[i], st); } catch(e){}
    if (run !== galRun) return;
    const big = document.createElement('canvas'); big.width = 1280; big.height = 720; render(big, T[i], st, ctx);
    const sm = document.createElement('canvas'); sm.width = 320; sm.height = 180; const sx = sm.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(big, 0, 0, 320, 180);
    THUMBS[i] = sm; put(i);
  }
}
const hidBtn = (t, k, it, i) => t.f.some(f => f[2] === 'blur') || !it || it.k ? '' : `<button type="button" class="sd-hid ${it.hid ? 'on' : ''}" data-sd-hid="${k}|${i}" aria-pressed="${it.hid ? 'true' : 'false'}" title="Flouter ce logo (flou + « ? »)">${it.hid ? 'Flouté' : 'Flouter'}</button>`;
function fieldHtml(t, s, [k, l, ty, n, o]){
  if (ty === 'tier') return tierEditorHtml(s, l);
  if (ty === 'blur'){ const B = s[k] || [], c = 6, M = (s.logos || []).filter(Boolean);
    return `<div class="sd-grp"><span>${esc(l)} · clique les logos à cacher</span><div class="sd-vars">${Array.from({ length: c }, (_, i) => `<button type="button" data-sd-blur="${k}|${i}" class="${B.includes(i) ? 'on' : ''}" aria-pressed="${B.includes(i) ? 'true' : 'false'}">${i + 1}${M[i] ? ' · ' + esc(nameOf(M[i])) : ''}${B.includes(i) ? ' · flouté' : ''}</button>`).join('')}</div></div>`; }
  if (ty === 'prog'){ const L = typeof PROG !== 'undefined' ? PROG.list() : [], lab = q => (q.sem || q.titre || 'Programme') + ' · ' + ((q.watch || []).length + (q.port || []).length) + ' entreprises';
    return `<label class="sd-f">${esc(l)} (onglet « 🗓 Sommaire hebdo »)<select id="sdf_${k}" data-sd-k="${k}"><option value="">Le plus récent${L[0] ? ' (' + esc(lab(L[0])) + ')' : ' (aucun)'}</option>${L.map(q => `<option value="${esc(q.id)}" ${s[k] === q.id ? 'selected' : ''}>${esc(lab(q))}</option>`).join('')}</select></label>`; }
  if (ty === 'L' && o && o.slots){ const list = s[k] || [], L = typeof PROG !== 'undefined' ? PROG.list() : [];
    return `<div class="sd-grp"><span>${esc(l)} · ${n} au plus</span>
      <div class="sd-slots">${Array.from({ length: n }, (_, i) => { const it = list[i];
        return it ? `<div class="sd-slot full"><em>${i + 1}</em><span class="sd-chip">${logoUrl(it) ? `<img src="${esc(logoUrl(it))}" alt="">` : '<i>' + esc(up(nameOf(it)).slice(0, 1)) + '</i>'}<input class="sd-cname" data-sd-cname="${k}|${i}" value="${esc(nameOf(it))}" size="${Math.max(6, Math.min(22, nameOf(it).length + 1))}" title="Nom affiché (modifiable) : ${esc(it.name || nameOf(it))}" aria-label="Nom affiché"><button type="button" data-sd-mv="${k}|${i}|-1" aria-label="Avancer">‹</button><button type="button" data-sd-mv="${k}|${i}|1" aria-label="Reculer">›</button>${hidBtn(t, k, it, i)}<button type="button" data-sd-rm="${k}|${i}" aria-label="Retirer">✕</button></span></div>`
          : `<div class="sd-slot"><em>${i + 1}</em><input class="sd-search" data-sd-q="${k}" data-sd-slot="${i}" placeholder="Entreprise ${i + 1} : chercher (TradingView)…" autocomplete="off"><div class="sd-sugg" id="sdSugg_${k}_${i}"></div></div>`; }).join('')}</div>
      ${o.fromProg ? `<div class="sd-fromprog"><select id="sdProgPick_${k}">${L.map(q => `<option value="${esc(q.id)}">${esc((q.sem || q.titre || 'Programme') + ' · ' + ((q.watch || []).length + (q.port || []).length) + ' entreprises')}</option>`).join('') || '<option value="">Aucun programme</option>'}</select><select id="sdProgSrc_${k}"><option value="all">Watchlist + portefeuille</option><option value="port">Portefeuille</option><option value="watch">Watchlist</option></select><button type="button" data-sd-fromprog="${k}" ${L.length ? '' : 'disabled'}>⇩ Remplir avec le Sommaire hebdo</button></div>` : ''}
      ${list.length ? `<button type="button" class="sd-clear" data-sd-clear="${k}">Vider les cases</button>` : ''}</div>`; }
  if (ty === 't' || ty === 'y') return `<label class="sd-f">${ty === 'y' ? '<span><i class="sd-y"></i>' + esc(l) + '</span>' : esc(l)}<input id="sdf_${k}" data-sd-k="${k}" value="${esc(s[k])}"></label>`;
  if (ty === 'ov') return `<label class="sd-f">${esc(l)} · calculé, modifiable<input id="sdf_${k}" data-sd-k="${k}" value="${esc(s[k])}" placeholder="Auto : …"></label>`;
  if (ty === 'sel') return `<label class="sd-f">${esc(l)}<select id="sdf_${k}" data-sd-k="${k}">${n.map(o => { const [v, lab] = Array.isArray(o) ? o : [o, o + ' an' + (o > 1 ? 's' : '')]; return `<option value="${esc(v)}" ${String(s[k]) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select></label>`;
  const list = s[k] || [];
  return `<div class="sd-grp"><span>${esc(l)}${n > 1 ? ' · ' + n + ' au plus' : ''}</span>
    <div class="sd-chips">${list.map((it, i) => `<span class="sd-chip">${logoUrl(it) ? `<img src="${esc(logoUrl(it))}" alt="">` : '<i>' + esc(up(nameOf(it)).slice(0, 1)) + '</i>'}<input class="sd-cname" data-sd-cname="${k}|${i}" value="${esc(nameOf(it))}" size="${Math.max(6, Math.min(22, nameOf(it).length + 1))}" title="Nom affiché (modifiable) : ${esc(it.name || nameOf(it))}" aria-label="Nom affiché">${n > 1 ? `<button type="button" data-sd-mv="${k}|${i}|-1" aria-label="Avancer">‹</button><button type="button" data-sd-mv="${k}|${i}|1" aria-label="Reculer">›</button>` : ''}${hidBtn(t, k, it, i)}<button type="button" data-sd-rm="${k}|${i}" aria-label="Retirer">✕</button></span>`).join('')}</div>
    <input class="sd-search" data-sd-q="${k}" placeholder="Chercher une entreprise ou un ETF (TradingView)…" autocomplete="off">
    <div class="sd-sugg" id="sdSugg_${k}"></div>
    <div class="sd-presets">${['chatgpt', 'claude', 'gemini', 'grok', 'EUR'].map(p => `<button type="button" data-sd-pre="${k}|${p}">${esc(SPECIAL[p][0])}</button>`).join('')}</div></div>`;
}
function panel(){
  const p = $('sdPanel'); if (!p) return; const t = T[ui.cur], s = ui.st;
  const fav = Object.keys(POSES);
  p.innerHTML = `<div class="sd-phead"><h3>${esc(t.name)}</h3><button type="button" class="sd-chg" data-sd-act="gal">▦ Changer de modèle</button></div><p class="sd-sub">Vidéos : ${esc(t.vid)}${t.note ? ' · ' + esc(t.note) : ''}</p>
   <div class="sd-grp"><span>Mise en page</span><div class="sd-vars">${t.v.map((v, i) => `<button type="button" data-sd-v="${i}" class="${s.vi === i ? 'on' : ''}">${v[0]} · ${esc(v[1])}</button>`).join('')}</div></div>
   ${t.f.map(f => fieldHtml(t, s, f)).join('')}
   ${t.ownBg ? '' : `<div class="sd-grp"><span>Loup</span>
    <div class="sd-wtabs"><button type="button" data-sd-wt="fav" class="${ui.wolfTab === 'fav' ? 'on' : ''}">Mes poses${D && D.fav.length ? ' · ★ ' + D.fav.length : ''}</button><button type="button" data-sd-wt="bank" class="${ui.wolfTab === 'bank' ? 'on' : ''}">Toute la banque</button><button type="button" data-sd-wt="mine" class="${ui.wolfTab === 'mine' ? 'on' : ''}">Mes images</button></div>
    ${ui.wolfTab === 'bank' ? '<input class="sd-search" id="sdBankQ" placeholder="Filtrer (nom de fichier ou dossier : panique, emoji, vertical…)" value="' + esc(ui.bankQ) + '"><p class="sd-sub" id="sdBankN"></p>' : ''}
    ${ui.wolfTab === 'mine' ? '<label class="sd-upl">＋ Ajouter une image (fichier, ou Ctrl+V ici)<input type="file" id="sdUpload" accept="image/png,image/jpeg,image/webp" hidden></label>' : ''}
    <div class="sd-poses" id="sdPoses">${ui.wolfTab === 'fav' ? ((D && D.fav.length ? '<p class="sd-sub sd-full">★ Mes favoris</p>' + D.fav.map(r => poseBtn(r, String(r).split('/').pop())).join('') + '<p class="sd-sub sd-full">Poses de base</p>' : '') + fav.map(k => poseBtn(k, k.replace('_', ' '), false)).join('')) : ui.wolfTab === 'mine' ? (D && D.custom.length ? D.custom.map(c => poseBtn('media:' + c.f, c.name || 'image')).join('') : '<p class="sd-sub">Aucune image ajoutée.</p>') : '<p class="sd-sub">Chargement…</p>'}</div>
    <details class="sd-fin" ${finOpen ? 'open' : ''}><summary>Réglages fins du loup : taille, position, couleur</summary>
    <label class="sd-f">Taille du loup<select data-sd-k="wz">${[['', 'Normale'], ['.92', '92 %'], ['.86', '86 %'], ['.8', '80 %']].map(([v, l]) => `<option value="${v}" ${String(s.wz) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="sd-f">Loup vers la droite<select data-sd-k="wx">${[['', 'Non (bord droit de l’image)'], ['40', 'Un peu'], ['80', 'Plus'], ['130', 'Beaucoup'], ['190', 'Au maximum']].map(([v, l]) => `<option value="${v}" ${String(s.wx || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="sd-f">Filtre de couleur (fond translucide)<select data-sd-k="flt">${[['', 'Aucun'], ['r', 'Rouge léger'], ['R', 'Rouge fort'], ['v', 'Vert léger'], ['V', 'Vert fort']].map(([v, l]) => `<option value="${v}" ${String(s.flt || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="sd-f">Position du loup (si l’image est plus haute que la miniature)<select data-sd-k="wy">${[['', 'Haut de l’image (tête entière)'], ['.25', 'Un peu plus bas'], ['.5', 'Centré'], ['1', 'Bas de l’image']].map(([v, l]) => `<option value="${v}" ${String(s.wy == null ? '' : s.wy) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></details>
   </div>`}`;
  if (ui.wolfTab === 'bank') bankGrid();
}
// Favoris de la banque : chemins gardés dans studio.json (D.fav), affichés dans « Mes poses ».
const isFav = ref => !!(D && D.fav && D.fav.includes(ref));
const poseBtn = (ref, label, star = true) => `<span class="sd-pw"><button type="button" data-sd-pose="${esc(ref)}" class="${ui.st.pose === ref ? 'on' : ''}" title="${esc(label)}"><img loading="lazy" src="${esc(wolfUrl(ref, true))}" alt="${esc(label)}"></button>${star && D ? `<button type="button" class="sd-star ${isFav(ref) ? 'on' : ''}" data-sd-fav="${esc(ref)}" title="${isFav(ref) ? 'Retirer des favoris' : 'Ajouter aux favoris'}" aria-label="${isFav(ref) ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${isFav(ref) ? '★' : '☆'}</button>` : ''}</span>`;
async function bankGrid(){
  const box = $('sdPoses'); if (!box) return; const list = await loadBank(); const q = ui.bankQ.trim().toLowerCase();
  const f = list.filter(n => !q || n.toLowerCase().includes(q)).slice(0, 240);
  if (!box.isConnected) return;
  const nEl = $('sdBankN'); if (nEl) nEl.textContent = list.length + ' images (banque d’images + visuels ChatGPT, dont les loups détourés)' + (q ? ' · ' + f.length + ' trouvées' : '');
  box.innerHTML = f.length ? f.map(n => poseBtn(n, n.split('/').pop())).join('') + (list.length > f.length && !q ? '<p class="sd-sub">240 premières images ; filtre par nom pour les autres.</p>' : '') : '<p class="sd-sub">Aucune image (la banque est lue dans « Bureau\\Wolf Academy\\IMAGE DE MARQUE ET TAMPLATE\\BANQUE DIMAGES »).</p>';
}
function lib(){
  const el = $('sdLib'); if (!el) return;
  if (!D){ el.innerHTML = '<p class="sd-sub">' + (serverOk ? 'Chargement…' : 'Bibliothèque indisponible sans le serveur local.') + '</p>'; return; }
  const items = Object.entries(D.items).sort((a, b) => (b[1].updatedAt || '').localeCompare(a[1].updatedAt || ''));
  el.innerHTML = (items.length ? `<div class="sd-libgrid">${items.map(([id, it]) => `<div class="sd-libit ${id === ui.itemId ? 'on' : ''}"><button type="button" data-sd-open="${id}"><img src="${esc(it.preview || '')}" alt=""><b>${esc(it.title || T.find(t => t.id === it.tpl)?.name || 'Miniature')}</b><span>${new Date(it.updatedAt || Date.now()).toLocaleDateString('fr-FR')} · ${esc(T.find(t => t.id === it.tpl)?.name || '')}</span></button><button type="button" class="sd-del" data-sd-del="${id}" aria-label="Mettre à la corbeille">🗑</button></div>`).join('')}</div>` : '<p class="sd-sub">Aucune miniature enregistrée. « 💾 Enregistrer » garde le modèle, les textes, le loup et les logos.</p>')
    + (D.trash.length ? `<details class="sd-trash"><summary>Corbeille (${D.trash.length})</summary>${D.trash.slice().reverse().map((it, i) => `<div><span>${esc(it.title || 'Miniature')} · supprimée le ${new Date(it.deletedAt).toLocaleDateString('fr-FR')}</span><button type="button" data-sd-restore="${D.trash.length - 1 - i}">↶ Restaurer</button></div>`).join('')}</details>` : '');
}
function previewJpeg(){ const c = document.createElement('canvas'); c.width = 320; c.height = 180; c.getContext('2d').drawImage($('sdBig'), 0, 0, 320, 180); try { return c.toDataURL('image/jpeg', 0.72); } catch(e){ return ''; } }
function saveItem(asNew){
  if (!D){ alertMsg('Enregistrement impossible : serveur local absent.'); return; }
  const id = (!asNew && ui.itemId) || ('m' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  const prev = D.items[id] || {};
  D.items[id] = { tpl: T[ui.cur].id, state: JSON.parse(JSON.stringify(ui.st)), title: ($('sdItemTitle') && $('sdItemTitle').value.trim()) || prev.title || T[ui.cur].name, preview: previewJpeg(), createdAt: prev.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
  const dt = $('sdItemDate'); ui.datePub = ''; ui.plan = dt && window.PLANNING ? PLANNING.lierMini(id, D.items[id].title, dt.value) : '';
  ui.itemId = id; markDirty(); thumbView(); ui.plan = '';
}
function alertMsg(m){ const w = $('sdWarn'); if (w) w.textContent = '⚠ ' + m; }
function downloadPng(){
  const cv = $('sdBig'); const name = (($('sdItemTitle') && $('sdItemTitle').value.trim()) || T[ui.cur].name).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'miniature';
  try { cv.toBlob(b => { if (!b){ alertMsg('Export impossible.'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, 'image/png'); }
  catch(e){ alertMsg('Export impossible : une image n\'autorise pas la copie (' + e.message + ').'); }
}
async function uploadImage(file){
  if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)){ alertMsg('Formats acceptés : PNG, JPEG, WebP.'); return; }
  if (!D){ alertMsg('Serveur local absent : image non enregistrée.'); return; }
  try { const r = await fetch('/api/atelier/media', { method: 'POST', headers: { 'Content-Type': file.type, 'X-Wolf-IA': '1' }, body: file }); const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'refusé');
    D.custom.push({ f: j.file, name: (file.name || 'image collée').slice(0, 80), at: new Date().toISOString() }); markDirty();
    ui.st.pose = 'media:' + j.file; panel(); draw();
  } catch(e){ alertMsg('Image non enregistrée : ' + e.message); }
}
let suggTimer = null;
async function search(k, q, slot){
  const bk = slot != null && slot !== '' ? k + '_' + slot : k; k = bk;
  const box = $('sdSugg_' + bk); if (!box) return;
  if (q.trim().length < 2){ box.innerHTML = ''; return; }
  try { ui.sugg[k] = await tvSearch(q); }
  catch(e){ ui.sugg[k] = []; }
  box.innerHTML = ui.sugg[k].length ? ui.sugg[k].map((r, i) => `<button type="button" data-sd-pick="${k}|${i}">${r.logoid ? `<img src="${esc(tvLogo(r.logoid))}" alt="">` : '<i></i>'}<b>${esc(r.name)}</b><span>${esc(r.symbol)}</span></button>`).join('') : '<p class="sd-sub">Aucun résultat (serveur local ?).</p>';
}
function addItem(k, it){ const t = T[ui.cur], f = t.f.find(z => z[0] === k), n = f ? f[3] : 1, arr = ui.st[k] = ui.st[k] || [];
  if (n === 1) ui.st[k] = [it]; else { if (arr.some(a => (a.sym && a.sym === it.sym) || (a.k && a.k === it.k))) return; if (arr.length >= n) arr.pop(); arr.push(it); }
  panel(); draw(); }

/* ---------- événements ---------- */
document.addEventListener('click', e => {
  const page = $(PAGE_ID); if (!page || !page.contains(e.target)) return;
  const b = e.target.closest('button'); if (!b) return; const ds = b.dataset;
  if (ds.sdTab){ if (ui.tab === 'short' && ds.sdTab !== 'short') SHORT.stop(); ui.tab = ds.sdTab; shell(); return; }
  if (PROG.click(b)) return;
  if (PARC.click(b)) return;
  if (ds.sdTpl != null){ ui.cur = +ds.sdTpl; ui.st = newState(ui.cur); ui.itemId = null; thumbView(); const top = $('sdBody'); if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (ds.sdV != null){ ui.st.vi = +ds.sdV; panel(); draw(); return; }
  if (ds.sdWt){ ui.wolfTab = ds.sdWt; if (ds.sdWt === 'bank') bankAt = 0; panel(); return; }
  if (ds.sdFav != null){ if (!D){ alertMsg('Favoris indisponibles sans le serveur local.'); return; } const r = ds.sdFav, i = D.fav.indexOf(r); if (i >= 0) D.fav.splice(i, 1); else D.fav.push(r); markDirty();
    const on = D.fav.includes(r); b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; b.title = on ? 'Retirer des favoris' : 'Ajouter aux favoris';
    const wt = page.querySelector('[data-sd-wt="fav"]'); if (wt) wt.textContent = 'Mes poses' + (D.fav.length ? ' · ★ ' + D.fav.length : ''); if (ui.wolfTab === 'fav') panel(); return; }
  if (ds.sdPose){ ui.st.pose = ds.sdPose; page.querySelectorAll('[data-sd-pose]').forEach(z => z.classList.toggle('on', z === b)); draw(); return; }
  if (ds.sdHid){ const [k, i] = ds.sdHid.split('|'), it = (ui.st[k] || [])[+i]; if (it){ if (it.hid) delete it.hid; else it.hid = true; } panel(); draw(); return; }
  if (ds.sdBlur){ const [k, i] = ds.sdBlur.split('|'), a = Array.isArray(ui.st[k]) ? ui.st[k] : (ui.st[k] = []), j = a.indexOf(+i); if (j >= 0) a.splice(j, 1); else a.push(+i); panel(); draw(); return; }
  if (ds.sdRm){ const [k, i] = ds.sdRm.split('|'); ui.st[k].splice(+i, 1); panel(); draw(); return; }
  if (ds.sdMv){ const [k, i, d] = ds.sdMv.split('|'), a = ui.st[k], j = +i + +d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; panel(); draw(); return; }
  if (ds.sdPre){ const [k, p] = ds.sdPre.split('|'); addItem(k, K_(p)); return; }
  if (ds.sdTr){ tierAct(ds.sdTr); panel(); draw(); return; }
  if (ds.sdPick && ds.sdPick.startsWith('tierrow_')){ const [bk, i] = ds.sdPick.split('|'), r = (ui.sugg[bk] || [])[+i]; if (r){ tierPick(bk.slice(8), S_(r.symbol, tierClean(r.name), r.logoid)); panel(); draw(); } return; }
  if (ds.sdPick){ const [bk, i] = ds.sdPick.split('|'), r = (ui.sugg[bk] || [])[+i], k = bk.replace(/_\d+$/, ''); if (r) addItem(k, S_(r.symbol, r.name, r.logoid)); return; }
  if (ds.sdClear){ ui.st[ds.sdClear] = []; panel(); draw(); return; }
  if (ds.sdFromprog){ const k = ds.sdFromprog, f = T[ui.cur].f.find(z => z[0] === k), n = f ? f[3] : 6, pr = PROG.get(($('sdProgPick_' + k) || {}).value || ''), src = ($('sdProgSrc_' + k) || {}).value || 'all';
    if (!pr){ alertMsg('Aucun programme : compose-le dans l’onglet « 🗓 Sommaire hebdo ».'); return; }
    const w = pr.watch || [], p = pr.port || [], L = (src === 'watch' ? w : src === 'port' ? p : w.concat(p)).filter(z => z && z.sym).slice(0, n);
    if (!L.length){ alertMsg('Ce programme n’a pas d’entreprise dans cette partie.'); return; }
    ui.st[k] = L.map(z => S_(z.sym, z.name, z.logoid)); panel(); draw(); return; }
  if (ds.sdAct === 'save'){ saveItem(false); return; }
  if (ds.sdAct === 'saveas'){ saveItem(true); return; }
  if (ds.sdAct === 'png'){ downloadPng(); return; }
  if (ds.sdAct === 'parc'){ PARC_OPEN(ui.itemId); return; }
  if (ds.sdAct === 'gal'){ const g = $('sdGal'); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (ds.sdOpen){ const it = D.items[ds.sdOpen]; const i = T.findIndex(t => t.id === it.tpl); if (i < 0) return; ui.cur = i; ui.st = Object.assign(newState(i), JSON.parse(JSON.stringify(it.state))); ui.itemId = ds.sdOpen; thumbView(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (ds.sdDel){ if (b.dataset.armed !== '1'){ b.dataset.armed = '1'; b.textContent = 'Sûr ?'; setTimeout(() => { if (b.isConnected){ b.dataset.armed = ''; b.textContent = '🗑'; } }, 3000); return; }
    const it = D.items[ds.sdDel]; D.trash.push(Object.assign({ id: ds.sdDel, deletedAt: new Date().toISOString() }, it)); delete D.items[ds.sdDel]; pendingDeleted.push(ds.sdDel); if (ui.itemId === ds.sdDel) ui.itemId = null; markDirty(); lib(); return; }
  if (ds.sdRestore != null){ const it = D.trash.splice(+ds.sdRestore, 1)[0]; if (!it) return; const id = it.id || ('m' + Date.now().toString(36)); delete it.id; delete it.deletedAt; D.items[id] = it; pendingDeleted = pendingDeleted.filter(z => z !== id); markDirty(); lib(); return; }
  if (SHORT.click(b)) return;
});
document.addEventListener('input', e => {
  const page = $(PAGE_ID); if (!page || !page.contains(e.target)) return;
  if (PROG.input(e)) return;
  if (PARC.input(e)) return;
  if (e.target.dataset.sdCname){ const [ck, ci] = e.target.dataset.sdCname.split('|'), it = (ui.st[ck] || [])[+ci]; if (it){ const v = e.target.value.trim(); if (v && v !== (it.name || '')) it.alias = v; else delete it.alias; } draw(); return; }
  const k = e.target.dataset.sdK;
  if (k){ const v = e.target.value; ui.st[k] = e.target.tagName === 'SELECT' && v !== '' && !isNaN(+v) ? +v : v; draw(); return; }
  if (e.target.dataset.sdQ){ const kk = e.target.dataset.sdQ, sl = e.target.dataset.sdSlot, q = e.target.value; clearTimeout(suggTimer); suggTimer = setTimeout(() => search(kk, q, sl), 250); return; }
  if (e.target.id === 'sdBankQ'){ ui.bankQ = e.target.value; clearTimeout(suggTimer); suggTimer = setTimeout(bankGrid, 200); return; }
  if (e.target.id === 'sdZone'){ draw(); return; }
  SHORT.input(e);
});
document.addEventListener('change', e => { const pg = $(PAGE_ID); if (pg && pg.contains(e.target) && PROG.change(e)) return; if (e.target.id === 'sdUpload' && e.target.files[0]) uploadImage(e.target.files[0]); if (e.target.id === 'sdZone') draw(); SHORT.change && SHORT.change(e); });
document.addEventListener('paste', e => { const page = $(PAGE_ID); if (!page || !page.classList.contains('active') || ui.tab !== 'thumb' || ui.wolfTab !== 'mine') return;
  const f = [...(e.clipboardData && e.clipboardData.files || [])].find(z => /^image\//.test(z.type)); if (f){ e.preventDefault(); uploadImage(f); } });

/* ======================= SHORT « WOLF PORTFOLIO DE LA SEMAINE » ======================= */
const SHORT = (() => {
  const THEMES = {
    beige: { bg: '#F3ECDF', card: '#E8DDC9', ink: '#1C1813', ink2: '#3B3228', dim: '#7A6E5E', track: '#DACCB3', hlBg: '#F2B33D', hlInk: '#111111', sig: 'rgba(28,24,19,.62)', gold: '#C98516', green: '#1B9660', red: '#CF3E48', cam1: '#3A3128', cam2: '#1C1813', line2: '#3B3228', line3: '#4A86C5' },
    nuit: { bg: '#111315', card: '#1C2026', ink: '#F4F5F7', ink2: '#D3D7DD', dim: '#9AA1AB', track: '#2A2F36', hlBg: '#F2B33D', hlInk: '#111111', sig: 'rgba(242,243,245,.7)', gold: '#F2B33D', green: '#3DDC97', red: '#FF5C64', cam1: '#2A3038', cam2: '#16191D', line2: '#C9CED6', line3: '#4A9FE0' },
    or: { bg: '#F2B33D', card: 'rgba(18,19,22,.10)', ink: '#121316', ink2: '#2B2414', dim: '#5E4A1E', track: 'rgba(18,19,22,.18)', hlBg: '#FFFFFF', hlInk: '#111111', sig: 'rgba(18,19,22,.7)', gold: '#121316', green: '#0B6B42', red: '#A3202A', cam1: '#3A2C10', cam2: '#121316', line2: '#2B2414', line3: '#1F4E8C' }
  };

  /* --- stickers : loups détourés de « BANQUE VISUELS CHATGPT » (servis par le serveur avec leur transparence) --- */
  const SX = 'VISUELS/01 LOUP PERSONNAGE/EXPRESSIONS MINIATURES/9_expressions_loup_png/loup_expression_', SE = 'VISUELS/04 DISCORD/EMOJIS/emojis_loup_discord_complet_22/haute_resolution_512/loup_', SE2 = 'VISUELS/04 DISCORD/EMOJIS/emojis_loup_discord/haute_resolution_512/loup_';
  const STK = { surpris: ['Surpris', SX + '01_surpris.png'], reflexion: ['Réfléchit', SX + '02_reflexion.png'], pointe: ['Pointe du doigt', SX + '03_pointe_du_doigt.png'], panique: ['Panique', SX + '04_panique.png'],
    fier: ['Fier', SX + '05_fier.png'], chuchote: ['Chuchote', SX + '06_chuchote.png'], decourage: ['Découragé', SX + '07_decourage.png'], rire: ['Éclate de rire', SX + '08_eclate_de_rire.png'], croises: ['Bras croisés', SX + '09_bras_croises.png'],
    triste: ['Emoji triste', SE + 'triste.png'], facepalm: ['Emoji facepalm', SE + 'facepalm.png'], fusee: ['Emoji fusée', SE + 'fusee.png'], feu: ['Emoji feu', SE + 'feu.png'], argent: ['Emoji argent', SE + 'argent.png'], popcorn: ['Emoji popcorn', SE + 'popcorn.png'],
    loupe: ['Emoji loupe', SE + 'loupe.png'], bravo: ['Emoji bravo', SE + 'bravo.png'], couronne: ['Emoji couronne', SE + 'couronne.png'], hurle: ['Emoji hurle', SE + 'hurle.png'], coeur: ['Emoji cœur', SE + 'coeur.png'], cafe: ['Emoji café', SE + 'cafe.png'], rire2: ['Emoji rire', SE + 'rire.png'],
    choque: ['Emoji choqué', SE2 + 'choque.png'], diamond: ['Emoji diamond hands', SE2 + 'diamond_hands.png'], taureau: ['Emoji taureau', SE2 + 'taureau.png'], ours: ['Emoji ours', SE2 + 'ours.png'], hype: ['Emoji hype', SE2 + 'hype.png'], pouce: ['Emoji pouce', SE2 + 'pouce.png'], dort: ['Emoji dort', SE2 + 'dort.png'], salut: ['Emoji salut', SE2 + 'salu.png'] };
  const stkUrl = k => (k && STK[k]) ? (PHONE && window.WOLF_TEL ? WOLF_TEL.PUB + 'stk/' + k + '.png' : wolfUrl(STK[k][1])) : '';

  /* --- modèles (formats) de shorts --- */
  const lines = s => String(s || '').split(/\n+/).map(z => z.trim()).filter(Boolean);
  const SCN_HEBDO = [
    { k: 'hook', t: 'Accroche', d: 'Le chiffre de la semaine', dur: 3.4, say: d => `Semaine ${d.week} pour le Wolf Portfolio : ${sgn(d.wolf, 1)}, pendant que le CAC 40 fait ${sgn(d.cac, 1)}.` },
    { k: 'duel', t: 'Wolf vs indices', d: 'Barres Wolf / CAC 40 / S&P 500', dur: 4, say: d => `Le CAC 40 fait ${sgn(d.cac, 1)}, le S&P 500 ${sgn(d.spx, 1)} en euros.` },
    { k: 'since', t: 'Depuis le début', d: 'Courbe base 100', dur: 5, say: d => `Depuis le lancement : ${sgn(d.since.wolf, 1)}.` },
    { k: 'op', t: "L'opération", d: 'Achat ou vente de la semaine', dur: 4.4, say: d => d.op ? `L'opération de la semaine : ${d.op.type === 'SELL' ? 'vente' : 'achat'} de ${d.op.nom}.` : 'Pas d’opération cette semaine.', ok: d => !!(d && d.op) },
    { k: 'topflop', t: 'Top & flop', d: '3 meilleures et 3 pires lignes', dur: 4.4, say: d => d.top[0] ? `${d.top[0].name} en tête cette semaine${d.flop[0] ? ', ' + d.flop[0].name + ' ferme la marche' : ''}.` : '' },
    { k: 'compo', t: 'Composition', d: 'Camembert, logos, tête de loup', dur: 4.6, say: d => `${fr(d.cashW)} % de liquidités dans le portefeuille.` },
    { k: 'end', t: 'Fin', d: 'Renvoi vers la vidéo du samedi', dur: 3, say: d => `L'analyse complète, c'est samedi sur la chaîne. Abonne-toi pour la semaine ${d.week + 1}.` }
  ];
  const FIN = { k: 'fin', t: 'Fin', d: 'Tête de loup + abonne-toi', dur: 2.6, say: (d, p) => p.fin || 'Abonne-toi pour la suite, et dis-moi en commentaire ce que tu en penses.' };
  const FMT = {
    hebdo: { name: '📊 Récap de la semaine', desc: 'Wolf Portfolio vs CAC 40 et S&P 500', manual: false, scenes: SCN_HEBDO, p: {} },
    ecran: { name: '🖥 Écran partagé', desc: 'Ta tête + ton écran (graphique, appli…)', manual: true, p: { titre: 'Regarde ce graphique', sous: 'Je t’explique', sticker: 'pointe', zoom: '1', focus: 'c', fin: '' },
      scenes: [{ k: 'titre', t: 'Accroche', d: 'Titre + loup', dur: 2.6, say: (d, p) => p.titre }, { k: 'ecran', t: 'Écran partagé', d: 'Ton écran en haut, toi en bas', dur: 1.2, say: () => 'Tu parles librement : l’écran reste affiché tant que tu ne passes pas à la suite.' }, FIN] },
    explique: { name: '💡 Je t’explique', desc: 'Un titre, puis tes points un par un', manual: true, p: { titre: 'Le PER expliqué en 30 secondes', sous: 'Simple et rapide', points: 'Le PER, c’est le prix payé pour 1 € de bénéfice\nUn PER de 20 = 20 ans de bénéfices pour rembourser ton achat\nÀ comparer au secteur et à l’historique, jamais seul', sticker: 'reflexion', stickerFin: 'pouce', co: null, fin: '' },
      scenes: [{ k: 'titre', t: 'Titre', d: 'Titre + loup', dur: 2.6, say: (d, p) => p.titre }].concat([1, 2, 3, 4, 5].map(i => ({ k: 'p' + i, t: 'Point ' + i, d: 'Apparaît sous les précédents', dur: 1.6, say: (d, p) => lines(p.points)[i - 1] || '', ok: (d, p) => lines(p.points).length >= i }))).concat([FIN]) },
    // « Vérité du loup » : TES phrases, une par écran ; *mot* = surligné ; [résultat] etc. = le vrai chiffre TradingView ; @ = face caméra.
    verite: { name: '🐺 Vérité du loup', desc: 'Tes phrases choc, une par écran, + le vrai chiffre', manual: true, p: { co: { sym: 'NASDAQ:RIVN', name: 'Rivian' }, face: '', phrases: 'Tu as acheté cette action ? OK.\nL’histoire est belle, le produit aussi.\nMais elle *ne gagne pas d’argent* [résultat]\nAlors comment veux-tu *en gagner*, toi ?\n@\nUne action, c’est une part des *bénéfices*. Pas d’une histoire.', sticker: 'reflexion', fin: '' },
      scenes: [1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ k: 'p' + i, t: 'Phrase ' + i, d: 'Un écran par phrase', dur: 2.2, say: (d, p) => vtParse(lines(p.phrases)[i - 1]).txt.replace(/\*/g, '') || '(face caméra : parle librement)', ok: (d, p) => lines(p.phrases).length >= i })).concat([FIN]) },
    chute: { name: '📉 Action qui chute', desc: 'Baisse depuis le plus haut, pourquoi, opportunité ?', manual: true, p: { co: { sym: 'EURONEXT:SU', name: 'Schneider Electric', logoid: 'schneider' }, yrs: '2', raisons: 'Résultats en dessous des attentes\nCroissance qui ralentit\nValorisation encore exigeante', question: 'Opportunité ou piège ?', verdict: 'Je la surveille de près', sticker: 'panique', sticker2: 'loupe', fin: '' },
      scenes: [{ k: 'hook', t: 'Le choc', d: 'Chiffre géant + loup paniqué', dur: 2.4, say: d => `${d.name} a perdu ${fr(Math.abs(d.drop), 0)} % depuis son plus haut.` },
        { k: 'graph', t: 'Le graphique', d: 'La courbe se dessine', dur: 3.2, say: d => `Plus haut à ${money(d.max, d.ccy)}, aujourd'hui ${money(d.last, d.ccy)}.` },
        { k: 'raisons', t: 'Pourquoi ?', d: 'Tes raisons, une par une', dur: 3, say: (d, p) => lines(p.raisons).join(' · ') },
        { k: 'question', t: 'La question', d: 'Opportunité ou piège ?', dur: 2.4, say: (d, p) => p.verdict }, FIN] },
    // Le miroir de « Action qui chute » : hausse depuis le plus BAS de la période (même chargement, mêmes étapes, en vert).
    monte: { name: '📈 Action qui monte', desc: 'Hausse depuis le plus bas, pourquoi, trop tard ?', manual: true, p: { co: { sym: 'EURONEXT:SAF', name: 'Safran', logoid: 'safran' }, yrs: '2', raisons: 'Résultats au-dessus des attentes\nCarnet de commandes record\nLe marché revient sur le secteur', question: 'Trop tard pour acheter ?', verdict: 'Je la garde à l’œil', sticker: 'fier', sticker2: 'reflexion', fin: '' },
      scenes: [{ k: 'hook', t: 'Le choc', d: 'Chiffre géant + loup', dur: 2.4, say: d => `${d.name} a pris ${fr(Math.abs(d.drop), 0)} % depuis son plus bas.` },
        { k: 'graph', t: 'Le graphique', d: 'La courbe se dessine', dur: 3.2, say: d => `Plus bas à ${money(d.max, d.ccy)}, aujourd'hui ${money(d.last, d.ccy)}.` },
        { k: 'raisons', t: 'Pourquoi ?', d: 'Tes raisons, une par une', dur: 3, say: (d, p) => lines(p.raisons).join(' · ') },
        { k: 'question', t: 'La question', d: 'Trop tard ?', dur: 2.4, say: (d, p) => p.verdict }, FIN] },
    // Pub d'une fiche thèse (skill wolf-fiche-these, store « fiches ») : tout vient de la fiche choisie + TradingView, rien de propre à une entreprise n'est écrit en dur.
    fiche: { name: '📄 Fiche thèse', desc: 'Chute en bourse, rapports épluchés, ta fiche gratuite en lien', manual: true,
      p: { id: '', yrs: '2', cap: '', rapports: "J'ai épluché ses rapports annuels", fcf: "J'ai calculé le free cash flow", question: 'Vraie opportunité ?', badge: 'Ma fiche analyse · 2 pages', gratuit: 'Gratuite', bonus: '+ ma newsletter privée', lien: 'Lien juste en dessous', com: '', url: 'https://masterclass.wolfacademy.fr/fiche-analyse' },
      scenes: [{ k: 'graph', t: 'Le graphique', d: 'Le cours se dessine, tampon de la chute', dur: 3.6, say: d => `${d.name} a perdu près de ${fr(Math.abs(d.drop), 0)} % depuis ses plus hauts. Est-ce le bon moment de l'acheter ?` },
        { k: 'etude', t: "J'ai épluché", d: 'Rapports annuels, free cash flow, « ? »', dur: 2.8, say: () => "J'ai épluché les rapports annuels, j'ai calculé les free cash flow. Alors, vraie opportunité ou non ?" },
        { k: 'fiche', t: 'La fiche', d: 'Les 2 pages qui bougent + flèche vers le lien', dur: 3.6, say: () => "Plutôt que de te donner mon simple avis, je t'ai préparé une fiche analyse complète de 2 pages, avec mon avis tranché. Elle est entièrement gratuite, sur le lien juste en dessous. En bonus, tu rejoins ma newsletter privée et tu reçois mes prochaines analyses." },
        { k: 'com', t: 'Commentaires', d: 'Tu l’as déjà eue en portefeuille ?', dur: 2.6, say: d => `Dis-moi en commentaire si tu as déjà eu ${d.name} en portefeuille.` }] },
    // Pub du guide PDF « Wolf Univers » (js/univers.js) : carte de chaleur, filières, pages du guide, question en commentaire.
    univers: { name: '📘 Guide Wolf Univers', desc: 'Ta carte de chaleur, tes filières, le guide PDF gratuit en lien', manual: true,
      p: { accroche: 'Ma liste du loup', titre: '', badge: 'Mon guide Wolf Univers · PDF', gratuit: 'Gratuit', bonus: '+ ma newsletter', lien: 'Lien juste en dessous', com: '', url: 'https://masterclass.wolfacademy.fr/fiche-analyse' },
      scenes: [{ k: 'hook', t: 'La carte', d: 'Ta carte de chaleur arrive', dur: 3, say: d => `J'ai rangé ${d.n} entreprises de qualité dans une seule carte.` },
        { k: 'filieres', t: 'Les filières', d: 'La liste des filières défile', dur: 3.2, say: d => `${d.nf} filières : ${d.names.slice(0, 4).join(', ').toLowerCase()}…` },
        { k: 'fiche', t: 'Le guide', d: 'Les pages du PDF + flèche vers le lien', dur: 3.6, say: () => "Je t'ai tout mis dans un guide PDF : chaque filière, chaque entreprise, avec son logo. Il est gratuit, sur le lien juste en dessous." },
        { k: 'com', t: 'Commentaires', d: 'Quelle filière te tente ?', dur: 2.6, say: d => `Et toi, quelle filière te tente le plus ? ${d.top.join(', ')} ? Dis-le-moi en commentaire.` }] },
    valo: { name: '🎯 Valorisation', desc:'Tes 3 scénarios de « Prix par secteur » posés sur le cours', manual: true, p: { nom: '', sticker: '', gyrs: '2', verdictT: '', fin: '' },
      scenes: [{ k: 'intro', t: 'Le cours', d: 'Logo + cours actuel', dur: 2.4, say: d => `${d.nom} cote aujourd'hui ${money(d.cours, d.ccy)}. Quel est son prix juste ?` },
        { k: 'gcours', t: 'Le graphique', d: 'La courbe du cours se dessine', dur: 2.2, say: d => d.S ? `Voilà le cours sur ${d.gy} an${d.gy > 1 ? 's' : ''} : ${d.trend >= 0 ? '+' : '−'}${fr(Math.abs(d.trend), 0)} %.` : '', ok: d => !!(d && d.S) },
        { k: 'pess', t: 'Pessimiste', d: 'La ligne rouge apparaît sur le graphique', dur: 1.8, say: d => `Scénario pessimiste : ${money(d.sc.pess, d.ccy)}, soit ${sgn(pot(d, 'pess'))} par rapport au cours.` },
        { k: 'real', t: 'Réaliste', d: 'La ligne jaune + le dégradé', dur: 1.8, say: d => `Scénario réaliste, mon prix juste : ${money(d.sc.real, d.ccy)}, soit ${sgn(pot(d, 'real'))}.` },
        { k: 'opt', t: 'Optimiste', d: 'La ligne verte, dégradé complet', dur: 1.8, say: d => `Scénario optimiste : ${money(d.sc.opt, d.ccy)}, soit ${sgn(pot(d, 'opt'))}.` },
        { k: 'verdict', t: 'Mon verdict', d: 'Titre + écart au prix juste, sur le graphique', dur: 2.2, say: d => { const e = ecartJ(d); return isNum(e) ? `Le cours est ${fr(Math.abs(e), 0)} % ${e >= 0 ? 'au-dessus' : 'en dessous'} de mon prix juste de ${money(d.sc.real, d.ccy)}.` : ''; } }, FIN] },
    trans: { name: '🔁 Mon achat / ma vente', desc: 'Une opération du Wolf Portfolio, posée sur le cours', manual: true, p: { op: '', raisons: 'Objectif de cours atteint\nJe préfère renforcer une autre ligne', sticker: 'fier', fin: '' },
      scenes: [{ k: 'hook', t: 'Accroche', d: 'J’ai vendu / j’ai acheté', dur: 2.2, say: d => `${d.type === 'SELL' ? "J'ai vendu" : "J'ai acheté"} ${d.name}.` },
        { k: 'gachat', t: "L'achat", d: 'Point d’achat sur le cours', dur: 2.4, say: d => `Acheté le ${dl(d.buyDate)}${isNum(d.bpx) ? ' à ' + money(d.bpx, d.bccy) : ''}.` },
        { k: 'gvente', t: 'La vente', d: 'Point de vente + performance sur le cours', dur: 2.6, say: d => `Vendu le ${dl(d.sellDate)}${isNum(d.spx) ? ' à ' + money(d.spx, d.sccy) : ''} : ${sgn(d.perf, 1)}.`, ok: d => d && d.type === 'SELL' },
        { k: 'gdepuis', t: 'Depuis l’achat', d: 'Le cours jusqu’à aujourd’hui + performance', dur: 2.6, say: d => `Depuis l'achat : ${sgn(d.perf, 1)}.`, ok: d => d && d.type === 'BUY' },
        { k: 'bilan', t: 'Le bilan', d: 'La performance en grand (facultatif)', dur: 2, say: d => `${sgn(d.perf, 1)} en ${dur(d.days)}${d.divs > 0 ? ', dividendes compris' : ''}.` },
        { k: 'pourquoi', t: 'Pourquoi', d: 'Tes raisons, une par une', dur: 3, say: (d, p) => lines(p.raisons).join(' · ') }, FIN] },
    resultats: { name: '📊 Résultats trimestriels', desc: 'Publié contre attendu (TradingView, modifiable)', manual: true, p: { co: null, sticker: 'surpris', date: '', epsA: '', epsE: '', revA: '', revE: '', avis: 'Croissance solide\nMarges en hausse\nJe garde la ligne', fin: '' },
      scenes: [{ k: 'hook', t: 'Accroche', d: 'Logo + date de publication', dur: 2.2, say: d => `${d.name} vient de publier ses résultats.` },
        { k: 'bpa', t: 'Bénéfice par action', d: 'Publié contre attendu', dur: 2.4, say: (d, p) => { const r = resV(d, p); return `Bénéfice par action : ${fr(r.epsA, 2)} publié, contre ${fr(r.epsE, 2)} attendu.`; }, ok: (d, p) => d && isNum(resV(d, p).epsA) },
        { k: 'ca', t: "Chiffre d'affaires", d: 'Publié contre attendu', dur: 2.4, say: (d, p) => { const r = resV(d, p); return `Chiffre d'affaires : ${fr(r.revA, 2)} milliards, contre ${fr(r.revE, 2)} attendus.`; }, ok: (d, p) => d && isNum(resV(d, p).revA) },
        { k: 'reaction', t: 'Réaction du cours', d: 'Le cours depuis les résultats', dur: 2.6, say: d => `Depuis les résultats, le cours fait ${sgn(d.react, 1)}.`, ok: d => d && isNum(d.react) },
        { k: 'avis', t: 'Mon avis', d: 'Tes points, un par un', dur: 3, say: (d, p) => lines(p.avis).join(' · ') }, FIN] },
    duel: { name: '🥊 Duel', desc: 'Deux actions, la course en base 100', manual: true, p: { a: { sym: 'EURONEXT:MC', name: 'LVMH', logoid: 'lvmh' }, b: { sym: 'EURONEXT:RMS', name: 'Hermès', logoid: 'hermes' }, na: '', nb: '', yrs: '10', fin: '' },
      scenes: [{ k: 'hook', t: 'Accroche', d: 'Les deux logos face à face', dur: 2.2, say: (d, p) => `${nmA(d, p)} ou ${nmB(d, p)} : qui a fait mieux en ${yTxt2(d.yrs)} ?` },
        { k: 'course', t: 'La course', d: 'Les deux courbes en base 100', dur: 3.4, say: (d, p) => `${nmA(d, p)} fait ${sgn((d.ma - 1) * 100, 0)}, ${nmB(d, p)} ${sgn((d.mb - 1) * 100, 0)}.` },
        { k: 'gagnant', t: 'Le gagnant', d: 'Couronne + multiplicateurs', dur: 2.4, say: (d, p) => `Le gagnant : ${d.ma >= d.mb ? nmA(d, p) : nmB(d, p)}, multiplié par ${fr(Math.max(d.ma, d.mb), 1)}.` }, FIN] },
    dividende: { name: '💶 Dividende', desc: 'Rendement, historique des versements, revenu', manual: true, p: { co: { sym: 'EURONEXT:TTE', name: 'TotalEnergies', logoid: 'total' }, montant: '10000', sticker: 'argent', fin: '' },
      scenes: [{ k: 'hook', t: 'Le rendement', d: 'Rendement en grand', dur: 2.2, say: d => `${d.name} verse ${fr(d.yld, 1)} % de rendement.` },
        { k: 'histo', t: "L'historique", d: 'Dividende par action, année par année', dur: 3, say: d => d.cagr != null ? `Le dividende a progressé de ${fr(d.cagr, 1)} % par an sur ${d.cagrN} ans.` : 'Le dividende année par année.', ok: d => d && d.rows.length >= 3 },
        { k: 'revenu', t: 'Le revenu', d: 'Avec X €, tu touches…', dur: 2.4, say: (d, p) => `Avec ${fr(+p.montant || 10000)} €, tu touches environ ${fr((+p.montant || 10000) * d.yld / 100)} € par an, avant impôts.`, ok: d => d && isNum(d.yld) }, FIN] },
    investi: { name: '💸 Si tu avais investi', desc: '1 000 € il y a X ans, chiffres réels', manual: true, p: { co: { sym: 'EURONEXT:RMS', name: 'Hermès', logoid: 'hermes' }, montant: '1000', yrs: '10', fin: '' },
      scenes: [{ k: 'hook', t: 'La question', d: 'Montant + logo + il y a X ans', dur: 2.2, say: (d, p) => `Si tu avais investi ${fr(+p.montant || 1000)} € dans ${d.name} il y a ${yTxt2(d.yrs)}…` },
        { k: 'course', t: 'La courbe', d: 'Le compteur monte avec le cours', dur: 3.2, say: () => 'Regarde comment ça a évolué.' },
        { k: 'result', t: 'Le résultat', d: 'Montant final en grand', dur: 2.2, say: (d, p) => `Tu aurais aujourd'hui ${fr((+p.montant || 1000) * d.mult)} €, hors dividendes.` }, FIN] },
    portef: { name: '🐺 Mon portefeuille en 30 s', desc: 'Performance, composition, meilleure et pire ligne', manual: true, p: { fin: '' },
      scenes: [{ k: 'hook', t: 'Accroche', d: 'Tête de loup + titre', dur: 2, say: () => 'Mon portefeuille en 30 secondes.' },
        { k: 'perf', t: 'Depuis le début', d: 'Wolf contre CAC 40 et S&P 500', dur: 3, say: d => `Depuis le lancement : ${sgn(d.since.wolf, 1)}, contre ${sgn(d.since.cac, 1)} pour le CAC 40.`, ok: d => d && d.since },
        { k: 'compo', t: 'Composition', d: 'Camembert avec les logos', dur: 3.4, say: d => `${d.n} lignes et ${fr(d.cashW)} % de liquidités.` },
        { k: 'lignes', t: 'Les 3 plus grosses', d: 'Poids dans le portefeuille', dur: 2.6, say: d => `Plus grosse ligne : ${d.compo[0] ? d.compo[0].name : ''}.`, ok: d => d && d.compo.length },
        { k: 'best', t: 'Meilleure et pire', d: 'Performance depuis l’achat', dur: 2.8, say: d => d.best ? `Meilleure ligne : ${d.best.name}, ${sgn(d.best.perf, 0)}. La pire : ${d.worst.name}, ${sgn(d.worst.perf, 0)}.` : '', ok: d => d && d.best }, FIN] },
    garde: { name: '🗑 Garde ou poubelle', desc: 'Carte par carte : je garde, je jette, je surveille', manual: true, p: { titre: 'Je garde ou je jette ?', items: [], une: '', fin: '' },
      scenes: [{ k: 'titre', t: 'Le titre', d: 'Toutes les cartes face visible', dur: 2.2, say: (d, p) => p.titre }].concat([1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ k: 'c' + i, t: 'Carte ' + i, d: 'La carte, puis ton verdict', dur: 2.4, say: (d, p) => { const it = (p.items || [])[i - 1]; return it ? `${it.name} : ${VERD[it.v || 'garde'][1].toLowerCase()}. ${it.why || ''}` : ''; }, ok: (d, p) => (p.items || []).length >= i })))
        .concat([{ k: 'recap', t: 'Le récap', d: 'Toutes les cartes avec leur verdict', dur: 2.4, say: () => 'Le récap.' },
          { k: 'une', t: "Si je n'en gardais qu'une", d: 'Ta préférée avec la couronne', dur: 2.4, say: (d, p) => { const it = (p.items || []).find(z => z.sym === p.une); return it ? `Si je ne devais en garder qu'une : ${it.name}.` : ''; }, ok: (d, p) => (p.items || []).some(z => z.sym === p.une) }, FIN]) },
    annonce: { name: '📣 Nouvelle vidéo', desc: 'Annonce la sortie : ta miniature + flèche « clique »', manual: true, p: { item: '', titre: 'Nouvelle video', sous: "C'est sorti !", cta: 'Clique sur la video', fin: '' },
      scenes: [{ k: 'sortie', t: "C'est sorti", d: 'Titre + la miniature arrive', dur: 2.4, say: d => `Nouvelle vidéo : ${d.title}. C'est sorti !` },
        { k: 'clic', t: 'Clique', d: 'Flèche qui bouge et pointe la miniature', dur: 3, say: () => 'Clique sur la vidéo, juste ici : elle t’attend.' }, FIN] },
    programme: { name: '🗓 Au programme', desc: 'Les entreprises de ton analyse hebdo, une par une', manual: true, p: { prog: '', fin: 'Analyse complète ce samedi' },
      scenes: [{ k: 'titre', t: 'Titre', d: 'Au programme + semaine', dur: 2, say: d => `Cette semaine dans l'analyse hebdo : ${d.watch.length + d.port.length} entreprises.` }]
        .concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => ({ k: 'w' + i, t: 'Watchlist ' + i, d: 'Une entreprise de la watchlist de plus', dur: 0.9, say: d => { const z = d.watch[i - 1]; return z ? z.name + (z.tag && PROG.TAGS[z.tag] && PROG.TAGS[z.tag][1] ? ' : ' + PROG.TAGS[z.tag][0].toLowerCase() : '') : ''; }, ok: d => d && d.watch.length >= i })))
        .concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => ({ k: 'q' + i, t: 'Portefeuille ' + i, d: 'Une entreprise du portefeuille de plus', dur: 0.9, say: d => { const z = d.port[i - 1]; return z ? z.name + (z.tag && PROG.TAGS[z.tag] && PROG.TAGS[z.tag][1] ? ' : ' + PROG.TAGS[z.tag][0].toLowerCase() : '') : ''; }, ok: d => d && d.port.length >= i })))
        .concat([FIN]) }
  };
  const FMT_KEYS = Object.keys(FMT);
  const money = (v, ccy) => { if (!isNum(v)) return '—'; const s = { EUR: '€', USD: '$', GBP: '£', CHF: 'CHF', JPY: '¥', DKK: 'kr', SEK: 'kr', NOK: 'kr', CAD: '$ CA' }[ccy] || ccy || '€'; return fr(v, Math.abs(v) < 100 ? 2 : 0) + ' ' + s; };
  const pot = (d, k) => d && isNum(d.sc[k]) && d.cours ? (d.sc[k] / d.cours - 1) * 100 : null;
  const dl = s => s ? dt(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const numFr = v => { if (v == null || String(v).trim() === '') return null; const x2 = parseFloat(String(v).replace(/[\s ]/g, '').replace(',', '.')); return isFinite(x2) ? x2 : null; };
  const pick = (ov, auto) => { const v = numFr(ov); return v != null ? v : (isNum(auto) ? auto : null); };
  // résultats : valeurs TradingView, sauf celles corrigées à la main dans les réglages
  const resV = (d, p) => { p = p || fc().p; const A = (d && d.auto) || {}; let date = A.date; const m = String(p.date || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) date = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return { date, epsA: pick(p.epsA, A.epsA), epsE: pick(p.epsE, A.epsE), revA: pick(p.revA, A.revA), revE: pick(p.revE, A.revE) }; };
  const nmA = (d, p) => (p && p.na) || (d && d.a && d.a.name) || 'A', nmB = (d, p) => (p && p.nb) || (d && d.b && d.b.name) || 'B';
  const yTxt2 = y => { const r = Math.round(y || 0); return r <= 1 ? '1 an' : r + ' ans'; };
  const VERD = { garde: ['#1B9660', 'Je garde'], poubelle: ['#CF3E48', 'Poubelle'], surveille: ['#E3A21A', 'Je surveille'], renforce: ['#4A86C5', 'Je renforce'] };
  const ecartJ = d => d && isNum(d.sc.real) && d.sc.real > 0 && isNum(d.cours) ? (d.cours / d.sc.real - 1) * 100 : null;   // cours vs prix juste
  const dur = n => n < 45 ? Math.round(n) + ' jours' : n < 700 ? Math.round(n / 30.4) + ' mois' : fr(n / 365.25, 1) + ' ans';
  const dS = t => new Date(t * 1000).toLocaleDateString('fr-FR');

  let C = THEMES.beige, cfg = null, DATA = null, dataErr = null, dataFor = null, tt = 0, playing = false, raf = 0, LAY = 'bulle';
  let cam = null, camVideo = null, scr = null, scrVideo = null, rec = null, recChunks = [], recording = false, countdown = 0, pubOv = { yt: null, fb: null }, coSugg = [], valoList = null, opsList = null, ficheList = null;
  let sx;   // contexte du canvas du short
  const defFx = f => ({ scenes: FMT[f].scenes.map(s => ({ k: s.k, on: true, dur: s.dur })), texts: {}, manual: FMT[f].manual, p: JSON.parse(JSON.stringify(FMT[f].p)) });
  const defCfg = () => ({ fmt: 'hebdo', per: 'w0', layout: 'bulle', theme: 'beige', scenes: SCN_HEBDO.map(s => ({ k: s.k, on: true, dur: s.dur })), texts: {}, manual: false, fx: {} });
  function getCfg(){
    if (!cfg){ cfg = Object.assign(defCfg(), D && D.short && D.short.scenes ? JSON.parse(JSON.stringify(D.short)) : {}); cfg.fx = cfg.fx || {}; cfg.p = cfg.p || {}; if (!FMT[cfg.fmt]) cfg.fmt = 'hebdo';
      SCN_HEBDO.forEach(s => { if (!cfg.scenes.some(z => z.k === s.k)) cfg.scenes.push({ k: s.k, on: true, dur: s.dur }); }); }
    return cfg; }
  // réglages du modèle en cours (le récap hebdo garde sa place historique à la racine)
  function fc(){ const c = getCfg(), f = c.fmt; if (f === 'hebdo') return c;
    if (!c.fx[f]) c.fx[f] = defFx(f); const o = c.fx[f]; o.p = Object.assign(JSON.parse(JSON.stringify(FMT[f].p)), o.p || {}); o.texts = o.texts || {};
    FMT[f].scenes.forEach((s, i) => { if (o.scenes.some(z => z.k === s.k)) return;   // étape ajoutée depuis : insérée à sa place (avant l'étape qui la suit dans le modèle)
      const nx = FMT[f].scenes.slice(i + 1).map(z => o.scenes.findIndex(y => y.k === z.k)).find(j => j >= 0); o.scenes.splice(nx == null ? o.scenes.length : nx, 0, { k: s.k, on: true, dur: s.dur }); }); return o; }
  const F = () => FMT[getCfg().fmt];
  function persist(){ if (D){ D.short = JSON.parse(JSON.stringify(cfg)); markDirty(); } }
  const scn = k => F().scenes.find(s => s.k === k);
  const active = () => { const o = fc(); const a = o.scenes.filter(s => { const d0 = scn(s.k); return d0 && s.on && (!d0.ok || d0.ok(DATA, o.p)); }); return a.length ? a : o.scenes.slice(0, 1); };
  const total = () => active().reduce((a, s) => a + (+s.dur || 3), 0);
  function at(time){ let acc = 0; for (const s of active()){ const d = +s.dur || 3; if (time < acc + d) return { s, p: (time - acc) / d, a: acc, b: acc + d }; acc += d; } const a = active(); const s = a[a.length - 1]; return s ? { s, p: 1, a: acc - (+s.dur || 3), b: acc } : null; }

  /* --- données --- */
  async function loadData(){
    const f = getCfg().fmt, o = fc(); DATA = null; dataErr = null; const sig = f + JSON.stringify(f === 'hebdo' ? getCfg().per : [o.p.co, o.p.yrs, o.p.nom, o.p.op, o.p.gyrs, o.p.a, o.p.b, (o.p.items || []).map(z => z.sym), o.p.prog, o.p.item, o.p.id]); dataFor = sig;
    let d = null;
    try { d = await LOAD[f](o.p); } catch(e){ if (dataFor === sig) dataErr = e.message || String(e); return; }
    if (dataFor !== sig) return;
    DATA = d;
    const stk = ['sticker', 'sticker2', 'stickerFin'].map(k => stkUrl(o.p[k])).filter(Boolean);
    await Promise.all(stk.map(u => img(u)).concat([img('data/wolf-tete.png')]));
  }
  const LOAD = {
    async hebdo(){
      const w = await wolf(), E = w.E, t = today(), d0 = dt(t), wd = (d0.getDay() + 6) % 7, mon = addD(t, -wd - (getCfg().per === 'w1' ? 7 : 0));
      const from = addD(mon, -1), to = getCfg().per === 'w1' ? addD(mon, 4) : t;
      const rows = E.periodRows(w.ops, w.S, { from, to, step: 'day' }); if (!rows.length) throw new Error('pas de cours pour cette semaine');
      const week = (() => { const d = dt(mon), j = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); j.setUTCDate(j.getUTCDate() + 4 - (j.getUTCDay() || 7)); const y0 = new Date(Date.UTC(j.getUTCFullYear(), 0, 1)); return Math.ceil(((j - y0) / 864e5 + 1) / 7); })();
      const sorted = E.sortOps(w.ops), first = sorted.length ? sorted[0].date : from;
      const sr = E.periodRows(w.ops, w.S, { from: addD(first, -1), to, step: 'week' }), cr = E.benchRows(sr, w.S, w.cac), xr = E.benchRows(sr, w.S, w.spx, 'FX_IDC:EURUSD');
      let a = 100, b = 100, c = 100; const pts = [[100, 100, 100]].concat(sr.map((r, i) => [a *= 1 + r.r, b *= 1 + ((cr[i] && cr[i].r) || 0), c *= 1 + ((xr[i] && xr[i].r) || 0)]));
      const ops = sorted.filter(o => o.date > from && o.date <= to && (o.type === 'BUY' || o.type === 'SELL'));
      let op = null; const lo = ops[ops.length - 1];
      if (lo){ const s = w.sym(lo.symbol); if (lo.type === 'SELL'){ const before = E.replay(sorted.slice(0, sorted.indexOf(lo))), p = before.pos[lo.symbol];
          const divs = sorted.filter(o => o.type === 'DIV' && o.symbol === lo.symbol && p && o.date >= p.open && o.date <= lo.date).reduce((x2, o) => x2 + (o.eur || 0), 0);
          if (p) op = { type: 'SELL', item: s, nom: s.name, perf: ((lo.eur + divs) / p.cost - 1) * 100, open: p.open, date: lo.date, days: E.daysBetween(p.open, lo.date), all: Math.abs(p.qty - lo.qty) < 1e-6 }; }
        else op = { type: 'BUY', item: s, nom: s.name, date: lo.date, px: lo.px, ccy: lo.ccy }; }
      const stT = E.replay(w.ops, to), held = Object.keys(stT.pos);
      const moves = held.map(sy => { const p1 = E.priceEur(w.S, sy, from), p2 = E.priceEur(w.S, sy, to); return p1 && p2 ? Object.assign(w.sym(sy), { v: (p2 / p1 - 1) * 100 }) : null; }).filter(Boolean).sort((p, q) => q.v - p.v);
      const vals = held.map(sy => { const pe = E.priceEur(w.S, sy, to); return pe ? Object.assign(w.sym(sy), { val: stT.pos[sy].qty * pe }) : null; }).filter(Boolean), tot = vals.reduce((p, q) => p + q.val, 0) + Math.max(0, stT.cash);
      const D2 = { week, from, to, mon, wolf: E.chain(rows) * 100, cac: E.chain(E.benchRows(rows, w.S, w.cac)) * 100, spx: E.chain(E.benchRows(rows, w.S, w.spx, 'FX_IDC:EURUSD')) * 100,
        since: { pts, wolf: pts[pts.length - 1][0] - 100, cac: pts[pts.length - 1][1] - 100, spx: pts[pts.length - 1][2] - 100, first },
        op, top: moves.slice(0, 3), flop: moves.slice(-3).reverse().filter(m => !moves.slice(0, 3).includes(m)),
        compo: vals.map(v => Object.assign(v, { w: v.val / tot * 100 })).sort((p, q) => q.w - p.w), cashW: Math.max(0, stT.cash) / tot * 100 };
      const logos = [D2.op && D2.op.item].concat(D2.top, D2.flop, D2.compo).filter(Boolean);
      await Promise.all(logos.map(it => img(tvLogo(it.logoid))));
      return D2;
    },
    async ecran(p){ return { ok: true }; },
    async fiche(p){
      if (!window.FICHES_UI) throw new Error('le module des fiches thèse n’est pas chargé');
      const FD = await FICHES_UI.load(true); if (!FD){ ficheList = ficheList || []; throw new Error(PHONE ? (FICHES_UI.err && FICHES_UI.err() || 'fiches thèse pas encore reçues du PC') : 'fiches thèse illisibles (serveur à relancer ?)'); }
      const L = ficheList = Object.values(FD.items || {}).sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
      if (!L.length) throw new Error('aucune fiche thèse enregistrée : fais-la avec le skill « wolf-fiche-these »');
      const fi = L.find(z => z.id === p.id) || L[0]; if (!p.id) p.id = fi.id;
      if (!fi.symbole) throw new Error('la fiche ' + fi.entreprise + ' n’a pas de symbole TradingView');
      const co = { sym: fi.symbole, name: fi.entreprise }; await ensureLogo(co); if (co.logoid) await img(tvLogo(co.logoid));
      await history(co.sym); const yrs = p.yrs === 'max' ? 99 : +p.yrs || 2, S = hs(co, yrs); if (S.length < 3) throw new Error('cours indisponibles pour ' + co.sym);
      let im = 0; S.forEach((v, i) => { if (v > S[im]) im = i; }); const max = S[im], last = S[S.length - 1];
      const sn = await snap(co.sym), ccy = (HIST[co.sym] && HIST[co.sym]._ccy) || (sn && sn.currency) || fi.devise || 'EUR';
      const pages = (fi.pages || []).slice(0, 2).map(f => /^data:/.test(f) ? f : '/api/atelier/media?f=' + encodeURIComponent(f)); await Promise.all(pages.map(u => img(u)));
      return { fiche: fi, co, name: fi.entreprise, S, im, max, last, drop: (last / max - 1) * 100, yrs: Math.min(yrs, availY(co)), ccy, cap: sn && isNum(sn.market_cap_basic) ? sn.market_cap_basic : null, capCcy: (sn && sn.currency) || ccy, pages };
    },
    async univers(){
      if (!window.UNIVERS_EXPORT) throw new Error('le module Wolf Univers n’est pas chargé');
      if (!(await UNIVERS_EXPORT.ready())) throw new Error('univers introuvable (data/tv-univers.json)');
      const P = await UNIVERS_EXPORT.drawLeadPages(0.75), H = UNIVERS_EXPORT.heatData(), hc = await UNIVERS_EXPORT.drawHeat(1080, 1350, true);
      const u = c => c.toDataURL('image/jpeg', 0.88), pages = [u(P[0]), u(P[2])], list = u(P[1]), heat = u(hc);
      await Promise.all(pages.concat([list, heat]).map(x => img(x)));
      const names = H.fams.map(x => x.f.court), n = H.fams.reduce((t, x) => t + x.items.length, 0);
      return { name: 'Wolf Univers', pages, list, heat, n, nf: names.length, names: [...names].sort((a, b) => a.length - b.length), top: H.fams.slice(0, 3).map(x => x.f.court), lab: H.lab };
    },
    async verite(p){ const co = p.co; if (!co || !co.sym) return { ok: true, co: null };
      await ensureLogo(co); if (co.logoid) await img(tvLogo(co.logoid));
      let sn = null; try { sn = await tvFetchSnapshot(co.sym); } catch(e){} if (!sn) sn = await snap(co.sym);
      let perf1y = null; try { const S = await history(co.sym), n = S.length; if (n > 53) perf1y = (S[n - 1] / S[n - 53] - 1) * 100; } catch(e){}
      return { ok: true, co, name: co.name, sn: sn || {}, perf1y };
    },
    async explique(p){ if (p.co){ await ensureLogo(p.co); if (p.co.logoid) await img(tvLogo(p.co.logoid)); } return { ok: true }; },
    async monte(p){ return LOAD.chute(p, true); },
    async chute(p, upMode){
      const co = p.co; if (!co || !co.sym) throw new Error('choisis une action (recherche TradingView)');
      await ensureLogo(co); await history(co.sym); if (co.logoid) await img(tvLogo(co.logoid));
      const yrs = p.yrs === 'max' ? 99 : +p.yrs || 2, S = hs(co, yrs); if (S.length < 3) throw new Error('cours indisponibles pour ' + co.sym);
      let im = 0; S.forEach((v, i) => { if (upMode ? v < S[im] : v > S[im]) im = i; });   // en mode hausse, im / max = le plus BAS
      const max = S[im], last = S[S.length - 1];
      let ccy = 'EUR'; try { const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(co.sym) + '&from=2000-01-01&adj=1'); const j = await r.json(); ccy = (j.data && j.data[co.sym] && j.data[co.sym].ccy) || 'EUR'; } catch(e){}
      return { co, name: co.name || co.sym, S, im, max, last, drop: (last / max - 1) * 100, weeksAgo: S.length - 1 - im, yrs: Math.min(yrs, availY(co)), ccy };
    },
    async valo(p){
      if (!window.PRIX_UI) throw new Error('« Prix par secteur » n’est pas chargé');
      const list = valoList = await PRIX_UI.pubItems(); if (!list.length) throw new Error('aucune fiche dans « Prix par secteur »');
      const it = list.find(x => x.nom === p.nom) || list.find(x => isNum(x.sc.real) && isNum(x.cours)); if (!it) throw new Error('aucune fiche avec un scénario réaliste et un cours');
      if (!p.nom) p.nom = it.nom;
      const item = { name: it.nom, sym: it.sym || null, logoid: null, logoUrl: it.logo || '' };
      if (item.sym){ await ensureLogo(item); }
      if (item.logoid) await img(tvLogo(item.logoid)); else if (item.logoUrl) await img(item.logoUrl);
      if (!isNum(it.cours)) throw new Error('pas de cours pour ' + it.nom);
      let S = null, Dd = null, gy = 0;
      if (item.sym){ try { await history(item.sym); const yrs = p.gyrs === 'max' ? 99 : +p.gyrs || 2; S = hs(item, yrs).slice(); Dd = histD(item.sym).slice(-S.length); gy = Math.max(1, Math.round(Math.min(yrs, availY(item))));
        const r = S.length ? S[S.length - 1] / it.cours : 1; if (r > 60 && r < 160) S = S.map(v => v / 100); else if (r < 0.5 || r > 2) S = null;   // unité incohérente : pas de graphique faux
        if (S && S.length < 3) S = null; } catch(e){ S = null; } }
      return { nom: it.nom, item, cours: it.cours, ccy: it.devise || 'EUR', sc: it.sc, metric: it.metric, S, Dd, gy, trend: S ? (S[S.length - 1] / S[0] - 1) * 100 : 0 };
    },
    async trans(p){
      const w = await wolf(), E = w.E, sorted = E.sortOps(w.ops);
      opsList = sorted.filter(o => o.type === 'BUY' || o.type === 'SELL').slice().reverse().map(o => ({ id: o.id, label: dl(o.date) + ' · ' + (o.type === 'SELL' ? 'Vente' : 'Achat') + ' · ' + w.sym(o.symbol).name }));
      const o = sorted.find(z => z.id === p.op) || sorted.slice().reverse().find(z => z.type === 'SELL' || z.type === 'BUY'); if (!o) throw new Error('aucune opération dans le Wolf Portfolio');
      if (!p.op) p.op = o.id;
      const s = w.sym(o.symbol); if (s.logoid) await img(tvLogo(s.logoid));
      const before = E.replay(sorted.slice(0, sorted.indexOf(o))), pos = before.pos[o.symbol];
      // cours hebdo TradingView : un peu avant l'achat jusqu'à aujourd'hui (on voit aussi ce qu'il s'est passé après une vente)
      const chartFor = async (from, mark) => { try { await history(o.symbol); } catch(e){ return null; } const C0 = histNow(o.symbol), D0 = histD(o.symbol); if (C0.length < 3) return null;
        const t0 = Date.parse(from) / 1000, t1 = Date.now() / 1000, a = t0 - Math.max(56 * 86400, (t1 - t0) * 0.3); let i0 = D0.findIndex(t => t >= a); if (i0 < 0) return null; i0 = Math.max(0, i0 - 1);
        const S = C0.slice(i0), Dd = D0.slice(i0), idx = ds => { const tt = Date.parse(ds) / 1000; const k = Dd.findIndex(t => t >= tt); return k < 0 ? Dd.length - 1 : k; };
        return S.length >= 3 ? { S, Dd, ib: idx(from), is: mark ? idx(mark) : S.length - 1 } : null; };
      if (o.type === 'SELL'){ if (!pos) throw new Error('position introuvable avant la vente');
        const divs = sorted.filter(z => z.type === 'DIV' && z.symbol === o.symbol && z.date >= pos.open && z.date <= o.date).reduce((a, z) => a + (z.eur || 0), 0);
        const ob = sorted.find(z => (z.type === 'BUY' || z.type === 'INIT') && z.symbol === o.symbol && z.date >= pos.open);
        return { type: 'SELL', item: s, name: s.name, buyDate: pos.open, buyPx: pos.cost / pos.qty, sellDate: o.date, sellPx: o.eur / o.qty, divs,
          bpx: ob && isNum(ob.px) ? ob.px : null, bccy: (ob && ob.ccy) || 'EUR', spx: isNum(o.px) ? o.px : null, sccy: o.ccy || 'EUR', chart: await chartFor(pos.open, o.date),
          perf: ((o.eur / o.qty * Math.min(o.qty, pos.qty) + divs * Math.min(1, o.qty / pos.qty)) / (pos.cost * Math.min(1, o.qty / pos.qty)) - 1) * 100, days: E.daysBetween(pos.open, o.date), all: Math.abs(pos.qty - o.qty) < 1e-6 }; }
      const buyPx = Math.abs(o.eur) / o.qty, now = E.priceEur(w.S, o.symbol, today());
      return { type: 'BUY', item: s, name: s.name, buyDate: o.date, buyPx, nowPx: now, perf: now ? (now / buyPx - 1) * 100 : null, days: E.daysBetween(o.date, today()), divs: 0,
        bpx: isNum(o.px) ? o.px : null, bccy: o.ccy || 'EUR', chart: await chartFor(o.date, null) };
    },
    async resultats(p){
      const co = p.co; if (!co || !co.sym) throw new Error('choisis une entreprise (recherche TradingView dans les réglages)');
      await ensureLogo(co); if (co.logoid) await img(tvLogo(co.logoid));
      let sn = null; try { sn = await tvFetchSnapshot(co.sym, false); } catch(e){ try { sn = await tvFetchSnapshot(co.sym, true); } catch(e2){} }
      if (!sn) throw new Error('TradingView ne répond pas pour ' + co.sym);
      const rv = sn.earnings_release_date, rel = isNum(rv) ? new Date(rv > 1e12 ? rv : rv * 1000) : null;
      let chart = null, react = null;
      try { await history(co.sym); const C0 = histNow(co.sym), D0 = histD(co.sym), n = Math.min(C0.length, 52); const S = C0.slice(-n), Dd = D0.slice(-n), ri = rel ? Dd.findIndex(t => t * 1000 >= rel.getTime()) : -1;
        if (S.length > 3) chart = { S, Dd, ri }; if (ri > 0) react = (S[S.length - 1] / S[ri - 1] - 1) * 100; } catch(e){}
      return { co, name: co.name || co.sym, ccyF: sn.fundamental_currency_code || sn.currency || 'EUR', ccy: (HIST[co.sym] && HIST[co.sym]._ccy) || sn.currency || 'EUR', chart, react,
        auto: { date: rel ? rel.toISOString().slice(0, 10) : '', epsA: sn.earnings_per_share_fq, epsE: sn.earnings_per_share_forecast_fq, revA: isNum(sn.revenue_fq) ? sn.revenue_fq / 1e9 : null, revE: isNum(sn.revenue_forecast_fq) ? sn.revenue_forecast_fq / 1e9 : null } };
    },
    async duel(p){
      const a = p.a, b = p.b; if (!a || !b || !a.sym || !b.sym) throw new Error('choisis les deux entreprises dans les réglages');
      await Promise.all([a, b].map(async c => { await ensureLogo(c); if (c.logoid) await img(tvLogo(c.logoid)); await history(c.sym); }));
      const Y = Math.min(+p.yrs || 10, availY(a) || 99, availY(b) || 99), A = hs(a, Y), B = hs(b, Y), n = Math.min(A.length, B.length); if (n < 3) throw new Error('cours indisponibles');
      const As = A.slice(-n).map(v => v / A[A.length - n] * 100), Bs = B.slice(-n).map(v => v / B[B.length - n] * 100);
      await img(stkUrl('couronne'));
      return { a, b, As, Bs, Dd: histD(a.sym).slice(-n), yrs: Y, ma: As[n - 1] / 100, mb: Bs[n - 1] / 100 };
    },
    async dividende(p){
      const co = p.co; if (!co || !co.sym) throw new Error('choisis une entreprise dans les réglages');
      await ensureLogo(co); if (co.logoid) await img(tvLogo(co.logoid));
      let sn = null; try { sn = await tvFetchSnapshot(co.sym, true); } catch(e){} if (!sn) throw new Error('TradingView ne répond pas pour ' + co.sym);
      const h = Array.isArray(sn.dps_common_stock_prim_issue_fy_h) ? sn.dps_common_stock_prim_issue_fy_h : [], ym = String(sn.fiscal_period_fy || '').match(/\d{4}/), y0 = ym ? +ym[0] : new Date().getFullYear() - 1;
      const rows = h.map((v, i) => [y0 - i, v]).filter(r => isNum(r[1]) && r[1] > 0).reverse().slice(-15);
      let streak = 0; for (let i = rows.length - 1; i > 0; i--){ if (rows[i][1] >= rows[i - 1][1] * 0.999) streak++; else break; }
      const cagrN = Math.min(10, rows.length - 1), cagr = cagrN >= 3 ? (Math.pow(rows[rows.length - 1][1] / rows[rows.length - 1 - cagrN][1], 1 / cagrN) - 1) * 100 : null;
      const yld = isNum(sn.dividends_yield_current) ? sn.dividends_yield_current : sn.dividends_yield, cur = sn.currency === 'GBX' ? 'GBP' : (sn.currency || 'EUR');
      return { co, name: co.name || co.sym, yld, rows, streak, cagr, cagrN, ccy: cur, dps: rows.length ? rows[rows.length - 1][1] : sn.dps_common_stock_prim_issue_fy };
    },
    async investi(p){
      const co = p.co; if (!co || !co.sym) throw new Error('choisis une entreprise dans les réglages');
      await ensureLogo(co); if (co.logoid) await img(tvLogo(co.logoid)); await history(co.sym);
      const yrs = Math.min(+p.yrs || 10, availY(co) || 99), S = hs(co, yrs); if (S.length < 3) throw new Error('cours indisponibles pour ' + co.sym);
      return { co, name: co.name || co.sym, S, Dd: histD(co.sym).slice(-S.length), yrs, mult: S[S.length - 1] / S[0] };
    },
    async portef(){
      const F0 = await wolfFacts(), w = await wolf(), E = w.E, t = today(), st = E.replay(w.ops, t);
      const L = Object.keys(st.pos).map(sy => { const pe = E.priceEur(w.S, sy, t), q = st.pos[sy]; return pe ? Object.assign(w.sym(sy), { val: q.qty * pe, perf: q.cost > 0 ? (q.qty * pe / q.cost - 1) * 100 : null }) : null; }).filter(Boolean);
      const compo = L.map(l => Object.assign(l, { w: l.val / F0.value * 100 })).sort((a, b) => b.w - a.w), byP = compo.filter(l => isNum(l.perf)).sort((a, b) => b.perf - a.perf);
      await Promise.all(compo.map(it => img(tvLogo(it.logoid))));
      return { compo, cashW: F0.cashW, since: F0.since, best: byP[0], worst: byP[byP.length - 1], n: compo.length };
    },
    // miniature ENREGISTRÉE dans le Studio, redessinée en grand (repli : l'aperçu gardé)
    async annonce(p){
      const its = D ? Object.entries(D.items).sort((a, b) => (b[1].updatedAt || '').localeCompare(a[1].updatedAt || '')) : [];
      if (!its.length) throw new Error('aucune miniature enregistrée : crée-la dans « Miniatures » puis « 💾 Enregistrer »');
      const e = its.find(z => z[0] === p.item) || its[0], it = e[1]; if (!p.item) p.item = e[0];
      const t = T.find(z => z.id === it.tpl); let cv = null;
      // Téléphone : la banque de loups est sur le PC -> image complète envoyée par le PC (js/publier.js, stk/mini_<id>.jpg)
      if (PHONE) cv = await miniFromPc(e[0], it);
      if (!cv){ cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
        try { if (!t) throw 0; await renderItemTo(cv, it); }
        catch(err){ const im = await img(it.preview); if (!im) throw new Error('miniature illisible'); cv.getContext('2d').drawImage(im, 0, 0, 1280, 720); } }
      return { cv, title: it.title || (t && t.name) || 'Nouvelle vidéo' };
    },
    async programme(p){
      const L = PROG.list(), prog = (p.prog && PROG.get(p.prog)) || L[0]; if (!prog) throw new Error('aucun programme : crée-le dans l’onglet « 🗓 Sommaire hebdo »');
      if (!p.prog) p.prog = prog.id; await PROG.preload(prog);
      return { prog, watch: (prog.watch || []).slice(0, 10), port: (prog.port || []).slice(0, 10) };
    },
    async garde(p){
      const its = (p.items || []).slice(0, 8); if (!its.length) throw new Error('ajoute des entreprises dans les réglages (recherche TradingView)');
      const stats = {};
      await Promise.all(its.map(async it => { const st0 = {}; try { await ensureLogo(it); if (it.logoid) await img(tvLogo(it.logoid)); } catch(e){}
        try { await history(it.sym); st0.p1 = perf(it, 1); } catch(e){}
        try { const sn = await tvFetchSnapshot(it.sym, true); st0.yld = isNum(sn.dividends_yield_current) ? sn.dividends_yield_current : null; st0.per = isNum(sn.price_earnings_ttm) ? sn.price_earnings_ttm : null; } catch(e){}
        stats[it.sym] = st0; }));
      await Promise.all(['pouce', 'facepalm', 'loupe', 'couronne'].map(k => img(stkUrl(k))));
      return { stats };
    }
  };

  /* --- dessin (1080×1920) --- */
  const clamp = v => Math.max(0, Math.min(1, v)), segp = (p, a, b) => clamp((p - a) / (b - a)), ease = q => 1 - Math.pow(1 - q, 3), back = q => { const c = 1.6; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); };
  function R2(X, Yy, w, h, r){ sx.beginPath(); sx.moveTo(X + r, Yy); sx.arcTo(X + w, Yy, X + w, Yy + h, r); sx.arcTo(X + w, Yy + h, X, Yy + h, r); sx.arcTo(X, Yy + h, X, Yy, r); sx.arcTo(X, Yy, X + w, Yy, r); sx.closePath(); }
  function T2(s, X, Yy, size, color, align = 'center', font = AF, w = 400){ sx.font = `${w} ${size}px ${font}`; sx.fillStyle = color; sx.textAlign = align; sx.textBaseline = 'alphabetic'; sx.fillText(s, X, Yy); }
  function fit2(s, size, max, font = AF, w = 400){ sx.font = `${w} ${size}px ${font}`; let z = size; while (sx.measureText(s).width > max && z > 10){ z -= 2; sx.font = `${w} ${z}px ${font}`; } return z; }
  function hl2(s, cx, cy, size){ s = up(s); size = fit2(s, size, 960); sx.font = `400 ${size}px ${AF}`; const w = sx.measureText(s).width + size * 0.5, h = size * 1.18; R2(cx - w / 2, cy - h * 0.78, w, h, size * 0.14); sx.fillStyle = C.hlBg; sx.fill(); T2(s, cx, cy + size * 0.08, size, C.hlInk); }
  function wrap(s, maxW, size, font = BF, w = 700){ sx.font = `${w} ${size}px ${font}`; const out = []; let cur = ''; String(s || '').split(/\s+/).filter(Boolean).forEach(wd => { const t = cur ? cur + ' ' + wd : wd; if (sx.measureText(t).width > maxW && cur){ out.push(cur); cur = wd; } else cur = t; }); if (cur) out.push(cur); return out; }
  function para(s, X, Yy, maxW, size, color, align = 'center', font = BF, w = 700, lh = 1.24){ const L = wrap(s, maxW, size, font, w); L.forEach((l, i) => T2(l, X, Yy + i * size * lh, size, color, align, font, w)); return L.length * size * lh; }
  // titre Anton en capitales, sur 1 à 3 lignes, taille réduite jusqu'à tenir
  function title(s, cx, y, size, maxLines = 3, color = C.ink){ s = up(s); let z = size, L = wrap(s, 980, z, AF, 400); while (L.length > maxLines && z > 40){ z -= 6; L = wrap(s, 980, z, AF, 400); } L.forEach((l, i) => T2(l, cx, y + i * z * 1.05, z, color)); return L.length * z * 1.05; }
  function logo2(it, cx, cy, r, ring){ sx.save(); sx.beginPath(); sx.arc(cx, cy, r, 0, 7); sx.closePath();
    if (it === 'CASH'){ sx.fillStyle = C.track; sx.fill(); T2('€', cx, cy + r * 0.36, r * 1.05, C.ink, 'center', BF, 800); }
    else if (it === 'WOLF'){ sx.fillStyle = '#1C1813'; sx.fill(); sx.clip(); const im = imgNow('data/wolf-tete.png'); if (im) sx.drawImage(im, cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64); }
    else if (it === 'CAC' || it === 'SPX'){ sx.fillStyle = C.track; sx.fill(); T2(it === 'CAC' ? 'CAC' : 'S&P', cx, cy + r * 0.22, r * 0.62, C.ink, 'center', BF, 800); }
    else { sx.fillStyle = '#fff'; sx.fill(); sx.clip(); const im = imgNow(it && it.logoid ? tvLogo(it.logoid) : (it && it.logoUrl) || ''); if (im){ const k2 = it.logoid ? 1 : 0.8; sx.drawImage(im, cx - r * k2, cy - r * k2, 2 * r * k2, 2 * r * k2); } else T2(up((it && it.name) || '?').slice(0, 1), cx, cy + r * 0.35, r, '#333', 'center', AF); }
    sx.restore(); if (ring){ sx.beginPath(); sx.arc(cx, cy, r + 5, 0, 7); sx.strokeStyle = C.gold; sx.lineWidth = 5; sx.stroke(); } }
  // sticker animé : « pop » à l'entrée, puis flotte (ou tremble pour la panique) ; figé quand l'écran est figé (le temps tt ne bouge plus)
  function stk(k, cx, cy, size, p, mode){ const u = stkUrl(k); if (!u) return; const im = imgNow(u); if (!im){ if (!IMGC[u]) img(u); return; }
    mode = mode || (/panique|choque|decourage|triste|facepalm/.test(k) ? 'shake' : 'float');
    const b = back(segp(p, 0, 0.35)); if (b <= 0) return; const rot = mode === 'shake' ? Math.sin(tt * 22) * 0.09 : Math.sin(tt * 1.7) * 0.04, dy = mode === 'shake' ? 0 : Math.sin(tt * 2.3) * 12;
    const r = im.width / im.height, w = r >= 1 ? size : size * r, h = r >= 1 ? size / r : size;
    sx.save(); sx.translate(cx, cy + dy); sx.rotate(rot); sx.scale(b, b); sx.drawImage(im, -w / 2, -h / 2, w, h); sx.restore(); }
  const col = v => v >= 0 ? C.green : C.red;
  function region(){ if (LAY === 'bulle' && getCfg().fmt === 'annonce') return { x: 0, y: 415, w: 1080, h: 1145, k: 1 }; if (LAY === 'split') return { x: 0, y: 748, w: 1080, h: 850, k: 0.76, cy: 712 /* cy : début de la zone visible, les titres du haut n'y sont plus coupés */ }; if (LAY === 'bulle') return { x: 0, y: 110, w: 1080, h: 1170, k: 1 }; return { x: 0, y: 150, w: 1080, h: 1330, k: 1.05 }; }
  // bulle de la webcam : à droite par défaut (en bas à gauche, YouTube écrit le titre et la chaîne par-dessus) ;
  // jamais sous les boutons YouTube (x > 930). Short « Nouvelle vidéo » : ta tête en haut, au centre.
  function bubble(){ const c = getCfg(); if (c.fmt === 'annonce') return { x: 400, y: 115, d: 280 };
    const P = { g: { x: 70, y: 1300, d: 300, tx: 400, ty: 1430, al: 'left' }, c: { x: 390, y: 1280, d: 300 }, d: { x: 610, y: 1270, d: 300, tx: 70, ty: 1410, al: 'left' }, h: { x: 610, y: 1110, d: 300, tx: 70, ty: 1250, al: 'left' } };
    return P[c.bpos] || P.d; }
  function camDraw(X, Yy, w, h, round, rad){
    sx.save(); sx.beginPath(); if (round) sx.arc(X + w / 2, Yy + h / 2, w / 2, 0, 7); else if (rad) R2(X, Yy, w, h, rad); else sx.rect(X, Yy, w, h); sx.clip();
    if (camVideo && camVideo.readyState >= 2){ const vw = camVideo.videoWidth, vh = camVideo.videoHeight, k = Math.max(w / vw, h / vh); sx.translate(X + w / 2, Yy + h / 2); sx.scale(-1, 1); sx.drawImage(camVideo, -vw * k / 2, -vh * k / 2, vw * k, vh * k); }
    else { const g = sx.createLinearGradient(0, Yy, 0, Yy + h); g.addColorStop(0, C.cam1); g.addColorStop(1, C.cam2); sx.fillStyle = g; sx.fillRect(X, Yy, w, h); T2('WEBCAM', X + w / 2, Yy + h / 2 + 12, round ? 30 : 40, 'rgba(255,255,255,.5)', 'center', BF, 800); }
    sx.restore(); }
  function screenDraw(X, Yy, w, h){
    sx.save(); R2(X, Yy, w, h, 22); sx.clip(); sx.fillStyle = '#0b0c0e'; sx.fillRect(X, Yy, w, h);
    if (scrVideo && scrVideo.readyState >= 2){ const p = fc().p, z = Math.max(1, +p.zoom || 1), vw = scrVideo.videoWidth, vh = scrVideo.videoHeight;
      const sw = vw / z, sh = vh / z, fx = { c: 0.5, hg: 0, hd: 1, bg: 0, bd: 1, h: 0.5, b: 0.5, g: 0, d: 1 }[p.focus] ?? 0.5, fy = { c: 0.5, hg: 0, hd: 0, bg: 1, bd: 1, h: 0, b: 1, g: 0.5, d: 0.5 }[p.focus] ?? 0.5;
      const sxx = (vw - sw) * fx, syy = (vh - sh) * fy, k = Math.min(w / sw, h / sh), dw = sw * k, dh = sh * k; sx.drawImage(scrVideo, sxx, syy, sw, sh, X + (w - dw) / 2, Yy + (h - dh) / 2, dw, dh); }
    else { T2('TON ECRAN', X + w / 2, Yy + h / 2, 70, 'rgba(255,255,255,.35)'); T2('Bouton « Partager un écran » dans les réglages', X + w / 2, Yy + h / 2 + 60, 30, 'rgba(255,255,255,.35)', 'center', BF, 700); }
    sx.restore(); sx.lineWidth = 5; sx.strokeStyle = C.gold; R2(X, Yy, w, h, 22); sx.stroke(); }
  function cards(list, y0, maxH, p, Rg, opts = {}){   // liste de cartes révélées une à une
    const k = Rg.k, n = list.length; if (!n) return; let size = opts.size || 60 * k, H, Ls;
    for (;;){ Ls = list.map(s => wrap(s, 780, size)); H = Ls.reduce((a, L) => a + Math.max(1, L.length) * size * 1.24 + 44, 0) + (n - 1) * 18; if (H <= maxH || size < 26) break; size -= 3; }
    let y = y0; Ls.forEach((L, i) => { const h = Math.max(1, L.length) * size * 1.24 + 44, a = opts.reveal ? opts.reveal(i) : ease(segp(p, 0.1 + i * 0.22, 0.35 + i * 0.22)), cur = opts.cur === i;
      sx.save(); sx.globalAlpha *= (opts.dimOld && !cur ? 0.55 : 1) * a; sx.translate((1 - a) * 90, 0); sx.fillStyle = cur ? C.hlBg : C.card; R2(60, y, 960, h, 26); sx.fill();
      sx.beginPath(); sx.arc(124, y + h / 2, 34, 0, 7); sx.fillStyle = cur ? C.hlInk : C.gold; sx.fill(); T2(String(i + 1), 124, y + h / 2 + 15, 42, cur ? C.hlBg : '#fff', 'center', AF);
      L.forEach((l, j) => T2(l, 186, y + 22 + size * 0.92 + j * size * 1.24, size, cur ? C.hlInk : C.ink, 'left', BF, 700)); sx.restore(); y += h + 18; }); }

  // graphique de cours commun aux shorts Valorisation et Achat/Vente
  function pxFrame(S, Dd, box, extra){ const n = S.length, all = S.concat((extra || []).filter(isNum)), mn = Math.min(...all), mx = Math.max(...all), pad = (mx - mn) * 0.08 || 1, lo = mn - pad, hi = mx + pad;
    const px = i => box.x + box.w * i / Math.max(1, n - 1), py = v => box.y + box.h - box.h * (v - lo) / (hi - lo);
    sx.fillStyle = C.card; R2(box.x - 28, box.y - 36, box.w + 56, box.h + 100, 30); sx.fill();
    if (Dd && Dd.length){ T2(dS(Dd[0]), box.x, box.y + box.h + 50, 30, C.dim, 'left', BF, 700); T2(dS(Dd[n - 1]), box.x + box.w, box.y + box.h + 50, 30, C.dim, 'right', BF, 700); }
    return { n, px, py,
      curve(a, color, lw, from, to){ const i0 = from || 0, i1 = Math.min(to == null ? n - 1 : to, i0 + Math.max(1, Math.floor(a * ((to == null ? n - 1 : to) - i0)))); sx.strokeStyle = color; sx.lineWidth = lw; sx.lineJoin = 'round'; sx.lineCap = 'round'; sx.beginPath(); for (let i = i0; i <= i1; i++) i === i0 ? sx.moveTo(px(i), py(S[i])) : sx.lineTo(px(i), py(S[i])); sx.stroke(); return i1; } }; }
  function chipD(t0, X, Yy, size, bg, fg, align){ sx.font = `800 ${size}px ${BF}`; const w = sx.measureText(t0).width + size * 0.9, h = size * 1.5, L = align === 'right' ? X - w : align === 'center' ? X - w / 2 : X;
    R2(L, Yy - h / 2, w, h, h * 0.28); sx.fillStyle = bg; sx.fill(); T2(t0, L + size * 0.45, Yy + size * 0.36, size, fg, 'left', BF, 800); return { L, w, h }; }
  function drawHebdo(s, p, Rg){
    const d = DATA, k = Rg.k, Yf = f => Rg.y + Rg.h * f, cx = 540;
    if (s.k === 'hook'){ T2('WOLF PORTFOLIO', cx, Yf(0.15), 110 * k, C.ink); hl2('SEMAINE ' + d.week, cx, Yf(0.26), 78 * k); T2('CETTE SEMAINE', cx, Yf(0.355), 44 * k, C.dim, 'center', BF, 800);
      const v = d.wolf * ease(segp(p, 0.12, 0.55)); T2(sgn(v, 1), cx, Yf(0.6), fit2(sgn(v, 1), 290 * k, 960), col(d.wolf));
      sx.globalAlpha *= ease(segp(p, 0.5, 0.7)); T2('CAC 40 : ' + sgn(d.cac, 1) + '   ·   S&P 500 : ' + sgn(d.spx, 1), cx, Yf(0.74), 40 * k, C.ink2, 'center', BF, 700); }
    if (s.k === 'duel'){ T2('LA SEMAINE', cx, Yf(0.12), 96 * k, C.ink); hl2('WOLF VS INDICES', cx, Yf(0.22), 60 * k);
      const rows = [['WOLF', 'Wolf Portfolio', d.wolf], ['CAC', 'CAC 40', d.cac], ['SPX', 'S&P 500 (en €)', d.spx]], max = Math.max(...rows.map(r => Math.abs(r[2])), 0.1) * 1.05, axis = 380, span = 620;
      rows.forEach((r, i) => { const yy = Yf(0.38 + i * 0.18), a = ease(segp(p, 0.12 + i * 0.12, 0.55 + i * 0.12)); logo2(r[0], 130, yy, 58 * k, r[0] === 'WOLF');
        T2(r[1], 210, yy - 30 * k, 36 * k, C.ink2, 'left', BF, 700); T2(sgn(r[2] * a, 1), 1000, yy - 24 * k, 64 * k, col(r[2]), 'right');
        sx.fillStyle = C.track; R2(210, yy - 6 * k, 790, 44 * k, 22 * k); sx.fill(); const w = Math.max(6, (span - 30) * Math.abs(r[2]) / max * a), xs = r[2] >= 0 ? axis : axis - w;
        sx.fillStyle = col(r[2]); R2(xs, yy - 6 * k, w, 44 * k, 22 * k); sx.fill(); sx.fillStyle = C.ink; sx.fillRect(axis - 2, yy - 14 * k, 4, 60 * k); }); }
    if (s.k === 'since'){ T2('DEPUIS LE DEBUT', cx, Yf(0.11), 96 * k, C.ink); hl2(sgn(d.since.wolf, 1), cx, Yf(0.215), 78 * k); T2('base 100', cx, Yf(0.29), 32 * k, C.dim, 'center', BF, 700);
      const P = d.since.pts, L = 100, Rr = 790, top = Yf(0.36), bot = Yf(0.8), all = P.flat(), mn = Math.min(...all) - 1, mx = Math.max(...all) + 1;
      const px = i => L + (Rr - L) * i / Math.max(1, P.length - 1), py = v => bot - (bot - top) * (v - mn) / (mx - mn);
      sx.strokeStyle = C.track; sx.lineWidth = 2; sx.setLineDash([8, 10]); sx.beginPath(); sx.moveTo(L, py(100)); sx.lineTo(Rr, py(100)); sx.stroke(); sx.setLineDash([]);
      const a = ease(segp(p, 0.08, 0.8)), n = Math.max(1, Math.floor(a * (P.length - 1)));
      const series = [[2, C.line3, 5, 'S&P 500', d.since.spx], [1, C.line2, 5, 'CAC 40', d.since.cac], [0, C.gold, 11, 'Wolf', d.since.wolf]];
      series.forEach(([c, color, lw]) => { sx.strokeStyle = color; sx.lineWidth = lw; sx.lineJoin = 'round'; sx.lineCap = 'round'; sx.beginPath(); for (let i = 0; i <= n; i++){ const v = P[i][c]; i ? sx.lineTo(px(i), py(v)) : sx.moveTo(px(i), py(v)); } sx.stroke(); });
      sx.globalAlpha *= ease(segp(p, 0.75, 0.9));
      const ends = series.map(s0 => ({ y: py(P[P.length - 1][s0[0]]), s: s0 })).sort((a2, b2) => a2.y - b2.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 84 * k) ends[i].y = ends[i - 1].y + 84 * k;
      ends.forEach(e => { sx.fillStyle = e.s[1]; sx.beginPath(); sx.arc(Rr, py(P[P.length - 1][e.s[0]]), e.s[2] + 4, 0, 7); sx.fill(); T2(e.s[3], Rr + 22, e.y - 4, 26 * k, C.dim, 'left', BF, 700); T2(sgn(e.s[4], 1), Rr + 22, e.y + 30, 36 * k, e.s[1] === C.gold ? C.gold : C.ink2, 'left'); }); }
    if (s.k === 'op' && d.op){ const o = d.op; T2("L'OPERATION", cx, Yf(0.11), 96 * k, C.ink); hl2('DE LA SEMAINE', cx, Yf(0.21), 60 * k);
      const b = back(segp(p, 0.05, 0.4)); sx.save(); sx.translate(cx, Yf(0.385)); sx.scale(b, b); logo2(o.item, 0, 0, 110 * k, true); sx.restore();
      sx.globalAlpha *= ease(segp(p, 0.2, 0.4)); T2(up(o.nom), cx, Yf(0.56), fit2(up(o.nom), 76 * k, 940), C.ink);
      const lab = o.type === 'SELL' ? (o.all ? 'VENTE TOTALE' : 'VENTE') : 'ACHAT'; sx.font = `800 ${34 * k}px ${BF}`; const tw = sx.measureText(lab).width + 44; R2(cx - tw / 2, Yf(0.595), tw, 58 * k, 29 * k); sx.fillStyle = o.type === 'SELL' ? C.red : C.green; sx.fill(); T2(lab, cx, Yf(0.595) + 40 * k, 34 * k, '#fff', 'center', BF, 800);
      if (o.type === 'SELL'){ const v = o.perf * ease(segp(p, 0.35, 0.75)); T2(sgn(v, 1), cx, Yf(0.82), 190 * k, col(o.perf)); T2('dividendes compris · ' + (o.days < 45 ? Math.round(o.days) + ' jours' : Math.round(o.days / 30.4) + ' mois'), cx, Yf(0.885), 34 * k, C.ink2, 'center', BF, 700); }
      else T2('le ' + dt(o.date).toLocaleDateString('fr-FR'), cx, Yf(0.8), 60 * k, C.ink2, 'center', BF, 800); }
    if (s.k === 'topflop'){ T2('TOP & FLOP', cx, Yf(0.11), 104 * k, C.ink); hl2('DE LA SEMAINE', cx, Yf(0.21), 60 * k);
      const top0 = Yf(0.29), lab = 56 * k, gap = 26 * k, step = Math.min(100 * k, (Rg.h * 0.69 - 2 * lab - gap) / 6), rh = step * 0.86;
      const block = (list, y0, label, c, off) => { T2(label, 90, y0 + lab * 0.7, 40 * k, c, 'left'); list.forEach((r, i) => { const a = ease(segp(p, 0.12 + i * 0.08 + off, 0.4 + i * 0.08 + off)), yy = y0 + lab + i * step;
        sx.save(); sx.globalAlpha *= a; sx.translate((1 - a) * -80, 0); sx.fillStyle = C.card; R2(80, yy, 920, rh, rh / 2); sx.fill(); logo2(r, 80 + rh / 2, yy + rh / 2, rh * 0.4);
        T2(r.name, 80 + rh + 14 * k, yy + rh * 0.62, fit2(r.name, 38 * k, 560, BF, 700), C.ink, 'left', BF, 700); T2(sgn(r.v, 1), 980, yy + rh * 0.7, 54 * k, col(r.v), 'right'); sx.restore(); }); };
      block(d.top, top0, '▲ TOP', C.green, 0); if (d.flop.length) block(d.flop, top0 + lab + 3 * step + gap, '▼ FLOP', C.red, 0.25); }
    if (s.k === 'compo'){ T2('COMPOSITION', cx, Yf(0.11), 100 * k, C.ink); hl2('DU WOLF', cx, Yf(0.21), 60 * k);
      const cy = Yf(0.53), r0 = 225 * k, r1 = 140 * k, a = ease(segp(p, 0.05, 0.6)), cols = ['#C98516', '#4A86C5', '#1B9660', '#B06BD0', '#E07A3A', '#3AA7B8', '#CF3E48', '#8F7A5A', '#6E7F96'];
      let ang = -Math.PI / 2; const parts = d.compo.map(c2 => [c2, c2.w]).concat(d.cashW > 0.5 ? [['CASH', d.cashW]] : []);
      parts.forEach(([it, v], i) => { const sw = 2 * Math.PI * v / 100 * a; sx.beginPath(); sx.arc(cx, cy, r0, ang, ang + sw); sx.arc(cx, cy, r1, ang + sw, ang, true); sx.closePath(); sx.fillStyle = it === 'CASH' ? C.track : cols[i % cols.length]; sx.fill(); sx.strokeStyle = C.bg; sx.lineWidth = 4; sx.stroke();
        if (a > 0.95 && v >= 5){ const m = ang + sw / 2, la = ease(segp(p, 0.55 + i * 0.03, 0.7 + i * 0.03)); sx.save(); sx.globalAlpha *= la; logo2(it, cx + Math.cos(m) * (r0 + 72 * k), cy + Math.sin(m) * (r0 + 72 * k), 46 * k); sx.restore(); } ang += sw; });
      const b = back(segp(p, 0.4, 0.65)), im = imgNow('data/wolf-tete.png'); if (im){ sx.save(); sx.translate(cx, cy); sx.scale(b, b); sx.drawImage(im, -100 * k, -100 * k, 200 * k, 200 * k); sx.restore(); }
      sx.globalAlpha *= ease(segp(p, 0.7, 0.85)); T2(fr(d.cashW) + ' % EN LIQUIDITES', cx, Yf(0.915), 58 * k, C.ink); T2(d.compo.length + ' lignes en portefeuille', cx, Yf(0.965), 32 * k, C.dim, 'center', BF, 700); }
    if (s.k === 'end'){ const im = imgNow('data/wolf-tete.png'); if (im){ const b = back(segp(p, 0, 0.35)); sx.save(); sx.translate(cx, Yf(0.28)); sx.scale(b, b); sx.drawImage(im, -170 * k, -170 * k, 340 * k, 340 * k); sx.restore(); }
      sx.globalAlpha *= ease(segp(p, 0.2, 0.45)); T2('ANALYSE COMPLETE', cx, Yf(0.58), 104 * k, C.ink); hl2('CE SAMEDI', cx, Yf(0.69), 84 * k); T2('Abonne-toi pour la semaine ' + (d.week + 1), cx, Yf(0.81), 40 * k, C.ink2, 'center', BF, 700); }
  }
  function drawFin(p, Rg, pp){ const k = Rg.k, Yf = f => Rg.y + Rg.h * f, im = imgNow('data/wolf-tete.png');
    if (im){ const b = back(segp(p, 0, 0.35)); sx.save(); sx.translate(540, Yf(0.27)); sx.scale(b, b); sx.drawImage(im, -160 * k, -160 * k, 320 * k, 320 * k); sx.restore(); }
    sx.globalAlpha *= ease(segp(p, 0.2, 0.45)); T2('ABONNE-TOI', 540, Yf(0.56), 120 * k, C.ink); hl2(pp.fin || 'Pour la suite', 540, Yf(0.67), 70 * k); T2('Wolf Academy Invest', 540, Yf(0.78), 40 * k, C.ink2, 'center', BF, 700); }
  // ---------- « Vérité du loup » ----------
  function vtParse(l){ l = String(l || '').trim(); let face = false; if (l[0] === '@'){ face = true; l = l.slice(1).trim(); }
    const m = l.match(/\[([^\]]+)\]/), tag = m ? m[1].trim() : '', txt = l.replace(/\[([^\]]+)\]/, ' ').replace(/\s+/g, ' ').trim(); return { face, tag, txt }; }
  const VT_FIGS = { RESULTAT: ['BENEFICE NET SUR 12 MOIS', sn => isNum(sn.net_margin_ttm) && isNum(sn.total_revenue_ttm) ? sn.net_margin_ttm / 100 * sn.total_revenue_ttm : null, 'money', 'sign'],
    MARGE: ['MARGE NETTE', sn => sn.net_margin_ttm, 'pct', 'sign'], FCF: ['CASH LIBRE SUR 12 MOIS', sn => sn.free_cash_flow_ttm, 'money', 'sign'],
    CA: ['CHIFFRE D’AFFAIRES SUR 12 MOIS', sn => sn.total_revenue_ttm, 'money', ''], CROISSANCE: ['CROISSANCE DU CA SUR 1 AN', sn => sn.total_revenue_yoy_growth_ttm, 'spct', 'sign'],
    PER: ['PER', sn => sn.price_earnings_ttm, 'per', ''], DETTE: ['DETTE NETTE', sn => sn.net_debt_fq, 'money', ''], CAPI: ['CAPITALISATION', sn => sn.market_cap_basic, 'money', ''],
    RENDEMENT: ['RENDEMENT DU DIVIDENDE', sn => sn.dividends_yield_current, 'pct', ''], '1AN': ['EN BOURSE SUR 1 AN', (sn, d) => d.perf1y, 'spct', 'sign'] };
  const VT_ALIAS = { BENEFICE: 'RESULTAT', BENEFICES: 'RESULTAT', RESULTATNET: 'RESULTAT', MARGENETTE: 'MARGE', CASH: 'FCF', CASHFLOW: 'FCF', CHIFFREDAFFAIRES: 'CA', CROISS: 'CROISSANCE', BOURSE: '1AN', CAPITALISATION: 'CAPI', DIVIDENDE: 'RENDEMENT' };
  function vtMoney(v, ccy){ const c = ccy === 'EUR' ? '€' : ccy === 'USD' ? '$' : ccy === 'GBP' ? '£' : ccy === 'CHF' ? 'CHF' : (ccy || ''), a = Math.abs(v), g = v < 0 ? '−' : '';
    return a >= 1e9 ? g + fr(a / 1e9, a >= 1e11 ? 0 : 1) + ' Md' + c : a >= 1e6 ? g + fr(a / 1e6, 0) + ' M' + c : g + fr(a, 0) + ' ' + c; }
  function vtFig(tag, d){ if (!tag) return null;
    if (tag[0] === '='){ const [v, l] = tag.slice(1).split('|'); return { label: up((l || '').trim()), text: () => (v || '').trim(), color: C.ink }; }
    let key = up(tag).replace(/[^A-Z0-9]/g, ''); key = VT_ALIAS[key] || key; const F = VT_FIGS[key]; if (!F) return null;
    if (!d || !d.co) return { label: up(tag), text: () => 'CHOISIS UNE ENTREPRISE', color: C.dim, small: true };
    const v = F[1](d.sn || {}, d), ccy = (d.sn && d.sn.currency) || 'EUR';
    if (F[2] === 'per' && (!isNum(v) || v <= 0)) return { label: 'PER', text: () => 'PAS DE BENEFICE', color: C.red };
    if (!isNum(v)) return { label: F[0], text: () => 'NON PUBLIE', color: C.dim, small: true };
    const fmt = F[2] === 'money' ? x => vtMoney(x, ccy) : F[2] === 'pct' ? x => fr(x, 1) + ' %' : F[2] === 'spct' ? x => sgn(x, 1) : x => fr(x, 1);
    return { label: F[0] + (d.name ? ' · ' + up(d.name) : ''), text: q => fmt(v * q), color: F[3] === 'sign' ? (v < 0 ? C.red : C.green) : C.ink }; }
  // texte riche : *mots* surlignés ; renvoie la mise en page (lignes de mots) à la plus grande taille qui tient
  function vtLayout(txt, maxW, maxH, z0, maxL){ const toks = []; let hl = false; up(txt).split(/\s+/).filter(Boolean).forEach(w => { let h = hl; if (w[0] === '*'){ h = true; w = w.slice(1); } const close = w.includes('*'); w = w.replace(/\*/g, ''); if (w) toks.push({ w, h }); hl = close ? false : h; });
    for (let z = z0; z >= 40; z -= 6){ sx.font = `400 ${z}px ${AF}`; const sp = sx.measureText(' ').width, L = []; let cur = [], cw = 0;
      toks.forEach(t => { const tw = sx.measureText(t.w).width + (t.h ? z * 0.3 : 0); if (cur.length && cw + sp + tw > maxW){ L.push({ ws: cur, w: cw }); cur = []; cw = 0; } cur.push(Object.assign({ tw }, t)); cw += (cur.length > 1 ? sp : 0) + tw; });
      if (cur.length) L.push({ ws: cur, w: cw }); if ((L.length <= maxL && L.length * z * 1.14 <= maxH) || z - 6 < 40) return { L, z, sp, n: toks.length }; } }
  function vtText(txt, cx, y0, y1, z0, maxW, p, o = {}){ const M = vtLayout(txt, maxW, y1 - y0, z0, o.maxL || 6); if (!M) return; const { L, z, sp, n } = M, lh = z * 1.14, step = Math.min(0.06, 0.45 / Math.max(1, n));
    let y = (o.bottom ? y1 - L.length * lh : y0 + (y1 - y0 - L.length * lh) / 2) + z * 0.88, j = 0;
    L.forEach(l => { let x = cx - l.w / 2; l.ws.forEach((t, ti) => { const nx = l.ws[ti + 1]; const a = ease(segp(p, j * step, j * step + 0.14)); j++; sx.save(); sx.globalAlpha *= a; sx.translate(0, (1 - a) * 18);
      if (t.h){ sx.fillStyle = C.hlBg; R2(x - (ti && l.ws[ti - 1].h ? 2 : 0), y - z * 0.86, t.tw + (nx && nx.h ? sp + 4 : 0), z * 1.06, z * 0.12); sx.fill(); }
      sx.font = `400 ${z}px ${AF}`; sx.textAlign = 'left'; sx.textBaseline = 'alphabetic'; const tx = x + (t.h ? z * 0.15 : 0);
      if (o.stroke && !t.h){ sx.lineWidth = z * 0.14; sx.lineJoin = 'round'; sx.strokeStyle = 'rgba(0,0,0,.85)'; sx.strokeText(t.w, tx, y); }
      sx.fillStyle = t.h ? C.hlInk : (o.color || C.ink); sx.fillText(t.w, tx, y); sx.restore(); x += t.tw + sp; }); y += lh; }); }
  function vtFigCard(fig, X, Yy, W, H, p, dark){ const a = ease(segp(p, 0.25, 0.5)); if (a <= 0) return; sx.save(); sx.globalAlpha *= a; sx.translate(0, (1 - a) * 40);
    sx.fillStyle = dark ? 'rgba(10,11,13,.72)' : C.card; R2(X, Yy, W, H, 30); sx.fill();
    if (fig.label) T2(fig.label, X + W / 2, Yy + H * 0.24, fit2(fig.label, 40 * H / 360, W - 60, BF, 800), dark ? 'rgba(255,255,255,.85)' : C.dim, 'center', BF, 800);
    const t = fig.text(ease(segp(p, 0.3, 0.75))), zz = fit2(t, (fig.small ? 90 : 190) * H / 360, W - 80); T2(t, X + W / 2, Yy + H * (fig.label ? 0.74 : 0.62), zz, dark && fig.color === C.ink ? '#fff' : fig.color); sx.restore(); }
  function vtFaceOf(s){ if (getCfg().fmt !== 'verite' || !s || !/^p\d$/.test(s.k)) return null; const pp = fc().p, L = vtParse(lines(pp.phrases)[+s.k.slice(1) - 1]); return (L.face || (pp.face === '1' && !L.tag)) ? L : null; }
  function vtFaceDraw(L, p){   // face caméra : ta webcam plein écran, la marque discrète en haut, la phrase en sous-titre (hors des zones cachées par YouTube)
    camDraw(0, 0, 1080, 1920, false); const g = sx.createLinearGradient(0, 1000, 0, 1600); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); sx.fillStyle = g; sx.fillRect(0, 1000, 1080, 920);
    const gt = sx.createLinearGradient(0, 0, 0, 260); gt.addColorStop(0, 'rgba(0,0,0,.45)'); gt.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gt; sx.fillRect(0, 0, 1080, 260);
    const im = imgNow('data/wolf-tete.png'); if (im) sx.drawImage(im, 52, 82, 70, 70); T2('WOLF ACADEMY', 136, 118, 38, '#fff', 'left'); T2('INVEST · LA BOURSE, SIMPLEMENT', 136, 146, 20, 'rgba(255,255,255,.82)', 'left', BF, 800);
    const d = DATA || {}; if (d.co){ sx.save(); sx.globalAlpha = 0.95; logo2(d.co, 970, 117, 42, true); sx.restore(); }
    const fig = vtFig(L.tag, d); if (fig) vtFigCard(fig, 90, 250, 900, 300, p, true);
    if (L.txt) vtText(L.txt, 470, 1150, 1540, 104, 820, p, { bottom: true, stroke: true, color: '#fff', maxL: 4 }); }
  // le dessin des autres modèles : chaque scène a sa mise en page, l'entrée est animée sur la durée de la scène
  function drawFmt(f, s, p, Rg){
    const d = DATA, pp = fc().p, k = Rg.k, Yf = q => Rg.y + Rg.h * q, cx = 540;
    if (s.k === 'fin') return drawFin(p, Rg, pp);
    if (DRAW2[f]) return DRAW2[f](s.k, p, Rg, pp, pp.nomA ? Object.assign({}, d, { name: pp.nomA }) : d);
    if (f === 'ecran' && s.k === 'titre'){ title(pp.titre, cx, Yf(0.18), 130 * k, 3); sx.save(); sx.globalAlpha *= ease(segp(p, 0.2, 0.45)); if (pp.sous) hl2(pp.sous, cx, Yf(0.47), 70 * k); sx.restore(); stk(pp.sticker, cx, Yf(0.75), 380 * k, segp(p, 0.3, 1)); }
    if (f === 'verite'){
      const i = +s.k.slice(1) - 1, L = vtParse(lines(pp.phrases)[i]), fig = vtFig(L.tag, d);
      if (d.co){ const b = back(segp(p, 0, 0.3)); sx.save(); sx.translate(cx, Yf(0.075)); sx.scale(b, b); logo2(d.co, 0, 0, 56 * k, true); sx.restore(); }
      const y0 = Yf(d.co ? 0.15 : 0.08);
      if (fig && !L.txt) vtFigCard(fig, 60, Yf(0.3), 960, Rg.h * 0.4, p);
      else if (fig){ vtText(L.txt, cx, y0, Yf(0.56), 140 * k, 940, p); vtFigCard(fig, 60, Yf(0.6), 960, Rg.h * 0.32, p); }
      else { vtText(L.txt, cx, y0, Yf(i === 0 && pp.sticker ? 0.62 : 0.9), 150 * k, 940, p); if (i === 0 && pp.sticker) stk(pp.sticker, cx, Yf(0.8), 330 * k, segp(p, 0.3, 1)); } }
    if (f === 'explique'){
      const pts = lines(pp.points);
      if (s.k === 'titre'){ let y = Yf(0.12); if (pp.co){ const b = back(segp(p, 0, 0.35)); sx.save(); sx.translate(cx, y); sx.scale(b, b); logo2(pp.co, 0, 0, 80 * k, true); sx.restore(); y += 150 * k; }
        const h = title(pp.titre, cx, y, 120 * k, 3); sx.save(); sx.globalAlpha *= ease(segp(p, 0.25, 0.5)); if (pp.sous) hl2(pp.sous, cx, y + h + 30 * k, 64 * k); sx.restore(); stk(pp.sticker, cx, Yf(0.76), 380 * k, segp(p, 0.35, 1)); }
      else { const i = +s.k.slice(1) - 1; T2(up(pp.titre).slice(0, 60), cx, Yf(0.07), fit2(up(pp.titre).slice(0, 60), 64 * k, 960), C.ink);
        cards(pts.slice(0, i + 1), Yf(0.12), Rg.h * 0.78, p, Rg, { cur: i, dimOld: true, reveal: j => j < i ? 1 : ease(segp(p, 0, 0.5)) }); } }
    if (f === 'chute' || f === 'monte'){
      const UP = f === 'monte', CC = UP ? C.green : C.red, co = d.co, dropTxt = sgn(d.drop * (s.k === 'hook' ? ease(segp(p, 0.15, 0.7)) : 1), 0);
      if (s.k === 'hook'){ const b = back(segp(p, 0, 0.3)); sx.save(); sx.translate(cx, Yf(0.1)); sx.scale(b, b); logo2(co, 0, 0, 78 * k, true); sx.restore();
        T2(up(d.name), cx, Yf(0.25), fit2(up(d.name), 84 * k, 960), C.ink); T2(dropTxt, cx, Yf(0.5), fit2(dropTxt, 260 * k, 980), CC);
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.55, 0.75)); hl2(UP ? 'depuis son plus bas' : 'depuis son plus haut', cx, Yf(0.56), 58 * k); sx.restore(); stk(pp.sticker, cx, Yf(0.8), 360 * k, segp(p, 0.4, 1)); }
      if (s.k === 'graph'){ logo2(co, 130, Yf(0.07), 54 * k); T2(up(d.name), 205, Yf(0.07) + 22 * k, fit2(up(d.name), 64 * k, 560), C.ink, 'left'); T2(sgn(d.drop, 0), 1000, Yf(0.07) + 24 * k, 72 * k, CC, 'right');
        const S = d.S, n = S.length, X0 = 70, W = 940, top = Yf(0.2), bot = Yf(0.8), mn = Math.min(...S) * 0.96, mx = Math.max(...S) * 1.03, px = i => X0 + W * i / (n - 1), py = v => bot - (bot - top) * (v - mn) / (mx - mn);
        const a = ease(segp(p, 0, 0.75)), m = Math.max(1, Math.floor(a * (n - 1)));
        sx.fillStyle = C.card; R2(40, top - 40, 1000, bot - top + 80, 26); sx.fill();
        sx.strokeStyle = C.ink; sx.lineWidth = 7; sx.lineJoin = 'round'; sx.beginPath(); for (let i = 0; i <= Math.min(m, d.im); i++) i ? sx.lineTo(px(i), py(S[i])) : sx.moveTo(px(i), py(S[i])); sx.stroke();
        if (m > d.im){ sx.strokeStyle = CC; sx.lineWidth = 10; sx.beginPath(); for (let i = d.im; i <= m; i++) i === d.im ? sx.moveTo(px(i), py(S[i])) : sx.lineTo(px(i), py(S[i])); sx.stroke(); }
        if (m >= d.im){ sx.setLineDash([14, 12]); sx.lineWidth = 4; sx.strokeStyle = CC; sx.beginPath(); sx.moveTo(px(d.im), py(d.max)); sx.lineTo(px(n - 1), py(d.max)); sx.stroke(); sx.setLineDash([]);
          sx.fillStyle = C.ink; sx.beginPath(); sx.arc(px(d.im), py(d.max), 13, 0, 7); sx.fill(); T2((UP ? 'PLUS BAS ' : 'PLUS HAUT ') + money(d.max, d.ccy), Math.min(Math.max(px(d.im), 300), 760), py(d.max) + (UP ? 62 : -26), 38 * k, C.ink, 'center', BF, 800); }
        if (a > 0.98){ sx.fillStyle = CC; sx.beginPath(); sx.arc(px(n - 1), py(d.last), 15, 0, 7); sx.fill(); T2(money(d.last, d.ccy), px(n - 1) - 20, py(d.last) + (UP ? -34 : 62), 46 * k, CC, 'right', BF, 800); }
        T2((d.yrs >= 1 ? 'sur ' + Math.round(d.yrs) + ' an' + (Math.round(d.yrs) > 1 ? 's' : '') : 'sur 1 an') + ' · cours TradingView', cx, Yf(0.88), 32 * k, C.dim, 'center', BF, 700); }
      if (s.k === 'raisons'){ T2('POURQUOI', cx, Yf(0.09), 120 * k, C.ink); hl2(UP ? 'CA MONTE ?' : 'CA CHUTE ?', cx, Yf(0.19), 70 * k); cards(lines(pp.raisons), Yf(0.27), Rg.h * 0.66, p, Rg); }
      if (s.k === 'question'){ logo2(co, cx, Yf(0.065), 58 * k, true); title(pp.question, cx, Yf(0.27), 120 * k, 2); stk(pp.sticker2, cx, Yf(0.56), 360 * k, segp(p, 0.15, 1));
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.45, 0.7)); if (pp.verdict) hl2(pp.verdict, cx, Yf(0.83), 60 * k); sx.restore(); } }
    if (f === 'valo'){
      const it = d.item;
      if (d.S && ['gcours', 'pess', 'real', 'opt', 'verdict'].includes(s.k)){ drawValoChart(d, s.k, p, Rg, pp); return; }
      if (s.k === 'graph' && d.S){   // le cours, puis chaque scénario devient une ligne horizontale (plus de zone d'achat −20 %, retirée le 2026-12-20)
        logo2(it, 120, Yf(0.06), 52 * k); T2(up(d.nom), 190, Yf(0.06) + 20 * k, fit2(up(d.nom), 60 * k, 820), C.ink, 'left'); hl2('Sur le graphique', cx, Yf(0.155), 60 * k);
        const S = d.S, n = S.length, order = ['pess', 'real', 'opt'], lab = { pess: 'PESSIMISTE', real: 'REALISTE', opt: 'OPTIMISTE' }, cc = { pess: C.red, real: C.line3, opt: C.green };
        const vals = S.concat(order.map(z => d.sc[z]).filter(isNum));
        const mn = Math.min(...vals) * 0.94, mx = Math.max(...vals) * 1.05, X0 = 60, W = 700, top = Yf(0.22), bot = Yf(0.9), px = i => X0 + W * i / (n - 1), py = v => bot - (bot - top) * (v - mn) / (mx - mn);
        sx.fillStyle = C.card; R2(30, top - 30, 1020, bot - top + 60, 26); sx.fill();
        const a = ease(segp(p, 0, 0.3)), m = Math.max(1, Math.floor(a * (n - 1)));
        sx.strokeStyle = C.ink; sx.lineWidth = 6; sx.lineJoin = 'round'; sx.beginPath(); for (let i = 0; i <= m; i++) i ? sx.lineTo(px(i), py(S[i])) : sx.moveTo(px(i), py(S[i])); sx.stroke();
        if (a > 0.98){ sx.fillStyle = C.ink; sx.beginPath(); sx.arc(px(n - 1), py(S[n - 1]), 12, 0, 7); sx.fill(); }
        const tags = [{ z: 'cours', v: d.cours, a: a > 0.98 ? 1 : 0 }].concat(order.filter(z => isNum(d.sc[z])).map((z, i) => ({ z, v: d.sc[z], a: ease(segp(p, 0.3 + i * 0.16, 0.42 + i * 0.16)) })));
        tags.forEach(t0 => { if (t0.z === 'cours' || t0.a <= 0) return; const yy = py(t0.v); sx.save(); sx.globalAlpha *= t0.a; sx.setLineDash([16, 12]); sx.strokeStyle = cc[t0.z]; sx.lineWidth = 5; sx.beginPath(); sx.moveTo(X0, yy); sx.lineTo(X0 + W * t0.a, yy); sx.stroke(); sx.setLineDash([]); sx.restore(); });
        const shown = tags.filter(t0 => t0.a > 0).map(t0 => Object.assign({ y: py(t0.v) }, t0)).sort((a2, b2) => a2.y - b2.y);
        for (let i = 1; i < shown.length; i++) if (shown[i].y - shown[i - 1].y < 74 * k) shown[i].y = shown[i - 1].y + 74 * k;
        shown.forEach(t0 => { const cl = t0.z === 'cours' ? C.ink : cc[t0.z]; sx.save(); sx.globalAlpha *= t0.a; sx.fillStyle = cl; R2(X0 + W + 14, t0.y - 32 * k, 270, 64 * k, 32 * k); sx.fill();
          T2(t0.z === 'cours' ? 'COURS' : lab[t0.z], X0 + W + 30, t0.y - 4 * k, 22 * k, t0.z === 'cours' ? C.bg : '#fff', 'left', BF, 800);
          T2(money(t0.v, d.ccy), X0 + W + 30, t0.y + 24 * k, 28 * k, t0.z === 'cours' ? C.bg : '#fff', 'left', BF, 800);
          if (t0.z !== 'cours' && isNum(pot(d, t0.z))) T2(sgn(pot(d, t0.z)), X0 + W + 272, t0.y + 24 * k, 24 * k, '#fff', 'right', BF, 800); sx.restore(); });
        T2('cours sur ' + d.gy + ' an' + (d.gy > 1 ? 's' : '') + ' · TradingView · scénarios de ma simulation', cx, bot + 70 * k, 26 * k, C.dim, 'center', BF, 700);
      }
      if (s.k === 'intro'){ const b = back(segp(p, 0, 0.3)); sx.save(); sx.translate(cx, Yf(0.17)); sx.scale(b, b); logo2(it, 0, 0, 120 * k, true); sx.restore();
        T2(up(d.nom), cx, Yf(0.36), fit2(up(d.nom), 96 * k, 960), C.ink); T2('COURS ACTUEL', cx, Yf(0.44), 44 * k, C.dim, 'center', BF, 800);
        const v = d.cours * ease(segp(p, 0.2, 0.6)), t0 = money(v, d.ccy); T2(t0, cx, Yf(0.63), fit2(t0, 190 * k, 960), C.ink);
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.6, 0.85)); hl2('Quel prix juste ?', cx, Yf(0.74), 76 * k); sx.restore(); if (pp.sticker) stk(pp.sticker, 860, Yf(0.88), 220 * k, segp(p, 0.6, 1)); }
      else if (s.k === 'pess' || s.k === 'real' || s.k === 'opt' || s.k === 'verdict'){
        const order = ['pess', 'real', 'opt'], shown = s.k === 'verdict' ? order : order.slice(0, order.indexOf(s.k) + 1), lab = { pess: 'PESSIMISTE', real: 'REALISTE', opt: 'OPTIMISTE' }, cc = { pess: C.red, real: C.line3, opt: C.green };
        logo2(it, 120, Yf(0.06), 52 * k); T2(up(d.nom), 190, Yf(0.06) + 20 * k, fit2(up(d.nom), 60 * k, 820), C.ink, 'left');
        if (s.k !== 'verdict'){ const v = d.sc[s.k], q = pot(d, s.k), a = ease(segp(p, 0, 0.4)); T2('SCENARIO ' + lab[s.k], cx, Yf(0.165), 56 * k, cc[s.k], 'center', AF);
          const tv = money(isNum(v) ? v * (0.6 + 0.4 * a) : null, d.ccy); T2(tv, cx, Yf(0.275), fit2(tv, 150 * k, 960), C.ink); if (isNum(q)){ sx.save(); sx.globalAlpha *= ease(segp(p, 0.35, 0.6)); hl2(sgn(q) + ' vs le cours', cx, Yf(0.35), 54 * k); sx.restore(); } }
        else { const q = pot(d, 'real'), verdict = !isNum(q) ? '' : q >= 15 ? 'DECOTE' : q >= -5 ? 'PRIX CORRECT' : 'TROP CHER';
          T2('MON PRIX JUSTE', cx, Yf(0.165), 60 * k, C.ink); const tv = money(d.sc.real, d.ccy); T2(tv, cx, Yf(0.275), fit2(tv, 150 * k, 960), C.line3);
          sx.save(); sx.globalAlpha *= ease(segp(p, 0.2, 0.45)); hl2(verdict + (isNum(q) ? ' · ' + sgn(q) : ''), cx, Yf(0.35), 54 * k); sx.restore();
          const st = pp.sticker || (verdict === 'DECOTE' ? 'fusee' : verdict === 'TROP CHER' ? 'facepalm' : 'reflexion'); stk(st, 935, Yf(0.235), 190 * k, segp(p, 0.3, 1)); }
        // échelle des prix : cours actuel + scénarios déjà annoncés
        const vals = [d.cours].concat(order.map(z => d.sc[z])).filter(isNum), mn = Math.min(...vals) * 0.9, mx = Math.max(...vals) * 1.08, top = Yf(0.45), bot = Yf(0.94), py = v => bot - (bot - top) * (v - mn) / (mx - mn), AX = 250;
        sx.fillStyle = C.track; R2(AX - 9, top - 10, 18, bot - top + 20, 9); sx.fill();
        const marks = shown.filter(z => isNum(d.sc[z])).map(z => ({ z, y: py(d.sc[z]), v: d.sc[z] })).concat([{ z: 'cours', y: py(d.cours), v: d.cours }]).sort((a2, b2) => a2.y - b2.y);
        for (let i = 1; i < marks.length; i++) if (marks[i].y - marks[i - 1].y < 96 * k) marks[i].y = marks[i - 1].y + 96 * k;
        marks.forEach(mk => { const isNew = mk.z === s.k, a = isNew ? ease(segp(p, 0.05, 0.4)) : 1, ry = py(mk.v); sx.save(); sx.globalAlpha *= a;
          if (mk.z === 'cours'){ sx.setLineDash([10, 10]); sx.strokeStyle = C.ink; sx.lineWidth = 3; sx.beginPath(); sx.moveTo(AX - 120, ry); sx.lineTo(1020, ry); sx.stroke(); sx.setLineDash([]); T2('COURS', AX - 30, ry - 14, 30 * k, C.ink, 'right', BF, 800); }
          sx.fillStyle = mk.z === 'cours' ? C.ink : cc[mk.z]; sx.beginPath(); sx.arc(AX, ry, mk.z === 'cours' ? 16 : 22, 0, 7); sx.fill();
          const xo = (1 - a) * 80; sx.fillStyle = mk.z === 'cours' ? C.card : cc[mk.z]; R2(AX + 50 + xo, mk.y - 40 * k, 720, 80 * k, 40 * k); sx.fill();
          const tc = mk.z === 'cours' ? C.ink : '#fff'; T2(mk.z === 'cours' ? "AUJOURD'HUI" : lab[mk.z], AX + 82 + xo, mk.y + 13 * k, 34 * k, tc, 'left', BF, 800);
          T2(money(mk.v, d.ccy) + (mk.z !== 'cours' && isNum(pot(d, mk.z)) ? '  ' + sgn(pot(d, mk.z)) : ''), AX + 740 + xo, mk.y + 13 * k, 38 * k, tc, 'right', BF, 800); sx.restore(); }); } }
    if (f === 'trans' && d.chart && ['gachat', 'gvente', 'gdepuis'].includes(s.k)){ drawTransChart(d, s.k, p, Rg, pp); return; }
    if (f === 'trans' && s.k === 'bilan'){ const win = (d.perf || 0) >= 0; logo2(d.item, 540, Yf(0.13), 90 * k, true); T2(up(d.name), 540, Yf(0.3), fit2(up(d.name), 84 * k, 960), C.ink); hl2('Le bilan', 540, Yf(0.4), 70 * k);
      const v = (d.perf || 0) * ease(segp(p, 0.1, 0.6)), tv = isNum(d.perf) ? sgn(v, 1) : '—'; T2(tv, 540, Yf(0.66), fit2(tv, 260 * k, 980), win ? C.green : C.red);
      T2('en ' + dur(d.days) + (d.divs > 0 ? ' · dividendes compris' : ''), 540, Yf(0.75), 44 * k, C.ink2, 'center', BF, 700); if (pp.sticker) stk(win ? pp.sticker : 'decourage', 540, Yf(0.9), 200 * k, segp(p, 0.4, 1)); return; }
    if (f === 'trans'){
      const it = d.item, sell = d.type === 'SELL';
      s = { k: { gachat: 'achat', gvente: 'vente', gdepuis: 'depuis' }[s.k] || s.k };
      if (s.k === 'hook'){ title(sell ? "J'ai vendu" : "J'ai achete", cx, Yf(0.13), 150 * k, 1); const b = back(segp(p, 0.1, 0.45)); sx.save(); sx.translate(cx, Yf(0.38)); sx.scale(b, b); logo2(it, 0, 0, 150 * k, true); sx.restore();
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.35, 0.55)); T2(up(d.name), cx, Yf(0.6), fit2(up(d.name), 90 * k, 960), C.ink); hl2(sell ? (isNum(d.perf) ? sgn(d.perf, 1) : 'Vente') : 'Achat du ' + dt(d.buyDate).toLocaleDateString('fr-FR'), cx, Yf(0.7), 80 * k); sx.restore();
        if (pp.sticker) stk(pp.sticker, cx, Yf(0.87), 240 * k, segp(p, 0.5, 1)); }
      const row = (lab, val, y, a, color) => { sx.save(); sx.globalAlpha *= a; sx.translate((1 - a) * 80, 0); sx.fillStyle = C.card; R2(60, y, 960, 150 * k, 30); sx.fill(); T2(lab, 100, y + 62 * k, 36 * k, C.dim, 'left', BF, 800); T2(val, 990, y + 112 * k, fit2(val, 72 * k, 900), color || C.ink, 'right'); sx.restore(); };
      const head = t0 => { logo2(it, 120, Yf(0.07), 54 * k); T2(up(d.name), 190, Yf(0.07) + 20 * k, fit2(up(d.name), 60 * k, 820), C.ink, 'left'); hl2(t0, cx, Yf(0.19), 70 * k); };
      if (s.k === 'achat'){ head("L'achat"); row('DATE', dl(d.buyDate), Yf(0.27), ease(segp(p, 0.1, 0.4))); row('PRIX MOYEN', money(d.buyPx, 'EUR'), Yf(0.27) + 175 * k, ease(segp(p, 0.3, 0.6))); }
      if (s.k === 'vente'){ head('La vente'); row('DATE', dl(d.sellDate), Yf(0.27), ease(segp(p, 0.05, 0.3))); row('PRIX DE VENTE', money(d.sellPx, 'EUR'), Yf(0.27) + 175 * k, ease(segp(p, 0.2, 0.45)));
        const v = d.perf * ease(segp(p, 0.4, 0.85)), tv = sgn(v, 1); T2(tv, cx, Yf(0.8), fit2(tv, 220 * k, 980), col(d.perf));
        T2((d.days < 45 ? Math.round(d.days) + ' jours' : Math.round(d.days / 30.4) + ' mois') + ' de détention' + (d.divs > 0 ? ' · dividendes compris' : ''), cx, Yf(0.87), 36 * k, C.ink2, 'center', BF, 700); }
      if (s.k === 'depuis'){ head("Depuis l'achat"); row('PRIX D’ACHAT', money(d.buyPx, 'EUR'), Yf(0.27), ease(segp(p, 0.05, 0.3))); row("AUJOURD'HUI", money(d.nowPx, 'EUR'), Yf(0.27) + 175 * k, ease(segp(p, 0.2, 0.45)));
        if (isNum(d.perf)){ const v = d.perf * ease(segp(p, 0.4, 0.85)), tv = sgn(v, 1); T2(tv, cx, Yf(0.8), fit2(tv, 220 * k, 980), col(d.perf)); } }
      if (s.k === 'pourquoi'){ head('Pourquoi ?'); cards(lines(pp.raisons), Yf(0.27), Rg.h * 0.66, p, Rg); } }
  }
  // ---------- dessins des nouveaux modèles ----------
  function stamp(t0, cx, cy, size, color, q){ if (q <= 0) return; const z = 1 + 1.3 * (1 - ease(q)); sx.save(); sx.globalAlpha *= Math.min(1, q * 3); sx.translate(cx, cy); sx.rotate(-0.15); sx.scale(z, z);
    sx.font = `400 ${size}px ${AF}`; const w = sx.measureText(up(t0)).width + size * 0.6, h = size * 1.28; sx.fillStyle = 'rgba(255,255,255,.88)'; R2(-w / 2, -h / 2, w, h, size * 0.16); sx.fill(); sx.lineWidth = size * 0.09; sx.strokeStyle = color; sx.stroke(); T2(up(t0), 0, size * 0.36, size, color); sx.restore(); }
  function bin(cx, by, w, a){ if (a <= 0) return; sx.save(); sx.globalAlpha *= a; sx.fillStyle = C.ink2; const h = w * 1.15; sx.beginPath(); sx.moveTo(cx - w / 2, by - h); sx.lineTo(cx + w / 2, by - h); sx.lineTo(cx + w * 0.4, by); sx.lineTo(cx - w * 0.4, by); sx.closePath(); sx.fill();
    R2(cx - w * 0.6, by - h - w * 0.16, w * 1.2, w * 0.12, 6); sx.fill(); R2(cx - w * 0.13, by - h - w * 0.27, w * 0.26, w * 0.12, 5); sx.fill();
    sx.strokeStyle = C.bg; sx.lineWidth = 6; [-0.2, 0, 0.2].forEach(dx => { sx.beginPath(); sx.moveTo(cx + w * dx, by - h * 0.82); sx.lineTo(cx + w * dx * 0.85, by - h * 0.14); sx.stroke(); }); sx.restore(); }
  function headRow(it, name, Yf, k){ logo2(it, 120, Yf(0.06), 54 * k, true); T2(up(name), 192, Yf(0.06) + 22 * k, fit2(up(name), 70 * k, 820), C.ink, 'left'); }
  function vsBars(rows, top, Rg, p, unit){   // barres verticales « attendu / publié »
    const k = Rg.k, mx = Math.max(...rows.map(r => Math.abs(r[1] || 0)), 1e-9), H = Rg.h * 0.36, base = top + H;
    rows.forEach(([lab, v, color, txt0], i) => { const cxx = 330 + i * 420, a = ease(segp(p, 0.08 + i * 0.18, 0.5 + i * 0.18)), h = Math.max(8, H * Math.abs(v || 0) / mx * a);
      sx.fillStyle = C.track; R2(cxx - 110, top, 220, H, 22); sx.fill(); sx.fillStyle = color; R2(cxx - 110, base - h, 220, h, 22); sx.fill();
      T2(lab, cxx, base + 54 * k, 38 * k, C.ink2, 'center', BF, 800); sx.save(); sx.globalAlpha *= a; T2(txt0, cxx, base - h - 20, fit2(txt0, 64 * k, 400), C.ink); sx.restore(); }); return base; }
  const capTxt = (v, ccy) => !isNum(v) ? '' : v >= 1e9 ? fr(v / 1e9, v < 1e10 ? 1 : 0) + ' Md' + (money(1, ccy).replace(/^[\d,\s ]+/, ' ')) : fr(v / 1e6, 0) + ' M' + (money(1, ccy).replace(/^[\d,\s ]+/, ' '));
  const DRAW2 = {
    // Short « Fiche thèse » : prévu pour la webcam en haut (« Écran partagé ») ; marche aussi en bulle ou sans webcam.
    fiche(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, cx = 540, co = d.co;
      pp = Object.assign({}, pp); ['rapports', 'fcf', 'question', 'badge', 'gratuit', 'lien'].forEach(z => { if (!String(pp[z] || '').trim()) pp[z] = FMT.fiche.p[z]; });   // case vidée = texte par défaut
      if (k0 === 'graph'){
        // pastille logo + nom + capitalisation
        const cap = pp.cap || capTxt(d.cap, d.capCcy), nm = up(d.name), nz = fit2(nm, 64 * k, 560);
        const b = back(segp(p, 0, 0.25)); sx.save(); sx.translate(140, Yf(0.07)); sx.scale(b, b); logo2(co, 0, 0, 58 * k, true); sx.restore();
        T2(nm, 220, Yf(0.07) + 22 * k, nz, C.ink, 'left'); if (cap){ sx.save(); sx.globalAlpha *= ease(segp(p, 0.1, 0.3)); T2(cap, 1010, Yf(0.07) + 20 * k, 50 * k, C.dim, 'right', BF, 800); sx.restore(); }
        const S = d.S, n = S.length, X0 = 80, W = 900, top = Yf(0.2), bot = Yf(0.66), mn = Math.min(...S) * 0.96, mx = Math.max(...S) * 1.04, px = i => X0 + W * i / (n - 1), py = v => bot - (bot - top) * (v - mn) / (mx - mn);
        const a = ease(segp(p, 0.05, 0.6)), m = Math.max(1, Math.floor(a * (n - 1)));
        sx.fillStyle = C.card; R2(40, top - 50, 1000, bot - top + 90, 26); sx.fill();
        sx.strokeStyle = C.ink; sx.lineWidth = 7; sx.lineJoin = 'round'; sx.lineCap = 'round'; sx.beginPath(); for (let i = 0; i <= Math.min(m, d.im); i++) i ? sx.lineTo(px(i), py(S[i])) : sx.moveTo(px(i), py(S[i])); sx.stroke();
        if (m > d.im){ sx.strokeStyle = C.red; sx.lineWidth = 9; sx.beginPath(); for (let i = d.im; i <= m; i++) i === d.im ? sx.moveTo(px(i), py(S[i])) : sx.lineTo(px(i), py(S[i])); sx.stroke(); }
        if (m >= d.im){ sx.setLineDash([14, 12]); sx.lineWidth = 4; sx.strokeStyle = C.red; sx.beginPath(); sx.moveTo(px(d.im), py(d.max)); sx.lineTo(px(n - 1), py(d.max)); sx.stroke(); sx.setLineDash([]);
          sx.fillStyle = C.red; sx.beginPath(); sx.arc(px(d.im), py(d.max), 13, 0, 7); sx.fill(); T2('PLUS HAUT ' + money(d.max, d.ccy), Math.max(230, Math.min(px(d.im), 800)), py(d.max) - 24, 34 * k, C.red, 'center', BF, 800); }
        if (a > 0.98){ sx.fillStyle = C.ink; sx.beginPath(); sx.arc(px(n - 1), py(d.last), 14, 0, 7); sx.fill(); T2(money(d.last, d.ccy), px(n - 1) - 18, py(d.last) + 56, 42 * k, C.ink, 'right', BF, 800); }
        // tampon de la chute : arrive en grand puis se pose
        const q = segp(p, 0.62, 0.82); if (q > 0){ const dt0 = sgn(d.drop, 0), sc = 1 + (1 - ease(q)) * 1.4, sy = Yf(0.86);
          sx.save(); sx.globalAlpha *= Math.min(1, q * 3); sx.translate(330, sy); sx.rotate(-0.1); sx.scale(sc, sc); const z = 120 * k; sx.font = `400 ${z}px ${AF}`; const tw = sx.measureText(dt0).width + 50;
          R2(-tw / 2, -z * 0.82, tw, z * 1.12, 18); sx.lineWidth = 10; sx.strokeStyle = C.red; sx.stroke(); T2(dt0, 0, z * 0.12, z, C.red); sx.restore();
          sx.save(); sx.globalAlpha *= ease(segp(p, 0.78, 0.92)); T2('DEPUIS SES', 610, sy - 14 * k, 54 * k, C.ink, 'left'); T2('PLUS HAUTS', 610, sy + 44 * k, 54 * k, C.ink, 'left'); sx.restore(); }
        T2((d.yrs >= 1.5 ? Math.round(d.yrs) + ' ans' : '1 an') + ' · cours TradingView', cx, Yf(0.985), 26 * k, C.dim, 'center', BF, 700); return; }
      if (k0 === 'etude'){
        // les rapports annuels s'empilent un par un
        const bx = 300, by = Yf(0.24), pw = 170 * k, ph = 230 * k;
        [[-0.16, -70, C.track], [-0.03, 0, C.card], [0.12, 70, '#FFFFFF']].forEach(([rot, dx, fill], i) => { const b = back(segp(p, i * 0.08, 0.25 + i * 0.08)); if (b <= 0) return;
          sx.save(); sx.translate(bx + dx * k, by + (1 - b) * 120); sx.rotate(rot); sx.scale(b, b); sx.shadowColor = 'rgba(0,0,0,.3)'; sx.shadowBlur = 20; sx.fillStyle = fill; R2(-pw / 2, -ph / 2, pw, ph, 10); sx.fill(); sx.shadowColor = 'transparent';
          sx.fillStyle = 'rgba(0,0,0,.12)'; for (let j = 0; j < 5; j++) sx.fillRect(-pw / 2 + 22, -ph / 2 + 60 + j * 30 * k, pw - 44 - (j % 2) * 30, 9);
          if (i === 2){ T2('RAPPORT', 0, -ph / 2 + 40 * k, 26 * k, '#1C1813'); T2('ANNUEL', 0, ph / 2 - 20 * k, 26 * k, '#1C1813'); } sx.restore(); });
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.1, 0.3)); const L = wrap(up(pp.rapports), 520, 66 * k, AF, 400).slice(0, 4); L.forEach((l, i) => T2(l, 520, Yf(0.13) + 66 * k + i * 70 * k, 66 * k, C.ink, 'left')); sx.restore();
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.35, 0.5)); hl2(pp.fcf, cx, Yf(0.56), 62 * k); sx.restore();
        const qa = ease(segp(p, 0.55, 0.75)); if (qa > 0){ const qt = up(pp.question); sx.save(); sx.globalAlpha *= qa; T2(qt, 640, Yf(0.82), fit2(qt, 92 * k, 700), C.ink, 'right');
          const pul = 1 + Math.sin(tw * 4) * 0.06, b = back(segp(p, 0.6, 0.85)); sx.translate(820, Yf(0.8)); sx.scale(b * pul, b * pul); sx.rotate(Math.sin(tw * 2.5) * 0.06); T2('?', 0, 90 * k, 280 * k, C.gold); sx.restore(); }
        return; }
      if (k0 === 'fiche'){
        hl2(pp.badge, cx, Yf(0.075), 60 * k);
        // les 2 pages arrivent en éventail, puis « respirent » : grossissent, rétrécissent, se balancent un peu, avec une lueur qui va et vient
        const pw = 330 * k, ph = pw * 1.414, cy = Yf(0.43), live = segp(p, 0.3, 0.4);
        const pulse = 1 + Math.sin(tw * 3.4) * 0.045 * live, wob = Math.sin(tw * 2.1) * 0.025 * live, glow = (0.5 + 0.5 * Math.sin(tw * 3.4)) * live;
        sx.save(); sx.translate(cx, cy); sx.scale(pulse, pulse); sx.rotate(wob); sx.translate(-cx, -cy);
        [[0, -150, -0.12], [1, 150, 0.1]].forEach(([i, dx, rot]) => { const b = back(segp(p, 0.04 + i * 0.1, 0.32 + i * 0.1)); if (b <= 0) return; const im = imgNow(d.pages[i]);
          sx.save(); sx.translate(cx + dx * k * b, cy + (1 - b) * 260); sx.rotate(rot * b); sx.shadowColor = glow > 0 ? C.gold : 'rgba(0,0,0,.45)'; sx.shadowBlur = 30 + glow * 40; sx.shadowOffsetY = glow > 0 ? 0 : 14;
            sx.fillStyle = '#0d0f12'; R2(-pw / 2, -ph / 2, pw, ph, 12); sx.fill(); sx.shadowColor = 'transparent';
            sx.save(); R2(-pw / 2, -ph / 2, pw, ph, 12); sx.clip(); if (im) sx.drawImage(im, -pw / 2, -ph / 2, pw, ph); else T2('PAGE ' + (i + 1), 0, 0, 50 * k, '#888'); sx.restore();
            sx.lineWidth = 4 + glow * 4; sx.strokeStyle = C.gold; R2(-pw / 2, -ph / 2, pw, ph, 12); sx.stroke(); sx.restore(); });
        sx.restore();
        const ta = ease(segp(p, 0.42, 0.6)); if (ta <= 0) return; sx.save(); sx.globalAlpha *= ta;
        const g = up(pp.gratuit || 'Gratuite'), gy = Yf(0.8); sx.font = `400 ${54 * k}px ${AF}`; const gw = sx.measureText(g).width + 44 * k; sx.font = `800 ${40 * k}px ${BF}`; const bw = pp.bonus ? sx.measureText(pp.bonus).width + 24 : 0, x0 = cx - (gw + bw) / 2;
        R2(x0, gy - 52 * k, gw, 70 * k, 12); sx.fillStyle = C.green; sx.fill(); T2(g, x0 + gw / 2, gy + 4 * k, 54 * k, '#fff'); if (pp.bonus) T2(pp.bonus, x0 + gw + 24, gy, 40 * k, C.ink, 'left', BF, 800); sx.restore();
        const la = ease(segp(p, 0.6, 0.78)); if (la > 0){ const lt = up(pp.lien || 'Lien juste en dessous'), z = fit2(lt, 74 * k, 820), ly = Yf(0.93); sx.save(); sx.globalAlpha *= la; sx.font = `400 ${z}px ${AF}`; const lw = sx.measureText(lt).width;
          T2(lt, cx - 40, ly, z, C.ink); const ax = cx - 40 + lw / 2 + 50, bob = Math.sin(tw * 6) * 12 * k; sx.translate(ax, ly - z * 0.7 + bob); sx.strokeStyle = C.gold; sx.lineWidth = 12 * k; sx.lineCap = 'round'; sx.lineJoin = 'round';
          sx.beginPath(); sx.moveTo(0, 0); sx.lineTo(0, z * 0.8); sx.moveTo(-24 * k, z * 0.5); sx.lineTo(0, z * 0.85); sx.lineTo(24 * k, z * 0.5); sx.stroke(); sx.restore(); }
        return; }
      if (k0 === 'com'){
        const b = back(segp(p, 0, 0.3)); sx.save(); sx.translate(cx, Yf(0.13)); sx.scale(b, b); logo2(co, 0, 0, 92 * k, true); sx.restore();
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.1, 0.3)); const h = title(pp.com || `Tu as deja eu ${d.name} en portefeuille ?`, cx, Yf(0.36), 96 * k, 3); sx.restore();
        const oy = Yf(0.36) + h + 40 * k;
        [['OUI', C.green, -150], ['NON', C.red, 150]].forEach(([t0, c0, dx], i) => { const bb = back(segp(p, 0.35 + i * 0.08, 0.6 + i * 0.08)); if (bb <= 0) return; sx.save(); sx.translate(cx + dx * k, oy); sx.scale(bb, bb); R2(-120 * k, -60 * k, 240 * k, 110 * k, 20); sx.fillStyle = c0; sx.fill(); T2(t0, 0, 26 * k, 80 * k, '#fff'); sx.restore(); });
        const ca = ease(segp(p, 0.6, 0.8)); if (ca > 0){ const pul = 1 + Math.sin(tw * 4) * 0.04, cy2 = oy + 170 * k, lab = 'Dis-le-moi en commentaire'; sx.save(); sx.globalAlpha *= ca; sx.translate(cx, cy2); sx.scale(pul, pul);
          sx.font = `800 ${44 * k}px ${BF}`; const w2 = sx.measureText(lab).width + 130 * k; R2(-w2 / 2, -50 * k, w2, 100 * k, 50 * k); sx.fillStyle = C.card; sx.fill();
          const ix = -w2 / 2 + 60 * k; sx.strokeStyle = C.gold; sx.lineWidth = 6; sx.lineJoin = 'round'; sx.beginPath(); sx.moveTo(ix - 26 * k, -22 * k); sx.lineTo(ix + 26 * k, -22 * k); sx.lineTo(ix + 26 * k, 14 * k); sx.lineTo(ix - 6 * k, 14 * k); sx.lineTo(ix - 22 * k, 28 * k); sx.lineTo(ix - 22 * k, 14 * k); sx.lineTo(ix - 26 * k, 14 * k); sx.closePath(); sx.stroke();
          T2(lab, ix + 50 * k, 15 * k, 44 * k, C.ink, 'left', BF, 800); sx.restore(); }
        return; }
    },
    univers(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, cx = 540;
      const pic = (url, X, Y, W, Hh, r, zoom, fy, fit) => { const im = imgNow(url); if (!im) return; if (fit){ const f = Math.min(W / im.width, Hh / im.height), w2 = im.width * f, h2 = im.height * f; X += (W - w2) / 2; Y += (Hh - h2) / 2; W = w2; Hh = h2; } sx.save(); R2(X, Y, W, Hh, r); sx.clip();
        const sc = Math.max(W / im.width, Hh / im.height) * (zoom || 1), w = im.width * sc, h = im.height * sc; sx.drawImage(im, X + (W - w) / 2, Y + (Hh - h) * (fy == null ? 0.5 : fy), w, h); sx.restore();
        sx.lineWidth = 5; sx.strokeStyle = C.gold; R2(X, Y, W, Hh, r); sx.stroke(); };
      if (k0 === 'hook'){
        sx.save(); sx.globalAlpha *= ease(segp(p, 0, 0.2)); hl2(pp.accroche || 'Ma liste du loup', cx, Yf(0.06), 58 * k); sx.restore();
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.05, 0.25)); const h = title(pp.titre || `${d.n} entreprises de qualite`, cx, Yf(0.17), 96 * k, 2); sx.restore();
        const y0 = Yf(0.17) + Math.max(h, 110 * k) + 10, b = back(segp(p, 0.2, 0.55)); if (b <= 0) return;
        const W = 960, Hh = Math.min(W * 1.25, Yf(0.98) - y0); sx.save(); sx.translate(cx, y0 + Hh / 2); sx.scale(b, b); sx.translate(-cx, -(y0 + Hh / 2));
        pic(d.heat, cx - W / 2, y0, W, Hh, 24, 1 + 0.04 * segp(p, 0.5, 1), 0.5, true); sx.restore(); return; }
      if (k0 === 'filieres'){
        sx.save(); sx.globalAlpha *= ease(segp(p, 0, 0.2)); const h = title(`Rangees en ${d.nf} filieres`, cx, Yf(0.08), 100 * k, 2); sx.restore();
        const y0 = Yf(0.08) + Math.max(h, 100 * k) + 10, b = back(segp(p, 0.1, 0.4)); if (b <= 0) return;
        const W = 900, Hh = Yf(0.98) - y0; sx.save(); sx.translate(cx, y0 + Hh / 2); sx.scale(b, b); sx.translate(-cx, -(y0 + Hh / 2));
        pic(d.list, cx - W / 2, y0, W, Hh, 24, 1, ease(segp(p, 0.35, 1))); sx.restore(); return; }
      if (k0 === 'fiche') return DRAW2.fiche('fiche', p, Rg, pp, { pages: d.pages });
      if (k0 === 'com'){
        sx.save(); sx.globalAlpha *= ease(segp(p, 0, 0.2)); const h = title(pp.com || 'Quelle filiere te tente le plus ?', cx, Yf(0.12), 100 * k, 3); sx.restore();
        let y = Yf(0.12) + h + 70 * k;
        d.top.forEach((t0, i) => { const bb = back(segp(p, 0.2 + i * 0.1, 0.45 + i * 0.1)); if (bb <= 0) return; const lab = up(t0), z = fit2(lab, 62 * k, 820); sx.font = `400 ${z}px ${AF}`;
          const w = sx.measureText(lab).width + 90 * k; sx.save(); sx.translate(cx, y); sx.scale(bb, bb); R2(-w / 2, -58 * k, w, 96 * k, 22); sx.fillStyle = i ? C.card : C.gold; sx.fill();
          T2(lab, 0, 14 * k, z, i ? C.ink : '#111'); sx.restore(); y += 130 * k; });
        const ca = ease(segp(p, 0.6, 0.8)); if (ca > 0){ const pul = 1 + Math.sin(tw * 4) * 0.04, lab = 'Dis-le-moi en commentaire'; sx.save(); sx.globalAlpha *= ca; sx.translate(cx, y + 40 * k); sx.scale(pul, pul);
          sx.font = `800 ${44 * k}px ${BF}`; const w2 = sx.measureText(lab).width + 70 * k; R2(-w2 / 2, -50 * k, w2, 100 * k, 50 * k); sx.fillStyle = C.green; sx.fill(); T2(lab, 0, 15 * k, 44 * k, '#fff', 'center', BF, 800); sx.restore(); }
        return; }
    },
    annonce(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, kk = Math.min(1, k * 1.02), tw = 960 * kk, th = tw * 9 / 16, tx = 540 - tw / 2, ty = Yf(0.215), cy = ty + th / 2;
      const a0 = k0 === 'sortie' ? ease(segp(p, 0, 0.3)) : 1, tt0 = up(pp.titre || 'Nouvelle video'); sx.save(); sx.globalAlpha *= a0; T2(tt0, 540, Yf(0.085), fit2(tt0, 104 * k, 980), C.ink);
      if (pp.sous) hl2(pp.sous, 540, Yf(0.16), 70 * k); sx.restore();
      // la miniature : entre avec un rebond, puis « respire » doucement
      const b = k0 === 'sortie' ? back(segp(p, 0.15, 0.55)) : 1, pulse = k0 === 'clic' ? 1 + Math.sin(tt * 4) * 0.012 : 1;
      if (b > 0){ sx.save(); sx.translate(540, cy); sx.scale(b * pulse, b * pulse); sx.translate(-540, -cy);
        sx.save(); sx.shadowColor = 'rgba(0,0,0,.45)'; sx.shadowBlur = 40; sx.shadowOffsetY = 14; sx.fillStyle = '#000'; R2(tx, ty, tw, th, 26); sx.fill(); sx.restore();
        sx.save(); R2(tx, ty, tw, th, 26); sx.clip(); if (d.cv) sx.drawImage(d.cv, tx, ty, tw, th); sx.restore();
        sx.lineWidth = 8; sx.strokeStyle = C.gold; R2(tx, ty, tw, th, 26); sx.stroke();
        // bouton lecture (rond, sans logo de marque)
        const pa = k0 === 'clic' ? 0.9 : ease(segp(p, 0.5, 0.75)) * 0.9; sx.save(); sx.globalAlpha *= pa; sx.beginPath(); sx.arc(540, cy, 62 * kk, 0, 7); sx.fillStyle = 'rgba(0,0,0,.55)'; sx.fill(); sx.lineWidth = 5; sx.strokeStyle = '#fff'; sx.stroke();
        sx.beginPath(); sx.moveTo(522, cy - 30 * kk); sx.lineTo(522 + 52 * kk, cy); sx.lineTo(522, cy + 30 * kk); sx.closePath(); sx.fillStyle = '#fff'; sx.fill(); sx.restore(); sx.restore(); }
      // la flèche : monte et descend en pointant la miniature
      const fa = k0 === 'clic' ? ease(segp(p, 0, 0.25)) : 0; if (fa <= 0) return;
      const bob = Math.sin(tt * 6) * 18 * k, tip = ty + th + 22 * k + bob, len = 160 * k, w0 = 54 * k, hw = 130 * k, hl = 92 * k, cx = 540;
      sx.save(); sx.globalAlpha *= fa; sx.beginPath(); sx.moveTo(cx, tip); sx.lineTo(cx + hw / 2, tip + hl); sx.lineTo(cx + w0 / 2, tip + hl); sx.lineTo(cx + w0 / 2, tip + len); sx.lineTo(cx - w0 / 2, tip + len); sx.lineTo(cx - w0 / 2, tip + hl); sx.lineTo(cx - hw / 2, tip + hl); sx.closePath();
      sx.shadowColor = 'rgba(0,0,0,.35)'; sx.shadowBlur = 18; sx.fillStyle = C.hlBg; sx.fill(); sx.shadowColor = 'transparent'; sx.lineJoin = 'round'; sx.lineWidth = 6; sx.strokeStyle = C.hlInk; sx.stroke();
      const ct = up(pp.cta || 'Clique sur la video'); T2(ct, cx, tip + len + 80 * k, fit2(ct, 80 * k, 960), C.ink); sx.restore();
    },
    programme(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, pr = d.prog || {};
      if (k0 === 'titre'){ const im = imgNow('data/wolf-tete.png'), b = back(segp(p, 0, 0.35)); if (im){ sx.save(); sx.translate(540, Yf(0.2)); sx.scale(b, b); sx.drawImage(im, -130 * k, -130 * k, 260 * k, 260 * k); sx.restore(); }
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.2, 0.45)); T2('AU PROGRAMME', 540, Yf(0.48), fit2('AU PROGRAMME', 130 * k, 980), C.ink); hl2(pr.sem || 'Cette semaine', 540, Yf(0.59), 76 * k);
        T2(pr.titre || 'Analyse hebdo', 540, Yf(0.69), 46 * k, C.ink2, 'center', BF, 800); sx.restore(); return; }
      const isW = k0[0] === 'w', i = +k0.slice(1), ALL = isW ? d.watch : d.port, L = ALL.slice(0, i), N = ALL.length;
      hl2(isW ? 'Ma watchlist' : 'Mon portefeuille', 540, Yf(0.07), 70 * k);
      const cols = N <= 4 ? 2 : 3, rows = Math.ceil(N / cols), cw = 960 / cols, ch = Rg.h * 0.82 / rows, r = Math.min(cw, ch) * 0.26;
      L.forEach((it, j) => { const cx = 60 + cw * (j % cols) + cw / 2, cy = Yf(0.15) + ch * Math.floor(j / cols) + ch * 0.38, a = j === L.length - 1 ? back(segp(p, 0, 0.45)) : 1; if (a <= 0) return;
        sx.save(); sx.translate(cx, cy); sx.scale(a, a); logo2(it, 0, 0, r, true); sx.restore();
        sx.save(); sx.globalAlpha *= Math.min(1, a); T2(it.name || '', cx, cy + r + 46 * k, fit2(it.name || '', 38 * k, cw - 30, BF, 800), C.ink, 'center', BF, 800);
        const tg = PROG.TAGS[it.tag || '']; if (tg && tg[1]) chipD(up(tg[0]), cx, cy + r + 88 * k, 24 * k, tg[1], tg[2], 'center'); sx.restore(); });
    },
    resultats(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, R = resV(d, pp), cc = d.ccyF;
      if (k0 === 'hook'){ const b = back(segp(p, 0, 0.3)); sx.save(); sx.translate(540, Yf(0.15)); sx.scale(b, b); logo2(d.co, 0, 0, 115 * k, true); sx.restore();
        T2(up(d.name), 540, Yf(0.36), fit2(up(d.name), 96 * k, 960), C.ink); sx.save(); sx.globalAlpha *= ease(segp(p, 0.2, 0.45)); hl2('Resultats', 540, Yf(0.47), 90 * k);
        if (R.date) T2('publiés le ' + dl(R.date), 540, Yf(0.555), 40 * k, C.ink2, 'center', BF, 700); sx.restore(); stk(pp.sticker, 540, Yf(0.77), 300 * k, segp(p, 0.35, 1)); return; }
      if (k0 === 'bpa' || k0 === 'ca'){ const isB = k0 === 'bpa', A = isB ? R.epsA : R.revA, Ex = isB ? R.epsE : R.revE, beat = isNum(Ex) && Ex !== 0 ? (A / Ex - 1) * 100 : null;
        headRow(d.co, d.name, Yf, k); hl2(isB ? 'Benefice par action' : "Chiffre d'affaires", 540, Yf(0.165), 66 * k);
        const f2 = v => !isNum(v) ? '—' : isB ? fr(v, 2) + ' ' + cc : Math.abs(v) < 1 ? fr(v * 1000, 0) + ' M ' + cc : fr(v, 2) + ' Md ' + cc, colA = !isNum(beat) ? C.ink : beat >= 1 ? C.green : beat <= -1 ? C.red : '#E3A21A';
        const base = vsBars([['ATTENDU', Ex, C.dim, isNum(Ex) ? f2(Ex) : '—'], ['PUBLIÉ', A, colA, f2(A)]], Yf(0.3), Rg, p);
        if (isNum(beat)) stamp(beat >= 1 ? 'Battu ' + sgn(beat, 1) : beat <= -1 ? 'Manque ' + sgn(beat, 1) : 'Conforme', 540, base + 150 * k, 76 * k, colA, segp(p, 0.62, 0.85)); return; }
      if (k0 === 'reaction' && d.chart){ const ch = d.chart, up0 = d.react >= 0; headRow(d.co, d.name, Yf, k); hl2('Reaction du cours', 540, Yf(0.165), 66 * k);
        const box = { x: 80, y: Yf(0.3), w: 920, h: Rg.h * 0.44 }, G = pxFrame(ch.S, ch.Dd, box, []); G.curve(ease(segp(p, 0, 0.4)), C.ink, 6);
        if (p > 0.35){ G.curve(ease(segp(p, 0.4, 0.75)), up0 ? C.green : C.red, 11, ch.ri - 1, G.n - 1); const xx = G.px(ch.ri - 1); sx.save(); sx.setLineDash([8, 9]); sx.strokeStyle = C.ink; sx.lineWidth = 3; sx.beginPath(); sx.moveTo(xx, box.y); sx.lineTo(xx, box.y + box.h); sx.stroke(); sx.restore();
          chipD('RÉSULTATS', xx < box.x + 200 ? xx - 10 : xx, box.y + 30, 28, C.ink, C.bg, xx < box.x + 200 ? 'left' : 'center'); }
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.55, 0.75)); const tv = sgn(d.react, 1); T2(tv, 540, box.y + box.h + 85 + 120 * k, fit2(tv, 130 * k, 900), up0 ? C.green : C.red); T2('depuis les résultats', 540, box.y + box.h + 85 + 168 * k, 34 * k, C.ink2, 'center', BF, 700); sx.restore(); return; }
      if (k0 === 'avis'){ headRow(d.co, d.name, Yf, k); hl2('Mon avis', 540, Yf(0.165), 66 * k); cards(lines(pp.avis), Yf(0.25), Rg.h * 0.7, p, Rg); }
    },
    duel(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, cA = '#E3A21A', cB = C.line3;
      if (k0 === 'hook'){ title('Qui a fait mieux ?', 540, Yf(0.12), 110 * k, 2); const b = back(segp(p, 0.1, 0.45)); [[d.a, 290, nmA(d, pp)], [d.b, 790, nmB(d, pp)]].forEach(([it, xx, nm]) => { sx.save(); sx.translate(xx, Yf(0.47)); sx.scale(b, b); logo2(it, 0, 0, 140 * k, true); sx.restore(); T2(up(nm), xx, Yf(0.47) + 210 * k, fit2(up(nm), 66 * k, 420), C.ink); });
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.4, 0.6)); hl2('VS', 540, Yf(0.49), 90 * k); T2('en ' + yTxt2(d.yrs), 540, Yf(0.8), 50 * k, C.ink2, 'center', BF, 800); sx.restore(); return; }
      if (k0 === 'course' || k0 === 'gagnant'){ const n = d.As.length, box = { x: 80, y: Yf(0.22), w: 700, h: Rg.h * 0.5 }, all = d.As.concat(d.Bs), lo = Math.min(...all) * 0.95, hi = Math.max(...all) * 1.04, px = i => box.x + box.w * i / (n - 1), py = v => box.y + box.h - box.h * (v - lo) / (hi - lo);
        hl2(k0 === 'course' ? 'La course' : 'Le gagnant', 540, Yf(0.1), 70 * k); sx.fillStyle = C.card; R2(box.x - 28, box.y - 36, 976, box.h + 100, 30); sx.fill();
        T2(dS(d.Dd[0]), box.x, box.y + box.h + 50, 30, C.dim, 'left', BF, 700); T2(dS(d.Dd[n - 1]), box.x + box.w, box.y + box.h + 50, 30, C.dim, 'right', BF, 700);
        const a = k0 === 'course' ? ease(segp(p, 0, 0.8)) : 1, m = Math.max(1, Math.floor(a * (n - 1)));
        [[d.Bs, cB], [d.As, cA]].forEach(([S0, c0]) => { sx.strokeStyle = c0; sx.lineWidth = 9; sx.lineJoin = 'round'; sx.beginPath(); for (let i = 0; i <= m; i++) i ? sx.lineTo(px(i), py(S0[i])) : sx.moveTo(px(i), py(S0[i])); sx.stroke(); });
        let ya = py(d.As[m]), yb = py(d.Bs[m]); if (Math.abs(ya - yb) < 110){ if (ya < yb) yb = ya + 110; else ya = yb + 110; }
        { const lo2 = box.y + 10, hi2 = box.y + box.h - 10, sh = Math.max(0, Math.max(ya, yb) - hi2); ya = Math.max(lo2, ya - sh); yb = Math.max(lo2, yb - sh); }   // jamais sur les dates sous le graphique
        [[d.a, ya, d.As[m], cA], [d.b, yb, d.Bs[m], cB]].forEach(([it, yy, v, c0]) => { logo2(it, px(m) + 52, yy, 42, false); sx.save(); chipD(sgn(v - 100, 0), px(m) + 100, yy, 30, c0, '#fff'); sx.restore(); });
        if (k0 === 'gagnant'){ const wA = d.ma >= d.mb, W = wA ? d.a : d.b, b = back(segp(p, 0, 0.4)), yW = box.y + box.h + 210 * k; sx.save(); sx.translate(300, yW); sx.scale(b, b); logo2(W, 0, 0, 90 * k, true); sx.restore(); stk('couronne', 300, yW - 100 * k, 105 * k, segp(p, 0.2, 1), 'float');
          T2('x' + fr(Math.max(d.ma, d.mb), 1), 430, yW + 30 * k, 120 * k, wA ? cA : cB, 'left'); T2('contre x' + fr(Math.min(d.ma, d.mb), 1), 435, yW + 85 * k, 38 * k, C.ink2, 'left', BF, 800); }
        return; }
    },
    dividende(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q;
      if (k0 === 'hook'){ const b = back(segp(p, 0, 0.3)); sx.save(); sx.translate(540, Yf(0.14)); sx.scale(b, b); logo2(d.co, 0, 0, 105 * k, true); sx.restore(); T2(up(d.name), 540, Yf(0.33), fit2(up(d.name), 90 * k, 960), C.ink);
        T2('RENDEMENT', 540, Yf(0.40), 46 * k, C.dim, 'center', BF, 800); const v = (d.yld || 0) * ease(segp(p, 0.15, 0.6)), tv = fr(v, 1) + ' %'; T2(tv, 540, Yf(0.62), fit2(tv, 210 * k, 960), C.green);
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.55, 0.75)); if (isNum(d.dps)) hl2(money(d.dps, d.ccy) + ' par action', 540, Yf(0.7), 58 * k); sx.restore(); if (pp.sticker) stk(pp.sticker, 540, Yf(0.86), 200 * k, segp(p, 0.6, 1)); return; }
      if (k0 === 'histo'){ headRow(d.co, d.name, Yf, k); hl2('Dividende par action', 540, Yf(0.165), 62 * k); const rows = d.rows, n = rows.length, X0 = 90, W = 900, top = Yf(0.27), H = Rg.h * 0.48, mx = Math.max(...rows.map(r => r[1])), bw = W / n * 0.72;
        sx.fillStyle = C.card; R2(X0 - 30, top - 30, W + 60, H + 110, 28); sx.fill();
        rows.forEach(([yy, v], i) => { const a = ease(segp(p, i / n * 0.6, i / n * 0.6 + 0.25)), h = Math.max(4, H * v / mx * a), xx = X0 + W * (i + 0.5) / n; const prev = i ? rows[i - 1][1] : v;
          sx.fillStyle = v >= prev * 0.999 ? '#E3A21A' : C.red; R2(xx - bw / 2, top + H - h, bw, h, Math.min(10, bw / 3)); sx.fill(); if (i === 0 || i === n - 1 || n <= 8) T2(String(yy).slice(n > 8 ? 2 : 0), xx, top + H + 44, n > 10 ? 24 : 28, C.dim, 'center', BF, 700); });
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.7, 0.9)); const last = rows[n - 1][1]; chipD(money(last, d.ccy), X0 + W - 10, top + 20, 32, C.ink, C.bg, 'right');
        const tl = (d.cagr != null ? sgn(d.cagr, 1) + ' par an sur ' + d.cagrN + ' ans' : '') + (d.streak >= 3 ? (d.cagr != null ? ' · ' : '') + d.streak + ' ans sans baisse' : ''); if (tl) T2(tl, 540, top + H + 120 * k, 40 * k, C.ink, 'center', BF, 800); sx.restore(); return; }
      if (k0 === 'revenu'){ const m = +pp.montant || 10000, an = m * (d.yld || 0) / 100; headRow(d.co, d.name, Yf, k); T2('AVEC', 540, Yf(0.2), 60 * k, C.dim, 'center', BF, 800); hl2(fr(m) + ' €', 540, Yf(0.3), 110 * k);
        T2('TU TOUCHES', 540, Yf(0.45), 60 * k, C.dim, 'center', BF, 800); const v = an * ease(segp(p, 0.2, 0.7)), tv = fr(v) + ' €'; T2(tv, 540, Yf(0.62), fit2(tv, 210 * k, 960), C.green);
        T2('par an, soit ' + fr(an / 12) + ' € par mois (avant impôts)', 540, Yf(0.71), 38 * k, C.ink2, 'center', BF, 700); if (pp.sticker) stk(pp.sticker, 540, Yf(0.86), 200 * k, segp(p, 0.5, 1)); }
    },
    investi(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, m = +pp.montant || 1000, fin0 = m * d.mult, win = d.mult >= 1;
      if (k0 === 'hook'){ title('Si tu avais investi', 540, Yf(0.1), 110 * k, 2); sx.save(); sx.globalAlpha *= ease(segp(p, 0.15, 0.35)); hl2(fr(m) + ' €', 540, Yf(0.36), 120 * k); sx.restore();
        const b = back(segp(p, 0.3, 0.6)); sx.save(); sx.translate(540, Yf(0.555)); sx.scale(b, b); logo2(d.co, 0, 0, 88 * k, true); sx.restore(); T2(up(d.name), 540, Yf(0.73), fit2(up(d.name), 80 * k, 960), C.ink);
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.55, 0.8)); T2('il y a ' + yTxt2(d.yrs), 540, Yf(0.8), 60 * k, C.ink2, 'center', BF, 800); sx.restore(); return; }
      if (k0 === 'course'){ headRow(d.co, d.name, Yf, k); const box = { x: 80, y: Yf(0.33), w: 920, h: Rg.h * 0.44 }, V = d.S.map(v => m * v / d.S[0]), G = pxFrame(V, d.Dd, box, [m]);
        const a = ease(segp(p, 0, 0.85)), i1 = G.curve(a, win ? C.green : C.red, 8); const cur = V[i1], tv = fr(cur) + ' €'; T2(tv, 540, Yf(0.24), fit2(tv, 150 * k, 960), C.ink); return; }
      if (k0 === 'result'){ headRow(d.co, d.name, Yf, k); T2("AUJOURD'HUI", 540, Yf(0.25), 60 * k, C.dim, 'center', BF, 800); const v = m + (fin0 - m) * ease(segp(p, 0, 0.6)), tv = fr(Math.round(v / 10) * 10) + ' €'; T2(tv, 540, Yf(0.45), fit2(tv, 230 * k, 980), win ? C.green : C.red);
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.5, 0.75)); hl2('x' + fr(d.mult, 1) + ' en ' + yTxt2(d.yrs), 540, Yf(0.56), 70 * k); T2('hors dividendes · cours TradingView', 540, Yf(0.65), 34 * k, C.dim, 'center', BF, 700); sx.restore(); stk(win ? 'fusee' : 'decourage', 540, Yf(0.83), 230 * k, segp(p, 0.5, 1)); }
    },
    portef(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q;
      if (k0 === 'hook'){ const im = imgNow('data/wolf-tete.png'), b = back(segp(p, 0, 0.35)); if (im){ sx.save(); sx.translate(540, Yf(0.27)); sx.scale(b, b); sx.drawImage(im, -170 * k, -170 * k, 340 * k, 340 * k); sx.restore(); }
        sx.save(); sx.globalAlpha *= ease(segp(p, 0.2, 0.45)); T2('MON PORTEFEUILLE', 540, Yf(0.58), fit2('MON PORTEFEUILLE', 120 * k, 980), C.ink); hl2('En 30 secondes', 540, Yf(0.69), 84 * k); sx.restore(); return; }
      if (k0 === 'perf'){ T2('DEPUIS LE DEBUT', 540, Yf(0.12), 96 * k, C.ink); hl2('Wolf vs indices', 540, Yf(0.22), 60 * k);
        const rows = [['WOLF', 'Wolf Portfolio', d.since.wolf], ['CAC', 'CAC 40', d.since.cac], ['SPX', 'S&P 500 (en €)', d.since.spx]], max = Math.max(...rows.map(r => Math.abs(r[2] || 0)), 0.1) * 1.05, axis = 380, span = 620;
        rows.forEach((r, i) => { const yy = Yf(0.38 + i * 0.18), a = ease(segp(p, 0.12 + i * 0.12, 0.55 + i * 0.12)); logo2(r[0], 130, yy, 58 * k, r[0] === 'WOLF');
          T2(r[1], 210, yy - 30 * k, 36 * k, C.ink2, 'left', BF, 700); T2(sgn((r[2] || 0) * a, 1), 1000, yy - 24 * k, 64 * k, col(r[2] || 0), 'right');
          sx.fillStyle = C.track; R2(210, yy - 6 * k, 790, 44 * k, 22 * k); sx.fill(); const w = Math.max(6, (span - 30) * Math.abs(r[2] || 0) / max * a), xs = (r[2] || 0) >= 0 ? axis : axis - w; sx.fillStyle = col(r[2] || 0); R2(xs, yy - 6 * k, w, 44 * k, 22 * k); sx.fill(); }); return; }
      if (k0 === 'compo'){ drawHebdo({ k: 'compo' }, p, Rg); return; }
      if (k0 === 'lignes'){ T2('MES 3 PLUS', 540, Yf(0.11), 100 * k, C.ink); hl2('Grosses lignes', 540, Yf(0.21), 64 * k); const top3 = d.compo.slice(0, 3), mx = Math.max(...top3.map(z => z.w), 1);
        top3.forEach((it, i) => { const yy = Yf(0.32 + i * 0.2), a = ease(segp(p, 0.1 + i * 0.15, 0.45 + i * 0.15)); sx.save(); sx.globalAlpha *= a; sx.fillStyle = C.card; R2(60, yy, 960, 190 * k, 40); sx.fill(); logo2(it, 60 + 95 * k, yy + 95 * k, 62 * k);
          T2(it.name, 60 + 190 * k, yy + 70 * k, fit2(it.name, 46 * k, 560, BF, 800), C.ink, 'left', BF, 800); sx.fillStyle = C.track; R2(60 + 190 * k, yy + 110 * k, 560, 36 * k, 18 * k); sx.fill(); sx.fillStyle = '#E3A21A'; R2(60 + 190 * k, yy + 110 * k, Math.max(20, 560 * it.w / mx * a), 36 * k, 18 * k); sx.fill();
          T2(fr(it.w, 1) + ' %', 1000, yy + 140 * k, 64 * k, C.ink, 'right'); sx.restore(); }); return; }
      if (k0 === 'best'){ T2('MEILLEURE', 540, Yf(0.11), 100 * k, C.ink); hl2('Et pire ligne', 540, Yf(0.21), 64 * k);
        [[d.best, 'MEILLEURE', 0.33], [d.worst, 'PIRE', 0.62]].forEach(([it, lab, f0], i) => { if (!it) return; const yy = Yf(f0), a = ease(segp(p, 0.1 + i * 0.3, 0.45 + i * 0.3)); sx.save(); sx.globalAlpha *= a; sx.translate((1 - a) * 90, 0);
          sx.fillStyle = C.card; R2(60, yy, 960, 290 * k, 44); sx.fill(); logo2(it, 60 + 130 * k, yy + 145 * k, 90 * k, true); T2(lab, 60 + 260 * k, yy + 90 * k, 34 * k, C.dim, 'left', BF, 800);
          T2(it.name, 60 + 260 * k, yy + 150 * k, fit2(it.name, 50 * k, 620, BF, 800), C.ink, 'left', BF, 800); T2(sgn(it.perf, 1), 60 + 260 * k, yy + 245 * k, 100 * k, col(it.perf), 'left'); sx.restore(); });
        T2('depuis l’achat, hors dividendes', 540, Yf(0.97), 30 * k, C.dim, 'center', BF, 700); }
    },
    garde(k0, p, Rg, pp, d){
      const k = Rg.k, Yf = q => Rg.y + Rg.h * q, its = (pp.items || []).slice(0, 8);
      const grid = (vis, withV, aFn) => { const n = its.length, cols = n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), cw = 960 / cols, ch = Math.min(260 * k, Rg.h * 0.62 / rows), y0 = Yf(0.28);
        its.forEach((it, i) => { const cx0 = 60 + cw * (i % cols) + cw / 2, cy0 = y0 + ch * Math.floor(i / cols) + ch / 2, a = aFn(i); if (a <= 0) return; sx.save(); sx.globalAlpha *= Math.min(1, a); sx.fillStyle = C.card; R2(cx0 - cw / 2 + 10, cy0 - ch / 2 + 8, cw - 20, ch - 16, 28); sx.fill();
          logo2(it, cx0, cy0 - ch * 0.12, Math.min(cw, ch) * 0.24); T2(it.name, cx0, cy0 + ch * 0.3, fit2(it.name, 30 * k, cw - 40, BF, 800), C.ink, 'center', BF, 800);
          if (withV){ const V = VERD[it.v || 'garde']; stamp(V[1], cx0, cy0 - ch * 0.05, Math.min(44 * k, cw * 0.16), V[0], 1); } sx.restore(); }); };
      if (k0 === 'titre'){ title(pp.titre || 'Je garde ou je jette ?', 540, Yf(0.1), 110 * k, 2); grid(false, false, i => ease(segp(p, 0.15 + i * 0.06, 0.4 + i * 0.06))); return; }
      if (k0 === 'recap'){ T2('LE RECAP', 540, Yf(0.12), 110 * k, C.ink); grid(false, true, i => ease(segp(p, i * 0.05, 0.3 + i * 0.05))); return; }
      if (k0 === 'une'){ const it = its.find(z => z.sym === pp.une); if (!it) return; title("Si je ne devais en garder qu'une", 540, Yf(0.08), 96 * k, 2);
        const b = back(segp(p, 0.15, 0.5)); sx.save(); sx.translate(540, Yf(0.5)); sx.scale(b, b); logo2(it, 0, 0, 150 * k, true); sx.restore(); stk('couronne', 540, Yf(0.5) - 210 * k, 170 * k, segp(p, 0.35, 1), 'float');
        T2(up(it.name), 540, Yf(0.5) + 230 * k, fit2(up(it.name), 90 * k, 960), C.ink); if (it.why){ sx.save(); sx.globalAlpha *= ease(segp(p, 0.55, 0.8)); para(it.why, 540, Yf(0.5) + 320 * k, 900, 42 * k, C.ink2); sx.restore(); } return; }
      const i = +k0.slice(1) - 1, it = its[i]; if (!it) return; const V = VERD[it.v || 'garde'], st0 = (d.stats || {})[it.sym] || {}, trash = (it.v || 'garde') === 'poubelle';
      T2((i + 1) + ' / ' + its.length, 540, Yf(0.06), 40 * k, C.dim, 'center', BF, 800);
      const fall = trash ? ease(segp(p, 0.72, 0.98)) : 0, sc = 1 - 0.75 * fall, cy0 = Yf(0.42) + fall * Rg.h * 0.36, inA = back(segp(p, 0, 0.25));
      sx.save(); sx.translate(540, cy0); sx.scale(sc * inA, sc * inA); sx.rotate(fall * 0.5); sx.globalAlpha *= 1 - fall * 0.6;
      sx.fillStyle = C.card; R2(-380, -Rg.h * 0.3, 760, Rg.h * 0.6, 44); sx.fill(); logo2(it, 0, -Rg.h * 0.17, 115 * k, true); T2(up(it.name), 0, -Rg.h * 0.17 + 190 * k, fit2(up(it.name), 76 * k, 700), C.ink);
      const L2 = [['1 an', isNum(st0.p1) ? sgn(st0.p1, 0) : '—', isNum(st0.p1) ? col(st0.p1) : C.dim], ['Rendement', isNum(st0.yld) ? fr(st0.yld, 1) + ' %' : '—', C.ink], ['PER', isNum(st0.per) && st0.per >= 0.5 ? fr(st0.per, 1) : '—', C.ink]];
      L2.forEach(([l, v, c0], j) => { const xx = -250 + j * 250; T2(l, xx, Rg.h * 0.13, 30 * k, C.dim, 'center', BF, 800); T2(v, xx, Rg.h * 0.13 + 62 * k, 52 * k, c0, 'center', BF, 800); });
      sx.restore();
      if (trash) bin(540, Rg.y + Rg.h - 20, 230 * k, ease(segp(p, 0.4, 0.6)));
      if (!fall || fall < 0.3) stamp(V[1], 540 + 190, Yf(0.42) - Rg.h * 0.2, 84 * k, V[0], segp(p, 0.42, 0.62));
      if (it.why && !trash){ sx.save(); sx.globalAlpha *= ease(segp(p, 0.62, 0.85)); para(it.why, 540, Yf(0.8), 900, 42 * k, C.ink2); sx.restore(); }
      if (!trash) stk((it.v || 'garde') === 'surveille' ? 'loupe' : 'pouce', 920, Yf(0.14), 170 * k, segp(p, 0.5, 1));
    }
  };
  function drawValoChart(d, k0, p, Rg, pp){
    const k = Rg.k, Yf = q => Rg.y + Rg.h * q, order = ['pess', 'real', 'opt'], cc = { pess: C.red, real: '#E3A21A', opt: C.green }, lab = { pess: 'Pessimiste', real: 'Réaliste', opt: 'Optimiste' };
    const shown = k0 === 'gcours' ? [] : k0 === 'verdict' ? order : order.slice(0, order.indexOf(k0) + 1), isNew = z => z === k0, an = ease(segp(p, 0.05, 0.55));
    // titre + encadré noir (comme la carte de publication)
    const e = ecartJ(d), verdict = pp.verdictT || (!isNum(e) ? 'Mon prix juste' : e >= 15 ? 'Trop chere ?' : e <= -15 ? 'En solde ?' : 'Au juste prix ?');
    const head = k0 === 'gcours' ? 'Quel prix juste ?' : k0 === 'verdict' ? verdict : 'Scenario ' + lab[k0].toLowerCase();
    const sub = k0 === 'gcours' ? 'Cours : ' + money(d.cours, d.ccy) : k0 === 'verdict' ? (isNum(e) ? (e >= 0 ? '+' : '−') + fr(Math.abs(e), 0) + ' % ' + (e >= 0 ? 'au-dessus' : 'en dessous') + ' de mon prix juste' : '') : money(d.sc[k0], d.ccy) + (isNum(pot(d, k0)) ? ' · ' + sgn(pot(d, k0)) + ' vs le cours' : '');
    sx.save(); if (k0 !== 'gcours' && k0 !== 'pess') { /* titre fixe */ } T2(up(head), 60, Yf(0.085), fit2(up(head), 112 * k, 960), C.ink, 'left'); sx.restore();
    if (sub){ sx.save(); sx.globalAlpha *= ease(segp(p, 0.1, 0.35)); chipD(sub, 60, Yf(0.135), fit2(sub, 40 * k, 900, BF, 800), '#16130F', '#F2B33D'); sx.restore(); }
    // logo + nom
    sx.save(); sx.fillStyle = '#fff'; R2(60, Yf(0.17), 130 * k, 130 * k, 30 * k); sx.fill(); sx.restore(); logo2(d.item, 60 + 65 * k, Yf(0.17) + 65 * k, 52 * k);
    T2(up(d.nom), 60 + 160 * k, Yf(0.17) + 92 * k, fit2(up(d.nom), 96 * k, 960 - 160 * k), C.ink, 'left');
    // le graphique
    const box = { x: 80, y: Yf(0.33), w: 920, h: Rg.h * 0.54 }, G = pxFrame(d.S, d.Dd, box, order.map(z => d.sc[z]));
    // dégradé rouge → jaune → vert entre les scénarios déjà annoncés
    const sv = shown.filter(z => isNum(d.sc[z])).map(z => ({ z, v: d.sc[z] })).sort((a, b) => a.v - b.v);
    if (sv.length >= 2){ const lo = sv[0], hi = sv[sv.length - 1], yT = G.py(hi.v), yB = G.py(lo.v), g = sx.createLinearGradient(0, yB, 0, yT), rgb = { pess: '229,99,107', real: '242,196,61', opt: '61,200,140' };
      sv.forEach(o => g.addColorStop(clamp((o.v - lo.v) / ((hi.v - lo.v) || 1)), `rgba(${rgb[o.z]},0.30)`)); sx.save(); sx.globalAlpha *= sv.some(o => isNew(o.z)) ? an : 1; sx.fillStyle = g; sx.fillRect(box.x, yT, box.w, yB - yT); sx.restore(); }
    // lignes pointillées + étiquettes
    const labs = [];
    shown.filter(z => isNum(d.sc[z])).forEach(z => { const a = isNew(z) ? an : 1, yy = G.py(d.sc[z]); sx.save(); sx.setLineDash([16, 12]); sx.strokeStyle = cc[z]; sx.lineWidth = 5; sx.beginPath(); sx.moveTo(box.x, yy); sx.lineTo(box.x + box.w * a, yy); sx.stroke(); sx.restore(); labs.push({ z, y: yy - 36, a }); });
    labs.sort((a, b) => a.y - b.y); for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 60) labs[i].y = labs[i - 1].y + 60;
    // la courbe du cours (par-dessus) + étiquette du dernier cours
    const a = k0 === 'gcours' ? ease(segp(p, 0, 0.8)) : 1, last = G.curve(a, C.ink, 7);
    if (a > 0.98){ const xe = G.px(G.n - 1), ye = G.py(d.S[G.n - 1]); sx.fillStyle = C.ink; sx.beginPath(); sx.arc(xe, ye, 14, 0, 7); sx.fill(); chipD(money(d.S[G.n - 1], d.ccy), xe + 8, Math.max(box.y - 4, ye - 50), 34, C.ink, C.bg, 'right'); }
    labs.forEach(l => { sx.save(); sx.globalAlpha *= l.a; chipD(lab[l.z] + ' ' + fr(d.sc[l.z], d.sc[l.z] < 100 ? 2 : 0), box.x + 10, l.y, 32, C.bg, cc[l.z]); sx.restore(); });
    if (k0 === 'verdict'){ const st = pp.sticker || (isNum(e) && e >= 15 ? 'facepalm' : isNum(e) && e <= -15 ? 'fusee' : 'reflexion'); stk(st, 930, Yf(0.205), 170 * k, segp(p, 0.25, 1)); }
  }
  function drawTransChart(d, k0, p, Rg, pp){
    const k = Rg.k, Yf = q => Rg.y + Rg.h * q, ch = d.chart, sell = d.type === 'SELL', win = (d.perf || 0) >= 0;
    logo2(d.item, 120, Yf(0.06), 54 * k, true); T2(up(d.name), 192, Yf(0.06) + 22 * k, fit2(up(d.name), 70 * k, 820), C.ink, 'left');
    hl2(k0 === 'gachat' ? "L'achat" : k0 === 'gvente' ? 'La vente' : "Depuis l'achat", 540, Yf(0.165), 70 * k);
    const box = { x: 80, y: Yf(0.3), w: 920, h: Rg.h * 0.44 }, G = pxFrame(ch.S, ch.Dd, box, []);
    const a = k0 === 'gachat' ? ease(segp(p, 0, 0.45)) : 1; G.curve(a, C.ink, 6);
    // segment détenu, en vert ou rouge
    const segTo = k0 === 'gachat' ? null : sell ? ch.is : G.n - 1;
    if (segTo != null){ const sa = ease(segp(p, 0.05, 0.6)); G.curve(sa, win ? C.green : C.red, 11, ch.ib, segTo); }
    const mark = (i, t0, sub, color, slot, alpha) => { const xx = G.px(i), yy = G.py(ch.S[i]), ty = box.y + 34 + slot * 96; sx.save(); sx.globalAlpha *= alpha;
      sx.setLineDash([8, 9]); sx.strokeStyle = color; sx.lineWidth = 3; sx.beginPath(); sx.moveTo(xx, ty + 30); sx.lineTo(xx, yy); sx.stroke(); sx.setLineDash([]);
      sx.fillStyle = color; sx.beginPath(); sx.arc(xx, yy, 16, 0, 7); sx.fill(); sx.strokeStyle = C.bg; sx.lineWidth = 5; sx.stroke();
      const al = xx < box.x + 260 ? 'left' : xx > box.x + box.w - 260 ? 'right' : 'center'; const c1 = chipD(t0, al === 'left' ? xx - 20 : al === 'right' ? xx + 20 : xx, ty, 30, color, '#fff', al);
      if (sub) T2(sub, al === 'left' ? c1.L + 4 : al === 'right' ? c1.L + c1.w - 4 : xx, ty + 52, 28, C.ink2, al === 'left' ? 'left' : al === 'right' ? 'right' : 'center', BF, 800); sx.restore(); };
    const bAlpha = k0 === 'gachat' ? ease(segp(p, 0.45, 0.7)) : 1;
    mark(ch.ib, 'ACHAT · ' + dt(d.buyDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }), isNum(d.bpx) ? money(d.bpx, d.bccy) : '', C.ink, 0, bAlpha);
    if (sell && k0 === 'gvente') mark(ch.is, 'VENTE · ' + dt(d.sellDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }), isNum(d.spx) ? money(d.spx, d.sccy) : '', win ? C.green : C.red, 1, ease(segp(p, 0.3, 0.55)));
    if (!sell && k0 === 'gdepuis'){ const xe = G.px(G.n - 1), ye = G.py(ch.S[G.n - 1]); sx.save(); sx.globalAlpha *= ease(segp(p, 0.3, 0.55)); sx.fillStyle = win ? C.green : C.red; sx.beginPath(); sx.arc(xe, ye, 16, 0, 7); sx.fill(); chipD("AUJOURD'HUI", xe + 20, box.y + 34 + 96, 30, win ? C.green : C.red, '#fff', 'right'); sx.restore(); }
    if (k0 !== 'gachat' && isNum(d.perf)){ const v = d.perf * ease(segp(p, 0.45, 0.9)), tv = sgn(v, 1); sx.save(); sx.globalAlpha *= ease(segp(p, 0.4, 0.6));
      const z = fit2(tv, 130 * k, 900); T2(tv, 540, box.y + box.h + 85 + 120 * k, z, win ? C.green : C.red); T2(dur(d.days) + (sell && d.divs > 0 ? ' · dividendes compris' : ''), 540, box.y + box.h + 85 + 168 * k, 34 * k, C.ink2, 'center', BF, 700); sx.restore(); }
  }
  function sceneDraw(s, p, Rg){ const f = getCfg().fmt; if (f === 'hebdo') drawHebdo(s, p, Rg); else drawFmt(f, s, p, Rg); }
  function frame(){
    const cv = $('sdShortCv'); if (!cv) return; sx = cv.getContext('2d'); C = THEMES[getCfg().theme] || THEMES.beige; LAY = getCfg().layout;
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalAlpha = 1; sx.fillStyle = C.bg; sx.fillRect(0, 0, 1080, 1920);
    if (!DATA){ T2(dataErr ? 'Donnees indisponibles' : 'Chargement…', 540, 900, 60, C.ink); if (dataErr) para(dataErr, 540, 980, 900, 30, C.dim); return; }
    const cur = at(tt), manual = !!fc().manual;
    if (cur && cur.s.k === 'ecran'){   // écran partagé : ton écran en haut, ta webcam en dessous (toujours)
      const pp = fc().p, a = ease(segp(cur.p, 0, 1)); sx.save(); sx.globalAlpha = a; T2(up(pp.titre).slice(0, 48), 540, 150, fit2(up(pp.titre).slice(0, 48), 70, 980), C.ink);
      screenDraw(30, 200, 1020, 760); camDraw(130, 1000, 820, 600, false, 40); sx.lineWidth = 6; sx.strokeStyle = C.gold; R2(130, 1000, 820, 600, 40); sx.stroke(); sx.restore();
      const im = imgNow('data/wolf-tete.png'); if (im) sx.drawImage(im, 350, 1622, 52, 52); T2('Wolf Academy Invest', 565, 1660, 32, C.sig, 'center', BF, 700); }
    else if (cur && vtFaceOf(cur.s)){ const a = ease(segp(cur.p, 0, 0.12)); sx.save(); sx.globalAlpha = a; vtFaceDraw(vtFaceOf(cur.s), cur.p); sx.restore(); }
    else {
      const Rg = region();
      if (LAY === 'split') camDraw(0, 0, 1080, 700, false);
      if (cur){ sx.save(); sx.beginPath(); { const cy = Rg.cy != null ? Rg.cy : Rg.y; sx.rect(Rg.x, cy, Rg.w, Rg.h + Rg.y - cy); } sx.clip(); const p = cur.p, ain = ease(segp(p, 0, 0.1)), aout = (manual || cur.s.k === 'end' || cur.s.k === 'fin') ? 1 : 1 - segp(p, 0.93, 1);
        sx.globalAlpha = Math.min(ain, aout); sx.translate(0, (1 - ain) * 30); try { sceneDraw(scn(cur.s.k), p, Rg); } catch(e){ console.warn('Short', e); } sx.restore(); sx.globalAlpha = 1; }
      if (LAY === 'bulle'){ const B = bubble(); camDraw(B.x, B.y, B.d, B.d, true); sx.beginPath(); sx.arc(B.x + B.d / 2, B.y + B.d / 2, B.d / 2 + 6, 0, 7); sx.strokeStyle = C.gold; sx.lineWidth = 8; sx.stroke();
        if (B.tx != null){ T2('WOLF', B.tx, B.ty, 64, C.ink, B.al); T2('ACADEMY INVEST', B.tx, B.ty + 60, 42, C.ink2, B.al); T2(getCfg().fmt === 'hebdo' ? 'Chaque semaine, le vrai portefeuille' : 'La bourse, simplement', B.tx, B.ty + 104, 28, C.dim, B.al, BF, 700); } }
      else { const im = imgNow('data/wolf-tete.png'), y = LAY === 'split' ? 1640 : 1560; if (im) sx.drawImage(im, 350, y - 38, 52, 52); T2('Wolf Academy Invest', 565, y - 2, 32, C.sig, 'center', BF, 700); } }
    const a = active(); let acc = 0; const gp = 8, W = (1080 - 120 - gp * (a.length - 1)) / Math.max(1, a.length);
    a.forEach((s, i) => { const X = 60 + i * (W + gp); sx.fillStyle = C.track; R2(X, 40, W, 10, 5); sx.fill(); const fq = clamp((tt - acc) / (+s.dur || 3)); if (fq > 0){ sx.fillStyle = C.gold; R2(X, 40, Math.max(10, W * fq), 10, 5); sx.fill(); } acc += +s.dur || 3; });
    if (countdown > 0){ sx.fillStyle = 'rgba(0,0,0,.55)'; sx.fillRect(0, 0, 1080, 1920); T2(String(countdown), 540, 1040, 360, '#fff'); }
    if ($('sdSafe') && $('sdSafe').checked && !recording){ sx.fillStyle = 'rgba(255,40,40,.22)'; sx.fillRect(0, 1580, 1080, 340); sx.fillRect(930, 860, 150, 720); T2('Cache par YouTube', 540, 1700, 34, '#fff', 'center', BF, 800); }
  }
  let last = 0, tw = 0;
  // Mode « à la main » : chaque scène joue son animation puis RESTE affichée jusqu'à → (ou clic / télécommande).
  // dtm jamais NÉGATIF : l'heure d'une image (now) peut être un peu ANTÉRIEURE à performance.now() relevé au moment de la tape ;
  // l'horloge reculait alors juste avant le début de l'étape demandée et la tape était annulée (il fallait retaper).
  function loop(now){ const dtm = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = Math.max(last, now);
    if (playing && countdown <= 0) tw += dtm;   // horloge des mouvements continus : tourne même quand l'étape est finie (mode à la main), s'arrête quand l'écran est figé
    if (playing && countdown <= 0){ const T0 = total();
      // Mode à la main : l'étape s'affiche EN ENTIER en 1,2 s au plus après la tape (avant, son animation durait toute l'étape,
      // 2 à 4 s : on croyait que la tape n'était pas passée et on retapait, ce qui sautait une étape).
      if (fc().manual){ const cur = at(tt), sp = cur ? Math.max(1, (cur.b - cur.a) / 1.2) : 1; tt = Math.min(tt + dtm * sp, (cur ? cur.b : T0) - 0.001); }
      else { tt += dtm; if (tt >= T0){ if (recording){ stopRec(); tt = T0 - 0.001; playing = false; } else tt = 0; } } }
    frame(); uiTick(); raf = requestAnimationFrame(loop); }
  // ◀ ▶ : exactement UNE étape par tape, calculée sur le numéro de l'étape (plus sur le temps écoulé : ◀ rejouait l'étape en
  // cours au lieu de revenir en arrière, il fallait taper plusieurs fois). ↺ sert à rejouer.
  function stepStart(i){ let acc = 0; const a = active(); for (let k = 0; k < i && k < a.length; k++) acc += +a[k].dur || 3; return acc; }
  function goStep(d){ const cur = at(tt); if (!cur) return; const a = active(), i = Math.max(0, Math.min(a.length - 1, a.indexOf(cur.s) + d));
    if (d > 0 && a.indexOf(cur.s) >= a.length - 1){ playing = true; last = performance.now(); syncPlay(); return; }
    tt = stepStart(i) + 0.0005; playing = true; last = performance.now(); frame(); uiTick(); syncPlay(); }
  function next(){ goStep(1); }
  function prev(){ goStep(-1); }
  function syncPlay(){ const pb = document.querySelector('[data-sd-s="play"]'); if (pb) pb.textContent = playing ? '⏸ Figer' : '▶ Lecture'; }
  // Espace : fige l'écran (animations, défilement) — la webcam et le micro continuent d'être enregistrés.
  function toggleFreeze(){ if (countdown > 0) return; playing = !playing; last = performance.now(); syncPlay(); }
  let lastK = null;
  function uiTick(){ const el = $('sdShortTime'); if (el){ const cur = at(tt), a = active(), i = cur ? a.indexOf(cur.s) + 1 : 0;
      el.textContent = (fc().manual ? 'Étape ' + i + ' / ' + a.length : fr(tt, 1) + ' s / ' + Math.round(total()) + ' s') + (!playing ? ' · ❄ figé' : '') + (recording ? ' · ⏺ ENREGISTREMENT' : ''); }
    const cur = at(tt), pt = $('sdPrompt'); if (cur && pt && cur.s.k !== lastK){ lastK = cur.s.k; const o = fc(), S0 = scn(cur.s.k); pt.textContent = (o.texts[cur.s.k] != null && o.texts[cur.s.k] !== '' ? o.texts[cur.s.k] : (DATA && S0 ? safeSay(S0) : '')); const ps = $('sdPromptShoot'); if (ps) ps.textContent = pt.textContent; document.querySelectorAll('#sdScenes li').forEach(li => li.classList.toggle('on', li.dataset.k === cur.s.k)); } }
  const safeSay = S0 => { try { return S0.say(DATA, fc().p) || ''; } catch(e){ return ''; } };

  /* --- interface --- */
  const stkSel = (key, label) => `<label class="sd-f">${esc(label)}<select data-sd-p="${key}"><option value="">Aucun</option>${Object.entries(STK).map(([k2, v]) => `<option value="${k2}" ${fc().p[key] === k2 ? 'selected' : ''}>${esc(v[0])}</option>`).join('')}</select></label>`;
  const txtIn = (key, label, ph) => `<label class="sd-f">${esc(label)}<input data-sd-p="${key}" value="${esc(fc().p[key] || '')}" placeholder="${esc(ph || '')}"></label>`;
  const area = (key, label, ph) => `<label class="sd-f">${esc(label)}<textarea data-sd-p="${key}" rows="4" placeholder="${esc(ph || '')}">${esc(fc().p[key] || '')}</textarea></label>`;
  const coPick = (label, key = 'co') => { const co = key === 'add' ? null : fc().p[key]; return `<div class="sd-grp"><span>${esc(label)}</span>${co ? `<div class="sd-chips"><span class="sd-chip">${co.logoid ? `<img src="${esc(tvLogo(co.logoid))}" alt="">` : ''}${esc(co.name || co.sym)}<button type="button" data-sd-corm="${key}" aria-label="Retirer">✕</button></span></div>` : ''}
    <input class="sd-search" id="sdCoQ_${key}" data-sd-coq="${key}" placeholder="Chercher une action ou un ETF (TradingView)…" autocomplete="off"><div class="sd-sugg" id="sdCoSugg_${key}"></div></div>`; };
  const ovIn = (key, label, auto) => `<label class="sd-f">${esc(label)}<input data-sd-p="${key}" value="${esc(fc().p[key] || '')}" placeholder="${esc(auto != null && auto !== '' ? 'Auto : ' + auto : 'à saisir')}"></label>`;
  const yrsSel = (key, label, opts) => `<label class="sd-f">${esc(label)}<select data-sd-p="${key}">${opts.map(v => `<option value="${v}" ${String(fc().p[key]) === String(v) ? 'selected' : ''}>${v} an${v > 1 ? 's' : ''}</option>`).join('')}</select></label>`;
  function fmtSettings(){
    const f = getCfg().fmt, p = fc().p, c = getCfg();
    if (f === 'hebdo') return `<label class="sd-f">Semaine<select data-sd-sc="per"><option value="w0" ${c.per === 'w0' ? 'selected' : ''}>Cette semaine</option><option value="w1" ${c.per === 'w1' ? 'selected' : ''}>La semaine dernière</option></select></label>`;
    if (f === 'ecran') return txtIn('titre', 'Titre (accroche et bandeau au-dessus de l’écran)') + txtIn('sous', 'Encadré sous le titre') + stkSel('sticker', 'Loup de l’accroche')
      + `<div class="sd-devs"><button type="button" data-sd-s="scr">${scr ? '🖥 Écran partagé ✔ (changer)' : '🖥 Partager un écran ou une fenêtre'}</button>${scr ? '<button type="button" data-sd-s="scrstop">Arrêter le partage</button>' : ''}</div>
      <label class="sd-f">Zoom sur l’écran<select data-sd-p="zoom">${[['1', 'Écran entier'], ['1.5', 'Zoom ×1,5'], ['2', 'Zoom ×2'], ['3', 'Zoom ×3']].map(([v, l]) => `<option value="${v}" ${String(p.zoom) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="sd-f">Zone zoomée<select data-sd-p="focus">${[['c', 'Centre'], ['hg', 'Haut gauche'], ['h', 'Haut'], ['hd', 'Haut droite'], ['g', 'Gauche'], ['d', 'Droite'], ['bg', 'Bas gauche'], ['b', 'Bas'], ['bd', 'Bas droite']].map(([v, l]) => `<option value="${v}" ${p.focus === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="sd-sub">Astuce : partage une FENÊTRE (TradingView, l’onglet Analyse…) et garde le Studio visible à côté pour utiliser → et Espace. Le zoom se change même pendant l’enregistrement.</p>` + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'verite') return coPick('Entreprise (facultatif : son logo et ses vrais chiffres)', 'co')
      + `<label class="sd-f">Affichage des phrases<select data-sd-p="face"><option value="" ${!p.face ? 'selected' : ''}>Texte en grand (fond uni)</option><option value="1" ${p.face === '1' ? 'selected' : ''}>Face caméra : toi en plein écran, la phrase en sous-titre</option></select></label>`
      + area('phrases', 'Tes phrases : une ligne = un écran (8 au plus)', 'Une phrase par ligne')
      + `<p class="sd-f" style="font-size:12px;opacity:.8;line-height:1.5;margin:0">Écris comme tu parles. <b>*mot*</b> = surligné en jaune.<br>Le vrai chiffre de l’entreprise entre crochets : <b>[résultat] [marge] [fcf] [ca] [croissance] [per] [dette] [capi] [rendement] [1 an]</b>, ou ton propre chiffre : <b>[=−340 M€ | pertes 2025]</b>.<br>Une ligne qui commence par <b>@</b> = face caméra (une ligne avec seulement <b>@</b> = toi en plein écran, sans texte). Les phrases avec un chiffre restent en écran texte.</p>`
      + stkSel('sticker', 'Loup de la 1re phrase (écran texte)') + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'explique') return txtIn('titre', 'Titre') + txtIn('sous', 'Encadré sous le titre') + area('points', 'Tes points (un par ligne, 5 au plus)', 'Un point par ligne') + coPick('Entreprise (logo, facultatif)', 'co') + stkSel('sticker', 'Loup du titre') + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'chute' || f === 'monte') return coPick('Action', 'co') + `<label class="sd-f">${f === 'monte' ? 'Plus bas' : 'Plus haut'} cherché sur<select data-sd-p="yrs">${[['1', '1 an'], ['2', '2 ans'], ['3', '3 ans'], ['5', '5 ans'], ['10', '10 ans'], ['max', 'Tout l’historique']].map(([v, l]) => `<option value="${v}" ${String(p.yrs) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`
      + stkSel('sticker', 'Loup du choc') + area('raisons', f === 'monte' ? 'Pourquoi ça monte (une raison par ligne)' : 'Pourquoi ça chute (une raison par ligne)') + txtIn('question', 'La question') + txtIn('verdict', 'Ton verdict (apparaît sous la question)') + stkSel('sticker2', 'Loup de la question') + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'fiche') return `<label class="sd-f">Fiche thèse à mettre en avant<select data-sd-p="id">${(ficheList || []).map(x => `<option value="${esc(x.id)}" ${p.id === x.id ? 'selected' : ''}>${esc(x.entreprise + ' · ' + String(x.date || '').split('-').reverse().join('/'))}</option>`).join('') || `<option value="">${ficheList ? 'Aucune fiche reçue (voir le message sur l’aperçu)' : 'Chargement…'}</option>`}</select></label>
      <p class="sd-sub">Nom, logo, capitalisation, cours, plus haut et chute : TradingView. Les 2 pages : aperçus enregistrés de la fiche (le verdict n'est jamais montré). Tous les textes ci-dessous sont communs à toutes les entreprises ; vide = texte par défaut. Conseil : Webcam « Écran partagé (toi en haut) ».</p>
      <label class="sd-f">Plus haut cherché sur<select data-sd-p="yrs">${[['1', '1 an'], ['2', '2 ans'], ['3', '3 ans'], ['5', '5 ans'], ['10', '10 ans'], ['max', 'Tout l’historique']].map(([v, l]) => `<option value="${v}" ${String(p.yrs) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`
      + ovIn('cap', 'Capitalisation affichée', DATA && DATA.cap ? capTxt(DATA.cap, DATA.capCcy) : '') + txtIn('rapports', 'Écran 2 : titre') + txtIn('fcf', 'Écran 2 : encadré jaune') + txtIn('question', 'Écran 2 : la question')
      + txtIn('badge', 'Écran 3 : encadré au-dessus des pages') + txtIn('gratuit', 'Écran 3 : pastille verte') + txtIn('bonus', 'Écran 3 : à côté de la pastille') + txtIn('lien', 'Écran 3 : texte de la flèche')
      + txtIn('com', 'Écran 4 : la question (vide = « Tu as déjà eu <entreprise> en portefeuille ? »)') + txtIn('url', 'Lien de la fiche (texte de publication)');
    if (f === 'univers') return `<p class="sd-sub">Tout vient de Wolf Univers : la carte de chaleur (période choisie là-bas), la liste des filières et les pages du guide PDF. Conseil : Webcam « Écran partagé (toi en haut) ».</p>`
      + txtIn('accroche', 'Écran 1 : encadré jaune') + txtIn('titre', 'Écran 1 : titre (vide = « 172 entreprises de qualité »)') + txtIn('badge', 'Écran 3 : encadré au-dessus des pages') + txtIn('gratuit', 'Écran 3 : pastille verte')
      + txtIn('bonus', 'Écran 3 : à côté de la pastille') + txtIn('lien', 'Écran 3 : texte de la flèche') + txtIn('com', 'Écran 4 : la question (vide = « Quelle filière te tente le plus ? »)') + txtIn('url', 'Lien du guide (texte de publication)');
    if (f === 'valo') return `<label class="sd-f">Entreprise (fiches de « Prix par secteur »)<select data-sd-p="nom">${(valoList || []).map(x => `<option value="${esc(x.nom)}" ${p.nom === x.nom ? 'selected' : ''}>${esc(x.nom)}${isNum(x.sc.real) ? '' : ' (pas de scénario réaliste)'}</option>`).join('') || '<option>Chargement…</option>'}</select></label>
      <p class="sd-sub">Les 3 prix viennent de TA simulation dans « Prix par secteur » (rien n’est estimé ici). Annonce-les un par un avec → : chaque scénario devient une ligne sur le graphique du cours, avec le dégradé rouge → jaune → vert.</p>
      ${txtIn('verdictT', 'Titre du verdict (vide = automatique : « Trop chère ? », « En solde ? », « Au juste prix ? »)')}
      <label class="sd-f">Période du graphique<select data-sd-p="gyrs">${[['1', '1 an'], ['2', '2 ans'], ['3', '3 ans'], ['5', '5 ans'], ['10', '10 ans'], ['max', 'Tout l’historique']].map(([v, l]) => `<option value="${v}" ${String(p.gyrs) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` + stkSel('sticker', 'Loup (vide = choisi selon le verdict)') + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'trans') return `<label class="sd-f">Opération du Wolf Portfolio<select data-sd-p="op">${(opsList || []).map(o => `<option value="${esc(o.id)}" ${p.op === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('') || '<option>Chargement…</option>'}</select></label>
      <p class="sd-sub">Dates, prix et performance (dividendes compris) calculés depuis ton journal. Wolf Portfolio seulement, jamais le PEA ni le CTO.</p>` + stkSel('sticker', 'Loup de l’accroche') + area('raisons', 'Pourquoi (une raison par ligne)') + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'resultats'){ const A = (DATA && DATA.auto) || {};
      return coPick('Entreprise', 'co') + txtIn('nomA', 'Nom affiché (raccourci, vide = nom TradingView)', '') + `<p class="sd-sub">Chiffres relevés sur TradingView (dernier trimestre publié). Une case remplie remplace le chiffre automatique : corrige ici en cas d’erreur.</p>`
        + ovIn('date', 'Date de publication (JJ/MM/AAAA)', A.date ? dS(Date.parse(A.date) / 1000) : '') + ovIn('epsA', 'Bénéfice par action PUBLIÉ', isNum(A.epsA) ? fr(A.epsA, 2) : '') + ovIn('epsE', 'Bénéfice par action ATTENDU', isNum(A.epsE) ? fr(A.epsE, 2) : '')
        + ovIn('revA', 'Chiffre d’affaires PUBLIÉ (milliards)', isNum(A.revA) ? fr(A.revA, 2) : '') + ovIn('revE', 'Chiffre d’affaires ATTENDU (milliards)', isNum(A.revE) ? fr(A.revE, 2) : '')
        + area('avis', 'Ton avis (un point par ligne)') + stkSel('sticker', 'Loup de l’accroche') + txtIn('fin', 'Encadré de fin', 'Pour la suite'); }
    if (f === 'duel') return coPick('Action A (jaune)', 'a') + txtIn('na', 'Nom affiché A (raccourci)', (p.a && p.a.name) || '') + coPick('Action B (bleue)', 'b') + txtIn('nb', 'Nom affiché B (raccourci)', (p.b && p.b.name) || '') + yrsSel('yrs', 'Période', [1, 2, 3, 5, 10, 15, 20]) + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'dividende') return coPick('Entreprise', 'co') + txtIn('nomA', 'Nom affiché (raccourci, vide = nom TradingView)', '') + txtIn('montant', 'Montant investi pour l’exemple (€)', '10000') + stkSel('sticker', 'Loup') + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'investi') return coPick('Entreprise', 'co') + txtIn('nomA', 'Nom affiché (raccourci, vide = nom TradingView)', '') + txtIn('montant', 'Montant de départ (€)', '1000') + yrsSel('yrs', 'Il y a', [1, 2, 3, 5, 10, 15, 20]) + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'programme') return `<label class="sd-f">Programme<select data-sd-p="prog">${PROG.list().map(q => `<option value="${esc(q.id)}" ${p.prog === q.id ? 'selected' : ''}>${esc((q.sem || '') + ' · ' + ((q.watch || []).length + (q.port || []).length) + ' entreprises')}</option>`).join('') || '<option value="">Aucun programme</option>'}</select></label>
      <p class="sd-sub">Le programme se compose dans l’onglet « 🗓 Sommaire hebdo » (watchlist + portefeuille, étiquettes). Une entreprise apparaît à chaque →.</p>` + txtIn('fin', 'Encadré de fin', 'Analyse complète ce samedi');
    if (f === 'annonce'){ const its = D ? Object.entries(D.items).sort((a, b) => (b[1].updatedAt || '').localeCompare(a[1].updatedAt || '')) : [];
      return `<label class="sd-f">Miniature de la vidéo (enregistrées dans « Miniatures »)<select data-sd-p="item">${its.map(([id, it]) => `<option value="${esc(id)}" ${p.item === id ? 'selected' : ''}>${esc((it.title || 'Miniature') + ' · ' + new Date(it.updatedAt || Date.now()).toLocaleDateString('fr-FR'))}</option>`).join('') || '<option value="">Aucune miniature enregistrée</option>'}</select></label>
      <p class="sd-sub">Ta tête est en haut (bulle), la miniature au milieu, une flèche animée la pointe. Avec « Écran partagé (toi en haut) », ta webcam prend tout le haut.</p>`
        + txtIn('titre', 'Titre', 'Nouvelle video') + txtIn('sous', 'Encadré jaune', "C'est sorti !") + txtIn('cta', 'Texte de la flèche', 'Clique sur la video') + txtIn('fin', 'Encadré de fin', 'Pour la suite'); }
    if (f === 'portef') return `<p class="sd-sub">Wolf Portfolio uniquement (jamais le PEA ni le CTO) : performance depuis le lancement, composition, plus grosses lignes, meilleure et pire ligne. Aucun montant en euros.</p>` + txtIn('fin', 'Encadré de fin', 'Pour la suite');
    if (f === 'garde'){ const its = p.items || [];
      return txtIn('titre', 'Titre', 'Je garde ou je jette ?') + coPick('Ajouter une entreprise (8 au plus)', 'add')
        + `<div class="sd-items">${its.map((it, i) => `<div class="sd-item">${it.logoid ? `<img src="${esc(tvLogo(it.logoid))}" alt="">` : '<i></i>'}<input data-sd-it="${i}|name" value="${esc(it.name)}" aria-label="Nom affiché" title="Nom affiché (raccourcis-le si besoin)">
          <select data-sd-it="${i}|v">${Object.entries(VERD).map(([v0, V]) => `<option value="${v0}" ${(it.v || 'garde') === v0 ? 'selected' : ''}>${V[1]}</option>`).join('')}</select>
          <input data-sd-it="${i}|why" value="${esc(it.why || '')}" placeholder="Pourquoi (facultatif)"><button type="button" data-sd-itup="${i}" aria-label="Monter">↑</button><button type="button" data-sd-itrm="${i}" aria-label="Retirer">✕</button></div>`).join('') || '<p class="sd-sub">Aucune entreprise : cherche-les ci-dessus.</p>'}</div>
        <label class="sd-f">Si je ne devais en garder qu’une<select data-sd-p="une"><option value="">(pas d’étape finale)</option>${its.map(it => `<option value="${esc(it.sym)}" ${p.une === it.sym ? 'selected' : ''}>${esc(it.name)}</option>`).join('')}</select></label>` + txtIn('fin', 'Encadré de fin', 'Pour la suite'); }
    return '';
  }
  function view(){
    const b = $('sdBody'); if (!b) return; const c = getCfg(), o = fc(), FF = F();
    b.innerHTML = `<div class="sd-short">
      <div class="sd-phonebox"><div class="sd-phone"><canvas id="sdShortCv" width="1080" height="1920" aria-label="Aperçu du short (clic = étape suivante)"></canvas></div>
        <div class="sd-sctrl"><button type="button" data-sd-s="prev" aria-label="Étape précédente">◀</button><button type="button" class="sd-main" data-sd-s="next">Suivant ▶</button><button type="button" data-sd-s="play">${playing ? '⏸ Figer' : '▶ Lecture'}</button><button type="button" data-sd-s="restart">↺</button><span id="sdShortTime" class="sd-time"></span></div>
        <div class="sd-sctrl"><button type="button" class="sd-rec" id="sdRecBtn" data-sd-s="rec">${recording ? '⏹ Arrêter l’enregistrement' : '⏺ Enregistrer le short'}</button><button type="button" class="sd-shootbtn" data-sd-s="shoot">📱 Plein écran pour filmer</button></div>
        <div class="sd-shootbar"><p id="sdPromptShoot"></p><div><button type="button" data-sd-s="prev" aria-label="Étape précédente">◀</button><button type="button" class="sd-rec" data-sd-s="rec" aria-label="Enregistrer / arrêter">${recording ? '⏹' : '⏺'}</button><button type="button" data-sd-s="next" aria-label="Étape suivante">▶</button><button type="button" data-sd-s="shootx" aria-label="Quitter le plein écran">✕</button><button type="button" class="sd-cd" data-sd-s="cd" aria-label="Durée du compte à rebours">⏱${cdSec()}s</button></div><small>${micNow ? '🎙 Micro : <b>' + esc(micNow) + '</b>' + (MIC_EXT.test(micNow) ? ' ✔' : /speakerphone|default|défaut/i.test(micNow) ? ' (= ton micro branché s’il y en a un : fais le test)' : /earpiece/i.test(micNow) ? ' ⚠ choisis plutôt « Speakerphone »' : '') + '<br>' : ''}Télécommande Bluetooth ou touche Entrée : 1er appui = enregistrer, puis étape suivante · toucher l'image = étape suivante</small></div>
        <p class="sd-sub"><b>Pendant que tu filmes :</b> <kbd>→</kbd> ou clic sur l’aperçu = étape suivante, <kbd>←</kbd> = précédente (une télécommande de présentation marche aussi), <kbd>Espace</kbd> = figer l’écran (ta webcam et ta voix continuent d’être enregistrées). Ces boutons ne sont pas filmés.</p></div>
      <div class="sd-sside">
        <div class="sd-prompt"><small>Prompteur · texte de l’étape en cours</small><p id="sdPrompt"></p></div>
        <div class="sd-card"><h3>Modèle de short</h3><div class="sd-fmts">${FMT_KEYS.map(k2 => `<button type="button" data-sd-fmt="${k2}" class="${c.fmt === k2 ? 'on' : ''}"><b>${esc(FMT[k2].name)}</b><small>${esc(FMT[k2].desc)}</small></button>`).join('')}</div></div>
        <div class="sd-card"><h3>${esc(FF.name)}</h3>${fmtSettings()}
          <label class="sd-tog"><input type="checkbox" id="sdManual" ${o.manual ? 'checked' : ''}> Avancer à la main (→ / clic), sinon les étapes défilent seules</label></div>
        <div class="sd-card"><h3>Réglages</h3>
          <label class="sd-f">Webcam<select data-sd-sc="layout">${[['bulle', 'Bulle en bas'], ['split', 'Écran partagé (toi en haut)'], ['none', 'Sans webcam']].map(([v, l]) => `<option value="${v}" ${c.layout === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          ${c.layout === 'bulle' && c.fmt !== 'annonce' ? `<label class="sd-f">Place de la bulle<select data-sd-sc="bpos">${[['d', 'À droite (hors du texte YouTube)'], ['h', 'À droite, plus haut'], ['c', 'Au centre'], ['g', 'À gauche (ancienne place)']].map(([v, l]) => `<option value="${v}" ${(c.bpos || 'd') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
          <label class="sd-f">Thème<select data-sd-sc="theme">${[['beige', 'Beige'], ['nuit', 'Nuit'], ['or', 'Or']].map(([v, l]) => `<option value="${v}" ${c.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <div class="sd-devs"><button type="button" data-sd-s="cam">${cam ? '📷 Webcam et micro activés' : '📷 Activer webcam et micro'}</button><select id="sdCamSel" aria-label="Caméra"></select><select id="sdMicSel" aria-label="Micro"></select></div>
          <label class="sd-tog"><input type="checkbox" id="sdSafe"> Montrer les zones cachées par YouTube</label>
        </div>
        <div class="sd-card"><h3>Structure du short</h3><p class="sd-sub">Coche, ordonne, règle la durée de l’animation et le texte du prompteur de chaque étape (vide = texte proposé).</p>
          <ol id="sdScenes" class="sd-scenes">${o.scenes.map((z, i) => { const S0 = scn(z.k); if (!S0) return ''; return `<li data-k="${z.k}"><div class="sd-srow"><input type="checkbox" data-sd-on="${i}" ${z.on ? 'checked' : ''} aria-label="Garder ${esc(S0.t)}"><b>${esc(S0.t)}</b><span>${esc(S0.d)}</span>
            <input type="number" min="0.5" max="10" step="0.5" value="${z.dur}" data-sd-dur="${i}" aria-label="Durée en secondes"> s<button type="button" data-sd-up="${i}" aria-label="Monter">↑</button><button type="button" data-sd-down="${i}" aria-label="Descendre">↓</button><button type="button" data-sd-go="${i}">Voir</button></div>
            <textarea data-sd-txt="${z.k}" rows="2" placeholder="${esc(DATA ? safeSay(S0) : '')}">${esc(o.texts[z.k] || '')}</textarea></li>`; }).join('')}</ol></div>
        <div class="sd-card"><h3>Texte de publication</h3><p class="sd-sub">Généré avec les chiffres du short, modifiable avant de copier.</p>
          ${['yt', 'fb'].map(k2 => `<div class="sd-pub"><div class="sd-pubh"><b>${k2 === 'yt' ? '▶ YouTube Shorts (titre + description)' : 'f Facebook'}</b><button type="button" data-sd-copy="${k2}">📋 Copier</button></div>
            <textarea id="sdPub_${k2}" data-sd-pub="${k2}" rows="${k2 === 'yt' ? 12 : 9}">${esc(pubText(k2))}</textarea></div>`).join('')}
          <div class="sd-sctrl"><button type="button" data-sd-s="pubreset">↻ Régénérer les textes</button><span id="sdPubMsg" class="sd-time"></span></div></div>
        ${dataErr ? '<p class="sd-warn">⚠ ' + esc(dataErr) + '</p>' : ''}
      </div></div>`;
    lastK = null; devices();
    const cv = $('sdShortCv'); if (cv) cv.addEventListener('click', () => { if (!countdown) next(); });
    if (!raf){ last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!DATA && !dataErr) loadData().then(() => { if (ui.tab === 'short' && !recording) view(); });
  }
  function reload(){ pubOv = { yt: null, fb: null }; DATA = null; dataErr = null; if (!recording){ tt = 0; } view(); }
  async function coSearch(q, key){ const box = $('sdCoSugg_' + key); if (!box) return; if (q.trim().length < 2){ box.innerHTML = ''; return; }
    try { coSugg = await tvSearch(q); } catch(e){ coSugg = []; }
    box.innerHTML = coSugg.length ? coSugg.map((r, i) => `<button type="button" data-sd-copick="${key}|${i}">${r.logoid ? `<img src="${esc(tvLogo(r.logoid))}" alt="">` : '<i></i>'}<b>${esc(r.name)}</b><span>${esc(r.symbol)}</span></button>`).join('') : '<p class="sd-sub">Aucun résultat (serveur local ?).</p>'; }
  async function devices(){ if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try { const ds = await navigator.mediaDevices.enumerateDevices(), cs = $('sdCamSel'), ms = $('sdMicSel'); if (!cs || !ms) return;
      cs.innerHTML = ds.filter(d => d.kind === 'videoinput').map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || 'Caméra ' + (i + 1))}</option>`).join('') || '<option value="">Aucune caméra</option>';
      ms.innerHTML = ds.filter(d => d.kind === 'audioinput').map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || 'Micro ' + (i + 1))}</option>`).join('') || '<option value="">Aucun micro</option>';
      const c = getCfg(), mics = ds.filter(d => d.kind === 'audioinput');
      if (c.cam) cs.value = c.cam;
      // Micro : celui choisi s'il est toujours branché, sinon un micro EXTERNE en priorité (récepteur DJI en USB-C = « USB audio »,
      // en Bluetooth = « Bluetooth headset ») plutôt que le micro du téléphone (« Speakerphone » / « Headset earpiece »).
      const ext = mics.find(d => MIC_EXT.test(d.label || ''));
      if (c.mic && mics.some(d => d.deviceId === c.mic) && !(ext && c.micAuto && c.mic !== ext.deviceId)) ms.value = c.mic;
      else if (ext){ ms.value = ext.deviceId; c.micAuto = true; }
      if (!devWatch && navigator.mediaDevices.addEventListener){ devWatch = true; navigator.mediaDevices.addEventListener('devicechange', async () => { const before = ms && ms.value; await devices(); const m2 = $('sdMicSel'); if (cam && !recording && m2 && m2.value !== before) startCam(); }); }
    } catch(e){} }
  const MIC_EXT = /usb|dji|bluetooth|wireless|lav|rx|externe|external|wired/i;
  let devWatch = false, micNow = '';
  async function startCam(){
    stopCam(); const c = getCfg(), cs = $('sdCamSel'), ms = $('sdMicSel');
    const vid = cs && cs.value && !(PHONE && !c.cam) ? { deviceId: { exact: cs.value } } : { facingMode: 'user' }, aud = Object.assign(ms && ms.value ? { deviceId: { exact: ms.value } } : {},
      // Son BRUT, comme l'appli caméra : sans ça Chrome traite la voix comme un appel téléphonique (anti-écho, réduction de bruit,
      // gain automatique : son étouffé et « pompé ») et Android bascule en mode communication.
      { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 }, sampleRate: { ideal: 48000 } });
    try { cam = await navigator.mediaDevices.getUserMedia({ video: Object.assign(typeof vid === 'object' ? vid : {}, { width: { ideal: 1280 }, height: { ideal: 720 } }), audio: aud });
      camVideo = document.createElement('video'); camVideo.muted = true; camVideo.playsInline = true; camVideo.srcObject = cam; await camVideo.play();
      const real = cam.getVideoTracks()[0] && cam.getVideoTracks()[0].getSettings ? cam.getVideoTracks()[0].getSettings().deviceId : '';
      c.cam = real || (cs ? cs.value : ''); if (ms) c.mic = ms.value;
      const at0 = cam.getAudioTracks()[0]; micNow = at0 ? (at0.label || 'micro') : 'aucun micro'; persist(); }
    catch(e){ cam = null; camVideo = null; const w = $('sdPrompt'); if (w) w.textContent = '⚠ Webcam ou micro refusés : ' + e.message; }
    if (!recording) view();
  }
  function stopCam(){ if (cam) cam.getTracks().forEach(tk => tk.stop()); cam = null; camVideo = null; }
  async function startScreen(){
    try { const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false }); stopScreen(); scr = s;
      scrVideo = document.createElement('video'); scrVideo.muted = true; scrVideo.playsInline = true; scrVideo.srcObject = scr; await scrVideo.play();
      scr.getVideoTracks().forEach(t => t.addEventListener('ended', () => { scr = null; scrVideo = null; if (!recording) view(); })); }
    catch(e){ const w = $('sdPrompt'); if (w) w.textContent = '⚠ Partage d’écran annulé ou refusé : ' + e.message; }
    if (!recording) view(); }
  function stopScreen(){ if (scr) scr.getTracks().forEach(tk => tk.stop()); scr = null; scrVideo = null; }
  function pickMime(){ const L = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']; return L.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || ''; }
  async function startRec(){
    if (!DATA){ return; } if (getCfg().layout !== 'none' && !cam) await startCam(); if (getCfg().fmt === 'ecran' && !cam) await startCam();
    const cv = $('sdShortCv'); if (!cv || !cv.captureStream){ const w = $('sdPrompt'); if (w) w.textContent = '⚠ Enregistrement impossible dans ce navigateur (utilise Chrome ou Edge).'; return; }
    const stream = cv.captureStream(30); if (cam) cam.getAudioTracks().forEach(tk => stream.addTrack(tk));
    const mime = pickMime(); recChunks = [];
    // Vrai MP4 (durée et index au début) : YouTube sur le téléphone refusait les fichiers de MediaRecorder (js/enregistreur-mp4.js)
    rec = null; try { if (window.WOLF_MP4) rec = await WOLF_MP4.create(stream, { width: cv.width, height: cv.height, videoBitsPerSecond: 8e6 }); } catch(e){ rec = null; }
    if (!rec) try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8e6, audioBitsPerSecond: 192000 } : { audioBitsPerSecond: 192000 }); } catch(e){ const w = $('sdPrompt'); if (w) w.textContent = '⚠ ' + e.message; return; }
    rec.ondataavailable = ev => { if (ev.data && ev.data.size) recChunks.push(ev.data); };
    rec.onstop = () => {
      if (rec && !rec.blob && rec.error){ const w = $('sdPrompt'); if (w) w.textContent = '⚠ Vidéo non enregistrée : ' + (rec.error.message || rec.error); recording = false; rec = null; view(); return; }
      const type = (rec && rec.mimeType) || mime || 'video/webm', blob = (rec && rec.blob) || new Blob(recChunks, { type }), ext = /mp4/.test(type) ? 'mp4' : 'webm';
      const nm = getCfg().fmt === 'hebdo' ? 'wolf-portfolio-semaine-' + (DATA ? DATA.week : '') : 'wolf-short-' + getCfg().fmt + '-' + today();
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nm + '.' + ext; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
      if (PHONE || matchMedia('(pointer: coarse)').matches) doneSheet(blob, nm + '.' + ext);
      recording = false; rec = null; view(); };
    tt = 0; playing = false; for (countdown = cdSec(); countdown > 0; countdown--){ await new Promise(r => setTimeout(r, 1000)); }
    countdown = 0; recording = true; rec.start(250); playing = true; last = performance.now(); syncPlay();
    recLabels();   // jamais view() ici : le canvas filmé serait remplacé
  }
  function stopRec(){ if (rec && rec.state !== 'inactive') rec.stop(); playing = false; }
  function recLabels(){ document.querySelectorAll('[data-sd-s="rec"]').forEach(b => { b.textContent = b.closest('.sd-shootbar') ? (recording ? '⏹' : '⏺') : (recording ? '⏹ Arrêter l’enregistrement' : '⏺ Enregistrer le short'); b.classList.toggle('on', recording); }); }
  // Plein écran pour filmer (téléphone) : l'aperçu prend tout l'écran, les boutons flottent par-dessus (ils ne sont pas filmés :
  // seul le canvas l'est). La classe est posée sur <body> pour survivre aux reconstructions de la vue.
  let shooting = false, wake = null;
  // Trépied (2026-12-19) : compte à rebours réglable (le temps de se placer), écran gardé allumé, télécommande Bluetooth.
  const CD_KEY = 'wolfStudioCd', cdSec = () => { const v = +localStorage.getItem(CD_KEY); return [3, 5, 10].includes(v) ? v : 3; };
  function cdCycle(){ const n = { 3: 5, 5: 10, 10: 3 }[cdSec()]; try { localStorage.setItem(CD_KEY, n); } catch(e){} cdLabels(); }
  function cdLabels(){ document.querySelectorAll('[data-sd-s="cd"]').forEach(b => { b.textContent = '⏱' + cdSec() + 's'; }); }
  async function wakeOn(){ try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch(e){} }
  function wakeOff(){ try { if (wake) wake.release(); } catch(e){} wake = null; }
  document.addEventListener('visibilitychange', () => { if (shooting && document.visibilityState === 'visible') wakeOn(); });
  async function enterShoot(){
    shooting = true; document.body.classList.add('sd-shooting');
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch(e){}
    try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('portrait'); } catch(e){}
    if (getCfg().layout !== 'none' && !cam) startCam();
    wakeOn(); lastK = null;
  }
  // Retour au toucher en mode tournage : petite vibration + bouton qui s'enfonce (on sait que la tape est passée)
  function tapFx(b){ if (!shooting) return; try { navigator.vibrate && navigator.vibrate(12); } catch(e){} if (b){ b.classList.add('sd-hit'); setTimeout(() => b.classList.remove('sd-hit'), 140); } }
  function exitShoot(){ shooting = false; wakeOff(); document.body.classList.remove('sd-shooting'); try { if (document.fullscreenElement) document.exitFullscreen(); } catch(e){} }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && shooting && !recording && !countdown) exitShoot(); });
  // Fin d'enregistrement sur téléphone : partager directement (galerie, YouTube, WhatsApp…) en plus du fichier téléchargé.
  function doneSheet(blob, name){
    const file = new File([blob], name, { type: blob.type });
    if (!(navigator.canShare && navigator.canShare({ files: [file] }))) return;
    const old = $('sdDone'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'sdDone'; el.className = 'sd-done';
    el.innerHTML = `<div><b>✅ Short enregistré</b><small>${esc(name)} · ${(blob.size / 1048576).toFixed(1).replace('.', ',')} Mo (aussi dans tes téléchargements)</small><button type="button" class="sd-rec" data-done="share">📤 Enregistrer / partager</button><button type="button" data-done="x">Fermer</button></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', async e => { const b = e.target.closest('[data-done]'); if (!b) return;
      if (b.dataset.done === 'share'){ try { await navigator.share({ files: [file], title: name }); } catch(err){} }
      el.remove(); });
  }

  /* --- texte de publication (YouTube / Facebook) --- */
  const tag = n => '#' + String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '').toLowerCase();
  const deN = n => /^[aeiouyhâéèêîïôûAEIOUYHÂÉÈÊÎÏÔÛ]/.test(n) ? 'd’' + n : 'de ' + n;
  const WARN = '⚠️ Contenu éducatif, pas un conseil en investissement.';
  const BASE_TAGS = '#shorts #bourse #investissement #actions #wolfacademyinvest';
  function pubText(k){
    if (pubOv[k] != null) return pubOv[k];
    const d = DATA, f = getCfg().fmt, pp = fc().p; if (!d) return dataErr ? '' : 'Chargement des chiffres…';
    const pr = v => sgn(v, 1);
    const pack = (yt1, body, fbBody, extraTags) => k === 'yt' ? `${yt1} #shorts\n\n${body}\n\n🎥 Abonne-toi pour la suite.\n${WARN}\n\n${BASE_TAGS} ${extraTags || ''}`.trim() : `${fbBody}\n\nEt toi, tu en penses quoi ? Dis-le en commentaire 👇\n\n⚠️ Pas un conseil en investissement.\n#bourse #investissement ${extraTags || ''}`.trim();
    if (f === 'hebdo'){
      const names = [d.op && d.op.nom].concat(d.top.map(t => t.name)).filter(Boolean), firm = [...new Set(names.map(tag))].filter(t => t.length > 2).slice(0, 3);
      const opLine = d.op ? (d.op.type === 'SELL' ? `Vente ${deN(d.op.nom)}${isNum(d.op.perf) ? ' (' + pr(d.op.perf) + ' en ' + d.op.days + ' jours)' : ''}` : `Achat ${deN(d.op.nom)}`) : 'Aucune opération cette semaine';
      const ec = d.wolf - d.cac, pts = `${fr(Math.abs(ec), 1)} point${Math.abs(ec) >= 2 ? 's' : ''}`, verdict = ec >= 0 ? pts + ' devant le CAC 40' : pts + ' derrière le CAC 40';
      if (k === 'yt') return `Wolf Portfolio, semaine ${d.week} : ${pr(d.wolf)} (${verdict}) #shorts\n\nLe bilan de la semaine ${d.week} de mon portefeuille public, le Wolf Portfolio.\n\n📊 Cette semaine\n• Wolf Portfolio : ${pr(d.wolf)}\n• CAC 40 : ${pr(d.cac)}\n• S&P 500 (en euros) : ${pr(d.spx)}\n• Depuis le lancement : ${pr(d.since.wolf)}\n\n🔁 ${opLine}${d.top[0] ? `\n🥇 En tête : ${d.top[0].name} (${pr(d.top[0].v)})` : ''}${d.flop[0] ? `\n🔻 Lanterne rouge : ${d.flop[0].name} (${pr(d.flop[0].v)})` : ''}\n\n🎥 L'analyse complète, c'est samedi sur la chaîne. Abonne-toi pour ne pas la rater.\n⚠️ Contenu éducatif, pas un conseil en investissement. Les performances passées ne préjugent pas des performances futures.\n\n#shorts #bourse #investissement #wolfportfolio #cac40 #sp500 #actions #portefeuille #pea #wolfacademyinvest ${firm.join(' ')}`.trim();
      return `🐺 Semaine ${d.week} pour le Wolf Portfolio : ${pr(d.wolf)} !\n\nPendant ce temps, le CAC 40 fait ${pr(d.cac)} et le S&P 500 ${pr(d.spx)} en euros. Depuis le lancement, le portefeuille affiche ${pr(d.since.wolf)}.\n\n👉 ${opLine}.${d.top[0] ? `\n🥇 ${d.top[0].name} mène la danse (${pr(d.top[0].v)}).` : ''}\n\nEt toi, ta semaine en bourse, c'était comment ? Dis-le en commentaire 👇\nL'analyse complète arrive samedi sur YouTube.\n\n⚠️ Pas un conseil en investissement.\n#bourse #investissement #wolfportfolio ${firm.slice(0, 2).join(' ')}`.trim(); }
    if (f === 'ecran') return pack(pp.titre || 'Regarde ça', `${pp.titre || ''}${pp.sous ? ' : ' + pp.sous : ''}`, `🐺 ${pp.titre || ''}${pp.sous ? '\n' + pp.sous : ''}`, '');
    if (f === 'verite'){ const L = lines(pp.phrases).map(l => vtParse(l).txt.replace(/\*/g, '')).filter(Boolean), t0 = pp.co ? tag(pp.co.name) : ''; return pack(L[0] || 'La vérité du loup', L.join('\n'), '🐺 ' + L.join('\n'), '#bourse #investir #mindset ' + t0); }
    if (f === 'explique'){ const L = lines(pp.points), t0 = pp.co ? tag(pp.co.name) : ''; return pack(pp.titre, `${pp.titre}\n\n${L.map((l, i) => (i + 1) + '. ' + l).join('\n')}`, `💡 ${pp.titre}\n\n${L.map(l => '👉 ' + l).join('\n')}`, '#educationfinanciere #apprendre ' + t0); }
    if (f === 'monte'){ const t0 = tag(d.name); return pack(`${d.name} : ${sgn(d.drop, 0)} depuis son plus bas`, `${d.name} a pris ${fr(Math.abs(d.drop), 0)} % depuis son plus bas (${money(d.max, d.ccy)} → ${money(d.last, d.ccy)}).\n\nPourquoi ?\n${lines(pp.raisons).map(l => '• ' + l).join('\n')}\n\n${pp.question}${pp.verdict ? ' ' + pp.verdict + '.' : ''}`,
      `📈 ${d.name} : ${sgn(d.drop, 0)} depuis son plus bas.\n\n${lines(pp.raisons).map(l => '• ' + l).join('\n')}\n\n${pp.question}`, t0 + ' #hausse #bourse'); }
    if (f === 'chute'){ const t0 = tag(d.name); return pack(`${d.name} : ${sgn(d.drop, 0)} depuis son plus haut`, `${d.name} a perdu ${fr(Math.abs(d.drop), 0)} % depuis son plus haut (${money(d.max, d.ccy)} → ${money(d.last, d.ccy)}).\n\nPourquoi ?\n${lines(pp.raisons).map(l => '• ' + l).join('\n')}\n\n${pp.question}${pp.verdict ? ' ' + pp.verdict + '.' : ''}`,
      `📉 ${d.name} : ${sgn(d.drop, 0)} depuis son plus haut.\n\n${lines(pp.raisons).map(l => '• ' + l).join('\n')}\n\n${pp.question}`, t0 + ' #krach #opportunite'); }
    if (f === 'fiche'){ const t0 = tag(d.name), u = pp.url || 'https://masterclass.wolfacademy.fr/fiche-analyse', dd = fr(Math.abs(d.drop), 0);
      if (k === 'yt') return `${d.name} : −${dd} % depuis ses plus hauts, le bon moment pour acheter ? #shorts\n\n${d.name} a perdu ${dd} % depuis ses plus hauts (${money(d.max, d.ccy)} → ${money(d.last, d.ccy)}). J'ai épluché les rapports annuels et calculé les free cash flow : vraie opportunité ou non ?\n\n🐺 Discord : https://masterclass.wolfacademy.fr/discord\n📄 Ma fiche analyse complète (2 pages, gratuite, avec mon avis tranché) : ${u}\n🎁 Kit Investisseur du Loup : https://share.google/9nPYZSa3sh1jdv1B5\n\nEn bonus, tu rejoins ma newsletter privée et tu reçois mes prochaines analyses de stock picking.\n💬 Dis-moi en commentaire si tu as déjà eu ${d.name} en portefeuille.\n\n${WARN}\n\n${BASE_TAGS} ${t0} #analyse #stockpicking`.trim();
      return `📉 ${d.name} : −${dd} % depuis ses plus hauts. Opportunité ou piège ?\n\nJ'ai épluché les rapports annuels et calculé les free cash flow. Ma fiche analyse complète (2 pages) est gratuite ici 👉 ${u}\n\nTu as déjà eu ${d.name} en portefeuille ? Dis-le en commentaire 👇\n\n⚠️ Pas un conseil en investissement.\n#bourse #investissement ${t0}`.trim(); }
    if (f === 'univers'){ const FICHES = 'https://masterclass.wolfacademy.fr/fiche-analyse', u = pp.url || FICHES;
      if (k === 'yt') return `${d.n} entreprises de qualité, rangées en ${d.nf} filières (guide gratuit) #shorts\n\nMa liste du loup : ${d.n} entreprises que je suis, filière par filière, avec leur logo, dans un guide PDF gratuit.\n\n📘 Le guide${u === FICHES ? ' (avec mes fiches d’analyse, via ma newsletter)' : ''} : ${u}\n🐺 Discord : https://masterclass.wolfacademy.fr/discord\n${u === FICHES ? '' : '📄 Mes fiches d’analyse : ' + FICHES + '\n'}\n${d.names.map(n => '• ' + n).join('\n')}\n\n${WARN}\n\n${BASE_TAGS} #wolfunivers #actions #guide`.trim();
      return `🐺 Ma liste du loup : ${d.n} entreprises de qualité, rangées en ${d.nf} filières.\n\nLe guide PDF est gratuit ici${u === FICHES ? ' (avec mes fiches d’analyse)' : ''} 👉 ${u}\n\nQuelle filière te tente le plus ? Dis-le en commentaire 👇\n\n⚠️ Pas un conseil en investissement.\n#bourse #investissement #wolfunivers`; }
    if (f === 'valo'){ const t0 = tag(d.nom), q = pot(d, 'real'); return pack(`${d.nom} : mon prix juste${isNum(q) ? ' (' + sgn(q) + ')' : ''}`, `Cours actuel : ${money(d.cours, d.ccy)}\n\n🔴 Pessimiste : ${money(d.sc.pess, d.ccy)}\n🔵 Réaliste : ${money(d.sc.real, d.ccy)}\n🟢 Optimiste : ${money(d.sc.opt, d.ccy)}\n\nMon prix juste : ${money(d.sc.real, d.ccy)}.`,
      `🎯 ${d.nom} cote ${money(d.cours, d.ccy)}. Mon prix juste : ${money(d.sc.real, d.ccy)}${isNum(q) ? ' (' + sgn(q) + ')' : ''}.\n\nPessimiste ${money(d.sc.pess, d.ccy)} · Réaliste ${money(d.sc.real, d.ccy)} · Optimiste ${money(d.sc.opt, d.ccy)}`, t0 + ' #valorisation #prixjuste'); }
    if (f === 'trans'){ const t0 = tag(d.name), sell = d.type === 'SELL';
      return pack(`${sell ? "J'ai vendu" : "J'ai acheté"} ${d.name}${isNum(d.perf) ? ' (' + pr(d.perf) + ')' : ''}`, `${sell ? 'Vente' : 'Achat'} ${deN(d.name)} dans le Wolf Portfolio.\n\n📅 Achat : ${dl(d.buyDate)}${sell ? `\n📅 Vente : ${dl(d.sellDate)}` : ''}${isNum(d.perf) ? `\n📈 Performance : ${pr(d.perf)}${sell && d.divs > 0 ? ' (dividendes compris)' : ''}` : ''}\n\nPourquoi ?\n${lines(pp.raisons).map(l => '• ' + l).join('\n')}`,
        `🐺 ${sell ? "J'ai vendu" : "J'ai acheté"} ${d.name}${isNum(d.perf) ? ' : ' + pr(d.perf) : ''}.\n\n${lines(pp.raisons).map(l => '• ' + l).join('\n')}`, t0 + ' #wolfportfolio'); }
    if (f === 'resultats'){ const R = resV(d, pp), t0 = tag(d.name), beat = isNum(R.epsE) && R.epsE ? (R.epsA / R.epsE - 1) * 100 : null, vb = !isNum(beat) ? '' : beat >= 1 ? 'battus' : beat <= -1 ? 'manqués' : 'conformes';
      return pack(`${d.name} : résultats ${vb}${isNum(d.react) ? ' (' + pr(d.react) + ')' : ''}`, `Résultats de ${d.name}${R.date ? ' publiés le ' + dl(R.date) : ''}.\n\n• Bénéfice par action : ${fr(R.epsA, 2)} (attendu ${fr(R.epsE, 2)})${isNum(R.revA) ? `\n• Chiffre d'affaires : ${fr(R.revA, 2)} Md (attendu ${fr(R.revE, 2)} Md)` : ''}${isNum(d.react) ? `\n• Réaction du cours : ${pr(d.react)}` : ''}\n\nMon avis :\n${lines(pp.avis).map(l => '• ' + l).join('\n')}`,
        `📊 ${d.name} : résultats ${vb}.\n\nBénéfice par action ${fr(R.epsA, 2)} contre ${fr(R.epsE, 2)} attendu.${isNum(d.react) ? ' Le cours fait ' + pr(d.react) + ' depuis.' : ''}`, t0 + ' #resultats #earnings'); }
    if (f === 'duel'){ const A = nmA(d, pp), B = nmB(d, pp), W = d.ma >= d.mb ? A : B; return pack(`${A} ou ${B} : qui a fait mieux en ${yTxt2(d.yrs)} ?`, `${A} : x${fr(d.ma, 1)}\n${B} : x${fr(d.mb, 1)}\n\nLe gagnant : ${W}.\n(cours TradingView, hors dividendes)`, `🥊 ${A} contre ${B} en ${yTxt2(d.yrs)} : ${W} l'emporte (x${fr(Math.max(d.ma, d.mb), 1)}).`, tag(A) + ' ' + tag(B) + ' #duel'); }
    if (f === 'dividende'){ const m = +pp.montant || 10000; return pack(`${d.name} : ${fr(d.yld, 1)} % de rendement`, `${d.name} verse ${fr(d.yld, 1)} % de rendement${isNum(d.dps) ? ' (' + money(d.dps, d.ccy) + ' par action)' : ''}.${d.cagr != null ? `\nDividende en hausse de ${fr(d.cagr, 1)} % par an sur ${d.cagrN} ans.` : ''}\n\nAvec ${fr(m)} €, environ ${fr(m * d.yld / 100)} € par an, avant impôts.`,
      `💶 ${d.name} : ${fr(d.yld, 1)} % de rendement. Avec ${fr(m)} €, ça fait environ ${fr(m * d.yld / 100)} € par an.`, tag(d.name) + ' #dividende #rentepassive'); }
    if (f === 'investi'){ const m = +pp.montant || 1000; return pack(`${fr(m)} € dans ${d.name} il y a ${yTxt2(d.yrs)}`, `Si tu avais investi ${fr(m)} € dans ${d.name} il y a ${yTxt2(d.yrs)}, tu aurais aujourd'hui ${fr(Math.round(m * d.mult / 10) * 10)} € (x${fr(d.mult, 1)}, hors dividendes).`,
      `💸 ${fr(m)} € dans ${d.name} il y a ${yTxt2(d.yrs)} = ${fr(Math.round(m * d.mult / 10) * 10)} € aujourd'hui.`, tag(d.name) + ' #investir'); }
    if (f === 'portef') return pack('Mon portefeuille en 30 secondes', `Depuis le lancement : ${pr(d.since.wolf)} (CAC 40 : ${pr(d.since.cac)}, S&P 500 en € : ${pr(d.since.spx)}).\n${d.n} lignes, ${fr(d.cashW)} % de liquidités.${d.best ? `\nMeilleure ligne : ${d.best.name} (${sgn(d.best.perf, 0)}).` : ''}`,
      `🐺 Mon portefeuille en 30 secondes : ${pr(d.since.wolf)} depuis le lancement, ${d.n} lignes.`, '#wolfportfolio #portefeuille');
    if (f === 'programme'){ const pr = d.prog || {}, nm = z => z.name + (z.tag && PROG.TAGS[z.tag] && PROG.TAGS[z.tag][1] ? ' (' + PROG.TAGS[z.tag][0].toLowerCase() + ')' : '');
      return pack(`Au programme de l'analyse hebdo · ${pr.sem || ''}`, `Dans l'analyse hebdo de cette semaine :\n\n👀 Ma watchlist\n${d.watch.map(z => '• ' + nm(z)).join('\n') || '—'}\n\n🐺 Mon portefeuille\n${d.port.map(z => '• ' + nm(z)).join('\n') || '—'}\n\nL'analyse complète arrive samedi.`,
        `🗓 Au programme de l'analyse hebdo (${pr.sem || ''}) : ${d.watch.concat(d.port).map(z => z.name).join(', ')}.\n\nRendez-vous samedi sur YouTube !`, d.watch.concat(d.port).slice(0, 3).map(z => tag(z.name)).join(' ') + ' #analysehebdo'); }
    if (f === 'annonce') return pack(`Nouvelle vidéo : ${d.title}`, `La nouvelle vidéo est en ligne : ${d.title}.\n\n👉 Clique sur la vidéo liée à ce short pour la regarder en entier.`, `🎬 Nouvelle vidéo en ligne : ${d.title} !\n\nLe lien est en commentaire 👇`, '#nouvellevideo #youtube');
    if (f === 'garde'){ const its = pp.items || [], une = its.find(z => z.sym === pp.une); return pack(pp.titre || 'Je garde ou je jette ?', its.map(it => `${it.name} : ${VERD[it.v || 'garde'][1]}${it.why ? ' (' + it.why + ')' : ''}`).join('\n') + (une ? `\n\nSi je ne devais en garder qu'une : ${une.name}.` : ''),
      `🗑 ${pp.titre || 'Je garde ou je jette ?'}\n\n${its.map(it => (it.v === 'poubelle' ? '❌ ' : it.v === 'surveille' ? '👀 ' : '✅ ') + it.name).join('\n')}`, its.slice(0, 3).map(it => tag(it.name)).join(' ')); }
    return '';
  }
  async function copyPub(k){ const ta = $('sdPub_' + k), msg = $('sdPubMsg'); if (!ta) return;
    try { await navigator.clipboard.writeText(ta.value); } catch(e){ ta.select(); document.execCommand('copy'); }
    if (msg){ msg.textContent = (k === 'yt' ? 'Texte YouTube' : 'Texte Facebook') + ' copié ✔'; setTimeout(() => { if (msg.isConnected) msg.textContent = ''; }, 2500); } }

  const DATA_KEYS = ['co', 'yrs', 'nom', 'op', 'gyrs', 'prog', 'item', 'id'];   // « une », montants, verdicts : redessinés sans recharger
  return {
    view,
    stickers: () => Object.keys(STK).map(k => [k, wolfUrl(STK[k][1])]),
    // Ouvre un modèle de short avec des réglages (ex. depuis l'onglet Valorisation : { nom } pour le short Valorisation).
    openFormat(fmt, pp){ if (recording || !FMT[fmt]) return; const c = getCfg(); if (fmt === 'fiche' && !c.fx.fiche) c.layout = 'split'; c.fmt = fmt; const o = fc(); Object.assign(o.p, pp || {}); persist(); playing = false; pubOv = { yt: null, fb: null }; DATA = null; dataErr = null; tt = 0; ui.tab = 'short'; shell(); },
    openProgramme(id){ if (recording) return; const c = getCfg(); c.fmt = 'programme'; const o = fc(); o.p.prog = id; persist(); playing = false; pubOv = { yt: null, fb: null }; DATA = null; dataErr = null; tt = 0; ui.tab = 'short'; shell(); },
    _seek(i, q){ const a = active(), s = a[Math.min(i, a.length - 1)]; let acc = 0; for (const z of a){ if (z === s) break; acc += +z.dur || 3; } tt = acc + (+s.dur || 3) * Math.min(q, 0.999); playing = false; frame(); return $('sdShortCv').toDataURL('image/jpeg', 0.6); },
    _n: () => active().length,
    stop(){ playing = false; if (recording) stopRec(); exitShoot(); stopCam(); stopScreen(); cancelAnimationFrame(raf); raf = 0; },
    key(e){
      // Télécommande de trépied : elle envoie souvent « volume + », Entrée ou lecture/pause. 1er appui = enregistrer, puis étape suivante.
      if (['AudioVolumeUp', 'AudioVolumeDown', 'VolumeUp', 'VolumeDown', 'Enter', 'NumpadEnter', 'MediaPlayPause', 'MediaPlay', 'MediaTrackNext', 'Camera'].includes(e.key) || ['Enter', 'NumpadEnter'].includes(e.code)){
        if (countdown > 0) return true;
        if (!recording && (shooting || e.key !== 'Enter')) { startRec(); return true; }
        if (recording) { next(); return true; }
        return false;
      }
      if (e.key === 'MediaTrackPrevious'){ if (!countdown) prev(); return true; }
      if (e.code === 'Space'){ toggleFreeze(); return true; } if (['ArrowRight', 'PageDown'].includes(e.key)){ if (!countdown) next(); return true; } if (['ArrowLeft', 'PageUp'].includes(e.key)){ if (!countdown) prev(); return true; } return false; },
    click(b){ const ds = b.dataset;
      if (ds.sdS === 'play'){ toggleFreeze(); return true; }
      if (ds.sdS === 'next'){ if (!countdown) next(); tapFx(b); return true; }
      if (ds.sdS === 'prev'){ if (!countdown) prev(); tapFx(b); return true; }
      if (ds.sdS === 'restart'){ tt = 0; playing = true; last = performance.now(); syncPlay(); return true; }
      if (ds.sdS === 'cam'){ cam ? (stopCam(), view()) : startCam(); return true; }
      if (ds.sdS === 'scr'){ startScreen(); return true; }
      if (ds.sdS === 'scrstop'){ stopScreen(); view(); return true; }
      if (ds.sdS === 'rec'){ recording ? stopRec() : (countdown > 0 ? null : startRec()); return true; }
      if (ds.sdS === 'shoot'){ enterShoot(); return true; }
      if (ds.sdS === 'cd'){ cdCycle(); return true; }
      if (ds.sdS === 'shootx'){ if (recording) stopRec(); exitShoot(); return true; }
      if (ds.sdS === 'pubreset'){ pubOv = { yt: null, fb: null }; ['yt', 'fb'].forEach(k => { const ta = $('sdPub_' + k); if (ta) ta.value = pubText(k); }); return true; }
      if (ds.sdCorm){ fc().p[ds.sdCorm] = null; persist(); reload(); return true; }
      if (ds.sdItrm != null){ if (recording) return true; fc().p.items.splice(+ds.sdItrm, 1); persist(); reload(); return true; }
      if (ds.sdItup != null){ const L = fc().p.items, i = +ds.sdItup; if (i > 0 && !recording){ [L[i - 1], L[i]] = [L[i], L[i - 1]]; persist(); pubOv = { yt: null, fb: null }; view(); } return true; }
      if (ds.sdCopy){ copyPub(ds.sdCopy); return true; }
      if (ds.sdFmt){ if (recording) return true; if (ds.sdFmt === 'fiche' && !getCfg().fx.fiche) getCfg().layout = 'split';   // 1re fois : ta webcam en grand en haut
        getCfg().fmt = ds.sdFmt; persist(); playing = false; reload(); return true; }
      if (ds.sdCopick != null){ const [key, ix] = ds.sdCopick.split('|'), r = coSugg[+ix]; if (r){ const it = { sym: r.symbol, name: r.name, logoid: r.logoid || null }, o2 = fc();
          if (key === 'add'){ o2.p.items = o2.p.items || []; if (o2.p.items.length < 8 && !o2.p.items.some(z => z.sym === it.sym)) o2.p.items.push(Object.assign(it, { v: 'garde', why: '' })); } else o2.p[key] = it; persist(); reload(); } return true; }
      const o = fc();
      if ((ds.sdUp != null || ds.sdDown != null) && !recording){ const i = +(ds.sdUp != null ? ds.sdUp : ds.sdDown), j = i + (ds.sdUp != null ? -1 : 1); if (j < 0 || j >= o.scenes.length) return true; [o.scenes[i], o.scenes[j]] = [o.scenes[j], o.scenes[i]]; persist(); view(); return true; }
      if (ds.sdGo != null){ const z = o.scenes[+ds.sdGo]; let acc = 0; for (const s of active()){ if (s === z) break; acc += +s.dur || 3; } tt = acc + 0.01; playing = true; syncPlay(); return true; }
      return false; },
    input(e){ const t = e.target, o = fc();
      if (t.dataset.sdCoq){ clearTimeout(t._tm); t._tm = setTimeout(() => coSearch(t.value, t.dataset.sdCoq), 250); return; }
      if (t.dataset.sdIt && t.tagName !== 'SELECT'){ const [i, fld] = t.dataset.sdIt.split('|'); if (o.p.items && o.p.items[+i]){ o.p.items[+i][fld] = t.value; persist(); pubOv = { yt: null, fb: null }; lastK = null; } return; }
      if (t.dataset.sdPub){ pubOv[t.dataset.sdPub] = t.value; return; }
      if (t.dataset.sdP && t.tagName !== 'SELECT'){ o.p[t.dataset.sdP] = t.value; persist(); pubOv = { yt: null, fb: null }; lastK = null; return; }
      if (t.dataset.sdTxt){ o.texts[t.dataset.sdTxt] = t.value; persist(); lastK = null; return; }
      if (t.dataset.sdDur != null){ const v = Math.max(0.5, Math.min(10, +t.value || 3)); o.scenes[+t.dataset.sdDur].dur = v; persist(); return; } },
    change(e){ const t = e.target, c = getCfg(), o = fc();
      if (t.dataset && t.dataset.sdIt && t.tagName === 'SELECT'){ const [i, fld] = t.dataset.sdIt.split('|'); if (o.p.items && o.p.items[+i]){ o.p.items[+i][fld] = t.value; persist(); pubOv = { yt: null, fb: null }; lastK = null; } return; }
      if (t.dataset && t.dataset.sdP && t.tagName === 'SELECT'){ o.p[t.dataset.sdP] = t.value; persist(); if (DATA_KEYS.includes(t.dataset.sdP)) reload(); else { const u = stkUrl(t.value); if (u) img(u); pubOv = { yt: null, fb: null }; } return; }
      if (t.dataset && t.dataset.sdP && t.tagName !== 'SELECT'){ if (!recording) { pubOv = { yt: null, fb: null }; ['yt', 'fb'].forEach(k => { const ta = $('sdPub_' + k); if (ta) ta.value = pubText(k); }); } return; }
      if (t.id === 'sdManual'){ o.manual = t.checked; persist(); return; }
      if (t.dataset && t.dataset.sdSc){ c[t.dataset.sdSc] = t.value; persist(); if (t.dataset.sdSc === 'per' && !recording) reload(); return; }
      if (t.dataset && t.dataset.sdOn != null){ o.scenes[+t.dataset.sdOn].on = t.checked; persist(); tt = Math.min(tt, Math.max(0, total() - 0.01)); return; }
      if (t.id === 'sdCamSel' || t.id === 'sdMicSel'){ if (t.id === 'sdMicSel') getCfg().micAuto = false; if (cam) startCam(); } }
  };
})();

/* ======================= SOMMAIRE DE L'ANALYSE HEBDO (2026-11-13) =======================
   Deux colonnes (watchlist / portefeuille), jusqu'à 10 entreprises chacune, étiquette facultative.
   Image 1920×1080 pour l'ouverture de la vidéo, programmes gardés dans studio.json (D.progs), short « Au programme ». */
const PROG = (() => {
  const TAGS = { '': ['Sans étiquette'], achat: ['Achetée', '#1B9660', '#fff'], vente: ['Vendue', '#CF3E48', '#fff'], renfo: ['Renforcée', '#3DDC97', '#111'], allege: ['Allégée', '#E07A3A', '#fff'],
    res: ['Résultats', '#4A9FE0', '#fff'], div: ['Dividende', '#B06BD0', '#fff'], valo: ['Valorisation', '#F2B33D', '#111'], surv: ['Sous surveillance', '#9AA1AB', '#111'], nouv: ['Nouveau', '#EEFF41', '#111'] };
  const THM = {
    nuit: { bg: '#0B0D10', glow: 'rgba(242,179,61,0.16)', b1: '#161A20', b1s: 'rgba(255,255,255,0.07)', b2: '#1C1810', b2s: 'rgba(242,179,61,0.35)', ink: '#FFFFFF', dim: '#8B93A0', c1: ['#E9EBEE', '#111111'], c2: ['#F2B33D', '#111111'], gold: '#F2B33D' },
    beige: { bg: '#F3ECDF', glow: 'rgba(242,179,61,0.25)', b1: '#E8DDC9', b1s: 'rgba(0,0,0,0.06)', b2: '#1C1813', b2s: 'rgba(0,0,0,0)', ink: '#1C1813', dim: '#7A6E5E', c1: ['#1C1813', '#F3ECDF'], c2: ['#F2B33D', '#111111'], gold: '#B07A00', ink2: '#F3ECDF' },
    or: { bg: '#F2B33D', glow: 'rgba(255,255,255,0.25)', b1: 'rgba(18,19,22,0.10)', b1s: 'rgba(0,0,0,0)', b2: '#121316', b2s: 'rgba(0,0,0,0)', ink: '#121316', dim: '#5E4A1E', c1: ['#121316', '#F2B33D'], c2: ['#FFFFFF', '#111111'], gold: '#121316', ink2: '#FFFFFF' }
  };
  const MAXN = 10;
  let curId = null, sugg = {}, msgT = 0;
  const weekNo = () => { const d = new Date(), j = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); j.setUTCDate(j.getUTCDate() + 4 - (j.getUTCDay() || 7)); const y0 = new Date(Date.UTC(j.getUTCFullYear(), 0, 1)); return Math.ceil(((j - y0) / 864e5 + 1) / 7); };
  const all = () => { if (!D) return {}; D.progs = D.progs || {}; D.progTrash = D.progTrash || []; return D.progs; };
  const list = () => Object.values(all()).sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)));
  function cur(){ const P = all(); if (curId && P[curId]) return P[curId]; const l = list(); if (l.length){ curId = l[0].id; return l[0]; }
    const n = { id: 'p' + Date.now().toString(36), titre: 'Analyse hebdo', sem: 'Semaine ' + weekNo(), watch: [], port: [], theme: 'nuit', createdAt: new Date().toISOString() }; if (D){ P[n.id] = n; curId = n.id; } return n; }
  const touch = p => { p.updatedAt = new Date().toISOString(); if (D) markDirty(); };
  const symOf = nom => { const h = (typeof companies !== 'undefined' && companies[nom]) || [], l = h[h.length - 1] || {}; return l.tvSymbol || (String(l.ticker || '').includes(':') ? l.ticker : null); };

  /* --- image 1920×1080 --- */
  let x2;
  function R(Xx, Yy, w, h, r){ x2.beginPath(); x2.moveTo(Xx + r, Yy); x2.arcTo(Xx + w, Yy, Xx + w, Yy + h, r); x2.arcTo(Xx + w, Yy + h, Xx, Yy + h, r); x2.arcTo(Xx, Yy + h, Xx, Yy, r); x2.arcTo(Xx, Yy, Xx + w, Yy, r); x2.closePath(); }
  function T(s, Xx, Yy, size, color, align = 'left', font = AF, w = 400, max = 0){ x2.font = `${w} ${size}px ${font}`; let z = size; if (max) while (x2.measureText(s).width > max && z > 10){ z -= 1; x2.font = `${w} ${z}px ${font}`; } x2.fillStyle = color; x2.textAlign = align; x2.textBaseline = 'alphabetic'; x2.fillText(s, Xx, Yy); x2.textAlign = 'left'; }
  function chip(s, Xx, Yy, size, bg, fg){ x2.font = `400 ${size}px ${AF}`; const w = x2.measureText(s).width + size * 0.7, h = size * 1.3; R(Xx, Yy, w, h, size * 0.18); x2.fillStyle = bg; x2.fill(); T(s, Xx + size * 0.35, Yy + h * 0.78, size, fg); return w; }
  function logoTile(it, Xx, Yy, s){
    x2.save(); x2.shadowColor = 'rgba(0,0,0,0.35)'; x2.shadowBlur = 14; x2.shadowOffsetY = 4; R(Xx, Yy, s, s, s * 0.22); x2.fillStyle = '#fff'; x2.fill(); x2.restore();
    const im = it.logoid ? imgNow(tvLogo(it.logoid)) : null; x2.save(); R(Xx + s * 0.08, Yy + s * 0.08, s * 0.84, s * 0.84, s * 0.16); x2.clip();
    if (im) x2.drawImage(im, Xx + s * 0.08, Yy + s * 0.08, s * 0.84, s * 0.84); else { x2.fillStyle = '#20252C'; x2.fillRect(Xx, Yy, s, s); T(up(it.name || '?').slice(0, 2), Xx + s / 2, Yy + s * 0.64, s * 0.42, '#F2B33D', 'center'); }
    x2.restore(); }
  function box(items, Xx, Yy, W, H, label, colors, bg, stroke, th, light, smax = 190){
    x2.save(); R(Xx, Yy, W, H, 40); x2.fillStyle = bg; x2.fill(); if (stroke && stroke !== 'rgba(0,0,0,0)'){ x2.lineWidth = 2; x2.strokeStyle = stroke; x2.stroke(); } x2.restore();
    chip(up(label), Xx + 36, Yy + 30, 40, colors[0], colors[1]);
    const ink = light ? (th.ink2 || '#fff') : th.ink, n = items.length;
    if (!n){ T('Aucune entreprise', Xx + W / 2, Yy + H / 2 + 10, 34, th.dim, 'center', BF, 700); return; }
    const cols = n <= 2 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols), gx = 26, top = Yy + 120, aw = W - 72, ah = H - 150;
    const s = Math.min(smax, (aw - gx * (cols - 1)) / cols * 0.78, (ah - rows * 86) / rows), cw = aw / cols, rh = ah / rows;
    items.forEach((it, i) => { const c = i % cols, r = Math.floor(i / cols), cx = Xx + 36 + cw * c + cw / 2, ty = top + rh * r + (rh - s - 80) / 2;
      logoTile(it, cx - s / 2, ty, s); T(it.name || '', cx, ty + s + 38, Math.min(30, s * 0.2), ink, 'center', BF, 800, cw - 16);
      const tg = TAGS[it.tag || '']; if (tg && tg[1]){ x2.font = `800 ${Math.min(20, s * 0.13)}px ${BF}`; const lab = up(tg[0]), w = x2.measureText(lab).width + 20, h = Math.min(30, s * 0.19);
        R(cx - w / 2, ty + s + 50, w, h, 7); x2.fillStyle = tg[1]; x2.fill(); T(lab, cx, ty + s + 50 + h * 0.74, Math.min(20, s * 0.13), tg[2], 'center', BF, 800); } }); }
  function render(cv, p){
    x2 = cv.getContext('2d'); x2.setTransform(cv.width / 1920, 0, 0, cv.height / 1080, 0, 0); const th = THM[p.theme] || THM.nuit;
    x2.fillStyle = th.bg; x2.fillRect(0, 0, 1920, 1080); const g = x2.createRadialGradient(1700, -100, 50, 1700, -100, 900); g.addColorStop(0, th.glow); g.addColorStop(1, 'rgba(0,0,0,0)'); x2.fillStyle = g; x2.fillRect(0, 0, 1920, 1080);
    const w = imgNow('data/wolf-tete.png'); if (w) x2.drawImage(w, 90, 62, 110, 110);
    T('AU PROGRAMME', 222, 140, 86, th.ink); T(up((p.titre || 'Analyse hebdo') + (p.sem ? ' · ' + p.sem : '')), 226, 186, 32, th.gold, 'left', BF, 800, 1200);
    T('Wolf Academy Invest', 1830, 140, 30, th.dim, 'right', BF, 800);
    if (p.seul) return box(p.watch || [], 90, 240, 1740, 770, p.seul, th.c2, th.b2, th.b2s, th, p.theme !== 'nuit', 230);   // une seule case (js/parcours-video.js, « J'analyse des entreprises »)
    box(p.watch || [], 90, 240, 855, 770, 'Ma watchlist', th.c1, th.b1, th.b1s, th, false);
    box(p.port || [], 975, 240, 855, 770, 'Mon portefeuille', th.c2, th.b2, th.b2s, th, p.theme !== 'nuit');
  }
  async function preload(p){ const its = (p.watch || []).concat(p.port || []);
    await Promise.all(its.map(async it => { if (!it.logoid && it.sym){ try { await ensureLogo(it); } catch(e){} } if (it.logoid) await img(tvLogo(it.logoid)); }).concat([img('data/wolf-tete.png')])); }
  async function draw(){ const p = cur(), cv = $('pgCv'); if (!cv) return; await preload(p); if ($('pgCv') === cv) render(cv, p); }

  /* --- interface --- */
  function chips(p, col){ return (p[col] || []).map((it, i) => `<span class="pg-chip">${it.logoid ? `<img src="${esc(tvLogo(it.logoid))}" alt="">` : '<i></i>'}<input class="pg-name" data-pg-name="${col}|${i}" value="${esc(it.name)}" placeholder="${esc(it.fullName || it.name)}" title="Nom affiché sur l'image (vide = ${esc(it.fullName || it.name)})" aria-label="Nom affiché de ${esc(it.fullName || it.name)}">
      <select data-pg-tag="${col}|${i}" aria-label="Étiquette de ${esc(it.name)}">${Object.entries(TAGS).map(([k, v]) => `<option value="${k}" ${(it.tag || '') === k ? 'selected' : ''}>${esc(v[0])}</option>`).join('')}</select>
      <button type="button" data-pg-up="${col}|${i}" aria-label="Avancer">‹</button><button type="button" data-pg-rm="${col}|${i}" aria-label="Retirer">✕</button></span>`).join('') || '<p class="sd-sub">Aucune entreprise pour l’instant.</p>'; }
  async function picks(col){
    if (col === 'watch'){ const st = (typeof watchlistStore !== 'undefined' && watchlistStore) || {}, names = [...new Set(Object.values(st).flat())].slice(0, 40);
      return names.map(n => ({ name: n, sym: symOf(n) })).filter(z => z.sym); }
    try { const v = await wolfFacts(); return (v.weekOps || []).concat(v.items || []).filter((z, i, a) => a.findIndex(y => y.sym === z.sym) === i).map(z => ({ name: z.name, sym: z.sym, logoid: z.logoid || null })); } catch(e){ return []; } }
  function view(){
    const b = $('sdBody'); if (!b) return; const p = cur(), P = list();
    b.innerHTML = `<div class="pg-wrap">
      <aside class="sd-card pg-side"><h3>Programme de la semaine</h3>
        <label class="sd-f">Titre<input data-pg="titre" value="${esc(p.titre || '')}"></label>
        <label class="sd-f">Semaine<input data-pg="sem" value="${esc(p.sem || '')}"></label>
        ${['watch', 'port'].map(col => `<div class="pg-col"><div class="pg-colh"><b>${col === 'watch' ? '👀 Ma watchlist' : '🐺 Mon portefeuille'}</b><span>${(p[col] || []).length} / ${MAXN}</span></div>
          <div class="pg-chips">${chips(p, col)}</div>
          <input class="sd-search" data-pg-q="${col}" placeholder="Action, ETF, or, pétrole, cuivre… (TradingView)" autocomplete="off"><div class="sd-sugg" id="pgSugg_${col}"></div>
          <div class="pg-picks"><span class="sd-sub">Matières premières & crypto :</span>${COMMOS.filter(c => QUICK.includes(c.symbol)).filter(c => !(p[col] || []).some(z => z.sym === c.symbol)).map(c => `<button type="button" data-pg-pick="${col}|${esc(c.symbol)}|${esc(c.name)}|${esc(c.logoid)}">＋ ${esc(c.name)}</button>`).join('')}</div>
          <div class="pg-picks" id="pgPicks_${col}"><span class="sd-sub">${col === 'watch' ? 'Depuis ton onglet Watchlist :' : 'Depuis le Wolf Portfolio :'}</span></div></div>`).join('')}
        <div class="sd-vars">${[['nuit', 'Nuit'], ['beige', 'Beige'], ['or', 'Or']].map(([k, l]) => `<button type="button" data-pg-theme="${k}" class="${p.theme === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      </aside>
      <div class="pg-main">
        <canvas id="pgCv" width="1920" height="1080" aria-label="Aperçu du programme"></canvas>
        <div class="sd-btns"><button type="button" class="sd-main" data-pg-act="save">💾 Enregistrer le programme</button><button type="button" data-pg-act="png">⬇ Image 1920×1080</button><button type="button" data-pg-act="short">🎬 En faire un short</button><button type="button" data-pg-act="chap">📋 Chapitres YouTube</button><button type="button" data-pg-act="new">＋ Nouveau programme</button><span id="pgMsg" class="sd-time"></span></div>
        <div class="sd-card"><h3>Mes programmes</h3><div class="pg-hist">${P.map(q => `<div class="pg-it ${q.id === p.id ? 'on' : ''}"><button type="button" data-pg-open="${esc(q.id)}">${q.preview ? `<img src="${esc(q.preview)}" alt="">` : '<i></i>'}<b>${esc(q.sem || '')}</b><span>${(q.watch || []).length + (q.port || []).length} entreprises · ${new Date(q.updatedAt || q.createdAt).toLocaleDateString('fr-FR')}</span></button><button type="button" class="sd-del" data-pg-del="${esc(q.id)}" aria-label="Mettre à la corbeille">🗑</button></div>`).join('')}</div>
          ${D && D.progTrash && D.progTrash.length ? `<details class="sd-trash"><summary>Corbeille (${D.progTrash.length})</summary>${D.progTrash.slice().reverse().map((q, i) => `<div><span>${esc(q.sem || 'Programme')} · supprimé le ${new Date(q.deletedAt).toLocaleDateString('fr-FR')}</span><button type="button" data-pg-restore="${D.progTrash.length - 1 - i}">↶ Restaurer</button></div>`).join('')}</details>` : ''}</div>
      </div></div>`;
    draw(); ['watch', 'port'].forEach(async col => { const L = await picks(col), box = $('pgPicks_' + col); if (!box) return; const have = new Set((cur()[col] || []).map(z => z.sym));
      box.innerHTML = '<span class="sd-sub">' + (col === 'watch' ? 'Depuis ton onglet Watchlist :' : 'Depuis le Wolf Portfolio :') + '</span>' + (L.filter(z => !have.has(z.sym)).slice(0, 24).map((z, i) => `<button type="button" data-pg-pick="${col}|${esc(z.sym)}|${esc(z.name)}|${esc(z.logoid || '')}">＋ ${esc(z.name)}</button>`).join('') || ' <span class="sd-sub">rien à proposer</span>'); });
  }
  function msg(t){ const m = $('pgMsg'); if (m){ m.textContent = t; clearTimeout(msgT); msgT = setTimeout(() => { if (m.isConnected) m.textContent = ''; }, 2600); } }
  function add(col, it){ const p = cur(); p[col] = p[col] || []; if (p[col].length >= MAXN){ msg('10 entreprises au plus par colonne'); return; } if (p[col].some(z => z.sym === it.sym)) return; p[col].push(Object.assign({ tag: '' }, it)); touch(p); view(); }
  function savePreview(p){ const cv = $('pgCv'); if (!cv) return; const c = document.createElement('canvas'); c.width = 320; c.height = 180; c.getContext('2d').drawImage(cv, 0, 0, 320, 180); try { p.preview = c.toDataURL('image/jpeg', 0.7); } catch(e){} }
  async function search(col, q){ const box = $('pgSugg_' + col); if (!box) return; if (q.trim().length < 2){ box.innerHTML = ''; return; }
    try { sugg[col] = await tvSearch(q); } catch(e){ sugg[col] = []; }
    box.innerHTML = (sugg[col] || []).map((r, i) => `<button type="button" data-pg-sug="${col}|${i}">${r.logoid ? `<img src="${esc(tvLogo(r.logoid))}" alt="">` : '<i></i>'}<b>${esc(r.name)}</b><span>${esc(r.symbol)}</span></button>`).join('') || '<p class="sd-sub">Aucun résultat (serveur local ?).</p>'; }
  return {
    view, render, preload, list: () => list(), get: id => all()[id] || null, TAGS,
    // onglet Analyse hebdo (js/analyse-hebdo.js) : ajouter une entreprise au programme choisi
    addTo(id, col, it){ const q = all()[id]; if (!q || !it || !it.sym) return 'introuvable'; q[col] = q[col] || []; if (q[col].some(z => z.sym === it.sym)) return 'déjà là'; if (q[col].length >= MAXN) return 'plein'; q[col].push(Object.assign({ tag: '' }, it)); touch(q); return 'ok'; },
    // page « Préparer ma vidéo » (js/parcours-video.js) : retirer une entreprise (renvoyée, pour pouvoir annuler) et ouvrir un sommaire vide, l'ancien reste
    oter(id, col, sym){ const q = all()[id], i = q && q[col] ? q[col].findIndex(z => z.sym === sym) : -1; if (i < 0) return null; const it = q[col].splice(i, 1)[0]; touch(q); return it; },
    nouveau(){ if (!D) return null; const p = list()[0], n = { id: 'p' + Date.now().toString(36), titre: (p && p.titre) || 'Analyse hebdo', sem: 'Semaine ' + weekNo(), watch: [], port: [], theme: (p && p.theme) || 'nuit', createdAt: new Date().toISOString() }; all()[n.id] = n; curId = n.id; touch(n); return n; },
    semaine: () => 'Semaine ' + weekNo(), max: MAXN,
    click(b){ const ds = b.dataset; if (!Object.keys(ds).some(k => k.startsWith('pg'))) return false; const p = cur();
      if (ds.pgTheme){ p.theme = ds.pgTheme; touch(p); view(); return true; }
      if (ds.pgRm){ const [c, i] = ds.pgRm.split('|'); p[c].splice(+i, 1); touch(p); view(); return true; }
      if (ds.pgUp){ const [c, i0] = ds.pgUp.split('|'), i = +i0; if (i > 0){ [p[c][i - 1], p[c][i]] = [p[c][i], p[c][i - 1]]; touch(p); view(); } return true; }
      if (ds.pgSug){ const [c, i] = ds.pgSug.split('|'), r = (sugg[c] || [])[+i]; if (r) add(c, { sym: r.symbol, name: r.name, logoid: r.logoid || null }); return true; }
      if (ds.pgPick){ const [c, sym, name, logoid] = ds.pgPick.split('|'); add(c, { sym, name, logoid: logoid || null }); return true; }
      if (ds.pgOpen){ curId = ds.pgOpen; view(); return true; }
      if (ds.pgDel){ const P = all(), q = P[ds.pgDel]; if (q){ D.progTrash.push(Object.assign({}, q, { deletedAt: new Date().toISOString() })); delete P[ds.pgDel]; if (curId === ds.pgDel) curId = null; markDirty(); view(); } return true; }
      if (ds.pgRestore != null){ const q = D.progTrash.splice(+ds.pgRestore, 1)[0]; if (q){ delete q.deletedAt; all()[q.id] = q; curId = q.id; markDirty(); view(); } return true; }
      if (ds.pgAct === 'save'){ if (!D){ msg('Serveur local absent : rien n’est enregistré'); return true; } savePreview(p); touch(p); msg('Programme enregistré ✔'); view(); return true; }
      if (ds.pgAct === 'new'){ const n = { id: 'p' + Date.now().toString(36), titre: p.titre || 'Analyse hebdo', sem: 'Semaine ' + weekNo(), watch: [], port: [], theme: p.theme || 'nuit', createdAt: new Date().toISOString() }; all()[n.id] = n; curId = n.id; touch(n); view(); return true; }
      if (ds.pgAct === 'png'){ const cv = $('pgCv'); if (!cv) return true; try { cv.toBlob(bl => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'programme-' + String(p.sem || 'semaine').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase() + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }, 'image/png'); } catch(e){ msg('Export impossible : ' + e.message); } return true; }
      if (ds.pgAct === 'chap'){ const L = ['0:00 Introduction'].concat((p.watch || []).map(z => '0:00 ' + z.name + ' (watchlist)')).concat((p.port || []).map(z => '0:00 ' + z.name + (z.tag && TAGS[z.tag] && TAGS[z.tag][1] ? ' · ' + TAGS[z.tag][0].toLowerCase() : ''))).concat(['0:00 Conclusion']).join('\n');
        (navigator.clipboard ? navigator.clipboard.writeText(L) : Promise.reject()).then(() => msg('Chapitres copiés (mets les minutes)'), () => msg('Copie impossible')); return true; }
      if (ds.pgAct === 'short'){ savePreview(p); touch(p); SHORT.openProgramme(p.id); return true; }
      return false; },
    input(e){ const t = e.target; if (t.dataset.pg){ const p = cur(); p[t.dataset.pg] = t.value; touch(p); draw(); return true; }
      // nom affiché modifiable (2026-11-20) : le nom TradingView d'origine est gardé dans fullName, case vidée = on y revient
      if (t.dataset.pgName){ const [c, i] = t.dataset.pgName.split('|'), p = cur(), it = p[c] && p[c][+i]; if (it){ if (!it.fullName) it.fullName = it.name; it.name = t.value.trim() || it.fullName; touch(p); draw(); } return true; }
      if (t.dataset.pgQ){ clearTimeout(t._tm); t._tm = setTimeout(() => search(t.dataset.pgQ, t.value), 250); return true; } return false; },
    change(e){ const t = e.target; if (t.dataset && t.dataset.pgTag){ const [c, i] = t.dataset.pgTag.split('|'), p = cur(); if (p[c] && p[c][+i]){ p[c][+i].tag = t.value; touch(p); draw(); } return true; } return false; }
  };
})();

/* =================== 🎞 PARCOURS VIDÉO : révéler pas à pas les entreprises d'une miniature enregistrée =================== */
// La miniature choisie (bibliothèque du Studio) donne la liste des entreprises ; la scène 1600×900 les montre cachées
// (logo flou + « ? ») et les découvre une par une : → / Espace / clic = suivante, ← = recacher la dernière.
// Seuls le titre et l'option « partir de la miniature » sont gardés, dans l'élément de la bibliothèque (it.parc).
const PARC = (() => {
  let selId = null, stack = [], items = [], fromThumb = false, hideSide = (() => { try { return localStorage.getItem('wolfStudioParcSide') === '1'; } catch(e){ return false; } })();
  const SKIP = ['EUR', 'CAC', 'SPX', 'WOLF', 'Q'];
  const saved = () => D ? Object.entries(D.items).sort((a, b) => (b[1].updatedAt || '').localeCompare(a[1].updatedAt || '')) : [];
  function itemsOf(it){
    const t = T.find(z => z.id === it.tpl), s = it.state || {}; if (!t) return [];
    let L = [];
    if (t.id === 'progCount') L = loupeItems(s, { prog: progOf(s) });
    else { t.f.forEach(([k, , ty]) => { if (ty === 'L' && Array.isArray(s[k])) L.push(...s[k]); }); if (!L.length && t.prog) L = progItems(s, { prog: progOf(s) }); }
    const seen = new Set();
    return L.filter(z => z && !SKIP.includes(z.k) && (z.sym || z.k || z.logoid)).filter(z => { const id = z.sym || z.k || z.name; if (seen.has(id)) return false; seen.add(id); return true; }).slice(0, 10);
  }
  const conf = it => (it.parc = it.parc || {});
  function defTitle(it){ const s = it.state || {}, n = itemsOf(it).length;
    if (it.tpl === 'progCount') return OV(s, 'l0', n + ' actions') + ' ' + (s.l1 || 'a la loupe');
    return it.title || (n + ' actions'); }
  const cleanName = z => tierClean(nameOf(z));
  function pick(id){ selId = id; const it = D && D.items[id]; items = it ? itemsOf(it) : []; fromThumb = !!(it && it.parc && it.parc.fromThumb); reset(); }
  function reset(){ stack = fromThumb ? items.map((z, i) => z.hid ? -1 : i).filter(i => i >= 0) : []; base = stack.length; }
  let base = 0;
  const cur = () => stack.length ? stack[stack.length - 1] : -1;
  function next(){ const i = items.findIndex((z, k) => !stack.includes(k)); if (i < 0) return false; stack.push(i); paint(); return true; }
  function prev(){ if (stack.length <= base) return false; stack.pop(); paint(); return true; }
  function toggle(i){ const j = stack.indexOf(i); if (j < 0) stack.push(i); else if (j === stack.length - 1 && stack.length > base) stack.pop(); else { stack.splice(j, 1); stack.push(i); } paint(); }

  function stageHtml(){
    const it = D && D.items[selId]; if (!it) return '';
    const n = items.length, sz = n <= 3 ? 300 : n <= 4 ? 270 : n <= 5 ? 230 : n <= 6 ? 200 : n <= 8 ? 158 : 128, gap = n <= 6 ? 46 : 26, W = n * sz + (n - 1) * gap, x0 = (1600 - W) / 2;
    const done = stack.length, c = cur(), lastPos = done ? Math.max(...stack) : -1;
    const fill = n > 1 ? Math.max(0, Math.min(1, (stack.length ? (Math.max(...stack)) : -0.5) / (n - 1))) : (done ? 1 : 0);
    const title = conf(it).title || defTitle(it), ci = c >= 0 ? items[c] : null;
    return `<div class="pc-stage" id="pcStage" style="--sz:${sz}px">
      <div class="pc-glow"></div>
      <div class="pc-top"><div class="pc-title"><span>${esc(up(title))}</span></div><div class="pc-count"><b>${done}</b> / ${n}</div></div>
      <div class="pc-track" style="left:${x0 + sz / 2}px;width:${Math.max(0, W - sz)}px"><i style="width:${fill * 100}%"></i></div>
      <div class="pc-row" style="left:${x0}px;gap:${gap}px">${items.map((z, i) => { const on = stack.includes(i), isC = i === c, u = logoUrl(z);
        return `<button type="button" class="pc-card ${on ? 'on' : 'off'} ${isC ? 'cur' : ''}" data-pc-card="${i}" aria-label="${on ? esc(cleanName(z)) : 'Action ' + (i + 1) + ' cachée'}" style="width:${sz}px">
          <span class="pc-num">${i + 1}</span>
          <span class="pc-tile" style="height:${sz}px"><span class="pc-in">${u ? `<img src="${esc(u)}" alt="">` : `<em>${esc(up(nameOf(z)).slice(0, 1))}</em>`}</span>${on ? '' : '<span class="pc-q">?</span>'}</span>
          <span class="pc-name">${on ? esc(up(cleanName(z))) : ''}</span></button>`; }).join('')}</div>
      <div class="pc-spot">${ci ? `<span class="pc-big">${esc(up(cleanName(ci)))}</span>` : `<span class="pc-big pc-wait">${done >= n ? 'C’EST PARTI' : 'ON COMMENCE ?'}</span>`}</div>
      <img class="pc-wolf" src="data/wolf-tete.png" alt="">
    </div>`;
  }
  function fit(){ const w = $('pcWrap'), st = $('pcStage'); if (!w || !st) return; const fs = document.fullscreenElement === w;
    const W = fs ? window.innerWidth : w.clientWidth, H = fs ? window.innerHeight : W * 9 / 16, k = Math.min(W / 1600, H / 900);
    st.style.transform = `translate(${(W - 1600 * k) / 2}px, ${(H - 900 * k) / 2}px) scale(${k})`; if (!fs) w.style.height = H + 'px'; else w.style.height = ''; }
  function paint(){ const w = $('pcWrap'); if (!w) return; w.innerHTML = stageHtml(); fit(); const st = $('pcInfo'); if (st) st.textContent = items.length ? `${stack.length} / ${items.length} découvertes · → ou Espace : suivante · ← : recacher · clic sur une carte : la montrer` : ''; }
  function view(){
    const el = $('sdBody'); if (!el) return;
    if (!D){ el.innerHTML = '<p class="sd-sub">Le parcours lit les miniatures enregistrées : lance l’appli avec le raccourci « Wolf Analysis » (serveur local).</p>'; return; }
    const L = saved().filter(([, it]) => itemsOf(it).length);
    if (selId && !(D.items[selId] && itemsOf(D.items[selId]).length)) selId = null;
    if (!selId && L.length) pick(L[0][0]); else if (selId && !items.length) pick(selId);
    const it = selId && D.items[selId];
    el.innerHTML = `<div class="pc-layout ${hideSide ? 'pc-noside' : ''}">
      <aside class="pc-side"><h3>Miniature</h3><p class="sd-sub">Choisis une miniature enregistrée : ses entreprises deviennent les étapes du parcours.</p>
        <div class="pc-list">${L.length ? L.map(([id, z]) => `<button type="button" class="pc-pick ${id === selId ? 'on' : ''}" data-pc-pick="${id}"><img src="${esc(z.preview || '')}" alt=""><b>${esc(z.title || (T.find(t => t.id === z.tpl) || {}).name || 'Miniature')}</b><span>${itemsOf(z).length} entreprises · ${new Date(z.updatedAt || Date.now()).toLocaleDateString('fr-FR')}</span></button>`).join('') : '<p class="sd-sub">Aucune miniature enregistrée avec des entreprises. Fais-en une dans « 🖼 Miniatures » puis « 💾 Enregistrer ».</p>'}</div>
        ${it ? `<label class="sd-f">Titre affiché<input id="pcTitle" value="${esc(conf(it).title || '')}" placeholder="${esc(defTitle(it))}"></label>
        <label class="pc-chk"><input type="checkbox" id="pcFrom" ${fromThumb ? 'checked' : ''}> Partir de la miniature : les logos non floutés sont déjà découverts</label>` : ''}
      </aside>
      <section class="pc-main">${it ? `<div class="pc-bar"><button type="button" data-pc="side">${hideSide ? '☰ Afficher le choix des miniatures' : '⇤ Masquer le choix'}</button><button type="button" data-pc="prev">← Recacher</button><button type="button" class="sd-main" data-pc="next">Découvrir la suivante →</button><button type="button" data-pc="reset">↺ Tout recacher</button><button type="button" data-pc="fs">⛶ Plein écran</button></div>
        <div class="pc-wrap" id="pcWrap" tabindex="0"></div><p class="sd-sub" id="pcInfo"></p>` : ''}</section></div>`;
    paint();
  }
  return {
    view, fit,
    click(b){ const d = b.dataset;
      if (d.pcPick){ pick(d.pcPick); view(); return true; }
      if (d.pcCard != null){ toggle(+d.pcCard); return true; }
      if (d.pc === 'side'){ hideSide = !hideSide; try { localStorage.setItem('wolfStudioParcSide', hideSide ? '1' : ''); } catch(e){} view(); return true; }
      if (d.pc === 'next'){ next(); return true; } if (d.pc === 'prev'){ prev(); return true; } if (d.pc === 'reset'){ reset(); paint(); return true; }
      if (d.pc === 'fs'){ const w = $('pcWrap'); if (w) (document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen()).then(() => setTimeout(fit, 60)).catch(() => {}); return true; }
      return false; },
    stageClick(e){ if (e.target.closest('[data-pc-card]')) return; if (e.target.closest('#pcWrap')) next(); },
    input(e){ const t = e.target, it = selId && D && D.items[selId]; if (!it) return false;
      if (t.id === 'pcTitle'){ conf(it).title = t.value.trim(); markDirty(); paint(); return true; }
      if (t.id === 'pcFrom'){ fromThumb = t.checked; conf(it).fromThumb = fromThumb; markDirty(); reset(); paint(); return true; }
      return false; },
    select(id){ pick(id); },
    key(e){ if (['ArrowRight', 'Space', 'PageDown'].includes(e.code)) return next() || true; if (['ArrowLeft', 'PageUp'].includes(e.code)) return prev() || true; return false; }
  };
})();
const PARC_OPEN = id => { ui.tab = 'parc'; if (id) PARC.select(id); shell(); };
window.addEventListener('resize', () => { if (ui.tab === 'parc') PARC.fit(); });
document.addEventListener('fullscreenchange', () => setTimeout(() => { if (ui.tab === 'parc') PARC.fit(); }, 60));
document.addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || ui.tab !== 'parc') return; const page = $(PAGE_ID); if (!page || !page.classList.contains('active')) return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return; if (PARC.key(e)) e.preventDefault(); });
document.addEventListener('click', e => { if (ui.tab === 'parc' && e.target.closest && !e.target.closest('button')) PARC.stageClick(e); });

/* ---------- clavier (short) : → / ← (ou télécommande) = étapes, Espace = figer l'écran ---------- */
const shortKeyOk = e => { if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return false; if (!['Space', 'ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', 'Enter', 'NumpadEnter'].includes(e.code) && !['AudioVolumeUp', 'AudioVolumeDown', 'VolumeUp', 'VolumeDown', 'MediaPlayPause', 'MediaPlay', 'MediaTrackNext', 'MediaTrackPrevious', 'Camera'].includes(e.key)) return false;
  const page = $(PAGE_ID); if (!page || !page.classList.contains('active') || ui.tab !== 'short') return false;
  const t = e.target; return !(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))); };
document.addEventListener('keydown', e => { if (!shortKeyOk(e)) return; if (SHORT.key(e)) e.preventDefault(); });
document.addEventListener('keyup', e => { if (e.code === 'Space' && shortKeyOk(e)) e.preventDefault(); });   // un bouton qui a le focus ne doit pas être « cliqué » en plus

/* ---------- ouverture de la page ---------- */
let loaded = false;
async function onShow(){
  if (!loaded || (!serverOk && !PHONE)){ loaded = true; await load(); }   // serveur encore occupé au premier essai : on retente à la prochaine ouverture
  else if (PHONE && Date.now() - phoneLoadedAt > 20000) await phoneRefresh();
  shell();
}
// Téléphone : relit les miniatures et programmes envoyés par le PC à chaque ouverture du Studio et au retour sur l'appli
let phoneLoadedAt = Date.now();
async function phoneRefresh(){
  if (!PHONE || !D || typeof wolfPublicCopy !== 'function') return false;
  phoneLoadedAt = Date.now();
  let pub = null; try { pub = await wolfPublicCopy('studio.json', 'at'); } catch(e){ return false; }
  if (!pub) return false;
  const before = JSON.stringify([D.items, D.progs, D.scripts]);
  D.items = pub.items || {}; D.progs = pub.progs || {}; D.scripts = await telScripts(pub, telOnly());
  return JSON.stringify([D.items, D.progs, D.scripts]) !== before;
}
if (PHONE) document.addEventListener('visibilitychange', async () => {
  if (document.hidden && dirty){ clearTimeout(saveTimer); save(); }   // appli quittée juste après avoir écrit : rien ne se perd
  if (document.hidden || !loaded || document.body.classList.contains('sd-shooting') || document.body.classList.contains('tn-on')) return;
  const pg = document.getElementById(PAGE_ID);
  if (await phoneRefresh() && pg && pg.classList.contains('active')) shell();
});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-page]'); if (!b) return; if (b.dataset.page === PAGE_ID) setTimeout(onShow, 0); else if (ui.tab === 'short') SHORT.stop(); });
// Ouvrir le Studio directement sur un short (bouton « 🎬 Faire le short Valorisation » de l'onglet Valorisation).
async function openShort(fmt, pp){
  if (typeof switchPage === 'function') switchPage(PAGE_ID);
  if (!loaded){ loaded = true; await load(); }
  SHORT.openFormat(fmt, pp);
}
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('sd-fin')) finOpen = e.target.open; }, true);
window.STUDIO_UI = { onShow, ensure: async () => { if (!loaded){ loaded = true; await load(); } },   // lecture seule des programmes (page Programme)
   openShort, minis: () => D ? D.items : null, openMini(id){ const it = D && D.items[id], i = it ? T.findIndex(t => t.id === it.tpl) : -1; if (i < 0) return; if (typeof switchPage === 'function') switchPage(PAGE_ID); ui.tab = 'thumb'; ui.cur = i; ui.st = Object.assign(newState(i), JSON.parse(JSON.stringify(it.state))); ui.itemId = id; shell(); window.scrollTo(0, 0); },
   // depuis « Ma vidéo » : nouvelle miniature, entreprise et date de publication déjà remplies (elle se relie au planning à l'enregistrement)
   async nouvelleMini(co, date){ if (typeof switchPage === 'function') switchPage(PAGE_ID); if (!loaded){ loaded = true; await load(); } ui.tab = 'thumb'; ui.itemId = null; ui.datePub = date || ''; if (co){ ui.cur = T.findIndex(t => t.id === 'focus'); ui.st = newState(ui.cur); ui.st.logo = [S_(co.sym, co.name, co.logoid)]; ui.st.nom = ''; } shell(); window.scrollTo(0, 0); },
   _tour: { D: () => D, dirty: markDirty, save: () => { clearTimeout(saveTimer); return save(); }, saved: () => ({ wait: dirty || saving, err: conflict ? 'modifié dans un autre onglet, recharge la page' : !serverOk ? 'serveur de l’appli absent' : saveErr, at: lastSaved }), phone: PHONE, err: () => tourErr },   // js/tournage.js
   prog: PROG, tab: t => { ui.tab = t; shell(); }, stickers: () => SHORT.stickers(),
  // js/publier.js : image JPEG complète d'une miniature (loup compris) pour le téléphone
  miniKey, miniJpeg: async it => { const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; await renderItemTo(cv, it); return cv.toDataURL('image/jpeg', 0.86).split(',')[1]; }, _T: T, _short: SHORT, _render: async (i, vi, st) => { const t = T[i], s = Object.assign(newState(i), st || {}, { vi: vi || 0 }), cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; render(cv, t, s, await prep(t, s)); return cv; } };
})();
