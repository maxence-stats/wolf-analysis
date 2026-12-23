/* BILAN DE L'ANNÉE (2026-12-23) : six images à filmer, Wolf Portfolio ou PEA + CTO, montants en euros cachés ou visibles.
   Lecture seule : tout vient de MP_ENGINE et des opérations de Mes portefeuilles. Voir docs/portefeuille.md.
   Règles : un montant caché n'est PAS dans la page (ni flou, ni infobulle, ni quantité) ; perso = cachés d'office ; sans le code, rien du perso. */
(function(){
const TXT = 'wolfBilanAnnee';   // phrases « meilleure décision » / « erreur », suivies par js/stockage-fichier.js
const MO = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], MC = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
const OR = '#E0AE4A', BL = '#8FB4D9', VE = '#7FC6A4', RO = '#EC9483', DIM = '#B4BABE', INK = '#F1EFEA', FOND = '#111416';
const PAL = [OR, BL, VE, '#C9A2D8', '#E8C98A', '#6F93B8', '#D98E73', '#9DB88A', '#A8B0B6', '#7A848B'];
const ECR = ['Résultat', 'L’année', 'Gagnants et perdants', 'Ventes', 'Répartition', 'Leçons'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ok = v => typeof v === 'number' && isFinite(v), nf = (v, d = 0) => Math.abs(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }), sg = v => v < 0 ? '−' : '+';
const pc = (v, d = 1) => ok(v) ? sg(v) + nf(v, d) + '\u00a0%' : '—', eu = v => (v < 0 ? '−' : '') + nf(v) + '\u00a0€', se = v => sg(v) + nf(v) + '\u00a0€';
const jour = (d, an) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', Object.assign({ day: 'numeric', month: 'long' }, an ? { year: 'numeric' } : {})).replace(/^1 /, '1er ');
let st = null, err = null;
const persoOk = () => { try { return !!persoUnlocked; } catch(e){ return false; } };
const lire = () => { try { return JSON.parse(localStorage.getItem(TXT)) || {}; } catch(e){ return {}; } };
const note = () => lire()[st.an + ':' + st.acc] || {};
function noter(k, v){ const o = lire(), c = st.an + ':' + st.acc; o[c] = Object.assign({}, o[c], { [k]: v }); try { localStorage.setItem(TXT, JSON.stringify(o)); err = null; } catch(e){ err = 'Ta phrase n’a pas pu être enregistrée.'; } }

/* ---------- calculs ---------- */
function calcul(D, S, acc, an){
  const E = MP_ENGINE, ops = (acc === 'perso' ? ['pea', 'cto'] : ['wolf']).flatMap(k => (D.accounts[k] || {}).ops || []);
  if (!ops.length) return null;
  const today = E.isoToday(), to = an + '-12-31' < today ? an + '-12-31' : today, o = { today, from: (an - 1) + '-12-31', to };
  const R = E.periodRows(ops, S, Object.assign({ step: 'week' }, o)), p = R.length ? E.periodPerf(ops, S, R, '0000', '9999') : null;
  if (!p) return null;
  const fl = E.replay(ops).flows, from = R[0].from, fin = E.valueAt(ops, S, to), b = E.lineBilan(ops, S, from, to);
  const ind = sym => { const x = S[sym] && E.sameMoneyIndex(p, fl, S, sym); return x && ok(x.tri) ? x.tri * 100 : null; };
  let g = 0; const courbe = [[from, 0]].concat(R.map(r => [r.to, g += r.v1 - r.v0 - r.flow]));
  const mois = E.periodRows(ops, S, Object.assign({ step: 'month' }, o)).map(r => ({ m: +r.to.slice(5, 7) - 1, r: r.r * 100, a: r.from, b: r.to }));
  const pos = Object.keys(fin.state.pos).map(sym => { const x = E.priceEur(S, sym, to); return { sym, v: x == null ? null : fin.state.pos[sym].qty * x }; }).filter(x => x.v > 0).sort((x, y) => y.v - x.v);
  return { from, to, debut: E.addDays(from, 1), gain: p.gain, tri: p.irrPeriod == null ? null : p.irrPeriod * 100, valeur: fin.value, cash: fin.cash, cashPct: fin.cash / fin.value * 100,
    cac: ind('EURONEXT:PX1GR'), spx: ind('EURONEXT:ESE'), courbe, mois, pos, lignes: b.lines, ventes: E.replay(ops, to).trades.filter(t => t.close > from && t.close <= to && ok(t.pct)).sort((x, y) => y.pct - x.pct),
    manque: [...new Set(fin.missing.concat(...R.map(r => r.missing || [])))] };
}

/* ---------- dessin (un SVG 1600 × 900 par écran : même image en page et en plein écran) ---------- */
const MID = 'text-anchor="middle"', T = (x, y, s, t, c = INK, o = '') => `<text x="${x}" y="${y}" font-size="${s}" style="fill:${c}" ${o}>${t}</text>`;
let nc = 0;
const nom = sym => MP_UI._nom(sym);
function logo(x, y, r, sym, c){   // sym = symbole, ou texte court (« € », « +4 »)
  const u = sym.includes(':') ? MP_UI._logo(sym) : null, id = 'baL' + (nc++), l = sym.includes(':') ? nom(sym).charAt(0) : sym;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><text x="${x}" y="${y + r * .34}" font-size="${r * (l.length > 1 ? .8 : 1)}" ${MID} style="fill:#16191C">${esc(l)}</text>`
    + (u ? `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><image href="${esc(u)}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})" onerror="this.remove()"/>` : '')
    + (c ? `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="none" stroke="${c}" stroke-width="${Math.max(6, r * .09)}"/>` : '');
}
const loup = (x, y, w) => `<image href="data/wolf-tete.png" x="${x - w / 2}" y="${y}" width="${w}" height="${w}"/>`;
const court = (t, n) => t.length > n ? t.slice(0, n - 1).trim() + '…' : t;
const VUES = [
  function(c, e){
    const A = [['CAC 40', c.cac, BL], ['Moi', c.tri, OR], ['S&amp;P 500', c.spx, VE]].filter(a => ok(a[1])), bc = ok(c.cac) && ok(c.tri) ? c.tri > c.cac : null, bs = ok(c.spx) && ok(c.tri) ? c.tri > c.spx : null;
    const titre = bc === null || bs === null ? 'Mon année en Bourse' : bc && bs ? 'J’ai battu les deux indices' : bc ? 'J’ai battu le CAC 40, pas le S&amp;P 500' : bs ? 'J’ai battu le S&amp;P 500, pas le CAC 40' : 'Les indices ont fait mieux que moi';
    const mx = Math.max(0, ...A.map(a => a[1])), mn = Math.min(0, ...A.map(a => a[1])), k = (mn < 0 ? 340 : 400) / ((mx - mn) || 1), y0 = 410 + mx * k;
    return `<defs>${A.map((a, i) => `<linearGradient id="baC${i}" x2="0" y2="1"><stop offset=".3" stop-color="${a[2]}"/><stop offset="1" stop-color="${a[2]}" stop-opacity=".18"/></linearGradient>`).join('')}</defs>` + T(800, 95, 58, titre, INK, MID)
      + A.map(([l, v, col], i) => { const moi = l === 'Moi', x = 800 + (i - (A.length - 1) / 2) * 370, h = Math.max(12, Math.abs(v) * k), w = moi ? 270 : 220, y = v < 0 ? y0 : y0 - h;
        return `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${Math.min(30, h / 2)}" fill="url(#baC${i})"/>` + T(x, v < 0 ? y + h + 62 : y - 22, moi ? 68 : 54, pc(v), col, MID) + (moi ? loup(x, (v < 0 ? y0 : y) - (v < 0 ? 205 : 268), 180) : '') + T(x, 872, 36, l, INK, MID); }).join('')
      + (e ? T(1540, 300, 54, se(c.gain), c.gain < 0 ? RO : VE, 'text-anchor="end"') + T(1540, 345, 28, c.gain < 0 ? 'perdus' : 'gagnés', DIM, 'text-anchor="end"') : '');
  },
  function(c, e){
    const t = d => Date.parse(d + 'T00:00:00Z'), t0 = t(c.from), t1 = t(c.to), V = c.courbe.map(x => x[1]), mx = Math.max(...V, 0), mn = Math.min(...V, 0), X = d => (t(d) - t0) / (t1 - t0) * 1600, Y = v => 670 - (v - mn) / ((mx - mn) || 1) * 390, P = c.courbe.map(([d, v]) => [X(d), Y(v)]);
    let d = 'M' + P[0].map(v => v.toFixed(1)); for (let i = 1; i < P.length; i++){ const m = (P[i - 1][0] + P[i][0]) / 2; d += `C${[m, P[i - 1][1], m, P[i][1], P[i][0], P[i][1]].map(v => v.toFixed(1)).join(',')}`; }
    const yA = x => { let i = P.findIndex(p => p[0] >= x); if (i < 1) return P[0][1]; const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) || 1); };
    const tri = c.mois.filter(m => ok(m.r)).sort((a, b) => b.r - a.r), L = tri.length > 1 ? [[tri[0], VE, 'Meilleur mois'], [tri[tri.length - 1], RO, 'Pire mois']] : [];
    const pl = L.map(([m, col, l]) => { const x = (X(m.a) + X(m.b)) / 2, y = yA(x); return { x, y, bx: Math.min(1410, Math.max(190, x)), by: Math.max(y, yA(Math.max(0, x - 150)), yA(Math.min(1600, x + 150))) + 34, m, col, l }; });
    if (pl.length > 1 && Math.abs(pl[0].bx - pl[1].bx) < 350 && Math.abs(pl[0].by - pl[1].by) < 125){ const s = pl[0].bx <= pl[1].bx ? -1 : 1; pl[0].bx = Math.max(190, Math.min(1410, pl[0].bx + s * 180)); pl[1].bx = Math.max(190, Math.min(1410, pl[1].bx - s * 180)); }
    return `<defs><linearGradient id="baG" x2="0" y2="1"><stop stop-color="${OR}" stop-opacity=".75"/><stop offset="1" stop-color="${OR}" stop-opacity=".06"/></linearGradient></defs><path d="${d}L1600,900L0,900Z" fill="url(#baG)"/>`
      + `<path d="M0,${Y(0)}H1600" stroke="${INK}" stroke-opacity=".45" stroke-width="3" stroke-dasharray="4 14" stroke-linecap="round"/>` + T(1580, Y(0) - 14, 26, 'Mon départ', INK, 'text-anchor="end"') + `<path d="${d}" fill="none" stroke="${OR}" stroke-width="9" stroke-linejoin="round"/>`
      + T(70, 110, 58, 'Mes gains au fil de l’année') + (e ? T(70, 180, 46, se(c.gain), c.gain < 0 ? RO : OR) : '')
      + pl.map(p => { const by = Math.min(p.by, 712); return `<circle cx="${p.x}" cy="${p.y}" r="16" fill="${p.col}" stroke="${FOND}" stroke-width="6"/><rect x="${p.bx - 170}" y="${by}" width="340" height="112" rx="26" fill="${FOND}" opacity=".86"/>` + T(p.bx, by + 42, 28, p.l + ' : ' + MO[p.m.m], INK, MID) + T(p.bx, by + 94, 44, pc(p.m.r), p.col, MID); }).join('')
      + c.mois.map(m => X(m.b) - X(m.a) < 55 ? '' : T((X(m.a) + X(m.b)) / 2, 872, 26, MC[m.m], INK, MID)).join('');
  },
  function(c, e){
    const G = c.lignes.filter(l => l.pnl > 0), P = c.lignes.filter(l => l.pnl < 0).reverse(), tot = G.reduce((s, l) => s + l.pnl, 0), mx = Math.max(...c.lignes.map(l => Math.abs(l.pnl)), 1);
    const rang = (L, cy, col) => { const V = L.slice(0, 7), r = V.map(l => Math.max(44, Math.sqrt(Math.abs(l.pnl) / mx) * 118)), pas = r.map(a => Math.max(2 * a + 34, 176)), W = pas.reduce((s, v) => s + v, 0); let x = 800 - W / 2;
      return V.map((l, i) => { const cx = x + pas[i] / 2; x += pas[i]; return logo(cx, cy, r[i], l.symbol, col) + T(cx, cy + r[i] + 44, 34, e ? se(l.pnl) : pc(l.pct, 0), col, MID); }).join('') + (L.length > 7 ? T(1570, cy + 178, 24, 'et ' + (L.length - 7) + ' plus petite' + (L.length > 8 ? 's' : ''), DIM, 'text-anchor="end"') : ''); };
    const titre = G.length > 2 ? `Deux sociétés ont fait ${nf((G[0].pnl + G[1].pnl) / tot * 100)}\u00a0% de mes gains` : G.length ? 'Ce qui a payé, ce qui a coûté' : 'Aucune société gagnante cette année';
    return T(800, 90, 56, titre, INK, MID) + T(800, 138, 28, 'Plus la bulle est grosse, plus elle a compté', DIM, MID) + rang(G, 312, VE) + rang(P, 650, RO);
  },
  function(c, e){
    const V = c.ventes, N = V.length; if (!N) return T(800, 450, 58, 'Aucune position vendue en entier cette année', INK, MID);
    const g = V.filter(t => t.pct > 0).length, s = Math.min(200, 1480 / N), r = s * .34, moy = V.reduce((a, t) => a + t.days, 0) / N;
    return T(800, 120, 58, `${g} vente${g > 1 ? 's' : ''} gagnante${g > 1 ? 's' : ''} sur ${N}`, INK, MID) + T(800, 178, 32, 'Durée moyenne : ' + (moy >= 60 ? nf(moy / 30.4) + ' mois' : nf(moy) + ' jours'), DIM, MID)
      + V.map((t, i) => { const b = t.pct > 0, x = 800 + (i - (N - 1) / 2) * s, col = b ? VE : RO, y = b ? 300 : 370, H = 400, cy = b ? y + s * .4 : y + H - s * .4, f = b ? y + H - 60 : y + 60, z = Math.min(24, s * .16);
        return `<rect x="${x - s * .4}" y="${y}" width="${s * .8}" height="${H}" rx="${s * .4}" fill="${col}" opacity=".26"/>` + logo(x, cy, r, t.symbol, col) + `<path d="M${x - z},${f + (b ? 12 : -12)}l${z},${b ? -z : z}l${z},${b ? z : -z}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>` + T(x, b ? y + 240 : y + 185, Math.min(36, s * .22), pc(t.pct, 0), INK, MID) + (e ? T(x, b ? y + 280 : y + 225, Math.min(26, s * .16), se(t.pnl), INK, MID) : ''); }).join('');
  },
  function(c, e){
    const tot = c.pos.reduce((s, p) => s + p.v, 0) + Math.max(0, c.cash), A = c.pos.slice(0, c.pos.length > 10 ? 9 : 10), R = c.pos.slice(A.length), S = A.map((p, i) => ({ s: p.sym, w: p.v / tot * 100, c: PAL[i] })).concat(R.length ? [{ s: '+' + R.length, w: R.reduce((s, p) => s + p.v, 0) / tot * 100, c: PAL[9] }] : [], c.cash > 0 ? [{ s: '€', w: c.cash / tot * 100, c: '#4A535B' }] : []);
    const cx = 1060, cy = 450, Q = 285, q = 172; let a = -Math.PI / 2, o = '';
    S.forEach(x => { const b = a + Math.min(x.w, 99.99) / 100 * 2 * Math.PI, k = Math.min(.01, (b - a) / 4), pt = (z, r) => (cx + Math.cos(z) * r).toFixed(1) + ',' + (cy + Math.sin(z) * r).toFixed(1), m = (a + b) / 2, big = b - a > Math.PI ? 1 : 0, rr = Math.max(27, Math.min(56, 22 + x.w * 1.8));
      o += `<path d="M${pt(a + k, Q)}A${Q},${Q} 0 ${big} 1 ${pt(b - k, Q)}L${pt(b - k, q)}A${q},${q} 0 ${big} 0 ${pt(a + k, q)}Z" fill="${x.c}"/>` + logo(cx + Math.cos(m) * (Q + 68), cy + Math.sin(m) * (Q + 68), rr, x.s, x.c) + (x.w >= 6 ? T(cx + Math.cos(m) * 229, cy + Math.sin(m) * 229 + 10, 28, nf(x.w) + '\u00a0%', x.s === '€' ? INK : '#16191C', MID) : ''); a = b; });
    const inv = 100 - Math.max(0, c.cash) / tot * 100;
    return o + loup(cx, cy - 125, 250) + T(80, 330, 64, 'Où est') + T(80, 405, 64, 'mon argent') + T(80, 500, 42, nf(inv) + '\u00a0% investi', OR) + T(80, 558, 42, nf(100 - inv) + '\u00a0% en liquidités', DIM) + (e ? T(80, 645, 50, eu(c.valeur)) : '');
  },
  function(c){
    const N = note(), L = c.lignes, sy = (k, d) => L.some(l => l.symbol === N[k]) ? N[k] : d && d.symbol;
    return [['b', 'Ma meilleure décision', L[0], VE], ['m', 'Mon erreur', L[L.length - 1], RO]].map(([k, h, d, col], i) => { const y = i ? 655 : 245, s = sy('s' + k, d);
      return (s ? `<g data-ba-sym="${k}" data-s="${esc(s)}" role="button" tabindex="0" aria-label="${esc(nom(s))}, choisir une autre entreprise" style="cursor:pointer"><title>Cliquer pour changer d’entreprise</title>${logo(230, y, 130, s, col)}</g>` : '') + T(430, y - 72, 50, h + (s ? ' : ' + esc(court(nom(s), 26)) : ''), col)
        + `<foreignObject x="420" y="${y - 48}" width="1100" height="190"><textarea xmlns="http://www.w3.org/1999/xhtml" data-ba-t="${k}" aria-label="${h}" placeholder="Écris ta phrase ici">${esc(N['t' + k] || '')}</textarea></foreignObject>`; }).join('');
  }
];

/* ---------- fenêtre ---------- */
const btn = (a, v, on, l) => `<button type="button" data-ba-${a}="${v}" aria-pressed="${on}">${l}</button>`;
function dessine(){
  const el = document.getElementById('baFond'); if (!el || !st) return;
  const s = MP_UI._state(), D = s.D, acts = ['wolf', 'pea', 'cto'].flatMap(k => D ? (D.accounts[k] || {}).ops || [] : []).map(o => +o.date.slice(0, 4)), an = +MP_ENGINE.isoToday().slice(0, 4), Y = []; for (let y = an; y >= Math.min(an, ...acts); y--) Y.push(y);
  let c = null, corps, msg = '';
  const vide = t => T(800, 450, 44, t, INK, MID);
  if (!D) corps = vide('Portefeuille illisible : relance le raccourci Wolf Analysis');
  else if (st.acc === 'perso' && !persoOk()) corps = vide('Entre d’abord ton code dans la page Portefeuille');
  else if (!s.histAt) corps = vide(s.histErr && s.histErr._ ? 'Cours TradingView indisponibles' : 'Lecture des cours TradingView…');
  else { nc = 0; c = calcul(D, s.S, st.acc, st.an); corps = c ? VUES[st.n](c, st.eur) : vide('Aucune opération en ' + st.an); }
  if (c){ msg = `${st.acc === 'wolf' ? 'Wolf Portfolio' : 'PEA + CTO'}, du ${jour(c.debut)} au ${jour(c.to, 1)}. Rendement = TRI ; les indices reçoivent le même argent aux mêmes dates, dividendes compris, S&amp;P 500 en euros.`;
    if (c.manque.length) msg += ` <b class="neg">Cours manquants (${c.manque.map(x => esc(nom(x))).join(', ')}) : bilan incomplet.</b>`; if (!ok(c.cac) || !ok(c.spx)) msg += ' <b class="neg">Indice non chargé : il n’est pas affiché.</b>'; }
  if (err) msg += ` <b class="neg">${esc(err)}</b>`;
  el.querySelector('.ba-bar').innerHTML = `<h2>Bilan de l’année</h2><select data-ba-an aria-label="Année">${Y.map(y => `<option ${y === st.an ? 'selected' : ''}>${y}</option>`).join('')}</select><div class="ck-seg" role="group" aria-label="Portefeuille">${btn('acc', 'wolf', st.acc === 'wolf', 'Wolf Portfolio') + btn('acc', 'perso', st.acc === 'perso', 'PEA + CTO')}</div><div class="ck-seg" role="group" aria-label="Montants en euros">${btn('eur', 0, !st.eur, 'Euros cachés') + btn('eur', 1, st.eur, 'Euros visibles')}</div><span></span><button type="button" class="ba-b" data-ba-plein>Plein écran</button><button type="button" class="ba-b" data-ba-x>Fermer</button>`;
  el.querySelector('.ba-sc').innerHTML = `<svg viewBox="0 0 1600 900" role="${st.n === 5 ? 'group' : 'img'}" aria-label="${ECR[st.n]}">${corps}</svg>`;
  el.querySelector('.ba-pts').innerHTML = ECR.map((x, i) => `<button type="button" data-ba-n="${i}" aria-current="${i === st.n}">${x}</button>`).join('');
  el.querySelector('.ba-msg').innerHTML = msg;
}
const aller = d => { st.n = (st.n + d + 6) % 6; dessine(); };
function suivante(g){ const s = MP_UI._state(), c = calcul(s.D, s.S, st.acc, st.an), L = c.lignes.map(l => l.symbol), k = g.dataset.baSym; noter('s' + k, L[(L.indexOf(g.dataset.s) + 1) % L.length]); dessine(); const n = document.querySelector(`[data-ba-sym="${k}"]`); if (n) n.focus(); }
function clavier(ev){
  if (!st) return; const t = ev.target, saisie = /^(TEXTAREA|SELECT)$/.test(t.tagName);
  if (ev.key === 'Escape' && !document.fullscreenElement){ fermer(); return; }
  if (saisie) return;
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft'){ ev.preventDefault(); aller(ev.key === 'ArrowRight' ? 1 : -1); }
  else if ((ev.key === 'Enter' || ev.key === ' ') && t.closest && t.closest('[data-ba-sym]')){ ev.preventDefault(); suivante(t.closest('[data-ba-sym]')); }
}
function fermer(){ const el = document.getElementById('baFond'); if (el) el.remove(); st = null; document.removeEventListener('keydown', clavier); window.removeEventListener('wolf:cours', dessine); document.body.style.overflow = ''; }
function ouvrir(acc){
  fermer(); const a = acc === 'wolf' || !acc ? 'wolf' : 'perso';
  st = { acc: a, eur: a === 'wolf', n: 0, an: +MP_ENGINE.isoToday().slice(0, 4) }; err = null;
  const el = document.createElement('div'); el.id = 'baFond'; el.className = 'ck-page'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Bilan de l’année');
  el.innerHTML = '<div class="ba-bar"></div><div class="ba-sc"></div><div class="ba-pts"></div><p class="ba-msg"></p>'; document.body.appendChild(el); document.body.style.overflow = 'hidden';
  el.addEventListener('click', ev => { const b = ev.target.closest('button'), g = ev.target.closest('[data-ba-sym]'); if (g){ suivante(g); return; }
    if (!b){ if (ev.target.closest('.ba-sc') && ev.target.tagName !== 'TEXTAREA') aller(1); return; }
    const d = b.dataset;
    if ('baX' in d) return fermer();
    if ('baPlein' in d){ const z = el.querySelector('.ba-sc'); if (z.requestFullscreen) z.requestFullscreen().catch(() => { err = 'Plein écran refusé par le navigateur.'; dessine(); }); return; }
    if (d.baAcc){ st.acc = d.baAcc; st.eur = d.baAcc === 'wolf'; } else if (d.baEur) st.eur = d.baEur === '1'; else if (d.baN) st.n = +d.baN;   // changer de portefeuille recache les euros du perso
    dessine(); });
  el.addEventListener('input', ev => { const k = ev.target.dataset && ev.target.dataset.baT; if (k) noter('t' + k, ev.target.value); });
  el.addEventListener('change', ev => { if ('baAn' in ev.target.dataset){ st.an = +ev.target.value; dessine(); } });
  document.addEventListener('keydown', clavier); window.addEventListener('wolf:cours', dessine); dessine();
}
window.BILAN_ANNEE = { ouvrir, fermer, calcul };
})();
