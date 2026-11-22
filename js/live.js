/* ======================= 🎙 LE LIVE DU MARDI (2026-11-22) =======================
   « Le Loup à contre-courant » : une saison = une NICHE boudée (4 mardis, 1 entreprise par mardi, match final, gagnante suivie
   3 et 6 mois). Maquette validée : https://claude.ai/artifact/LcSq6vTYCVsppyiqGp6dcb
   - Faits préparés par ChatGPT (prompts dans docs/prompts-live-chatgpt.md, contrat « wolf-live/1 »), jugement EN DIRECT :
     les cases arrivent vides et se cochent pendant le live. Le verdict de ChatGPT reste caché jusqu'à la fin.
   - Cours, graphiques, régression, moyenne 200 semaines : TradingView en direct (jamais le dossier ChatGPT).
   - Wolf Score = grille du skill wolf-analyse (5 blocs /25 /25 /20 /20 /10, « ? » = moitié des points), rempli à l'étape 9.
   - Données = FICHIER data/mes-portefeuilles/live.json (store « live ») : items.<id> = saisons (kind « saison ») et
     entreprises (kind « entreprise ») ; le serveur refuse toute disparition d'un items.<id> non déclarée ; corbeille `trash`.
   - Radar à contre-courant : scanner public TradingView appelé depuis le navigateur (comme Listes TradingView). */
(function(){
'use strict';
const PAGE_ID = 'pageLive';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isNum = v => typeof v === 'number' && isFinite(v);
const fr = (v, d = 0) => isNum(v) ? v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[  ]/g, ' ') : '—';
const sgn = (v, d = 0, u = ' %') => isNum(v) ? (v >= 0 ? '+' : '−') + fr(Math.abs(v), d) + u : '—';
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const todayIso = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// Nombre écrit à la française ou à l'anglaise (« 1 250,5 », « 2.3 », « 11 % ») -> nombre ; unités M / Md / bn / k reconnues.
function num(v, withUnit){
  if (isNum(v)) return v;
  if (v == null) return null;
  let s = String(v).replace(/[  ]/g, ' ').trim();
  if (!s || /^inconnu/i.test(s)) return null;
  const m = s.match(/-?\d[\d ]*(?:[.,]\d+)?/); if (!m) return null;
  let t = m[0].replace(/ /g, '');
  if (/,\d+$/.test(t)) t = t.replace(',', '.'); else t = t.replace(/,/g, '');
  let n = parseFloat(t); if (!isFinite(n)) return null;
  if (withUnit){ const rest = s.slice(m.index + m[0].length).trim().toLowerCase();
    if (/^(md|mds|milliard|bn|b\b|billion)/.test(rest)) n *= 1e9; else if (/^(m\b|m€|m\$|mn|million)/.test(rest) || /^m/.test(rest)) n *= 1e6; else if (/^(k|millier)/.test(rest)) n *= 1e3; }
  return n;
}
const sid = v => v === 'metier' ? 'metier' : num(v);
const stepIdx = id => STEPS.findIndex(s => s[0] === id);
const mediaUrl = f => '/api/atelier/media?f=' + encodeURIComponent(f);
const LOUP = { loupe: 'data/live/loup_loupe.png', reflexion: 'data/live/loup_reflexion.png', fusee: 'data/live/loup_fusee.png', triste: 'data/live/loup_triste.png' };
// Loups du live (2026-11-22) : un loup par écran, générés par l'utilisateur avec ChatGPT (prompts : docs/prompts-loups-live.md)
// et rangés par Claude dans data/live/loups/<rôle>.png. Tant qu'un fichier manque, le loup de repli (4 loups des fiches thèse) s'affiche.
const LOUP_SLOTS = { accueil: 'loupe', pari: 'loupe', metier: 'loupe', devine: 'reflexion', pourquoi: 'reflexion', fosse: 'loupe', valo: 'fusee', catalyseur: 'fusee',
  risque: 'triste', technique: 'loupe', score: 'loupe', opportunite: 'fusee', a_surveiller: 'reflexion', piege: 'triste', chatgpt: 'reflexion', match: 'fusee' };
const wolf = (slot, cls, alt) => `<img src="data/live/loups/${slot}.png" onerror="this.onerror=null;this.src='${LOUP[LOUP_SLOTS[slot] || 'loupe']}'" alt="${esc(alt || 'Le loup')}"${cls ? ` class="${cls}"` : ''}>`;
const VERDICTS = { opportunite: ['Opportunité', '#4FD1A5', 'fusee'], a_surveiller: ['À surveiller', '#F2C43D', 'reflexion'], piege: ['Piège', '#E5636B', 'triste'] };
// L'écran « Ce qu'elle fait » (id 'metier', 2026-11-22) se glisse après le pari d'entrée : on vote à l'instinct, PUIS on découvre
// le métier en images. Les autres étapes gardent leur numéro (le prompt ChatGPT s'y réfère : a_dire, extraits).
const STEPS = [
  [1, "Le pari d'entrée"], ['metier', "Ce qu'elle fait"], [2, 'Devine le chiffre'], [3, "Pourquoi c'est bas ?"], [4, 'Le fossé'], [5, 'Combien elle vaut, en gros'],
  [6, 'Ce qui peut la faire remonter'], [7, 'Le risque n°1'], [8, 'Quand entrer ?'], [9, 'Wolf Score'], [10, 'Le verdict']
];
// Grille du Wolf Score : skill wolf-analyse (étape 6), mêmes critères, mêmes points.
const WS = [
  { id: 'avantage_competitif', nom: 'Avantage compétitif', lines: [['Pouvoir de fixation des prix', 5], ['Coûts de transfert, fidélité client', 4], ['Avantage de coûts, échelle', 4], ['Différenciation, actifs uniques', 4], ['Position dans la chaîne de valeur', 4], ["Barrières à l'entrée", 4]] },
  { id: 'qualite_economique', nom: 'Qualité économique', lines: [['Croissance organique', 4], ['Marges, rentabilité opérationnelle', 4], ['ROIC', 6], ['Conversion du bénéfice en free cash flow', 5], ['Récurrence, visibilité des revenus', 3], ['Résilience des résultats', 3]] },
  { id: 'bilan_et_resilience', nom: 'Bilan et résilience', lines: [['Structure de dette', 5], ['Liquidité', 3], ['Résilience en crise', 4], ['Besoin en capital', 4], ['Risque de refinancement', 4]] },
  { id: 'management_et_capital', nom: 'Management et capital', lines: [['Allocation du capital', 5], ['Rendement des investissements et acquisitions', 4], ['Discipline financière', 3], ['Alignement avec les actionnaires', 3], ['Gouvernance et transparence', 3], ['Vision stratégique', 2]] },
  { id: 'croissance_future', nom: 'Croissance future', lines: [['Marché adressable', 3], ['Réinvestissement rentable possible', 3], ['Tendances structurelles', 2], ['Durabilité du modèle', 2]] }
];
const RAISONS = { prix_matiere_premiere: 'Prix de la matière première', demande_chine: 'La Chine achète moins', resultats_rates: 'Résultats ratés', dette: 'Trop de dette', politique: 'Peur politique', acquisition: 'Grosse acquisition', secteur_oublie: 'Le secteur est oublié', probleme_production: 'Problème de production', taux: "Taux d'intérêt", concurrence: 'Concurrence', autre: 'Autre raison' };
const FOSSES = { marque: 'Marque', couts_bas: 'Coûts plus bas', brevets: 'Brevets', reseau: 'Effet réseau', couts_de_changement: 'Coûts de changement', actifs_uniques: 'Actifs uniques', reglementation: 'Réglementation', aucun: 'Aucun fossé' };
const TYPES_VALO = {
  cash_regulier: { nom: 'Génère du cash régulier', meth: 'FCF par action × multiple', base: 'FCF par action', dette: false, mp: 10, mr: 14 },
  investit_enormement: { nom: 'Investit énormément', meth: 'EBITDA moyen 5 ans × EV/EBITDA − dette', base: 'EBITDA moyen 5 ans par action', dette: true, mp: 4, mr: 6 },
  // Cyclique (2026-11-22, méthode de l'utilisateur) : FCF normalisé 7 ans ajusté au CA actuel, calculé sur TradingView
  // (VALO_MULTIPLES.cyclicFcf7, le même moteur que l'onglet Valorisation) ; dette nette TradingView déduite.
  cyclique: { nom: 'Cyclique', meth: 'FCF normalisé 7 ans × multiple − dette', base: 'FCF normalisé 7 ans par action', dette: true, mp: 8, mr: 12, auto: true },
  financiere: { nom: 'Banque, assurance, foncière', meth: 'Actif net par action × P/B', base: 'Actif net par action', dette: false, mp: 0.6, mr: 1 }
};

/* ======================= STOCKAGE (fichier live.json) ======================= */
let D = null, serverOk = false, loaded = false, dirty = false, saving = false, saveTimer = null, conflict = false, saveErr = null, lastSaved = null, pendingDeleted = [];
async function load(){
  try { const p = await fetch('/api/ia/ping', { cache: 'no-store' }); const j = await p.json(); serverOk = !!(j && j.ok && j.v >= 26); } catch(e){ serverOk = false; }
  if (!serverOk){ D = { version: 1, revision: 0, items: {}, trash: [] }; return; }
  try {
    const r = await fetch('/api/store/load?name=live', { cache: 'no-store' }); const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'lecture impossible');
    D = j.data || { version: 1, revision: 0, items: {}, trash: [] };
    D.items = D.items || {}; D.trash = D.trash || [];
  } catch(e){ D = { version: 1, revision: 0, items: {}, trash: [] }; serverOk = false; ui.err = e.message; }
}
function markDirty(){ if (!serverOk) return; dirty = true; saveErr = null; status(); clearTimeout(saveTimer); saveTimer = setTimeout(save, 700); }
async function save(keepalive){
  if (!serverOk || !D || conflict || !dirty) return;
  if (saving){ clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); return; }
  saving = true; dirty = false; status();
  const deleted = pendingDeleted.slice();
  const body = JSON.stringify(Object.assign({}, D, { revision: (D.revision || 0) + 1, baseRevision: D.revision || 0, deleted, savedAt: new Date().toISOString() }));
  try {
    const r = await fetch('/api/store/save?name=live', { method: 'POST', keepalive: !!keepalive && body.length < 60000, headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body });
    const j = await r.json().catch(() => ({}));
    if ((!r.ok || !j.ok) && window.wolfRescue && Date.now() - (window.__wolfRescued_live || 0) > 60000){ window.__wolfRescued_live = Date.now(); window.wolfRescue('live', body); }
    if (r.status === 409){ conflict = true; dirty = true; throw new Error('Modifié depuis un autre onglet (ton travail est gardé dans le dossier secours).'); }
    if (!r.ok || !j.ok) throw new Error(j.error || 'enregistrement refusé');
    D.revision = j.revision; lastSaved = new Date(); pendingDeleted = pendingDeleted.filter(x => !deleted.includes(x)); saveErr = null;
  } catch(e){ saveErr = e.message || 'erreur'; dirty = true; if (!conflict){ clearTimeout(saveTimer); saveTimer = setTimeout(save, 4000); } }
  saving = false; status();
}
function statusText(){
  if (!isLocal) return ['Site en ligne : lecture seule. Le Live se prépare sur le PC (raccourci « Wolf Analysis »).', 'err'];
  if (!serverOk) return ['⚠ Serveur local absent ou trop ancien : ferme-le et relance le raccourci « Wolf Analysis » (rien ne peut être enregistré).', 'err'];
  if (conflict) return ['⚠ Modifié dans un autre onglet : recharge la page.', 'err'];
  if (saveErr) return ['⚠ Non enregistré : ' + saveErr + ' (nouvel essai…)', 'err'];
  if (saving || dirty) return ['… enregistrement', 'wait'];
  return [lastSaved ? '💾 Enregistré à ' + lastSaved.toLocaleTimeString('fr-FR') : '💾 Tout est enregistré', ''];
}
function status(){ const [t, c] = statusText(); document.querySelectorAll('.lv-status').forEach(el => { el.textContent = t; el.className = 'lv-status ' + c; }); }
window.addEventListener('beforeunload', e => { if (dirty && serverOk && !conflict){ save(true); e.preventDefault(); e.returnValue = ''; } });

const items = kind => Object.values(D.items).filter(x => x && x.kind === kind);
const saisonOf = it => it && D.items[it.saison];
const entreprisesOf = s => (s.order || []).map(id => D.items[id]).filter(Boolean);
function trashItem(id){
  const it = D.items[id]; if (!it) return;
  D.trash.push({ at: new Date().toISOString(), item: it });
  delete D.items[id]; pendingDeleted.push(id);
  Object.values(D.items).forEach(s => { if (s.kind === 'saison' && s.order) s.order = s.order.filter(x => x !== id); });
  ui.lastTrash = id; markDirty();
}
function restoreLast(){
  const t = D.trash.pop(); if (!t) return;
  D.items[t.item.id] = t.item; pendingDeleted = pendingDeleted.filter(x => x !== t.item.id);
  if (t.item.kind === 'entreprise'){ const s = D.items[t.item.saison]; if (s){ s.order = s.order || []; if (!s.order.includes(t.item.id)) s.order.push(t.item.id); } }
  ui.lastTrash = null; markDirty();
}
function newLive(){ return { vote1: null, rev: {}, pistes: {}, fausses: {}, scope: null, fosse: {}, valo: null, cata: {}, risque: null, tech: {}, signal: null, score: {}, chatNote: null, verdict: null, res: null }; }
function newEntreprise(saison, nom, sym, logoid){
  const id = uid('e'); const it = { id, kind: 'entreprise', saison, nom, sym: sym || '', logoid: logoid || '', createdAt: new Date().toISOString(), dossier: null, prep: {}, extraits: [], images: [], live: newLive() };
  D.items[id] = it; const s = D.items[saison]; if (s){ s.order = s.order || []; s.order.push(id); }
  return it;
}

/* ======================= TRADINGVIEW (en direct) ======================= */
const TV = {};   // sym -> { snap, weekly, at }
async function tvData(sym){
  if (!sym) return null;
  const m = TV[sym];
  if (m && Date.now() - m.at < 10 * 60000) return m.p;
  const p = (async () => {
    let snap = null, weekly = null;
    try { snap = typeof tvFetchSnapshot === 'function' ? await tvFetchSnapshot(sym, true) : null; } catch(e){ snap = null; }
    try { weekly = typeof loadTvWeeklyPricesRaw === 'function' ? await loadTvWeeklyPricesRaw(sym) : null; } catch(e){ weekly = null; }
    return { snap, weekly };
  })();
  TV[sym] = { at: Date.now(), p };
  const r = await p; if (!r.snap && !r.weekly) delete TV[sym];
  return r;
}
function coursOf(tv){ const s = tv && tv.snap; if (s && isNum(s.close)) return s.close; const w = tv && tv.weekly; return w && w.closes.length ? w.closes[w.closes.length - 1] : null; }
const ccySym = c => ({ EUR: '€', USD: '$', GBP: '£', GBX: 'p', CHF: 'CHF', SEK: 'kr', NOK: 'kr', DKK: 'kr', JPY: '¥', CAD: '$ CA' }[c] || c || '');
function sliceYears(w, years){
  if (!w || !w.dates.length) return null;
  if (!years) return w;
  const last = new Date(w.dates[w.dates.length - 1] + 'T12:00:00'); last.setFullYear(last.getFullYear() - years);
  const from = last.toISOString().slice(0, 10); let i = w.dates.findIndex(d => d >= from); if (i < 0) i = 0;
  return { dates: w.dates.slice(i), closes: w.closes.slice(i), ccy: w.ccy };
}
function regression(closes){
  const n = closes.length; if (n < 10) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  closes.forEach((y, x) => { sx += x; sy += y; sxx += x * x; sxy += x * y; });
  const b = (n * sxy - sx * sy) / (n * sxx - sx * sx), a = (sy - b * sx) / n;
  const res = closes.map((y, x) => y - (a + b * x)); const sd = Math.sqrt(res.reduce((s, r) => s + r * r, 0) / n);
  return { a, b, sd, at: x => a + b * x, z: sd > 0 ? res[n - 1] / sd : 0 };
}
function sma(closes, n){ return closes.map((_, i) => i + 1 < n ? null : closes.slice(i + 1 - n, i + 1).reduce((s, v) => s + v, 0) / n); }
// Graphique SVG : cours (blanc), régression ±1σ (bleu) ±2σ (rouge), moyenne 200 semaines (violet), lignes horizontales.
function chartSvg(w, opts){
  const W = 1000, H = opts.h || 480, P = { l: 10, r: 70, t: 16, b: 30 };
  if (!w || w.closes.length < 10) return `<div class="lv-nochart">Cours TradingView indisponible (serveur local ? symbole ?)</div>`;
  const c = w.closes, n = c.length, reg = opts.reg ? regression(c) : null;
  const mm = opts.sma && opts.full ? (() => { const s = sma(opts.full.closes, 200), off = opts.full.closes.length - n; return s.slice(off); })() : null;
  const vals = c.slice(); if (reg) [-2, 2].forEach(k => { vals.push(reg.at(0) + k * reg.sd, reg.at(n - 1) + k * reg.sd); });
  (mm || []).forEach(v => v != null && vals.push(v)); (opts.lines || []).forEach(l => isNum(l.v) && vals.push(l.v));
  let lo = Math.min(...vals), hi = Math.max(...vals); if (lo === hi){ lo *= 0.9; hi *= 1.1; } const pad = (hi - lo) * 0.06; lo -= pad; hi += pad; if (lo < 0 && Math.min(...c) >= 0) lo = Math.max(lo, 0);
  const X = i => P.l + i / (n - 1) * (W - P.l - P.r), Yv = v => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="lv-chart" role="img" aria-label="${esc(opts.label || 'Cours de bourse')}">`;
  for (let k = 0; k <= 4; k++){ const v = lo + (hi - lo) * k / 4, y = Yv(v); s += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="#20242B" stroke-width="1"/><text x="${W - P.r + 8}" y="${y + 5}" class="lv-ax">${fr(v, v < 20 ? 1 : 0)}</text>`; }
  const yrs = {}; w.dates.forEach((d, i) => { const y = d.slice(0, 4); if (!(y in yrs)) yrs[y] = i; });
  const ys = Object.keys(yrs), stepY = Math.max(1, Math.ceil(ys.length / 8));
  ys.forEach((y, k) => { if (k % stepY || yrs[y] === 0 && ys.length > 1 && k === 0 && w.dates[0].slice(5) > '03') return; s += `<text x="${X(yrs[y])}" y="${H - 8}" class="lv-ax">${y}</text>`; });
  if (reg){
    [[-2, '#E5636B'], [-1, '#4A9FE0'], [0, '#E5636B'], [1, '#4A9FE0'], [2, '#E5636B']].forEach(([k, col]) => {
      s += `<line x1="${X(0)}" y1="${Yv(reg.at(0) + k * reg.sd)}" x2="${X(n - 1)}" y2="${Yv(reg.at(n - 1) + k * reg.sd)}" stroke="${col}" stroke-width="2" stroke-dasharray="7 6" opacity="${k ? 0.9 : 0.6}"/>`; });
  }
  if (mm){ const pts = mm.map((v, i) => v == null ? null : X(i).toFixed(1) + ',' + Yv(v).toFixed(1)).filter(Boolean); if (pts.length > 1) s += `<polyline fill="none" stroke="#8B7FE8" stroke-width="3" points="${pts.join(' ')}"/>`; }
  (opts.lines || []).forEach(l => { if (!isNum(l.v)) return; const y = Yv(l.v); s += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="${l.color}" stroke-width="2.5" stroke-dasharray="${l.dash || '9 6'}"/><text x="${P.l + 6}" y="${y - 7}" class="lv-lab" fill="${l.color}">${esc(l.label)}</text>`; });
  s += `<polyline fill="none" stroke="#E9EBEE" stroke-width="3" stroke-linejoin="round" points="${c.map((v, i) => X(i).toFixed(1) + ',' + Yv(v).toFixed(1)).join(' ')}"/>`;
  s += `<circle cx="${X(n - 1)}" cy="${Yv(c[n - 1])}" r="8" fill="${opts.dot || '#E5636B'}"/>`;
  return s + '</svg>';
}
function stats(tv, spx){
  const w = tv && tv.weekly; if (!w || w.closes.length < 20) return {};
  const c = w.closes, last = coursOf(tv) || c[c.length - 1];
  const hiAll = Math.max(...c, last), y1 = sliceYears(w, 1), y10 = sliceYears(w, 10);
  const reg = regression(y10.closes);
  const perf1 = y1 && y1.closes.length > 1 ? (last / y1.closes[0] - 1) * 100 : null;
  let rel = null; if (spx && spx.closes.length > 60 && isNum(perf1)){ const s1 = sliceYears(spx, 1); rel = perf1 - (s1.closes[s1.closes.length - 1] / s1.closes[0] - 1) * 100; }
  const m200 = c.length >= 200 ? c.slice(-200).reduce((s, v) => s + v, 0) / 200 : null;
  return { last, chute: (last / hiAll - 1) * 100, sigma: reg ? reg.z : null, perf1, rel, m200, sous200: isNum(m200) ? last < m200 : null };
}
let spxP = null; function spxWeekly(){ if (!spxP) spxP = (typeof loadTvWeeklyPricesRaw === 'function' ? loadTvWeeklyPricesRaw('SP:SPX') : Promise.resolve(null)).catch(() => null); return spxP; }

/* ======================= RADAR À CONTRE-COURANT (scanner public) ======================= */
let radar = null, radarAt = 0, radarErr = null, radarBusy = false;
const MARKETS = ['america', 'france', 'germany', 'italy', 'spain', 'netherlands', 'belgium', 'switzerland', 'uk', 'sweden', 'denmark', 'finland', 'norway', 'austria', 'portugal', 'ireland'];
async function loadRadar(force){
  if (radar && !force && Date.now() - radarAt < 30 * 60000) return radar;
  if (radarBusy) return radar; radarBusy = true; radarErr = null; render();
  try {
    const body = { filter: [{ left: 'market_cap_basic', operation: 'greater', right: 2e9 }, { left: 'type', operation: 'equal', right: 'stock' }, { left: 'is_primary', operation: 'equal', right: true }],
      markets: MARKETS, columns: ['name', 'description', 'industry', 'sector', 'Perf.Y', 'Perf.3M', 'close', 'price_52_week_high', 'logoid', 'exchange', 'country'], range: [0, 6000] };
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('scanner TradingView : HTTP ' + r.status);
    const j = await r.json(); const g = {};
    (j.data || []).forEach(x => { const [name, desc, ind, sec, py, p3, close, h52, logoid, exch, country] = x.d;
      if (!ind || !isNum(py) || !isNum(close) || !isNum(h52) || h52 <= 0) return;
      if (g[ind] && g[ind].cos.some(c => c.nom === (desc || name))) return;   // même société cotée deux fois (ex. Stellantis Paris + Milan)
      (g[ind] = g[ind] || { ind, sec, cos: [] }).cos.push({ sym: (exch || x.s.split(':')[0]) + ':' + name, sx: x.s, nom: desc || name, py, p3, h52: (close / h52 - 1) * 100, logoid, country }); });
    const med = a => { const s = a.filter(isNum).sort((p, q) => p - q); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    radar = Object.values(g).filter(x => x.cos.length >= 6).map(x => ({ ind: x.ind, sec: x.sec, n: x.cos.length, py: med(x.cos.map(c => c.py)), h52: med(x.cos.map(c => c.h52)), p3: med(x.cos.map(c => c.p3)), cos: x.cos.sort((p, q) => p.py - q.py) }))
      .sort((p, q) => p.py - q.py);
    radarAt = Date.now();
  } catch(e){ radarErr = e.message || 'échec'; }
  radarBusy = false; render(); return radar;
}

/* ======================= PROMPTS (docs/prompts-live-chatgpt.md) ======================= */
let prompts = null;
async function loadPrompts(){
  if (prompts) return prompts;
  try { const r = await fetch('docs/prompts-live-chatgpt.md', { cache: 'no-store' }); const t = await r.text(); const b = [...t.replace(/\r\n/g, '\n').matchAll(/```\n([\s\S]*?)```/g)].map(m => m[1]); prompts = { saison: b[0] || '', live: b[1] || '' }; }
  catch(e){ prompts = { saison: '', live: '' }; }
  return prompts;
}
async function copyText(t){
  try { await navigator.clipboard.writeText(t); toast('Prompt copié : colle-le dans ChatGPT.'); }
  catch(e){ modal('Copier le prompt', `<p class="lv-sub">Sélectionne tout (Ctrl+A) puis copie (Ctrl+C).</p><textarea class="lv-ta" readonly>${esc(t)}</textarea>`); }
}
async function promptSaison(s){
  if (!radar) await loadRadar();
  const p = (await loadPrompts()).saison; const r = (radar || []).find(x => x.ind === s.industrie);
  // Le modèle (docs/prompts-live-chatgpt.md) est rempli ici : industrie, date, médianes et une ligne par entreprise (Radar).
  const date = new Date().toLocaleDateString('fr-FR');
  return p.split('[INDUSTRIE]').join(s.industrie || '(à choisir)').split('[DATE]').join(date)
    .replace('[CHIFFRES]', r ? `${sgn(r.py)} sur 1 an, ${sgn(r.p3)} sur 3 mois, ${sgn(r.h52)} sous le plus haut d'un an (${r.n} entreprises)` : '(non relevés : lance le Radar avant de copier)')
    .replace('[LISTE]', r ? r.cos.slice(0, 15).map(c => `- ${c.nom} (${c.sym}) : ${sgn(c.py)} sur 1 an, ${sgn(c.p3)} sur 3 mois, ${sgn(c.h52)} sous son plus haut d'un an.`).join('\n') : '(liste non relevée : lance le Radar avant de copier)');
}
async function promptLive(it){ const s = saisonOf(it); return (await loadPrompts()).live.replace('[ENTREPRISE]', it.nom).replace('[SYMBOLE TRADINGVIEW]', it.sym || '?').replace('[NICHE]', (s && s.niche) || '?'); }

/* ======================= IMPORT D'UN DOSSIER CHATGPT ======================= */
function parseDossier(txt){
  let t = String(txt || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('Aucun bloc { … } trouvé dans le texte collé.');
  t = t.slice(a, b + 1).replace(/[“”]/g, '"');
  let d; try { d = JSON.parse(t); } catch(e){ throw new Error('Le bloc n’est pas un JSON valide (' + e.message + '). Redemande à ChatGPT « uniquement le bloc JSON ».'); }
  if (!d || !/^wolf-live\//.test(String(d.contrat || ''))) throw new Error('Ce n’est pas un dossier « wolf-live » (champ contrat).');
  if (!['entreprise', 'saison', 'images'].includes(d.type)) throw new Error('Type inconnu : « ' + d.type + ' » (attendu : entreprise, saison ou images).');
  return d;
}
// Contrôle à la réception : rien n'est refusé sauf le contrat ; tout ce qui manque est signalé « à vérifier ».
function checkDossier(d){
  const w = [];
  const noSrc = (arr, nom) => { const n = (arr || []).filter(x => x && typeof x === 'object' && 'source' in x && !String(x.source || '').trim()).length; if (n) w.push(`${nom} : ${n} élément(s) sans source`); };
  const txt = JSON.stringify(d);
  if (/https?:\/\//.test(txt)) w.push('Le dossier contient des liens internet : vérifie-les avant de les ouvrir en live (ChatGPT en invente parfois).');
  if (d.type === 'saison'){ noSrc(d.pourquoi_boude, 'Pourquoi la niche est boudée'); if (!(d.candidates || []).length) w.push('Aucune candidate.'); return w; }
  if (d.type === 'images'){ if (!(d.images || []).length) w.push('Aucune image dans le paquet.'); return w; }
  if (!(d.images || []).length) w.push('Aucun visuel : donne ce dossier à Claude (« complète les images du live ») avant le mardi.');
  if (!d.meta || !d.meta.entreprise) w.push('Nom de l’entreprise absent (meta.entreprise).');
  noSrc(d.etape2_devinettes, 'Devinettes'); noSrc(d.etape3_pourquoi_bas, 'Pourquoi c’est bas'); noSrc(d.etape4_fosse, 'Fossé');
  noSrc(d.etape6_catalyseurs, 'Catalyseurs'); noSrc(d.etape7_risques, 'Risques');
  const nd = (d.etape6_catalyseurs || []).filter(c => !String(c.date || '').trim()).length; if (nd) w.push(`Catalyseurs : ${nd} sans date`);
  const ws = d.etape9_wolf_score || {}; let tot = 0, sans = 0; WS.forEach(b => (ws[b.id] || []).forEach(l => { tot++; if (!String(l.preuve || '').trim() || /inconnu/i.test(l.preuve) || !String(l.source || '').trim()) sans++; }));
  if (tot < 27) w.push(`Wolf Score : ${tot} critères reçus sur 27`); if (sans) w.push(`Wolf Score : ${sans} critère(s) sans preuve ou sans source`);
  const tv = d.etape5_valorisation || {}; if (!TYPES_VALO[tv.type_entreprise]) w.push('Valorisation : type d’entreprise non reconnu (tu le choisiras en live).');
  (d.a_verifier || []).forEach(x => w.push('ChatGPT n’est pas sûr : ' + x));
  return w;
}
function valoDefaults(it){
  const d = it.dossier || {}, v = d.etape5_valorisation || {}, type = TYPES_VALO[v.type_entreprise] ? v.type_entreprise : 'cash_regulier';
  const vals = ((v.base || {}).valeurs_par_annee || []).map(x => num(x && x.valeur)).filter(isNum);
  const base = vals.length ? vals.reduce((s, x) => s + x, 0) / vals.length : null;
  let dette = null; const dn = v.dette_nette || {}; const dv = num(dn.valeur, true), na = num(dn.nombre_actions, true); if (isNum(dv) && isNum(na) && na > 0) dette = dv / na;
  const mh = v.multiples_historiques || {}; const T = TYPES_VALO[type];
  return { type, base, dette, mp: T.auto ? T.mp : num(mh.bas) || T.mp, mr: T.auto ? T.mr : num(mh.median) || T.mr };
}
// Images : fichiers rangés par le serveur (data/mes-portefeuilles/atelier-media, jamais supprimés). `f` = nom du fichier.
// Un paquet peut donner `f` (déjà rangé par Claude) ; une adresse internet seule n'est PAS acceptée ici (lien à télécharger
// d'abord par « Ajouter une image par adresse », qui passe par /api/atelier/fetch).
function addImages(it, list){
  it.images = it.images || []; let n = 0;
  (list || []).forEach(x => { const f = x && String(x.f || x.fichier || '').replace(/^.*[?&]f=/, ''); if (!f || !/^[\w.-]+\.(png|jpe?g|webp|gif)$/i.test(f) || it.images.some(y => y.f === f)) return;
    it.images.push({ id: uid('i'), f, quoi: x.quoi || x.legende || '', etape: x.etape === 'metier' || x.etape == null ? 'metier' : (num(x.etape) || 'metier'), credit: x.credit || '', page: x.page || x.source || '' }); n++; });
  return n;
}
const imgsFor = (it, step) => (it.images || []).filter(x => String(x.etape) === String(step));
function importInto(d, target){
  if (d.type === 'saison'){
    const s = target && target.kind === 'saison' ? target : (() => { const id = uid('s'); const ns = { id, kind: 'saison', niche: d.secteur || 'Nouvelle saison', industrie: d.industrie_tradingview || '', createdAt: new Date().toISOString(), order: [], dossier: null }; D.items[id] = ns; return ns; })();
    s.dossier = d; if (d.secteur) s.niche = d.secteur; if (d.industrie_tradingview && !s.industrie) s.industrie = d.industrie_tradingview; s.importedAt = new Date().toISOString();
    markDirty(); return s;
  }
  // Paquet d'IMAGES (Claude) : ajouté à l'entreprise ouverte, rien n'est remplacé.
  if (d.type === 'images'){
    const t = target && target.kind === 'entreprise' ? target : null; if (!t) throw new Error('Ouvre d’abord l’entreprise (mode préparation) avant d’importer ses images.');
    const n = addImages(t, d.images); markDirty(); t._lastImport = n; return t;
  }
  let it = target && target.kind === 'entreprise' ? target : null;
  if (!it){ const s = ui.saison && D.items[ui.saison]; if (!s) throw new Error('Ouvre d’abord une saison (ou l’entreprise) avant d’importer ce dossier.'); it = newEntreprise(s.id, (d.meta && d.meta.entreprise) || 'Entreprise', (d.meta && d.meta.symbole_tradingview) || ''); }
  if (it.dossier) (it.oldDossiers = it.oldDossiers || []).push({ at: it.importedAt, dossier: it.dossier });
  it.dossier = d; it.importedAt = new Date().toISOString();
  if (!it.sym && d.meta && d.meta.symbole_tradingview) it.sym = d.meta.symbole_tradingview;
  const def = valoDefaults(it); it.prep = Object.assign({ base: def.base, dette: def.dette }, it.prep || {});
  if (Array.isArray(d.images)) addImages(it, d.images);
  if (!it.extraits || !it.extraits.length) it.extraits = (d.extraits_video_conseilles || []).map(x => ({ id: uid('x'), step: num(x.etape) || 1, quoi: x.quoi || '', ou: x.ou_chercher || '', url: '', from: '', to: '' }));
  markDirty(); return it;
}

/* ======================= INTERFACE ======================= */
const ui = { view: 'home', saison: null, item: null, step: 1, range: 10, techRange: 2, radarOpen: null, showGpt: false, lastTrash: null, err: null, liveOpen: false, match: false, suivi: {} };
function shell(){
  const page = $(PAGE_ID); if (!page) return;
  page.innerHTML = `<div class="lv-wrap"><div class="lv-top"><div class="lv-brand">${wolf('accueil')}<div><div class="lv-kicker">LE LIVE DU MARDI</div><h2>Le Loup à contre-courant</h2></div></div><span class="lv-status"></span></div><div id="lvBody"></div></div>`;
  render(); status();
}
function render(){
  const body = $('lvBody'); if (body){ const v = ui.view; body.innerHTML = v === 'saison' ? viewSaison() : v === 'prep' ? viewPrep() : viewHome(); afterRender(); }
  if (ui.liveOpen) renderStage();
}
function afterRender(){
  if (ui.view === 'prep'){ const it = D.items[ui.item]; if (it && it.sym) tvData(it.sym).then(tv => { const el = $('lvPrepCours'); if (el){ const c = coursOf(tv); el.textContent = isNum(c) ? fr(c, 2) + ' ' + ccySym((tv.snap && tv.snap.currency) || (tv.weekly && tv.weekly.ccy)) : 'cours indisponible'; } }); }
  if (ui.view === 'home') fillSuivi();
}
function toast(t){ let el = $('lvToast'); if (!el){ el = document.createElement('div'); el.id = 'lvToast'; el.className = 'lv-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2600); }
function modal(title, html){
  closeModal(); const m = document.createElement('div'); m.id = 'lvModal'; m.className = 'lv-modal';
  m.innerHTML = `<div class="lv-modal-box" role="dialog" aria-label="${esc(title)}"><div class="lv-modal-head"><h3>${esc(title)}</h3><button class="lv-x" data-lv="modal-close" aria-label="Fermer">✕</button></div>${html}</div>`;
  document.body.appendChild(m); return m;
}
function closeModal(){ const m = $('lvModal'); if (m) m.remove(); }
const logo = (it, size = 44) => it && it.logoid ? `<img class="lv-logo" style="width:${size}px;height:${size}px" src="https://s3-symbol-logo.tradingview.com/${esc(it.logoid)}--big.svg" alt="">` : `<span class="lv-logo lv-ini" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px">${esc(((it && it.nom) || '?').slice(0, 1))}</span>`;

function scoreOf(it){
  const sc = (it.live || {}).score || {}; let tot = 0, n = 0, done = 0;
  const blocs = WS.map(b => { let got = 0, max = 0; b.lines.forEach((l, i) => { const k = b.id + ':' + i, v = sc[k]; got += v === 'q' ? l[1] / 2 : isNum(v) ? v : 0; max += l[1]; n++; if (v != null) done++; }); tot += got; return { id: b.id, nom: b.nom, got, max }; });
  return { tot, blocs, n, done };
}
function gptScore(it){ const ws = ((it.dossier || {}).etape9_wolf_score) || {}; let t = 0, any = false; WS.forEach(b => (ws[b.id] || []).forEach(l => { const v = num(l.note_proposee); if (isNum(v)){ t += v; any = true; } })); const v = num(((it.dossier || {}).verdict_chatgpt || {}).note_sur_100); return isNum(v) ? v : any ? t : null; }

/* ---------- accueil ---------- */
function viewHome(){
  const ss = items('saison').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return `
  <div class="lv-actions">
    <button class="lv-btn gold" data-lv="new-saison" ${serverOk ? '' : 'disabled'}>＋ Nouvelle saison</button>
    <button class="lv-btn" data-lv="import">📥 Importer un dossier ChatGPT</button>
    <a class="lv-btn" href="docs/prompts-live-chatgpt.md" target="_blank" rel="noopener">📄 Les prompts ChatGPT</a>
    ${ui.lastTrash ? `<button class="lv-btn" data-lv="undo">↶ Annuler la suppression</button>` : ''}
  </div>
  <section class="lv-card"><h3>Mes saisons</h3>
    ${ss.length ? `<div class="lv-grid">${ss.map(s => { const es = entreprisesOf(s); const w = s.winner && D.items[s.winner.id];
      return `<button class="lv-saison" data-lv="open-saison" data-id="${s.id}"><span class="lv-kicker">${esc(s.industrie || 'Niche')}</span><b>${esc(s.niche)}</b>
        <span class="lv-logos">${es.map(e => logo(e, 34)).join('')}</span><span class="lv-sub">${es.length} entreprise(s) · ${es.filter(e => scoreOf(e).done).length} passée(s) au live${w ? ' · 👑 ' + esc(w.nom) : ''}</span></button>`; }).join('')}</div>`
      : `<p class="lv-sub">Aucune saison. Commence par le Radar ci-dessous : choisis une industrie boudée, puis « Créer une saison ».</p>`}
  </section>
  <section class="lv-card"><div class="lv-row"><h3>🔎 Radar à contre-courant</h3><span class="lv-sub">Industries TradingView classées par chute sur 1 an (médiane des entreprises de plus de 2 Md$, États-Unis + Europe, en direct).</span><span class="lv-grow"></span><button class="lv-btn" data-lv="radar">${radar ? '↻ Actualiser' : 'Lancer le radar'}</button></div>
    ${radarBusy ? '<p class="lv-sub">Lecture du scanner TradingView…</p>' : radarErr ? `<p class="lv-err">⚠ ${esc(radarErr)}</p>` : radar ? radarHtml() : '<p class="lv-sub">Clique sur « Lancer le radar ».</p>'}
  </section>
  <section class="lv-card"><h3>👑 J'avais raison ? Le suivi des gagnantes</h3><div id="lvSuivi">${suiviRows()}</div></section>`;
}
function radarHtml(){
  return `<table class="lv-table"><thead><tr><th>Industrie (nom TradingView)</th><th>Entreprises</th><th>1 an</th><th>Sous le plus haut 1 an</th><th>3 mois</th><th></th></tr></thead><tbody>
  ${radar.slice(0, 25).map(r => `<tr><td><b>${esc(r.ind)}</b><div class="lv-sub">${esc(r.sec || '')}</div></td><td>${r.n}</td><td class="${r.py < 0 ? 'neg' : 'pos'}">${sgn(r.py)}</td><td class="neg">${sgn(r.h52)}</td><td class="${r.p3 < 0 ? 'neg' : 'pos'}">${sgn(r.p3)}</td>
    <td class="lv-nowrap"><button class="lv-btn sm" data-lv="radar-open" data-ind="${esc(r.ind)}">${ui.radarOpen === r.ind ? 'Masquer' : 'Voir'}</button> <button class="lv-btn sm gold" data-lv="saison-from" data-ind="${esc(r.ind)}" ${serverOk ? '' : 'disabled'}>Créer une saison</button></td></tr>
    ${ui.radarOpen === r.ind ? `<tr class="lv-sub-row"><td colspan="6"><div class="lv-chips">${r.cos.slice(0, 30).map(c => `<span class="lv-chip">${c.logoid ? `<img src="https://s3-symbol-logo.tradingview.com/${esc(c.logoid)}--big.svg" alt="">` : ''}${esc(c.nom)} <b class="${c.py < 0 ? 'neg' : 'pos'}">${sgn(c.py)}</b></span>`).join('')}</div></td></tr>` : ''}`).join('')}
  </tbody></table><p class="lv-sub">Une industrie TradingView reste large : c'est le prompt SAISON qui la découpe en niches (compresseurs, vannes, chariots élévateurs…).</p>`;
}
function suiviRows(){
  const ws = items('saison').filter(s => s.winner && D.items[s.winner.id]);
  if (!ws.length) return '<p class="lv-sub">Pas encore de gagnante couronnée. Elle apparaîtra ici après le match final de sa saison.</p>';
  return `<table class="lv-table"><thead><tr><th>Gagnante · saison</th><th>Live du</th><th>Cours ce jour</th><th>Aujourd'hui</th><th>Performance</th><th>vs S&amp;P 500</th><th>Où on en est</th></tr></thead><tbody>${ws.map(s => { const e = D.items[s.winner.id], st = ui.suivi[s.id] || {};
    const days = Math.round((Date.now() - new Date(s.winner.date + 'T12:00:00')) / 864e5), tag = days >= 182 ? '6 mois passés : fais le bilan' : days >= 91 ? '3 mois passés : fais le bilan' : 'J+' + days;
    return `<tr><td><span class="lv-inl">${logo(e, 30)}<b>${esc(e.nom)}</b></span><div class="lv-sub">${esc(s.niche)}</div></td><td>${esc(s.winner.date)}</td><td>${fr(s.winner.cours, 2)}</td><td>${isNum(st.now) ? fr(st.now, 2) : '…'}</td><td class="${st.perf < 0 ? 'neg' : 'pos'}">${sgn(st.perf, 1)}</td><td class="${st.rel < 0 ? 'neg' : 'pos'}">${sgn(st.rel, 1, ' pts')}</td><td>${tag}</td></tr>`; }).join('')}</tbody></table>`;
}
async function fillSuivi(){
  const ws = items('saison').filter(s => s.winner && D.items[s.winner.id] && !ui.suivi[s.id]); if (!ws.length) return;
  const spx = await spxWeekly();
  for (const s of ws){ const e = D.items[s.winner.id]; const tv = await tvData(e.sym); const now = coursOf(tv); const st = { now };
    if (isNum(now) && isNum(s.winner.cours)){ st.perf = (now / s.winner.cours - 1) * 100;
      if (spx){ const i = spx.dates.findIndex(d => d >= s.winner.date); if (i >= 0) st.rel = st.perf - (spx.closes[spx.closes.length - 1] / spx.closes[i] - 1) * 100; } }
    ui.suivi[s.id] = st; }
  const el = $('lvSuivi'); if (el) el.innerHTML = suiviRows();
}

/* ---------- une saison ---------- */
function viewSaison(){
  const s = D.items[ui.saison]; if (!s){ ui.view = 'home'; return viewHome(); }
  const d = s.dossier, es = entreprisesOf(s), ranked = es.filter(e => scoreOf(e).done);
  return `<div class="lv-actions"><button class="lv-btn" data-lv="home">← Mes saisons</button><span class="lv-grow"></span>
    <button class="lv-btn" data-lv="copy-saison">📋 Copier le prompt SAISON</button><button class="lv-btn" data-lv="import">📥 Importer le dossier de la saison</button>
    <button class="lv-btn gold" data-lv="match" ${ranked.length >= 2 ? '' : 'disabled title="Il faut au moins 2 entreprises passées au live"'}>🏆 Le match final</button></div>
  <section class="lv-card"><div class="lv-row"><div><label class="lv-kicker">Industrie TradingView <input class="lv-ind-in" data-lvin="industrie" list="lvIndList" value="${esc(s.industrie || '')}" placeholder="choisis-la dans le Radar"></label><datalist id="lvIndList">${(radar || []).map(r => `<option value="${esc(r.ind)}">`).join('')}</datalist>
    <input class="lv-title-in" data-lvin="niche" value="${esc(s.niche)}" aria-label="Nom de la niche"></div><span class="lv-grow"></span>
    <button class="lv-btn danger sm" data-lv="trash" data-id="${s.id}">🗑 Mettre la saison à la corbeille</button></div>
    ${d ? `<p class="lv-big">${esc(d.en_une_phrase || '')}</p>
      <div class="lv-cols"><div><h4>Pourquoi elle est boudée</h4><ul class="lv-list">${(d.pourquoi_boude || []).map(f => `<li><b>${esc(f.fait)}</b> ${esc(f.chiffre || '')}<div class="lv-src">${esc(f.source || 'source ?')}</div></li>`).join('')}</ul></div>
      <div><h4>La chaîne de valeur</h4><ol class="lv-list">${(d.chaine_de_valeur || []).map(m => `<li><b>${esc(m.maillon)}</b> — ${esc(m.ce_qui_s_y_fait || '')}<div class="lv-src">${esc((m.exemples_entreprises || []).join(', '))}</div></li>`).join('')}</ol></div></div>
      ${checkDossier(d).length ? `<div class="lv-warn">${checkDossier(d).map(x => '⚠ ' + esc(x)).join('<br>')}</div>` : ''}`
      : `<p class="lv-sub">Pas encore de dossier de saison. 1) « Copier le prompt SAISON » 2) colle-le dans ChatGPT 3) « Importer le dossier de la saison ».</p>`}
  </section>
  <section class="lv-card"><h3>Les entreprises de la saison</h3>
    ${es.length ? `<div class="lv-grid">${es.map((e, i) => { const sc = scoreOf(e), ok = !!e.dossier;
      return `<div class="lv-co"><div class="lv-inl">${logo(e, 46)}<div><div class="lv-kicker">MARDI ${i + 1}</div><b>${esc(e.nom)}</b><div class="lv-sub">${esc(e.sym || 'symbole ?')}</div></div></div>
      <div class="lv-sub">${ok ? '✓ Dossier importé' : '✗ Pas de dossier'} · ${sc.done ? 'Wolf Score ' + fr(sc.tot, 1) + ' / 100' : 'pas encore au live'}</div>
      <div class="lv-row"><button class="lv-btn sm" data-lv="open-prep" data-id="${e.id}">Préparer</button><button class="lv-btn sm gold" data-lv="go-live" data-id="${e.id}">▶ Mode live</button>
      <button class="lv-btn sm" data-lv="move" data-id="${e.id}" data-d="-1" aria-label="Avancer d'un mardi" ${i ? '' : 'disabled'}>↑</button><button class="lv-btn sm" data-lv="move" data-id="${e.id}" data-d="1" aria-label="Reculer d'un mardi" ${i < es.length - 1 ? '' : 'disabled'}>↓</button></div></div>`; }).join('')}</div>` : '<p class="lv-sub">Aucune entreprise : ajoute-les depuis les candidates du dossier ou par la recherche.</p>'}
    ${d && (d.candidates || []).length ? `<h4>Candidates proposées par ChatGPT</h4><div class="lv-chips">${d.candidates.map((c, i) => { const has = es.some(e => e.sym && e.sym === c.symbole_tradingview || e.nom === c.nom);
      return `<button class="lv-chip big ${has ? 'on' : ''}" data-lv="add-cand" data-i="${i}" ${has || !serverOk ? 'disabled' : ''}><b>${esc(c.nom)}</b> <span>${esc(c.symbole_tradingview || '')}${c.eligible_pea === true ? ' · PEA' : c.eligible_pea === false ? ' · hors PEA' : ''}</span><em>${esc(c.pourquoi_elle_est_basse || '')}</em></button>`; }).join('')}</div>` : ''}
    <div class="lv-search"><input id="lvSearch" placeholder="Ajouter une entreprise : tape son nom (recherche TradingView)" aria-label="Rechercher une entreprise" ${serverOk ? '' : 'disabled'}><div id="lvSugg" class="lv-sugg"></div></div>
  </section>`;
}

/* ---------- mode préparation ---------- */
function stepReady(it, n){
  const d = it.dossier || {};
  const has = { 1: !!(d.etape1_metier && d.etape1_metier.une_phrase), 2: (d.etape2_devinettes || []).length > 0, 3: (d.etape3_pourquoi_bas || []).length > 0, 4: (d.etape4_fosse || []).length > 0,
    metier: imgsFor(it, 'metier').length > 0, 5: TYPES_VALO[valoDefaults(it).type].auto ? !!it.sym : isNum((it.prep || {}).base), 6: (d.etape6_catalyseurs || []).length > 0, 7: (d.etape7_risques || []).length > 0, 8: !!it.sym, 9: Object.keys(d.etape9_wolf_score || {}).length > 0, 10: !!d.verdict_chatgpt }[n];
  return has;
}
function viewPrep(){
  const it = D.items[ui.item]; if (!it){ ui.view = 'saison'; return viewSaison(); }
  const d = it.dossier, s = saisonOf(it), w = d ? checkDossier(d) : [], v = valoDefaults(it), T = TYPES_VALO[v.type];
  const ready = STEPS.filter(([n]) => stepReady(it, n)).length;
  return `<div class="lv-actions"><button class="lv-btn" data-lv="open-saison" data-id="${it.saison}">← ${esc((s && s.niche) || 'Saison')}</button><span class="lv-grow"></span>
    <button class="lv-btn" data-lv="copy-live">📋 Copier le prompt LIVE</button><button class="lv-btn" data-lv="import">📥 Importer le dossier ChatGPT</button>
    <button class="lv-btn" data-lv="prompteur">🗒 Prompteur</button><button class="lv-btn gold" data-lv="go-live" data-id="${it.id}">▶ Passer en mode live</button></div>
  <section class="lv-card lv-head"><div class="lv-inl">${logo(it, 64)}<div><div class="lv-kicker">MODE PRÉPARATION · PAS PARTAGÉ À L'ÉCRAN</div><input class="lv-title-in" data-lvin="nom" value="${esc(it.nom)}" aria-label="Nom de l'entreprise"></div></div>
    <label class="lv-field">Symbole TradingView<input data-lvin="sym" value="${esc(it.sym)}" placeholder="PLACE:CODE"></label>
    <div class="lv-field">Cours du jour<b id="lvPrepCours">…</b></div>
    <div class="lv-prog"><div class="lv-sub">${ready} étapes prêtes sur 10${d ? ' · dossier importé le ' + esc(String(it.importedAt || '').slice(0, 10)) : ' · aucun dossier'}</div><div class="lv-bar"><i style="width:${ready * 10}%"></i></div></div>
    <button class="lv-btn danger sm" data-lv="trash" data-id="${it.id}">🗑</button></section>
  ${w.length ? `<div class="lv-warn"><b>À vérifier avant le live :</b><br>${w.map(x => '⚠ ' + esc(x)).join('<br>')}</div>` : ''}
  <section class="lv-card"><div class="lv-row"><h3>🖼 Les visuels (${(it.images || []).length})</h3><span class="lv-sub">Ce qu'elle fabrique, ses usines, ses clients. Rangés sur ton ordinateur, jamais supprimés. Tu peux aussi coller une image (Ctrl+V).</span><span class="lv-grow"></span>
      ${ui.imgUndo ? '<button class="lv-btn sm" data-lv="img-undo">↶ Remettre l’image</button>' : ''}<button class="lv-btn sm" data-lv="img-add" ${serverOk ? '' : 'disabled'}>＋ Ajouter des images</button></div>
    <div class="lv-row"><input id="lvImgUrl" class="lv-grow lv-urlin" placeholder="… ou colle l’adresse d’une image (site officiel de l’entreprise)" aria-label="Adresse d'une image"><button class="lv-btn sm" data-lv="img-url" ${serverOk ? '' : 'disabled'}>Télécharger</button></div>
    ${(it.images || []).length ? `<div class="lv-thumbs">${it.images.map(x => `<div class="lv-thumb"><img src="${esc(mediaUrl(x.f))}" alt="${esc(x.quoi)}" loading="lazy">
      <select data-lvimg="etape" data-id="${x.id}" aria-label="Étape où montrer l'image">${STEPS.map(([n, t], i) => `<option value="${n}" ${String(x.etape) === String(n) ? 'selected' : ''}>${i + 1}. ${esc(t)}</option>`).join('')}</select>
      <input data-lvimg="quoi" data-id="${x.id}" value="${esc(x.quoi)}" placeholder="Légende" aria-label="Légende"><div class="lv-row"><span class="lv-src lv-grow">${esc(x.credit || '')}</span><button class="lv-x" data-lv="img-del" data-id="${x.id}" aria-label="Retirer l'image">✕</button></div></div>`).join('')}</div>`
      : '<p class="lv-sub">Aucune image. Le plus simple : donne le dossier ChatGPT à Claude en lui disant « complète les images du live » ; il te rend un fichier à importer ici.</p>'}
  </section>
  <div class="lv-cols3">
    <section class="lv-card"><h3>Le parcours du live</h3><p class="lv-sub">Ce qui est prêt. Les cases de jugement restent vides : tu les coches en direct.</p>
      ${STEPS.map(([n, t], i) => `<button class="lv-steprow" data-lv="go-live" data-id="${it.id}" data-step="${n}"><span class="lv-n">${i + 1}</span><span class="lv-grow">${esc(t)}</span><span class="${stepReady(it, n) ? 'pos' : 'warn'}">${stepReady(it, n) ? 'Prêt' : 'À compléter'}</span></button>`).join('')}</section>
    <section class="lv-card"><h3>Les chiffres de la valorisation</h3><p class="lv-sub">Repris du dossier, à vérifier. Cours et ratios du jour : TradingView en direct.</p>
      <div class="lv-kv"><span>Type d'entreprise (proposé)</span><b>${esc(T.nom)}</b></div><div class="lv-kv"><span>Méthode</span><b>${esc(T.meth)}</b></div>
      ${T.auto ? `<p class="lv-sub">Calculé en direct sur TradingView : free cash-flow et chiffre d'affaires des 7 derniers exercices, CA des 12 derniers mois, dette nette et nombre d'actions. Rien à remplir.</p>
      <label class="lv-field">Dette nette par action (vide = TradingView)<input data-lvin="dette" inputmode="decimal" value="${isNum(it.prep.dette) ? fr(it.prep.dette, 2) : ''}" placeholder="TradingView"></label>
      <p class="lv-src">Groupe avec sa propre banque (constructeurs auto…) : TradingView compte les crédits clients dans la dette. Mets alors la dette nette industrielle du rapport annuel.</p>` : `<label class="lv-field">${esc(T.base)}<input data-lvin="base" inputmode="decimal" value="${isNum(it.prep.base) ? fr(it.prep.base, 2) : ''}" placeholder="à remplir"></label>
      ${(((d || {}).etape5_valorisation || {}).base || {}).valeurs_par_annee ? `<div class="lv-src">Années : ${d.etape5_valorisation.base.valeurs_par_annee.map(x => esc(x.annee) + ' ' + esc(x.valeur)).join(' · ')} — ${esc(d.etape5_valorisation.base.source || 'source ?')}</div>` : ''}
      <label class="lv-field">Dette nette par action<input data-lvin="dette" inputmode="decimal" value="${isNum(it.prep.dette) ? fr(it.prep.dette, 2) : ''}" placeholder="0 si sans objet"></label>
      ${d && d.etape5_valorisation && d.etape5_valorisation.dette_nette ? `<div class="lv-src">Dette nette ${esc(d.etape5_valorisation.dette_nette.valeur)} ÷ ${esc(d.etape5_valorisation.dette_nette.nombre_actions)} actions — ${esc(d.etape5_valorisation.dette_nette.source || 'source ?')}</div>` : ''}
      `}<div class="lv-kv"><span>Multiples historiques</span><b>${d && d.etape5_valorisation && d.etape5_valorisation.multiples_historiques ? esc(['bas', 'median', 'haut'].map(k => d.etape5_valorisation.multiples_historiques[k]).join(' / ')) : '—'}</b></div></section>
    <section class="lv-card"><h3>Mes extraits vidéo</h3><p class="lv-sub">Tu regardes le long avant ; tu gardes les pépites (1 min max). Colle le lien et le minutage.</p>
      ${(it.extraits || []).map(x => `<div class="lv-ext"><div class="lv-row"><b>Étape</b><input class="sm" data-lvx="step" data-id="${x.id}" value="${esc(x.step)}" inputmode="numeric" aria-label="Étape"><span class="lv-grow">${esc(x.quoi)}</span><button class="lv-x" data-lv="ext-del" data-id="${x.id}" aria-label="Retirer">✕</button></div>
        ${x.ou ? `<div class="lv-src">Où chercher : ${esc(x.ou)}</div>` : ''}<div class="lv-row"><input data-lvx="url" data-id="${x.id}" value="${esc(x.url)}" placeholder="Lien de la vidéo" class="lv-grow"><input class="sm" data-lvx="from" data-id="${x.id}" value="${esc(x.from)}" placeholder="2:10"><input class="sm" data-lvx="to" data-id="${x.id}" value="${esc(x.to)}" placeholder="2:50"></div></div>`).join('')}
      <button class="lv-btn sm" data-lv="ext-add">＋ Ajouter un extrait</button>
      <h3 style="margin-top:18px">Le verdict de ChatGPT</h3>
      ${ui.showGpt && d && d.verdict_chatgpt ? `<p class="lv-big">${esc((VERDICTS[d.verdict_chatgpt.verdict] || ['?'])[0])} · ${esc(d.verdict_chatgpt.note_sur_100)} / 100</p><p>${esc(d.verdict_chatgpt.en_une_phrase || '')}</p><button class="lv-btn sm" data-lv="gpt">Cacher</button>`
        : `<div class="lv-hidden">Caché jusqu'à la fin du live</div><button class="lv-btn sm" data-lv="gpt" ${d ? '' : 'disabled'}>Regarder quand même</button>`}</section>
  </div>`;
}

/* ======================= MODE LIVE (scène 1600 × 900) ======================= */
function openLive(id, step){
  ui.item = id; ui.step = stepIdx(step) >= 0 ? step : 1; ui.liveOpen = true; ui.match = false; ui.lb = null;
  let st = $('lvStageWrap'); if (!st){ st = document.createElement('div'); st.id = 'lvStageWrap'; st.className = 'lv-stage-wrap'; st.innerHTML = '<div id="lvStage" class="lv-stage"></div>'; document.body.appendChild(st); }
  renderStage(); fitStage();
}
function openMatch(){ ui.liveOpen = true; ui.match = true; let st = $('lvStageWrap'); if (!st){ st = document.createElement('div'); st.id = 'lvStageWrap'; st.className = 'lv-stage-wrap'; st.innerHTML = '<div id="lvStage" class="lv-stage"></div>'; document.body.appendChild(st); } renderStage(); fitStage(); }
function closeLive(){ ui.liveOpen = false; const st = $('lvStageWrap'); if (st) st.remove(); render(); }
function fitStage(){ const st = $('lvStage'); if (!st) return; const k = Math.min(window.innerWidth / 1600, window.innerHeight / 900); st.style.transform = `translate(-50%,-50%) scale(${k})`; }
window.addEventListener('resize', fitStage);
let stageSeq = 0;
async function renderStage(){
  const st = $('lvStage'); if (!st) return;
  if (ui.match){ st.innerHTML = matchHtml(); return; }
  const it = D.items[ui.item]; if (!it){ closeLive(); return; }
  it.live = Object.assign(newLive(), it.live || {});
  const seq = ++stageSeq;
  st.innerHTML = stageHead(it) + `<div class="lv-sbody">${stepHtml(it, null, null)}</div>` + stageFoot(it) + lightboxHtml(it);
  updatePrompteur();
  if ([1, 5, 8, 10].includes(ui.step) && it.sym){
    const [tv, spx] = await Promise.all([tvData(it.sym), ui.step === 1 ? spxWeekly() : Promise.resolve(null)]);
    if (seq !== stageSeq || !ui.liveOpen) return;
    if (tv && tv.snap && tv.snap.logoid && !it.logoid){ it.logoid = tv.snap.logoid; markDirty(); }
    const b = st.querySelector('.lv-sbody'); if (b) b.innerHTML = stepHtml(it, tv, spx);
    if ((ui.step === 5 || ui.step === 10) && tv){ const r = valoResult(it, tv); if (r && JSON.stringify(r) !== JSON.stringify(it.live.res)){ it.live.res = r; markDirty(); } }
  }
}
function stageHead(it){
  const s = saisonOf(it), idx = s ? (s.order || []).indexOf(it.id) + 1 : 0;
  return `<div class="lv-shead"><span class="lv-sbrand">LE LOUP À CONTRE-COURANT</span><span class="lv-sdim">${esc((s && s.niche) || '')}${idx ? ' · #' + idx + ' ' + esc(it.nom.toUpperCase()) : ''}</span><span class="lv-grow"></span>
    <span class="lv-dots">${STEPS.map(([n, t], i) => `<button class="${i <= stepIdx(ui.step) ? 'on' : ''}" data-lv="step" data-step="${n}" title="${esc(t)}" aria-label="Étape ${i + 1} : ${esc(t)}">${n === 10 ? '★' : i + 1}</button>`).join('')}</span></div>`;
}
function stageFoot(it){ const k = stepIdx(ui.step), nv = it ? imgsFor(it, ui.step).length : 0;
  return `<div class="lv-sfoot"><button class="lv-btn sm" data-lv="live-close">✕ Quitter (Échap)</button><button class="lv-btn sm" data-lv="prompteur">🗒 Prompteur</button>${nv && ui.step !== 'metier' ? `<button class="lv-btn sm gold" data-lv="lb-open" data-i="0">🖼 Visuels (${nv})</button>` : ''}<span class="lv-grow"></span>
  <button class="lv-btn" data-lv="prev" ${k > 0 ? '' : 'disabled'}>←</button><button class="lv-btn gold" data-lv="next" ${k < STEPS.length - 1 ? '' : 'disabled'}>Suivant →</button></div>`; }
// Visionneuse : une image en grand par-dessus la scène (← → pour passer, Échap ou clic pour fermer).
function lightboxHtml(it){
  const xs = imgsFor(it, ui.step); if (!ui.lb || !xs.length) return '';
  const i = ((ui.lb.i % xs.length) + xs.length) % xs.length, x = xs[i];
  return `<div class="lv-lb" data-lv="lb-close"><img src="${esc(mediaUrl(x.f))}" alt="${esc(x.quoi)}"><div class="lv-lb-cap"><b>${esc(x.quoi)}</b>${x.credit ? `<span class="lv-src">${esc(x.credit)}</span>` : ''}<span class="lv-sub">${i + 1} / ${xs.length}</span></div></div>`;
}
const title = (t, sub) => `<div class="lv-stitle"><h1>${esc(t)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;
const bubble = (slot, txt) => `<div class="lv-wolf">${wolf(slot)}<div class="lv-bubble">${esc(txt)}</div></div>`;
function extraitBtn(it, n){ const xs = (it.extraits || []).filter(x => num(x.step) === n && x.url); return xs.map(x => `<button class="lv-btn" data-lv="play" data-id="${x.id}">▶ ${esc(x.quoi || 'Extrait')}${x.from ? ' · ' + esc(x.from) : ''}</button>`).join(''); }
const tile = (lab, val, cls) => `<div class="lv-tile"><span>${esc(lab)}</span><b class="${cls || ''}">${val}</b></div>`;
function stepHtml(it, tv, spx){
  const d = it.dossier || {}, L = it.live, n = ui.step;
  if (n === 'metier'){
    const m = d.etape1_metier || {}, xs = imgsFor(it, 'metier').slice(0, 4), cls = 'lv-mosaic n' + xs.length;
    return title('CE QUE FAIT ' + it.nom.toUpperCase(), m.une_phrase || '') + `<div class="lv-split"><div class="grow ${cls}">${xs.length ? xs.map((x, i) => `<figure data-lv="lb-open" data-i="${i}"><img src="${esc(mediaUrl(x.f))}" alt="${esc(x.quoi)}"><figcaption>${esc(x.quoi)}${x.credit ? `<i>${esc(x.credit)}</i>` : ''}</figcaption></figure>`).join('')
        : `<div class="lv-nochart">Aucun visuel. Avant le live : donne le dossier ChatGPT à Claude (« complète les images du live »), ou ajoute tes images en mode préparation.</div>`}</div>
      <div class="lv-panel side"><div class="lv-kicker gold">EN 3 MOTS</div><div class="lv-words">${(m.trois_mots || []).filter(Boolean).map(w => `<span>${esc(w)}</span>`).join('')}</div>
        <div class="lv-kicker gold">COMMENT ELLE GAGNE DE L'ARGENT</div><p class="lv-big">${esc(m.comment_elle_gagne || '')}</p>
        <div class="lv-row wrap">${extraitBtn(it, 1)}</div>${bubble('metier', 'Avant les chiffres, on comprend ce qu’elle vend.')}</div></div>`;
  }
  const need = !it.dossier && ![1, 8].includes(n) ? `<div class="lv-warn">Pas de dossier ChatGPT importé pour cette entreprise : cette étape sera vide.</div>` : '';
  if (n === 1){
    const m = d.etape1_metier || {}, sx = stats(tv, spx), w = tv && sliceYears(tv.weekly, ui.range), opp = L.vote1;
    return `<div class="lv-s1"><div class="lv-inl">${logo(it, 96)}<div><h1 class="lv-huge">${esc(it.nom.toUpperCase())}</h1><p class="lv-lead">${esc(m.une_phrase || '')}</p></div></div>
      <div class="lv-tiles">${tile('Depuis son record', sgn(sx.chute), 'neg')}${tile('Dans la régression 10 ans', isNum(sx.sigma) ? (sx.sigma >= 0 ? '+' : '−') + fr(Math.abs(sx.sigma), 1) + ' σ' : '—', sx.sigma < 0 ? 'neg' : 'pos')}${tile('1 an vs S&P 500', sgn(sx.rel, 0, ' pts'), sx.rel < 0 ? 'neg' : 'pos')}</div></div>
      <div class="lv-split"><div class="lv-panel grow"><div class="lv-row lv-legend"><span><i class="w"></i>Cours (hebdo)</span><span><i class="r"></i>Régression ±2σ</span><span><i class="b"></i>±1σ</span><span class="lv-grow"></span>${[1, 3, 5, 10, 0].map(y => `<button class="lv-seg ${ui.range === y ? 'on' : ''}" data-lv="range" data-y="${y}">${y ? y + 'a' : 'Max'}</button>`).join('')}</div>
        ${tv ? chartSvg(w, { reg: true, h: 470, label: 'Cours et régression linéaire' }) : '<div class="lv-nochart">Chargement des cours TradingView…</div>'}<p class="lv-sub">Trace tes couloirs avec le stylo d'écran (Alt+D).</p></div>
      <div class="lv-panel side"><div class="lv-kicker gold">SONDAGE DU CHAT · À L'INSTINCT</div><h2 class="lv-anton">OPPORTUNITÉ OU PIÈGE ?</h2>
        <label class="lv-field">% Opportunité (sondage YouTube)<input data-lvl="vote1" inputmode="numeric" value="${isNum(opp) ? opp : ''}" placeholder="ex. 62"></label>
        <div class="lv-vote"><div><span>Opportunité</span><b class="pos">${isNum(opp) ? opp + ' %' : '—'}</b></div><div class="lv-bar"><i style="width:${isNum(opp) ? opp : 0}%;background:#4FD1A5"></i></div>
          <div><span>Piège</span><b class="neg">${isNum(opp) ? (100 - opp) + ' %' : '—'}</b></div><div class="lv-bar"><i style="width:${isNum(opp) ? 100 - opp : 0}%;background:#E5636B"></i></div></div>
        ${bubble('pari', 'Tout le monde la fuit. Moi, je flaire quelque chose…')}<div class="lv-row wrap">${extraitBtn(it, 1)}</div></div></div>`;
  }
  if (n === 2){
    const dv = (d.etape2_devinettes || []).slice(0, 3);
    return title('DEVINE LE CHIFFRE', 'Tapez votre réponse dans le chat. Le plus proche gagne.') + need + `<div class="lv-g3">${dv.map((q, i) => { const on = !!L.rev[i];
      return `<div class="lv-panel"><div class="lv-kicker gold">QUESTION ${i + 1}</div><p class="lv-q">${esc(q.question)}</p><div class="lv-reveal">${on ? `<b>${esc(q.reponse)} ${esc(q.unite || '')}</b>` : '<span>?</span>'}</div>
        ${on ? `<p class="lv-sub big">${esc(q.comparaison_parlante || '')}</p><div class="lv-src">${esc(q.source || '')}</div>` : ''}<button class="lv-btn gold wide" data-lv="rev" data-i="${i}">${on ? 'Cacher' : 'Révéler'}</button></div>`; }).join('')}</div>${bubble('devine', 'À vous de jouer. Moi, je connais déjà la réponse.')}`;
  }
  if (n === 3){
    const ps = d.etape3_pourquoi_bas || [], fp = d.etape3_fausses_pistes || [];
    return title("POURQUOI C'EST BAS ?", 'Oubliée, ou vraiment cassée ?') + need + `<div class="lv-split"><div class="grow"><p class="lv-sub">Un clic : retenue · deux clics : fausse piste · trois : on efface</p><div class="lv-g2">${ps.map((p, i) => { const s = L.pistes[i] || 0;
        return `<button class="lv-piste s${s}" data-lv="piste" data-i="${i}"><span class="lv-mark">${s === 1 ? '✓' : s === 2 ? '✕' : ''}</span><span><b>${esc(RAISONS[p.raison] || p.raison || 'Raison')}${p.en_clair ? ' — ' + esc(p.en_clair) : ''}</b><em>${esc(p.preuve || '')} ${esc(p.chiffre || '')}${p.date ? ' · ' + esc(p.date) : ''}</em><i class="lv-src">${esc(p.source || '')}${p.nature ? ' · ' + (p.nature === 'durable' ? 'durable' : 'passagère') : ''}</i></span></button>`; }).join('')}</div>
        ${fp.length ? `<h3 class="lv-h3">Les idées reçues</h3><div class="lv-g2">${fp.map((f, i) => { const on = !!L.fausses[i]; return `<button class="lv-piste ${on ? 's2' : ''}" data-lv="fausse" data-i="${i}"><span class="lv-mark">${on ? '✕' : '?'}</span><span><b>${esc(f.idee_recue)}</b>${on ? `<em>${esc(f.pourquoi_c_est_faux || '')}</em><i class="lv-src">${esc(f.source || '')}</i>` : ''}</span></button>`; }).join('')}</div>` : ''}</div>
      <div class="lv-panel side"><div class="lv-kicker gold">LE PROBLÈME EST…</div><div class="lv-row">${[['tout_le_secteur', 'Tout le secteur'], ['societe', 'Propre à ' + it.nom]].map(([k, t]) => `<button class="lv-seg big ${L.scope === k ? 'on' : ''}" data-lv="scope" data-k="${k}">${esc(t)}</button>`).join('')}</div>
        <p class="lv-sub">Selon ChatGPT : ${ps.filter(p => p.propre_a === 'societe').length} raison(s) propre(s) à l'entreprise, ${ps.filter(p => p.propre_a === 'tout_le_secteur').length} commune(s) au secteur.</p>
        <div class="lv-row wrap">${extraitBtn(it, 3)}</div>${bubble('pourquoi', 'Une action basse n’est pas forcément une bonne affaire.')}</div></div>`;
  }
  if (n === 4){
    const fo = d.etape4_fosse || [];
    return title("LE FOSSÉ", "Qu'est-ce qui la protège des concurrents ?") + need + `<div class="lv-g4">${Object.entries(FOSSES).map(([k, t]) => { const pr = fo.filter(f => f.type === k), on = !!L.fosse[k];
      return `<button class="lv-fosse ${on ? 'on' : ''} ${pr.length ? 'has' : ''}" data-lv="fosse" data-k="${k}"><b>${esc(t)}</b>${pr.map(p => `<em>${esc(p.preuve)}</em><i class="lv-src">${esc(p.source || '')}</i>`).join('')}${on ? '<span class="lv-ok">✓ retenu</span>' : ''}</button>`; }).join('')}</div>
      <div class="lv-row">${bubble('fosse', 'Sans fossé, le château finit par tomber.')}<span class="lv-grow"></span>${extraitBtn(it, 4)}</div>`;
  }
  if (n === 5) return valoHtml(it, tv);
  if (n === 6){
    const cs = d.etape6_catalyseurs || [];
    return title('CE QUI PEUT LA FAIRE REMONTER', 'Dans les 3 à 6 prochains mois') + need + `<div class="lv-g2">${cs.map((c, i) => { const on = !!L.cata[i];
      return `<button class="lv-piste ${on ? 's1' : ''}" data-lv="cata" data-i="${i}"><span class="lv-mark">${on ? '✓' : ''}</span><span><b>${esc(c.evenement)}</b><em>${esc(c.pourquoi_ca_peut_faire_monter || '')}</em><i class="lv-src">${esc(c.date || 'date ?')} · ${esc(c.source || '')}</i></span></button>`; }).join('')}</div>
      <div class="lv-row">${bubble('catalyseur', 'Le bon moment, c’est avant que tout le monde le voie.')}<span class="lv-grow"></span>${extraitBtn(it, 6)}</div>`;
  }
  if (n === 7){
    const rs = d.etape7_risques || [];
    return title('LE RISQUE N°1', 'Ce qui peut tout faire rater') + need + `<div class="lv-g2">${rs.map((r, i) => { const on = L.risque === i;
      return `<button class="lv-piste ${on ? 's2' : ''}" data-lv="risque" data-i="${i}"><span class="lv-mark">${on ? '!' : esc(r.rang || i + 1)}</span><span><b>${esc(r.risque)}</b><em>${esc(r.chiffre_exposition || '')}</em><i class="lv-src">À surveiller : ${esc(r.signal_a_surveiller || '?')} · ${esc(r.source || '')}</i></span></button>`; }).join('')}</div>
      <div class="lv-row">${bubble('risque', 'Je regarde toujours ce qui peut mal tourner.')}<span class="lv-grow"></span>${extraitBtn(it, 7)}</div>`;
  }
  if (n === 8){
    const w = tv && sliceYears(tv.weekly, ui.techRange), sx = stats(tv, null), T8 = L.tech || {};
    const checks = [['sous200', 'Sous la moyenne 200 semaines', sx.sous200], ['creux', 'Double creux sur un support'], ['couloir', 'Sortie du couloir baissier'], ['cou', 'Ligne de cou cassée en clôture hebdo']];
    const sig = [['pas_encore', 'PAS ENCORE', '#E5636B'], ['presque', 'PRESQUE', '#F2C43D'], ['signal', "SIGNAL D'ENTRÉE", '#4FD1A5']];
    return title('QUAND ENTRER ?', 'Le fondamental dit quoi. Le graphique dit quand.') + `<div class="lv-split"><div class="lv-panel grow"><div class="lv-row lv-legend"><span><i class="w"></i>Cours hebdo</span><span><i class="v"></i>Moyenne 200 semaines</span><span class="lv-grow"></span>${[1, 2, 5].map(y => `<button class="lv-seg ${ui.techRange === y ? 'on' : ''}" data-lv="trange" data-y="${y}">${y}a</button>`).join('')}</div>
      ${tv ? chartSvg(w, { sma: true, full: tv.weekly, h: 500, label: 'Cours et moyenne 200 semaines' }) : '<div class="lv-nochart">Chargement des cours TradingView…</div>'}<p class="lv-sub">Trace supports, couloir et ligne de cou au stylo (Alt+D).</p></div>
      <div class="lv-panel side"><div class="lv-kicker gold">MA CHECK-LIST TECHNIQUE</div>${checks.map(([k, t, auto]) => { const on = auto != null ? auto : !!T8[k]; return `<button class="lv-check ${on ? 'on' : ''}" data-lv="tech" data-k="${k}" ${auto != null ? 'disabled title="Calculé sur TradingView"' : ''}><span class="lv-mark">${on ? '✓' : ''}</span>${esc(t)}${auto != null ? ' <i class="lv-src">(auto)</i>' : ''}</button>`; }).join('')}
        <div class="lv-kicker gold" style="margin-top:12px">SIGNAL DU LOUP</div><div class="lv-sig">${sig.map(([k, t, c]) => `<button class="lv-seg ${L.signal === k ? 'on' : ''}" style="${L.signal === k ? 'background:' + c + ';color:#101216' : ''}" data-lv="signal" data-k="${k}">${t}</button>`).join('')}</div>
        ${bubble('technique', isNum(sx.m200) ? 'Moyenne 200 semaines : ' + fr(sx.m200, 2) + '. Cours : ' + fr(sx.last, 2) + '.' : 'Patience : on attend que le graphique confirme.')}</div></div>`;
  }
  if (n === 9) return scoreHtml(it);
  return verdictHtml(it, tv);
}
// Cyclique : base et dette par action tirées de TradingView (séries annuelles, CA 12 mois, dette nette, actions).
function cyclicOf(tv){
  const d = tv && tv.snap; if (!d || !window.VALO_MULTIPLES || !window.VALO_MULTIPLES.cyclicFcf7) return null;
  return window.VALO_MULTIPLES.cyclicFcf7({ fcfH: d.free_cash_flow_fy_h, caH: d.total_revenue_fy_h, fy: parseInt(d.fiscal_period_fy, 10), caActuel: d.total_revenue_ttm,
    detteNette: isNum(d.net_debt_fq) ? d.net_debt_fq : null, actions: d.total_shares_outstanding_fundamental || d.total_shares_outstanding });
}
function valoBase(it, tv, T){
  if (T.auto){ const c = cyclicOf(tv), man = num(it.prep.dette); return { base: c && c.fcfNormPS, dette: isNum(man) ? man : c && isNum(c.dettePS) ? c.dettePS : 0, cyc: c, man: isNum(man) }; }
  return { base: num(it.prep.base), dette: T.dette ? (num(it.prep.dette) || 0) : 0, cyc: null };
}
function valoResult(it, tv){
  const L = it.live, def = valoDefaults(it), V = Object.assign({ type: def.type, mp: def.mp, mr: def.mr }, L.valo || {}), T = TYPES_VALO[V.type] || TYPES_VALO.cash_regulier;
  const { base, dette } = valoBase(it, tv, T), cours = coursOf(tv);
  if (!isNum(base)) return null;
  const pp = Math.max(0, base * V.mp - dette), pr = Math.max(0, base * V.mr - dette);
  return { pp, pr, cours, type: V.type, mp: V.mp, mr: V.mr, ccy: (tv && tv.snap && tv.snap.currency) || (tv && tv.weekly && tv.weekly.ccy) || '' };
}
function valoHtml(it, tv){
  const L = it.live, def = valoDefaults(it), V = Object.assign({ type: def.type, mp: def.mp, mr: def.mr }, L.valo || {}), T = TYPES_VALO[V.type];
  const r = valoResult(it, tv), vb = valoBase(it, tv, T), base = vb.base, dette = vb.dette, cyc = vb.cyc, step = V.mr < 3 ? 0.1 : 0.5, dec = step < 1 ? 1 : 1;
  const cur = r ? ccySym(r.ccy) : '';
  let scale = '';
  if (r && isNum(r.cours)){
    const lo = Math.min(r.pp, r.pr), hi = Math.max(r.pp, r.pr), max = Math.max(hi * 1.15, r.cours * 1.4, 1), X = v => (v / max * 100).toFixed(1) + '%';
    const mk = (lab, v, col) => `<div class="lv-mk" style="left:${X(v)}"><span style="color:${col}">${lab}</span><i style="background:${col}"></i><b>${fr(v, v < 20 ? 2 : 0)} ${cur}</b></div>`;
    scale = `<div class="lv-scale"><div class="lv-track"></div><div class="lv-zone" style="left:${X(lo)};width:${((hi - lo) / max * 100).toFixed(1)}%"></div>${mk('Pessimiste', r.pp, '#E5636B')}${mk('Cours', r.cours, '#E9EBEE')}${mk('Réaliste', r.pr, '#4FD1A5')}</div>`;
  }
  const pot = v => r && isNum(r.cours) && r.cours > 0 ? sgn((v / r.cours - 1) * 100) + ' vs le cours' : '—';
  const row = (k, lab, col, val) => `<div class="lv-mrow" style="border-top-color:${col}"><div class="grow"><b style="color:${col}" class="lv-anton">${lab}</b><span class="lv-sub">Multiple choisi</span></div><button class="lv-pm" data-lv="mult" data-k="${k}" data-d="-${step}" aria-label="Baisser">−</button><span class="lv-anton lv-mult">${fr(val, dec)}x</span><button class="lv-pm" data-lv="mult" data-k="${k}" data-d="${step}" aria-label="Monter">+</button></div>`;
  return title('COMBIEN ELLE VAUT, EN GROS', 'On ne cherche pas le centime. Chère ou pas chère ?') + `<div class="lv-g4 types">${Object.entries(TYPES_VALO).map(([k, t]) => `<button class="lv-type ${V.type === k ? 'on' : ''}" data-lv="vtype" data-k="${k}"><b>${esc(t.nom)}</b><span>${esc(t.meth)}</span></button>`).join('')}</div>
    <div class="lv-split"><div class="side wide"><div class="lv-panel lv-kv big"><span>${esc(T.base)}</span><b class="lv-anton">${isNum(base) ? fr(base, 2) + ' ' + cur : T.auto ? (tv ? 'TradingView incomplet' : '…') : 'à remplir en préparation'}</b></div>
      ${cyc && cyc.rows ? `<p class="lv-sub big">Marge de free cash-flow moyenne sur ${cyc.n} ans : <b>${fr(cyc.marge * 100, 1)} %</b> × chiffre d'affaires des 12 derniers mois. Les mauvaises années comptent aussi.</p>` : ''}
      ${row('mp', 'LE CHAT · PESSIMISTE', '#E5636B', V.mp)}${row('mr', 'LE LOUP · RÉALISTE', '#4FD1A5', V.mr)}
      <p class="lv-sub">Prix = ${isNum(base) ? fr(base, 2) : '?'} × multiple${T.dette ? ' − ' + fr(dette, 2) + ' de dette nette par action' : ''}.</p></div>
    <div class="lv-panel grow"><div class="lv-kicker gold">LE PRIX JUSTE, EN ORDRE DE GRANDEUR</div><h2 class="lv-anton lv-xl">${r ? (Math.round(Math.min(r.pp, r.pr)) === Math.round(Math.max(r.pp, r.pr)) ? 'env. ' + fr(Math.round(r.pr)) : 'entre ' + fr(Math.round(Math.min(r.pp, r.pr))) + ' et ' + fr(Math.round(Math.max(r.pp, r.pr)))) + ' ' + cur : '—'}</h2>
      ${scale || (tv ? '' : '<div class="lv-nochart">Chargement du cours…</div>')}
      <div class="lv-g2"><div class="lv-tile"><span>Même la foule pessimiste dit</span><b class="${r && r.pp >= r.cours ? 'pos' : 'neg'}">${r ? pot(r.pp) : '—'}</b></div>
        <div class="lv-tile lv-inl">${wolf('valo', 'lv-mini')}<div><span>Le loup dit</span><b class="${r && r.pr >= r.cours ? 'pos' : 'neg'}">${r ? pot(r.pr) : '—'}</b></div></div></div></div></div>`;
}
function scoreHtml(it){
  const L = it.live, sc = scoreOf(it), ws = ((it.dossier || {}).etape9_wolf_score) || {}, bi = Math.min(ui.bloc || 0, WS.length - 1), B = WS[bi], pr = ws[B.id] || [];
  return `<div class="lv-split"><div class="lv-tabs"><h1 class="lv-anton">WOLF SCORE</h1><p class="lv-sub">On le remplit ensemble, bloc par bloc.</p>
    ${sc.blocs.map((b, i) => `<button class="lv-tab ${i === bi ? 'on' : ''}" data-lv="bloc" data-i="${i}"><span class="lv-row"><b class="grow">${esc(b.nom)}</b><b>${fr(b.got, 1)} / ${b.max}</b></span><span class="lv-bar"><i style="width:${(b.got / b.max * 100).toFixed(0)}%"></i></span></button>`).join('')}</div>
    <div class="lv-panel grow"><div class="lv-row"><h2 class="lv-anton">${esc(B.nom.toUpperCase())}</h2><span class="lv-sub big">${fr(sc.blocs[bi].got, 1)} / ${sc.blocs[bi].max}</span></div>
      <div class="lv-wsh"><span class="grow">CRITÈRE · CE QU'ON A VU</span><span>TA NOTE (« ? » = pas de preuve, moitié des points)</span></div>
      ${B.lines.map(([c, pts], i) => { const k = B.id + ':' + i, v = L.score[k], p = pr[i] || {};
        return `<div class="lv-wsl"><div class="grow"><b>${esc(c)} · /${pts}</b><span class="lv-sub">${esc(p.preuve || '—')}</span></div><div class="lv-pills">${[...Array(pts + 1).keys(), 'q'].map(x => `<button class="${v === x ? (x === 'q' ? 'q' : 'on') : ''}" data-lv="score" data-k="${k}" data-v="${x}">${x === 'q' ? '?' : x}</button>`).join('')}</div></div>`; }).join('')}</div>
    <div class="lv-side"><div class="lv-panel center">${wolf('score', 'lv-mid')}<div class="lv-kicker gold">NOTE EN DIRECT</div><div class="lv-anton lv-score">${fr(sc.tot, 1)}</div><div class="lv-sub big">sur 100</div><div class="lv-bar thick"><i style="width:${sc.tot.toFixed(0)}%"></i></div><div class="lv-sub">${sc.done} critères notés sur ${sc.n}</div></div>
      <div class="lv-panel"><div class="lv-kicker gold">LE CHAT NOTE AUSSI</div><p class="lv-sub">Tapez votre note sur 10 dans le chat. Tu reportes la moyenne.</p><input class="lv-bigin" data-lvl="chatNote" inputmode="decimal" value="${isNum(L.chatNote) ? fr(L.chatNote, 1) : ''}" placeholder="ex. 6,4" aria-label="Note moyenne du chat sur 10"></div></div></div>`;
}
function verdictHtml(it, tv){
  const L = it.live, d = it.dossier || {}, sc = scoreOf(it), g = d.verdict_chatgpt || {}, gv = VERDICTS[g.verdict], r = L.res || valoResult(it, tv), lv = VERDICTS[L.verdict];
  const cur = r ? ccySym(r.ccy) : '';
  return `<div class="lv-inl" style="margin-bottom:18px">${logo(it, 80)}<div><div class="lv-sub big">${esc(it.nom)}</div><h1 class="lv-huge">LE VERDICT</h1></div></div>
  <div class="lv-g4 tall">
    <div class="lv-panel"><div class="lv-kicker">LE CHAT · À L'INSTINCT (ÉTAPE 1)</div><h2 class="lv-anton ${isNum(L.vote1) && L.vote1 >= 50 ? 'pos' : 'neg'}">${isNum(L.vote1) ? (L.vote1 >= 50 ? 'OPPORTUNITÉ' : 'PIÈGE') : '—'}</h2><p class="big">${isNum(L.vote1) ? Math.max(L.vote1, 100 - L.vote1) + ' % des votes' : ''}</p><p class="lv-sub">Avant de rien savoir.</p></div>
    <div class="lv-panel"><div class="lv-kicker">LE CHAT · APRÈS L'ANALYSE</div><h2 class="lv-anton lv-xl">${isNum(L.chatNote) ? fr(L.chatNote, 1) : '—'}<small> / 10</small></h2><p class="big">Prix pessimiste : ${r ? fr(r.pp, r.pp < 20 ? 2 : 0) + ' ' + cur : '—'}</p></div>
    <div class="lv-panel gold-b"><div class="lv-inl">${wolf(L.verdict || 'a_surveiller', 'lv-mid')}<div><div class="lv-kicker gold">LE LOUP</div><h2 class="lv-anton" style="color:${lv ? lv[1] : '#F2C43D'}">${lv ? esc(lv[0].toUpperCase()) : 'À TOI DE TRANCHER'}</h2></div></div>
      <div class="lv-row">${Object.entries(VERDICTS).map(([k, v]) => `<button class="lv-seg ${L.verdict === k ? 'on' : ''}" data-lv="verdict" data-k="${k}">${esc(v[0])}</button>`).join('')}</div>
      <div class="lv-row"><div class="lv-tile"><span>Wolf Score</span><b>${fr(sc.tot, 1)} / 100</b></div><div class="lv-tile"><span>Prix juste</span><b>${r ? '≈ ' + fr(r.pr, r.pr < 20 ? 2 : 0) + ' ' + cur : '—'}</b></div></div><p class="lv-sub">Mon avis, pas un conseil en investissement.</p></div>
    <div class="lv-panel">${ui.showGptLive ? `<div class="lv-kicker">CHATGPT · CACHÉ JUSQU'ICI</div>${wolf(gv ? g.verdict : 'chatgpt', 'lv-mid')}<h2 class="lv-anton" style="color:${gv ? gv[1] : '#E9EBEE'}">${gv ? esc(gv[0].toUpperCase()) : '—'}</h2><p class="big">${isNum(gptScore(it)) ? fr(gptScore(it), 0) + ' / 100' : ''}${g.prix_juste_ordre_de_grandeur ? ' · ' + esc(g.prix_juste_ordre_de_grandeur) : ''}</p><p>${esc(g.en_une_phrase || '')}</p>${lv && gv ? `<span class="lv-pill ${L.verdict === g.verdict ? 'ok' : 'ko'}">${L.verdict === g.verdict ? "D'accord avec le loup" : "Pas d'accord avec le loup"}</span>` : ''}`
      : `<div class="lv-kicker">CHATGPT</div><div class="lv-hidden tall">?</div><button class="lv-btn gold wide" data-lv="gpt-live" ${d.verdict_chatgpt ? '' : 'disabled'}>Révéler le verdict de ChatGPT</button>`}</div></div>
  ${saisonRankHtml(it)}`;
}
function saisonRankHtml(it){
  const s = saisonOf(it); if (!s) return '';
  const es = entreprisesOf(s).map(e => ({ e, t: scoreOf(e) })).sort((a, b) => b.t.tot - a.t.tot);
  return `<div class="lv-panel lv-row"><span class="lv-anton">CLASSEMENT DE LA SAISON</span><span class="lv-grow"></span>${es.map((x, i) => `<b class="${x.e.id === it.id ? 'gold' : ''}">${i + 1}. ${esc(x.e.nom.toUpperCase())} ${x.t.done ? fr(x.t.tot, 0) : '?'}</b>`).join('<span class="lv-sdim">·</span>')}</div>`;
}
function matchHtml(){
  const s = D.items[ui.saison]; if (!s) return '';
  const es = entreprisesOf(s).map(e => ({ e, t: scoreOf(e) })).filter(x => x.t.done);
  const best = Math.max(...es.map(x => x.t.tot));
  return `<div class="lv-shead"><span class="lv-sbrand">LE LOUP À CONTRE-COURANT</span><span class="lv-sdim">${esc(s.niche)}</span></div>
  ${title('LE MATCH FINAL', es.length + ' entreprises, une seule gagnante')}
  <div class="lv-g4 tall">${es.map(({ e, t }) => { const win = t.tot === best, v = VERDICTS[e.live.verdict], r = e.live.res;
    return `<div class="lv-panel ${win ? 'gold-b' : ''} lv-mcard">${win ? '<svg class="lv-crown" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 36 L10 6 L24 22 L32 2 L40 22 L54 6 L60 36 Z" fill="#F2C43D" stroke="#101216" stroke-width="2"/></svg>' : ''}
      <div class="lv-inl">${logo(e, 54)}<b class="lv-anton">${esc(e.nom.toUpperCase())}</b></div>
      ${t.blocs.map(b => `<div class="lv-bl"><span class="lv-row"><span class="lv-sub grow">${esc(b.nom)}</span><b>${fr(b.got, 1)} / ${b.max}</b></span><span class="lv-bar"><i style="width:${(b.got / b.max * 100).toFixed(0)}%;${win ? 'background:#F2C43D' : ''}"></i></span></div>`).join('')}
      ${wolf(win ? 'match' : (e.live.verdict || 'a_surveiller'), 'lv-mid lv-center')}
      <div class="lv-row"><div><span class="lv-sub">Wolf Score</span><div class="lv-anton lv-l ${win ? 'gold' : ''}">${fr(t.tot, 0)} / 100</div></div><span class="lv-grow"></span><div style="text-align:right"><span class="lv-sub">Potentiel</span><div class="lv-anton lv-l ${r && r.pr >= r.cours ? 'pos' : 'neg'}">${r && isNum(r.cours) ? sgn((r.pr / r.cours - 1) * 100) : '—'}</div></div></div>
      <div class="lv-row lv-sub"><span>Chat : ${isNum(e.live.chatNote) ? fr(e.live.chatNote, 1) : '—'}</span><span class="lv-grow"></span><span>${v ? esc(v[0]) : ''}</span></div></div>`; }).join('')}</div>
  <div class="lv-sfoot"><button class="lv-btn sm" data-lv="live-close">✕ Quitter</button><span class="lv-grow"></span>
    ${s.winner ? `<span class="lv-sub">👑 Couronnée le ${esc(s.winner.date)} au cours de ${fr(s.winner.cours, 2)}</span>` : `<button class="lv-btn gold" data-lv="crown">👑 Couronner la gagnante et la suivre 6 mois</button>`}</div>`;
}

/* ---------- prompteur (fenêtre à part, jamais à l'écran partagé) ---------- */
let prompteurWin = null;
function openPrompteur(){
  prompteurWin = window.open('', 'wolfLivePrompteur', 'width=520,height=760');
  if (!prompteurWin){ toast('Fenêtre bloquée par le navigateur : autorise les fenêtres pour ce site.'); return; }
  prompteurWin.document.title = 'Prompteur du live'; updatePrompteur();
}
function updatePrompteur(){
  if (!prompteurWin || prompteurWin.closed) return;
  const it = D.items[ui.item]; const notes = ((it && it.dossier && it.dossier.a_dire) || []);
  const nextId = (STEPS[stepIdx(ui.step) + 1] || [null])[0];
  const cur = notes.filter(x => sid(x.etape) === ui.step), nxt = notes.filter(x => nextId != null && sid(x.etape) === nextId);
  prompteurWin.document.body.innerHTML = `<style>body{background:#101216;color:#E9EBEE;font:22px/1.5 'Plus Jakarta Sans',system-ui,sans-serif;padding:24px}h1{font-size:18px;color:#D9A441;letter-spacing:.06em}li{margin:10px 0}.n{color:#8B93A0;font-size:17px}</style>
    <h1>ÉTAPE ${stepIdx(ui.step) + 1} ·${esc((STEPS.find(s => s[0] === ui.step) || [0, ''])[1]).toUpperCase()}</h1><ul>${cur.map(x => `<li>${esc(x.note)}</li>`).join('') || '<li class="n">Pas de note pour cette étape.</li>'}</ul>
    <h1 class="n">ENSUITE</h1><ul class="n">${nxt.map(x => `<li>${esc(x.note)}</li>`).join('') || '<li>—</li>'}</ul>`;
}
const toSec = t => { const m = String(t || '').trim().match(/^(?:(\d+):)?(\d+):(\d{1,2})$|^(\d+):(\d{1,2})$|^(\d+)$/); if (!m) return 0; if (m[6]) return +m[6]; if (m[4]) return +m[4] * 60 + +m[5]; return (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3]; };
async function uploadImage(file){
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Format non pris en charge (' + (file.type || 'inconnu') + ') : png, jpg, webp ou gif.');
  const r = await fetch('/api/atelier/media', { method: 'POST', headers: { 'Content-Type': file.type, 'X-Wolf-IA': '1' }, body: file });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || 'image refusée'); return j.file;
}
async function addFilesTo(it, files){
  let n = 0; for (const f of files){ try { const name = await uploadImage(f); it.images = it.images || []; it.images.push({ id: uid('i'), f: name, quoi: (f.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/^image$/i, ''), etape: 'metier', credit: '', page: '' }); n++; } catch(e){ toast('⚠ ' + e.message); } }
  if (n){ markDirty(); render(); toast('✓ ' + n + ' image(s) rangée(s) sur ton ordinateur'); }
}
function pickImages(it){ const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp,image/gif'; inp.multiple = true; inp.onchange = () => addFilesTo(it, [...inp.files]); inp.click(); }
async function addImageUrl(it, url){
  if (!/^https?:\/\//i.test(url)){ toast('Colle une adresse complète qui commence par https://'); return; }
  toast('Téléchargement de l’image…');
  try { const r = await fetch('/api/atelier/fetch', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body: JSON.stringify({ url }) }); const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'image refusée par le site');
    it.images = it.images || []; it.images.push({ id: uid('i'), f: j.file, quoi: '', etape: 'metier', credit: (url.match(/^https?:\/\/(?:www\.)?([^/]+)/) || [])[1] || '', page: url }); markDirty(); render(); toast('✓ Image rangée sur ton ordinateur');
  } catch(e){ toast('⚠ ' + e.message + ' : enregistre-la sur ton PC puis « Ajouter des images ».'); }
}
document.addEventListener('paste', e => {
  if (ui.view !== 'prep' || ui.liveOpen || !serverOk) return; const page = $(PAGE_ID); if (!page || page.offsetParent === null) return;
  const t = e.target; if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
  const files = [...((e.clipboardData || {}).items || [])].filter(x => x.kind === 'file' && /^image\//.test(x.type)).map(x => x.getAsFile()).filter(Boolean);
  if (files.length){ e.preventDefault(); const it = D.items[ui.item]; if (it) addFilesTo(it, files); }
});
function playExtrait(x){
  let u = String(x.url || '').trim(); if (!/^https?:\/\//.test(u)){ toast('Lien de l’extrait invalide.'); return; }
  const s = toSec(x.from); if (s && /youtu\.?be/.test(u)) u += (u.includes('?') ? '&' : '?') + 't=' + s;
  window.open(u, '_blank', 'noopener');
}

/* ======================= ÉVÉNEMENTS ======================= */
async function tvSearch(q){ const r = await fetch('/api/tv/search?all=1&q=' + encodeURIComponent(q.trim().slice(0, 50)), { cache: 'no-store' }); const j = await r.json(); return j.ok ? (j.results || []).slice(0, 8) : []; }
let suggs = [];
document.addEventListener('input', async e => {
  const t = e.target;
  if (t.id === 'lvSearch'){ const q = t.value; const box = $('lvSugg'); if (q.trim().length < 2){ box.innerHTML = ''; return; }
    try { suggs = await tvSearch(q); } catch(err){ suggs = []; }
    if (t.value !== q) return;
    box.innerHTML = suggs.length ? suggs.map((r, i) => `<button data-lv="pick" data-i="${i}">${r.logoid ? `<img src="https://s3-symbol-logo.tradingview.com/${esc(r.logoid)}--big.svg" alt="">` : '<i></i>'}<b>${esc(r.name)}</b><span>${esc(r.symbol)}</span></button>`).join('') : '<p class="lv-sub">Aucun résultat (serveur local ?).</p>';
  }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#' + PAGE_ID + ', #lvStage')) return;
  if (t.dataset.lvin){ const k = t.dataset.lvin;
    if (k === 'niche'){ const s = D.items[ui.saison]; if (s){ s.niche = t.value.trim() || s.niche; markDirty(); } return; }
    if (k === 'industrie'){ const s = D.items[ui.saison]; if (s){ s.industrie = t.value.trim(); markDirty(); } return; }
    const it = D.items[ui.item]; if (!it) return;
    if (k === 'nom') it.nom = t.value.trim() || it.nom;
    else if (k === 'sym'){ it.sym = t.value.trim().toUpperCase(); delete TV[it.sym]; }
    else { it.prep[k] = num(t.value); }
    markDirty(); render(); return; }
  if (t.dataset.lvimg){ const it = D.items[ui.item]; const x = it && (it.images || []).find(z => z.id === t.dataset.id); if (!x) return; x[t.dataset.lvimg] = t.dataset.lvimg === 'etape' ? sid(t.value) : t.value.trim(); markDirty(); return; }
  if (t.dataset.lvx){ const it = D.items[ui.item]; const x = it && (it.extraits || []).find(z => z.id === t.dataset.id); if (!x) return; x[t.dataset.lvx] = t.dataset.lvx === 'step' ? (num(t.value) || 1) : t.value.trim(); markDirty(); return; }
  if (t.dataset.lvl){ const it = D.items[ui.item]; if (!it) return; let v = num(t.value); if (t.dataset.lvl === 'vote1' && isNum(v)) v = Math.max(0, Math.min(100, Math.round(v))); if (t.dataset.lvl === 'chatNote' && isNum(v)) v = Math.max(0, Math.min(10, v)); it.live[t.dataset.lvl] = v; markDirty(); renderStage(); }
});
document.addEventListener('keydown', e => {
  if (!ui.liveOpen) return; const tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) { if (e.key === 'Enter') tg.blur(); return; }
  if (ui.lb){ if (e.key === 'Escape'){ ui.lb = null; renderStage(); } else if (/Arrow(Right|Left)|Page(Down|Up)/.test(e.key)){ e.preventDefault(); ui.lb.i += /Right|Down/.test(e.key) ? 1 : -1; renderStage(); } return; }
  if (e.key === 'Escape'){ if ($('lvModal')) closeModal(); else closeLive(); }
  else if (!ui.match && (e.key === 'ArrowRight' || e.key === 'PageDown')){ e.preventDefault(); go(1); }
  else if (!ui.match && (e.key === 'ArrowLeft' || e.key === 'PageUp')){ e.preventDefault(); go(-1); }
});
function go(d){ const k = Math.max(0, Math.min(STEPS.length - 1, stepIdx(ui.step) + d)), n = STEPS[k][0]; if (n !== ui.step){ ui.step = n; ui.showGptLive = false; ui.lb = null; renderStage(); } }
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-lv]'); if (!b) return;
  const a = b.dataset.lv, it = D && D.items[ui.item];
  if (a === 'modal-close'){ closeModal(); return; }
  if (!D) return;
  switch (a){
    case 'home': ui.view = 'home'; render(); break;
    case 'radar': loadRadar(true); break;
    case 'radar-open': ui.radarOpen = ui.radarOpen === b.dataset.ind ? null : b.dataset.ind; render(); break;
    case 'new-saison': case 'saison-from': { const id = uid('s'); D.items[id] = { id, kind: 'saison', niche: a === 'saison-from' ? 'Niche à définir (' + b.dataset.ind + ')' : 'Nouvelle saison', industrie: b.dataset.ind || '', createdAt: new Date().toISOString(), order: [], dossier: null };
      ui.saison = id; ui.view = 'saison'; markDirty(); render(); break; }
    case 'open-saison': ui.saison = b.dataset.id; ui.view = 'saison'; render(); break;
    case 'open-prep': ui.item = b.dataset.id; ui.view = 'prep'; ui.showGpt = false; render(); break;
    case 'go-live': openLive(b.dataset.id, sid(b.dataset.step) || 1); break;
    case 'lb-open': ui.lb = { i: num(b.dataset.i) || 0 }; renderStage(); break;
    case 'lb-close': ui.lb = null; renderStage(); break;
    case 'img-add': pickImages(it); break;
    case 'img-url': { const inp = $('lvImgUrl'); if (inp && inp.value.trim()) addImageUrl(it, inp.value.trim()); break; }
    case 'img-del': { const x = (it.images || []).find(z => z.id === b.dataset.id); if (!x) break; (it.imagesTrash = it.imagesTrash || []).push(Object.assign({ at: new Date().toISOString() }, x)); it.images = it.images.filter(z => z !== x); ui.imgUndo = x.id; markDirty(); render(); break; }
    case 'img-undo': { const t = (it.imagesTrash || []).pop(); if (t){ delete t.at; it.images.push(t); } ui.imgUndo = null; markDirty(); render(); break; }
    case 'import-file': { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain'; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const ta = $('lvImportTa'); if (ta) ta.value = await f.text(); }; inp.click(); break; }
    case 'move': { const s = D.items[ui.saison]; const i = s.order.indexOf(b.dataset.id), j = i + num(b.dataset.d); if (i < 0 || j < 0 || j >= s.order.length) break; [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; markDirty(); render(); break; }
    case 'trash': { const x = D.items[b.dataset.id]; if (!x) break; if (b.dataset.confirm !== '1'){ b.dataset.confirm = '1'; b.textContent = '⚠ Confirmer ?'; break; }
      if (x.kind === 'saison') entreprisesOf(x).forEach(en => trashItem(en.id)); trashItem(x.id); ui.view = x.kind === 'saison' ? 'home' : 'saison'; render(); toast('Mis à la corbeille. « ↶ Annuler la suppression » sur l’accueil.'); break; }
    case 'undo': restoreLast(); render(); break;
    case 'add-cand': { const s = D.items[ui.saison], c = s.dossier.candidates[num(b.dataset.i)]; const e2 = newEntreprise(s.id, c.nom, c.symbole_tradingview);
      tvData(e2.sym).then(tv => { if (tv && tv.snap && tv.snap.logoid){ e2.logoid = tv.snap.logoid; markDirty(); render(); } }); markDirty(); render(); break; }
    case 'pick': { const r = suggs[num(b.dataset.i)]; if (!r) break; newEntreprise(ui.saison, r.name, r.symbol, r.logoid); markDirty(); render(); break; }
    case 'copy-saison': copyText(await promptSaison(D.items[ui.saison])); break;
    case 'copy-live': copyText(await promptLive(it)); break;
    case 'import': importModal(); break;
    case 'do-import': doImport(); break;
    case 'gpt': ui.showGpt = !ui.showGpt; render(); break;
    case 'prompteur': openPrompteur(); break;
    case 'ext-add': it.extraits = it.extraits || []; it.extraits.push({ id: uid('x'), step: 1, quoi: 'Extrait', ou: '', url: '', from: '', to: '' }); markDirty(); render(); break;
    case 'ext-del': it.extraits = it.extraits.filter(x => x.id !== b.dataset.id); markDirty(); render(); break;
    case 'play': { const x = (it.extraits || []).find(z => z.id === b.dataset.id); if (x) playExtrait(x); break; }
    // ----- mode live -----
    case 'live-close': closeLive(); break;
    case 'next': go(1); break;
    case 'prev': go(-1); break;
    case 'step': ui.step = sid(b.dataset.step); ui.showGptLive = false; ui.lb = null; renderStage(); break;
    case 'range': ui.range = num(b.dataset.y); renderStage(); break;
    case 'trange': ui.techRange = num(b.dataset.y); renderStage(); break;
    case 'rev': it.live.rev[b.dataset.i] = !it.live.rev[b.dataset.i]; markDirty(); renderStage(); break;
    case 'piste': { const i = b.dataset.i; it.live.pistes[i] = ((it.live.pistes[i] || 0) + 1) % 3; markDirty(); renderStage(); break; }
    case 'fausse': it.live.fausses[b.dataset.i] = !it.live.fausses[b.dataset.i]; markDirty(); renderStage(); break;
    case 'scope': it.live.scope = b.dataset.k; markDirty(); renderStage(); break;
    case 'fosse': it.live.fosse[b.dataset.k] = !it.live.fosse[b.dataset.k]; markDirty(); renderStage(); break;
    case 'vtype': { const T = TYPES_VALO[b.dataset.k]; it.live.valo = Object.assign({}, it.live.valo || {}, { type: b.dataset.k, mp: T.mp, mr: T.mr }); markDirty(); renderStage(); break; }
    case 'mult': { const def = valoDefaults(it); const V = it.live.valo = Object.assign({ type: def.type, mp: def.mp, mr: def.mr }, it.live.valo || {}); V[b.dataset.k] = Math.max(0.1, Math.round((V[b.dataset.k] + parseFloat(b.dataset.d)) * 10) / 10); markDirty(); renderStage(); break; }
    case 'cata': it.live.cata[b.dataset.i] = !it.live.cata[b.dataset.i]; markDirty(); renderStage(); break;
    case 'risque': it.live.risque = num(b.dataset.i); markDirty(); renderStage(); break;
    case 'tech': it.live.tech = it.live.tech || {}; it.live.tech[b.dataset.k] = !it.live.tech[b.dataset.k]; markDirty(); renderStage(); break;
    case 'signal': it.live.signal = b.dataset.k; markDirty(); renderStage(); break;
    case 'bloc': ui.bloc = num(b.dataset.i); renderStage(); break;
    case 'score': { const v = b.dataset.v === 'q' ? 'q' : num(b.dataset.v); if (it.live.score[b.dataset.k] === v) delete it.live.score[b.dataset.k]; else it.live.score[b.dataset.k] = v; markDirty(); renderStage(); break; }
    case 'verdict': it.live.verdict = b.dataset.k; markDirty(); renderStage(); break;
    case 'gpt-live': ui.showGptLive = true; renderStage(); break;
    case 'match': openMatch(); break;
    case 'crown': { const s = D.items[ui.saison]; const es = entreprisesOf(s).filter(x => scoreOf(x).done).sort((p, q) => scoreOf(q).tot - scoreOf(p).tot); const w = es[0]; if (!w) break;
      const tv = await tvData(w.sym); const c = coursOf(tv); if (!isNum(c)){ toast('Cours TradingView indisponible : réessaie dans un instant.'); break; }
      s.winner = { id: w.id, date: todayIso(), cours: c }; markDirty(); renderStage(); toast('👑 ' + w.nom + ' couronnée : suivie dans « J’avais raison ? ».'); break; }
  }
});
function importModal(){
  const it = ui.view === 'prep' ? D.items[ui.item] : null, s = ui.view === 'saison' ? D.items[ui.saison] : null;
  const cible = it ? 'l’entreprise « ' + it.nom + ' »' : s ? 'la saison « ' + s.niche + ' » (ou une nouvelle entreprise de cette saison)' : 'une nouvelle saison';
  modal('Importer un dossier ChatGPT', `<p class="lv-sub">Colle ici la réponse de ChatGPT (le bloc JSON). Il sera rangé dans ${esc(cible)}. Rien n'est remplacé sans être gardé : l'ancien dossier reste dans l'historique.</p>
    <div class="lv-row"><button class="lv-btn sm" data-lv="import-file">📂 Choisir un fichier .json (dossier complété par Claude)</button></div>
    <textarea id="lvImportTa" class="lv-ta" placeholder='{ "contrat": "wolf-live/1", … }'></textarea><div id="lvImportMsg"></div>
    <div class="lv-row"><span class="lv-grow"></span><button class="lv-btn" data-lv="modal-close">Annuler</button><button class="lv-btn gold" data-lv="do-import" ${serverOk ? '' : 'disabled'}>Importer</button></div>`);
  setTimeout(() => { const ta = $('lvImportTa'); if (ta) ta.focus(); }, 30);
}
function doImport(){
  const msg = $('lvImportMsg');
  try {
    const d = parseDossier(($('lvImportTa') || {}).value);
    const target = ui.view === 'prep' ? D.items[ui.item] : ui.view === 'saison' && d.type === 'saison' ? D.items[ui.saison] : null;
    if (d.type === 'saison' && ui.view === 'prep') throw new Error('C’est un dossier de SAISON : importe-le depuis la page de la saison.');
    const res = importInto(d, target);
    const w = checkDossier(d); closeModal();
    if (res.kind === 'saison'){ ui.saison = res.id; ui.view = 'saison'; } else { ui.item = res.id; ui.view = 'prep'; }
    render(); toast(d.type === 'images' ? '✓ ' + (res._lastImport || 0) + ' image(s) ajoutée(s)' : w.length ? 'Dossier importé : ' + w.length + ' point(s) à vérifier.' : 'Dossier importé, rien à signaler.');
  } catch(err){ if (msg) msg.innerHTML = `<p class="lv-err">⚠ ${esc(err.message)}</p>`; }
}

async function onShow(){ if (!loaded){ loaded = true; await load(); } shell(); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-page]'); if (b && b.dataset.page === PAGE_ID) setTimeout(onShow, 0); });
window.LIVE_UI = { onShow, _parse: parseDossier, _check: checkDossier, _num: num, _score: scoreOf, _valo: valoResult, _WS: WS };
})();
