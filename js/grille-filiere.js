/* ============================================================
   ENTREPRISES › GRAPHIQUES (2026-12-22, voir docs/graphique.md) : toutes les entreprises d'une filière en petites bougies.
   Une bougie par semaine, échelle logarithmique, même durée pour toutes. Mes prix, l'achat max, mes niveaux, zones et canaux sont
   LUS (wolfNiveaux, wolfTraces), jamais modifiés ici. Cours : /api/tv/history&ohlc=1, quatre valeurs par demande, une demande à la
   fois, et seulement les cartes visibles à l'écran. Un clic ouvre la fiche (géré par js/entreprises.js, data-open).
   `wolfGrille` = réglages d'affichage.
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit, B = window.BOUGIES; if (!K || !B) return;
const { esc, isNum, nf, sg, px, logo } = K, LS = 'wolfGrille', LOT = 4, FRAIS = 30 * 60000;
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch(e){ return d; } };
const ui = Object.assign({ ans: 3, taille: 'M', tri: 'prix', prix: true, traces: true, mm: true, pareil: false }, lire(LS, {}));
const TAILLES = { G: [560, 300], M: [370, 210], P: [280, 150] }, PC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const el = document.createElement('div'); el.className = 'gf'; const D = {};   // D[sym] = { b: bougies par semaine, at } ou { err }
let F = [], fam = 0, choisir = null, file = [], enCours = false, oeil = null, NIV = {}, TRA = {}, M = {};
const sem = d => Math.floor((d + 3) / 7), jour = s => Date.parse(s) / 864e5;   // numéro de semaine, du lundi au dimanche

/* ---------- cours ---------- */
function semaines(B){
  const out = []; let l = null; B.forEach(b => { if (b.length < 5 || !b.slice(1, 5).every(isNum)) return; const w = sem(b[0] / 86400); if (l && l.w === w){ l.h = Math.max(l.h, b[2]); l.b = Math.min(l.b, b[3]); l.c = b[4]; } else out.push(l = { w, o: b[1], h: b[2], b: b[3], c: b[4] }); });
  let s = 0; out.forEach((x, i) => { s += x.c; if (i >= 30) s -= out[i - 30].c; x.m = i >= 29 ? s / 30 : null; }); return out;
}
const visible = () => el.isConnected && !!el.offsetParent;
async function pomper(){
  if (enCours) return; enCours = true;
  while (file.length && visible()){
    const L = file.splice(0, LOT); L.forEach(s => { D[s] = { charge: true }; carte(s); });
    try {
      const from = new Date(Date.now() - (3 * 365.25 + 31 * 7) * 864e5).toISOString().slice(0, 10), r = await fetch('/api/tv/history?symbols=' + L.map(encodeURIComponent).join(',') + '&from=' + from + '&adj=1&ohlc=1', { cache: 'no-store' }), j = await r.json();
      if (!j.ok) throw new Error(j.error || 'réponse ' + r.status);
      L.forEach(s => { const d = j.data && j.data[s], b = d && d.bars ? semaines(d.bars) : []; D[s] = b.length > 3 ? { b, at: Date.now() } : { err: (j.errors && j.errors[s]) || 'cours absents chez TradingView' }; });
    } catch(e){ L.forEach(s => { D[s] = { err: e.message }; }); }
    if (ui.pareil || ui.tri === 'perf') dessine(); else L.forEach(carte);
  }
  enCours = false;
}
const demander = s => { const d = D[s]; if (d && (d.charge || d.err || Date.now() - d.at < FRAIS) || file.includes(s)) return; file.push(s); setTimeout(pomper, 30); };

/* ---------- dessin ---------- */
const nomAppli = r => { try { const n = tvFullNameForTicker(r.sym); return n ? canonicalCompanyName(n) : r.nom; } catch(e){ return r.nom; } };
const achat = r => B.achats(nomAppli(r), r.sym, r.q.currency);   // mêmes prix que le grand graphique
const fen = b => { const fin = b[b.length - 1].w, n = ui.ans === 1 ? 52 : 156; return { fin, n, V: b.filter(x => x.w > fin - n) }; };
const perf = r => { const d = D[r.sym]; if (!d || !d.b) return null; const V = fen(d.b).V; return (V[V.length - 1].c / V[0].o - 1) * 100; };
function dessiner(cv, r, ech){
  const w = cv.clientWidth, h = cv.clientHeight, k = window.devicePixelRatio || 1, d = D[r.sym]; if (!w || !h || !d || !d.b) return;
  const f = B.fonds(), T = B.teinte, C = B.COUL, { fin, n, V } = fen(d.b), last = V[V.length - 1].c, ax = 52, W = w - ax, c = cv.getContext('2d'); cv.width = w * k; cv.height = h * k; c.scale(k, k);
  c.fillStyle = f.fond; c.fillRect(0, 0, w, h);
  const P = ui.prix ? [[(M[r.sym] || {}).pess, '#EC9483'], [(M[r.sym] || {}).p, '#E0AE4A'], [(M[r.sym] || {}).opt, '#7FC6A4'], [(M[r.sym] || {}).juste, '#E0AE4A', [7, 4]]].filter(x => isNum(x[0]) && x[0] > 0) : [];
  let lo = Math.min(...V.map(x => x.b)), hi = Math.max(...V.map(x => x.h));
  if (ech){ lo = V[0].o * ech[0]; hi = V[0].o * ech[1]; } else P.forEach(p => { if (p[0] > last / 3 && p[0] < last * 3){ lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); } });
  const g = Math.log, dx = W / (n + 2), X = s => (s - fin + n - 0.5) * dx, Y = p => 9 + (g(hi) - g(p)) / ((g(hi) - g(lo)) || 1) * (h - 18), trait = (x0, y0, x1, y1, col, l, t) => { c.beginPath(); c.setLineDash(t || []); c.strokeStyle = col; c.lineWidth = l; c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); };
  const rgba = (x, a) => `rgba(${parseInt(x.slice(1, 3), 16)},${parseInt(x.slice(3, 5), 16)},${parseInt(x.slice(5, 7), 16)},${a})`;
  for (let i = 1; i < 4; i++) trait(0, Math.round(h * i / 4) + .5, W, Math.round(h * i / 4) + .5, f.grille, 1);
  c.save(); c.beginPath(); c.rect(0, 0, W, h); c.clip();
  if (ui.traces){
    (TRA[r.sym] || []).forEach(z => {
      if (z.k === 'zone'){ const col = T(C[z.s]), x = Math.max(-2, X(sem(jour(z.d)))), y = Y(z.h), y2 = Y(z.b); c.fillStyle = rgba(col, .18); c.fillRect(x, y, W - x, Math.max(1, y2 - y)); return; }
      if (z.k !== 'canal') return; const col = T(B.CTY[B.typeCanal(z)]), lg = !!B.reglages().log, u = lg ? Math.log : v => v, v = lg ? Math.exp : x => x, S = p => sem(jour(p[0])), a = S(z.a), b = S(z.b), m = (u(z.b[1]) - u(z.a[1])) / ((b - a) || 1), base = s => u(z.a[1]) + m * (s - a), e = u(z.c[1]) - base(S(z.c));
      const s0 = z.extg ? fin - n : Math.max(fin - n, Math.min(a, b)), s1 = z.ext === false ? Math.max(a, b) : fin + 2;   // droit dans l'échelle où il a été tracé : dessiné par petits segments
      [0, .5, 1].forEach(q => { c.beginPath(); c.setLineDash(q === .5 ? [4, 4] : []); c.strokeStyle = rgba(q === .5 ? col : T((q === 1) === (e > 0) ? C.res : C.sup), .9); c.lineWidth = 1; let on = false; for (let i = 0; i <= 30; i++){ const s = s0 + (s1 - s0) * i / 30, p = v(base(s) + e * q); if (!(p > 0)){ on = false; continue; } c[on ? 'lineTo' : 'moveTo'](X(s), Y(p)); on = true; } c.stroke(); c.setLineDash([]); }); });
    (NIV[r.sym] || []).forEach(x => trait(0, Y(x.p), W, Y(x.p), T(C.niv), 1, [5, 4]));
  }
  V.forEach(x => { const col = x.c >= x.o ? f.haut : f.bas, y0 = Y(Math.max(x.o, x.c)), y1 = Y(Math.min(x.o, x.c)); trait(X(x.w), Y(x.h), X(x.w), Y(x.b), col, 1); c.fillStyle = col; c.fillRect(X(x.w) - dx * .36, y0, Math.max(1, dx * .72), Math.max(1, y1 - y0)); });
  if (ui.mm){ c.beginPath(); c.strokeStyle = T(B.MM[1][1]); c.lineWidth = 1.2; let on = false; V.forEach(x => { if (x.m == null) return; c[on ? 'lineTo' : 'moveTo'](X(x.w), Y(x.m)); on = true; }); c.stroke(); }
  P.forEach(p => trait(0, Y(p[0]), W, Y(p[0]), T(p[1]), 1, p[2])); c.restore();
  c.font = '600 11px Manrope, sans-serif'; c.textBaseline = 'middle'; const pris = [];
  [[last, f.encre]].concat(P.map(p => [p[0], T(p[1])])).forEach(([p, col]) => { let y = Y(p); if (y < 6 || y > h - 6) return; if (pris.some(z => Math.abs(z - y) < 13)) return; pris.push(y); c.fillStyle = col; c.fillRect(W + 3, y - 7, ax - 3, 14); c.fillStyle = f.fond; c.fillText(nf(p, p >= 100 ? 0 : p < 5 ? 2 : 1), W + 7, y); });   // une étiquette qui en recouvrirait une autre n'est pas écrite
}
function memeEchelle(L){ if (!ui.pareil) return null; let a = 1, b = 1; L.forEach(r => { const d = D[r.sym]; if (!d || !d.b) return; const V = fen(d.b).V; V.forEach(x => { a = Math.min(a, x.b / V[0].o); b = Math.max(b, x.h / V[0].o); }); }); return [a, b]; }

/* ---------- page ---------- */
const liste = () => { const L = ((F[fam] || F[0] || {}).L || []).slice(), v = (f, d) => (a, b) => { const x = f(a), y = f(b); return (isNum(x) ? 0 : 1) - (isNum(y) ? 0 : 1) || (isNum(x) && isNum(y) ? (x - y) * d : 0); }; return ui.tri === 'prix' ? L.sort(v(r => r.ecart, 1)) : ui.tri === 'perf' ? L.sort(v(perf, -1)) : L; };
const seg = (nom, k, L) => `<div class="ck-seg" role="group" aria-label="${nom}">${L.map(([v, t]) => `<button type="button" data-gf="${k}" data-x="${v}" aria-pressed="${String(ui[k]) === String(v)}">${t}</button>`).join('')}</div>`;
const bout = (k, t) => `<button type="button" class="ck-chip gf-b" data-gf="${k}" aria-pressed="${!!ui[k]}">${t}</button>`;
function interieur(r){
  const d = D[r.sym] || {}, p = perf(r), e = isNum(r.ecart) ? r.ecart * 100 : null, h = TAILLES[ui.taille][1];
  const tete = `<span class="gf-h">${logo(r.logo, r.nom, 30)}<b>${esc(r.nom)}</b><span>${isNum(r.q.close) ? px(r.q.close, r.q.currency) : 'Cours manquant'}${p == null ? '' : `<small class="${p < 0 ? 'neg' : 'pos'}">${sg(p, 0)}\u00a0% en ${ui.ans} an${ui.ans > 1 ? 's' : ''}</small>`}</span></span>`;
  return `<button type="button" data-open="${esc(r.sym)}" aria-label="Ouvrir la fiche de ${esc(r.nom)}">${tete}${d.b ? `<canvas style="height:${h}px"></canvas>` : ''}</button>${d.b ? '' : `<div class="gf-x" style="height:${h}px">${d.err ? `<p class="ck-note err">Graphique indisponible : ${esc(d.err)}.</p><button type="button" class="ck-link" data-gf="re" data-x="${esc(r.sym)}">Réessayer</button>` : `<p class="ck-note" role="status">${!PC ? 'Les graphiques marchent sur le PC seulement.' : d.charge ? 'Lecture des cours…' : 'En attente…'}</p>`}</div>`}
    <p class="gf-f">${e == null ? 'Prix juste à faire' : `<b class="${e < 0 ? 'pos' : 'neg'}">${sg(e, 0)}\u00a0%</b> face à mon prix juste`}${(TRA[r.sym] || []).length + (NIV[r.sym] || []).length ? ' · mes tracés' : ''}</p>`;
}
function carte(s){ const L = liste(), r = L.find(x => x.sym === s), a = [...el.querySelectorAll('[data-carte]')].find(x => x.dataset.carte === s); if (!r || !a) return; const foc = a.contains(document.activeElement); a.innerHTML = interieur(r); const c = a.querySelector('canvas'); if (c) dessiner(c, r, memeEchelle(L)); if (foc) a.querySelector('button').focus({ preventScroll: true }); }
function dessine(){
  const f = F[fam] || F[0]; if (!f) return; NIV = lire('wolfNiveaux', {}); TRA = lire('wolfTraces', {}); M = {}; if (ui.prix) f.L.forEach(r => { M[r.sym] = achat(r); });
  const L = liste(), n = L.filter(r => r.f).length, a = document.activeElement, foc = a && el.contains(a) && a.dataset.gf ? [a.dataset.gf, a.dataset.x] : null;
  el.innerHTML = `<div class="gf-o"><button type="button" class="ck-chip gf-b" data-gf="va" data-x="-1" aria-label="Filière précédente">◀</button><select class="en-sel big" data-gff aria-label="Choisir une filière">${F.map((x, i) => `<option value="${i}"${x === f ? ' selected' : ''}>${esc(x.nom)} (${x.L.length})</option>`).join('')}</select><button type="button" class="ck-chip gf-b" data-gf="va" data-x="1" aria-label="Filière suivante">▶</button>
      ${seg('Durée', 'ans', [[1, '1 an'], [3, '3 ans']])}${seg('Taille', 'taille', [['G', 'Grands'], ['M', 'Moyens'], ['P', 'Petits']])}${seg('Trier par', 'tri', [['prix', 'Écart à mon prix'], ['perf', 'Hausse'], ['liste', 'Ma liste']])}</div>
    <div class="gf-o">${bout('prix', 'Mes prix')}${bout('traces', 'Mes tracés')}${bout('mm', 'Moyenne 30 semaines')}${bout('pareil', 'Même échelle pour toutes')}<span class="dim">${L.length} entreprises, ${n || 'aucune'} avec un prix juste</span></div>
    <div class="gf-g" style="--l:${TAILLES[ui.taille][0]}px">${L.map(r => `<article class="ck-card gf-k" data-carte="${esc(r.sym)}">${interieur(r)}</article>`).join('')}</div>
    <p class="dim small">Une bougie par semaine, cours TradingView ajustés des divisions, échelle logarithmique. Achats max, corail : pessimiste. Or : réaliste. Vert : optimiste. Or en pointillé : mon prix juste réaliste.</p>`;
  const E = memeEchelle(L); el.querySelectorAll('canvas').forEach(c => dessiner(c, L.find(r => r.sym === c.closest('[data-carte]').dataset.carte), E));
  if (foc){ const b = [...el.querySelectorAll('[data-gf]')].find(x => x.dataset.gf === foc[0] && x.dataset.x === foc[1]); if (b) b.focus({ preventScroll: true }); }
  if (oeil) oeil.disconnect(); if (!PC) return;
  oeil = new IntersectionObserver(X => X.forEach(x => { if (x.isIntersecting) demander(x.target.dataset.carte); else file = file.filter(s => s !== x.target.dataset.carte); }), { rootMargin: '200px' }); el.querySelectorAll('[data-carte]').forEach(a => oeil.observe(a));
}
el.addEventListener('click', e => {
  const b = e.target.closest('[data-gf]'); if (!b) return; e.stopPropagation(); const k = b.dataset.gf, v = b.dataset.x;
  if (k === 're'){ delete D[v]; demander(v); return carte(v); }
  if (k === 'va') return aller((fam + +v + F.length) % F.length);
  if (k === 'ans') ui.ans = +v; else if (k === 'taille' || k === 'tri') ui[k] = v; else ui[k] = !ui[k];
  try { localStorage.setItem(LS, JSON.stringify(ui)); } catch(x){} dessine();
});
function aller(i){ fam = i; file = []; if (choisir) choisir(i); dessine(); }
el.addEventListener('change', e => { if (e.target.dataset.gff == null) return; e.stopPropagation(); aller(+e.target.value); });
let rt = null, larg = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (visible() && el.clientWidth !== larg){ larg = el.clientWidth; dessine(); } }, 200); });
window.GRILLE = { monter(slot, familles, i, cb){ slot.replaceWith(el); F = familles; fam = i || 0; choisir = cb; larg = el.clientWidth; dessine(); }, _st: () => ({ D, file, enCours, ui, M }) };
})();
