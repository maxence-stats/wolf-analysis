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
const sid = v => ['metier', 'produits', 'process', 'acquisitions', 'management', 'solidite', 'histo', 'chaine', 'secteur', 'branches'].includes(v) ? v : num(v);
const stepIdx = id => STEPS.findIndex(s => s[0] === id);
const mediaUrl = f => '/api/atelier/media?f=' + encodeURIComponent(f);
const LOUP = { loupe: 'data/live/loup_loupe.png', reflexion: 'data/live/loup_reflexion.png', fusee: 'data/live/loup_fusee.png', triste: 'data/live/loup_triste.png' };
// Loups du live (2026-11-22) : un loup par écran, générés par l'utilisateur avec ChatGPT (prompts : docs/prompts-loups-live.md)
// et rangés par Claude dans data/live/loups/<rôle>.png. Tant qu'un fichier manque, le loup de repli (4 loups des fiches thèse) s'affiche.
const LOUP_SLOTS = { accueil: 'loupe', pari: 'loupe', metier: 'loupe', produits: 'loupe', process: 'loupe', acquisitions: 'reflexion', management: 'loupe', solidite: 'loupe', histo: 'reflexion', devine: 'reflexion', pourquoi: 'reflexion', fosse: 'loupe', valo: 'fusee', catalyseur: 'fusee',
  risque: 'triste', technique: 'loupe', score: 'loupe', opportunite: 'fusee', a_surveiller: 'reflexion', piege: 'triste', chatgpt: 'reflexion', match: 'fusee' };
const wolf = (slot, cls, alt) => `<img src="data/live/loups/${slot}.png" onerror="this.onerror=null;this.src='${LOUP[LOUP_SLOTS[slot] || 'loupe']}'" alt="${esc(alt || 'Le loup')}"${cls ? ` class="${cls}"` : ''}>`;
const VERDICTS = { opportunite: ['Opportunité', '#4FD1A5', 'fusee'], a_surveiller: ['À surveiller', '#F2C43D', 'reflexion'], piege: ['Piège', '#E5636B', 'triste'] };
// L'écran « Ce qu'elle fait » (id 'metier', 2026-11-22) se glisse après le pari d'entrée : on vote à l'instinct, PUIS on découvre
// le métier en images. Les autres étapes gardent leur numéro (le prompt ChatGPT s'y réfère : a_dire, extraits).
const STEPS = [
  ['branches', 'Le grand secteur'], ['secteur', 'Le secteur'], ['chaine', 'La chaîne de valeur'], [1, 'En un coup d’œil'], ['metier', "Ce qu'elle fait"], ['produits', "Ce qu'elle vend"], ['process', "Comment c'est fabriqué"], ['acquisitions', 'Ses acquisitions'], ['management', 'Qui la dirige, qui la possède'], ['solidite', 'Rentable et solide ?'], ['histo', 'Ses chiffres dans le temps'], [3, "Pourquoi c'est bas ?"], [4, 'Le fossé'], [5, 'Combien elle vaut, en gros'],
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
// Grands secteurs FIXES (validés par l'utilisateur le 2026-11-22) : écran « Le grand secteur » du live. Ils passent avant le
// « secteur_parent » proposé par ChatGPT. « cle » = mots qui rangent l'industrie / la niche de la saison dans la branche.
const GRANDS_SECTEURS = [
  { nom: 'Chimie', cle: /chimi|chemical|engrais|fertili|potass|phosphat|azot|gaz industriel|peinture|revetement|coating|arome|parfum|lithium|petrochim/,
    branches: [
      { branche: 'Chimie de base (pétrochimie)', ce_qu_elle_fait: 'Grands volumes à partir du pétrole et du gaz : éthylène, plastiques de base, soude.', exemples_entreprises: ['BASF', 'Dow', 'LyondellBasell'], cle: /petrochim|chimie de base|commodit|diversifi|ethylene|plastique|polyethyl/ },
      { branche: 'Chimie de spécialités', ce_qu_elle_fait: 'Petites quantités à forte valeur : additifs, adhésifs, polymères techniques.', exemples_entreprises: ['Arkema', 'Croda', 'Evonik'], cle: /specialit|additif|adhesi|polymere/ },
      { branche: 'Gaz industriels', ce_qu_elle_fait: 'Oxygène, azote, hydrogène livrés aux usines et aux hôpitaux.', exemples_entreprises: ['Air Liquide', 'Linde'], cle: /gaz industriel|industrial gas|hydrogene|oxygene/ },
      { branche: 'Chimie agricole', ce_qu_elle_fait: 'Engrais (azote, potasse, phosphates) et produits phytosanitaires.', exemples_entreprises: ['Nutrien', 'Yara', 'Mosaic', 'Corteva'], cle: /agricol|engrais|fertili|potass|phosphat|azot|phyto|pesticid|culture/ },
      { branche: 'Peintures et revêtements', ce_qu_elle_fait: "Peintures pour le bâtiment, l'automobile et l'industrie.", exemples_entreprises: ['Sherwin-Williams', 'Akzo Nobel', 'PPG'], cle: /peinture|revetement|coating|paint/ },
      { branche: 'Arômes, parfums, ingrédients', ce_qu_elle_fait: 'Goûts, odeurs et ingrédients pour l’alimentation et la cosmétique.', exemples_entreprises: ['Givaudan', 'Symrise', 'DSM-Firmenich'], cle: /arome|parfum|ingredient|flavor|fragrance/ },
      { branche: 'Chimie minérale et métaux de batterie', ce_qu_elle_fait: 'Lithium, brome, sel, carbonates.', exemples_entreprises: ['Albemarle', 'SQM', 'Solvay'], cle: /lithium|brome|mineral|batterie|carbonate|sel\b/ }
    ] }
];
const RAISONS = { prix_matiere_premiere: 'Prix de la matière première', demande_chine: 'La Chine achète moins', resultats_rates: 'Résultats ratés', dette: 'Trop de dette', politique: 'Peur politique', acquisition: 'Grosse acquisition', secteur_oublie: 'Le secteur est oublié', probleme_production: 'Problème de production', taux: "Taux d'intérêt", concurrence: 'Concurrence', autre: 'Autre raison' };
const FOSSES = { marque: 'Marque', couts_bas: 'Coûts plus bas', brevets: 'Brevets', reseau: 'Effet réseau', couts_de_changement: 'Coûts de changement', actifs_uniques: 'Actifs uniques', reglementation: 'Réglementation', aucun: 'Aucun fossé' };
const TYPES_VALO = {
  cash_regulier: { nom: 'Génère du cash régulier', meth: 'FCF par action × multiple', base: 'FCF par action', dette: false, mp: 10, mr: 14 },
  investit_enormement: { nom: 'Investit énormément', meth: 'EBITDA moyen 5 ans × EV/EBITDA − dette', base: 'EBITDA moyen 5 ans par action', dette: true, mp: 4, mr: 6 },
  // Cyclique (2026-11-22, méthode de l'utilisateur) : FCF normalisé 7 ans ajusté au CA actuel, calculé sur TradingView
  // (VALO_MULTIPLES.cyclicFcf7, le même moteur que l'onglet Valorisation) ; dette nette TradingView déduite.
  cyclique: { nom: 'Cyclique', meth: 'FCF normalisé 10 ans × multiple', base: 'FCF normalisé 10 ans par action', dette: false, mp: 8, mr: 12, auto: true },
  financiere: { nom: 'Banque, assurance, foncière', meth: 'Actif net par action × P/B', base: 'Actif net par action', dette: false, mp: 0.6, mr: 1 },
  // Trésorerie bitcoin (2026-12-05, Strategy) : NAV nette par action = (BTC × prix du BTC du moment + trésorerie − dette −
  // préférentielles) ÷ actions de base, calculée par le tableau de bord (js/tableau-de-bord.js, TDB.navNow) ; multiple = P/NAV.
  tresorerie_btc: { nom: 'Trésorerie bitcoin', meth: 'NAV nette par action × P/NAV', base: 'NAV nette par action', dette: false, mp: 0.9, mr: 1.15, auto: true, nav: true }
};
const navCache = {};
function navOf(it){
  const c = navCache[it.sym]; if (c && Date.now() - c.t < 60000) return c.r;
  if (!c || !c.loading){ navCache[it.sym] = Object.assign({}, c || {}, { loading: true, t: (c && c.t) || 0 });
    Promise.resolve(window.TDB && window.TDB.navNow ? window.TDB.navNow(it.sym) : null).then(r => { navCache[it.sym] = { r, t: Date.now() }; if (r && typeof renderStage === 'function' && ui.liveOpen) renderStage(); else if (r && typeof render === 'function') render(); }).catch(() => { navCache[it.sym] = { r: null, t: Date.now() }; }); }
  return c ? c.r : null;
}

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
/* ======================= CAPITALISATION EN EUROS (2026-11-23, demande de l'utilisateur) =======================
   Toutes les entreprises du live (saison, candidates, puces des écrans d'ouverture, pari d'entrée, radar) affichent leur
   capitalisation boursière CONVERTIE EN EUROS pour comparer des chiffres concrets. Source : scanner public TradingView,
   `market_cap_basic` avec `price_conversion: {to_currency: 'eur'}` (TradingView fait la conversion au cours du jour).
   Cache simple (localStorage wolfLiveCaps, 12 h) : ce n'est pas une donnée de l'utilisateur, rien à sauvegarder. */
let CAPS = {}; try { CAPS = JSON.parse(localStorage.getItem('wolfLiveCaps') || '{}') || {}; } catch(e){ CAPS = {}; }
const CAP_TTL = 12 * 3600e3, capQueue = new Set(); let capBusy = false, capTimer = null;
function capOf(sym){
  sym = String(sym || '').trim(); if (!/^[A-Z0-9_]+:[A-Z0-9._\-!]+$/i.test(sym)) return null;
  const c = CAPS[sym]; if (!c || Date.now() - c.at > CAP_TTL){ capQueue.add(sym); clearTimeout(capTimer); capTimer = setTimeout(capResolve, 60); }
  return c && isNum(c.v) ? c.v : null;
}
const capFmt = v => !isNum(v) ? '' : v >= 1e12 ? fr(v / 1e12, 2) + ' Md€ ×1000' : v >= 1e11 ? fr(Math.round(v / 1e9), 0) + ' Md€' : v >= 1e9 ? fr(v / 1e9, 1) + ' Md€' : fr(Math.round(v / 1e6), 0) + ' M€';
const capTxt = sym => capFmt(capOf(sym));
async function capResolve(){
  if (capBusy || !capQueue.size) return; capBusy = true;
  const syms = [...capQueue]; capQueue.clear(); let changed = false;
  try {
    const body = { symbols: { tickers: syms }, columns: ['market_cap_basic'], price_conversion: { to_currency: 'eur' } };
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) });
    if (r.ok){ const j = await r.json(), got = new Set();
      (j.data || []).forEach(x => { got.add(x.s); CAPS[x.s] = { v: isNum(x.d[0]) ? x.d[0] : null, at: Date.now() }; changed = true; });
      syms.forEach(sy => { if (!got.has(sy)){ CAPS[sy] = { v: null, at: Date.now() }; changed = true; } }); }
  } catch(e){ /* scanner injoignable : on réessaiera au prochain affichage */ }
  capBusy = false;
  if (changed){ try { localStorage.setItem('wolfLiveCaps', JSON.stringify(CAPS)); } catch(e){}
    if (ui.liveOpen) renderStage(); else render(); }
  if (capQueue.size) setTimeout(capResolve, 60);
}
// Cours EN DIRECT (2026-11-23, demande de l'utilisateur : « les prix ont bougé, la page doit se mettre à jour ») : le premier
// affichage prend le dernier relevé gardé (rapide), puis le cours est relu sur TradingView SANS cache, et toutes les minutes tant
// qu'un écran à cours est affiché. La dernière clôture hebdo est remplacée par le cours du moment (graphiques et prix à jour).
const LIVE_STEPS = [1, 5, 8, 10];
async function tvLive(sym){
  const r = await tvData(sym); if (!r) return r;
  if (r.liveAt && Date.now() - r.liveAt < 55e3) return r;
  try { const snap = typeof tvFetchSnapshot === 'function' ? await tvFetchSnapshot(sym, false) : null; if (snap && isNum(snap.close)){ r.snap = snap; r.liveAt = Date.now(); } } catch(e){ /* TradingView muet : on garde le dernier relevé */ }
  const w = r.weekly, c = r.snap && r.snap.close;
  if (w && w.closes && w.closes.length && isNum(c)){
    const last = w.closes[w.closes.length - 1];
    if (last > 0 && c / last > 0.5 && c / last < 2){
      const today = new Date().toISOString().slice(0, 10), ld = new Date(w.dates[w.dates.length - 1] + 'T12:00:00');
      const sameWeek = (Date.now() - ld.getTime()) < 6.5 * 864e5;
      r.weekly = { dates: sameWeek ? w.dates.slice(0, -1).concat([today]) : w.dates.concat([today]), closes: (sameWeek ? w.closes.slice(0, -1) : w.closes).concat([c]), ccy: w.ccy };
    }
  }
  return r;
}
let liveTick = null;
function armLiveTick(){
  clearInterval(liveTick);
  liveTick = setInterval(async () => {
    if (!ui.liveOpen || ui.match || !LIVE_STEPS.includes(ui.step)){ return; }
    const it = D.items[ui.item]; if (!it || !it.sym) return;
    const step = ui.step, tv = await tvLive(it.sym); const spx = step === 1 ? await spxWeekly() : null;
    const st = $('lvStage'), b = st && st.querySelector('.lv-sbody');
    if (!b || ui.step !== step || !ui.liveOpen || (document.activeElement && b.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) return;
    b.innerHTML = stepHtml(it, tv, spx); fitIntro(); liveStamp(tv);
    if ((step === 5 || step === 10) && tv){ const r = valoResult(it, tv); if (r && JSON.stringify(r) !== JSON.stringify(it.live.res)){ it.live.res = r; markDirty(); } }
  }, 60e3);
}
function liveStamp(tv){
  const st = $('lvStage'), h = st && st.querySelector('.lv-shead'); if (!h) return;
  let e = h.querySelector('.lv-livestamp'); if (!e){ e = document.createElement('span'); e.className = 'lv-livestamp'; const g = h.querySelector('.lv-grow'); h.insertBefore(e, g ? g.nextSibling : null); }
  const ok = tv && tv.liveAt; e.textContent = ok ? '● cours en direct · ' + new Date(tv.liveAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '○ dernier cours connu';
  e.classList.toggle('on', !!ok);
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
  const band = opts.band && [opts.band.pp, opts.band.pr, opts.band.po].every(isNum) ? opts.band : null;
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
  if (band){ const yT = Yv(Math.max(band.po, band.pp)), yB = Yv(Math.min(band.po, band.pp)), f = yB > yT ? ((Yv(band.pr) - yT) / (yB - yT) * 100).toFixed(1) : 50;
    s += `<defs><linearGradient id="lvBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4FD1A5" stop-opacity=".32"/><stop offset="${f}%" stop-color="#F2C43D" stop-opacity=".26"/><stop offset="100%" stop-color="#E5636B" stop-opacity=".32"/></linearGradient></defs>`
      + `<rect x="${P.l}" y="${yT}" width="${W - P.l - P.r}" height="${Math.max(0, yB - yT)}" fill="url(#lvBand)"/>`; }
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
      markets: MARKETS, columns: ['name', 'description', 'industry', 'sector', 'Perf.Y', 'Perf.3M', 'close', 'price_52_week_high', 'logoid', 'exchange', 'country', 'market_cap_basic'], range: [0, 6000], price_conversion: { to_currency: 'eur' } };
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('scanner TradingView : HTTP ' + r.status);
    const j = await r.json(); const g = {};
    (j.data || []).forEach(x => { const [name, desc, ind, sec, py, p3, close, h52, logoid, exch, country, cap] = x.d; if (isNum(cap)) CAPS[x.s] = { v: cap, at: Date.now() };
      if (!ind || !isNum(py) || !isNum(close) || !isNum(h52) || h52 <= 0) return;
      if (g[ind] && g[ind].cos.some(c => c.nom === (desc || name))) return;   // même société cotée deux fois (ex. Stellantis Paris + Milan)
      (g[ind] = g[ind] || { ind, sec, cos: [] }).cos.push({ sym: (exch || x.s.split(':')[0]) + ':' + name, sx: x.s, nom: desc || name, py, p3, h52: (close / h52 - 1) * 100, logoid, country, cap }); });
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
    .replace('[LISTE]', r ? r.cos.slice(0, 40).map(c => `- ${c.nom} (${c.sym}) : ${sgn(c.py)} sur 1 an, ${sgn(c.p3)} sur 3 mois, ${sgn(c.h52)} sous son plus haut d'un an.`).join('\n') : '(liste non relevée : lance le Radar avant de copier)');
}
async function promptLive(it){ const s = saisonOf(it); return (await loadPrompts()).live.replace('[ENTREPRISE]', it.nom).replace('[SYMBOLE TRADINGVIEW]', it.sym || '?').replace('[NICHE]', (s && s.niche) || '?'); }

/* ======================= IMPORT D'UN DOSSIER CHATGPT ======================= */
function parseDossier(txt){
  let t = String(txt || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('Aucun bloc { … } trouvé dans le texte collé.');
  t = t.slice(a, b + 1).replace(/[“”]/g, '"');
  let d; try { d = JSON.parse(t); } catch(e){ throw new Error('Le bloc n’est pas un JSON valide (' + e.message + '). Redemande à ChatGPT « uniquement le bloc JSON ».'); }
  if (!d || !/^wolf-live\//.test(String(d.contrat || ''))) throw new Error('Ce n’est pas un dossier « wolf-live » (champ contrat).');
  if (!['entreprise', 'saison', 'images', 'process', 'complement', 'comprendre'].includes(d.type)) throw new Error('Type inconnu : « ' + d.type + ' » (attendu : entreprise, saison, images, process, complement ou comprendre).');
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
  if (d.type === 'process'){ if (!(d.etapes || []).length) w.push('Aucune étape dans le procédé.'); return w; }
  if (d.type === 'complement') return w;
  if (d.type === 'comprendre'){ if (!(d.ecrans || []).length) w.push('Aucun écran dans le chapitre.'); if (!(d.sources || []).length) w.push('Chapitre sans sources.'); return w; }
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
  return { type, base, dette, mp: T.auto && !T.nav ? T.mp : num(mh.bas) || T.mp, mr: T.auto && !T.nav ? T.mr : num(mh.median) || T.mr };
}
// Images : fichiers rangés par le serveur (data/mes-portefeuilles/atelier-media, jamais supprimés). `f` = nom du fichier.
// Un paquet peut donner `f` (déjà rangé par Claude) ; une adresse internet seule n'est PAS acceptée ici (lien à télécharger
// d'abord par « Ajouter une image par adresse », qui passe par /api/atelier/fetch).
function addImages(it, list){
  it.images = it.images || []; let n = 0;
  (list || []).forEach(x => { const f = x && String(x.f || x.fichier || '').replace(/^.*[?&]f=/, ''); if (!f || !/^[\w.-]+\.(png|jpe?g|webp|gif)$/i.test(f) || it.images.some(y => y.f === f)) return;
    it.images.push({ id: uid('i'), f, quoi: x.quoi || x.legende || '', etape: ['metier', 'produits', 'process', 'acquisitions', 'management'].includes(x.etape) ? x.etape : x.etape == null ? 'metier' : (num(x.etape) || 'metier'), credit: x.credit || '', page: x.page || x.source || '' }); n++; });
  return n;
}
const imgsFor = (it, step) => (it.images || []).filter(x => String(x.etape) === String(step));
// Procédé de fabrication : paquet de Claude (it.process), sinon bloc « etape_process » d'un dossier ChatGPT.
const procOf = it => { const p = it.process || (it.dossier || {}).etape_process; if (!p) return null; const etapes = Array.isArray(p) ? p : (p.etapes || []); return Object.assign({}, Array.isArray(p) ? {} : p, { etapes }); };
function importInto(d, target){
  if (d.type === 'saison'){
    const s = target && target.kind === 'saison' ? target : (() => { const id = uid('s'); const ns = { id, kind: 'saison', niche: d.secteur || 'Nouvelle saison', industrie: d.industrie_tradingview || '', createdAt: new Date().toISOString(), order: [], dossier: null }; D.items[id] = ns; return ns; })();
    s.dossier = Object.assign({}, s.dossier || {}, d); if (d.secteur) s.niche = d.secteur; if (d.industrie_tradingview && !s.industrie) s.industrie = d.industrie_tradingview; s.importedAt = new Date().toISOString();
    markDirty(); return s;
  }
  // Chapitre « Comprendre le secteur » (Claude, 2026-11-24) : rangé dans la SAISON ; l'ancien chapitre reste dans s.oldComprendre.
  if (d.type === 'comprendre'){
    const s = target && target.kind === 'saison' ? target : null; if (!s) throw new Error('Ouvre d’abord la saison avant d’importer ce chapitre.');
    if (s.comprendre) (s.oldComprendre = s.oldComprendre || []).push({ at: new Date().toISOString(), v: s.comprendre });
    s.comprendre = { titre: d.titre || 'Comprendre le secteur', branche: d.branche || '', at: new Date().toISOString(), sources: d.sources || [], ecrans: (d.ecrans || []).filter(e => e && typeof e === 'object') };
    if (d.branche && !s.branche) s.branche = d.branche;
    markDirty(); s._lastImport = s.comprendre.ecrans.length; return s;
  }
  // Paquet PROCÉDÉ (Claude, 2026-11-22) : écran « Comment c'est fabriqué » de l'entreprise ouverte (ou retrouvée par son nom).
  // L'ancien procédé est gardé dans it.oldProcess (rien n'est perdu).
  if (d.type === 'process' || d.type === 'complement'){
    let t = target && target.kind === 'entreprise' ? target : null;
    if (!t && d.entreprise){ const k = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim();
      t = Object.values(D.items).find(e => e.kind === 'entreprise' && !e.deleted && (d.sym && e.sym === d.sym || k(e.nom) === k(d.entreprise))) || null; }
    if (!t) throw new Error('Ouvre d’abord l’entreprise (mode préparation) avant d’importer ce complément.');
    // Paquet « complement » (skill prompt-live) : métiers chiffrés, produits, procédé. L'ancienne version de chaque partie est gardée dans t.old.
    const keep = (k, v) => { if (t[k]) (t.old = t.old || []).push({ at: new Date().toISOString(), k, v: t[k] }); t[k] = v; };
    // Une nouvelle version remplace les visuels de son écran : les anciens partent dans imagesTrash (gardés, comme « retirer »).
    const retire = (etape, list) => { const fs = new Set((list || []).map(x => x && x.f).filter(Boolean)); const out = (t.images || []).filter(x => String(x.etape) === etape && !fs.has(x.f));
      if (!out.length) return; t.imagesTrash = (t.imagesTrash || []).concat(out.map(x => Object.assign({ at: new Date().toISOString() }, x))); t.images = t.images.filter(x => !out.includes(x)); };
    if (d.type === 'complement'){
      const n0 = (t.images || []).length;
      if (d.metier){ keep('metierPlus', d.metier); addImages(t, (d.metier.poles || []).filter(x => x.f).map(x => ({ f: x.f, quoi: x.nom, etape: 'metier', credit: x.credit, page: x.page }))); }
      if (d.produits_a_dire) t.produitsNotes = d.produits_a_dire;
      if (d.acquisitions){ retire('acquisitions', (d.acquisitions.items || [])); keep('acquisitions', d.acquisitions);
        addImages(t, (d.acquisitions.items || []).filter(x => x.f).map(x => ({ f: x.f, quoi: x.nom, etape: 'acquisitions', credit: x.credit, page: x.page }))); }
      if (d.management){ retire('management', (d.management.dirigeants || [])); keep('management', d.management);
        addImages(t, (d.management.dirigeants || []).filter(x => x.f).map(x => ({ f: x.f, quoi: x.nom, etape: 'management', credit: x.credit, page: x.page }))); }
      if (d.ratios_historiques) keep('ratiosHist', d.ratios_historiques);
      if (d.fosse_chiffres) keep('fosseChiffres', d.fosse_chiffres);
      if (d.produits_file) keep('produitsFile', d.produits_file);
      if (Array.isArray(d.produits)){ retire('produits', d.produits); keep('produits', d.produits); addImages(t, d.produits.filter(x => x.f).map(x => ({ f: x.f, quoi: x.nom, etape: 'produits', credit: x.credit, page: x.page }))); }
      if (d.process){ retire('process', (d.process.etapes || []).concat(d.process.encart ? [d.process.encart] : [])); d = Object.assign({ type: 'process' }, d.process); } else { markDirty(); t._lastImport = (t.images || []).length - n0; return t; }
    }
    if (t.process) (t.oldProcess = t.oldProcess || []).push({ at: new Date().toISOString(), process: t.process });
    t.process = { titre: d.titre || '', sous_titre: d.sous_titre || '', etapes: (d.etapes || []).map(e => ({ titre: e.titre || '', texte: e.texte || '', f: String(e.f || '').replace(/^.*[?&]f=/, ''), credit: e.credit || '', page: e.page || '' })),
      chiffre: d.chiffre || null, encart: d.encart || null, bulle: d.bulle || '', a_dire: d.a_dire || '', sources: d.sources || [] };
    addImages(t, (d.etapes || []).filter(e => e.f).map(e => ({ f: e.f, quoi: e.titre, etape: 'process', credit: e.credit, page: e.page })));
    if (d.encart && d.encart.f) addImages(t, [{ f: d.encart.f, quoi: d.encart.titre, etape: 'process', credit: d.encart.credit, page: d.encart.page }]);
    markDirty(); t._lastImport = (d.etapes || []).length; return t;
  }
  // Paquet d'IMAGES (Claude) : ajouté à l'entreprise ouverte, rien n'est remplacé.
  if (d.type === 'images'){
    const t = target && target.kind === 'entreprise' ? target : null; if (!t) throw new Error('Ouvre d’abord l’entreprise (mode préparation) avant d’importer ses images.');
    const n = addImages(t, d.images); markDirty(); t._lastImport = n; return t;
  }
  let it = target && target.kind === 'entreprise' ? target : null;
  if (!it && d.meta){
    const k = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(the|group|company|inc|ltd|ag|sa|se|nv|asa|plc|corp)\b/g, '').replace(/[^a-z0-9+]+/g, ' ').trim();
    const sym = d.meta.symbole_tradingview, nm = k(d.meta.entreprise);
    it = Object.values(D.items).find(e => e.kind === 'entreprise' && !e.deleted && sym && e.sym === sym)
      || Object.values(D.items).find(e => e.kind === 'entreprise' && !e.deleted && nm && k(e.nom) === nm) || null;
  }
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
  if (ui.view === 'prep'){ const it = D.items[ui.item]; if (it && it.sym) tvLive(it.sym).then(tv => { const el = $('lvPrepCours'); if (el){ const c = coursOf(tv); el.textContent = isNum(c) ? fr(c, 2) + ' ' + ccySym((tv.snap && tv.snap.currency) || (tv.weekly && tv.weekly.ccy)) : 'cours indisponible'; } }); }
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
    ${ui.radarOpen === r.ind ? `<tr class="lv-sub-row"><td colspan="6"><div class="lv-chips">${r.cos.slice(0, 30).map(c => `<span class="lv-chip">${c.logoid ? `<img src="https://s3-symbol-logo.tradingview.com/${esc(c.logoid)}--big.svg" alt="">` : ''}${esc(c.nom)} <b class="${c.py < 0 ? 'neg' : 'pos'}">${sgn(c.py)}</b>${isNum(c.cap) ? ` <em class="lv-cap">${capFmt(c.cap)}</em>` : ''}</span>`).join('')}</div></td></tr>` : ''}`).join('')}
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
// Page d'une saison (refaite le 2026-11-24, maquette https://claude.ai/artifact/VS6byzs87Q3VdssjsfVuQN) : les entreprises de la
// saison TOUT EN HAUT, puis le grand secteur dont les branches se cliquent (la branche de la saison ouvre ses sous-niches, avec
// un « ＋ » par entreprise pour l'ajouter à la saison, sans limite de mardis), puis le chapitre « Comprendre » (écrans communs à
// toutes les entreprises de la saison, lancés en plein écran avant le live de son choix), puis la présentation du secteur.
const plainTxt = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const nkName = x => plainTxt(x).replace(/\b(the|group|groupe|company|international|inc|ltd|ag|sa|se|nv|asa|plc|corp|corporation|holdings?)\b/g, '').replace(/[^a-z0-9+]+/g, ' ').trim();
function sectorOf(s){
  const sd = (s && s.dossier) || {}, ctx = plainTxt([sd.industrie_tradingview, s && s.industrie, sd.secteur, s && s.niche].join(' '));
  const g = GRANDS_SECTEURS.find(x => x.cle.test(ctx)); if (!g) return null;
  const hit = (s.branche && g.branches.find(b => b.branche === s.branche)) || g.branches.find(b => b.cle.test(ctx)) || null;
  return { g, hit };
}
// Entreprise déjà dans la saison ? (par symbole TradingView, sinon par nom)
function inSaison(s, name, sym){ const k = nkName(name); return entreprisesOf(s).find(e => (sym && e.sym === sym) || (k && (nkName(e.nom) === k || nkName(e.nom).includes(k) || k.includes(nkName(e.nom))))) || null; }
function candSym(s, name){ const k = nkName(name); const c = (((s.dossier || {}).candidates) || []).find(x => nkName(x.nom) === k); return c ? c.symbole_tradingview : (coSyms[coKey(name)] || ''); }
function coBtn(s, name){
  const sym = candSym(s, name), there = inSaison(s, name, sym), id = coLogos[coKey(name)];
  if (id === undefined || coSyms[coKey(name)] === undefined) coQueue.add(String(name || '').trim());
  const img = id ? `<img src="https://s3-symbol-logo.tradingview.com/${esc(id)}--big.svg" alt="">` : `<i>${esc(String(name || '?').trim().charAt(0).toUpperCase())}</i>`;
  const cap = capTxt(sym);
  return `<button class="lv-nco ${there ? 'in' : ''}" data-lv="add-co" data-n="${esc(name)}" ${there || !serverOk ? 'disabled' : ''} aria-label="${there ? esc(name) + ' est déjà dans la saison' : 'Ajouter ' + esc(name) + ' à la saison'}">${img}<span><b>${esc(name)}</b>${cap ? `<em>${cap}</em>` : ''}</span><span class="lv-nco-add">${there ? '✓' : '＋'}</span></button>`;
}
function branchHtml(s){
  const so = sectorOf(s); if (!so) return '';
  const sd = s.dossier || {}, mine = so.hit ? so.hit.branche : null, open = ui.branch === undefined ? mine : ui.branch;
  const cur = so.g.branches.find(b => b.branche === open);
  let panel = '';
  if (cur){
    const ns = cur.branche === mine ? (sd.niches_etudiees || []).filter(n => nkName(n.niche) !== nkName(sd.secteur) && (n.entreprises || []).length) : [];
    const groups = ns.length ? ns.map(n => ({ t: n.niche, d: n.ce_qu_elle_fait || '', cos: n.entreprises || [] })) : [{ t: cur.branche, d: cur.ce_qu_elle_fait, cos: cur.exemples_entreprises || [] }];
    panel = `<div class="lv-niches">${groups.map((n, i) => `<div class="lv-niche" style="border-top-color:${NICHE_COLORS[i % NICHE_COLORS.length]}"><h4>${esc(String(n.t).toUpperCase())}</h4>${n.d ? `<p>${esc(n.d)}</p>` : ''}${n.cos.map(c => coBtn(s, c)).join('')}</div>`).join('')}</div>
      ${cur.branche !== mine ? `<p class="lv-sub">Exemples de la branche. Les sous-niches arrivent avec un dossier SAISON consacré à cette branche.</p>` : ''}`;
    setTimeout(coResolve, 0);
  }
  return `<section class="lv-card"><div class="lv-kicker">Le grand secteur</div><h3 style="margin:2px 0 4px">${esc(so.g.nom)} : ${so.g.branches.length} branches</h3>
    <p class="lv-sub">Clique sur une branche : ses sous-niches et leurs entreprises s'ouvrent dessous. « ＋ » ajoute l'entreprise à la saison (un mardi de plus).</p>
    <div class="lv-branches">${so.g.branches.map(b => { const on = b.branche === open, me = b.branche === mine;
      return `<button class="lv-branch ${on ? 'on' : ''} ${me ? 'me' : ''}" data-lv="branch" data-b="${esc(b.branche)}" aria-expanded="${on}"><span class="lv-kicker ${me ? 'gold' : ''}">${me ? '★ Cette saison' : 'Branche'}</span><b>${esc(b.branche.toUpperCase())}</b><span class="lv-sub">${esc((b.exemples_entreprises || []).slice(0, 3).join(', '))}</span></button>`; }).join('')}</div>${panel}</section>`;
}
const NICHE_COLORS = ['#4A9FE0', '#F2C43D', '#E5636B', '#8B7FE8', '#4FD1A5', '#C9CED6'];
function comprendreCardHtml(s){
  const C = s.comprendre;
  return `<section class="lv-card"><div class="lv-row"><div class="lv-grow"><div class="lv-kicker gold">Avant le live, au choix</div><h3 style="margin:2px 0 4px">📚 ${esc(C ? C.titre || 'Comprendre le secteur' : 'Comprendre le secteur')}</h3>
      <p class="lv-sub">${C ? `${C.ecrans.length} écrans communs à toutes les entreprises de la saison${C.at ? ' · préparés le ' + esc(String(C.at).slice(0, 10)) : ''}. Tu les lances en plein écran avant le live de ton choix, ou pas du tout.` : 'Pas encore préparé. Demande à Claude « prépare le chapitre Comprendre de la saison » : il fait les recherches sourcées et l’importe ici.'}</p></div>
      ${C ? `<button class="lv-btn gold" data-lv="comp-go" data-i="0">▶ Présenter en plein écran</button>` : ''}</div>
    ${C ? `<div class="lv-chap">${C.ecrans.map((e, i) => `<button data-lv="comp-go" data-i="${i}"><span class="lv-n">${i + 1}</span><span>${esc(e.titre || 'Écran ' + (i + 1))}</span></button>`).join('')}</div>` : ''}
    ${C && (C.sources || []).length ? `<details class="lv-sub" style="margin-top:10px"><summary>Sources (${C.sources.length})</summary><ol class="lv-srclist">${C.sources.map(x => `<li>${esc(x.titre || x)}${x.url ? ` · <span class="lv-src">${esc(x.url)}</span>` : ''}</li>`).join('')}</ol></details>` : ''}</section>`;
}
function viewSaison(){
  const s = D.items[ui.saison]; if (!s){ ui.view = 'home'; return viewHome(); }
  const d = s.dossier, es = entreprisesOf(s), ranked = es.filter(e => scoreOf(e).done);
  return `<div class="lv-actions"><button class="lv-btn" data-lv="home">← Mes saisons</button><span class="lv-grow"></span>
    <button class="lv-btn" data-lv="copy-saison">📋 Copier le prompt SAISON</button><button class="lv-btn" data-lv="import">📥 Importer (dossier de la saison, chapitre Comprendre)</button>
    <button class="lv-btn gold" data-lv="match" ${ranked.length >= 2 ? '' : 'disabled title="Il faut au moins 2 entreprises passées au live"'}>🏆 Le match final</button></div>
  <section class="lv-card"><div class="lv-row"><div style="flex:1;min-width:0"><label class="lv-kicker">Industrie TradingView <input class="lv-ind-in" data-lvin="industrie" list="lvIndList" value="${esc(s.industrie || '')}" placeholder="choisis-la dans le Radar"></label><datalist id="lvIndList">${(radar || []).map(r => `<option value="${esc(r.ind)}">`).join('')}</datalist>
    <input class="lv-title-in" data-lvin="niche" value="${esc(s.niche)}" aria-label="Nom de la saison" style="width:100%"></div>
    <button class="lv-btn danger sm" data-lv="trash" data-id="${s.id}">🗑 Mettre la saison à la corbeille</button></div>
    <h3 style="margin:14px 0 8px">Les entreprises de la saison (${es.length})</h3>
    ${es.length ? `<div class="lv-grid">${es.map((e, i) => { const sc = scoreOf(e), ok = !!e.dossier;
      return `<div class="lv-co"><div class="lv-inl">${logo(e, 46)}<div><div class="lv-kicker">MARDI ${i + 1}</div><b>${esc(e.nom)}</b><div class="lv-sub">${esc(e.sym || 'symbole ?')}${capTxt(e.sym) ? ` · <b class="lv-capb">Capi. ${capTxt(e.sym)}</b>` : ''}</div></div></div>
      <div class="lv-sub">${ok ? '✓ Dossier importé' : '✗ Pas de dossier'} · ${sc.done ? 'Wolf Score ' + fr(sc.tot, 1) + ' / 100' : 'pas encore au live'}</div>
      <div class="lv-row"><button class="lv-btn sm" data-lv="open-prep" data-id="${e.id}">Préparer</button><button class="lv-btn sm gold" data-lv="go-live" data-id="${e.id}">▶ Mode live</button>
      <button class="lv-btn sm" data-lv="move" data-id="${e.id}" data-d="-1" aria-label="Avancer d'un mardi" ${i ? '' : 'disabled'}>↑</button><button class="lv-btn sm" data-lv="move" data-id="${e.id}" data-d="1" aria-label="Reculer d'un mardi" ${i < es.length - 1 ? '' : 'disabled'}>↓</button></div></div>`; }).join('')}</div>` : '<p class="lv-sub">Aucune entreprise : ajoute-les depuis les branches ci-dessous, les candidates ou la recherche.</p>'}
    ${d && (d.candidates || []).length ? `<h4>Candidates proposées par ChatGPT</h4><div class="lv-chips">${d.candidates.map((c, i) => { const has = !!inSaison(s, c.nom, c.symbole_tradingview);
      return `<button class="lv-chip big ${has ? 'on' : ''}" data-lv="add-cand" data-i="${i}" ${has || !serverOk ? 'disabled' : ''}><b>${esc(c.nom)}</b> <span>${esc(c.symbole_tradingview || '')}${c.eligible_pea === true ? ' · PEA' : c.eligible_pea === false ? ' · hors PEA' : ''}${capTxt(c.symbole_tradingview) ? ' · Capi. ' + capTxt(c.symbole_tradingview) : ''}</span><em>${esc(c.pourquoi_elle_est_basse || '')}</em></button>`; }).join('')}</div>` : ''}
    <div class="lv-search"><input id="lvSearch" placeholder="Ajouter une entreprise : tape son nom (recherche TradingView)" aria-label="Rechercher une entreprise" ${serverOk ? '' : 'disabled'}><div id="lvSugg" class="lv-sugg"></div></div>
  </section>
  ${branchHtml(s)}
  ${comprendreCardHtml(s)}
  <section class="lv-card">
    ${d ? `<div class="lv-row"><h3 style="margin:0">🎬 Présentation du secteur (ouvre chaque live)</h3><span class="lv-grow"></span>${es.length ? `<button class="lv-btn gold" data-lv="go-live" data-id="${es[0].id}" data-step="branches">▶ Présenter en plein écran</button>` : ''}</div>
      ${['branches', 'secteur', 'chaine'].map(k => `<div class="lv-card" style="margin-top:12px">${introHtml(k, s, null)}</div>`).join('')}
      <p class="lv-big">${esc(d.en_une_phrase || '')}</p>
      <div class="lv-cols"><div><h4>Pourquoi elle est boudée</h4><ul class="lv-list">${(d.pourquoi_boude || []).map(f => `<li><b>${esc(f.fait)}</b> ${esc(f.chiffre || '')}<div class="lv-src">${esc(f.source || 'source ?')}</div></li>`).join('')}</ul></div>
      <div><h4>La chaîne de valeur</h4><ol class="lv-list">${(d.chaine_de_valeur || []).map(m => `<li><b>${esc(m.maillon)}</b> — ${esc(m.ce_qui_s_y_fait || '')}<div class="lv-src">${esc((m.exemples_entreprises || []).join(', '))}</div></li>`).join('')}</ol></div></div>
      ${checkDossier(d).length ? `<div class="lv-warn">${checkDossier(d).map(x => '⚠ ' + esc(x)).join('<br>')}</div>` : ''}`
      : `<p class="lv-sub">Pas encore de dossier de saison. 1) « Copier le prompt SAISON » 2) colle-le dans ChatGPT 3) « Importer ».</p>`}
  </section>`;
}

/* ---------- mode préparation ---------- */
function stepReady(it, n){
  const d = it.dossier || {};
  const has = { 1: !!(d.etape1_metier && d.etape1_metier.une_phrase), 2: (d.etape2_devinettes || []).length > 0, 3: (d.etape3_pourquoi_bas || []).length > 0, 4: (d.etape4_fosse || []).length > 0,
    metier: imgsFor(it, 'metier').length > 0 || !!it.metierPlus, produits: (it.produits || []).length > 0, acquisitions: !!(it.acquisitions || (d.acquisitions && (d.acquisitions.operations || []).length)), process: !!(procOf(it) && procOf(it).etapes.length), 5: TYPES_VALO[valoDefaults(it).type].auto ? !!it.sym : isNum((it.prep || {}).base), 6: (d.etape6_catalyseurs || []).length > 0, 7: (d.etape7_risques || []).length > 0, 8: !!it.sym, 9: Object.keys(d.etape9_wolf_score || {}).length > 0, 10: !!d.verdict_chatgpt }[n];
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
    <div class="lv-prog"><div class="lv-sub">${ready} étapes prêtes sur ${STEPS.length}${d ? ' · dossier importé le ' + esc(String(it.importedAt || '').slice(0, 10)) : ' · aucun dossier'}</div><div class="lv-bar"><i style="width:${Math.round(ready / STEPS.length * 100)}%"></i></div></div>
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

/* ======================= CHAPITRE « COMPRENDRE LE SECTEUR » (2026-11-24) =======================
   Écrans communs à toutes les entreprises d'une saison (le pourquoi du secteur, sa matière, son cycle, les signaux à surveiller),
   rangés dans la SAISON : s.comprendre = { titre, branche, at, sources:[{titre,url}], ecrans:[écran] } (paquet Claude
   { contrat:'wolf-live/1', type:'comprendre', … }, importé dans la saison ; l'ancien chapitre est gardé dans s.oldComprendre).
   Un écran = { titre, sous_titre, colonnes:[[bloc…]…], poids:[…], loup, a_dire:[…], sources:'…' }. Blocs :
     texte {kicker, texte, couleur} · chiffre {kicker, valeur, texte, couleur} · flux {items:[{titre,texte,accent}]}
     nutriments {items:[{lettre,nom,couleur,lignes:[[libellé,texte]]}]} · schema {nom:'plante'|'evaporite'} · image {f, legende, credit}
     graphe {titre, annees, series:[{nom,couleur,vals}], base100, unite, marques:[{annee,texte}], source}
     perf {titre} = performance boursière 1 an EN DIRECT des entreprises de la saison (+ b.ajouter [{nom,sym}]) via le scanner TradingView
     signaux {items:[{titre, sym, diviseur, valeur, unite, texte, feu:'g'|'o'|'r', regle:{sens:'haut'|'bas', vert, rouge}, source}]} :
       si `sym`, la valeur est relue EN DIRECT sur TradingView (/api/tv/history, dernière clôture) et le feu se recalcule avec `regle`.
   Texte : **mot** = en or. Rien n'est propre à une entreprise : le même moteur sert pour toutes les saisons. */
const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b class="gold">$1</b>');
const CP_LIVE = { perf: {}, sig: {}, at: 0 };
function openComp(sidS, i){
  const s = D.items[sidS]; if (!s || !s.comprendre) return;
  ui.comp = { s: sidS, i: Math.max(0, Math.min(s.comprendre.ecrans.length - 1, i || 0)) }; ui.liveOpen = true; ui.match = false; ui.lb = null;
  let st = $('lvStageWrap'); if (!st){ st = document.createElement('div'); st.id = 'lvStageWrap'; st.className = 'lv-stage-wrap'; st.innerHTML = '<div id="lvStage" class="lv-stage"></div>'; document.body.appendChild(st); }
  renderStage(); fitStage();
}
function compHead(s, C){
  return `<div class="lv-shead"><span class="lv-sbrand">LE LOUP À CONTRE-COURANT</span><span class="lv-sdim">${esc(C.titre || 'Comprendre le secteur')}</span><span class="lv-grow"></span>
    <span class="lv-dots">${C.ecrans.map((e, i) => `<button class="${i <= ui.comp.i ? 'on' : ''}" data-lv="comp-step" data-i="${i}" title="${esc(e.titre || '')}" aria-label="Écran ${i + 1} : ${esc(e.titre || '')}">${i + 1}</button>`).join('')}</span></div>`;
}
function compFoot(C){ const k = ui.comp.i;
  return `<div class="lv-sfoot"><button class="lv-btn sm" data-lv="live-close">✕ Quitter (Échap)</button><button class="lv-btn sm" data-lv="prompteur">🗒 Prompteur</button><span class="lv-grow"></span>
  <button class="lv-btn" data-lv="prev" ${k > 0 ? '' : 'disabled'}>←</button><button class="lv-btn gold" data-lv="next" ${k < C.ecrans.length - 1 ? '' : 'disabled'}>Suivant →</button></div>`; }
function compScreenHtml(s, e){
  const cols = (e.colonnes || []).length ? e.colonnes : [[]], poids = e.poids || [];
  return title(e.titre || '', e.sous_titre || '') + `<div class="lv-fit lv-cp-body">${cols.map((c, i) => `<div class="lv-cp-col" style="flex:${num(poids[i]) || 1} 1 0">${(c || []).map(b => cpBloc(s, b)).join('')}</div>`).join('')}</div>
    <div class="lv-cp-foot">${e.loup ? `<div class="lv-wolf">${wolf('loupe')}<div class="lv-bubble">${md(e.loup)}</div></div>` : '<span></span>'}${e.sources ? `<span class="lv-src lv-cp-src">Sources : ${esc(e.sources)}</span>` : ''}</div>`;
}
function cpBloc(s, b){
  if (!b || typeof b !== 'object') return '';
  const pan = (inner, style, cls) => `<div class="lv-panel lv-cp-pan ${cls || ''}" style="${style || ''}">${inner}</div>`;
  const kick = (t, c) => t ? `<div class="lv-kicker gold" ${c ? `style="color:${esc(c)}"` : ''}>${esc(t)}</div>` : '';
  switch (b.type){
    case 'texte': return pan(kick(b.kicker, b.couleur) + `<p class="lv-cp-p">${md(b.texte || '')}</p>`, b.couleur ? `border-left:6px solid ${esc(b.couleur)}` : '');
    case 'chiffre': return pan(kick(b.kicker, b.couleur) + `<div class="lv-cp-big" ${b.couleur ? `style="color:${esc(b.couleur)}"` : ''}>${esc(b.valeur || '')}</div>${b.texte ? `<p class="lv-cp-p">${md(b.texte)}</p>` : ''}`, '', 'lv-cp-center');
    case 'flux': return `<div class="lv-cp-flux">${(b.items || []).map((x, i) => `${i ? '<span class="lv-cp-arrow">→</span>' : ''}<div class="lv-panel lv-cp-pan"><b class="lv-cp-h" ${x.accent ? 'style="color:#F2C43D"' : ''}>${esc(String(x.titre || '').toUpperCase())}</b><p class="lv-cp-p">${md(x.texte || '')}</p></div>`).join('')}</div>`;
    case 'nutriments': return `<div class="lv-cp-nut">${(b.items || []).map(x => `<div class="lv-panel lv-cp-pan" style="border-top:6px solid ${esc(x.couleur || '#F2C43D')}"><div class="lv-cp-letter" style="color:${esc(x.couleur || '#F2C43D')}">${esc(x.lettre || '')}</div><b class="lv-cp-h">${esc(String(x.nom || '').toUpperCase())}</b>
      <dl>${(x.lignes || []).map(l => `<dt>${esc(l[0])}</dt><dd>${md(l[1])}</dd>`).join('')}</dl></div>`).join('')}</div>`;
    case 'schema': return pan(cpSchema(b.nom), '', 'lv-cp-fill');
    case 'image': return b.f ? `<figure class="lv-cp-img"><img src="${esc(mediaUrl(b.f))}" alt="${esc(b.legende || '')}"><figcaption>${esc(b.legende || '')}${b.credit ? ` <span class="lv-src">${esc(b.credit)}</span>` : ''}</figcaption></figure>` : '';
    case 'graphe': return pan(kick(b.titre) + `<div class="lv-cp-chart">${cpChart(b)}</div><div class="lv-cp-leg">${(b.series || []).map(x => `<span><i style="background:${esc(x.couleur)}"></i>${esc(x.nom)}</span>`).join('')}</div>${b.source ? `<span class="lv-src">${esc(b.source)}</span>` : ''}`, '', 'lv-cp-fill');
    case 'perf': return pan(kick(b.titre || 'Performance en bourse sur 1 an') + `<div class="lv-cp-chart">${cpPerf(s, b)}</div><span class="lv-src">TradingView, en direct${CP_LIVE.at ? ' · ' + new Date(CP_LIVE.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}</span>`, '', 'lv-cp-fill');
    case 'signaux': return `<div class="lv-cp-sig">${(b.items || []).map(x => cpSignal(x)).join('')}</div>`;
  }
  return '';
}
function cpSignal(x){
  const L = x.sym && CP_LIVE.sig[x.sym], v = L && isNum(L.v) ? L.v / (num(x.diviseur) || 1) : null;
  let feu = x.feu || 'o';
  if (isNum(v) && x.regle){ const R = x.regle, up = R.sens !== 'bas'; feu = up ? (v >= R.vert ? 'g' : v <= R.rouge ? 'r' : 'o') : (v <= R.vert ? 'g' : v >= R.rouge ? 'r' : 'o'); }
  const val = isNum(v) ? fr(v, Math.abs(v) >= 100 ? 0 : 2) : (x.valeur || '—');
  return `<div class="lv-panel lv-cp-pan"><div class="lv-cp-lamp ${feu}"><i></i>${feu === 'g' ? 'Favorable' : feu === 'r' ? 'Défavorable' : 'À surveiller'}</div><b class="lv-cp-h">${esc(x.titre || '')}</b>
    <div class="lv-cp-v">${esc(val)}<small> ${esc(x.unite || '')}</small></div><p class="lv-cp-p sm">${md(x.texte || '')}</p>
    <span class="lv-src">${isNum(v) ? '● TradingView en direct · ' + esc(L.d || '') : esc(x.source || '')}</span></div>`;
}
// Graphe en courbes (SVG) : séries annuelles, option base 100, marques verticales (crises).
function cpChart(b){
  const Y = b.annees || [], S = (b.series || []).map(x => ({ c: x.couleur || '#F2C43D', v: b.base100 ? (x.vals || []).map(v => isNum(v) && isNum(x.vals[0]) && x.vals[0] ? v / x.vals[0] * 100 : null) : (x.vals || []) }));
  const all = S.flatMap(x => x.v).filter(isNum); if (!Y.length || !all.length) return '<div class="lv-nochart">Pas de données.</div>';
  const w = 1000, h = 470, L = 70, R = 24, T = 26, B = 40, max = niceMax(Math.max(...all)), X = i => L + i * (w - L - R) / Math.max(1, Y.length - 1), Yp = v => T + (h - T - B) * (1 - v / max);
  let g = '';
  for (let k = 0; k <= 4; k++){ const v = max * k / 4; g += `<line x1="${L}" x2="${w - R}" y1="${Yp(v)}" y2="${Yp(v)}" stroke="#262E36"/><text x="${L - 10}" y="${Yp(v) + 5}" fill="#8B93A0" font-size="16" text-anchor="end">${fr(v, v < 10 ? 1 : 0)}</text>`; }
  Y.forEach((y, i) => { if (i === 0 || i === Y.length - 1 || +y % 5 === 0) g += `<text x="${X(i)}" y="${h - 12}" fill="#8B93A0" font-size="16" text-anchor="middle">${esc(y)}</text>`; });
  (b.marques || []).forEach((m, j) => { const i = Y.indexOf(m.annee); if (i < 0) return; g += `<line x1="${X(i)}" x2="${X(i)}" y1="${T}" y2="${h - B}" stroke="#F2C43D" stroke-opacity=".4" stroke-dasharray="4 5"/><text x="${X(i) + (i > Y.length * 0.8 ? -6 : 6)}" y="${T + 16 + (j % 2) * 22}" fill="#F2C43D" font-size="16" font-weight="700" text-anchor="${i > Y.length * 0.8 ? 'end' : 'start'}">${esc(m.texte)}</text>`; });
  S.forEach(x => { const pts = x.v.map((v, i) => isNum(v) ? `${X(i).toFixed(1)},${Yp(v).toFixed(1)}` : null).filter(Boolean).join(' '); g += `<polyline points="${pts}" fill="none" stroke="${esc(x.c)}" stroke-width="3.5" stroke-linejoin="round"/>`;
    const li = x.v.map((v, i) => isNum(v) ? i : -1).filter(i => i >= 0).pop(); if (li != null) g += `<circle cx="${X(li)}" cy="${Yp(x.v[li])}" r="6" fill="${esc(x.c)}"/>`; });
  if (b.unite) g += `<text x="${L}" y="${T - 8}" fill="#5C6470" font-size="14">${esc(b.unite)}</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(b.titre || 'Graphique')}">${g}</svg>`;
}
const niceMax = v => { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
function cpPerfList(s, b){ const xs = entreprisesOf(s).filter(e => e.sym).map(e => ({ nom: e.nom, sym: e.sym })); (b.ajouter || []).forEach(x => { if (x.sym && !xs.some(y => y.sym === x.sym)) xs.push({ nom: x.nom, sym: x.sym }); }); return xs; }
function cpPerf(s, b){
  const xs = cpPerfList(s, b).map(x => Object.assign({}, x, { v: (CP_LIVE.perf[x.sym] || {}).v })).filter(x => isNum(x.v)).sort((p, q) => q.v - p.v);
  if (!xs.length) return '<div class="lv-nochart">Lecture de TradingView…</div>';
  const w = 800, rowH = Math.min(62, 440 / xs.length), h = xs.length * rowH + 20, L = 230, R = 110;
  const lo = Math.min(0, ...xs.map(x => x.v)), hi = Math.max(0, ...xs.map(x => x.v)), sc = (w - L - R) / ((hi - lo) || 1), zero = L + (-lo) * sc;
  let g = '';
  xs.forEach((x, i) => { const y = 10 + i * rowH, ww = Math.abs(x.v) * sc, x0 = x.v >= 0 ? zero : zero - ww, c = x.v >= 0 ? '#4FD1A5' : '#E5636B';
    g += `<text x="${L - 14}" y="${y + rowH * 0.62}" fill="#E9EBEE" font-size="20" text-anchor="end">${esc(x.nom)}</text><rect x="${x0}" y="${y + rowH * 0.15}" width="${Math.max(2, ww)}" height="${rowH * 0.6}" rx="5" fill="${c}"/>
      <text x="${x.v >= 0 ? zero + ww + 10 : zero + 10}" y="${y + rowH * 0.62}" fill="${c}" font-size="20" font-weight="800" text-anchor="start">${sgn(x.v, 1)}</text>`; });
  g += `<line x1="${zero}" x2="${zero}" y1="4" y2="${h - 4}" stroke="#5C6470"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Performance boursière sur 1 an">${g}</svg>`;
}
// Données en direct de l'écran : perf 1 an (scanner public TradingView, navigateur) et dernière clôture des signaux (serveur local).
async function cpLoad(s, e){
  const blocs = (e.colonnes || []).flat().filter(Boolean); let changed = false;
  const perfSyms = blocs.filter(b => b.type === 'perf').flatMap(b => cpPerfList(s, b).map(x => x.sym)).filter(sy => !CP_LIVE.perf[sy] || Date.now() - CP_LIVE.perf[sy].at > 10 * 60e3);
  if (perfSyms.length){ try {
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ symbols: { tickers: perfSyms }, columns: ['Perf.Y'] }) });
    if (r.ok){ const j = await r.json(); (j.data || []).forEach(x => { CP_LIVE.perf[x.s] = { v: isNum(x.d[0]) ? x.d[0] : null, at: Date.now() }; }); CP_LIVE.at = Date.now(); changed = true; } } catch(err){ /* scanner muet : écran sans barres */ } }
  const sigSyms = blocs.filter(b => b.type === 'signaux').flatMap(b => (b.items || []).map(x => x.sym)).filter(Boolean).filter(sy => !CP_LIVE.sig[sy] || Date.now() - CP_LIVE.sig[sy].at > 5 * 60e3);
  if (sigSyms.length && serverOk){ try {
    const from = new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10);
    const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(sigSyms.join(',')) + '&from=' + from + '&fresh=1', { cache: 'no-store' }); const j = await r.json();
    sigSyms.forEach(sy => { const bars = j && j.ok && j.data && j.data[sy] && j.data[sy].bars; const last = bars && bars.length ? bars[bars.length - 1] : null;
      CP_LIVE.sig[sy] = { v: last && isNum(last[1]) ? last[1] : null, d: last ? new Date(last[0] * 1000).toLocaleDateString('fr-FR') : '', at: Date.now() }; });
    changed = true; } catch(err){ /* serveur muet : valeurs du paquet */ } }
  return changed;
}
// Les deux schémas dessinés (communs à toute la chimie agricole et aux mines de sels) : la plante et la formation d'un gisement de sels.
function cpSchema(nom){
  if (nom === 'plante') return `<svg viewBox="0 0 800 560" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Ce que la plante prend dans l'air et dans le sol">
  <rect x="0" y="330" width="800" height="230" fill="#3a2f24"/><circle cx="600" cy="70" r="40" fill="#F2C43D"/>
  <path d="M350 330 C350 250 352 190 350 120" stroke="#4FD1A5" stroke-width="10" fill="none"/>
  <path d="M350 230 C300 200 250 205 220 180 C260 170 320 175 350 215Z M352 180 C400 150 455 155 480 130 C440 125 380 135 352 165Z M350 125 C330 90 340 60 350 40 C362 62 368 92 350 125Z" fill="#4FD1A5"/>
  <path d="M350 330 C340 380 300 410 270 450 M350 330 C360 390 400 420 430 470 M350 330 L352 480" stroke="#e9d9b8" stroke-width="5" fill="none"/>
  <text x="40" y="60" fill="#E9EBEE" font-size="24" font-weight="800">DE L'AIR ET DE L'EAU</text><text x="40" y="92" fill="#C9CED6" font-size="20">carbone, oxygène, hydrogène</text><text x="40" y="120" fill="#C9CED6" font-size="20">l'essentiel de la plante</text><text x="40" y="148" fill="#8B93A0" font-size="17">(photosynthèse)</text>
  <text x="40" y="400" fill="#E9EBEE" font-size="22" font-weight="800">DU SOL, PAR LES RACINES</text>
  <g font-size="22" font-weight="800"><rect x="40" y="420" width="44" height="40" rx="8" fill="#4A9FE0"/><text x="62" y="448" text-anchor="middle" fill="#0D1013">N</text><rect x="94" y="420" width="44" height="40" rx="8" fill="#E5636B"/><text x="116" y="448" text-anchor="middle" fill="#0D1013">P</text><rect x="148" y="420" width="44" height="40" rx="8" fill="#F2C43D"/><text x="170" y="448" text-anchor="middle" fill="#0D1013">K</text></g>
  <text x="40" y="492" fill="#C9CED6" font-size="19">+ soufre, calcium, magnésium,</text><text x="40" y="516" fill="#C9CED6" font-size="19">oligo-éléments</text>
  <text x="490" y="400" fill="#E9EBEE" font-size="20" font-weight="800">L'azote de l'air (78 %) ?</text><text x="490" y="428" fill="#C9CED6" font-size="18">la plante ne sait pas l'utiliser.</text><text x="490" y="454" fill="#C9CED6" font-size="18">Seules les légumineuses</text><text x="490" y="478" fill="#C9CED6" font-size="18">(soja, pois, luzerne) le fixent,</text><text x="490" y="502" fill="#C9CED6" font-size="18">grâce aux bactéries</text><text x="490" y="526" fill="#C9CED6" font-size="18">de leurs racines.</text></svg>`;
  if (nom === 'evaporite'){
    const step = (x, t, s, body) => `<g transform="translate(${x},0)"><rect x="0" y="0" width="330" height="430" rx="18" fill="#171c22" stroke="#262E36"/><text x="22" y="44" fill="#F2C43D" font-family="Anton" font-size="32">${t}</text><text x="22" y="74" fill="#8B93A0" font-size="17">${s}</text>${body}</g>`;
    const ground = y => `<rect x="20" y="${y}" width="290" height="${410 - y}" rx="6" fill="#3a2f24"/>`;
    let layers = ''; for (let i = 0; i < 6; i++) layers += `<rect x="20" y="${300 + i * 14}" width="290" height="14" fill="${i % 2 ? '#e5a0a0' : '#f3efe6'}"/>`;
    const s1 = `${ground(300)}<path d="M20 300 Q165 250 310 300 L310 200 L20 200Z" fill="#2f6fa8" opacity=".85"/><text x="165" y="150" fill="#E9EBEE" font-size="17" text-anchor="middle">Mer peu profonde, fermée</text><text x="165" y="172" fill="#E9EBEE" font-size="17" text-anchor="middle">par une barrière</text><circle cx="270" cy="115" r="26" fill="#F2C43D"/>`;
    const s2 = `${ground(300)}<path d="M50 300 Q165 275 280 300Z" fill="#2f6fa8" opacity=".7"/><rect x="20" y="288" width="290" height="12" fill="#f3efe6"/><rect x="20" y="276" width="290" height="12" fill="#e5a0a0"/><circle cx="270" cy="115" r="30" fill="#F2C43D"/><path d="M110 250 l0 -60 M150 250 l0 -75 M190 250 l0 -60" stroke="#9fd0ff" stroke-width="3" stroke-dasharray="5 7"/><text x="165" y="350" fill="#E9EBEE" font-size="16" text-anchor="middle">L'eau s'évapore : le sel (blanc)</text><text x="165" y="372" fill="#E9EBEE" font-size="16" text-anchor="middle">puis la potasse (rose) se déposent</text>`;
    const s3 = `<rect x="20" y="110" width="290" height="190" fill="#5b4a39"/><rect x="20" y="110" width="290" height="40" fill="#6d8c4a"/>${layers}<text x="165" y="210" fill="#E9EBEE" font-size="17" text-anchor="middle">Des centaines de mètres</text><text x="165" y="232" fill="#E9EBEE" font-size="17" text-anchor="middle">de roches par-dessus</text>`;
    const s4 = `<rect x="20" y="110" width="290" height="190" fill="#5b4a39"/><rect x="20" y="110" width="290" height="40" fill="#6d8c4a"/>${layers}<rect x="70" y="80" width="26" height="250" fill="#8B93A0"/><rect x="62" y="70" width="42" height="22" fill="#C9CED6"/><rect x="96" y="318" width="150" height="14" fill="#101317"/><rect x="200" y="316" width="22" height="18" rx="3" fill="#F2C43D"/><text x="165" y="198" fill="#E9EBEE" font-size="16" text-anchor="middle">Puits jusqu'à la couche,</text><text x="165" y="220" fill="#E9EBEE" font-size="16" text-anchor="middle">galeries, ou dissolution à l'eau</text>`;
    return `<svg viewBox="0 0 1440 430" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Formation d'un gisement de potasse en 4 étapes">${step(0, '1. LA MER', "il y a 250 à 400 millions d'années", s1)}${step(370, '2. LE SOLEIL', "la mer s'assèche, cycle après cycle", s2)}${step(740, "3. L'ENFOUISSEMENT", 'le gisement est scellé', s3)}${step(1110, '4. LA MINE', 'à 800 - 2 750 m de profondeur', s4)}
    <path d="M338 215 l24 0 m-8 -8 l8 8 -8 8 M708 215 l24 0 m-8 -8 l8 8 -8 8 M1078 215 l24 0 m-8 -8 l8 8 -8 8" stroke="#8B93A0" stroke-width="3" fill="none"/></svg>`;
  }
  return '';
}
async function renderComp(st){
  const s = D.items[ui.comp.s], C = s && s.comprendre; if (!C){ closeLive(); return; }
  const e = C.ecrans[ui.comp.i] || C.ecrans[0], seq = ++stageSeq;
  const paint = () => { st.innerHTML = compHead(s, C) + `<div class="lv-sbody lv-cp">${compScreenHtml(s, e)}</div>` + compFoot(C); fitIntro(); };
  paint(); updatePrompteur();
  if (await cpLoad(s, e)){ if (seq === stageSeq && ui.liveOpen && ui.comp) paint(); }
}

/* ======================= MODE LIVE (scène 1600 × 900) ======================= */
function openLive(id, step){
  ui.item = id; ui.step = stepIdx(step) >= 0 ? step : STEPS[0][0]; ui.liveOpen = true; ui.match = false; ui.lb = null; ui.comp = null;
  let st = $('lvStageWrap'); if (!st){ st = document.createElement('div'); st.id = 'lvStageWrap'; st.className = 'lv-stage-wrap'; st.innerHTML = '<div id="lvStage" class="lv-stage"></div>'; document.body.appendChild(st); }
  renderStage(); fitStage();
}
function openMatch(){ ui.liveOpen = true; ui.match = true; ui.comp = null; let st = $('lvStageWrap'); if (!st){ st = document.createElement('div'); st.id = 'lvStageWrap'; st.className = 'lv-stage-wrap'; st.innerHTML = '<div id="lvStage" class="lv-stage"></div>'; document.body.appendChild(st); } renderStage(); fitStage(); }
function closeLive(){ clearInterval(liveTick); ui.liveOpen = false; ui.comp = null; const st = $('lvStageWrap'); if (st) st.remove(); render(); }
function fitStage(){ const st = $('lvStage'); if (!st) return; const k = Math.min(window.innerWidth / 1600, window.innerHeight / 900); st.style.transform = `translate(-50%,-50%) scale(${k})`; }
window.addEventListener('resize', fitStage);
let stageSeq = 0;
async function renderStage(){
  const st = $('lvStage'); if (!st) return;
  if (ui.match){ st.innerHTML = matchHtml(); return; }
  if (ui.comp){ renderComp(st); return; }
  const it = D.items[ui.item]; if (!it){ closeLive(); return; }
  it.live = Object.assign(newLive(), it.live || {});
  const seq = ++stageSeq;
  st.innerHTML = stageHead(it) + `<div class="lv-sbody">${stepHtml(it, null, null)}</div>` + stageFoot(it) + lightboxHtml(it);
  fitIntro();
  updatePrompteur();
  if ((ui.step === 'solidite' || ui.step === 'histo') && it.sym && window.SOLIDITE && !window.SOLIDITE.peek(it.sym)){
    const step = ui.step; await window.SOLIDITE.get(it.sym); if (seq !== stageSeq || !ui.liveOpen || ui.step !== step) return;
    const b = st.querySelector('.lv-sbody'); if (b){ b.innerHTML = stepHtml(it, null, null); fitIntro(); }
  }
  if (LIVE_STEPS.includes(ui.step) && it.sym){
    const [tv, spx] = await Promise.all([tvData(it.sym), ui.step === 1 ? spxWeekly() : Promise.resolve(null)]);
    if (seq !== stageSeq || !ui.liveOpen) return;
    if (tv && tv.snap && tv.snap.logoid && !it.logoid){ it.logoid = tv.snap.logoid; markDirty(); }
    const paint = t => { const b = st.querySelector('.lv-sbody'); if (b){ b.innerHTML = stepHtml(it, t, spx); fitIntro(); } liveStamp(t);
      if ((ui.step === 5 || ui.step === 10) && t){ const r = valoResult(it, t); if (r && JSON.stringify(r) !== JSON.stringify(it.live.res)){ it.live.res = r; markDirty(); } } };
    paint(tv);
    const tl = await tvLive(it.sym); if (seq !== stageSeq || !ui.liveOpen) return; paint(tl);
    armLiveTick();
  }
}
function stageHead(it){
  const s = saisonOf(it), idx = s ? (s.order || []).indexOf(it.id) + 1 : 0;
  return `<div class="lv-shead"><span class="lv-sbrand">LE LOUP À CONTRE-COURANT</span><span class="lv-sdim">${esc((s && s.niche) || '')}${idx ? ' · #' + idx + ' ' + esc(it.nom.toUpperCase()) : ''}</span><span class="lv-grow"></span>
    <span class="lv-dots">${STEPS.map(([n, t], i) => `<button class="${i <= stepIdx(ui.step) ? 'on' : ''}" data-lv="step" data-step="${n}" title="${esc(t)}" aria-label="Étape ${i + 1} : ${esc(t)}">${n === 10 ? '★' : i + 1}</button>`).join('')}</span></div>`;
}
function stageFoot(it){ const k = stepIdx(ui.step), nv = it ? imgsFor(it, ui.step).length : 0;
  return `<div class="lv-sfoot"><button class="lv-btn sm" data-lv="live-close">✕ Quitter (Échap)</button><button class="lv-btn sm" data-lv="prompteur">🗒 Prompteur</button>${nv && !['metier', 'produits', 'process', 'acquisitions', 'management'].includes(ui.step) ? `<button class="lv-btn sm gold" data-lv="lb-open" data-i="0">🖼 Visuels (${nv})</button>` : ''}<span class="lv-grow"></span>
  <button class="lv-btn" data-lv="prev" ${k > 0 ? '' : 'disabled'}>←</button><button class="lv-btn gold" data-lv="next" ${k < STEPS.length - 1 ? '' : 'disabled'}>Suivant →</button></div>`; }
// Visionneuse : une image en grand par-dessus la scène (← → pour passer, Échap ou clic pour fermer).
function lightboxHtml(it){
  const xs = imgsFor(it, ui.step); if (!ui.lb || !xs.length) return '';
  const i = ((ui.lb.i % xs.length) + xs.length) % xs.length, x = xs[i];
  return `<div class="lv-lb" data-lv="lb-close"><img src="${esc(mediaUrl(x.f))}" alt="${esc(x.quoi)}"><div class="lv-lb-cap"><b>${esc(x.quoi)}</b>${x.credit ? `<span class="lv-src">${esc(x.credit)}</span>` : ''}<span class="lv-sub">${i + 1} / ${xs.length}</span></div></div>`;
}
const title = (t, sub) => `<div class="lv-stitle"><h1>${esc(t)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;
// 2026-12-05 : l'utilisateur ne veut plus de loup ni de bulle dans les écrans du live (« c'est pas un truc pour le live »).
const bubble = () => '';
function extraitBtn(it, n){ const xs = (it.extraits || []).filter(x => num(x.step) === n && x.url); return xs.map(x => `<button class="lv-btn" data-lv="play" data-id="${x.id}">▶ ${esc(x.quoi || 'Extrait')}${x.from ? ' · ' + esc(x.from) : ''}</button>`).join(''); }
const tile = (lab, val, cls) => `<div class="lv-tile"><span>${esc(lab)}</span><b class="${cls || ''}">${val}</b></div>`;
// Logos des entreprises citées dans les écrans d'ouverture : recherche TradingView par le NOM (serveur local), mémorisée
// dans localStorage (simple cache, refait si vidé). Les entreprises de la saison donnent leur logo directement.
let coLogos = {}; try { coLogos = JSON.parse(localStorage.getItem('wolfLiveCoLogos') || '{}') || {}; } catch(e){ coLogos = {}; }
const coKey = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim();
let coSyms = {}; try { coSyms = JSON.parse(localStorage.getItem('wolfLiveCoSyms') || '{}') || {}; } catch(e){ coSyms = {}; }
let coBusy = false; const coQueue = new Set();
function coChip(name, on){
  const id = coLogos[coKey(name)];
  const img = id ? `<img src="https://s3-symbol-logo.tradingview.com/${esc(id)}--big.svg" alt="">` : `<i>${esc(String(name || '?').trim().charAt(0).toUpperCase())}</i>`;
  if (id === undefined || coSyms[coKey(name)] === undefined) coQueue.add(String(name || '').trim());
  const cap = capTxt(coSyms[coKey(name)]);
  return `<span class="lv-cc ${on ? 'on' : ''}">${img}<b>${esc(name)}</b>${cap ? `<em class="lv-cap">${cap}</em>` : ''}</span>`;
}
async function coResolve(){
  if (coBusy || !coQueue.size || !serverOk) return; coBusy = true; let changed = false;
  for (const name of [...coQueue]){ coQueue.delete(name); const k = coKey(name); if (!k || (coLogos[k] !== undefined && coSyms[k] !== undefined)) continue;
    try { const rs = await tvSearch(name); const h = rs.find(r => r.logoid && r.type === 'stock') || rs.find(r => r.logoid && r.type === 'dr') || rs.find(r => r.logoid);
      if (coLogos[k] === undefined || !coLogos[k]) coLogos[k] = h ? h.logoid : ''; coSyms[k] = h && h.symbol ? h.symbol : ''; changed = true; }
    catch(e){ /* serveur injoignable : on réessaiera au prochain affichage */ } }
  coBusy = false;
  if (changed){ try { localStorage.setItem('wolfLiveCoLogos', JSON.stringify(coLogos)); localStorage.setItem('wolfLiveCoSyms', JSON.stringify(coSyms)); } catch(e){}
    if (ui.liveOpen) renderStage(); else if (ui.view === 'saison') render(); }
}
// Écran d'ouverture trop haut pour la scène 1600 × 900 : on le réduit (zoom) jusqu'à ce qu'il tienne, jamais de défilement.
function fitIntro(){
  const st = $('lvStage'), b = st && st.querySelector('.lv-sbody'), f = b && b.querySelector('.lv-fit'); if (!f) return;
  f.style.zoom = 1; for (let i = 0; i < 4; i++){ if (b.scrollHeight <= b.clientHeight + 1) break; const z = parseFloat(f.style.zoom) * b.clientHeight / b.scrollHeight; f.style.zoom = Math.max(0.45, z * 0.99); }
}
// Les 3 écrans d'ouverture (grand secteur, niches, chaîne de valeur) : dans le live ET en tête de la page de la saison.
function introHtml(n, s, it){
  // Ouverture du live (avant toute analyse) : l'industrie découpée en niches (dossier SAISON), puis la chaîne de valeur.
  const sd = (s && s.dossier) || {};
  const nk = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\b(the|group|groupe|company|international|inc|ltd|ag|sa|se|nv|asa|plc|corp|corporation|holdings?)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const me = nk(it ? it.nom : ''), isMe = x => { const k = nk(x); return !!k && !!me && (k === me || k.includes(me) || me.includes(k)); };
  (s ? entreprisesOf(s) : []).forEach(e => { if (e.logoid && coLogos[coKey(e.nom)] === undefined) coLogos[coKey(e.nom)] = e.logoid; if (e.sym) coSyms[coKey(e.nom)] = e.sym; });
  const pills = xs => `<div class="lv-cos">${(xs || []).map(e => coChip(e, isMe(e))).join('')}</div>`;
  setTimeout(coResolve, 0);
  if (!s || !s.dossier) return title(n === 'secteur' ? 'LE SECTEUR' : 'LA CHAÎNE DE VALEUR', (s && s.niche) || '') + `<div class="lv-nochart">Importe d'abord le dossier SAISON de ChatGPT dans la saison.</div>`;
  if (n === 'branches'){
    const plain = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const ctx = plain([sd.industrie_tradingview, s.industrie, sd.secteur, s.niche].join(' ')), fixed = GRANDS_SECTEURS.find(g => g.cle.test(ctx));
    let sp = sd.secteur_parent || {}, bs = sp.branches || [], cur = nk(sp.branche_de_la_saison);
    if (fixed){ const hit = fixed.branches.find(b => b.cle.test(ctx)); sp = { nom: fixed.nom, branche_de_la_saison: hit ? hit.branche : '' }; bs = fixed.branches; cur = nk(sp.branche_de_la_saison); }
    if (!bs.length) return title('LE GRAND SECTEUR', '') + `<div class="lv-nochart">Le dossier SAISON n'a pas encore les branches du grand secteur (champ « secteur_parent »). Importe le complément ChatGPT dans la saison.</div>`;
    return title(String(sp.nom || 'LE GRAND SECTEUR').toUpperCase(), `Il n'y a pas UNE ${String(sp.nom || 'industrie').toLowerCase()}, mais ${bs.length} branches. On va dans : ${sp.branche_de_la_saison || '?'}.`)
      + `<div class="lv-fit lv-intro-grid" style="grid-template-columns:repeat(${Math.min(bs.length, 4) || 1},1fr)">${bs.map(x => { const on = !!cur && nk(x.branche) === cur;
        return `<div class="lv-panel" style="${on ? 'border:2px solid #F2C43D;box-shadow:0 0 24px rgba(242,196,61,.25)' : ''}"><div class="lv-kicker ${on ? 'gold' : ''}">${on ? '★ ON VA ICI' : 'BRANCHE'}</div>
          <h2 class="lv-anton" style="font-size:26px;line-height:1.05">${esc(String(x.branche || '').toUpperCase())}</h2><p class="lv-intro-p">${esc(x.ce_qu_elle_fait || '')}</p>${pills(x.exemples_entreprises)}</div>`; }).join('')}</div>`;
  }
  if (n === 'secteur'){
    const ns = sd.niches_etudiees || [], chosen = nk(sd.secteur);
    return title(String(sd.industrie_tradingview || s.industrie || 'LE SECTEUR').toUpperCase(), `Il n'y a pas UN secteur, mais ${ns.length} métiers différents. Cette saison : ${sd.secteur || s.niche}.`)
      + `<div class="lv-fit lv-intro-grid" style="grid-template-columns:repeat(${Math.min(ns.length, 3) || 1},1fr)">${ns.map(x => { const on = nk(x.niche) === chosen;
        return `<div class="lv-panel" style="${on ? 'border:2px solid #F2C43D;box-shadow:0 0 24px rgba(242,196,61,.25)' : ''}"><div class="lv-kicker ${on ? 'gold' : ''}">${on ? '★ CETTE SAISON' : x.boudee ? 'BOUDÉE' : 'PAS BOUDÉE'}</div>
          <h2 class="lv-anton" style="font-size:26px;line-height:1.05">${esc(String(x.niche || '').toUpperCase())}</h2><p class="lv-intro-p">${esc(x.ce_qu_elle_fait || '')}</p>${pills(x.entreprises)}
          </div>`; }).join('')}</div>`;
  }
  const ch = sd.chaine_de_valeur || [];
  return title('LA CHAÎNE DE VALEUR', (sd.secteur || s.niche || '') + (sd.en_une_phrase ? ' — ' + sd.en_une_phrase : ''))
    + `<div class="lv-fit"><div style="display:flex;gap:10px;align-items:stretch">${ch.map((m, i) => { const here = (m.exemples_entreprises || []).some(isMe);
      return `${i ? '<div style="align-self:center;font-size:34px;color:#8B93A0">→</div>' : ''}<div class="lv-panel" style="flex:1;min-width:0;${here ? 'border:2px solid #F2C43D;box-shadow:0 0 24px rgba(242,196,61,.25)' : ''}">
        <div class="lv-kicker ${here ? 'gold' : ''}">MAILLON ${i + 1}</div><h2 class="lv-anton" style="font-size:26px;line-height:1.05">${esc(String(m.maillon || '').toUpperCase())}</h2>
        <p class="lv-intro-p">${esc(m.ce_qui_s_y_fait || '')}</p>${pills(m.exemples_entreprises)}
        ${here && it ? `<p class="lv-sub gold" style="margin-top:10px"><b>${esc(it.nom)} est ici</b></p>` : ''}</div>`; }).join('')}</div>`
    + `<div class="lv-panel" style="margin-top:14px"><div class="lv-kicker gold">POURQUOI PERSONNE N'EN VEUT</div><ul class="lv-list">${(sd.pourquoi_boude || []).map(f => `<li><b>${esc(f.fait)}</b> ${esc(f.chiffre || '')} <span class="lv-src">${esc(f.source || '')}</span></li>`).join('')}</ul></div></div>`;
}
// Écrans « Rentable et solide ? » et « Ses chiffres dans le temps » (2026-11-23, demande de l'utilisateur) : chiffres
// TradingView EN DIRECT (js/solidite.js, scanner public), rien à préparer. Historique : CA, actions en circulation (résultat ÷ BPA),
// dividende et payout (dividende ÷ BPA), marge nette et rotation des actifs déduites des séries annuelles.
// Panneau « L'évolution » de l'écran solidité (2026-11-23) : une série au choix. Séries déduites de TradingView (marges, rotation)
// + séries relevées par Claude dans les rapports annuels (paquet « complement », clé ratios_historiques : ratio de fonds propres,
// dette / fonds propres, ROCE…), car TradingView ne publie pas l'historique du quick ratio, de la dette ni des fonds propres.
function solHist(it, r, rows){
  const S = window.SOLIDITE, Y = rows.map(x => x.annee), RH = it.ratiosHist || null;
  const opts = [];
  ((RH && RH.series) || []).forEach(x => { if ((x.vals || []).some(isNum)) opts.push({ k: 'p:' + x.k, l: x.l, u: x.u || '', Y: RH.annees || [], vals: x.vals, src: RH.source || 'rapports annuels', help: x.help || '' }); });
  [['mNet', 'Marge nette', '%'], ['mEbitda', 'Marge EBITDA', '%'], ['mBrute', 'Marge brute', '%'], ['rot', 'Rotation des actifs', '×']].forEach(([k, l, u]) => {
    const v = rows.map(x => x[k]); if (v.some(isNum)) opts.push({ k, l, u, Y, vals: v, src: 'TradingView (séries annuelles)' }); });
  if (!opts.length) return `<div class="lv-nochart">Pas d’historique disponible.</div>`;
  const cur = opts.find(o => o.k === ui.solk) || opts[0];
  const f = v => cur.u === '%' ? fr(v, 1) + ' %' : cur.u === '×' ? fr(v, 2) + ' ×' : cur.u ? fr(v, Math.abs(v) >= 100 ? 0 : 1) + ' ' + cur.u : fr(v, 2);
  return `<div class="lv-sol-pills">${opts.map(o => `<button class="lv-seg ${o === cur ? 'on' : ''}" data-lv="solk" data-k="${esc(o.k)}">${esc(o.l)}</button>`).join('')}</div>
    ${S.barsSvg(cur.Y, cur.vals, { h: 300, w: 520, kind: cur.u === '%' || cur.u === 'M€' ? 'bars' : 'line', color: cur.u === '%' || cur.u === 'M€' ? '#F2C43D' : '#4A9FE0', fmt: f })}
    <p class="lv-sub">${cur.help ? esc(cur.help) + ' · ' : ''}<i>Source : ${esc(cur.src)}</i></p>`;
}
// Écran « Qui la dirige, qui la possède » (2026-11-23, demande de l'utilisateur) : le management (photos officielles, parcours,
// achats d'actions déclarés) et la répartition du capital. Données = it.management, paquet « complement » du skill prompt-live.
function donutSvg(parts, size){
  const COL = ['#F2C43D', '#4A9FE0', '#4FD1A5', '#E5636B', '#8B7FE8', '#C9CED6'], R = size / 2 - 18, C = 2 * Math.PI * R, tot = parts.reduce((a, x) => a + (num(x.part) || 0), 0) || 1;
  let off = 0;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><g transform="rotate(-90 ${size / 2} ${size / 2})">${parts.map((x, i) => { const L = (num(x.part) || 0) / tot * C;
    const c = `<circle cx="${size / 2}" cy="${size / 2}" r="${R}" fill="none" stroke="${COL[i % COL.length]}" stroke-width="30" stroke-dasharray="${Math.max(0, L - 3)} ${C}" stroke-dashoffset="${-off}"/>`; off += L; return c; }).join('')}</g></svg>`;
}
function mgmtHtml(it){
  const M = it.management;
  if (M && M.votes && isNum(num(M.votes.capital)) && isNum(num(M.votes.votes))) return mgmtVotesHtml(it, M);
  if (!M) return title('QUI LA DIRIGE, QUI LA POSSÈDE', '') + `<div class="lv-nochart">Pas encore recherché. Avant le live : donne le dossier ChatGPT à Claude (skill « prompt live »).</div>`;
  const ds = (M.dirigeants || []).slice(0, 4), A = M.actionnariat || {}, rep = (A.repartition || []).slice(0, 6), COL = ['#F2C43D', '#4A9FE0', '#4FD1A5', '#E5636B', '#8B7FE8', '#C9CED6'];
  const cards = ds.map(x => `<div class="lv-mg-card"><figure${x.f ? ` data-lv="lb-open" data-i="${Math.max(0, imgsFor(it, 'management').findIndex(y => y.f === x.f))}"` : ''}>${x.f ? `<img src="${esc(mediaUrl(x.f))}" alt="${esc(x.nom)}">` : `<i>${esc(String(x.nom || '?').trim().charAt(0))}</i>`}</figure>
      <div class="lv-mg-txt"><span class="lv-mg-role">${esc(x.role || '')}</span><h3>${esc(x.nom || '')}</h3>${x.depuis ? `<em>${esc(x.depuis)}</em>` : ''}<p>${esc(x.parcours || '')}</p>
      ${x.achats ? `<div class="lv-mg-buy ${/vend/i.test(x.achats) ? 'neg' : ''}">${esc(x.achats)}</div>` : ''}</div></div>`).join('');
  return title(String(M.titre || 'QUI LA DIRIGE, QUI LA POSSÈDE').toUpperCase(), M.sous_titre || '') + `<div class="lv-split"><div class="grow lv-mg">${cards}
      ${M.achats_total ? `<div class="lv-panel lv-mg-total"><div class="lv-kicker gold">${esc(M.achats_total.label || 'ILS ACHÈTENT LEURS PROPRES ACTIONS')}</div><b>${esc(M.achats_total.valeur || '')}</b><p>${esc(M.achats_total.texte || '')}</p></div>` : ''}</div>
    <div class="lv-panel side wide lv-mg-side"><div class="lv-kicker gold">QUI DÉTIENT ${esc(it.nom.toUpperCase())}</div>
      ${rep.length ? `<div class="lv-mg-donut"><div class="lv-mg-d">${donutSvg(rep, 210)}${A.centre ? `<span><b>${esc(A.centre.valeur || '')}</b>${esc(A.centre.label || '')}</span>` : ''}</div>
        <div class="lv-mg-leg">${rep.map((x, j) => `<div><i style="background:${COL[j % COL.length]}"></i><b>${esc(x.part != null ? x.part + ' %' : '')}</b> ${esc(x.nom || '')}${x.detail ? `<em>${esc(x.detail)}</em>` : ''}</div>`).join('')}</div></div>` : ''}
      ${(A.regions || []).length ? `<div class="lv-kicker gold">${esc(A.regions_titre || 'OÙ SONT LES INVESTISSEURS')}</div><div class="lv-mp-rg">${A.regions.map(x => `<div><span>${esc(x.nom)}</span><i><u style="width:${Math.min(100, num(x.part) || 0)}%"></u></i><b>${esc(x.part != null ? x.part + ' %' : '')}</b></div>`).join('')}</div>` : ''}
      ${(A.notifies || []).length ? `<div class="lv-kicker gold">LES GROS PORTEURS DÉCLARÉS</div>${A.notifies.map(x => `<div class="lv-mg-holder"><b>${esc(x.nom)}</b><span>${esc(x.part != null ? x.part + ' %' : '')}</span><em>${esc(x.detail || '')}</em></div>`).join('')}` : ''}
      ${A.source ? `<i class="lv-mp-src">${esc(A.source)}</i>` : ''}
      ${bubble('management', M.bulle || 'Un patron qui achète ses propres actions avec son argent, ça parle plus qu’un discours.')}</div></div>`;
}
// Trésoreries bitcoin (2026-12-05, demande de l'utilisateur, maquette https://claude.ai/artifact/TrRRmHTPjPgHnjeCX27jEG) :
// « Rentable et solide ? », « Ses chiffres dans le temps » et « Combien elle vaut » remplacés par des écrans propres au bitcoin
// quand js/tableau-de-bord.js connaît la société (TDB.has, MSTR). Tout est recalculé au prix du BTC du moment (TDB.navNow :
// bilan data/tableaux-de-bord/mstr.json + cours TradingView). Style plus sobre (titres 44 px, chiffres en police normale).
const btcTreasury = it => !!(it && it.sym && window.TDB && window.TDB.has && window.TDB.has(it.sym));
const btcWait = (t, sub) => `<div class="lv-sober lv-btc">${title(t, sub)}<div class="lv-nochart">Lecture du bilan et des cours TradingView…</div></div>`;
const usdC = (v, d) => isNum(v) ? fr(v, d === undefined ? (Math.abs(v) < 1000 ? 2 : 0) : d) + ' $' : '—';
const mdC = v => isNum(v) ? fr(v / 1e9, 1) + ' Md$' : '—';
const DOT = { g: '#4FD1A5', o: '#F2C43D', r: '#E5636B' };
function btcTile(lab, val, dot, txt, src){
  return `<div class="lv-btc-t"><div class="lv-btc-k"><i style="background:${DOT[dot] || '#8B93A0'}"></i>${esc(lab)}</div><div class="lv-btc-v">${val}</div><p class="lv-btc-p">${esc(txt)}</p><div class="lv-btc-s">${esc(src)}</div></div>`;
}
function btcSolidHtml(it, B){
  const c = B.c, d = B.data, b = d.bilan, P = B.P, px = B.prixMstr, hd = title('SOLIDE FACE AU BITCOIN ?', 'Les chiffres qui comptent pour une trésorerie bitcoin, pas pour un industriel.');
  const pnav = c.nav > 0 && isNum(px) ? px / c.navPS : null, mnav = c.mnavStrategy, lev = c.levier * 100, pm = c.btcPointMort, marge = 1 - pm / P;
  const ans = c.chargesAn > 0 ? c.cash / c.chargesAn : null, yld = b.btcYieldYtd, pru = P / b.pru - 1;
  const today = new Date().toISOString().slice(0, 10), next = (d.converts || []).map(x => ({ n: x.notional, dt: x.put && x.put >= today ? x.put : x.echeance, nom: x.nom })).filter(x => x.dt >= today).sort((a, z) => a.dt.localeCompare(z.dt))[0];
  const y28 = (d.converts || []).filter(x => String(x.put && x.put > (next ? next.dt : '') ? x.put : x.echeance).startsWith(String(+((next || {}).dt || today).slice(0, 4) + 1))).reduce((s, x) => s + x.notional, 0);
  const j = (v, a, z, inv) => !isNum(v) ? '' : inv ? (v >= a ? 'g' : v >= z ? 'o' : 'r') : (v <= a ? 'g' : v <= z ? 'o' : 'r');
  const tiles = [
    btcTile('Prix ÷ actif net (P/NAV)', isNum(pnav) ? fr(pnav, 2) + '×' : 'non pertinent', j(pnav, 1, 1.5), isNum(pnav) ? (pnav >= 1 ? 'Tu paies ' + fr((pnav - 1) * 100, 0) + ' % de plus que la valeur nette de ses bitcoins.' : 'Tu achètes ses bitcoins avec ' + fr((1 - pnav) * 100, 0) + ' % de remise.') : 'Actif net négatif.', 'Cours ' + usdC(px) + ' ÷ actif net ' + usdC(c.navPS)),
    btcTile('mNAV Strategy', fr(mnav, 2) + '×', j(mnav, 1, 1.5), 'Valeur d’entreprise ÷ valeur des bitcoins. La mesure de Strategy.', mdC(c.ev) + ' ÷ ' + mdC(c.btcValue)),
    btcTile('Levier', fr(lev, 0) + ' %', j(lev, 30, 50), 'Dette + préférentielles ÷ valeur des bitcoins.', mdC(c.dette + c.pref) + ' ÷ ' + mdC(c.btcValue)),
    btcTile('BTC où l’actif net vaut 0', '≈ ' + usdC(Math.round(pm / 100) * 100, 0), j(marge, 0.7, 0.4, true), 'Le bitcoin peut encore perdre ≈ ' + fr(marge * 100, 0) + ' % avant ce seuil.', '(dette + préf. − trésorerie) ÷ ' + fr(c.btc) + ' BTC'),
    btcTile('Charges couvertes', isNum(ans) ? fr(ans, 1) + ' ans' : '—', j(ans, 3, 1.5, true), 'Trésorerie de ' + mdC(c.cash) + ' pour ' + mdC(c.chargesAn) + ' de dividendes et intérêts par an.', 'Strategy annonce 3,4 ans (communiqué T3 2026)'),
    btcTile('BTC par action en ' + String(d.asOf || '').slice(0, 4), isNum(yld) ? sgn(yld, 1, ' %') : '—', isNum(yld) ? (yld < 0 ? 'r' : yld > 5 ? 'g' : 'o') : '', isNum(yld) && yld < 0 ? 'Plus d’actions créées que de bitcoins achetés.' : 'Plus de bitcoins achetés que d’actions créées.', '« BTC Yield », strategy.com'),
    btcTile('Prix de revient vs BTC', sgn(pru * 100, 0, ' %'), pru >= 0 ? 'g' : pru > -0.2 ? 'o' : 'r', 'Payés ' + usdC(b.pru, 0) + ' en moyenne, valent ' + usdC(P, 0) + '.', 'strategy.com · TradingView'),
    btcTile('Prochaine échéance', next ? mdC(next.n) : '—', next ? 'o' : '', next ? 'Remboursement possible dès le ' + new Date(next.dt).toLocaleDateString('fr-FR') + (y28 ? ', puis ≈ ' + mdC(y28) + ' l’année suivante.' : '.') : 'Aucune.', 'strategy.com (page Debt)')
  ].join('');
  const act = Math.max(0, c.btcValue + c.cash - c.dette - c.pref), tot = c.dette + c.pref + act || 1;
  const lg = ((it.metierPlus || {}).poles || []).find(p => /logiciel/i.test(p.nom || ''));
  return `<div class="lv-sober lv-btc">${hd}<div class="lv-btc-body"><div class="lv-btc-grid">${tiles}</div>
    <div class="lv-btc-side"><div class="lv-btc-k gold">QUI EST PAYÉ EN PREMIER</div><p class="lv-btc-p">Ce qu'il y a dans le coffre (bitcoins + trésorerie) au cours du moment, et qui se sert dans l'ordre.</p>
      <div class="lv-btc-stack"><div style="flex:${c.dette / tot};background:#3A4350"><span>1. Obligations</span><b>${mdC(c.dette)}</b></div><div style="flex:${c.pref / tot};background:#4A9FE0;color:#0D1013"><span>2. Préférentielles</span><b>${mdC(c.pref)}</b></div><div style="flex:${act / tot};background:#F2C43D;color:#0D1013"><span>3. Actionnaires MSTR</span><b>${mdC(act)}</b></div></div>
      <p class="lv-btc-p">Soit <b class="gold">${usdC(c.navPS)}</b> par action, pour un cours de ${usdC(px)}.</p>
      ${lg ? `<p class="lv-btc-note">Le logiciel, à côté : ${esc(lg.ca || '')}. Il ne paie pas les dividendes (≈ ${mdC(b.dividendesAnnuels)} par an).</p>` : ''}
      <div class="lv-btc-s">Bilan strategy.com au ${new Date(d.asOf).toLocaleDateString('fr-FR')} · BTC ${usdC(P, 0)} (TradingView, ${new Date(B.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })})</div></div></div></div>`;
}
function btcHistoHtml(it, B){
  const S = window.SOLIDITE, d = B.data, hd = title('SES CHIFFRES DANS LE TEMPS', 'Plus de bitcoins, mais aussi plus d’actions : qui gagne la course ?');
  const rows = (d.actions || []).filter((r, i, a) => /-12-31$/.test(r.d) || i === a.length - 1);
  const Y = rows.map(r => /-12-31$/.test(r.d) ? r.d.slice(0, 4) : new Date(r.d).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }));
  const btc = rows.map(r => r.btc), sh = rows.map(r => r.basic / 1e6), sats = rows.map(r => r.btc / r.basic * 1e8);
  const yrs = {}; (d.achats || []).forEach(a => { const y = a[0].slice(0, 4); yrs[y] = yrs[y] || { b: 0, u: 0 }; yrs[y].b += a[1] || 0; yrs[y].u += a[3] || 0; });
  const AY = Object.keys(yrs).sort(), au = AY.map(y => yrs[y].u / 1e9), ap = AY.map(y => yrs[y].b > 0 ? yrs[y].u / yrs[y].b : null);
  const x = (a, z) => isNum(a) && isNum(z) && a > 0 ? z / a : null, f0 = v => fr(v, 0);
  const lastS = sats.length > 1 ? (sats[sats.length - 1] / sats[sats.length - 2] - 1) * 100 : null;
  const pan = (t, help, trend, cls, svg) => `<div class="lv-btc-c"><div class="lv-row"><b class="lv-btc-ct">${t}</b><span class="lv-grow"></span><span class="lv-btc-tr ${cls}">${trend}</span></div><p class="lv-btc-p dim">${help}</p>${svg}</div>`;
  const o = { h: 250, w: 640 };
  return `<div class="lv-sober lv-btc">${hd}<div class="lv-btc-g2">
    ${pan('Bitcoins détenus', 'En fin d’année', '× ' + fr(x(btc[0], btc[btc.length - 1]), 0) + ' depuis ' + Y[0], 'pos', S.barsSvg(Y, btc, Object.assign({}, o, { fmt: v => f0(v / 1000) + ' k' })))}
    ${pan('Actions de base (millions)', 'La dilution : chaque émission crée de nouvelles actions', '× ' + fr(x(sh[0], sh[sh.length - 1]), 1) + ' depuis ' + Y[0], 'neg', S.barsSvg(Y, sh, Object.assign({}, o, { color: '#4A9FE0', fmt: f0 })))}
    ${pan('Satoshis par action', 'Le vrai score : la part de bitcoin derrière chaque action', isNum(lastS) ? sgn(lastS, 0, ' %') + ' sur la dernière période' : '', isNum(lastS) && lastS < 0 ? 'neg' : 'pos', S.barsSvg(Y, sats, Object.assign({}, o, { color: '#4FD1A5', fmt: v => f0(v / 1000) + ' k' })))}
    ${pan('Achats de bitcoin par an (Md$)', 'Prix moyen payé : ' + AY.map((y, i) => isNum(ap[i]) ? y + ' ' + f0(ap[i] / 1000) + ' k$' : '').filter(Boolean).filter((_, i, a) => i === 0 || i >= a.length - 3).join(' · '), 'Net des ventes', '', S.barsSvg(AY, au, Object.assign({}, o, { color: '#8B93A0', fmt: v => fr(v, 1) })))}
  </div><div class="lv-btc-s">Registre des achats et page Shares de strategy.com (fin d’année ; dernière colonne = dernier relevé, ${new Date(d.asOf).toLocaleDateString('fr-FR')}).</div></div>`;
}
/* Combien elle vaut, trésorerie bitcoin : le graphique de l'appli (cours + 3 scénarios), demande de l'utilisateur 2026-12-05.
   Scénarios = ceux du tableau de bord MSTR (TDB.navNow().scen : prix du BTC × multiple de l'actif net). Matrice gardée derrière un bouton. */
function btcScen(B){
  const S = B && B.scen; if (!S) return null;
  const px = k => S[k] && isNum(S[k].p) && isNum(S[k].m) ? Math.max(0, B.navAt(S[k].p)) * S[k].m : null;
  return { pp: px('pess'), pr: px('real'), po: px('opti'), S };
}
function btcValoHtml(it, tv, B){
  if (ui.btcMx) return btcMatrixHtml(it, tv, B);
  const c = B.c, px = isNum(coursOf(tv)) ? coursOf(tv) : B.prixMstr, sc = btcScen(B) || {}, S = sc.S || {};
  const f = v => isNum(v) ? usdC(v, v < 20 ? 2 : 0) : '—', pot = v => isNum(v) && isNum(px) && px > 0 ? sgn((v / px - 1) * 100) + ' vs le cours' : '';
  const yrs = [1, 2, 3, 5, 10].includes(ui.valoYrs) ? ui.valoYrs : 3, w = tv && sliceYears(tv.weekly, yrs);
  const chart = w ? chartSvg(w, { h: 500, label: 'Cours et scénarios', dot: '#E9EBEE', band: { pp: sc.pp, pr: sc.pr, po: sc.po },
    lines: [{ v: sc.po, color: '#4FD1A5', label: 'Optimiste ' + f(sc.po) }, { v: sc.pr, color: '#F2C43D', label: 'Réaliste ' + f(sc.pr) }, { v: sc.pp, color: '#E5636B', label: 'Pessimiste ' + f(sc.pp) }] })
    : '<div class="lv-nochart">Chargement du cours…</div>';
  const card = (lab, col, k, v) => { const o = S[k] || {}; return `<div class="lv-vc" style="border-left-color:${col}"><div class="lv-row"><span class="lv-vc-k" style="color:${col}">${lab}</span><span class="lv-grow"></span><b>${f(v)}</b></div>
    <div class="lv-vc-p ${isNum(v) && isNum(px) ? (v >= px ? 'pos' : 'neg') : ''}">${pot(v)}</div><div class="lv-vc-s">BTC à ${isNum(o.p) ? fr(o.p, 0) + ' $' : '?'} × ${isNum(o.m) ? fr(o.m, 2) : '?'} fois l’actif net</div></div>`; };
  const pill = (on, attr, txt) => `<button class="lv-seg ${on ? 'on' : ''}" ${attr}>${txt}</button>`;
  const pnav = c.navPS > 0 && isNum(px) ? px / c.navPS : null;
  return `<div class="lv-sober lv-btc">${title('COMBIEN ELLE VAUT ?', 'Prix de l’action = actif net par action × le multiple que la Bourse voudra bien payer.')}
    <div class="lv-split"><div class="lv-panel grow"><div class="lv-row lv-legend" style="gap:6px;flex-wrap:wrap"><span class="lv-sub">Cours hebdo TradingView et prix selon 3 scénarios du bitcoin dans 2 à 3 ans</span><span class="lv-grow"></span>
        ${[1, 2, 3, 5, 10].map(y => pill(y === yrs, `data-lv="vyrs" data-y="${y}"`, y + ' an' + (y > 1 ? 's' : ''))).join('')}</div>
      <div class="lv-vchart">${chart}</div>
      <div class="lv-row" style="margin-top:6px"><span class="lv-sub">Bilan d’aujourd’hui, sans nouvelles émissions ni ventes de bitcoin : ce ne sont pas des prévisions. Scénarios réglés dans 📟 Tableau de bord.</span><span class="lv-grow"></span><button class="lv-btn sm" data-lv="btcmx">Tableau bitcoin × multiple</button></div></div>
      <div class="side lv-vside"><div class="lv-vc now"><span class="lv-vc-k">ACTIF NET PAR ACTION, MAINTENANT</span><b class="gold">${f(c.navPS)}</b>
          <div class="lv-vc-s">${fr(c.btc)} BTC × ${usdC(B.P, 0)} + trésorerie − dette − préférentielles, ÷ ${fr(B.data.bilan.basic / 1e6, 1)} M d’actions.</div><div class="lv-vc-s">Cours ${f(px)}${isNum(pnav) ? ' = ' + fr(pnav, 2) + '× l’actif net' : ''}.</div></div>
        ${card('OPTIMISTE', '#4FD1A5', 'opti', sc.po)}${card('RÉALISTE', '#F2C43D', 'real', sc.pr)}${card('PESSIMISTE', '#E5636B', 'pess', sc.pp)}</div></div></div>`;
}
function btcMatrixHtml(it, tv, B){
  const L = it.live, def = valoDefaults(it), V = Object.assign({ type: def.type, mp: def.mp, mr: def.mr }, L.valo || {}), c = B.c, px = B.prixMstr;
  const pnav = c.nav > 0 && isNum(px) ? px / c.navPS : null;
  const dec = [0.1, 0.15, 0.2].map(x => `<div class="lv-btc-li"><span>−${fr(x * 100, 0)} % sous l’actif net</span><b>${usdC(c.navPS * (1 - x), 2)}</b></div>`).join('');
  const BT = [30000, 60000, 100000, 150000, 200000], MU = [0.7, 0.8, 1, 1.3, 2];
  const cell = v => { const r = isNum(px) && px > 0 ? v / px : null; const bg = !isNum(r) ? '#1B2128' : r < 1 ? 'rgba(229,99,107,.22)' : r >= 2 ? 'rgba(79,209,165,.22)' : 'rgba(242,196,61,.13)';
    return `<div style="background:${bg}"><b>${usdC(v, 0)}</b><span>${isNum(r) ? '× ' + fr(r, 1) + ' vs cours' : ''}</span></div>`; };
  const mx = `<div class="lv-btc-mx"><div class="h">BTC ↓ · multiple →</div>${MU.map(m => `<div class="h c">${fr(m, 1)}×</div>`).join('')}${BT.map(b => `<div class="r"><b>${fr(b / 1000, 0)} k$</b><span>BTC</span></div>${MU.map(m => cell(Math.max(0, B.navAt(b)) * m)).join('')}`).join('')}</div>`;
  const step = 0.05, row = (k, lab, col, val) => `<div class="lv-btc-m"><b style="color:${col}">${lab}</b><button class="lv-pm" data-lv="mult" data-k="${k}" data-d="-${step}" aria-label="Baisser">−</button><span>${fr(val, 2)}×</span><button class="lv-pm" data-lv="mult" data-k="${k}" data-d="${step}" aria-label="Monter">+</button><em>${usdC(c.navPS * val)}</em></div>`;
  const tg = (b, m) => { const v = Math.max(0, B.navAt(b)) * m; return `<div class="lv-btc-li col"><span>BTC ${fr(b / 1000, 0)} k$ · ${fr(m, 1)}× → prix visé <b>${usdC(v, 0)}</b></span><span>Entrer sous <b class="gold">${usdC(v / 5, 0)}</b> (x5) · <b class="gold">${usdC(v / 7, 0)}</b> (x7)</span></div>`; };
  const types = `<div class="lv-row" style="gap:6px">${Object.entries(TYPES_VALO).map(([k, t]) => `<button class="lv-seg ${V.type === k ? 'on' : ''}" data-lv="vtype" data-k="${k}">${esc(t.nom)}</button>`).join('')}</div>`;
  return `<div class="lv-sober lv-btc"><div class="lv-row">${title('COMBIEN ELLE VAUT ?', 'Prix de l’action = actif net par action × le multiple que la Bourse voudra bien payer.')}<span class="lv-grow"></span><button class="lv-btn sm" data-lv="btcmx">← Graphique</button></div>${types}
    <div class="lv-btc-body">
      <div class="lv-btc-col"><div class="lv-btc-t"><div class="lv-btc-k">ACTIF NET PAR ACTION, MAINTENANT</div><div class="lv-btc-v gold">${usdC(c.navPS)}</div>
          <p class="lv-btc-p">${fr(c.btc)} BTC × ${usdC(B.P, 0)} + trésorerie − dette − préférentielles, ÷ ${fr(B.data.bilan.basic / 1e6, 1)} M d’actions.</p><p class="lv-btc-p">Cours : <b>${usdC(px)}</b>${isNum(pnav) ? ' soit ' + fr(pnav, 2) + '× l’actif net' : ''}.</p></div>
        <div class="lv-btc-t"><div class="lv-btc-k">PRIX D’ENTRÉE AVEC UNE DÉCOTE</div>${dec}<p class="lv-btc-p dim">Actif net × (1 − décote), au bitcoin du moment.</p></div></div>
      <div class="lv-btc-t grow"><div class="lv-btc-k">DANS 2 À 3 ANS : PRIX DE L’ACTION SELON LE BITCOIN ET LE MULTIPLE</div>${mx}
        <p class="lv-btc-p dim">Bilan d’aujourd’hui, sans nouvelles émissions ni ventes de bitcoin : ce ne sont pas des prévisions. Vert = plus du double du cours, rouge = sous le cours.</p></div>
      <div class="lv-btc-col"><div class="lv-btc-t"><div class="lv-btc-k">AUJOURD’HUI, DEUX SCÉNARIOS</div>${row('mp', 'Pessimiste', '#E5636B', V.mp)}${row('mr', 'Réaliste', '#4FD1A5', V.mr)}<p class="lv-btc-p dim">Actif net du moment × multiple. Repris dans le verdict.</p></div>
        <div class="lv-btc-t grow"><div class="lv-btc-k">OBJECTIF X5 À X7</div><p class="lv-btc-p">Un pari spéculatif se juge sur un multiplicateur. Prix d’entrée = prix visé ÷ 5 ou ÷ 7.</p>${tg(100000, 1.3)}${tg(150000, 1.3)}${tg(200000, 1.3)}<p class="lv-btc-p dim" style="margin-top:auto">Aucun rendement garanti.</p></div></div>
    </div></div>`;
}
function solidHtml(it, n){
  if (btcTreasury(it)){ const B = navOf(it); if (!B || !B.c) return btcWait(n === 'solidite' ? 'SOLIDE FACE AU BITCOIN ?' : 'SES CHIFFRES DANS LE TEMPS', ''); return n === 'solidite' ? btcSolidHtml(it, B) : btcHistoHtml(it, B); }
  const S = window.SOLIDITE, r = S && it.sym ? S.peek(it.sym) : null;
  const head = n === 'solidite' ? title('RENTABLE ET SOLIDE ?', 'Ce que gagne ' + it.nom + ', et ce qu’elle doit. Chiffres TradingView du jour.')
    : title('SES CHIFFRES DANS LE TEMPS', 'Ventes, nombre d’actions, dividende : la tendance de fond.');
  if (!it.sym) return head + `<div class="lv-nochart">Symbole TradingView inconnu : renseigne-le en mode préparation.</div>`;
  if (!r) return head + `<div class="lv-nochart">Lecture TradingView…</div>`;
  if (r.err && !r.cur) return head + `<div class="lv-nochart">TradingView indisponible (${esc(r.err)}).</div>`;
  const hy = ui.hyrs === undefined ? 10 : ui.hyrs, rows = hy ? r.rows.slice(-hy) : r.rows, Y = rows.map(x => x.annee), col = k => rows.map(x => x[k]);
  const seg = `<span class="lv-grow"></span>${[10, 20, 0].map(y => `<button class="lv-seg ${hy === y ? 'on' : ''}" data-lv="hyrs" data-y="${y}">${y ? y + ' ans' : 'Max'}</button>`).join('')}`;
  const pct = v => fr(v, 1) + ' %', big = v => { const a = Math.abs(v); return !isNum(v) ? '—' : (v < 0 ? '−' : '') + (a >= 1e9 ? fr(a / 1e9, 1) + ' Md' : fr(a / 1e6, 0) + ' M'); };
  if (n === 'solidite'){
    const c = r.cur, ORDER = [['RENTABILITÉ', ['roic', 'mOp', 'mNet']], ['SOLIDITÉ', ['quick', 'de', 'rot']]];
    const tiles = ORDER.map(([lab, ks]) => `<div class="lv-sol-row"><div class="lv-kicker gold">${lab}</div><div class="lv-sol-g">${ks.map(k => { const R = S.RULES[k], v = c[k], j = S.judge(k, v);
      return `<div class="lv-sol-tile ${j}"><span>${esc(R.l)}</span><b>${S.fmtRatio(k, v)}</b><em>${esc(S.subOf(k, r))}</em><p>${esc(R.help)}</p></div>`; }).join('')}</div></div>`).join('');
    return head + `<div class="lv-split"><div class="grow lv-sol">${tiles}<p class="lv-sub">Vert = solide · or = moyen · rouge = fragile. Repères généraux : une industrie lourde tourne ses actifs moins vite qu’un distributeur.</p></div>
      <div class="lv-panel side wide lv-sol-side"><div class="lv-row"><div class="lv-kicker gold">L’ÉVOLUTION</div>${seg}</div>${solHist(it, r, rows)}
        ${bubble('solidite', 'Une belle marge ne sert à rien si la dette étrangle l’entreprise.')}</div></div>`;
  }
  const ca = col('ca'), ac = col('actions'), dv = col('dps'), po = col('payout');
  const first = a => a.find(isNum), last = a => [...a].reverse().find(isNum);
  const ia = ca.findIndex(isNum), ib = ca.map(isNum).lastIndexOf(true), nY = ib - ia;
  const cagr = nY > 0 && ca[ia] > 0 && ca[ib] > 0 ? (Math.pow(ca[ib] / ca[ia], 1 / nY) - 1) * 100 : null;
  const dAc = first(ac) && last(ac) ? (last(ac) / first(ac) - 1) * 100 : null;
  const acTxt = !isNum(dAc) ? '' : dAc < -2 ? 'Elle rachète ses actions : chaque action détient une plus grosse part du gâteau.' : dAc > 2 ? 'Elle émet des actions : la part de chaque actionnaire se dilue.' : 'Nombre d’actions stable.';
  const nCut = dv.filter((v, i) => i > 0 && isNum(v) && isNum(dv[i - 1]) && v < dv[i - 1] * 0.98).length;
  const cy = ccySym(r.ccy);
  return head + `<div class="lv-row lv-legend">${seg}</div><div class="lv-g3 lv-hist">
    <div class="lv-panel"><div class="lv-kicker gold">CHIFFRE D’AFFAIRES</div><div class="lv-hist-big">${isNum(cagr) ? sgn(cagr, 1, ' %') + ' <small>par an</small>' : '—'}</div>
      ${S.barsSvg(Y, ca, { h: 330, w: 460, fmt: v => big(v) + ' ' + cy })}<p class="lv-sub">${esc(Y[0] || '')} → ${esc(Y[Y.length - 1] || '')}, en ${esc(cy)}.</p></div>
    <div class="lv-panel"><div class="lv-kicker gold">ACTIONS EN CIRCULATION</div><div class="lv-hist-big ${isNum(dAc) ? (dAc < -2 ? 'pos' : dAc > 2 ? 'neg' : '') : ''}">${isNum(dAc) ? sgn(dAc, 1, ' %') : '—'}</div>
      ${S.barsSvg(Y, ac, { h: 330, w: 460, kind: 'line', color: '#4A9FE0', fmt: v => fr(v / 1e6, 0) + ' M' })}<p class="lv-sub">${esc(acTxt)} <i>(résultat ÷ BPA dilué)</i></p></div>
    <div class="lv-panel"><div class="lv-kicker gold">DIVIDENDE PAR ACTION <span style="color:#4FD1A5">· PAYOUT</span></div><div class="lv-hist-big">${isNum(last(po)) ? fr(last(po), 0) + ' % <small>du bénéfice versé</small>' : isNum(last(dv)) ? fr(last(dv), 2) + ' ' + cy : '—'}</div>
      ${S.barsSvg(Y, dv, { h: 330, w: 460, fmt: v => fr(v, 2) + ' ' + cy, line: { vals: po.map(v => isNum(v) ? Math.min(v, 200) : v), color: '#4FD1A5', fmt: v => fr(v, 0) + ' %' } })}
      <p class="lv-sub">${dv.some(isNum) ? (nCut ? nCut + ' baisse(s) du dividende sur la période.' : 'Aucune baisse du dividende sur la période.') : 'Pas de dividende.'} Payout au-dessus de 100 % : elle verse plus qu’elle ne gagne.</p></div></div>`;
}
/* ===== Écrans plus visuels (2026-12-05, maquettes validées : https://claude.ai/artifact/TrRRmHTPjPgHnjeCX27jEG, pages 6, 7, 9, 12 à 16).
   Pourquoi c'est bas = tableau 2 × 2 (secteur / propre à la société × ça peut passer / ça peut rester) ; Le fossé = barres
   (it.fosseChiffres, paquet complement « fosse_chiffres ») ou preuves + les 7 fossés ; Ce qui peut la faire remonter = frise ;
   Le risque n°1 = grand encart (thermomètre du bitcoin pour une trésorerie bitcoin) + les autres risques en petit. ===== */
function pourquoiHtml(it, need){
  const d = it.dossier || {}, ps = d.etape3_pourquoi_bas || [], fp = d.etape3_fausses_pistes || [];
  const chip = (x, col) => `<div class="lv-pq-chip" style="border-left-color:${col}"><b>${esc(x.en_clair || RAISONS[x.raison] || 'Raison')}</b>${x.chiffre ? `<span style="color:${col}">${esc(x.chiffre)}</span>` : ''}${x.preuve ? `<em>${esc(x.preuve)}</em>` : ''}</div>`;
  const cell = (sc, nat) => { const col = nat === 'durable' ? '#E5636B' : '#4FD1A5';
    const xs = ps.filter(x => (x.propre_a === 'societe' ? 'societe' : 'tout_le_secteur') === sc && (x.nature === 'durable' ? 'durable' : 'passagere') === nat);
    return `<div class="lv-pq-cell ${nat}">${xs.length ? xs.map(x => chip(x, col)).join('') : '<i class="lv-pq-none">—</i>'}</div>`; };
  const src = [...new Set(ps.map(x => x.source).filter(Boolean))].join(' · ');
  return title("POURQUOI C'EST BAS ?", 'La question qui compte : une raison qui passera, ou une raison qui restera ?') + need + `<div class="lv-pq"><div class="lv-pq-l"><div class="lv-pq-m">
    <span></span><div class="lv-pq-h">Tout le secteur</div><div class="lv-pq-h">Propre à ${esc(it.nom)}</div>
    <div class="lv-pq-v g"><span>Ça peut passer</span></div>${cell('tout_le_secteur', 'passagere')}${cell('societe', 'passagere')}
    <div class="lv-pq-v r"><span>Ça peut rester</span></div>${cell('tout_le_secteur', 'durable')}${cell('societe', 'durable')}</div>${src ? `<i class="lv-src">${esc(src)}</i>` : ''}</div>
    ${fp.length ? `<div class="lv-pq-side"><div class="lv-kicker gold">LES IDÉES REÇUES</div>${fp.map(f => `<div class="lv-panel lv-pq-faux"><span class="lv-pq-stamp">FAUX</span><b>« ${esc(f.idee_recue)} »</b><p>${esc(f.pourquoi_c_est_faux || '')}</p><i class="lv-src">${esc(f.source || '')}</i></div>`).join('')}<div class="lv-row wrap">${extraitBtn(it, 3)}</div></div>` : ''}</div>`;
}
function fosseHtml(it, need){
  const fo = (it.dossier || {}).etape4_fosse || [], FC = it.fosseChiffres, has = k => fo.filter(f => f.type === k);
  let left;
  if (FC && (FC.items || []).length){ const max = Math.max(...FC.items.map(x => num(x.valeur) || 0)) || 1;
    left = `<div class="lv-panel lv-fo-main"><div class="lv-kicker">${esc(FC.titre || '')}</div><div class="lv-fo-bars">${FC.items.slice(0, 6).map((x, i) => `<div><span>${esc(x.nom)}</span><i><u style="width:${Math.max(0.8, (num(x.valeur) || 0) / max * 100).toFixed(1)}%;background:${i ? '#4A9FE0' : '#F2C43D'}"></u></i><b>${esc(x.texte || fr(num(x.valeur)))}</b></div>`).join('')}</div>
      ${(FC.stats || []).length ? `<div class="lv-fo-stats">${FC.stats.map((x, i) => `<div><b class="${i < 2 ? 'gold' : ''}">${esc(x.valeur)}</b><span>${esc(x.texte)}</span></div>`).join('')}</div>` : ''}${FC.source ? `<i class="lv-src">${esc(FC.source)}</i>` : ''}</div>`;
  } else left = `<div class="lv-fo-proofs">${fo.length ? fo.map(f => `<div class="lv-panel lv-fo-proof"><div class="lv-kicker gold">${esc(FOSSES[f.type] || f.type)}</div><p>${esc(f.preuve)}</p><i class="lv-src">${esc(f.source || '')}</i></div>`).join('') : '<div class="lv-nochart">Aucun fossé prouvé dans le dossier.</div>'}</div>`;
  const list = Object.entries(FOSSES).filter(([k]) => k !== 'aucun').map(([k, t]) => { const xs = has(k), unv = xs.length && xs.every(x => /non v[ée]rifi|d[ée]clar/i.test((x.preuve || '') + ' ' + (x.source || ''))), st = !xs.length ? '' : unv ? 'o' : 'g';
    return `<div class="lv-fo-li ${st}"><span>${st ? '✓' : ''}</span><div><b>${esc(t)}</b>${xs.length && FC ? `<em>${esc(xs[0].preuve)}</em>` : ''}</div></div>`; }).join('');
  return title('LE FOSSÉ', (FC && FC.sous_titre) || "Qu'est-ce qui la protège des concurrents ?") + need + `<div class="lv-fo">${left}<div class="lv-panel lv-fo-side"><div class="lv-kicker gold">LES 7 FOSSÉS POSSIBLES</div>${list}<p class="lv-sub">Vert = prouvé · or = déclaré, non vérifié · gris = pas de preuve.</p><div class="lv-row wrap">${extraitBtn(it, 4)}</div></div></div>`;
}
function cataHtml(it, need){
  const cs = ((it.dossier || {}).etape6_catalyseurs || []).slice(0, 6), n = Math.max(1, cs.length);
  const pc = x => { const k = plainTxt(x || ''); return /forte|elev|haute/.test(k) ? '#4FD1A5' : /moyen/.test(k) ? '#F2C43D' : '#8B93A0'; };
  const card = c => `<div class="lv-panel lv-ct-card"><div class="lv-ct-date">${esc(c.date || 'date ?')}</div><b>${esc(c.evenement)}</b><p>${esc(c.pourquoi_ca_peut_faire_monter || '')}</p>${c.probabilite ? `<span class="lv-ct-p">Probabilité : <b style="color:${pc(c.probabilite)}">${esc(c.probabilite)}</b></span>` : ''}<i class="lv-src">${esc(c.source || '')}</i></div>`;
  const cols = `grid-template-columns:repeat(${n},minmax(0,1fr))`;
  return title('CE QUI PEUT LA FAIRE REMONTER', 'Les rendez-vous des prochains mois') + need + `<div class="lv-ct">
    <div class="lv-ct-row top" style="${cols}">${cs.map((c, i) => i % 2 ? '<span></span>' : card(c)).join('')}</div>
    <div class="lv-ct-line" style="${cols}">${cs.map(() => '<span><i></i></span>').join('')}</div>
    <div class="lv-ct-row" style="${cols}">${cs.map((c, i) => i % 2 ? card(c) : '<span></span>').join('')}</div></div><div class="lv-row"><span class="lv-grow"></span>${extraitBtn(it, 6)}</div>`;
}
function risqueHtml(it, need){
  const rs = ((it.dossier || {}).etape7_risques || []).slice(0, 5), r1 = rs[0], others = rs.slice(1);
  if (!r1) return title('LE RISQUE N°1', '') + need;
  const B = btcTreasury(it) && navOf(it);
  let top;
  if (B && B.c && isNum(B.c.btcPointMort) && isNum(B.P)){
    const pm = B.c.btcPointMort, now = B.P, ach = (B.data && B.data.achats) || [], cost = ach.length ? ach[ach.length - 1][5] : null;
    const sm = String(r1.signal_a_surveiller || '').match(/(\d[\d\s  .]*)\s*\$/), sig = sm ? num(sm[1].replace(/[\s  .]/g, '')) : null;
    const max = Math.max(now, cost || 0) * 1.35, X = v => (v / max * 100).toFixed(1);
    const mk = (v, lab, col, up) => isNum(v) ? `<div class="lv-th-mk ${up ? 'up' : ''}" style="left:${X(v)}%"><i style="background:${col}"></i><b style="color:${col}">${usdC(v, 0)}</b><span>${esc(lab)}</span></div>` : '';
    top = `<div class="lv-panel lv-th"><div class="lv-th-head"><b class="neg">${sgn((pm / now - 1) * 100)}</b><span>C’est la baisse que le bitcoin peut encore encaisser avant que l’actif net des actionnaires tombe à zéro.</span></div>
      <div class="lv-th-bar"><div class="lv-th-grad" style="background:linear-gradient(90deg,#E5636B 0%,#E5636B ${X(pm)}%,#F0A23D ${X(sig || pm * 1.6)}%,#F2C43D ${X(now)}%,#4FD1A5 ${X(cost || now * 1.6)}%,#4FD1A5 100%)"></div>
        ${mk(pm, 'L’actif net vaut 0', '#E5636B', true)}${mk(sig, 'Signal d’alarme', '#F0A23D', false)}${mk(now, 'Aujourd’hui', '#F2C43D', true)}${mk(cost, 'Prix moyen payé par ' + it.nom, '#E9EBEE', false)}</div>
      <p class="lv-sub">${esc(r1.risque)} · ${esc(r1.chiffre_exposition || '')}</p><i class="lv-src">${esc(r1.source || '')} · bitcoin TradingView en direct</i></div>`;
  } else top = `<div class="lv-panel lv-rk1"><div class="lv-rk-n">1</div><div><h2>${esc(r1.risque)}</h2><p class="lv-rk-x">${esc(r1.chiffre_exposition || '')}</p><p>À surveiller : <b>${esc(r1.signal_a_surveiller || '?')}</b></p><i class="lv-src">${esc(r1.source || '')}</i></div></div>`;
  return title('LE RISQUE N°1', B ? String(r1.risque) + ' : jusqu’où peut-il tomber avant que l’action ne vaille plus rien ?' : 'Ce qui peut tout faire rater') + need + `<div class="lv-rk">${top}
    ${others.length ? `<div class="lv-rk-others" style="grid-template-columns:repeat(${others.length},minmax(0,1fr))">${others.map((r, i) => `<div class="lv-panel lv-rk-o"><span>${esc(r.rang || i + 2)}</span><div><b>${esc(r.risque)}</b><p>${esc(r.chiffre_exposition || '')}</p><em>À surveiller : ${esc(r.signal_a_surveiller || '?')}</em></div></div>`).join('')}</div>` : ''}
    <div class="lv-row"><span class="lv-grow"></span>${extraitBtn(it, 7)}</div></div>`;
}
// « Comment tourne la machine » d'une trésorerie bitcoin : schéma Bourse → société → coffre, et ce qui en ressort.
function btcMachineHtml(it, B, p){
  const c = B.c, d = B.data || {}, y = String(new Date().getFullYear()), ach = (d.achats || []).filter(a => String(a[0]).startsWith(y));
  const bought = ach.filter(a => a[1] > 0).reduce((t, a) => t + a[1], 0), sold = -ach.filter(a => a[1] < 0).reduce((t, a) => t + a[1], 0);
  const es = (p && p.etapes) || [], im = i => es[i] && es[i].f ? mediaUrl(es[i].f) : '', yld = d.bilan && d.bilan.btcYieldYtd;
  const node = (cx, img, col, t1, t2, id) => (img ? `<clipPath id="${id}"><circle cx="${cx}" cy="150" r="92"/></clipPath><image href="${esc(img)}" x="${cx - 92}" y="58" width="184" height="184" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` : `<circle cx="${cx}" cy="150" r="92" fill="#1B2128"/>`)
    + `<circle cx="${cx}" cy="150" r="92" fill="none" stroke="${col}" stroke-width="4"/><text x="${cx}" y="275" text-anchor="middle" font-size="20" font-weight="700" fill="#E9EBEE">${t1}</text><text x="${cx}" y="299" text-anchor="middle" font-size="15" fill="#8B93A0">${t2}</text>`;
  const svg = `<svg viewBox="0 0 1000 480" width="100%" height="100%" class="lv-mc-svg"><defs><marker id="lvA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#F2C43D"/></marker><marker id="lvR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E5636B"/></marker></defs>
    ${node(150, im(0), '#4A9FE0', 'LES INVESTISSEURS', 'achètent en Bourse', 'lvC1')}${node(500, im(1), '#F2C43D', esc(it.nom.toUpperCase()), 'lève et achète', 'lvC2')}
    <circle cx="850" cy="150" r="92" fill="#F2C43D"/><text x="850" y="142" text-anchor="middle" font-family="Anton" font-size="44" fill="#0D1013">${fr(c.btc)}</text><text x="850" y="178" text-anchor="middle" font-size="19" font-weight="700" fill="#0D1013">BTC au coffre</text>
    <text x="850" y="275" text-anchor="middle" font-size="20" font-weight="700" fill="#E9EBEE">LE COFFRE</text><text x="850" y="299" text-anchor="middle" font-size="15" fill="#8B93A0">gardé, presque jamais vendu</text>
    <path d="M250 130 L398 130" stroke="#F2C43D" stroke-width="4" marker-end="url(#lvA)"/><text x="324" y="112" text-anchor="middle" font-size="17" font-weight="700" fill="#F2C43D">① lever de l’argent</text><text x="324" y="160" text-anchor="middle" font-size="13" fill="#8B93A0">actions + crédit</text>
    <path d="M600 130 L748 130" stroke="#F2C43D" stroke-width="4" marker-end="url(#lvA)"/><text x="674" y="112" text-anchor="middle" font-size="17" font-weight="700" fill="#F2C43D">② acheter du BTC</text><text x="674" y="160" text-anchor="middle" font-size="13" fill="#8B93A0">${fr(bought)} BTC en ${y}</text>
    <path d="M500 330 C500 430 160 430 150 330" fill="none" stroke="#E5636B" stroke-width="4" marker-end="url(#lvR)"/><text x="325" y="455" text-anchor="middle" font-size="17" font-weight="700" fill="#E5636B">③ payer ≈ ${fr(c.chargesAn / 1e9, 2)} Md$ par an de dividendes et d’intérêts</text>
    ${sold ? `<path d="M850 330 C850 400 640 400 590 360" fill="none" stroke="#E5636B" stroke-width="3" stroke-dasharray="7 6" marker-end="url(#lvR)"/><text x="760" y="425" text-anchor="middle" font-size="15" fill="#E5636B">${fr(sold)} BTC vendus en ${y}</text>` : ''}</svg>`;
  const ch = p && p.chiffre, en = p && p.encart;
  return title(String((p && p.titre) || 'COMMENT TOURNE LA MACHINE').toUpperCase(), 'L’argent entre par la Bourse, devient du bitcoin, et coûte des dividendes chaque année.') + `<div class="lv-mc"><div class="lv-panel lv-mc-main">${svg}</div><div class="lv-mc-side">
    ${isNum(yld) ? `<div class="lv-panel"><div class="lv-kicker">④ LE SCORE QUI COMPTE</div><div class="lv-mc-v ${yld < 0 ? 'neg' : 'pos'}">${sgn(yld, 1)}</div><p>de bitcoin par action depuis le 1er janvier (« BTC Yield »).</p></div>` : ''}
    ${ch ? `<div class="lv-panel"><div class="lv-kicker">${esc(String(ch.label || '').toUpperCase())}</div><div class="lv-mc-v gold">${esc(ch.valeur || '')}</div><p>${esc(ch.texte || '')}</p></div>` : ''}
    ${en ? `<div class="lv-panel lv-mc-warn"><div class="lv-kicker" style="color:#E5636B">${esc(String(en.titre || '').toUpperCase())}</div><p>${esc(en.texte || '')}</p></div>` : ''}
    <i class="lv-src">strategy.com (registre des achats, bilan) · photos : ${esc([es[0] && es[0].credit, es[1] && es[1].credit].filter(Boolean).join(' · '))}</i></div></div>`;
}
// « Qui la dirige » avec un écart capital / votes (management.votes) : grande photo du fondateur, deux barres, l'équipe en petit.
function mgmtVotesHtml(it, M){
  const V = M.votes, ds = M.dirigeants || [], hero = ds.find(x => x.f) || ds[0], team = ds.filter(x => x !== hero).slice(0, 3), A = M.actionnariat || {};
  const bar = (lab, v, col) => `<div class="lv-mv-bar"><div class="lv-row"><span>${esc(lab)}</span><span class="lv-grow"></span><b style="color:${col}">${fr(v, 1)} %</b></div><i><u style="width:${Math.min(100, v)}%;background:${col}"></u></i></div>`;
  const holder = (A.notifies || [])[0];
  return title(String(M.titre || 'QUI LA DIRIGE, QUI LA POSSÈDE').toUpperCase(), M.sous_titre || '') + `<div class="lv-mv">
    <figure class="lv-mv-hero" ${hero && hero.f ? `style="background-image:url('${esc(mediaUrl(hero.f))}')"` : ''}><figcaption><b>${esc(hero ? hero.nom : '')}</b><span>${esc(hero ? [hero.role, hero.depuis].filter(Boolean).join(' · ') : '')}</span><span>${esc(hero ? hero.parcours || '' : '')}</span>${hero && hero.credit ? `<i class="lv-src">${esc(hero.credit)}</i>` : ''}</figcaption></figure>
    <div class="lv-mv-main"><div class="lv-panel lv-mv-votes"><div class="lv-kicker">CE QU’IL POSSÈDE, CE QU’IL DÉCIDE</div>${bar('Part du capital', V.capital, '#4A9FE0')}${bar('Part des votes', V.votes, '#F2C43D')}${V.texte ? `<p>${esc(V.texte)}</p>` : ''}</div>
      <div class="lv-mv-team">${team.map(x => `<div class="lv-panel"><i>${esc(String(x.nom || '?').split(/\s+/).map(w => w.charAt(0)).join('').slice(0, 2))}</i><b>${esc(x.nom)}</b><span>${esc([x.role, x.depuis].filter(Boolean).join(' · '))}</span><p>${esc(x.achats || x.parcours || '')}</p></div>`).join('')}
        ${holder ? `<div class="lv-panel"><i>★</i><b>${esc(holder.nom)}</b><span>1er actionnaire déclaré</span><p>${esc(holder.part || '')} · ${esc(holder.detail || '')}</p></div>` : ''}</div>
      ${A.source ? `<i class="lv-src">${esc(A.source)}</i>` : ''}</div></div>`;
}
function stepHtml(it, tv, spx){
  const d = it.dossier || {}, L = it.live, n = ui.step;
  if (n === 'metier' && it.metierPlus){
    const m = d.etape1_metier || {}, mp = it.metierPlus, COL = ['#F2C43D', '#4A9FE0', '#4FD1A5', '#E5636B', '#8B7FE8', '#C9CED6'];
    const poles = (mp.poles || []).slice(0, 3), pos = (mp.position || []).slice(0, 3), rg = mp.regions;
    return title('CE QUE FAIT ' + it.nom.toUpperCase(), mp.une_phrase || m.une_phrase || '') + `<div class="lv-split"><div class="grow lv-mp-poles" style="grid-template-columns:repeat(${poles.length || 1},minmax(0,1fr))">${poles.map((p, i) => { const ss = p.sous || [];
        return `<div class="lv-panel lv-mp-pole">${p.f ? `<figure data-lv="lb-open" data-i="${Math.max(0, imgsFor(it, 'metier').findIndex(x => x.f === p.f))}"><img src="${esc(mediaUrl(p.f))}" alt="${esc(p.nom)}"></figure>` : ''}
          <div class="lv-mp-head"><div><div class="lv-kicker gold">MÉTIER ${i + 1}</div><h2 class="lv-anton">${esc(String(p.nom || '').toUpperCase())}</h2><p class="lv-sub">${esc(p.quoi || '')}</p></div>
          <div class="lv-mp-pct"><b>${esc(p.part || '')}</b><span>${esc(p.ca || '')}</span></div></div>
          ${ss.length ? `<div class="lv-mp-bar">${ss.map((x, j) => `<i style="flex:${num(x.part) || 1};background:${COL[j % COL.length]}"></i>`).join('')}</div>
          <div class="lv-mp-rows">${ss.map((x, j) => `<div class="lv-mp-row"><span class="dot" style="background:${COL[j % COL.length]}"></span><div><b>${esc(x.nom)}</b> <em>${esc(x.part != null ? x.part + ' %' : '')}</em><p>${esc(x.detail || '')}</p></div></div>`).join('')}</div>` : ''}
          ${p.source ? `<i class="lv-mp-src">${esc(p.source)}</i>` : ''}</div>`; }).join('')}</div>
      <div class="lv-panel side"><div class="lv-kicker gold">SA PLACE DANS LE MONDE</div>${pos.map(x => `<div class="lv-mp-pos"><b>${esc(x.valeur || '')}</b><p>${esc(x.texte || '')}</p></div>`).join('')}
        ${rg && (rg.items || []).length ? `<div class="lv-kicker gold">${esc(rg.titre || 'OÙ ELLE VEND')}</div><div class="lv-mp-rg">${rg.items.map(x => `<div><span>${esc(x.nom)}</span><i><u style="width:${Math.min(100, num(x.part) || 0)}%"></u></i><b>${esc(x.part != null ? x.part + ' %' : '')}</b></div>`).join('')}</div>` : ''}
        ${bubble('metier', mp.bulle || 'Avant les chiffres, on comprend ce qu’elle vend.')}</div></div>`;
  }
  if (n === 'acquisitions'){
    // Acquisitions ET cessions marquantes (paquet « complement » du skill prompt-live). Peut rester vide : on le dit, sans inventer.
    const da = (it.dossier || {}).acquisitions, A = it.acquisitions || (da ? { titre: 'Ses acquisitions', strategie: da.strategie_en_une_phrase || '', vide: da.strategie_en_une_phrase || '',
      items: (da.operations || []).filter(x => x && x.nom).map(x => ({ annee: x.annee, type: x.type, nom: x.nom, montant: [x.montant, x.multiple].filter(v => v && !/inconnu/i.test(v)).join(' · '), quoi: x.quoi, resultat: x.resultat, credit: x.source })) } : null);
    const xs = A ? (A.items || []).slice(0, 5) : [];
    if (!A) return title('SES ACQUISITIONS', '') + `<div class="lv-nochart">Pas encore recherché. Avant le live : donne le dossier ChatGPT à Claude (skill « prompt live »).</div>`;
    const TY = { achat: ['ACHAT', '#4FD1A5'], vente: ['VENTE', '#E5636B'], en_cours: ['EN COURS', '#F2C43D'], fusion: ['FUSION', '#4A9FE0'] };
    const cards = xs.map((x, i) => { const ty = TY[x.type] || TY.achat;
      return `<div class="lv-acq-card" style="border-top:4px solid ${ty[1]}">${x.f ? `<figure data-lv="lb-open" data-i="${Math.max(0, imgsFor(it, 'acquisitions').findIndex(y => y.f === x.f))}"><img src="${esc(mediaUrl(x.f))}" alt="${esc(x.nom)}"></figure>` : `<div class="lv-acq-noimg" style="color:${ty[1]}">${esc(x.annee || '')}</div>`}
        <div class="lv-acq-txt"><div class="lv-row"><span class="lv-acq-ty" style="background:${ty[1]}">${ty[0]}</span>${x.f ? `<span class="lv-acq-year">${esc(x.annee || '')}</span>` : ''}</div>
        <h3>${esc(x.nom || '')}</h3>${x.montant ? `<div class="lv-acq-amt">${esc(x.montant)}</div>` : ''}<p>${esc(x.quoi || '')}</p>${x.resultat ? `<p class="lv-acq-res">→ ${esc(x.resultat)}</p>` : ''}${x.credit ? `<i>${esc(x.credit)}</i>` : ''}</div></div>`; }).join(`<div class="lv-acq-arrow" aria-hidden="true">→</div>`);
    return title(String(A.titre || 'SES ACQUISITIONS').toUpperCase(), A.sous_titre || '')
      + (xs.length ? `<div class="lv-acq">${cards}</div>` : `<div class="lv-nochart">${esc(A.vide || 'Pas d’acquisition marquante : elle grandit seule.')}</div>`)
      + `<div class="lv-proc-foot">${A.chiffre ? `<div class="lv-panel lv-proc-chiffre"><div class="lv-kicker gold">${esc(A.chiffre.label || '')}</div><div class="lv-proc-big">${esc(A.chiffre.valeur || '')}</div><p>${esc(A.chiffre.texte || '')}</p></div>` : ''}
        ${A.strategie ? `<div class="lv-panel lv-proc-encart"><div><div class="lv-kicker gold">SA STRATÉGIE</div><p>${esc(A.strategie)}</p></div></div>` : ''}
        ${bubble('acquisitions', A.bulle || 'Acheter, c’est facile. Bien acheter, c’est rare.')}</div>`;
  }
  if (n === 'produits'){
    const ps = (it.produits || []).slice(0, 8);
    if (!ps.length) return title('CE QUE VEND ' + it.nom.toUpperCase(), '') + `<div class="lv-nochart">Pas encore de produits. Avant le live : donne le dossier ChatGPT à Claude (skill « prompt live »).</div>`;
    const cols = ps.length > 6 ? 4 : ps.length > 4 ? 3 : ps.length, PF = it.produitsFile;
    const file = PF && (PF.items || []).length ? `<div class="lv-panel lv-pf"><div class="lv-kicker gold">${esc(String(PF.titre || 'QUI EST PAYÉ EN PREMIER').toUpperCase())}</div><div class="lv-pf-stack">${PF.items.map((x, i) => `<div style="flex:${num(x.poids) || 1};background:${x.couleur || ['#3A4350', '#2E6FA8', '#4A9FE0', '#6FB4EA', '#94C8F0', '#B9DBF5', '#F2C43D'][i % 7]};color:${i ? '#0D1013' : '#E9EBEE'}"><span>${esc(x.nom)}</span><b>${esc(x.valeur || '')}</b></div>`).join('')}</div>${PF.texte ? `<p>${esc(PF.texte)}</p>` : ''}${PF.source ? `<i class="lv-src">${esc(PF.source)}</i>` : ''}</div>` : '';
    return title('CE QUE VEND ' + it.nom.toUpperCase() + (PF ? '' : ', CONCRÈTEMENT'), PF ? (PF.sous_titre || 'Chaque titre a son rendement et sa place dans la file.') : 'Les familles de produits, leurs marques et qui les achète.')
      + (file ? '<div class="lv-pf-wrap">' : '') + `<div class="lv-prod" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${ps.map(x => `<div class="lv-prod-card${x.f ? '' : ' noimg'}"><figure${x.f ? ` data-lv="lb-open" data-i="${Math.max(0, imgsFor(it, 'produits').findIndex(y => y.f === x.f))}"` : ''}>${x.f ? `<img src="${esc(mediaUrl(x.f))}" alt="${esc(x.nom)}"${x.fit === 'contain' ? ' class="contain"' : ''}>` : ''}${x.pole ? `<span class="lv-prod-pole">${esc(x.pole)}</span>` : ''}${x.part ? `<span class="lv-prod-part">${esc(x.part)}</span>` : ''}</figure>
        <div class="lv-prod-txt"><h3>${esc(x.nom)}</h3>${x.marques ? `<div class="lv-prod-brand">${esc(x.marques)}</div>` : ''}<p>${esc(x.usage || '')}</p>${x.clients ? `<p class="lv-prod-cli">→ ${esc(x.clients)}</p>` : ''}</div></div>`).join('')}</div>` + (file ? file + '</div>' : '');
  }
  if (n === 'metier'){
    const m = d.etape1_metier || {}, xs = imgsFor(it, 'metier').slice(0, 4), cls = 'lv-mosaic n' + xs.length;
    return title('CE QUE FAIT ' + it.nom.toUpperCase(), m.une_phrase || '') + `<div class="lv-split"><div class="grow ${cls}">${xs.length ? xs.map((x, i) => `<figure data-lv="lb-open" data-i="${i}"><img src="${esc(mediaUrl(x.f))}" alt="${esc(x.quoi)}"><figcaption>${esc(x.quoi)}${x.credit ? `<i>${esc(x.credit)}</i>` : ''}</figcaption></figure>`).join('')
        : `<div class="lv-nochart">Aucun visuel. Avant le live : donne le dossier ChatGPT à Claude (« complète les images du live »), ou ajoute tes images en mode préparation.</div>`}</div>
      <div class="lv-panel side"><div class="lv-kicker gold">EN 3 MOTS</div><div class="lv-words">${(m.trois_mots || []).filter(Boolean).map(w => `<span>${esc(w)}</span>`).join('')}</div>
        <div class="lv-kicker gold">COMMENT ELLE GAGNE DE L'ARGENT</div><p class="lv-big">${esc(m.comment_elle_gagne || '')}</p>
        <div class="lv-row wrap">${extraitBtn(it, 1)}</div>${bubble('metier', 'Avant les chiffres, on comprend ce qu’elle vend.')}</div></div>`;
  }
  if (n === 'process'){
    const p = procOf(it), es = p ? p.etapes.slice(0, 6) : [];
    if (btcTreasury(it)){ const B = navOf(it); if (B && B.c) return btcMachineHtml(it, B, p); }
    if (!es.length) return title('COMMENT ' + it.nom.toUpperCase() + ' FABRIQUE', '') + `<div class="lv-nochart">Pas encore de procédé. Avant le live : demande à Claude « explique le procédé de ${esc(it.nom)} dans le live ».</div>`;
    const ch = p.chiffre, en = p.encart;
    return title(String(p.titre || ('COMMENT ' + it.nom + ' FABRIQUE')).toUpperCase(), p.sous_titre || '')
      + `<div class="lv-proc" style="grid-template-columns:repeat(${es.length},minmax(0,1fr))">${es.map((e, i) => `<div class="lv-proc-card${e.f ? '' : ' noimg'}">
          <figure${e.f ? ` data-lv="lb-open" data-i="${Math.max(0, imgsFor(it, 'process').findIndex(x => x.f === e.f))}"` : ''}>${e.f ? `<img src="${esc(mediaUrl(e.f))}" alt="${esc(e.titre)}">` : ''}<span class="lv-proc-n">${i + 1}</span>${i < es.length - 1 ? '<span class="lv-proc-arrow" aria-hidden="true">➜</span>' : ''}</figure>
          <div class="lv-proc-txt"><h3>${esc(e.titre)}</h3><p>${esc(e.texte)}</p>${e.credit ? `<i>${esc(e.credit)}</i>` : ''}</div></div>`).join('')}</div>`
      + `<div class="lv-proc-foot">${ch ? `<div class="lv-panel lv-proc-chiffre"><div class="lv-kicker gold">${esc(ch.label || '')}</div><div class="lv-proc-big">${esc(ch.valeur || '')}</div><p>${esc(ch.texte || '')}</p></div>` : ''}
          ${en ? `<div class="lv-panel lv-proc-encart">${en.f ? `<img src="${esc(mediaUrl(en.f))}" alt="${esc(en.titre || '')}">` : ''}<div><div class="lv-kicker gold">${esc(en.titre || '')}</div><p>${esc(en.texte || '')}</p>${en.credit ? `<i>${esc(en.credit)}</i>` : ''}</div></div>` : ''}
          ${bubble('process', p.bulle || 'Ce qu’on extrait, ce qu’on jette : c’est là que se font les coûts.')}</div>`;
  }
  if (n === 'solidite' || n === 'histo') return solidHtml(it, n);
  if (n === 'management') return mgmtHtml(it);
  if (n === 'secteur' || n === 'chaine' || n === 'branches') return introHtml(n, saisonOf(it), it);
  const need = !it.dossier && ![1, 8].includes(n) ? `<div class="lv-warn">Pas de dossier ChatGPT importé pour cette entreprise : cette étape sera vide.</div>` : '';
  if (n === 1){
    const m = d.etape1_metier || {}, sx = stats(tv, spx), w = tv && sliceYears(tv.weekly, ui.range), opp = L.vote1;
    return `<div class="lv-s1"><div class="lv-inl">${logo(it, 96)}<div><h1 class="lv-huge">${esc(it.nom.toUpperCase())}</h1><p class="lv-lead">${esc(m.une_phrase || '')}</p></div></div>
      <div class="lv-tiles">${capTxt(it.sym) ? tile('Capitalisation', capTxt(it.sym)) : ''}${tile('Depuis son record', sgn(sx.chute), 'neg')}${tile('Dans la régression 10 ans', isNum(sx.sigma) ? (sx.sigma >= 0 ? '+' : '−') + fr(Math.abs(sx.sigma), 1) + ' σ' : '—', sx.sigma < 0 ? 'neg' : 'pos')}${tile('1 an vs S&P 500', sgn(sx.rel, 0, ' pts'), sx.rel < 0 ? 'neg' : 'pos')}</div></div>
      <div class="lv-split"><div class="lv-panel grow"><div class="lv-row lv-legend"><span><i class="w"></i>Cours (hebdo)</span><span><i class="r"></i>Régression ±2σ</span><span><i class="b"></i>±1σ</span><span class="lv-grow"></span>${[1, 3, 5, 10, 0].map(y => `<button class="lv-seg ${ui.range === y ? 'on' : ''}" data-lv="range" data-y="${y}">${y ? y + 'a' : 'Max'}</button>`).join('')}</div>
        ${tv ? chartSvg(w, { reg: true, h: 470, label: 'Cours et régression linéaire' }) : '<div class="lv-nochart">Chargement des cours TradingView…</div>'}<p class="lv-sub">Trace tes couloirs avec le stylo d'écran (Alt+D).</p></div>
      <div class="lv-panel side"><div class="lv-kicker gold">EN 3 MOTS</div>
        ${(m.trois_mots || []).filter(Boolean).length ? `<div class="lv-words">${m.trois_mots.filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
        ${bubble('pari', 'Tout le monde la fuit. Moi, je flaire quelque chose…')}<div class="lv-row wrap">${extraitBtn(it, 1)}</div></div></div>`;
  }
  if (n === 2){
    const dv = (d.etape2_devinettes || []).slice(0, 3);
    return title('DEVINE LE CHIFFRE', 'Tapez votre réponse dans le chat. Le plus proche gagne.') + need + `<div class="lv-g3">${dv.map((q, i) => { const on = !!L.rev[i];
      return `<div class="lv-panel"><div class="lv-kicker gold">QUESTION ${i + 1}</div><p class="lv-q">${esc(q.question)}</p><div class="lv-reveal">${on ? `<b>${esc(q.reponse)} ${esc(q.unite || '')}</b>` : '<span>?</span>'}</div>
        ${on ? `<p class="lv-sub big">${esc(q.comparaison_parlante || '')}</p><div class="lv-src">${esc(q.source || '')}</div>` : ''}<button class="lv-btn gold wide" data-lv="rev" data-i="${i}">${on ? 'Cacher' : 'Révéler'}</button></div>`; }).join('')}</div>${bubble('devine', 'À vous de jouer. Moi, je connais déjà la réponse.')}`;
  }
  if (n === 3) return pourquoiHtml(it, need);
  if (n === 4) return fosseHtml(it, need);
  if (n === 5) return valoHtml(it, tv);
  if (n === 6) return cataHtml(it, need);
  if (n === 7) return risqueHtml(it, need);
  if (n === 8){
    const w = tv && sliceYears(tv.weekly, ui.techRange), sx = stats(tv, null), T8 = L.tech || {};
    const checks = [['sous200', 'Sous la moyenne 200 semaines', sx.sous200], ['creux', 'Double creux sur un support'], ['couloir', 'Sortie du couloir baissier'], ['cou', 'Ligne de cou cassée en clôture hebdo']];
    const sig = [['pas_encore', 'PAS ENCORE', '#E5636B'], ['presque', 'PRESQUE', '#F2C43D'], ['signal', "SIGNAL D'ENTRÉE", '#4FD1A5']];
    return title('QUAND ENTRER ?', 'Le fondamental dit quoi. Le graphique dit quand.') + `<div class="lv-split"><div class="lv-panel grow"><div class="lv-row lv-legend"><span><i class="w"></i>Cours hebdo</span><span><i class="v"></i>Moyenne 200 semaines</span><span class="lv-grow"></span>${[1, 2, 5].map(y => `<button class="lv-seg ${ui.techRange === y ? 'on' : ''}" data-lv="trange" data-y="${y}">${y}a</button>`).join('')}</div>
      ${tv ? chartSvg(w, { sma: true, full: tv.weekly, h: 500, label: 'Cours et moyenne 200 semaines' }) : '<div class="lv-nochart">Chargement des cours TradingView…</div>'}<p class="lv-sub">Trace supports, couloir et ligne de cou au stylo (Alt+D).</p></div>
      <div class="lv-panel side"><div class="lv-kicker gold">MA CHECK-LIST TECHNIQUE</div>${checks.map(([k, t, auto]) => { const on = auto != null ? auto : !!T8[k]; return `<button class="lv-check ${on ? 'on' : ''}" data-lv="tech" data-k="${k}" ${auto != null ? 'disabled title="Calculé sur TradingView"' : ''}><span class="lv-mark">${on ? '✓' : ''}</span>${esc(t)}${auto != null ? ' <i class="lv-src">(auto)</i>' : ''}</button>`; }).join('')}
        <div class="lv-kicker gold" style="margin-top:12px">SIGNAL</div><div class="lv-sig">${sig.map(([k, t, c]) => `<button class="lv-seg ${L.signal === k ? 'on' : ''}" style="${L.signal === k ? 'background:' + c + ';color:#101216' : ''}" data-lv="signal" data-k="${k}">${t}</button>`).join('')}</div>
        ${bubble('technique', isNum(sx.m200) ? 'Moyenne 200 semaines : ' + fr(sx.m200, 2) + '. Cours : ' + fr(sx.last, 2) + '.' : 'Patience : on attend que le graphique confirme.')}</div></div>`;
  }
  if (n === 9) return scoreHtml(it);
  return verdictHtml(it, tv);
}
// Cyclique : base et dette par action tirées de TradingView (séries annuelles, CA 12 mois, dette nette, actions).
function cyclicOf(tv){
  const d = tv && tv.snap; if (!d || !window.VALO_MULTIPLES || !window.VALO_MULTIPLES.cyclicFcf7) return null;
  return window.VALO_MULTIPLES.cyclicFcf7({ n: 10, fcfH: d.free_cash_flow_fy_h, caH: d.total_revenue_fy_h, fy: parseInt(d.fiscal_period_fy, 10), caActuel: d.total_revenue_ttm,
    detteNette: isNum(d.net_debt_fq) ? d.net_debt_fq : null, actions: d.total_shares_outstanding_fundamental || d.total_shares_outstanding });
}
function valoBase(it, tv, T){
  // Cyclique : FCF TradingView déjà après intérêts payés -> pas de dette retirée (sinon comptée deux fois), sauf saisie à la main.
  if (T.nav){ const n = navOf(it); return { base: n ? n.navPS : null, dette: 0, cyc: null, nav: n }; }
  if (T.auto){ const c = cyclicOf(tv), man = num(it.prep.dette); return { base: c && c.fcfNormPS, dette: isNum(man) ? man : 0, cyc: c, man: isNum(man) }; }
  return { base: num(it.prep.base), dette: T.dette ? (num(it.prep.dette) || 0) : 0, cyc: null };
}
// Valorisation de l'onglet VALORISATION (2026-11-22, demande de l'utilisateur) : si elle existe pour l'entreprise, l'étape 5
// la reprend telle quelle (réglages en cours `objectifsFile.courant[nom][méthode]`, sinon dernier objectif enregistré) ; sinon,
// ou si « Refaire en direct » est choisi (`live.valoLive`), on revient au calcul du live. Rien n'est écrit dans l'onglet Valorisation.
const VALO_METH = { fcf: 'Free cash-flow', ocf: 'Flux de trésorerie (OCF)', per: 'PER', ev: 'EV/EBITDA', pb: 'P/B (actif net)' };
function valoTabEntries(it){
  const C = (typeof objectifsFile !== 'undefined' && objectifsFile && objectifsFile.courant) || {}, S = (typeof objectifsStore !== 'undefined' && objectifsStore) || {};
  const k = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(the|group|groupe|company|inc|ltd|ag|sa|se|nv|asa|plc|corp|holdings?)\b/g, '').replace(/[^a-z0-9+]+/g, ' ').trim();
  const me = k(it.nom), find = o => Object.keys(o).find(n => n === it.nom) || Object.keys(o).find(n => k(n) === me && me);
  const out = {}, cn = find(C), sn = find(S);
  if (cn) Object.entries(C[cn] || {}).forEach(([m, v]) => { if (v && v.scenarios) out[m] = { sc: v.scenarios, at: v.at, src: 'courant' }; });
  if (sn) (S[sn] || []).forEach(o => { const m = o.metric || 'fcf'; if (!out[m] && o.scenarios) out[m] = { sc: o.scenarios, at: o.date, src: 'objectif' }; });
  return out;
}
function valoFromTab(it, tv){
  const E = valoTabEntries(it), ms = Object.keys(E).filter(m => VALO_METH[m]); if (!ms.length) return null;
  const L = it.live || {}, m = ms.includes(L.valoMeth) ? L.valoMeth : ms.sort((a, b) => String(E[b].at || '').localeCompare(String(E[a].at || '')))[0], e = E[m];
  const sc = e.sc, base = [sc.realiste, sc.pessimiste, sc.optimiste].map(s => s && num(s.fcf)).find(isNum);
  if (!isNum(base)) return null;
  // Dette : EV/EBITDA = dette nette TradingView par action (comme l'onglet) ; free cash-flow = rien (déjà après intérêts).
  const s = tv && tv.snap, sh = s && (s.total_shares_outstanding_fundamental || s.total_shares_outstanding), dette = m === 'ev' && s && isNum(s.net_debt_fq) && sh ? s.net_debt_fq / sh : 0;
  const px = k => sc[k] && isNum(num(sc[k].multiple)) ? Math.max(0, (isNum(num(sc[k].fcf)) ? num(sc[k].fcf) : base) * num(sc[k].multiple) - dette) : null;
  return { meth: m, meths: ms, at: e.at, src: e.src, base, dette, mult: { pp: num((sc.pessimiste || {}).multiple), pr: num((sc.realiste || {}).multiple), po: num((sc.optimiste || {}).multiple) },
    pp: px('pessimiste'), pr: px('realiste'), po: px('optimiste') };
}
function valoResult(it, tv){
  const tab = !(it.live && it.live.valoLive) && valoFromTab(it, tv);
  if (tab && isNum(tab.pr)){ const cours = coursOf(tv);
    return { pp: isNum(tab.pp) ? tab.pp : tab.pr, pr: tab.pr, po: tab.po, cours, type: 'onglet', meth: tab.meth, mp: tab.mult.pp, mr: tab.mult.pr, ccy: (tv && tv.snap && tv.snap.currency) || (tv && tv.weekly && tv.weekly.ccy) || '' }; }
  return valoResultLive(it, tv);
}
function valoResultLive(it, tv){
  const L = it.live, def = valoDefaults(it), V = Object.assign({ type: def.type, mp: def.mp, mr: def.mr }, L.valo || {}), T = TYPES_VALO[V.type] || TYPES_VALO.cash_regulier;
  const { base, dette } = valoBase(it, tv, T), cours = coursOf(tv);
  if (T.nav && btcTreasury(it)){ const B = navOf(it), sc = B && B.c && btcScen(B);
    if (sc && isNum(sc.pr)) return { pp: sc.pp, pr: sc.pr, po: sc.po, cours, type: V.type, mp: sc.S.pess.m, mr: sc.S.real.m, ccy: 'USD' }; }
  if (!isNum(base)) return null;
  const pp = Math.max(0, base * V.mp - dette), pr = Math.max(0, base * V.mr - dette);
  return { pp, pr, cours, type: V.type, mp: V.mp, mr: V.mr, ccy: (tv && tv.snap && tv.snap.currency) || (tv && tv.weekly && tv.weekly.ccy) || '' };
}
function valoTabHtml(it, tv, tab){
  const r = valoResult(it, tv), cours = r && r.cours, cur = r ? ccySym(r.ccy) : '', f = v => isNum(v) ? fr(v, v < 20 ? 2 : 0) + ' ' + cur : '—';
  const pot = v => isNum(v) && isNum(cours) && cours > 0 ? sgn((v / cours - 1) * 100) + ' vs le cours' : '';
  const yrs = [1, 2, 3, 5, 10].includes(ui.valoYrs) ? ui.valoYrs : 3, w = tv && sliceYears(tv.weekly, yrs);
  const ecart = isNum(cours) && isNum(tab.pr) && tab.pr > 0 ? (cours / tab.pr - 1) * 100 : null;
  const verdict = !isNum(ecart) ? '' : ecart >= 15 ? ['TROP CHÈRE ?', '#E5636B'] : ecart <= -15 ? ['EN SOLDE ?', '#4FD1A5'] : ['AU JUSTE PRIX ?', '#F2C43D'];
  const chart = w ? chartSvg(w, { h: 470, label: 'Cours et prix justes', dot: '#E9EBEE', band: { pp: tab.pp, pr: tab.pr, po: tab.po },
    lines: [{ v: tab.po, color: '#4FD1A5', label: 'Optimiste ' + f(tab.po) }, { v: tab.pr, color: '#F2C43D', label: 'Réaliste ' + f(tab.pr) }, { v: tab.pp, color: '#E5636B', label: 'Pessimiste ' + f(tab.pp) }] })
    : '<div class="lv-nochart">Chargement du cours…</div>';
  const card = (lab, col, v, m) => `<div class="lv-panel" style="border-left:4px solid ${col};padding:10px 14px"><div class="lv-row"><div class="lv-kicker" style="color:${col}">${lab}</div><span class="lv-grow"></span><b class="lv-anton" style="font-size:30px">${f(v)}</b></div>
    <p class="${isNum(v) && isNum(cours) ? (v >= cours ? 'pos' : 'neg') : ''}" style="margin:2px 0;font-weight:700">${pot(v)}</p><p class="lv-sub" style="margin:0">${isNum(m) ? fr(tab.base, 2) + ' × ' + fr(m, 1) + (tab.dette > 0 ? ' − ' + fr(tab.dette, 2) + ' de dette nette' : tab.dette < 0 ? ' + ' + fr(-tab.dette, 2) + ' de trésorerie nette' : '') : ''}</p></div>`;
  const quand = tab.at ? new Date(tab.at).toLocaleDateString('fr-FR') : '';
  const pill = (on, attr, txt) => `<button class="lv-seg ${on ? 'on' : ''}" ${attr}>${txt}</button>`;
  return title('COMBIEN ELLE VAUT', 'Ma valorisation, faite avant le live.') + `
    <div class="lv-split"><div class="lv-panel grow"><div class="lv-row lv-legend" style="gap:6px;flex-wrap:wrap">
        ${tab.meths.map(m => pill(m === tab.meth, `data-lv="vmeth" data-k="${m}"`, esc(VALO_METH[m]))).join('')}<span class="lv-grow"></span>
        ${[1, 2, 3, 5, 10].map(y => pill(y === yrs, `data-lv="vyrs" data-y="${y}"`, y + ' an' + (y > 1 ? 's' : ''))).join('')}</div>
      <div class="lv-vchart">${chart}</div>
      <div class="lv-row" style="margin-top:6px"><span class="lv-sub">Reprise de l'onglet Valorisation · ${esc(VALO_METH[tab.meth])}${quand ? ' · ' + (tab.src === 'courant' ? 'réglée le ' : 'objectif du ') + quand : ''}</span><span class="lv-grow"></span><button class="lv-btn sm" data-lv="vlive">Refaire en direct</button></div></div>
      <div class="side" style="display:flex;flex-direction:column;gap:10px;width:300px">
        ${verdict ? `<div class="lv-panel center" style="border:2px solid ${verdict[1]};padding:12px"><h2 class="lv-anton" style="color:${verdict[1]};font-size:38px;margin:0">${verdict[0]}</h2><p class="big" style="margin:4px 0 0">Cours ${f(cours)} · ${sgn(ecart)} vs mon prix juste</p></div>` : ''}
        ${card('OPTIMISTE', '#4FD1A5', tab.po, tab.mult.po)}${card('RÉALISTE', '#F2C43D', tab.pr, tab.mult.pr)}${card('PESSIMISTE', '#E5636B', tab.pp, tab.mult.pp)}</div></div>`;
}
function valoHtml(it, tv){
  const tabV = !(it.live && it.live.valoLive) && valoFromTab(it, tv);
  if (tabV && isNum(tabV.pr)) return valoTabHtml(it, tv, tabV);
  { const L0 = it.live, d0 = valoDefaults(it), V0 = Object.assign({ type: d0.type }, L0.valo || {});
    if ((TYPES_VALO[V0.type] || {}).nav && btcTreasury(it)){ const B = navOf(it); return B && B.c ? btcValoHtml(it, tv, B) : btcWait('COMBIEN ELLE VAUT ?', ''); } }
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
  return title('COMBIEN ELLE VAUT, EN GROS', 'On ne cherche pas le centime. Chère ou pas chère ?') + (it.live && it.live.valoLive && valoFromTab(it, tv) ? `<div class="lv-row"><span class="lv-grow"></span><button class="lv-btn sm gold" data-lv="vlive">↩ Reprendre ma valorisation de l'onglet</button></div>` : '') + `<div class="lv-g4 types">${Object.entries(TYPES_VALO).map(([k, t]) => `<button class="lv-type ${V.type === k ? 'on' : ''}" data-lv="vtype" data-k="${k}"><b>${esc(t.nom)}</b><span>${esc(t.meth)}</span></button>`).join('')}</div>
    <div class="lv-split"><div class="side wide"><div class="lv-panel lv-kv big"><span>${esc(T.base)}</span><b class="lv-anton">${isNum(base) ? fr(base, 2) + ' ' + cur : T.auto ? (tv ? 'TradingView incomplet' : '…') : 'à remplir en préparation'}</b></div>
      ${vb.nav ? `<p class="lv-sub big">${fr(vb.nav.btc)} BTC × ${fr(vb.nav.P, 0)} $ (prix du moment) + trésorerie − dette − préférentielles, ÷ actions de base (bilan Strategy au ${new Date(vb.nav.asOf).toLocaleDateString('fr-FR')}).</p>` : ''}
      ${cyc && cyc.rows ? `<p class="lv-sub big">Marge de free cash-flow moyenne sur ${cyc.n} ans : <b>${fr(cyc.marge * 100, 1)} %</b> × chiffre d'affaires des 12 derniers mois. Les mauvaises années comptent aussi.</p>` : ''}
      ${row('mp', 'PESSIMISTE', '#E5636B', V.mp)}${row('mr', 'RÉALISTE', '#4FD1A5', V.mr)}
      <p class="lv-sub">Prix = ${isNum(base) ? fr(base, 2) : '?'} × multiple${T.dette ? ' − ' + fr(dette, 2) + ' de dette nette par action' : ''}.</p></div>
    <div class="lv-panel grow"><div class="lv-kicker gold">LE PRIX JUSTE, EN ORDRE DE GRANDEUR</div><h2 class="lv-anton lv-xl">${r ? (Math.round(Math.min(r.pp, r.pr)) === Math.round(Math.max(r.pp, r.pr)) ? 'env. ' + fr(Math.round(r.pr)) : 'entre ' + fr(Math.round(Math.min(r.pp, r.pr))) + ' et ' + fr(Math.round(Math.max(r.pp, r.pr)))) + ' ' + cur : '—'}</h2>
      ${scale || (tv ? '' : '<div class="lv-nochart">Chargement du cours…</div>')}
      <div class="lv-g2"><div class="lv-tile"><span>Scénario pessimiste</span><b class="${r && r.pp >= r.cours ? 'pos' : 'neg'}">${r ? pot(r.pp) : '—'}</b></div>
        <div class="lv-tile"><span>Scénario réaliste</span><b class="${r && r.pr >= r.cours ? 'pos' : 'neg'}">${r ? pot(r.pr) : '—'}</b></div></div></div></div>`;
}
function scoreHtml(it){
  const L = it.live, sc = scoreOf(it), ws = ((it.dossier || {}).etape9_wolf_score) || {}, bi = Math.min(ui.bloc || 0, WS.length - 1), B = WS[bi], pr = ws[B.id] || [];
  return `<div class="lv-split"><div class="lv-tabs"><h1 class="lv-anton">WOLF SCORE</h1><p class="lv-sub">Bloc par bloc, preuves à l’appui.</p>
    ${sc.blocs.map((b, i) => `<button class="lv-tab ${i === bi ? 'on' : ''}" data-lv="bloc" data-i="${i}"><span class="lv-row"><b class="grow">${esc(b.nom)}</b><b>${fr(b.got, 1)} / ${b.max}</b></span><span class="lv-bar"><i style="width:${(b.got / b.max * 100).toFixed(0)}%"></i></span></button>`).join('')}</div>
    <div class="lv-panel grow"><div class="lv-row"><h2 class="lv-anton">${esc(B.nom.toUpperCase())}</h2><span class="lv-sub big">${fr(sc.blocs[bi].got, 1)} / ${sc.blocs[bi].max}</span></div>
      <div class="lv-wsh"><span class="grow">CRITÈRE · CE QU'ON A VU</span><span>TA NOTE (« ? » = pas de preuve, moitié des points)</span></div>
      ${B.lines.map(([c, pts], i) => { const k = B.id + ':' + i, v = L.score[k], p = pr[i] || {};
        return `<div class="lv-wsl"><div class="grow"><b>${esc(c)} · /${pts}</b><span class="lv-sub">${esc(p.preuve || '—')}</span></div><div class="lv-pills">${[...Array(pts + 1).keys(), 'q'].map(x => `<button class="${v === x ? (x === 'q' ? 'q' : 'on') : ''}" data-lv="score" data-k="${k}" data-v="${x}">${x === 'q' ? '?' : x}</button>`).join('')}</div></div>`; }).join('')}</div>
    <div class="lv-side"><div class="lv-panel center"><div class="lv-kicker gold">NOTE</div><div class="lv-anton lv-score">${fr(sc.tot, 1)}</div><div class="lv-sub big">sur 100</div><div class="lv-bar thick"><i style="width:${sc.tot.toFixed(0)}%"></i></div><div class="lv-sub">${sc.done} critères notés sur ${sc.n}</div></div>
      </div></div>`;
}
function verdictHtml(it, tv){
  const L = it.live, d = it.dossier || {}, sc = scoreOf(it), g = d.verdict_chatgpt || {}, gv = VERDICTS[g.verdict], r = L.res || valoResult(it, tv), lv = VERDICTS[L.verdict];
  const cur = r ? ccySym(r.ccy) : '';
  return `<div class="lv-inl" style="margin-bottom:18px">${logo(it, 80)}<div><div class="lv-sub big">${esc(it.nom)}</div><h1 class="lv-huge">LE VERDICT</h1></div></div>
  <div class="lv-g4" style="grid-template-columns:1fr;max-width:900px">
    <div class="lv-panel gold-b"><div><div class="lv-kicker gold">MON AVIS</div><h2 class="lv-anton" style="color:${lv ? lv[1] : '#F2C43D'}">${lv ? esc(lv[0].toUpperCase()) : '—'}</h2></div>
      <div class="lv-row">${Object.entries(VERDICTS).map(([k, v]) => `<button class="lv-seg ${L.verdict === k ? 'on' : ''}" data-lv="verdict" data-k="${k}">${esc(v[0])}</button>`).join('')}</div>
      <div class="lv-row"><div class="lv-tile"><span>Wolf Score</span><b>${fr(sc.tot, 1)} / 100</b></div><div class="lv-tile"><span>Prix pessimiste</span><b>${r ? fr(r.pp, r.pp < 20 ? 2 : 0) + ' ' + cur : '—'}</b></div><div class="lv-tile"><span>Prix juste</span><b>${r ? '≈ ' + fr(r.pr, r.pr < 20 ? 2 : 0) + ' ' + cur : '—'}</b></div></div><p class="lv-sub">Mon avis, pas un conseil en investissement.</p></div>
  </div>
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
      <div class="lv-row"><div><span class="lv-sub">Wolf Score</span><div class="lv-anton lv-l ${win ? 'gold' : ''}">${fr(t.tot, 0)} / 100</div></div><span class="lv-grow"></span><div style="text-align:right"><span class="lv-sub">Potentiel</span><div class="lv-anton lv-l ${r && r.pr >= r.cours ? 'pos' : 'neg'}">${r && isNum(r.cours) ? sgn((r.pr / r.cours - 1) * 100) : '—'}</div></div></div>
      <div class="lv-row lv-sub"><span></span><span class="lv-grow"></span><span>${v ? esc(v[0]) : ''}</span></div></div>`; }).join('')}</div>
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
  if (ui.comp){ const C = (D.items[ui.comp.s] || {}).comprendre; const e = C && C.ecrans[ui.comp.i], n = C && C.ecrans[ui.comp.i + 1]; const li = x => [].concat((x && x.a_dire) || []).map(t => `<li>${esc(t)}</li>`).join('');
    prompteurWin.document.body.innerHTML = `<style>body{background:#101216;color:#E9EBEE;font:22px/1.5 'Plus Jakarta Sans',system-ui,sans-serif;padding:24px}h1{font-size:18px;color:#D9A441;letter-spacing:.06em}li{margin:10px 0}.n{color:#8B93A0;font-size:17px}</style><h1>COMPRENDRE · ÉCRAN ${ui.comp.i + 1} · ${esc(((e && e.titre) || '').toUpperCase())}</h1><ul>${li(e) || '<li class="n">Pas de note pour cet écran.</li>'}</ul><h1 class="n">ENSUITE${n ? ' · ' + esc((n.titre || '').toUpperCase()) : ''}</h1><ul class="n">${li(n) || '<li>—</li>'}</ul>`; return; }
  const it = D.items[ui.item]; const notes = ((it && it.dossier && it.dossier.a_dire) || []).slice();
  const pr = it && procOf(it); if (pr && pr.a_dire) [].concat(pr.a_dire).forEach(t => notes.push({ etape: 'process', note: t }));
  if (it && it.metierPlus && it.metierPlus.a_dire) [].concat(it.metierPlus.a_dire).forEach(t => notes.push({ etape: 'metier', note: t }));
  if (it && it.produitsNotes) [].concat(it.produitsNotes).forEach(t => notes.push({ etape: 'produits', note: t }));
  if (it && it.management && it.management.a_dire) [].concat(it.management.a_dire).forEach(t => notes.push({ etape: 'management', note: t }));
  if (it && it.ratiosHist && it.ratiosHist.a_dire) [].concat(it.ratiosHist.a_dire).forEach(t => notes.push({ etape: 'solidite', note: t }));
  if (it && it.acquisitions && it.acquisitions.a_dire) [].concat(it.acquisitions.a_dire).forEach(t => notes.push({ etape: 'acquisitions', note: t }));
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
function go(d){ if (ui.comp){ const C = (D.items[ui.comp.s] || {}).comprendre; if (!C) return; const k = Math.max(0, Math.min(C.ecrans.length - 1, ui.comp.i + d)); if (k !== ui.comp.i){ ui.comp.i = k; renderStage(); } return; }
  const k = Math.max(0, Math.min(STEPS.length - 1, stepIdx(ui.step) + d)), n = STEPS[k][0]; if (n !== ui.step){ ui.step = n; ui.showGptLive = false; ui.lb = null; renderStage(); } }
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
    case 'go-live': openLive(b.dataset.id, sid(b.dataset.step) || STEPS[0][0]); break;
    case 'lb-open': ui.lb = { i: num(b.dataset.i) || 0 }; renderStage(); break;
    case 'lb-close': ui.lb = null; renderStage(); break;
    case 'img-add': pickImages(it); break;
    case 'img-url': { const inp = $('lvImgUrl'); if (inp && inp.value.trim()) addImageUrl(it, inp.value.trim()); break; }
    case 'img-del': { const x = (it.images || []).find(z => z.id === b.dataset.id); if (!x) break; (it.imagesTrash = it.imagesTrash || []).push(Object.assign({ at: new Date().toISOString() }, x)); it.images = it.images.filter(z => z !== x); ui.imgUndo = x.id; markDirty(); render(); break; }
    case 'img-undo': { const t = (it.imagesTrash || []).pop(); if (t){ delete t.at; it.images.push(t); } ui.imgUndo = null; markDirty(); render(); break; }
    case 'import-file': { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain'; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const ta = $('lvImportTa'); if (ta){ ta.value = await f.text(); doImport(); } }; inp.click(); break; }
    case 'move': { const s = D.items[ui.saison]; const i = s.order.indexOf(b.dataset.id), j = i + num(b.dataset.d); if (i < 0 || j < 0 || j >= s.order.length) break; [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; markDirty(); render(); break; }
    case 'trash': { const x = D.items[b.dataset.id]; if (!x) break; if (b.dataset.confirm !== '1'){ b.dataset.confirm = '1'; b.textContent = '⚠ Confirmer ?'; break; }
      if (x.kind === 'saison') entreprisesOf(x).forEach(en => trashItem(en.id)); trashItem(x.id); ui.view = x.kind === 'saison' ? 'home' : 'saison'; render(); toast('Mis à la corbeille. « ↶ Annuler la suppression » sur l’accueil.'); break; }
    case 'undo': restoreLast(); render(); break;
    case 'branch': ui.branch = ui.branch === b.dataset.b || (ui.branch === undefined && sectorOf(D.items[ui.saison]) && (sectorOf(D.items[ui.saison]).hit || {}).branche === b.dataset.b) ? null : b.dataset.b; render(); break;
    case 'add-co': { const s = D.items[ui.saison], name = b.dataset.n; if (!s || inSaison(s, name)) break; b.disabled = true;
      let sym = candSym(s, name), lg = coLogos[coKey(name)] || '';
      if (!sym){ try { const rs = await tvSearch(name); const h = rs.find(r => r.type === 'stock') || rs[0]; if (h){ sym = h.symbol; lg = lg || h.logoid || ''; } } catch(err){} }
      newEntreprise(s.id, name, sym, lg); markDirty(); render(); toast(sym ? '＋ ' + name + ' ajoutée à la saison (' + sym + ')' : '＋ ' + name + ' ajoutée : symbole TradingView à compléter en préparation'); break; }
    case 'comp-go': openComp(ui.saison, num(b.dataset.i) || 0); break;
    case 'comp-step': if (ui.comp){ ui.comp.i = num(b.dataset.i) || 0; renderStage(); } break;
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
    case 'hyrs': ui.hyrs = num(b.dataset.y); renderStage(); break;
    case 'solk': ui.solk = b.dataset.k; renderStage(); break;
    case 'trange': ui.techRange = num(b.dataset.y); renderStage(); break;
    case 'rev': it.live.rev[b.dataset.i] = !it.live.rev[b.dataset.i]; markDirty(); renderStage(); break;
    case 'piste': { const i = b.dataset.i; it.live.pistes[i] = ((it.live.pistes[i] || 0) + 1) % 3; markDirty(); renderStage(); break; }
    case 'fausse': it.live.fausses[b.dataset.i] = !it.live.fausses[b.dataset.i]; markDirty(); renderStage(); break;
    case 'scope': it.live.scope = b.dataset.k; markDirty(); renderStage(); break;
    case 'fosse': it.live.fosse[b.dataset.k] = !it.live.fosse[b.dataset.k]; markDirty(); renderStage(); break;
    case 'vyrs': ui.valoYrs = num(b.dataset.y); renderStage(); break;
    case 'btcmx': ui.btcMx = !ui.btcMx; renderStage(); break;
    case 'vmeth': it.live.valoMeth = b.dataset.k; markDirty(); renderStage(); break;
    case 'vlive': it.live.valoLive = !it.live.valoLive; markDirty(); renderStage(); break;
    case 'vtype': { const T = TYPES_VALO[b.dataset.k]; it.live.valo = Object.assign({}, it.live.valo || {}, { type: b.dataset.k, mp: T.mp, mr: T.mr }); markDirty(); renderStage(); break; }
    case 'mult': { const def = valoDefaults(it); const V = it.live.valo = Object.assign({ type: def.type, mp: def.mp, mr: def.mr }, it.live.valo || {}); V[b.dataset.k] = Math.max(0.1, Math.round((V[b.dataset.k] + parseFloat(b.dataset.d)) * 100) / 100); markDirty(); renderStage(); break; }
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
    const target = ui.view === 'prep' ? D.items[ui.item] : ui.view === 'saison' && (d.type === 'saison' || d.type === 'comprendre') ? D.items[ui.saison] : null;
    if (d.type === 'comprendre' && ui.view !== 'saison') throw new Error('C’est un chapitre Comprendre : importe-le depuis la page de la saison.');
    if (d.type === 'saison' && ui.view === 'prep') throw new Error('C’est un dossier de SAISON : importe-le depuis la page de la saison.');
    const res = importInto(d, target);
    const w = checkDossier(d); closeModal();
    if (res.kind === 'saison'){ ui.saison = res.id; ui.view = 'saison'; } else { ui.item = res.id; ui.view = 'prep'; }
    render(); toast(d.type === 'comprendre' ? '✓ Chapitre « Comprendre » importé : ' + (res._lastImport || 0) + ' écrans' : d.type === 'complement' ? '✓ Complément importé (métiers, produits, procédé)' : d.type === 'process' ? '✓ Procédé importé : ' + (res._lastImport || 0) + ' étapes' : d.type === 'images' ? '✓ ' + (res._lastImport || 0) + ' image(s) ajoutée(s)' : w.length ? 'Dossier importé : ' + w.length + ' point(s) à vérifier.' : 'Dossier importé, rien à signaler.');
  } catch(err){ if (msg) msg.innerHTML = `<p class="lv-err">⚠ ${esc(err.message)}</p>`; }
}

async function onShow(){ if (!loaded){ loaded = true; await load(); } shell(); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-page]'); if (b && b.dataset.page === PAGE_ID) setTimeout(onShow, 0); });
// Pour l'onglet Analyse (js/solidite.js) : séries de solidité relevées dans les rapports annuels pour une entreprise du live.
// Lecture SEULE du fichier (copie à part, jamais dans D) tant que l'onglet Le Live n'a pas été ouvert.
let rhCopy = null, rhLoading = null;
function rhItems(){ return (D && D.items) || (rhCopy && rhCopy.items) || null; }
function ratiosHistFor(sym){ const xs = rhItems(); if (!xs) return undefined;
  const it = Object.values(xs).find(e => e && e.kind === 'entreprise' && !e.deleted && e.sym === sym && e.ratiosHist); return it ? it.ratiosHist : null; }
function ratiosHistPrefetch(){ if (rhItems()) return Promise.resolve();
  return rhLoading || (rhLoading = fetch('/api/store/load?name=live', { cache: 'no-store' }).then(r => r.json()).then(j => { rhCopy = (j && j.ok && j.data) || { items: {} }; }).catch(() => { rhCopy = { items: {} }; })); }
window.LIVE_UI = { onShow, ratiosHistFor, ratiosHistPrefetch, _parse: parseDossier, _check: checkDossier, _num: num, _score: scoreOf, _valo: valoResult, _WS: WS };
})();
