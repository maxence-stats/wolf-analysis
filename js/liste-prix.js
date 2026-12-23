/* ================================================================================================
   PRIX PAR SECTEUR (2026-11-10) — ma liste d'entreprises rangée par secteur, avec mes prix
   ------------------------------------------------------------------------------------------------
   Les 11 secteurs sont déjà en place. Pour chaque entreprise : le cours, la base par action que j'ai retenue (FCF, OCF,
   BPA, EBITDA, actif net…), et pour chacun des 3 scénarios (pessimiste, réaliste, optimiste) la croissance annuelle et le
   multiple que j'ai utilisés. L'appli en déduit, par scénario :
     prix juste aujourd'hui = base × multiple − dette nette par action
     prix dans 5 ans        = base × (1 + croissance)^5 × multiple − dette nette par action
     rendement annuel       = (prix dans 5 ans / cours)^(1/5) − 1
   SAISIE DIRECTE (choix de l'utilisateur) : rien n'est repris automatiquement de l'onglet Valorisation ; « ↺ Préremplir »
   propose seulement le cours et le FCF par action connus de l'onglet Analyse.
   Chaque ligne est reliée à l'onglet Analyse (📊) et au dossier de l'Atelier d'analyses (🗂, créé s'il n'existe pas).
   Données : fichier data/mes-portefeuilles/prix.json (store « prix » du serveur local, mêmes copies de secours que le
   reste) ; suppression = corbeille. Site public : copie data/public/prix.json en lecture seule.
   ================================================================================================ */
(function(){
'use strict';
const PAGE_ID = 'pagePrix';
const SC = [['pess', 'Pessimiste', 'var(--red)'], ['real', 'Réaliste', 'var(--blue)'], ['opt', 'Optimiste', 'var(--green)']];
const METRICS = ['FCF par action', 'OCF par action', 'BPA (bénéfice par action)', 'EBITDA par action', 'Actif net par action', 'Dividende par action', 'Autre'];
let D = null, serverOk = false, RO = false, loadErr = null, publishedAt = null;
let dirty = false, saving = false, timer = null, lastSaved = null, saveErr = null, conflict = false;
const ui = { q: '', modal: null, open: {}, focus: null, det: {}, sec: null };   // det : lignes ouvertes ; sec : secteur affiché (null = tous)

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : null; const t = String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.').replace('%', ''); if (t === '' || t === '-') return null; const n = Number(t); return isFinite(n) ? n : null; };
const fmt = (v, d) => v == null || !isFinite(v) ? '—' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const sectors = () => (typeof GICS_SECTORS !== 'undefined' ? GICS_SECTORS : []);
const frDate = iso => { const p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; };
function company(name){
  if (typeof companies === 'undefined' || !name) return null;
  const t = norm(name), key = Object.keys(companies).find(n => norm(n) === t || (typeof fmpDisplayName === 'function' && norm(fmpDisplayName(n)) === t));
  if (!key) return null;
  const h = companies[key], last = h[h.length - 1] || {};
  let logo = last.lienImage || ''; if (!logo && typeof companyLogoUrl === 'function') logo = companyLogoUrl(key) || '';
  const sec = norm(last.secteur), s = sectors().find(x => norm(x.label) === sec || (x.match || []).some(m => sec && sec.includes(norm(m))));
  const n = k => typeof last[k] === 'number' && isFinite(last[k]) ? last[k] : null;
  return { key, logo, cours: n('prixActuel'), fcf: n('fcfParAction'), div: n('rendementDiv'), pfcf: n('pFcf'), tvAt: last.tvLiveAt || null, devise: last.devise || 'EUR', secteur: s ? s.key : '', sousSecteur: last.sousSecteur || '' };
}
const devSym = d => ({ EUR: '€', USD: '$', GBP: '£', GBX: 'p', CHF: 'CHF', JPY: '¥' }[d] || d || '€');
// Cours : celui de l'onglet Analyse s'il est connu (à jour), sinon celui saisi dans la fiche.
function ratiosOf(it){
  const c = company(it.nom);
  if (c && (c.div != null || c.pfcf != null)) return { div: c.div, pfcf: c.pfcf, at: c.tvAt, src: 'onglet Analyse' };
  if (it.tv) return { div: it.tv.div, pfcf: it.tv.pfcf, at: it.tv.at, src: 'TradingView' };
  return { div: null, pfcf: null, at: null, src: '' };
}
// Entreprise hors onglet Analyse : rendement et P/FCF relus sur TradingView (serveur local) puis gardés dans la fiche.
const tvAsked = {};
async function fetchTvRatios(it){
  if (RO || tvAsked[it.id] || company(it.nom) || typeof tvFetchSnapshot !== 'function') return;
  if (it.tv && Date.now() - (it.tv.at || 0) < 12 * 3600 * 1000) return;
  tvAsked[it.id] = true;
  try {
    let sym = it.tvSym;
    if (!sym){ const r = await fetch('/api/tv/search?q=' + encodeURIComponent(it.nom.slice(0, 50)), { cache: 'no-store' }); const j = await r.json(); sym = j.ok && j.results && j.results[0] ? j.results[0].symbol : null; }
    if (!sym) return;
    const d = await tvFetchSnapshot(sym);
    it.tvSym = sym;
    it.tv = { div: typeof d.dividends_yield === 'number' ? d.dividends_yield : null, pfcf: typeof d.price_free_cash_flow_ttm === 'number' ? d.price_free_cash_flow_ttm : null, cours: typeof d.close === 'number' ? d.close : null, at: Date.now() };
    if (it.tv.cours != null && !it.cours) it.cours = it.tv.cours;
    markDirty(); render();
  } catch(e){ /* TradingView indisponible : la ligne reste sans ces deux chiffres */ }
}
function coursOf(it){ const c = company(it.nom); return c && c.cours != null ? { v: c.cours, auto: true } : { v: num(it.cours), auto: false }; }
function calc(it, k){
  const s = (it.sc || {})[k] || {}, base = num(s.base) != null ? num(s.base) : num(it.base), mult = num(s.mult), cagr = num(s.cagr), dette = num(it.dette) || 0, cours = coursOf(it).v;
  if (base == null || mult == null) return null;
  const juste = base * mult - dette, p5 = cagr == null ? null : base * Math.pow(1 + cagr / 100, 5) * mult - dette;
  return { juste, p5, mult, cagr, ecart: cours && juste > 0 ? cours / juste - 1 : null, rdt: cours && p5 > 0 ? Math.pow(p5 / cours, 1 / 5) - 1 : null };
}

/* Prix d'une fiche pour « Mon graphique » (seule source, 2026-12-23) : achats max des trois scénarios (p = réaliste) et prix juste réaliste,
   mêmes chiffres que la carte de la page. { non: raison } sinon (charge : true = pas encore lu). */
function achatsMax(nom, sym){
  if (!D) return { non: 'Prix par secteur n’est pas encore lu', charge: true };
  const L = Object.values(D.items || {}), cle = x => { const c = company(x.nom); return c ? c.key : x.nom; }, it = L.find(x => cle(x) === nom || norm(x.nom) === norm(nom)) || (sym && L.find(x => { const c = company(x.nom), h = c && typeof companies !== 'undefined' && companies[c.key], l = h && h[h.length - 1]; return x.tvSym === sym || (l && (l.ticker === sym || l.tvSymbol === sym)); }));   // le nom peut différer (Henkel, Yara) : le symbole tranche
  if (!it) return { non: 'cette entreprise n’a pas encore de fiche dans Prix par secteur' };
  const R = calc(it, 'real'), [pess, p, opt] = ['pess', 'real', 'opt'].map(k => maxPour(calc(it, k))), c = company(it.nom), o = cible(), x = { juste: R && R.juste > 0 ? R.juste : null, devise: (c && c.devise) || it.devise || 'EUR', maj: it.updatedAt || null, source: it.source || '', sc: it.sc || {} };
  return p == null ? Object.assign(x, { non: 'croissance ou multiple réaliste manquant dans Prix par secteur' }) : Object.assign(x, { p, pess, opt, r: o.r, m: o.m, meth: it.metric || '' });
}

/* ---------- persistance ---------- */
async function load(){
  RO = false;
  try { const p = await fetch('/api/ia/ping', { cache: 'no-store' }); const j = await p.json(); serverOk = !!(j && j.ok && j.v >= 13); } catch(e){ serverOk = false; }
  if (!serverOk){
    try { D = await wolfPublicCopy('prix.json', 'publishedAt'); D.items = D.items || {}; D.trash = []; RO = true; serverOk = true; publishedAt = D.publishedAt || null; loadErr = null; } catch(e){ D = null; }
    return;
  }
  try {
    const r = await fetch('/api/store/load?name=prix', { cache: 'no-store' }); const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'lecture impossible');
    D = j.data || { version: 1, revision: 0, items: {}, trash: [] }; D.items = D.items || {}; D.trash = D.trash || [];
    loadErr = null; dirty = false; conflict = false;
  } catch(e){ loadErr = e.message; D = null; }
}
function markDirty(){ if (RO) return; dirty = true; saveErr = null; status(); clearTimeout(timer); timer = setTimeout(save, 500); }
async function save(){
  if (RO || !D || conflict || !dirty) return;
  if (saving){ clearTimeout(timer); timer = setTimeout(save, 300); return; }
  saving = true; dirty = false; status();
  try {
    const body = JSON.stringify(Object.assign({}, D, { revision: (D.revision || 0) + 1, baseRevision: D.revision || 0, savedAt: new Date().toISOString() }));
    const r = await fetch('/api/store/save?name=prix', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body });
    const j = await r.json().catch(() => ({}));
    if ((!r.ok || !j.ok) && window.wolfRescue && Date.now() - (window.__wolfRescued_prix || 0) > 60000){ window.__wolfRescued_prix = Date.now(); window.wolfRescue('prix', body); }

    if (r.status === 409){ conflict = true; dirty = true; throw new Error('modifié dans un autre onglet : recharge la page'); }
    if (!r.ok || !j.ok) throw new Error(j.error || 'enregistrement refusé');
    D.revision = j.revision; lastSaved = new Date(); window.dispatchEvent(new Event('wolf:saved'));
  } catch(e){ saveErr = e.message; dirty = true; if (!conflict){ clearTimeout(timer); timer = setTimeout(save, 4000); } }
  saving = false; status();
}
function status(){
  const el = $('lpStatus'); if (!el) return;
  if (RO){ el.textContent = '🌐 Lecture seule' + (publishedAt ? ' · publié le ' + frDate(publishedAt) : ''); el.className = 'at-status wait'; return; }
  el.textContent = saveErr ? '⚠ Non enregistré : ' + saveErr : (saving || dirty) ? '… enregistrement' : lastSaved ? '💾 Enregistré à ' + lastSaved.toLocaleTimeString('fr-FR') : '💾 Tout est enregistré';
  el.className = 'at-status ' + (saveErr ? 'err' : (saving || dirty) ? 'wait' : '');
}
window.addEventListener('beforeunload', e => { if (dirty && D && !RO && !conflict){ save(); e.preventDefault(); e.returnValue = ''; } });

/* ---------- rendu ---------- */
function logo(it, size){
  const c = company(it.nom), u = it.logo || (c && c.logo) || '', st = 'width:' + size + 'px;height:' + size + 'px;';
  return u ? '<img class="at-logo" style="' + st + '" src="' + esc(u) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '<span class="at-logo at-logo-txt" style="' + st + '">' + esc((it.nom || '?').charAt(0).toUpperCase()) + '</span>';
}
// 2026-12-22 (« c'est moche, des prix partout, des lignes trop longues ») : une ligne = cours, prix juste RÉALISTE, écart et
// rendement. Les 3 scénarios, la base, le dividende, la note et les actions s'ouvrent au clic sur la ligne.
const COL = { pess: '#EC9483', real: '#E0AE4A', opt: '#7FC6A4' };
const pct = (v, d) => (v >= 0 ? '+' : '−') + fmt(Math.abs(v), d) + ' %';
const ecartTxt = (r, court) => !r || r.ecart == null ? '<span class="dim">—</span>' : Math.abs(r.ecart) < 0.005 ? 'À mon prix' : '<b class="' + (r.ecart < 0 ? 'pos">' + fmt(-r.ecart * 100, 0) + ' % sous' + (court ? '' : ' mon prix') : 'neg">' + fmt(r.ecart * 100, 0) + ' % au-dessus') + '</b>';
// Prix maximum à payer pour gagner X % par an en 5 ans (réaliste) : prix dans 5 ans ÷ (1 + X %)^5, avec le taux et la marge choisis
// dans l'onglet Valorisation (« Je veux gagner… », 12 % et 0 % de marge au départ). Même calcul que là-bas.
const cible = () => { const o = typeof valoCible !== 'undefined' && valoCible ? valoCible : { r: 12, m: 0 }; return { r: o.r, m: Math.min(90, Math.max(0, o.m || 0)), t: fmt(o.r, o.r % 1 ? 1 : 0) + ' %' }; };
function maxPour(r){ const o = cible(); return r && r.p5 > 0 && o.r > -100 ? r.p5 / Math.pow(1 + o.r / 100, 5) * (1 - o.m / 100) : null; }
// Mes trois prix sur une réglette, chacun avec son chiffre écrit dessous, et le cours en rond blanc.
const jauge = (it, cours, d) => reglette({ pess: calc(it, 'pess'), real: calc(it, 'real'), opt: calc(it, 'opt') }, cours, d);
function reglette(S, cours, d){   // S : { pess, real, opt } avec { juste } ; aussi utilisée par le Classement
  const P = SC.map(s => { const r = S[s[0]]; return r && r.juste > 0 ? { k: s[0], n: s[1], v: r.juste } : null; }).filter(Boolean).sort((a, b) => a.v - b.v); if (!P.length) return '';
  const n = P.length, B = P.map((p, i) => (2 * i + 1) / (2 * n) * 100); let x = null, ou = '';   // repères à distance égale : les chiffres ne se chevauchent jamais, le cours se place entre les deux qui l'encadrent
  if (cours > 0){ const i = P.findIndex(p => cours < p.v);
    if (i === 0){ x = B[0] * Math.max(0.12, 1 - (P[0].v - cours) / P[0].v * 2); ou = 'sous le prix ' + P[0].n.toLowerCase(); }
    else if (i < 0){ x = B[n - 1] + (100 - B[n - 1]) * Math.min(0.88, (cours - P[n - 1].v) / P[n - 1].v * 2); ou = 'au-dessus du prix ' + P[n - 1].n.toLowerCase(); }
    else { x = B[i - 1] + (B[i] - B[i - 1]) * (cours - P[i - 1].v) / (P[i].v - P[i - 1].v); ou = 'entre ' + P[i - 1].n.toLowerCase() + ' et ' + P[i].n.toLowerCase(); } }
  return '<span class="pl-g" role="img" aria-label="' + P.map(p => p.n + ' ' + fmt(p.v, 0) + ' ' + d).join(', ') + (ou ? ', cours ' + ou : '') + '"><span class="r">' + P.map((p, i) => '<i class="t" style="left:' + B[i] + '%;background:' + COL[p.k] + '"></i>').join('') + (x == null ? '' : '<i class="c" style="left:' + x.toFixed(1) + '%"></i>') + '</span>' +
    '<span class="n" style="grid-template-columns:repeat(' + n + ',1fr)">' + P.map(p => '<span><b style="color:' + COL[p.k] + '">' + fmt(p.v, p.v < 10 ? 1 : 0) + '</b>' + p.n + '</span>').join('') + '</span></span>';
}
function rowHtml(it){
  const c = coursOf(it), d = devSym(it.devise), rt = ratiosOf(it), r = calc(it, 'real'), open = !!ui.det[it.id], O = cible(), mx = maxPour(r), ok = mx != null && c.v > 0 && c.v <= mx;
  if (!company(it.nom) && !rt.at) setTimeout(() => fetchTvRatios(it), 0);
  const e = r && r.ecart, t = !r || e == null ? ['', 'Prix à faire', ''] : e < -0.05 ? ['pos', fmt(-e * 100, 0) + ' %', 'sous le prix juste'] : e > 0.05 ? ['neg', fmt(e * 100, 0) + ' %', 'au-dessus du prix juste'] : ['', 'À mon prix juste', ''];
  const f = v => v == null ? '<span class="dim">—</span>' : fmt(v, v < 100 ? 2 : 0) + ' ' + d;
  return '<div class="ck-card pl-it' + (open ? ' open' : '') + (ui.focus === it.id ? ' focus' : '') + '" data-id="' + it.id + '"><button type="button" class="pl-row" data-a="open" aria-expanded="' + open + '">' +
    '<span class="pl-n">' + logo(it, 40) + '<span><b>' + esc(it.nom) + '</b>' + (it.sousSecteur ? '<small>' + esc(it.sousSecteur) + '</small>' : '') + '</span></span>' +
    '<span class="pl-e ' + t[0] + '"><b>' + t[1] + '</b> ' + t[2] + '</span>' +
    '<span class="pl-3"><span><span class="pl-l">Cours</span>' + (c.v == null ? '<span class="neg">à saisir</span>' : f(c.v)) + '</span>' +
    '<span class="pl-j"><span class="pl-l">Mon prix juste</span>' + f(r ? r.juste : null) + '</span>' +
    '<span class="pl-m' + (ok ? ' ok' : '') + '" title="' + esc(mx == null ? 'Il manque la croissance de mon scénario réaliste' : 'Prix maximum à payer pour gagner ' + O.t + ' par an sur 5 ans, scénario réaliste' + (O.m ? ', avec ma marge de ' + fmt(O.m, 0) + ' %' : '')) + '"><span class="pl-l">Max pour ' + O.t + '</span>' + f(mx) + '</span></span>' +
    jauge(it, c.v, d) +
    '<span class="pl-y">' + (r && r.rdt != null ? '<b class="' + (r.rdt * 100 >= O.r ? 'pos' : r.rdt < 0 ? 'neg' : '') + '">' + pct(r.rdt * 100, 0) + ' par an</b> sur 5 ans au cours actuel' : '') + '</span></button>' +
    (open ? detHtml(it, c, d, rt) : '') + '</div>';
}
function detHtml(it, c, d, rt){
  const known = !!company(it.nom), hasDoc = window.ATELIER_UI && window.ATELIER_UI.hasEcrans(it.nom), n = (it.history || []).length, hOpen = ui.hist && ui.hist[it.id];
  const fact = (t, v) => '<div><span>' + t + '</span>' + v + '</div>';
  return '<div class="pl-det"><div class="pl-sc">' + SC.map(s => { const r = calc(it, s[0]);
      return '<div><span style="color:' + COL[s[0]] + '">' + s[1] + '</span>' + (r ? '<b>' + fmt(r.juste, 2) + ' ' + d + '</b><small>' + ecartTxt(r) + '</small><small>Dans 5 ans : ' + fmt(r.p5, 2) + ' ' + d + (r.rdt != null ? ', ' + pct(r.rdt * 100, 1) + ' par an' : '') + '</small><small>' + (maxPour(r) == null ? '' : 'Max pour ' + cible().t + ' par an : <b>' + fmt(maxPour(r), 2) + ' ' + d + '</b>') + '</small><small class="dim">Multiple ' + fmt(r.mult, 1) + 'x' + (r.cagr != null ? ', croissance ' + fmt(r.cagr, 1) + ' % par an' : '') + '</small>' : '<b class="dim">—</b><small>À remplir</small>') + '</div>'; }).join('') + '</div>' +
    '<div class="pl-facts">' + fact(esc(it.metric || 'Base'), fmt(num(it.base), 2) + ' ' + d + (Object.values(it.sc || {}).some(x => x && num(x.base) != null) ? ' (autre base dans un scénario)' : '')) +
      (num(it.dette) ? fact('Dette nette par action', fmt(num(it.dette), 2) + ' ' + d) : '') + fact('Rendement du dividende', rt.div == null ? '—' : fmt(rt.div, 2) + ' %') + fact('P/FCF actuel', rt.pfcf == null ? '—' : fmt(rt.pfcf, 1) + 'x') +
      fact('Origine du cours', c.v == null ? 'à saisir' : c.auto ? 'TradingView' : 'saisi à la main') + fact('Mis à jour le', frDate(it.updatedAt) || '—') + '</div>' +
    (it.note ? '<p>📝 ' + esc(it.note) + '</p>' : '') +
    '<div class="pl-acts">' + (RO ? '' : '<button type="button" class="main" data-a="edit">Modifier mes prix</button>') + (known ? '<button type="button" data-a="analyse">Ouvrir la fiche</button>' : '') +
      (hasDoc ? '<button type="button" data-a="dossier">Lancer le diaporama</button>' : '') +
      (n ? '<button type="button" data-a="hist" aria-expanded="' + !!hOpen + '">Anciennes valorisations (' + n + ')</button>' : '') + (RO ? '' : '<button type="button" data-a="del">Mettre à la corbeille</button>') + '</div>' + (n && hOpen ? histHtml(it, d) : '') + '</div>';
}
// Anciennes valorisations d'une fiche (les plus récentes d'abord), recalculées avec le cours d'aujourd'hui
function histHtml(it, d){
  return '<div class="pl-hist"><table><thead><tr><th>Date</th><th>Source</th><th>Base</th>' + SC.map(s => '<th>' + s[1] + '</th>').join('') + '</tr></thead><tbody>' +
    it.history.map(h => { const tmp = Object.assign({}, it, { base: h.base, dette: h.dette, sc: h.sc || {}, cours: h.cours != null ? h.cours : it.cours });
      return '<tr><td>' + (h.at ? frDate(h.at) : '—') + '</td><td>' + esc(h.source || 'saisie') + '</td><td>' + fmt(num(h.base), 2) + ' ' + d + '<small> ' + esc(h.metric || '') + '</small></td>' +
        SC.map(s => { const r = calc(tmp, s[0]); return '<td>' + (r ? '<b>' + fmt(r.juste, 2) + ' ' + d + '</b><small> · ' + fmt(r.mult, 1) + 'x' + (r.cagr != null ? ' · ' + fmt(r.cagr, 1) + ' %' : '') + '</small>' : '—') + '</td>'; }).join('') + '</tr>'; }).join('') +
    '</tbody></table></div>';
}
function render(){
  const pg = $(PAGE_ID); if (!pg) return;
  if (!serverOk || !D){
    pg.innerHTML = '<div class="at-off"><h2>🎯 Prix par secteur</h2><p>' + (loadErr ? 'Lecture impossible : ' + esc(loadErr) : location.protocol === 'https:' ? 'La liste n\'a pas encore été publiée en ligne.' : 'Le serveur local ne répond pas, ou c\'est une ancienne version : ferme l\'appli puis relance le raccourci Bureau « Wolf Analysis ».') + '</p><button type="button" class="at-btn gold" id="lpRetry">Réessayer</button></div>';
    $('lpRetry').onclick = () => onShow(true); return;
  }
  const q = norm(ui.q), every = Object.values(D.items), all = every.filter(it => !q || norm(it.nom + ' ' + (it.sousSecteur || '')).includes(q));
  const groups = sectors().map(s => ({ key: s.key, label: s.label })).concat([{ key: '', label: 'Sans secteur' }]);
  const count = k => every.filter(it => (it.secteur || '') === k).length, ec = it => { const r = calc(it, 'real'); return r && r.ecart != null ? r.ecart : 99; };
  if (ui.sec !== null && ui.sec !== '_prix' && !groups.some(g => g.key === ui.sec)) ui.sec = null;
  const chip = (k, l, n) => '<button type="button" data-sec="' + (k === null ? '_all' : k) + '" aria-pressed="' + (ui.sec === k) + '">' + esc(l) + (n == null ? '' : ' <small>' + n + '</small>') + '</button>';
  const chips = every.length ? '<div class="pl-secs" role="group" aria-label="Secteur">' + chip(null, 'Tous', every.length) + chip('_prix', 'Les moins chères d\'abord') + groups.filter(g => count(g.key)).map(g => chip(g.key, g.label, count(g.key))).join('') + '</div>' : '';
  let body = '';
  if (ui.sec === '_prix' && !q){
    body = '<section class="pl-sec"><div class="pl-grid">' + all.slice().sort((a, b) => ec(a) - ec(b) || a.nom.localeCompare(b.nom, 'fr')).map(rowHtml).join('') + '</div></section>';
  } else groups.forEach(g => {
    if (ui.sec !== null && !q && ui.sec !== g.key) return;
    const list = all.filter(it => (it.secteur || '') === g.key).sort((a, b) => String(a.sousSecteur || '~').localeCompare(String(b.sousSecteur || '~'), 'fr') || a.nom.localeCompare(b.nom, 'fr'));
    if (!list.length) return;
    body += '<section class="pl-sec"><header><h2>' + esc(g.label) + '</h2>' + (RO ? '' : '<div>' + (window.WOLF_PUB ? '<button type="button" class="ck-link" data-pub="' + g.key + '" title="Créer une publication avec les bonnes affaires de ce secteur">Publier</button>' : '') + '<button type="button" class="ck-link" data-add="' + g.key + '">Ajouter ici</button></div>') + '</header><div class="pl-grid">' + list.map(rowHtml).join('') + '</div></section>';
  });
  if (!body) body = '<section class="ck-card"><p style="margin:0">' + (q ? 'Aucune entreprise ne correspond à « ' + esc(ui.q) + ' ».' : 'Aucune entreprise pour l\'instant. Ajoute la première avec le bouton en haut.') + '</p></section>';
  pg.innerHTML = '<div class="ck-page"><div class="pl-head"><div><h1>Prix par secteur</h1><p class="dim">Pour chaque entreprise : mon prix juste (scénario réaliste) et le maximum à payer pour gagner ' + cible().t + ' par an sur 5 ans' + (cible().m ? ', avec ma marge de ' + fmt(cible().m, 0) + ' %' : '') + '. Le rond blanc est le cours, placé entre mes trois scénarios. Clique sur une carte pour les modifier.</p></div>' +
    '<div class="pl-tools"><span class="at-status" id="lpStatus"></span><input type="search" class="pl-search" id="lpSearch" placeholder="Chercher" aria-label="Chercher une entreprise" value="' + esc(ui.q) + '">' + (RO ? '' : '<button type="button" class="pl-add" data-add="">Ajouter une entreprise</button>') + '</div></div>' +
    (conflict ? '<div class="at-conflict">⚠ Liste modifiée dans un autre onglet : recharge la page avant de continuer.</div>' : '') + chips + body +
    (!RO && D.trash.length ? '<section class="ck-card pl-card"><button type="button" class="ck-link" data-tog="_trash" aria-expanded="' + !!ui.open._trash + '">Corbeille (' + D.trash.length + ')</button>' +
      (ui.open._trash ? D.trash.map((t, i) => '<div class="at-trash-row"><span>' + esc(t.nom) + '</span><small>' + frDate(t.deletedAt) + '</small><button type="button" class="at-btn sm" data-restore="' + i + '">↶ Restaurer</button></div>').join('') : '') + '</section>' : '') +
    '</div><div id="lpModalHost"></div>';
  status(); wire();
  if (ui.modal) renderModal();
  if (ui.focus){ const el = pg.querySelector('.pl-it.focus'); if (el) el.scrollIntoView({ block: 'center' }); setTimeout(() => { ui.focus = null; }, 2500); }
}
// Montre une entreprise précise : ligne ouverte, filtre remis sur « Tous » si elle n'y serait pas visible.
function focusOn(id){ ui.focus = id; ui.det[id] = true; ui.q = ''; if (ui.sec !== null && ui.sec !== '_prix') ui.sec = null; }
function wire(){
  const pg = $(PAGE_ID), s = $('lpSearch');
  if (s) s.oninput = () => { ui.q = s.value; const p = s.selectionStart; render(); const n = $('lpSearch'); n.focus(); n.setSelectionRange(p, p); };
  pg.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.closest('#lpModalHost')) return;
    const ds = b.dataset;
    if (ds.pub !== undefined && window.WOLF_PUB){ WOLF_PUB.open('deals', { sec: ds.pub, pick: null }); return; }
    if (ds.sec !== undefined){ ui.sec = ds.sec === '_all' ? null : ds.sec; ui.q = ''; return render(); }
    if (ds.tog !== undefined){ ui.open._trash = !ui.open._trash; return render(); }
    if (ds.add !== undefined){ ui.modal = { it: { id: null, nom: '', secteur: ds.add, sousSecteur: '', devise: 'EUR', metric: METRICS[0], sc: { pess: {}, real: {}, opt: {} } } }; return renderModal(); }
    if (ds.restore !== undefined){ const t = D.trash.splice(+ds.restore, 1)[0]; if (t){ delete t.deletedAt; D.items[t.id] = t; markDirty(); } return render(); }
    const tr = b.closest('[data-id]'), it = tr && D.items[tr.dataset.id]; if (!it) return;
    if (ds.a === 'open'){ ui.det[it.id] = !ui.det[it.id]; ui.focus = null; render(); const nb = pg.querySelector('[data-id="' + it.id + '"] .pl-row'); if (nb) nb.focus({ preventScroll: true }); return; }
    if (ds.a === 'edit'){ ui.modal = { it: JSON.parse(JSON.stringify(it)) }; return renderModal(); }
    if (ds.a === 'del'){ delete D.items[it.id]; it.deletedAt = new Date().toISOString(); D.trash.unshift(it); markDirty(); return render(); }
    if (ds.a === 'hist'){ ui.hist = ui.hist || {}; ui.hist[it.id] = !ui.hist[it.id]; return render(); }
    if (ds.a === 'analyse'){ const c = company(it.nom); if (c && typeof goToAnalyse === 'function') goToAnalyse(c.key); return; }
    if (ds.a === 'dossier' && window.ATELIER_UI) return window.ATELIER_UI.presenter(it.nom);
  };
}
function renderModal(){
  const host = $('lpModalHost'); if (!host) return;
  const m = ui.modal; if (!m){ host.innerHTML = ''; return; }
  const it = m.it, v = x => x == null ? '' : esc(String(x).replace('.', ','));
  const names = typeof companies !== 'undefined' ? Object.keys(companies).slice(0, 4000) : [];
  const subs = [...new Set(Object.values(D.items).map(x => x.sousSecteur).filter(Boolean))];
  host.innerHTML = '<div class="at-modal-bg"><div class="at-modal lp-modal"><h3>' + (it.id ? 'Modifier ' + esc(it.nom) : 'Ajouter une entreprise') + '</h3>' +
    '<div class="at-row2"><label>Entreprise<input type="text" class="at-in" id="lpNom" list="lpNames" autocomplete="off" value="' + esc(it.nom) + '"><datalist id="lpNames">' + names.map(n => '<option value="' + esc(typeof fmpDisplayName === 'function' ? fmpDisplayName(n) : n) + '">').join('') + '</datalist></label>' +
    '<label>Secteur<select class="at-sel" id="lpSec"><option value="">— Sans secteur —</option>' + sectors().map(s => '<option value="' + s.key + '"' + (it.secteur === s.key ? ' selected' : '') + '>' + esc(s.label) + '</option>').join('') + '</select></label></div>' +
    '<div class="lp-fill"><button type="button" class="at-btn sm" id="lpFill">↺ Préremplir depuis l\'onglet Analyse</button><span class="at-faint" id="lpFillMsg">Cours, FCF par action, secteur et devise connus de l\'appli.</span></div>' +
    '<div class="lp-grid3"><label>Cours actuel<input type="text" inputmode="decimal" class="at-in" id="lpCours" value="' + v(it.cours) + '" placeholder="auto si l\'entreprise est connue"></label>' +
    '<label>Base utilisée<select class="at-sel" id="lpMetric">' + METRICS.map(x => '<option' + (it.metric === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
    '<label>Valeur de la base (par action)<input type="text" inputmode="decimal" class="at-in" id="lpBase" value="' + v(it.base) + '" placeholder="ex. 12,40"></label></div>' +
    '<div class="lp-scs">' + SC.map(s => { const x = (it.sc || {})[s[0]] || {};
      return '<div class="lp-scf" style="--c:' + s[2] + '"><b>' + s[1] + '</b><label>Croissance par an (%)<input type="text" inputmode="decimal" class="at-in" data-sc="' + s[0] + '" data-f="cagr" value="' + v(x.cagr) + '"></label>' +
        '<label>Multiple<input type="text" inputmode="decimal" class="at-in" data-sc="' + s[0] + '" data-f="mult" value="' + v(x.mult) + '"></label><div class="lp-prev" data-prev="' + s[0] + '"></div></div>'; }).join('') + '</div>' +
    '<label>Note (facultatif)<input type="text" class="at-in" id="lpNote" value="' + esc(it.note || '') + '" placeholder="ex. multiple = médiane P/FCF sur 10 ans"></label>' +
    '<details class="lp-more"' + (num(it.dette) || SC.some(s => num(((it.sc || {})[s[0]] || {}).base) != null) ? ' open' : '') + '><summary>Plus de réglages (devise, sous-secteur, dette, base différente par scénario)</summary>' +
    '<div class="at-row2"><label>Sous-secteur<input type="text" class="at-in" id="lpSub" list="lpSubs" value="' + esc(it.sousSecteur || '') + '"><datalist id="lpSubs">' + subs.map(s => '<option value="' + esc(s) + '">').join('') + '</datalist></label>' +
    '<label>Devise<select class="at-sel" id="lpDev">' + ['EUR', 'USD', 'GBP', 'GBX', 'CHF', 'JPY', 'SEK', 'DKK', 'CAD', 'HKD'].map(d => '<option' + (it.devise === d ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></label></div>' +
    '<label>Dette nette par action à retirer (EV/EBITDA seulement, sinon vide)<input type="text" inputmode="decimal" class="at-in" id="lpDette" value="' + v(it.dette) + '" placeholder="vide = 0"></label>' +
    '<div class="lp-grid3">' + SC.map(s => '<label>Base, scénario ' + s[1].toLowerCase() + '<input type="text" inputmode="decimal" class="at-in" data-sc="' + s[0] + '" data-f="base" value="' + v(((it.sc || {})[s[0]] || {}).base) + '" placeholder="vide = base commune"></label>').join('') + '</div></details>' +
    '<div class="at-mbtns"><span class="at-warn" id="lpErr"></span><span style="flex:1"></span><button type="button" class="at-btn" id="lpCancel">Annuler</button><button type="button" class="at-btn gold" id="lpOk">Enregistrer</button></div></div></div>';
  const bg = host.firstElementChild, close = () => { ui.modal = null; host.innerHTML = ''; };
  const read = () => { const o = Object.assign({}, it, { nom: $('lpNom').value.trim(), secteur: $('lpSec').value, sousSecteur: $('lpSub').value.trim(), devise: $('lpDev').value, cours: num($('lpCours').value), metric: $('lpMetric').value, base: num($('lpBase').value), dette: num($('lpDette').value), note: $('lpNote').value.trim(), sc: {} });
    SC.forEach(s => { o.sc[s[0]] = { cagr: num(bg.querySelector('[data-sc="' + s[0] + '"][data-f="cagr"]').value), mult: num(bg.querySelector('[data-sc="' + s[0] + '"][data-f="mult"]').value) };
    const bs = num(bg.querySelector('[data-sc="' + s[0] + '"][data-f="base"]').value); if (bs != null) o.sc[s[0]].base = bs; }); return o; };
  const preview = () => { const o = read(), d = devSym(o.devise); SC.forEach(s => { const r = calc(o, s[0]), el = bg.querySelector('[data-prev="' + s[0] + '"]');
    el.innerHTML = r ? 'Prix juste <b>' + fmt(r.juste, 2) + ' ' + d + '</b><br>Dans 5 ans <b>' + fmt(r.p5, 2) + ' ' + d + '</b>' + (r.rdt != null ? '<br>Rendement <b>' + fmt(r.rdt * 100, 1) + ' %/an</b>' : '') : '<span class="at-faint">base et multiple à saisir</span>'; }); };
  bg.addEventListener('input', preview); bg.addEventListener('change', preview); preview();
  bg.addEventListener('mousedown', e => { if (e.target === bg) close(); });
  $('lpCancel').onclick = close;
  $('lpFill').onclick = () => { const c = company($('lpNom').value);
    if (!c){ $('lpFillMsg').textContent = 'Entreprise inconnue de l\'onglet Analyse : saisis les chiffres à la main.'; return; }
    if (c.cours != null) $('lpCours').value = String(+c.cours.toFixed(2)).replace('.', ',');
    if (c.fcf != null){ $('lpBase').value = String(+c.fcf.toFixed(2)).replace('.', ','); $('lpMetric').value = METRICS[0]; }
    if (c.secteur && !$('lpSec').value) $('lpSec').value = c.secteur;
    if (c.sousSecteur && !$('lpSub').value) $('lpSub').value = c.sousSecteur;
    if ([...$('lpDev').options].some(o => o.value === c.devise)) $('lpDev').value = c.devise;
    $('lpFillMsg').textContent = 'Repris : cours' + (c.fcf != null ? ' et FCF par action' : '') + '. Vérifie puis saisis tes scénarios.'; preview(); };
  $('lpOk').onclick = () => { const o = read();
    if (!o.nom){ $('lpErr').textContent = 'Indique le nom de l\'entreprise.'; $('lpNom').focus(); return; }
    if (o.base == null){ $('lpErr').textContent = 'Indique la valeur de la base par action.'; $('lpBase').focus(); return; }
    if (!o.id && Object.values(D.items).some(x => norm(x.nom) === norm(o.nom))){ $('lpErr').textContent = 'Cette entreprise est déjà dans la liste.'; return; }
    const c = company(o.nom); if (c && !o.logo) o.logo = c.logo;
    o.id = o.id || uid(); o.updatedAt = new Date().toISOString(); D.items[o.id] = o; focusOn(o.id);
    markDirty(); close(); render(); };
  if (!it.id) $('lpNom').focus();
}

/* ---------- liens avec le reste de l'appli ---------- */
// Pastille affichée dans la barre d'un dossier de l'Atelier : les 3 prix justes, cliquable vers cette liste.
function chip(name){
  if (!D) return '';
  const it = Object.values(D.items).find(x => norm(x.nom) === norm(name)); if (!it) return '';
  const d = devSym(it.devise), parts = SC.map(s => { const r = calc(it, s[0]); return r ? '<span style="color:' + s[2] + '">' + fmt(r.juste, 0) + '</span>' : null; }).filter(Boolean);
  return parts.length ? ' <button type="button" class="at-crumb lp-chip" data-goprix="' + it.id + '" title="Mes prix justes pessimiste / réaliste / optimiste — ouvrir la liste">🎯 ' + parts.join(' · ') + ' ' + d + '</button>' : '';
}
async function show(id){ if (typeof switchPage === 'function') switchPage(PAGE_ID); await (D ? null : load()); if (id && D && D.items[id]) focusOn(id); render(); }
async function snapshot(){ if (!D || RO) await load(); if (!D || RO) return null; return { version: 1, publishedAt: new Date().toISOString(), items: D.items }; }
async function onShow(force){ if (!D || force === true) await load(); render(); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-page="' + PAGE_ID + '"]'); if (b) setTimeout(onShow, 0); });
// chargé dès l'ouverture de l'appli : la pastille de prix doit être disponible dans l'Atelier sans passer par cette page
load().catch(() => {});
// Téléphone : appli restée ouverte en arrière-plan = copie relue au retour (échec = ce qui est affiché reste)
let roAt = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !RO || Date.now() - roAt < 60000) return;
  roAt = Date.now(); const old = D;
  await load(); if (!D){ D = old; RO = true; serverOk = true; }
  if ($(PAGE_ID) && $(PAGE_ID).classList.contains('active')) render();
});
// Valorisation envoyée depuis l'onglet Valorisation (2026-11-11) : met à jour la fiche de l'entreprise (ou la crée) ;
// l'ancienne valorisation est gardée dans it.history (30 dernières), consultable avec 🕘 sur la ligne. Rien n'est perdu.
async function upsertFromValo(p){
  if (!D) await load();
  if (!D || RO) throw new Error('« Prix par secteur » indisponible (serveur local ?)');
  let it = Object.values(D.items).find(x => norm(x.nom) === norm(p.nom));
  const created = !it, now = new Date().toISOString();
  if (it){
    it.history = it.history || [];
    if (it.base != null || Object.keys(it.sc || {}).length) it.history.unshift({ at: it.updatedAt || null, metric: it.metric || null, base: it.base ?? null, dette: it.dette ?? null, sc: JSON.parse(JSON.stringify(it.sc || {})), cours: it.cours ?? null, source: it.source || 'saisie' });
    it.history = it.history.slice(0, 30);
  } else {
    const c = company(p.nom);
    it = { id: uid(), nom: c ? c.key : p.nom, secteur: c ? c.secteur : '', sousSecteur: c ? c.sousSecteur : '', devise: p.devise || (c ? c.devise : 'EUR'), note: '', logo: c ? c.logo : '', history: [] };
    D.items[it.id] = it;
  }
  Object.assign(it, { metric: p.metric, base: p.base, dette: p.dette != null ? p.dette : null, sc: p.sc, updatedAt: now, source: 'Valorisation · ' + p.methode });
  if (p.cours != null && !company(it.nom)) it.cours = p.cours;
  focusOn(it.id);
  dirty = true; saveErr = null; await save();
  if (saveErr) throw new Error(saveErr);
  if (document.getElementById(PAGE_ID) && document.getElementById(PAGE_ID).offsetParent) render();
  return { created, id: it.id, secteur: it.secteur };
}
// Pour l'onglet Publications : chaque fiche avec son cours, son prix juste (scénario réaliste) et l'écart, en lecture seule.
async function pubItems(){
  if (!D) await load();
  if (!D) return [];
  return Object.values(D.items || {}).map(it => { const c = company(it.nom), r = calc(it, 'real'), pe = calc(it, 'pess'), op = calc(it, 'opt'), cours = coursOf(it).v;
    const sec = sectors().find(s => s.key === it.secteur), tk = c && typeof companies !== 'undefined' && companies[c.key] ? (companies[c.key][companies[c.key].length - 1] || {}).ticker : null;
    return { nom: c ? c.key : it.nom, sym: it.tvSym || tk || null, logo: (c && c.logo) || it.logo || '', secteur: it.secteur || '', secteurLabel: sec ? sec.label : 'Sans secteur',
      cours, juste: r ? r.juste : null, ecart: r ? r.ecart : null, devise: c ? c.devise : (it.devise || 'EUR'), metric: it.metric || null,
      sc: { pess: pe && pe.juste, real: r && r.juste, opt: op && op.juste }, p5: r ? r.p5 : null, rdt: r ? r.rdt : null,
      max: maxPour(r), base: num(it.base), saisie: it.sc || {}, coursAuto: coursOf(it).auto, maj: it.updatedAt || null }; });
}
window.addEventListener('wolf:valo', () => { const p = $(PAGE_ID); if (D && p && p.offsetParent && !ui.modal) render(); });   // taux visé changé dans Valorisation
window.PRIX_UI = { onShow, show, chip, snapshot, pubItems, upsertFromValo, reglette, cible, achatsMax, _state: () => ({ D, RO, ui }), _calc: calc };
})();
