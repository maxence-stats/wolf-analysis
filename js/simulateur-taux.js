/* ============================================================
   MARCHÉ › TAUX ET INFLATION (2026-12-22, voir docs/simulateur-taux.md)
   « Et si les taux ou l'inflation bougent ? » : réaction PASSÉE de chaque valeur, jamais une prévision ni un conseil.
   Mesure : dix ans de semaines ; hausse de l'action expliquée par la variation du taux réel américain à 10 ans (FRED DFII10), de
   l'inflation attendue à 10 ans (FRED T10YIE) et par son marché (S&P 500 ou STOXX 600). Marge d'erreur de Newey-West.
   Lien solide : effet plus de deux fois sa marge d'erreur ET même sens sur chaque moitié des dix ans.
   Wolf Portfolio seulement : aucun PEA, CTO, épargne ni SCPI ici. Calcul gardé 7 jours dans `wolfTauxCalc` (recalculable, hors KEYS).
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit; if (!K) return;
const { esc, isNum, nf, logo, tvLogo } = K, PAGE = 'pageMacroTaux', LS = 'wolfTauxCalc', VER = 1, $ = id => document.getElementById(id), PC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const sg = (v, d = 1) => (+Math.abs(v).toFixed(d) === 0 ? '' : v > 0 ? '+' : '−') + nf(Math.abs(v), d);
const FRED = ['FRED:DGS10', 'FRED:DFII10', 'FRED:T10YIE'], MARCHES = ['AMEX:SPY', 'TVC:SXXP'], DEBUT = '2015-06-01', N = 520, LOT = 12, J7 = 7 * 864e5;
const marche = s => /^(NYSE|NASDAQ|AMEX|TSX):/.test(s) ? MARCHES[0] : MARCHES[1];
const MOMENTS = [['Les taux flambent', '2021-12-31', '2022-10-21'], ['L’inflation repart', '2020-08-07', '2021-03-19'], ['Les taux montent encore', '2023-04-07', '2023-10-20'], ['Les taux redescendent', '2023-10-20', '2023-12-29'], ['Détente de 2019', '2018-11-09', '2019-08-30']];
let R = null, fams = [], pos = {}, posErr = null, Q = {}, prog = null, err = null, enCours = false, base = null, RET = {};
const S = { m: 'si', t: 1, i: 0, e: 0, f: null, sol: true, q: '', n: 12 };

/* ---------- calcul ---------- */
const jours = d => Date.parse(d) / 864e5;
function vendredis(fin){ const out = []; for (let d = jours('2015-06-05'); d <= fin; d += 7) out.push(d); return out; }
function hebdo(B, V){ let i = -1; return V.map(d => { const t = d * 86400 + 86399; while (i + 1 < B.length && B[i + 1][0] <= t) i++; return i < 0 || t - B[i][0] > 12 * 86400 ? NaN : B[i][B[i].length - 1]; }); }
const diff = (v, f = x => x) => v.slice(1).map((x, i) => f(x) - f(v[i]));
function inverse(A){ const n = A.length, M = A.map((r, i) => r.concat(A.map((_, j) => i === j ? 1 : 0))); for (let i = 0; i < n; i++){ let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; const d = M[i][i]; if (!d) throw new Error('calcul impossible'); M[i] = M[i].map(x => x / d); for (let k = 0; k < n; k++) if (k !== i){ const f = M[k][i]; M[k] = M[k].map((x, j) => x - f * M[i][j]); } } return M.map(r => r.slice(n)); }
function regression(y, X){   // moindres carrés, erreurs de Newey-West sur 4 semaines
  const Y = [], Z = []; y.forEach((v, i) => { const x = X.map(c => c[i]); if (isFinite(v) && x.every(isFinite)){ Y.push(v); Z.push([1, ...x]); } }); const n = Y.length, k = X.length + 1; if (n < 200) return null;
  const mat = f => Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_, b) => f(a, b))), I = inverse(mat((a, b) => Z.reduce((s, r) => s + r[a] * r[b], 0))), v = I.map((_, a) => Z.reduce((s, r, i) => s + r[a] * Y[i], 0));
  const b = I.map(r => r.reduce((s, x, j) => s + x * v[j], 0)), G = Z.map((r, i) => { const e = Y[i] - r.reduce((s, x, j) => s + x * b[j], 0); return r.map(x => x * e); });
  const W = mat((a, c) => { let s = 0; for (let l = 0; l <= 4; l++){ const w = 1 - l / 5; for (let i = l; i < n; i++) s += l ? w * (G[i][a] * G[i - l][c] + G[i - l][a] * G[i][c]) : G[i][a] * G[i][c]; } return s; });
  const prod = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, m) => s + x * B[m][j], 0))), C = prod(prod(I, W), I); return { b, se: b.map((_, i) => Math.sqrt(C[i][i])), n };
}
function reaction(y, m){   // [taux : effet, marge, solide, inflation : effet, marge, solide] pour un point, en %
  const T = y.length, f = (a, b) => regression(y.slice(a, b), [base.dr, base.di, base.m[m]].map(c => c.slice(a, b))), d = Math.max(0, T - N), tout = f(d, T); if (!tout || tout.n < 260) return null;
  const mi = T - Math.floor((T - d) / 2), H = [f(d, mi), f(mi, T)], un = k => [+(tout.b[k] * 100).toFixed(2), +(tout.se[k] * 100).toFixed(2), Math.abs(tout.b[k]) >= 2 * tout.se[k] && H.every(h => h && h.b[k] * tout.b[k] > 0) ? 1 : 0]; return un(1).concat(un(2));
}
const vrais = (y, m) => base.ep.map(e => { const L = y.slice(e.a, e.b); return L.length && L.every(isFinite) ? +(100 * (Math.exp(L.reduce((a, b) => a + b, 0)) - Math.exp(base.m[m].slice(e.a, e.b).reduce((a, b) => a + b, 0)))).toFixed(1) : null; });
const rendements = B => diff(hebdo(B, base.V), Math.log).map(x => Math.abs(x) > .6 ? NaN : x);

/* ---------- données ---------- */
async function histo(L, adj){
  let e = null; for (let k = 0; k < 2; k++){ try { const r = await fetch('/api/tv/history?symbols=' + L.map(encodeURIComponent).join(',') + '&from=' + DEBUT + (adj ? '&adj=1' : ''), { cache: 'no-store' }), j = await r.json(); if (!j.ok) throw new Error(j.error || 'réponse ' + r.status); return j; } catch(x){ e = x; await new Promise(z => setTimeout(z, 1500)); } } throw e;
}
async function socle(){   // taux, inflation attendue et marchés
  if (base) return; const f = await histo(FRED), m = await histo(MARCHES, true), g = s => { const d = (f.data || {})[s] || (m.data || {})[s]; if (!d || !d.bars || d.bars.length < 500) throw new Error('série ' + s + ' indisponible'); return d.bars; };
  const fin = Math.min(...FRED.concat(MARCHES).map(s => { const b = g(s); return b[b.length - 1][0] / 86400; })), V = vendredis(Math.floor(fin) + 1), w = {}; FRED.forEach(s => { w[s] = hebdo(g(s), V); });
  const o = { V, dr: diff(w[FRED[1]]), di: diff(w[FRED[2]]), m: {} }; MARCHES.forEach(s => { o.m[s] = diff(hebdo(g(s), V), Math.log); });
  o.ep = MOMENTS.map(([t, a, b]) => { const i = V.findIndex(d => d >= jours(a)), j = V.findIndex(d => d >= jours(b)), x = s => +(w[s][j] - w[s][i]).toFixed(2); return { t, a: i, b: j, du: a, au: b, tx: x(FRED[0]), i: x(FRED[2]), idx: MARCHES.map(s => Math.round(100 * (Math.exp(o.m[s].slice(i, j).reduce((p, q) => p + q, 0)) - 1))) }; });
  const l = a => a.filter(isFinite).pop(); o.dgs = l(w[FRED[0]]); o.le = V[V.length - 1]; base = o;
}
async function positions(){   // Wolf Portfolio seulement, poids en euros au cours du moment
  posErr = null; await MP_UI.preload(); const D = MP_UI._state().D; if (!D) throw new Error('portefeuille illisible');
  const P = MP_ENGINE.replay((D.accounts.wolf || {}).ops || []).pos, L = Object.keys(P).filter(s => P[s].qty > 0); if (!L.length) return {};
  const q = await K.scan(L, ['close', 'currency']), dv = c => c === 'GBX' ? 'GBP' : c, C = [...new Set(L.map(s => q[s] && dv(q[s].currency)).filter(c => c && c !== 'EUR'))], x = C.length ? await K.scan(C.map(c => 'FX_IDC:EUR' + c), ['close']) : {}, v = {};
  L.forEach(s => { const o = q[s], c = o && dv(o.currency), f = c === 'EUR' ? 1 : c && x['FX_IDC:EUR' + c] && x['FX_IDC:EUR' + c].close; if (!o || !isNum(o.close) || !f) throw new Error('cours ou change manquant pour ' + s); v[s] = P[s].qty * o.close / (o.currency === 'GBX' ? 100 : 1) / f; });
  const t = Object.values(v).reduce((a, b) => a + b, 0); L.forEach(s => { v[s] /= t; }); return v;
}
function mesurer(s, d){ if (!d || !d.bars || d.bars.length < 10){ R.v[s] = { non: 'cours absents chez TradingView' }; return; } const y = RET[s] = rendements(d.bars), m = marche(s); R.v[s] = { c: reaction(y, m), ep: vrais(y, m) }; }
const signature = () => Object.keys(pos).sort().map(s => s + ':' + pos[s].toFixed(3)).join('|');
async function portefeuille(){   // la réaction de l'ensemble, avec mes poids d'aujourd'hui
  const L = Object.keys(pos); if (!L.length){ R.P = null; return; } if (R.P && R.P.sig === signature()) return;
  await socle(); const abs = L.filter(s => !RET[s]); if (abs.length){ const j = await histo(abs, true); abs.forEach(s => mesurer(s, (j.data || {})[s])); }
  const ok = L.filter(s => RET[s] && R.v[s].c), w = ok.reduce((a, s) => a + pos[s], 0), som = X => { const t = X.reduce((a, s) => a + pos[s], 0); return base.dr.map((_, i) => X.reduce((a, s) => a + pos[s] / t * RET[s][i], 0)); };
  const y = ok.length ? som(ok) : null;
  R.P = { sig: signature(), c: y ? reaction(y, MARCHES[0]) : null, sans: L.filter(s => !ok.includes(s)), part: w, ep: base.ep.map((_, k) => { const X = L.filter(s => R.v[s].ep && isNum(R.v[s].ep[k])), t = X.reduce((a, s) => a + pos[s], 0); return t ? { v: X.reduce((a, s) => a + pos[s] * R.v[s].ep[k], 0) / t, part: t } : null; }) };
}
const garder = () => { try { localStorage.setItem(LS, JSON.stringify(R)); } catch(e){ console.warn('Taux et inflation : résultat non gardé', e); } };
const actif = () => { const p = $(PAGE); return !!p && p.classList.contains('active'); };
const toutes = () => [...new Set(fams.flatMap(f => f.symbols).concat(Object.keys(pos)))];
async function calculer(force){
  if (enCours) return; enCours = true; err = null;
  try {
    if (!await UNIVERS_EXPORT.ready()) throw new Error('liste Wolf Univers introuvable'); fams = UNIVERS_UI._state().D.familles;
    try { pos = await positions(); } catch(e){ pos = {}; posErr = e.message; }
    const L = toutes(); for (let i = 0; i < L.length; i += 150) Object.assign(Q, await K.scan(L.slice(i, i + 150), ['description', 'logoid']).catch(() => ({})));
    if (!R){ try { const x = JSON.parse(localStorage.getItem(LS)); if (x && x.ver === VER) R = x; } catch(e){} }
    dessine(); const vieux = !R || !R.fini || force || Date.now() - R.fini > J7;
    let F = vieux ? L : L.filter(s => !R.v[s]); const garde = R;
    if (vieux || F.length){
      prog = { n: 0, t: F.length }; suivi(); if (vieux){ base = null; RET = {}; } await socle();
      if (vieux) R = { ver: VER, fini: null, v: {}, P: null, le: base.le, dgs: base.dgs, ep: base.ep.map(({ t, du, au, tx, i, idx }) => ({ t, du, au, tx, i, idx })) };
      const ancien = vieux && garde && garde.fini ? garde : null, neuf = R; if (ancien) R = ancien;
      for (let i = 0; i < F.length; i += LOT){   // une demande à la fois ; en pause dès que la page n'est plus à l'écran
        while (!actif()) await new Promise(z => setTimeout(z, 1000));
        const X = F.slice(i, i + LOT), vu = R; let j = null, m = ''; try { j = await histo(X, true); } catch(e){ m = e.message; }
        R = neuf; X.forEach(s => { if (j) mesurer(s, (j.data || {})[s]); else R.v[s] = { non: 'cours non lus (' + m + ')' }; }); if (ancien) R = vu; prog.n = Math.min(F.length, i + LOT); suivi();
      }
      R = neuf; if (vieux && F.filter(s => R.v[s].non).length > F.length / 3){ R = ancien; throw new Error('TradingView n’a pas répondu pour trop d’entreprises'); }
      if (vieux) R.fini = Date.now();
    }
    if (!posErr) await portefeuille(); garder();
  } catch(e){ err = e.message; console.warn('Taux et inflation', e); }
  prog = null; enCours = false; dessine();
}

/* ---------- page ---------- */
const nom = s => Q[s] && Q[s].description ? UNIVERS_UI.short(Q[s].description) : s.split(':')[1];
const effet = c => { if (!c) return null; const a = c[0] * S.t, b = c[3] * S.i; return { v: a + b, e: 1.645 * Math.hypot(c[1] * S.t, c[4] * S.i), ok: !!(Math.abs(a) >= Math.abs(b) ? c[2] : c[5]) }; };
function lire(s){ const x = R.v[s]; if (!x) return { v: null, non: 'pas encore calculée' }; if (x.non) return { v: null, non: x.non }; if (S.m === 'si') return effet(x.c) || { v: null, non: 'pas assez d’historique' }; const v = x.ep[S.e]; return isNum(v) ? { v, ok: true } : { v: null, non: 'pas encore cotée' }; }
const barre = (v, mx, ok) => `<span class="tx-b${ok ? '' : ' pale'}" aria-hidden="true"><i class="${v < 0 ? 'c' : 'g'}" style="${v < 0 ? 'right' : 'left'}:50%;width:${Math.min(50, Math.abs(v) / mx * 50)}%"></i></span>`;
const val = r => r.v == null ? '<b class="dim">—</b>' : `<b class="${r.ok ? r.v < 0 ? 'neg' : 'pos' : 'dim'}">${sg(r.v)}\u00a0%</b>`;
const bnom = s => `<button type="button" class="en-name" data-txo="${esc(s)}">${esc(nom(s))}</button>`;
function suivi(){ const p = $('txProg'); if (!p) return; p.hidden = !prog; if (prog) p.innerHTML = `<p>${R && R.fini ? 'Mise à jour du calcul' : 'Premier calcul : je lis dix ans de cours'}, ${prog.n} valeurs sur ${prog.t}. Une demande à la fois, l’appli reste utilisable.</p><progress max="${prog.t}" value="${prog.n}"></progress>`; }
function commandes(){
  const c = $('txCmd'); if (!c) return;
  if (S.m === 'si') c.innerHTML = `<h2>Et si, demain…</h2>${[['t', 'Taux d’intérêt, hors inflation', 1, .1], ['i', 'Inflation attendue', .5, .05]].map(([k, l, m, p]) => `<div class="tx-s"><label for="tx_${k}">${l}</label><output for="tx_${k}"></output><input type="range" id="tx_${k}" min="-${m}" max="${m}" step="${p}" value="${S[k]}"></div>`).join('')}<p class="dim small" id="txDix"></p><div class="gf-o">${[['Les taux montent', 1, 0], ['Les taux baissent', -1, 0], ['L’inflation repart', 0, .5], ['Les deux', 1, .5]].map(([n, a, b]) => `<button type="button" class="ck-chip gf-b" data-txp="${a},${b}">${n}</button>`).join('')}</div>`;
  else { const e = R.ep[S.e], d = x => new Date(x + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }), pt = v => sg(v, 2) + ' point' + (Math.abs(v) >= 2 ? 's' : '');
    c.innerHTML = `<h2>Ce qui s’est vraiment passé</h2><div class="gf-o">${R.ep.map((x, k) => `<button type="button" class="ck-chip gf-b" data-txe="${k}" aria-pressed="${k === S.e}">${esc(x.t)}</button>`).join('')}</div><p class="tx-q">De ${d(e.du)} à ${d(e.au)}</p><p>Taux américain à 10 ans : <b>${pt(e.tx)}</b><br>Inflation attendue : <b>${pt(e.i)}</b></p><p class="dim small">S&amp;P 500 : ${sg(e.idx[0], 0)}\u00a0%, STOXX 600 : ${sg(e.idx[1], 0)}\u00a0%</p>`; }
}
function resultats(){
  if (!$('txRes')) return; const si = S.m === 'si', z = si && !S.t && !S.i;
  if (si && $('tx_t')){ const o = $('txCmd').querySelectorAll('output'); o[0].textContent = sg(S.t) + ' point'; o[1].textContent = sg(S.i, 2) + ' point'; $('txDix').textContent = `Taux américain à 10 ans : ${nf(R.dgs, 2)} % aujourd’hui, ${nf(R.dgs + S.t + S.i, 2)} % dans ce cas.`; $('txCmd').querySelectorAll('[data-txp]').forEach(b => b.setAttribute('aria-pressed', b.dataset.txp === S.t + ',' + S.i)); }
  const P = R.P, p = P && (si ? effet(P.c) : P.ep[S.e]);
  $('txRes').innerHTML = '<h2>Mon Wolf Portfolio</h2>' + (posErr ? `<p class="ck-note err">Portefeuille indisponible : ${esc(posErr)}.</p>` : !P ? `<p class="ck-note">${prog ? 'Calcul en cours…' : 'Aucune position dans le Wolf Portfolio.'}</p>` : !p ? '<p class="ck-note">Pas assez d’historique pour ces positions.</p>' : `<p class="tx-g ${z ? '' : p.v < 0 ? 'neg' : 'pos'}">${sg(p.v)}\u00a0%</p><p class="tx-q">${z ? 'Bouge un curseur pour voir l’effet.' : (p.v < 0 ? 'Moins bien que ' : 'Mieux que ') + (si ? 'le S&amp;P 500' : 'son marché')}</p>${z ? '' : `<p class="dim">${si ? `Réaction habituelle depuis dix ans${p.ok ? '' : ', <b>lien incertain</b>'}. Fourchette : de ${sg(p.v - p.e)}\u00a0% à ${sg(p.v + p.e)}\u00a0%. Le marché entier peut monter ou baisser en même temps : ce n’est pas compté ici.` : 'Écart réel sur la période, avec mes positions d’aujourd’hui.'}</p>`}${si && P.sans.length ? `<p class="dim small">Sans ${P.sans.map(s => esc(nom(s))).join(', ')} : pas assez d’historique.</p>` : ''}`);
  const mk = s => ({ s, r: lire(s) }), H = Object.keys(pos).map(mk).sort((a, b) => (a.r.v ?? 999) - (b.r.v ?? 999)), mx = Math.max(1, ...H.map(x => Math.abs(x.r.v || 0)));
  $('txPos').innerHTML = H.map(x => `<div class="tx-l">${logo(tvLogo((Q[x.s] || {}).logoid), nom(x.s), 34)}<div>${bnom(x.s)}<small>${nf(pos[x.s] * 100, 0)}\u00a0% du portefeuille${si && x.r.v != null && !x.r.ok && !z ? ', lien incertain' : ''}</small></div>${x.r.v == null ? `<span class="dim small">${esc(x.r.non)}</span>` : barre(x.r.v, mx, x.r.ok)}${val(x.r)}</div>`).join('') || '<p class="ck-note">Aucune position à montrer.</p>';
  const F = fams.map(f => { const L = f.symbols.map(lire).filter(r => r.v != null), k = L.filter(r => r.ok).length; return { n: f.court, N: L.length, k, v: L.length ? L.reduce((a, r) => a + r.v, 0) / L.length : null }; }).filter(f => f.N).sort((a, b) => a.v - b.v), fm = Math.max(1, ...F.map(f => Math.abs(f.v)));
  $('txFam').innerHTML = F.map(f => `<button type="button" class="tx-l tx-f" data-txf="${esc(f.n)}" aria-pressed="${S.f === f.n}"><span><b>${esc(f.n)}</b><small>${si ? z ? '' : `${f.k} lien${f.k > 1 ? 's' : ''} solide${f.k > 1 ? 's' : ''} sur ${f.N}` : f.N + ' entreprises'}</small></span>${barre(f.v, fm, !si || f.k / f.N >= .3)}<b class="${!si || f.k / f.N >= .3 ? f.v < 0 ? 'neg' : 'pos' : 'dim'}">${sg(f.v)}\u00a0%</b></button>`).join('');
  const pl = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), w = pl(S.q); let L = fams.filter(f => !S.f || f.court === S.f).flatMap(f => f.symbols.map(s => Object.assign(mk(s), { f: f.court }))).filter(x => !w || pl(nom(x.s) + ' ' + x.s).includes(w)); if (si && S.sol && !w) L = L.filter(x => x.r.ok);
  L.sort((a, b) => Math.abs(b.r.v || 0) - Math.abs(a.r.v || 0)); const bm = Math.max(1, ...L.map(x => Math.abs(x.r.v || 0)));
  $('txT').textContent = `${S.f || 'Toute ma base'} : ${L.length} entreprise${L.length > 1 ? 's' : ''}`; const b = $('txSol'); b.hidden = !si; b.setAttribute('aria-pressed', S.sol);
  $('txBase').innerHTML = L.slice(0, S.n).map(x => `<div class="tx-l tx-x">${logo(tvLogo((Q[x.s] || {}).logoid), nom(x.s), 34)}<div>${bnom(x.s)}<small>${esc(x.f)}</small></div>${x.r.v == null ? '<span></span>' : barre(x.r.v, bm, x.r.ok)}${val(x.r)}<small class="${x.r.ok && si ? 'or' : 'dim'}">${x.r.v == null ? esc(x.r.non) : si && !z ? x.r.ok ? 'lien solide' : 'lien incertain' : ''}</small></div>`).join('') || '<p class="ck-note">Aucune entreprise ne passe ce filtre.</p>';
  $('txPlus').hidden = L.length <= S.n; $('txPlus').textContent = `Voir les ${L.length - S.n} autres`;
}
function dessine(){
  const el = $(PAGE); if (!el || !actif()) return; const pret = R && R.fini, jour = t => new Date(t).toLocaleDateString('fr-FR');
  el.innerHTML = `<div class="ck-page tx"><header class="en-head"><h1>Taux et inflation</h1>${pret ? `<div class="ck-seg" role="group" aria-label="Mode">${[['si', 'Et si…'], ['vrai', 'Revoir un vrai moment']].map(([k, l]) => `<button type="button" data-txm="${k}" aria-pressed="${S.m === k}">${l}</button>`).join('')}</div>` : ''}</header>
    <section class="ck-card" id="txProg" role="status" hidden></section>${err ? `<p class="ck-note err">Calcul ${pret ? 'non mis à jour' : 'impossible'} : ${esc(err)}. <button type="button" class="ck-link" data-txa="re">Réessayer</button></p>` : ''}
    ${!pret ? !PC ? '<section class="ck-card"><p class="ck-note">Le simulateur marche sur le PC seulement.</p></section>' : err || prog ? '' : '<section class="ck-card"><p class="ck-note" role="status">Ouverture du simulateur…</p></section>' : `<div class="tx-2"><section class="ck-card" id="txCmd"></section><section class="ck-card gold" id="txRes"></section></div>
    <div class="tx-2"><section class="ck-card"><h2>Mes positions du Wolf Portfolio</h2><div id="txPos"></div></section><section class="ck-card"><h2>Par filière</h2><p class="dim small" style="margin:-6px 0 8px">Moyenne face à son marché. Un clic filtre la liste.</p><div id="txFam"></div></section></div>
    <section class="ck-card"><div class="ck-top"><h2 id="txT"></h2><div class="gf-o"><button type="button" class="ck-chip gf-b" id="txSol" data-txa="sol">Liens solides seulement</button><input type="search" class="en-search" id="txQ" placeholder="Chercher une entreprise" aria-label="Chercher une entreprise" value="${esc(S.q)}"></div></div><div id="txBase"></div><button type="button" class="en-more" id="txPlus" data-txa="plus"></button></section>
    <section class="ck-card"><h2>Peut-on s’y fier\u00a0?</h2><div class="tx-3"><div><p class="tx-g or">72\u00a0%</p><h3>Quand le lien est solide</h3><p class="dim">Essai du 22 décembre 2026 : calcul refait en s’arrêtant avant six grands mouvements de taux, puis comparé à la suite. Le sens annoncé était bon 72 fois sur 100.</p></div><div><p class="tx-g">56\u00a0%</p><h3>Pour les autres</h3><p class="dim">À peine mieux que pile ou face. Ces valeurs sont en pâle, et cachées dans la liste au départ.</p></div><div><p class="tx-g neg">2022</p><h3>Le contre-exemple</h3><p class="dim">Taux en hausse de 2,7 points : même les liens solides n’ont eu bon que 58 fois sur 100. Une réaction passée n’est pas une prévision.</p></div></div></section>
    <section class="ck-card"><h2>Comment c’est calculé</h2><div class="tx-3"><div><h3>Ce que je mesure</h3><p class="dim">Chaque semaine depuis dix ans : quand les taux bougent, cette action fait-elle mieux ou moins bien que son marché (S&amp;P 500 ou STOXX 600)\u00a0?</p></div><div><h3>Taux et inflation séparés</h3><p class="dim">Le taux américain à 10 ans contient l’inflation que le marché attend, et le reste. Un curseur pour chacun. L’inflation publiée arrive trop tard : le cours a déjà bougé.</p></div><div><h3>Lien solide</h3><p class="dim">L’effet dépasse nettement le hasard et va dans le même sens sur les cinq premières et les cinq dernières années. Moins de cinq ans de cours : « pas assez d’historique ».</p></div></div>
      <p class="dim small">Cours TradingView hors dividendes, taux FRED, arrêtés au ${jour(R.le * 864e5)}. Calculé le ${jour(R.fini)}, refait chaque semaine. Wolf Portfolio seulement. <button type="button" class="ck-link" data-txa="force"${enCours ? ' disabled' : ''}>Recalculer maintenant</button></p></section>`}</div>`;
  suivi(); if (pret){ commandes(); resultats(); }
}
function init(){
  const el = $(PAGE); if (!el) return;
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.txo) return K.openCompany(d.txo, 'pageAnalyse', nom(d.txo));
    if (d.txa === 're' || d.txa === 'force') return calculer(d.txa === 'force');
    if (d.txm){ S.m = d.txm; dessine(); const n = el.querySelector(`[data-txm="${d.txm}"]`); if (n) n.focus(); return; }
    if (d.txp){ [S.t, S.i] = d.txp.split(',').map(Number); $('tx_t').value = S.t; $('tx_i').value = S.i; } else if (d.txe){ S.e = +d.txe; commandes(); } else if (d.txf){ S.f = S.f === d.txf ? null : d.txf; S.n = 12; } else if (d.txa === 'sol') S.sol = !S.sol; else if (d.txa === 'plus') S.n = 999; else return;
    resultats(); const n = d.txf && [...el.querySelectorAll('[data-txf]')].find(x => x.dataset.txf === d.txf) || d.txe && el.querySelector(`[data-txe="${d.txe}"]`); if (n) n.focus({ preventScroll: true }); });
  el.addEventListener('input', e => { const t = e.target; if (t.id === 'tx_t') S.t = +t.value; else if (t.id === 'tx_i') S.i = +t.value; else if (t.id === 'txQ') S.q = t.value.trim(); else return; resultats(); });
}
init();
window.TAUX_UI = { onShow(){ dessine(); if (PC) calculer(false); }, _st: () => ({ R, pos, posErr, err, prog, S, base }), _calc: { regression, inverse } };
})();
