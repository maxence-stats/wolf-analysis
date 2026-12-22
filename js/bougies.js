/* ============================================================
   MON GRAPHIQUE EN BOUGIES (2026-12-22, voir docs/analyse.md), dans la fiche entreprise.
   Dessin : Lightweight Charts, la bibliothèque gratuite de TradingView (le widget gratuit, lui, ne sait ni afficher mes prix ni
   ouvrir toutes les actions européennes). Cours : TradingView, /api/tv/history&ohlc=1, bougies quotidiennes regroupées ici.
   Lignes : mes trois prix de Prix par secteur, mon prix payé si l'action cote en euros (positions visibles seulement) et MES NIVEAUX,
   posés à la main. `wolfNiveaux` { '<symbole>': [{ id, p, t }] }, dans KEYS (js/stockage-fichier.js). `wolfBougies` = réglages d'affichage.
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit; if (!K) return;
const { esc, isNum, nf, px } = K, LN = 'wolfNiveaux', LB = 'wolfBougies';
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch(e){ return d; } };
const V = Object.assign({ tf: 'S', ans: 5, mm: true, log: false }, lire(LB, {}));
const TF = [['J', 'Jour'], ['S', 'Semaine'], ['M', 'Mois']], ANS = [[1, '1 an'], [3, '3 ans'], [5, '5 ans'], [10, '10 ans'], [99, 'Tout']];
const PC = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const el = document.createElement('section'); el.className = 'ck-card bg-card';
let cur = null, bars = {}, chart = null, serie = null, mm = null, lignes = [], etat = '', err = null, pose = false, undo = null, form = false, saisie = '', vu = null;
const niveaux = () => lire(LN, {})[cur.sym] || [];
function ecrire(L){ const N = lire(LN, {}); if (L.length) N[cur.sym] = L; else delete N[cur.sym]; try { localStorage.setItem(LN, JSON.stringify(N)); err = null; } catch(e){ err = 'Niveau non enregistré : mémoire du navigateur pleine'; } }
const iso = t => new Date(t * 1000).toISOString().slice(0, 10);
function grouper(B, tf){   // B = [[t, o, h, b, c]] quotidiens
  const out = []; let last = null;
  B.forEach(b => {
    const d = new Date(b[0] * 1000), k = tf === 'J' ? iso(b[0]) : tf === 'M' ? iso(b[0]).slice(0, 7) : iso(b[0] - ((d.getUTCDay() + 6) % 7) * 86400);
    if (last && last.k === k){ last.high = Math.max(last.high, b[2]); last.low = Math.min(last.low, b[3]); last.close = b[4]; }
    else out.push(last = { k, time: tf === 'M' ? k + '-01' : k, open: b[1], high: b[2], low: b[3], close: b[4] });
  });
  return out;
}
function moyenne(A, n){ const out = []; let s = 0; A.forEach((x, i) => { s += x.close; if (i >= n) s -= A[i - n].close; if (i >= n - 1) out.push({ time: x.time, value: s / n }); }); return out; }
function paye(){   // prix payé en euros, positions visibles seulement (PEA et CTO : code entré, voir heldAll)
  if (cur.dev !== 'EUR' || !K.heldAll().includes(cur.sym)) return null;
  const A = MP_UI._state().D.accounts; let q = 0, c = 0;
  ['wolf'].concat(typeof persoUnlocked !== 'undefined' && persoUnlocked ? ['pea', 'cto'] : []).forEach(k => { const p = MP_ENGINE.replay((A[k] || {}).ops || []).pos[cur.sym]; if (p && p.qty > 0){ q += p.qty; c += p.cost; } });
  return q ? c / q : null;
}
function toutes(){
  const L = [['Pessimiste', cur.pess, '#EC9483'], ['Mon prix juste', cur.juste, '#E0AE4A'], ['Optimiste', cur.opt, '#7FC6A4']].filter(x => isNum(x[1]) && x[1] > 0);
  const p = paye(); if (p) L.push(['Prix payé', p, '#9DB7D5']);
  return L.map(x => ({ t: x[0], p: x[1], c: x[2] })).concat(niveaux().map(n => ({ t: n.t || 'Mon niveau', p: n.p, c: '#F1EFEA', id: n.id })));
}
const seg = (nom, L, v, k) => `<div class="ck-seg" role="group" aria-label="${nom}">${L.map(([a, t]) => `<button type="button" data-bg="${k}" data-v="${a}" aria-pressed="${a === v}">${t}</button>`).join('')}</div>`;
function cadre(){
  const N = niveaux(), d = bars[cur.sym], c = d && d[d.length - 1][4];
  el.innerHTML = `<div class="ck-top"><h2>Mon graphique</h2><div class="bg-tools">${seg('Durée d’une bougie', TF, V.tf, 'tf')}${seg('Période', ANS, V.ans, 'ans')}</div></div>
    <div class="bg-box" id="bgBox"${etat === 'ok' ? '' : ' hidden'}></div>${etat === 'ok' ? '' : `<p class="ck-note${etat ? ' err' : ''}" role="status">${etat ? esc(etat) + '. <button type="button" class="ck-link" data-bg="re">Réessayer</button>' : 'Lecture des bougies TradingView…'}</p>`}
    ${err ? `<p class="ck-note err" role="alert">${esc(err)}.</p>` : ''}${undo ? `<p class="pn-undo" role="status">${esc(undo.t)} <button type="button" class="ck-link" data-bg="undo">↶ Annuler</button></p>` : ''}
    <div class="bg-bas"><button type="button" class="ck-chip" data-bg="pose" aria-pressed="${pose}">${pose ? 'Clique sur le graphique…' : 'Poser un niveau'}</button><button type="button" class="ck-chip" data-bg="mm" aria-pressed="${V.mm}">Moyenne 200 semaines</button><button type="button" class="ck-chip" data-bg="log" aria-pressed="${V.log}">Échelle log</button><button type="button" class="ck-chip" data-bg="grand">Agrandir</button></div>
    ${form ? `<form class="bg-form" data-bgform><label>Prix<input name="p" inputmode="decimal" required value="${esc(saisie)}"></label><label>Nom du niveau<input name="t" maxlength="30" placeholder="Ex. Support, zone d’achat" autocomplete="off"></label><button type="submit" class="pn-b main">Ajouter</button><button type="button" class="pn-b" data-bg="non">Fermer</button></form>` : ''}
    ${N.length ? `<ul class="bg-niv">${N.slice().sort((a, b) => b.p - a.p).map(n => `<li><b>${px(n.p, cur.dev)}</b><span>${esc(n.t || 'Mon niveau')}</span>${c ? `<small>${n.p >= c ? '+' : '−'}${nf(Math.abs(n.p / c - 1) * 100, 0)}\u00a0% du cours</small>` : ''}<button type="button" class="ck-link" data-bg="del" data-id="${n.id}">Retirer</button></li>`).join('')}</ul>` : ''}
    <p class="dim small">${toutes().some(x => !x.id) ? 'Mes prix viennent de Prix par secteur.' : 'Fais ton prix juste : il s’affichera ici.'} Cours TradingView ajustés des divisions, dessinés avec Lightweight Charts de TradingView.</p>`;
}
function dessiner(){
  if (chart){ chart.remove(); chart = null; } lignes = [];
  cadre(); const box = el.querySelector('#bgBox'); if (etat !== 'ok' || !box) return;
  const L = window.LightweightCharts, Q = bars[cur.sym], A = grouper(Q, V.tf), P = { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false };
  const max = A.reduce((m, x) => Math.max(m, x.high), 0), dec = max < 5 ? 3 : 2;
  chart = L.createChart(box, { autoSize: true, layout: { background: { color: 'transparent' }, textColor: '#C9CDCF', fontFamily: 'Manrope, sans-serif', fontSize: 13 }, grid: { vertLines: { color: '#2B3136' }, horzLines: { color: '#2B3136' } },
    rightPriceScale: { borderColor: '#343B41', mode: V.log ? L.PriceScaleMode.Logarithmic : L.PriceScaleMode.Normal, scaleMargins: { top: 0.08, bottom: 0.08 } }, timeScale: { borderColor: '#343B41' }, localization: { locale: 'fr-FR', priceFormatter: v => nf(v, dec) }, crosshair: { mode: L.CrosshairMode.Normal } });
  const T = toutes(), c = A[A.length - 1].close, proches = T.filter(x => x.p > c / 3 && x.p < c * 3).map(x => x.p);   // un niveau très loin n'écrase pas les bougies
  serie = chart.addCandlestickSeries({ upColor: '#7FC6A4', downColor: '#EC9483', borderVisible: false, wickUpColor: '#7FC6A4', wickDownColor: '#EC9483', priceFormat: { type: 'price', precision: dec, minMove: Math.pow(10, -dec) },
    autoscaleInfoProvider: o => { const r = o(); if (r && r.priceRange && proches.length){ r.priceRange.minValue = Math.min(r.priceRange.minValue, ...proches); r.priceRange.maxValue = Math.max(r.priceRange.maxValue, ...proches); } return r; } });
  serie.setData(A.map(({ time, open, high, low, close }) => ({ time, open, high, low, close })));
  if (V.mm){ mm = chart.addLineSeries(Object.assign({ color: '#9DB7D5', lineWidth: 2 }, P)); const M = moyenne(grouper(Q, 'S'), 200), R = []; let i = -1; A.forEach((b, k) => { const n = A[k + 1] ? A[k + 1].time : '9999'; while (M[i + 1] && M[i + 1].time < n) i++; if (i >= 0) R.push({ time: b.time, value: M[i].value }); }); mm.setData(R); }   // une valeur par bougie : pas de trou dans l'axe du temps
  T.forEach(x => serie.createPriceLine({ price: x.p, color: x.c, lineWidth: 2, lineStyle: x.id ? L.LineStyle.Dashed : L.LineStyle.Solid, axisLabelVisible: true, title: x.t }));
  const fin = A[A.length - 1].time, d = new Date(fin); d.setFullYear(d.getFullYear() - V.ans); const deb = d.toISOString().slice(0, 10);
  if (V.ans > 50 || deb <= A[0].time) chart.timeScale().fitContent(); else chart.timeScale().setVisibleRange({ from: deb, to: fin });
  chart.subscribeClick(p => { if (!pose || !p.point) return; const v = serie.coordinateToPrice(p.point.y); if (!(v > 0)) return; pose = false; form = true; saisie = nf(v, dec).replace(/[\s\u202f\u00a0]/g, ''); if (document.fullscreenElement) document.exitFullscreen(); dessiner(); const i = el.querySelector('[name=t]'); if (i) i.focus(); });
}
async function charger(){
  const s = cur.sym; if (bars[s]){ etat = 'ok'; if (window.LightweightCharts) return dessiner(); }
  etat = ''; dessiner(); const fin = m => { if (cur.sym === s){ etat = m; dessiner(); } };
  if (PC) return fin('Le graphique en bougies marche sur le PC seulement');
  try {
    const [ok, r] = await Promise.all([ensureLightweightCharts(), fetch('/api/tv/history?symbols=' + encodeURIComponent(s) + '&from=2000-01-01&adj=1&ohlc=1', { cache: 'no-store' })]);
    if (!ok) throw new Error('outil de dessin non chargé, vérifie ta connexion internet');
    const j = await r.json(), d = j.ok && j.data && j.data[s]; if (!d || !d.bars || d.bars.length < 5 || d.bars[0].length < 5) throw new Error((j.errors && j.errors[s]) || j.error || 'cours absents chez TradingView');
    bars[s] = d.bars.filter(b => b.slice(1, 5).every(isNum)); fin('ok');
  } catch(e){ fin('Graphique indisponible : ' + e.message); }
}
el.addEventListener('click', e => {
  const b = e.target.closest('[data-bg]'); if (!b) return; const a = b.dataset.bg, v = b.dataset.v;
  if (a !== 'undo') undo = null;
  if (a === 're') return charger();
  if (a === 'grand'){ const x = el.querySelector('#bgBox'); if (x && x.requestFullscreen) x.requestFullscreen().catch(() => {}); return; }
  if (a === 'tf') V.tf = v; else if (a === 'ans') V.ans = +v; else if (a === 'mm') V.mm = !V.mm; else if (a === 'log') V.log = !V.log;
  else if (a === 'pose'){ pose = !pose; form = pose; saisie = ''; } else if (a === 'non'){ form = pose = false; }
  else if (a === 'del'){ const N = niveaux(), n = N.find(x => x.id === b.dataset.id), s = cur.sym; ecrire(N.filter(x => x !== n)); undo = { t: 'Niveau à ' + px(n.p, cur.dev) + ' retiré.', f: () => { if (cur.sym === s) ecrire(niveaux().concat(n)); } }; }
  else if (a === 'undo'){ const u = undo; undo = null; if (u) u.f(); }
  try { localStorage.setItem(LB, JSON.stringify(V)); } catch(x){}
  dessiner();
});
el.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, p = parseFloat(f.elements.p.value.replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')); undo = null;
  if (!(p > 0)){ err = 'Écris un prix, par exemple 52,30'; saisie = f.elements.p.value; dessiner(); return; }
  err = null; ecrire(niveaux().concat({ id: 'n' + Date.now().toString(36), p, t: f.elements.t.value.trim() })); form = pose = false; dessiner();
});
window.BOUGIES = { _test: { grouper, moyenne, toutes: () => toutes(), etat: () => ({ etat, cur, n: cur && bars[cur.sym] && bars[cur.sym].length }) },
  monter(slot, x){   // x = { sym, dev, pess, juste, opt } ; la carte est gardée d'un dessin de la fiche à l'autre
    if (!slot) return; const sig = JSON.stringify(x), meme = cur && cur.sym === x.sym;
    slot.replaceWith(el); if (!meme){ pose = form = false; undo = err = null; }
    if (vu) vu.disconnect(); const deja = meme && chart && el.dataset.sig === sig; cur = x; el.dataset.sig = sig; if (deja) return;
    if (!meme || !bars[x.sym]){ etat = ''; dessiner(); }
    vu = new IntersectionObserver(E => { if (E.some(i => i.isIntersecting)){ vu.disconnect(); charger(); } }, { rootMargin: '300px' }); vu.observe(el);   // rien n'est chargé tant que la carte n'approche pas de l'écran
  } };
})();
