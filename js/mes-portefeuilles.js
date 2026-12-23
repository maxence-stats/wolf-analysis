/* ================================================================================================
   MES PORTEFEUILLES — PEA (Crédit Agricole), CTO (Saxo), PEA + CTO combinés, Wolf Portfolio (public)
   ------------------------------------------------------------------------------------------------
   Remplace la saisie dans le Google Sheet (2026-11-08). Source de vérité = UN FICHIER sur le disque :
   data/mes-portefeuilles/portefeuilles.json, écrit par le serveur local (/api/store/save, mêmes protections
   que le Portefeuille IA : révision, écriture atomique, copies datées, copie dans Documents, aucune
   opération effacée sans déclaration). Jamais localStorage pour les données.
   Cours : TradingView uniquement (clôtures quotidiennes NON ajustées, /api/tv/history -> tv-data/tv_history.py).

   Opérations (montant `eur` = effet sur les liquidités du compte, en euros, signé) :
     DEPOT / RETRAIT   apport / retrait d'argent (flux externe)
     INIT              position déjà détenue au départ du suivi (qty, eur = valeur à cette date = flux externe,
                       pruEur facultatif = vrai prix de revient pour les statistiques)
     BUY / SELL        achat / vente (qty, px en devise de cotation, fx = € pour 1 unité de devise, fee €)
     DIV               dividende net reçu ; FRAIS frais divers (eur négatif) ; ATTRIB actions gratuites (qty)
   Performance : TWR (méthode Modified Dietz chaînée par mois : neutre aux apports, comparable aux indices) et
   TRI (XIRR : ton rendement réel, apports compris). Indices : CAC 40 (EURONEXT:PX1), S&P 500 converti en euros.
   Statistiques : une position = une transaction, de la première entrée à la sortie complète.
   Moteur pur et testable sans DOM : window.MP_ENGINE (tests/mes-portefeuilles.test.html).
   ================================================================================================ */
(function(){
'use strict';

/* ======================= MOTEUR (pur) ======================= */
const EPS = 1e-9;
const isNum = v => typeof v === 'number' && isFinite(v);
const dayMs = 86400000;
const toTime = iso => Date.parse(iso + 'T00:00:00Z');
const daysBetween = (a, b) => Math.round((toTime(b) - toTime(a)) / dayMs);
const isoOf = t => new Date(t).toISOString().slice(0, 10);
const isoToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const addDays = (iso, n) => isoOf(toTime(iso) + n * dayMs);
const monthEnd = iso => { const d = new Date(toTime(iso)); return isoOf(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)); };
const TYPES = ['INIT', 'DEPOT', 'RETRAIT', 'BUY', 'SELL', 'DIV', 'FRAIS', 'ATTRIB'];
const ORDER = { INIT: 0, DEPOT: 1, ATTRIB: 2, BUY: 3, SELL: 4, DIV: 5, FRAIS: 6, RETRAIT: 7 };

function sortOps(ops){
  return ops.filter(o => !o.void).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1
    : (ORDER[a.type] - ORDER[b.type]) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')) || String(a.id).localeCompare(String(b.id)));
}
// Flux EXTERNES (argent qui entre / sort du compte, du point de vue du portefeuille).
function externalFlow(o){
  if (o.type === 'DEPOT' || o.type === 'RETRAIT') return o.eur || 0;
  if (o.type === 'INIT') return o.eur || 0;
  return 0;
}
/* Rejoue les opérations jusqu'à `upTo` inclus. Positions : qty, cost (prix de revient restant, frais inclus),
   et le cycle de vie (première entrée, total investi, total récupéré, dividendes) pour les statistiques. */
function replay(ops, upTo){
  const pos = {}, trades = [], flows = [];
  let cash = 0;
  for (const o of sortOps(ops)){
    if (upTo && o.date > upTo) break;
    const f = externalFlow(o);
    if (f) flows.push({ date: o.date, amt: f });
    if (o.type === 'INIT' || o.type === 'BUY' || o.type === 'ATTRIB' || o.type === 'SELL' || o.type === 'DIV'){
      if (!o.symbol) continue;
    }
    const p = o.symbol ? (pos[o.symbol] = pos[o.symbol] || { qty: 0, cost: 0, invested: 0, returned: 0, divs: 0, open: null, fromInit: false, buys: 0 }) : null;
    switch (o.type){
      case 'DEPOT': case 'RETRAIT': case 'FRAIS': cash += o.eur || 0; break;
      case 'INIT': {
        const c = isNum(o.pruEur) ? o.qty * o.pruEur : (o.eur || 0);
        // achatDate (facultatif) = vraie date du premier achat, pour la durée de détention dans les statistiques
        if (p.qty < EPS){ p.open = o.achatDate || o.date; p.fromInit = !isNum(o.pruEur); p.refDate = o.date; }
        p.qty += o.qty; p.cost += c; p.invested += c; p.buys++; break;
      }
      case 'BUY': {
        if (p.qty < EPS){ p.open = o.date; p.fromInit = false; p.invested = 0; p.returned = 0; p.divs = 0; p.buys = 0; }
        cash += o.eur; p.qty += o.qty; p.cost += -o.eur; p.invested += -o.eur; p.buys++; break;
      }
      case 'ATTRIB': p.qty += o.qty || 0; break;
      case 'DIV': cash += o.eur || 0; p.divs += o.eur || 0; break;
      case 'SELL': {
        cash += o.eur;
        const q = Math.min(o.qty, p.qty);
        const share = p.qty > EPS ? q / p.qty : 1;
        p.cost -= p.cost * share; p.qty -= q; p.returned += o.eur;
        if (p.qty < 1e-7){
          const pnl = p.returned + p.divs - p.invested;
          trades.push({ symbol: o.symbol, open: p.open, close: o.date, days: daysBetween(p.open, o.date), invested: p.invested,
            returned: p.returned + p.divs, pnl, pct: p.invested > 0 ? pnl / p.invested * 100 : null, fromInit: p.fromInit, buys: p.buys });
          pos[o.symbol] = { qty: 0, cost: 0, invested: 0, returned: 0, divs: 0, open: null, fromInit: false, buys: 0 };
        }
        break;
      }
    }
  }
  Object.keys(pos).forEach(k => { if (pos[k].qty < 1e-7) delete pos[k]; });
  return { cash, pos, trades, flows };
}
/* Contrôles avant enregistrement : vente au-delà de la quantité détenue (refus), liquidités négatives (alerte). */
function validate(ops){
  const errors = [], warnings = [];
  const qty = {}; let cash = 0;
  for (const o of sortOps(ops)){
    if (!TYPES.includes(o.type)) errors.push('Type inconnu : ' + o.type);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date || '')) errors.push('Date invalide');
    if (['BUY', 'SELL', 'INIT', 'ATTRIB'].includes(o.type) && !(o.qty > 0)) errors.push('Quantité manquante (' + (o.symbol || o.type) + ', ' + o.date + ')');
    if (['BUY', 'SELL', 'INIT', 'ATTRIB', 'DIV'].includes(o.type) && !o.symbol) errors.push('Titre manquant (' + o.date + ')');
    if (o.type === 'SELL' && (qty[o.symbol] || 0) + 1e-6 < o.qty) errors.push('Vente de ' + o.qty + ' ' + o.symbol + ' le ' + o.date + ' : seulement ' + +(qty[o.symbol] || 0).toFixed(6) + ' détenu(s)');
    if (o.symbol && ['BUY', 'INIT', 'ATTRIB'].includes(o.type)) qty[o.symbol] = (qty[o.symbol] || 0) + o.qty;
    if (o.type === 'SELL') qty[o.symbol] = (qty[o.symbol] || 0) - o.qty;
    if (o.type !== 'INIT') cash += o.eur || 0;
    if (cash < -0.01) warnings.push('Liquidités négatives le ' + o.date + ' (' + cash.toFixed(2) + ' €)');
  }
  return { ok: !errors.length, errors, warnings: warnings.slice(0, 3) };
}

/* ---------- cours (séries TradingView) ---------- */
// hist[symbol] = { ccy, bars:[[sec, close], ...] } -> série triée { d:[iso...], c:[...] }
function makeSeries(h){
  if (!h || !Array.isArray(h.bars)) return null;
  const pts = h.bars.filter(b => isNum(b[1])).map(b => [isoOf(b[0] * 1000), b[1]]).sort((a, b) => a[0] < b[0] ? -1 : 1);
  return { ccy: h.ccy, d: pts.map(p => p[0]), c: pts.map(p => p[1]) };
}
function at(series, iso){
  if (!series || !series.d.length) return null;
  let lo = 0, hi = series.d.length - 1, k = -1;
  while (lo <= hi){ const m = (lo + hi) >> 1; if (series.d[m] <= iso){ k = m; lo = m + 1; } else hi = m - 1; }
  return k >= 0 ? series.c[k] : null;
}
// Cours en euros : GBX/GBp = pence -> /100 en GBP ; change FX_IDC:EUR<CCY> (unités de devise pour 1 €).
function priceEur(S, sym, iso){
  const s = S[sym]; if (!s) return null;
  let px = at(s, iso); if (px == null) return null;
  let ccy = String(s.ccy || 'EUR').toUpperCase();
  if (ccy === 'GBX' || ccy === 'GBP_PENCE'){ px /= 100; ccy = 'GBP'; }
  if (s.ccy === 'GBp'){ px /= 100; ccy = 'GBP'; }
  if (ccy === 'EUR') return px;
  const fx = at(S['FX_IDC:EUR' + ccy], iso);
  return fx ? px / fx : null;
}
function valueAt(ops, S, iso){
  const r = replay(ops, iso);
  let v = r.cash, missing = [];
  for (const sym in r.pos){
    const pe = priceEur(S, sym, iso);
    if (pe == null){ missing.push(sym); continue; }
    v += r.pos[sym].qty * pe;
  }
  return { value: v, cash: r.cash, missing, state: r };
}
/* Série mensuelle : bornes = veille de la 1re opération, puis chaque fin de mois, puis aujourd'hui.
   Rendement de chaque mois en Modified Dietz : (V1 − V0 − F) / (V0 + Σ poids × F). */
/* Lignes de performance sur une période : bornes = début (veille de la 1re opération, ou opts.from), puis chaque jour
   ouvré / chaque semaine / chaque fin de mois (opts.step), puis la fin (opts.to ou aujourd'hui). Rendement de chaque
   intervalle en Modified Dietz : (V1 − V0 − F) / (V0 + Σ poids × F). */
function periodRows(ops, S, opts = {}){
  const sorted = sortOps(ops);
  if (!sorted.length) return [];
  const today = opts.today || isoToday();
  const firstPrev = addDays(sorted[0].date, -1);
  const start = opts.from && opts.from > firstPrev ? opts.from : firstPrev;
  const end = opts.to && opts.to < today ? opts.to : today;
  if (start >= end) return [];
  const step = opts.step || 'month';
  const bounds = [start];
  if (step === 'day'){
    for (let d = addDays(start, 1); d < end; d = addDays(d, 1)){ const wd = new Date(toTime(d)).getUTCDay(); if (wd !== 0 && wd !== 6) bounds.push(d); }
  } else if (step === 'week'){
    for (let d = addDays(start, 7); d < end; d = addDays(d, 7)) bounds.push(d);
  } else {
    let m = monthEnd(start) === start ? monthEnd(addDays(start, 1)) : monthEnd(start);
    while (m < end){ bounds.push(m); m = monthEnd(addDays(m, 1)); }
  }
  if (bounds[bounds.length - 1] !== end) bounds.push(end);
  const flows = replay(ops).flows;
  const rows = [];
  let prev = start === firstPrev ? { value: 0 } : valueAt(ops, S, start);
  for (let i = 1; i < bounds.length; i++){
    const a = bounds[i - 1], b = bounds[i];
    const v = valueAt(ops, S, b);
    const len = Math.max(1, daysBetween(a, b));
    let F = 0, W = 0;
    flows.forEach(f => { if (f.date > a && f.date <= b){ F += f.amt; W += f.amt * Math.min(1, (daysBetween(f.date, b) + 1) / len); } });
    const denom = prev.value + W;
    const r = Math.abs(denom) > 1e-6 ? (v.value - prev.value - F) / denom : 0;
    rows.push({ from: a, to: b, v0: prev.value, v1: v.value, flow: F, r, cash: v.cash, missing: v.missing });
    prev = v;
  }
  return rows;
}
function monthly(ops, S, opts = {}){ return periodRows(ops, S, Object.assign({}, opts, { step: 'month' })); }
function chain(rows){ return rows.reduce((acc, r) => acc * (1 + r.r), 1) - 1; }
function benchRows(rows, S, sym, toEurFx){
  return rows.map(r => {
    let a = at(S[sym], r.from), b = at(S[sym], r.to);
    if (toEurFx){ const fa = at(S[toEurFx], r.from), fb = at(S[toEurFx], r.to); a = a && fa ? a / fa : null; b = b && fb ? b / fb : null; }
    return { from: r.from, to: r.to, r: a && b ? b / a - 1 : 0 };
  });
}
/* TRI (XIRR) : flux du point de vue de l'investisseur (apport = négatif), valeur finale positive. Rendement annualisé. */
function xirr(cfs){
  if (cfs.length < 2 || !cfs.some(c => c.a > 0) || !cfs.some(c => c.a < 0)) return null;
  const t0 = toTime(cfs[0].d);
  const f = r => cfs.reduce((s, c) => s + c.a / Math.pow(1 + r, (toTime(c.d) - t0) / dayMs / 365), 0);
  let lo = -0.99, hi = 10, flo = f(lo), fhi = f(hi);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 200; i++){
    const mid = (lo + hi) / 2, fm = f(mid);
    if (Math.abs(fm) < 1e-7) return mid;
    if (flo * fm < 0){ hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}
// TRI ramené à la durée de la période, sans passer par un taux annuel (qui explose sur 7 jours). null = non calculable.
function triPeriode(cfs, days){
  if (!(days > 0) || !cfs.some(c => c.a > 0) || !cfs.some(c => c.a < 0)) return null;
  const t0 = toTime(cfs[0].d), f = r => cfs.reduce((s, c) => s + c.a * Math.pow(1 + r, 1 - (toTime(c.d) - t0) / dayMs / days), 0);
  let lo = -0.99, hi = 10, flo = f(lo); if (flo * f(hi) > 0) return null;
  for (let i = 0; i < 100; i++){ const mid = (lo + hi) / 2, fm = f(mid); if (flo * fm < 0) hi = mid; else { lo = mid; flo = fm; } }
  return (lo + hi) / 2;
}
// Rendement d'une période [from, to] : TWR chaîné + TRI (valeur de départ comptée comme apport).
function periodPerf(ops, S, rows, from, to){
  const sel = rows.filter(r => r.to > from && r.to <= to);
  if (!sel.length) return null;
  const v0 = sel[0].v0, v1 = sel[sel.length - 1].v1;
  const flows = replay(ops).flows.filter(f => f.date > sel[0].from && f.date <= to);
  const net = flows.reduce((s, f) => s + f.amt, 0);
  const cfs = [];
  if (v0 > 0) cfs.push({ d: sel[0].from, a: -v0 });
  flows.forEach(f => cfs.push({ d: f.date, a: -f.amt }));
  cfs.push({ d: sel[sel.length - 1].to, a: v1 });
  cfs.sort((a, b) => a.d < b.d ? -1 : 1);
  const days = daysBetween(sel[0].from, sel[sel.length - 1].to);
  const irr = xirr(cfs);
  return { twr: chain(sel), irr, irrPeriod: triPeriode(cfs, days), v0, v1, net, gain: v1 - v0 - net, rows: sel, days };
}
/* « Le même argent, aux mêmes dates, dans l'indice » (2026-12-16) : la valeur de départ puis chaque versement achète
   l'indice le jour même (chaque retrait en revend), et on regarde ce que ça vaudrait à la fin. Comparaison directe en € et en %
   avec « J'ai mis -> J'ai aujourd'hui ». fxSym : FX_IDC:EURUSD pour le S&P 500 (unités de dollar pour 1 €). */
function sameMoneyIndex(perf, flows, S, sym, fxSym){
  const px = d => { const a = at(S[sym], d); if (a == null) return null; if (!fxSym) return a; const f = at(S[fxSym], d); return f ? a / f : null; };
  const from = perf.rows[0].from, to = perf.rows[perf.rows.length - 1].to;
  const cfs = (perf.v0 > 0 ? [{ date: from, amt: perf.v0 }] : []).concat(flows.filter(f => f.date > from && f.date <= to));
  let units = 0, mis = 0;
  for (const f of cfs){ const p = px(f.date); if (!p) return null; units += f.amt / p; mis += f.amt; }
  const pEnd = px(to); if (!pEnd) return null;
  const value = units * pEnd;
  // tri : même rendement que le mien (TRI sur la période), pour comparer deux chiffres calculés pareil
  const tri = triPeriode(cfs.map(f => ({ d: f.date, a: -f.amt })).concat({ d: to, a: value }), daysBetween(from, to));
  return { mis, value, gain: value - mis, pct: mis > 0 ? (value - mis) / mis * 100 : null, tri };
}
/* TRI cumulé en % à chaque borne de rows (2026-12-23) : [0, ...]. Sans sym = mon portefeuille ; avec sym = le même argent, aux mêmes
   dates, dans l'indice. null si un cours de l'indice manque : jamais de chiffre faux. */
function triCurve(ops, S, rows, sym, fxSym){
  if (!rows.length) return null;
  const px = d => { const a = at(S[sym], d); if (a == null) return null; if (!fxSym) return a; const f = at(S[fxSym], d); return f ? a / f : null; };
  const from = rows[0].from, v0 = rows[0].v0, F = (v0 > 0 ? [{ date: from, amt: v0 }] : []).concat(replay(ops).flows.filter(f => f.date > from)).sort((a, b) => a.date < b.date ? -1 : 1);
  const cfs = [], out = [0]; let i = 0, units = 0;
  for (const r of rows){
    while (i < F.length && F[i].date <= r.to){ if (sym){ const p = px(F[i].date); if (!p) return null; units += F[i].amt / p; } cfs.push({ d: F[i].date, a: -F[i].amt }); i++; }
    let v = r.v1; if (sym){ const p = px(r.to); if (!p) return null; v = units * p; }
    const t = triPeriode(cfs.concat({ d: r.to, a: v }), daysBetween(from, r.to)); out.push(t == null ? out[out.length - 1] : t * 100);
  }
  return out;
}
/* Courbes du gain en € (2026-12-16) : à chaque borne de la période, gain = valeur − argent mis jusque-là, pour moi et pour
   « le même argent, aux mêmes dates » dans un indice. Points : début de période puis chaque perf.rows[i].to. */
function gainCurves(perf, flows, S, sym, fxSym){
  const px = d => { const a = at(S[sym], d); if (a == null) return null; if (!fxSym) return a; const f = at(S[fxSym], d); return f ? a / f : null; };
  const from = perf.rows[0].from;
  const cfs = (perf.v0 > 0 ? [{ date: from, amt: perf.v0 }] : []).concat(flows.filter(f => f.date > from)).sort((a, b) => a.date < b.date ? -1 : 1);
  const bounds = [from].concat(perf.rows.map(r => r.to));
  let i = 0, units = 0, mis = 0, ok = true;
  const idx = [], misAt = [];
  bounds.forEach(b => {
    while (i < cfs.length && cfs[i].date <= b){ const p = px(cfs[i].date); if (!p) ok = false; else units += cfs[i].amt / p; mis += cfs[i].amt; i++; }
    const p = px(b);
    misAt.push(mis); idx.push(ok && p ? +(units * p - mis).toFixed(2) : null);
  });
  const me = [0].concat(perf.rows.map((r, k) => +(r.v1 - misAt[k + 1]).toFixed(2)));
  if (perf.v0 > 0) me[0] = 0;
  return { me, idx };
}
/* Bilan LIGNE PAR LIGNE d'une période ]from, to] (2026-12-16) : pour chaque titre, gain ou perte =
   valeur à la fin + ventes + dividendes − achats − position de départ − valeur au début de la période.
   La somme des lignes + les frais divers = la plus-value de la période (aucune ligne oubliée, gagnante ou perdante).
   `avant` = gain fait AVANT le début du suivi sur une position de départ dont le vrai prix de revient est connu (pruEur) :
   montré à part, il n'appartient pas à la période. */
function lineBilan(ops, S, from, to){
  const sorted = sortOps(ops);
  const start = from ? replay(ops, from) : { pos: {} };
  const L = {}; let frais = 0;
  const line = sym => L[sym] = L[sym] || { symbol: sym, v0: 0, buys: 0, sells: 0, divs: 0, init: 0, avant: 0, v1: 0, closed: false };
  for (const sym in start.pos){ const pe = priceEur(S, sym, from); line(sym).v0 = pe == null ? null : start.pos[sym].qty * pe; }
  for (const o of sorted){
    if ((from && o.date <= from) || o.date > to) continue;
    if (o.type === 'FRAIS'){ frais += o.eur || 0; continue; }
    if (!o.symbol) continue;
    const l = line(o.symbol);
    if (o.type === 'BUY') l.buys += -o.eur;
    else if (o.type === 'SELL') l.sells += o.eur;
    else if (o.type === 'DIV') l.divs += o.eur || 0;
    else if (o.type === 'INIT'){ l.init += o.eur || 0; if (isNum(o.pruEur)) l.avant += (o.eur || 0) - o.qty * o.pruEur; }
  }
  const end = replay(ops, to);
  Object.values(L).forEach(l => {
    const p = end.pos[l.symbol], pe = p ? priceEur(S, l.symbol, to) : 0;
    l.closed = !p;
    l.v1 = p ? (pe == null ? null : p.qty * pe) : 0;
    l.pnl = l.v0 == null || l.v1 == null ? null : l.v1 + l.sells + l.divs - l.buys - l.init - l.v0;
    l.base = (l.v0 || 0) + l.init + l.buys;
    l.pct = l.pnl != null && l.base > 0 ? l.pnl / l.base * 100 : null;
  });
  const lines = Object.values(L).filter(l => l.pnl != null && (Math.abs(l.pnl) > 0.005 || l.v1 > 0)).sort((a, b) => b.pnl - a.pnl);
  return { lines, frais, total: lines.reduce((s, l) => s + l.pnl, 0) + frais, avant: lines.reduce((s, l) => s + l.avant, 0) };
}
/* Statistiques sur les positions fermées (et, à part, les positions encore ouvertes au cours du jour). */
function tradeStats(trades){
  const t = trades.filter(x => x.pct != null);
  const win = t.filter(x => x.pnl > 0), loss = t.filter(x => x.pnl <= 0);
  const avg = (a, k) => a.length ? a.reduce((s, x) => s + x[k], 0) / a.length : null;
  const winRate = t.length ? win.length / t.length * 100 : null;
  const avgWin = avg(win, 'pct'), avgLoss = avg(loss, 'pct');
  return {
    n: t.length, wins: win.length, losses: loss.length, winRate,
    avgWinPct: avgWin, avgLossPct: avgLoss, avgPct: avg(t, 'pct'), avgPnl: avg(t, 'pnl'), totalPnl: t.reduce((s, x) => s + x.pnl, 0),
    avgDays: avg(t, 'days'), avgDaysWin: avg(win, 'days'), avgDaysLoss: avg(loss, 'days'),
    payoff: avgWin != null && avgLoss != null && avgLoss !== 0 ? Math.abs(avgWin / avgLoss) : null,
    expectancy: winRate != null ? (winRate / 100) * (avgWin || 0) + (1 - winRate / 100) * (avgLoss || 0) : null,
    best: t.slice().sort((a, b) => b.pct - a.pct)[0] || null, worst: t.slice().sort((a, b) => a.pct - b.pct)[0] || null
  };
}
function openAsTrades(state, S, iso){
  return Object.keys(state.pos).map(sym => {
    const p = state.pos[sym], pe = priceEur(S, sym, iso);
    if (pe == null) return null;
    const val = p.qty * pe, invested = p.invested, pnl = val + p.returned + p.divs - invested;
    return { symbol: sym, open: p.open, close: null, days: daysBetween(p.open, iso), invested, returned: val + p.returned + p.divs, pnl,
      pct: invested > 0 ? pnl / invested * 100 : null, fromInit: p.fromInit, openPos: true };
  }).filter(Boolean);
}
// Montant net d'un achat / d'une vente : qty × cours × taux (€ pour 1 unité) ± frais.
function netAmount(type, qty, px, fxEurPerUnit, fee){
  const gross = qty * px * (fxEurPerUnit || 1);
  return type === 'BUY' ? -(gross + (fee || 0)) : gross - (fee || 0);
}
// Opération miroir Wolf Portfolio : même titre, même date, même cours ; quantité × ratio (fractionnée).
// Vente : si la position perso est soldée, la position Wolf l'est aussi ; sinon quantité × ratio plafonnée.
function mirrorOp(op, ratio, wolfOps, persoHeldBefore){
  const held = replay(wolfOps).pos[op.symbol];
  let qty = +(op.qty * ratio).toFixed(4);
  if (op.type === 'SELL'){
    if (!held) return null;
    if (persoHeldBefore != null && op.qty >= persoHeldBefore - 1e-9) qty = held.qty;
    qty = Math.min(qty, held.qty);
  }
  if (!(qty > 0)) return null;
  const fee = +((op.fee || 0) * ratio).toFixed(2);
  return Object.assign({}, op, { qty, fee, eur: +netAmount(op.type, qty, op.px, op.fx, fee).toFixed(2), linkedTo: op.id,
    note: 'Reproduit depuis ' + (op._acc || 'le portefeuille perso').toUpperCase() + ' (× ' + String(ratio).replace('.', ',') + ')', source: 'miroir' });
}

window.MP_ENGINE = { sortOps, replay, validate, makeSeries, at, priceEur, valueAt, monthly, periodRows, chain, benchRows, xirr, periodPerf,
  tradeStats, openAsTrades, lineBilan, sameMoneyIndex, triCurve, gainCurves, netAmount, mirrorOp, daysBetween, isoToday, addDays, monthEnd };

/* ======================= INTERFACE (refonte 2026-11-08 : cartes de comptes, deux colonnes, logos, saisie en fenêtre) ======================= */
const PAGE_ID = 'pageMesPortefeuilles';
const E = window.MP_ENGINE;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const eur = (v, d = 2) => v == null || !isFinite(v) ? '—' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' €';
const sEur = (v, d = 2) => v == null || !isFinite(v) ? '—' : (v >= 0 ? '+' : '−') + eur(Math.abs(v), d);
const pct = (v, d = 1) => v == null || !isFinite(v) ? '—' : (v >= 0 ? '+' : '') + v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %';
const num = (v, d = 2) => v == null || !isFinite(v) ? '—' : v.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: d });
const cls = v => v == null || !isFinite(v) ? '' : v >= 0 ? 'pos' : 'neg';
const fmtD = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const monthLabel = iso => MOIS[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4);
const parseNum = v => { const t = String(v == null ? '' : v).replace(/[\s  ]/g, '').replace(',', '.'); if (!t) return null; const x = parseFloat(t); return isFinite(x) ? x : null; };
const TYPE_LABEL = { BUY: 'Achat', SELL: 'Vente', DIV: 'Dividende', DEPOT: 'Versement', RETRAIT: 'Retrait', FRAIS: 'Frais', ATTRIB: 'Actions gratuites', INIT: 'Position de départ' };
const TYPE_ICON = { BUY: '↗', SELL: '↘', DIV: '✦', DEPOT: '＋', RETRAIT: '－', FRAIS: '€', ATTRIB: '🎁', INIT: '◎' };
const ACCOUNTS = [
  { k: 'pea', label: 'PEA', sub: 'Crédit Agricole', icon: '🏦' },
  { k: 'cto', label: 'CTO', sub: 'Saxo', icon: '🌍' },
  { k: 'perso', label: 'PEA + CTO', sub: 'Mon patrimoine boursier', icon: 'Σ' },
  { k: 'wolf', label: 'Wolf Portfolio', sub: 'Portefeuille public', icon: '🐺' }
];
const CCYS = ['EUR', 'USD', 'CAD', 'GBP', 'GBX', 'CHF', 'SEK', 'DKK', 'NOK', 'JPY', 'HKD'];
const PALETTE = ['#D9A441', '#4A9FE0', '#F0C877', '#2F7DBF', '#B8862E', '#7FBFEF', '#8C6A2A', '#9AD0F5', '#E8B860', '#3E6E99', '#C9A35E', '#5B8DB8'];

let D = null, serverOk = false, storeFile = '', loadErr = null;
// RO = site public (aucun serveur local) : seule la copie publiée du Wolf Portfolio est lue, en lecture seule.
let RO = false, publishedAt = null, rawHist = {};
// Téléphone (2026-12-19) : copie CHIFFRÉE du perso (js/coffre.js), lue avec la copie du Wolf. persoPlain = copie déchiffrée,
// gardée en mémoire seulement le temps de l'ouverture (jamais écrite sur le téléphone).
let persoBlob = null, persoPlain = null, roInit = false, persoErr = null;
let S = {};
let histErr = {}, histLoading = false, histAt = null;
let histStaleAt = null;   // cours affichés = dernière copie gardée sur le PC (date), tant que TradingView n'a pas répondu
let ui = { acc: 'patri', period: { k: 'all' }, modal: null, delConfirm: null, msg: null, showAllOps: false, includeOpen: false, saving: false };
let charts = {};
let searchTimer = null;
let cache = null;   // calculs du rendu en cours

const persoOk = () => { try { return typeof persoUnlocked !== 'undefined' && !!persoUnlocked; } catch(e){ return false; } };
/* VERROU (code de l'onglet Perso) : tant que PEA/CTO sont verrouillés, l'appli calcule et affiche un portefeuille
   FICTIF (titres publics du Wolf, quantités rondes) et floute tous les montants en euros — les vrais chiffres ne sont
   même pas calculés. Le Wolf Portfolio, public, reste toujours réel et lisible. */
const isLockedAcc = k => k !== 'wolf' && !persoOk();
const FAKE = { pea: [['EURONEXT:AI', 10], ['EURONEXT:MC', 3], ['XETR:NEM', 12]], cto: [['NYSE:MA', 2], ['NYSE:SPGI', 2], ['NASDAQ:CPRT', 20]] };
function fakeOps(k){
  const list = k === 'perso' ? FAKE.pea.concat(FAKE.cto) : FAKE[k] || [];
  const ops = [{ id: 'fake-cash-' + k, date: '2026-01-01', type: 'DEPOT', eur: k === 'perso' ? 2300 : k === 'pea' ? 1500 : 800 }];
  list.forEach(([sym, q], i) => {
    const pe = E.priceEur(S, sym, '2025-12-31');
    if (pe) ops.push({ id: 'fake-' + k + i, date: '2026-01-01', type: 'INIT', symbol: sym, qty: q, pruEur: +(pe * 0.9).toFixed(2), eur: +(q * pe).toFixed(2) });
  });
  const sell = list[1], pe2 = sell ? E.priceEur(S, sell[0], '2026-06-15') : null;
  if (pe2) ops.push({ id: 'fake-sell-' + k, date: '2026-06-15', type: 'SELL', symbol: sell[0], qty: sell[1], px: pe2, ccy: 'EUR', fx: 1, fee: 0, eur: +(sell[1] * pe2).toFixed(2) });
  return ops;
}
const accOps = k => isLockedAcc(k) ? fakeOps(k) : k === 'perso' ? D.accounts.pea.ops.concat(D.accounts.cto.ops) : (D.accounts[k] ? D.accounts[k].ops : []);
const symName = sym => (D.symbols[sym] && D.symbols[sym].nom) || (S[sym] && S[sym].name) || sym;
const symCcy = sym => (D.symbols[sym] && D.symbols[sym].ccy) || (S[sym] && S[sym].ccy) || 'EUR';
const newId = acc => acc + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
const accOfOp = id => ['pea', 'cto', 'wolf'].find(k => D.accounts[k].ops.some(o => o.id === id));
function logoUrl(sym){
  const s = D && D.symbols[sym];
  const bq = window.BLOCS && BLOCS._Q[sym], lid = (s && s.logoid) || (bq && (bq.logoid || bq['base-currency-logoid']));   // logo absent du fichier : celui lu en direct
  if (lid) return 'https://s3-symbol-logo.tradingview.com/' + lid + '--big.svg';
  if (ui.modal && ui.modal.symbol === sym && ui.modal.logoid) return 'https://s3-symbol-logo.tradingview.com/' + ui.modal.logoid + '--big.svg';
  try { if (typeof companyLogoUrl === 'function'){ const u = companyLogoUrl(symName(sym)); if (u) return u; } } catch(e){}
  return null;
}
function logoHtml(sym, size){
  const u = sym ? logoUrl(sym) : null, n = sym ? symName(sym) : '€';
  const st = size ? ` style="width:${size}px;height:${size}px;"` : '';
  return u ? `<img class="mp-logo" src="${esc(u)}" alt="" loading="lazy"${st} onerror="this.outerHTML='<span class=&quot;mp-logo mp-logo-txt&quot;${size ? ` style=&quot;width:${size}px;height:${size}px;&quot;` : ''}>${esc(n.charAt(0))}</span>'">`
    : `<span class="mp-logo mp-logo-txt"${st}>${esc(n.charAt(0))}</span>`;
}

/* ---------- persistance ---------- */
async function load(){
  try { const p = await fetch('/api/ia/ping', { cache: 'no-store' }); const j = await p.json(); serverOk = !!(j && j.ok && j.v >= 9); } catch(e){ serverOk = false; }
  if (!serverOk){
    try {
      const j = await wolfPublicCopy('portefeuille-wolf.json', 'at');
      const S2 = {}; Object.keys(j.hist || {}).forEach(k => { S2[k] = Object.assign(E.makeSeries(j.hist[k]), { name: j.hist[k].name }); });
      D = j.D; S = S2;
      RO = true; serverOk = true; loadErr = null; publishedAt = j.at || null; histAt = new Date(j.at || Date.now()); histErr = {};
      try { const b = await wolfPublicCopy('perso.enc.json', 'at'); persoBlob = b && b.ct ? b : null; } catch(e){ /* pas encore de copie perso */ }
      if (!persoBlob) persoPlain = null;
      if (persoPlain && persoOk()) mergePerso(persoPlain);
      if (!roInit){ roInit = true; ui.acc = 'wolf'; }
      if (!persoBlob && ui.acc !== 'wolf') ui.acc = 'wolf';
      await livePricesRO();
    } catch(e){ if (RO) serverOk = true; else D = null; }   // relecture ratée (réseau coupé) : on garde ce qui est affiché
    return;
  }
  try {
    const r = await fetch('/api/store/load?name=portefeuilles', { cache: 'no-store' }); const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'lecture impossible');
    storeFile = j.file || '';
    D = j.data || { version: 1, revision: 0, config: { wolfRatio: 0.7, debut: '2026-01-01', cac: 'EURONEXT:PX1', spx: 'SP:SPX' }, symbols: {},
      accounts: { pea: { label: 'PEA', ops: [] }, cto: { label: 'CTO', ops: [] }, wolf: { label: 'Wolf Portfolio', ops: [], public: true } } };
    loadErr = null;
  } catch(e){ loadErr = e.message; D = null; }
}
// Copie perso déchiffrée posée par-dessus la copie du Wolf : comptes PEA / CTO, titres, épargne, SCPI et leurs cours. Pour un
// titre présent dans les deux copies, la série dont le dernier cours est le plus récent l'emporte.
function mergePerso(P){
  if (!P || !P.D || !P.D.accounts) return;
  ['pea', 'cto'].forEach(k => { if (P.D.accounts[k]) D.accounts[k] = P.D.accounts[k]; });
  D.symbols = Object.assign({}, P.D.symbols || {}, D.symbols || {});
  ['epargne', 'scpi'].forEach(k => { if (P.D[k]) D[k] = P.D[k]; });
  Object.keys(P.hist || {}).forEach(k => {
    const s = Object.assign(E.makeSeries(P.hist[k]), { name: P.hist[k].name }), o = S[k];
    if (!o || !o.d.length || (s.d.length && s.d[s.d.length - 1] > o.d[o.d.length - 1])) S[k] = s;
  });
}
window.addEventListener('wolf:coffre', () => { if (RO && D) try { render(); } catch(e){} });   // clé reçue par le lien
async function unlockRO(){
  if (!persoBlob || !window.WOLF_COFFRE) throw new Error('aucune copie perso reçue du PC');
  persoPlain = await WOLF_COFFRE.unlock(persoBlob);
  try { persoUnlocked = true; } catch(e){}
  mergePerso(persoPlain); await livePricesRO(); ui.acc = 'patri';
}
// Téléphone / site en ligne (2026-12-02) : le dernier cours de chaque titre, des indices et des devises est relu EN DIRECT sur le
// scanner public TradingView, par-dessus l'historique de la copie publiée. Échec = l'historique publié reste affiché, avec sa date.
async function livePricesRO(){
  try {
    const r = await fetch('https://scanner.tradingview.com/global/scan', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ symbols: { tickers: neededSymbols() }, columns: ['close', 'update_time'] }) });
    const j = await r.json(); let n = 0;
    (j.data || []).forEach(x => {
      const c = x.d[0], t = x.d[1]; if (!(c > 0) || !(t > 0)) return;
      const day = new Date(t * 1000).toISOString().slice(0, 10), s = S[x.s] || (S[x.s] = { ccy: symCcy(x.s), d: [], c: [], name: symName(x.s) });
      const k = s.d.length - 1;
      if (k >= 0 && s.d[k] > day) return;
      if (k >= 0 && s.d[k] === day) s.c[k] = c; else { s.d.push(day); s.c.push(c); }
      n++;
    });
    if (n) histAt = new Date();
  } catch(e){ /* TradingView injoignable */ }
}
// Les enregistrements passent l'un après l'autre (le calculateur de taille de position enregistre aussi dans ce fichier) :
// deux envois simultanés partiraient de la même révision et le second serait refusé.
let saveChain = Promise.resolve();
function save(deleted){
  const p = saveChain.then(() => saveNow(deleted));
  saveChain = p.catch(() => {});
  return p;
}
async function saveNow(deleted){
  if (RO) throw new Error('Lecture seule : cette page est la copie publiée.');
  if (!serverOk || !D) throw new Error('Serveur local injoignable : rien n\'a été enregistré.');
  const body = Object.assign({}, D, { revision: (D.revision || 0) + 1, baseRevision: D.revision || 0, deleted: deleted || [], savedAt: new Date().toISOString() });
  const r = await fetch('/api/store/save?name=portefeuilles', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok){ if (window.wolfRescue) window.wolfRescue('portefeuilles', body); }   // jamais perdu : copie dans secours/
  if (r.status === 409){ await load(); throw new Error('Le fichier a été modifié ailleurs (autre onglet) : données rechargées, refais la saisie (ta saisie est gardée dans le dossier secours).'); }
  if (!r.ok || !j.ok) throw new Error(j.error || 'enregistrement refusé');
  D.revision = j.revision;
  window.dispatchEvent(new Event('wolf:saved'));   // js/publier.js : envoi automatique vers le téléphone
}
// Indices du tableau mois par mois, dividendes COMPRIS comme pour le portefeuille : CAC 40 GR, et le fonds ESE pour le S&P 500 en euros (SP:SPXTR refusé en anonyme).
const DIV_CAC = 'EURONEXT:PX1GR', DIV_SPX = 'EURONEXT:ESE';
// Comparaison « même argent dans l'indice » : dividendes compris ; sans ces séries (téléphone), l'indice nu, et le nom le dit.
const indices = () => [S[DIV_CAC] ? { n: 'CAC 40', s: DIV_CAC } : { n: 'CAC 40 sans dividendes', s: D.config.cac || 'EURONEXT:PX1' },
  S[DIV_SPX] ? { n: 'S&P 500 en €', s: DIV_SPX } : { n: 'S&P 500 en €, sans dividendes', s: D.config.spx || 'SP:SPX', fx: 'FX_IDC:EURUSD' }];
function neededSymbols(){
  const syms = new Set([D.config.cac || 'EURONEXT:PX1', D.config.spx || 'SP:SPX', 'FX_IDC:EURUSD', DIV_CAC, DIV_SPX]);
  Object.values(D.accounts).forEach(a => a.ops.forEach(o => { if (o.symbol) syms.add(o.symbol); }));
  [...syms].forEach(s => { const c = symCcy(s).toUpperCase(); if (c !== 'EUR' && !s.startsWith('FX_IDC:')) syms.add('FX_IDC:EUR' + (c === 'GBX' ? 'GBP' : c)); });
  return [...syms];
}
// Première ouverture : la dernière copie des cours s'affiche tout de suite, avec sa date, pendant la lecture sur TradingView (2026-12-22).
async function loadHistoryCopy(){
  try {
    const syms = neededSymbols(), first = Object.values(D.accounts).flatMap(a => a.ops.map(o => o.date)).sort()[0] || D.config.debut;
    const j = await (await fetch('/api/tv/history?stale=1&symbols=' + encodeURIComponent(syms.join(',')) + '&from=' + E.addDays(first, -40), { cache: 'no-store' })).json();
    if (!j.ok || !j.stale || !j.at || syms.some(s => !j.data[s])) return;   // copie incomplète : on attend le direct
    Object.keys(j.data).forEach(k => { rawHist[k] = j.data[k]; S[k] = Object.assign(E.makeSeries(j.data[k]), { name: j.data[k].name }); });
    histStaleAt = histAt = new Date(j.at * 1000);
    render(); window.dispatchEvent(new Event('wolf:cours'));
  } catch(e){ /* pas de copie : on attend le direct */ }
}
async function loadHistory(fresh){
  if (!D || RO) return;
  histLoading = true; render();
  if (!histAt && !fresh) await loadHistoryCopy();
  const first = Object.values(D.accounts).flatMap(a => a.ops.map(o => o.date)).sort()[0] || D.config.debut;
  try {
    const r = await fetch('/api/tv/history?symbols=' + encodeURIComponent(neededSymbols().join(',')) + '&from=' + E.addDays(first, -40) + (fresh ? '&fresh=1' : ''), { cache: 'no-store' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'historique indisponible');
    Object.keys(j.data).forEach(k => { rawHist[k] = j.data[k]; S[k] = Object.assign(E.makeSeries(j.data[k]), { name: j.data[k].name }); });
    histErr = j.errors || {}; histAt = new Date(); histStaleAt = null;
    const retry = Object.keys(histErr).filter(k => !/symbol_error|cours du/.test(histErr[k]));
    if (retry.length && !fresh && !loadHistory._retried){ loadHistory._retried = true; setTimeout(() => loadHistory(true), 15000); }
  } catch(e){ histErr = { _: e.message }; }
  histLoading = false; render();
}

/* ---------- période affichée ----------
   { k:'all' } depuis le début · '1m' / '3m' / '6m' glissants · 'ytd' depuis le 1er janvier · 'y' une année · 'custom' du … au …
   Bornes : from = veille du 1er jour inclus (valeur de départ), to = dernier jour inclus. */
function minusMonths(iso, n){ const d = new Date(toTimeUi(iso)); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); }
function toTimeUi(iso){ return Date.parse(iso + 'T00:00:00Z'); }
function periodRange(){
  const p = ui.period, t = E.isoToday();
  if (p.k === '7j') return { from: E.addDays(t, -7), to: t, label: 'sur 7 jours' };
  if (p.k === '1m') return { from: minusMonths(t, 1), to: t, label: 'sur 1 mois' };
  if (p.k === '3m') return { from: minusMonths(t, 3), to: t, label: 'sur 3 mois' };
  if (p.k === '6m') return { from: minusMonths(t, 6), to: t, label: 'sur 6 mois' };
  if (p.k === '1y') return { from: minusMonths(t, 12), to: t, label: 'sur 1 an' };
  if (p.k === '2y') return { from: minusMonths(t, 24), to: t, label: 'sur 2 ans' };
  if (p.k === '3y') return { from: minusMonths(t, 36), to: t, label: 'sur 3 ans' };
  if (p.k === '5y') return { from: minusMonths(t, 60), to: t, label: 'sur 5 ans' };
  if (p.k === 'ytd') return { from: (+t.slice(0, 4) - 1) + '-12-31', to: t, label: 'depuis le 1er janvier' };
  if (p.k === 'y') return { from: (p.year - 1) + '-12-31', to: p.year + '-12-31', label: 'en ' + p.year };
  if (p.k === 'custom' && p.from && p.to) return { from: E.addDays(p.from, -1), to: p.to, label: 'du ' + fmtD(p.from) + ' au ' + fmtD(p.to) };
  return { from: null, to: null, label: null };
}
const inRange = (d, r) => (!r.from || d > r.from) && (!r.to || d <= r.to);

/* ---------- calculs ---------- */
function compute(acc){
  const ops = accOps(acc);
  if (!ops.length) return null;
  const today = E.isoToday();
  const range = periodRange();
  const first = E.addDays(E.sortOps(ops)[0].date, -1);
  const span = E.daysBetween(range.from && range.from > first ? range.from : first, range.to && range.to < today ? range.to : today);
  const step = span <= 62 ? 'day' : span <= 200 ? 'week' : 'month';
  const rows = E.periodRows(ops, S, { today, from: range.from, to: range.to, step });
  const perf = rows.length ? E.periodPerf(ops, S, rows, '0000', '9999') : null;
  const sel = perf ? perf.rows : [];
  const cac = E.benchRows(sel, S, D.config.cac || 'EURONEXT:PX1');
  const spx = E.benchRows(sel, S, D.config.spx || 'SP:SPX', 'FX_IDC:EURUSD');
  // tableau « mois par mois » : toujours des mois, sur la même période
  const mrows = step === 'month' ? rows : E.periodRows(ops, S, { today, from: range.from, to: range.to, step: 'month' });
  const mcac = step === 'month' ? cac : E.benchRows(mrows, S, D.config.cac || 'EURONEXT:PX1');
  const mspx = step === 'month' ? spx : E.benchRows(mrows, S, D.config.spx || 'SP:SPX', 'FX_IDC:EURUSD');
  const now = E.valueAt(ops, S, today);
  const st = E.replay(ops);
  let trades = st.trades.filter(t => inRange(t.close, range));
  if (ui.includeOpen) trades = trades.concat(E.openAsTrades(st, S, today));
  // Cours manquant = valeur sous-estimée : on le dit au lieu d'afficher un chiffre faux sans prévenir.
  const missing = [...new Set(now.missing.concat(...rows.map(r => r.missing)))];
  const bilan = perf ? E.lineBilan(ops, S, perf.rows[0].from, perf.rows[perf.rows.length - 1].to) : null;
  return { acc, ops, rows, perf, cac, spx, mrows, mcac, mspx, step, range, now, st, stats: E.tradeStats(trades), trades, today, cacT: E.chain(cac), spxT: E.chain(spx), missing, bilan };
}

/* ---------- rendu de la page ---------- */
function render(){
  const page = document.getElementById(PAGE_ID);
  if (!page || !page.classList.contains('active')) return;
  const scPrev = document.getElementById('mpScBg'), scScroll = scPrev ? scPrev.scrollTop : 0;   // la fenêtre SCPI garde sa position après une saisie
  closeZoom();
  Object.values(charts).forEach(c => { try { c.destroy(); } catch(e){} }); charts = {};
  if (!serverOk && location.protocol === 'https:'){ page.innerHTML = `<div class="mp-card mp-empty">Le Wolf Portfolio n'a pas encore été publié en ligne.</div>`; return; }
  if (!serverOk){ page.innerHTML = titleHtml() + `<div class="mp-banner err">⚠ Le serveur local n'est pas à jour ou pas lancé. Ferme la fenêtre du serveur puis relance le raccourci <b>« Wolf Analysis »</b> du Bureau.</div>`; return; }
  if (loadErr || !D){ page.innerHTML = titleHtml() + `<div class="mp-banner err">⚠ Fichier illisible (${esc(loadErr)}) : aucune écriture ne sera faite.</div>`; return; }
  const locked = isLockedAcc(ui.acc);
  cache = {};
  ['pea', 'cto', 'perso', 'wolf'].forEach(k => { cache[k] = compute(k); });
  const c = cache[ui.acc];
  let body;
  const patri = ui.acc === 'patri';
  const telK = RO && window.WOLF_COFFRE && WOLF_COFFRE.telKey(), telKnown = !!(telK && persoBlob && telK.salt === persoBlob.salt);
  const roMsg = !persoBlob ? 'Le PC n\'a encore envoyé aucune copie perso : sur le PC, « 📱 Perso sur le téléphone ».'
    : !telK ? 'Ce téléphone n\'a pas encore la clé : ouvre une seule fois le lien donné par le PC (« 📱 Perso sur le téléphone »).'
    : !telKnown ? 'La clé a changé sur le PC : ouvre le nouveau lien donné par le PC.'
    : 'Copie reçue du PC le ' + new Date(persoBlob.at).toLocaleDateString('fr-FR') + ' à ' + new Date(persoBlob.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '. Tape ton code.';
  const lockBar = !locked ? null : RO ? `<div class="mp-card mp-lock"><div class="mp-lock-ico">🔒</div><div><b>Chiffres fictifs et montants floutés</b><p>${roMsg}${persoErr ? ' <b style="color:var(--red)">' + esc(persoErr) + '</b>' : ''}</p></div>
      ${telKnown ? '<input type="password" inputmode="numeric" autocomplete="off" id="mpLockInput" placeholder="Code"><button class="refresh-btn" id="mpLockBtn">Déverrouiller</button>' : ''}</div>`
    : `<div class="mp-card mp-lock"><div class="mp-lock-ico">🔒</div><div><b>Chiffres fictifs et montants floutés</b><p>Les vrais montants du PEA et du CTO s'affichent avec ton code.</p></div>
      <input type="password" inputmode="numeric" maxlength="8" id="mpLockInput" placeholder="Code"><button class="refresh-btn" id="mpLockBtn">Déverrouiller</button></div>`
  ;
  const lockBar2 = lockBar || (ui.acc !== 'wolf' ? `<div class="mp-relock"><button class="mp-ghost" id="mpRelockBtn" title="Revenir aux chiffres fictifs floutés (avant une vidéo, par exemple)">🔒 Verrouiller</button></div>` : '');
  if (patri){
    body = lockBar2 + (locked ? `<div class="mp-card mp-empty">🔒 Ton patrimoine (bourse, épargne, SCPI) s'affiche avec ton code.</div>`
      : !histAt ? `<div class="mp-card mp-empty">⏳ Lecture des cours TradingView…</div>` : patrimoineHtml());
  } else if (!c){
    body = toolbarHtml() + `<div class="mp-card mp-empty">Aucune opération sur ce compte pour l'instant. Commence par « + Versement » ou « + Achat ».</div>`;
  } else if (!histAt){
    body = `<div class="mp-card mp-empty">⏳ Lecture des cours TradingView…</div>`;
  } else if (!locked && window.BLOCS){   // vue simple (js/blocs.js) ; le détail complet se déplie
    body = (c.missing.length ? `<div class="mp-banner err">⚠ Cours introuvables pour ${c.missing.map(s => esc(symName(s))).join(', ')} : les valeurs affichées sont incomplètes.</div>` : '')
      + lockBar2 + BLOCS.portefeuille(c, positionRows(c).map(r => Object.assign(r, { nom: symName(r.sym), logo: logoUrl(r.sym) })), c.now.cash, allocationHtml(c), gains(c))
      + toolbarHtml() + `<div class="mp-grid"><div class="mp-card mp-span2">${chartCardHtml(c)}</div><div class="mp-card">${kpiHtml(c, ui.period.k === 'all')}</div></div>`
      + (ui.video ? '' : `<button type="button" class="mp-more" data-mp-more aria-expanded="${!!ui.more}">${ui.more ? 'Replier les détails' : 'Tous les détails : positions, mois par mois, bilan, journal des opérations'}</button>`)
      + (ui.more ? `<div class="mp-card">${positionsHtml(c)}</div><div class="mp-grid mp-grid-eq"><div class="mp-card">${monthsHtml(c)}</div><div class="mp-card">${statsHtml(c)}</div></div><div class="mp-card mp-bl-card">${bilanHtml(c)}</div><div class="mp-card">${analysisHtml(c)}</div><div class="mp-card">${journalHtml()}</div>` : '');
  } else {
    body = (c.missing.length ? `<div class="mp-banner err">⚠ Cours introuvables pour ${c.missing.map(s => esc(symName(s))).join(', ')} : les valeurs et performances affichées sont incomplètes. Clique sur « ↻ Cours » dans un moment.</div>` : '')
      + lockBar2 + `<div class="mp-grid mp-grid-eq"><div class="mp-card bl-pie">${allocationHtml(c)}</div><div class="mp-card">${kpiHtml(c)}</div></div>` + toolbarHtml()
      + `<div class="mp-card">${chartCardHtml(c)}</div><div class="mp-card">${positionsHtml(c)}</div>`
      + `<div class="mp-grid mp-grid-eq"><div class="mp-card">${monthsHtml(c)}</div><div class="mp-card">${statsHtml(c)}</div></div>`
      + `<div class="mp-grid"><div class="mp-card mp-bl-card">${bilanHtml(c)}</div></div>`
      + `<div class="mp-card">${analysisHtml(c)}</div>`
      + `<div class="mp-card">${journalHtml()}</div>`;
  }
  page.innerHTML = `<div class="mp${locked ? ' mp-locked' : ''}${RO ? ' mp-ro' + (persoBlob ? ' mp-ro-perso' : '') : ''}">${ui.video ? '' : titleHtml() + accountCardsHtml()}${body}</div>` + (ui.modal ? `<div class="mp-modal-bg" id="mpModalBg"><div class="mp-modal" id="mpModal">${modalHtml()}</div></div>` : '')
    + (ui.epargne && !RO ? `<div class="mp-modal-bg" id="mpEpBg"><div class="mp-modal mp-ep-modal" id="mpEpModal">${epargneModalHtml()}</div></div>` : '')
    + (ui.scpi && !RO ? `<div class="mp-modal-bg" id="mpScBg"><div class="mp-modal sc-modal" id="mpScModal">${scpiModalHtml()}</div></div>` : '');
  wire();
  wireEpargne();
  wireScpi();
  const scBg = document.getElementById('mpScBg'); if (scBg){ scBg.scrollTop = scScroll; drawScpiChart(); }
  if (!patri && c && histAt && typeof Chart !== 'undefined'){ drawPerfChart(c); if (document.getElementById('mpDonut')) drawDonut(c, locked); }
  if (ui.modal) wireModal();
}
// Pastille de l'heure des cours : la DATE est écrite dès que ce n'est plus aujourd'hui (avant : « Cours de 22:53 » sans date).
function histPillHtml(){
  const hm = histAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const today = histAt.toDateString() === new Date().toDateString();
  const old = Date.now() - histAt.getTime() > 60 * 60 * 1000;
  return `<span class="mp-pill${old ? ' warn' : ''}" title="Heure de la dernière lecture des cours sur TradingView">Cours ${today ? 'de ' + hm : 'du ' + histAt.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + ' à ' + hm}</span>`;
}
function titleHtml(){
  const nErr = Object.keys(histErr).length;
  return `<div class="mp-title"><div><h1 class="mp-h1">Portefeuille</h1>
      <p>${RO ? 'Wolf Portfolio · opérations reçues du PC le ' + (publishedAt ? new Date(publishedAt).toLocaleDateString('fr-FR') + ' à ' + new Date(publishedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '') + ' · lecture seule' : 'Fichier sur ton PC, sauvegardé à chaque saisie (copies datées + copie dans Documents) · cours TradingView'}</p></div>
    <div class="mp-title-right">${histLoading ? '<span class="mp-pill">⏳ Mise à jour des cours TradingView…</span>' : histAt ? histPillHtml() : ''}
      ${nErr ? `<span class="mp-pill warn" title="${esc(Object.keys(histErr).join(', '))}">⚠ ${nErr} cours manquant(s)</span>` : ''}
      ${RO ? '' : `<button class="mp-ghost" data-mp-coffre title="Envoyer au téléphone une copie CHIFFRÉE de ton PEA, CTO, épargne et SCPI">📱 Perso sur le téléphone${window.WOLF_COFFRE && WOLF_COFFRE.pcKey() ? ' ✔' : ''}</button>`}
      <button class="mp-ghost" data-mp-bilan title="Six images à filmer, montants cachés ou visibles">🎬 Bilan de l'année</button>
      ${RO ? '' : '<button class="mp-ghost mp-sizebtn" data-mp-sizing title="Combien acheter selon ton stop et le risque accepté">📐 Taille de position</button>'}
      ${RO ? '' : `<button class="refresh-btn" data-mp-refresh ${histLoading ? 'disabled' : ''} title="Relire tous les cours sur TradingView, tout de suite">🔄 Mettre à jour maintenant</button>`}</div></div>
    ${ui.msg ? `<div class="mp-banner ${ui.msg.err ? 'err' : 'ok'}"><span>${esc(ui.msg.text)}</span><span>${ui.msg.undo ? `<button class="mp-ghost" data-mp-restore="${esc(ui.msg.undo)}">↶ Annuler</button>` : ''}<button class="mp-x" data-mp-msgx>✕</button></span></div>` : ''}`;
}
const PATRI_GROUP = ['patri', 'pea', 'cto', 'perso'];
function accCardHtml(a){
  const c = cache[a.k], lockedA = a.k !== 'wolf' && !persoOk();
  // % = TRI de la période, le seul pourcentage affiché (2026-12-23).
  const pf = c && c.perf;
  const v = c ? c.now.value : null, p = pf && pf.irrPeriod != null ? pf.irrPeriod * 100 : null;
  return `<button class="mp-acc ${ui.acc === a.k ? 'active' : ''} ${a.k === 'wolf' ? 'mp-acc-wolf' : ''}" data-mp-acc="${a.k}">
      <span class="mp-acc-top"><span class="mp-acc-ico">${a.icon}</span><span><b>${a.label}</b><small>${a.sub}</small></span></span>
      <span class="mp-acc-val${lockedA ? ' mp-blur' : ''}">${histLoading && !histAt ? '…' : eur(v, 0)}${c && c.missing.length && !lockedA ? ' <span class="mp-acc-warn" title="Cours manquants : valeur incomplète">⚠</span>' : ''}</span>
      <span class="mp-acc-perf ${cls(p)}">${lockedA ? '🔒 chiffres fictifs' : pct(p) + ' ' + (periodRange().label || 'depuis le début')}</span></button>`;
}
/* En tête : le Wolf Portfolio (public) bien en évidence, et « Mon patrimoine » qui regroupe tout le reste.
   Dans le patrimoine, une barre donne accès au détail : vue d'ensemble, PEA, CTO, PEA + CTO, épargne, SCPI. */
function accountCardsHtml(){
  if (RO && !persoBlob) return `<div class="mp-accounts">${accCardHtml(ACCOUNTS.find(a => a.k === 'wolf'))}</div>`;
  const locked = !persoOk(), P = locked || !histAt ? null : patriData();
  const inGroup = PATRI_GROUP.includes(ui.acc);
  const fake = '12 345 €';
  const patriCard = `<button class="mp-acc mp-acc-patri ${inGroup ? 'active' : ''}" data-mp-acc="patri">
      <span class="mp-acc-top"><span class="mp-acc-ico">🏛</span><span><b>Mon patrimoine</b><small>PEA · CTO · épargne · SCPI</small></span></span>
      <span class="mp-acc-val${locked ? ' mp-blur' : ''}">${locked ? '123 456 €' : P ? eur(P.total, 0) : '…'}</span>
      <span class="mp-acc-perf">${locked ? '🔒' : P ? P.cats.filter(x => x.val > 0).map(x => esc(x.label) + ' ' + num(x.val / (P.total || 1) * 100, 0) + ' %').join(' · ') : ''}</span></button>`;
  const sub = inGroup ? `<div class="mp-subacc">
      ${[['patri', '🏛', 'Vue d\'ensemble'], ['pea', '🏦', 'PEA'], ['cto', '🌍', 'CTO'], ['perso', 'Σ', 'PEA + CTO']].map(([k, ic, l]) => {
        const v = k === 'patri' ? (P && P.total) : cache[k] ? cache[k].now.value : null;
        return `<button class="${ui.acc === k ? 'active' : ''}" data-mp-acc="${k}"><span>${ic}</span>${l}<b class="${locked ? 'mp-blur' : ''}">${locked ? fake : !histAt ? '…' : eur(v, 0)}</b></button>`; }).join('')}
      <button data-mp-epargne><span>💶</span>Épargne<b class="${locked ? 'mp-blur' : ''}">${locked ? fake : eur(epTot(epargneLast()), 0)}</b></button>
      <button data-mp-scpi><span>🏢</span>SCPI<b class="${locked ? 'mp-blur' : ''}">${locked ? fake : eur(scpiTotal() || 0, 0)}</b></button></div>` : '';
  return `<div class="mp-accounts mp-accounts2">${accCardHtml(ACCOUNTS.find(a => a.k === 'wolf'))}${patriCard}</div>${sub}`;
}

/* ======================= MON PATRIMOINE : tout ce que je possède (hors Wolf Portfolio, portefeuille public) =======================
   Actions = titres du PEA et du CTO ; Liquidités = cash non investi du PEA et du CTO ; Épargne = dernier relevé LDDS / Livret A / précaution ;
   Immobilier = SCPI (parts × dernier prix de part). Trois lectures : par classe d'actifs, par enveloppe, ligne par ligne. */
const PATRI_CATS = [
  { k: 'bourse', label: 'Actions', color: '#D9A441', icon: '📈' },
  { k: 'cash', label: 'Liquidités', color: '#9FB0C0', icon: '€' },   // cash non investi du PEA et du CTO
  { k: 'epargne', label: 'Épargne', color: '#4A9FE0', icon: '💶' },
  { k: 'immo', label: 'Immobilier', color: '#B9774E', icon: '🏢' }
];
function shade(hex, i, n){   // nuances d'une même couleur pour les enveloppes d'une catégorie
  const t = n <= 1 ? 0 : (i / (n - 1)) * 0.55 - 0.2, h = hex.replace('#', '');
  const ch = k => { const v = parseInt(h.substr(k, 2), 16); return Math.round(t >= 0 ? v + (255 - v) * t * 0.6 : v * (1 + t)); };
  return 'rgb(' + ch(0) + ',' + ch(2) + ',' + ch(4) + ')';
}
function patriData(){
  const today = E.isoToday(), y1 = addDays(today, -365);
  const ep = epargneLast() || {}, rel = ep.date ? 'relevé du ' + fmtD(ep.date) : '';
  const env = [
    // le cash non investi d'une enveloppe boursière compte comme LIQUIDITÉS dans la synthèse, pas comme des actions
    { cat: 'bourse', label: 'PEA · actions', icon: '🏦', val: cache.pea ? cache.pea.now.value - cache.pea.now.cash : 0, sub: 'titres détenus dans le PEA' },
    { cat: 'bourse', label: 'CTO · actions', icon: '🌍', val: cache.cto ? cache.cto.now.value - cache.cto.now.cash : 0, sub: 'titres détenus dans le CTO' },
    { cat: 'cash', label: 'PEA · liquidités', icon: '🏦', val: cache.pea ? cache.pea.now.cash : 0, sub: 'cash non investi du PEA' },
    { cat: 'cash', label: 'CTO · liquidités', icon: '🌍', val: cache.cto ? cache.cto.now.cash : 0, sub: 'cash non investi du CTO' },
    { cat: 'epargne', label: 'LDDS', icon: '💶', val: ep.ldds || 0, sub: rel },
    { cat: 'epargne', label: 'Livret A', icon: '💶', val: ep.livretA || 0, sub: rel },
    { cat: 'epargne', label: 'Épargne de précaution', icon: '🛟', val: ep.precaution || 0, sub: rel }
  ].concat(scItems().map(it => { const st = scStats(it, today); return { cat: 'immo', label: it.nom, icon: '🏢', val: st.valeur, sub: 'SCPI · ' + num(st.parts, 4) + ' parts à ' + eur(st.prix, 2) }; }))
   .filter(x => x.val > 0.5);
  const total = env.reduce((t, x) => t + x.val, 0);
  const cats = PATRI_CATS.map(c => Object.assign({}, c, { val: env.filter(x => x.cat === c.k).reduce((t, x) => t + x.val, 0) }));
  PATRI_CATS.forEach(c => { const l = env.filter(x => x.cat === c.k); l.forEach((x, i) => { x.color = shade(c.color, i, l.length); }); });
  // ligne par ligne : chaque titre détenu (PEA + CTO réunis), les liquidités, chaque livret, chaque SCPI
  const lines = [];
  if (cache.perso){
    positionRows(cache.perso).filter(r => r.val > 0.5).forEach(r => lines.push({ cat: 'bourse', label: symName(r.sym), sym: r.sym, val: r.val, sub: r.acc || '' }));
  }
  env.filter(x => x.cat !== 'bourse').forEach(x => lines.push({ cat: x.cat, label: x.label, icon: x.icon, val: x.val, sub: x.sub }));
  lines.sort((a, b) => b.val - a.val);
  const divs = ['pea', 'cto'].flatMap(k => D.accounts[k].ops).filter(o => o.type === 'DIV' && o.date > y1 && o.date <= today).reduce((t, o) => t + (o.eur || 0), 0);
  const loyers = scItems().reduce((t, it) => t + scStats(it, today).rev12, 0);
  return { env, cats, lines, total, divs, loyers, missing: cache.perso ? cache.perso.missing : [] };
}
function patrimoineHtml(){
  const P = patriData(), T = P.total || 1, view = ui.patriView || 'env';
  if (!P.total) return `<div class="mp-card mp-empty">Rien à afficher pour l'instant : saisis tes opérations PEA / CTO, ton épargne (💶) et tes SCPI (🏢).</div>`;
  const pc = (v, d = 1) => num(v / T * 100, d) + ' %';
  const catOf = k => PATRI_CATS.find(c => c.k === k) || {};
  const cats = P.cats.filter(c => c.val > 0);
  // --- en-tête : le total en grand, puis les 3 classes d'actifs
  const classes = cats.map(c => `<div class="pt-class">
      <span class="pt-dot" style="background:${c.color}"></span><span class="pt-class-name">${esc(c.label)}</span>
      <span class="pt-class-bar"><i style="width:${c.val / T * 100}%;background:${c.color}"></i></span>
      <b>${pc(c.val, 0)}</b><span class="pt-class-val">${eur(c.val, 0)}</span></div>`).join('');
  const passif = P.divs + P.loyers;
  // --- mosaïque : une colonne par classe (largeur = son poids), une tuile par enveloppe (hauteur = son poids)
  const mosaic = cats.map(c => {
    const env = P.env.filter(x => x.cat === c.k).sort((a, b) => b.val - a.val);
    // taille d'affichage selon la place réelle de la tuile : xs = trait coloré, s = nom + % sur une ligne, sinon tuile complète
    return `<div class="pt-col" style="flex:${c.val}">${env.map(x => { const w = x.val / T * 100, frac = x.val / c.val, size = w < 1.5 ? 'xs' : frac < 0.32 ? 's' : '';
      return `<div class="pt-tile${size ? ' pt-tile-' + size : ''}" style="flex:${x.val};--c:${x.color}" title="${esc(x.label)} · ${pc(x.val)} · ${eur(x.val, 0)}">
        ${size === 'xs' ? '' : size === 's' ? `<span class="pt-tile-name">${esc(x.label)}</span><b>${pc(x.val, 1)}</b>` : `<span class="pt-tile-ico">${x.icon}</span><span class="pt-tile-name">${esc(x.label)}</span><b>${pc(x.val, w >= 10 ? 0 : 1)}</b><small>${eur(x.val, 0)}</small>`}</div>`; }).join('')}</div>`;
  }).join('');
  // --- à retenir
  const cash = cache.perso ? cache.perso.now.cash : 0;
  const dispo = cash + P.env.filter(x => x.cat === 'epargne').reduce((t, x) => t + x.val, 0);
  const actions = P.cats.find(c => c.k === 'bourse').val;
  const top = P.lines.filter(l => l.sym)[0];
  const facts = [
    { ico: '💧', l: 'Disponible rapidement', v: eur(dispo, 0), s: pc(dispo, 0) + ' · livrets et liquidités' },
    { ico: '📈', l: 'Investi en actions', v: eur(actions, 0), s: pc(actions, 0) + ' du patrimoine' },
    { ico: top ? null : '—', sym: top && top.sym, l: 'Plus grosse ligne', v: top ? esc(top.label) : '—', s: top ? pc(top.val) + ' · ' + eur(top.val, 0) : '' },
    { ico: '🌱', l: 'Revenus passifs', v: eur(passif / 12, 0) + ' / mois', s: eur(passif, 0) + ' sur 12 mois · dividendes ' + eur(P.divs, 0) + ', SCPI ' + eur(P.loyers, 0) }
  ].map(f => `<div class="pt-fact">${f.sym ? logoHtml(f.sym, 34) : `<span class="pt-fact-ico">${f.ico}</span>`}<div><span>${f.l}</span><b>${f.v}</b><small>${f.s}</small></div></div>`).join('');
  // --- composition (inchangée)
  const seg = [['cat', 'Par classe d\'actifs'], ['env', 'Par enveloppe'], ['lines', 'Ligne par ligne']].map(([k, l]) => `<button class="${view === k ? 'active' : ''}" data-pt-view="${k}">${l}</button>`).join('');
  const rows = view === 'cat' ? cats.map(c => ({ label: c.label, color: c.color, val: c.val, icon: c.icon, sub: P.env.filter(x => x.cat === c.k).map(x => x.label + ' ' + pc(x.val)).join(' · ') }))
    : view === 'env' ? P.env.slice().sort((a, b) => b.val - a.val)
    : P.lines;
  const table = rows.map((r, i) => `<div class="pt-row">
      <span class="pt-rank">${i + 1}</span>
      ${r.sym ? logoHtml(r.sym, 30) : `<span class="mp-logo mp-logo-txt pt-ico">${r.icon || '€'}</span>`}
      <div class="pt-name"><b>${esc(r.label)}</b><small>${view === 'lines' ? `<i class="pt-cat" style="--c:${catOf(r.cat).color}">${esc(catOf(r.cat).label)}</i> ` : ''}${esc(r.sub || '')}</small></div>
      <div class="pt-gauge"><i style="width:${Math.max(0.5, r.val / T * 100)}%;background:${r.color || catOf(r.cat).color}"></i></div>
      <b class="pt-pct">${pc(r.val)}</b><span class="pt-val">${eur(r.val, 0)}</span></div>`).join('');
  return (P.missing.length ? `<div class="mp-banner err">⚠ Cours introuvables pour ${P.missing.map(x => esc(symName(x))).join(', ')} : la partie bourse est incomplète.</div>` : '')
    + `<div class="mp-card pt-hero">
        <div class="pt-hero-left"><span class="pt-eyebrow">Patrimoine net</span><div class="pt-total">${eur(P.total, 0)}</div>
          <span class="pt-asof">au ${fmtD(E.isoToday())} · hors Wolf Portfolio</span><div class="pt-classes">${classes}</div></div>
        <div class="pt-mosaic">${mosaic}</div></div>
      <div class="pt-facts">${facts}</div>
      <div class="mp-card"><div class="mp-h-row"><h3 class="mp-h">Composition</h3><div class="mp-seg pt-seg">${seg}</div></div>
        <div class="pt-table">${table}</div></div>`;
}
function toolbarHtml(){
  const years = [...new Set(Object.values(D.accounts).flatMap(a => a.ops.map(o => o.date.slice(0, 4))))].sort().reverse();
  const P = ui.period;
  const b = (k, l) => `<button class="${P.k === k ? 'active' : ''}" data-mp-period="${k}">${l}</button>`;
  const ys = b('7j', '7 jours') + b('1m', '1 mois') + b('3m', '3 mois') + b('6m', '6 mois') + b('ytd', 'Cette année') + b('1y', '1 an') + b('2y', '2 ans') + b('3y', '3 ans') + b('5y', '5 ans') + b('all', 'Depuis le début')
    + `<select class="mp-year-sel ${P.k === 'y' ? 'active' : ''}" data-mp-yearsel><option value="">Année…</option>${years.map(y => `<option value="${y}" ${P.k === 'y' && P.year === +y ? 'selected' : ''}>${y}</option>`).join('')}</select>`
    + b('custom', 'Période…')
    + (P.k === 'custom' ? `<span class="mp-custom">du <input type="date" data-mp-from value="${esc(P.from || '')}"> au <input type="date" data-mp-to value="${esc(P.to || E.isoToday())}"> <button class="mp-ghost" data-mp-applyrange>OK</button></span>` : '');
  const canAdd = ui.acc !== 'perso' && !isLockedAcc(ui.acc) && !RO;
  if (ui.video) return `<div class="mp-toolbar"><div class="mp-seg">${ys}</div></div>`;
  const quick = canAdd ? ['BUY', 'SELL', 'DIV', 'DEPOT'].map(t => `<button class="mp-quick mp-q-${t}" data-mp-add="${t}"><span>${TYPE_ICON[t]}</span>${TYPE_LABEL[t]}</button>`).join('')
    + `<button class="mp-quick" data-mp-add="RETRAIT">Autre…</button>` : `<span class="mp-hint">Pour saisir, choisis le PEA ou le CTO.</span>`;
  return `<div class="mp-toolbar"><div class="mp-seg">${ys}</div><div class="mp-quicks">${quick}</div></div>`;
}
// Gains sur les durées utiles et mois par mois depuis le début, hors versements (js/blocs.js les dessine). Même moteur que la performance.
function gains(c){
  const today = c.today, first = E.addDays(E.sortOps(c.ops)[0].date, -1), y = today.slice(0, 4);
  const per = (l, from) => { if (from && from < first) return null; const R = E.periodRows(c.ops, S, { today, from, step: 'week' }), p = R.length ? E.periodPerf(c.ops, S, R, '0000', '9999') : null; return p ? { l, gain: p.gain, twr: p.twr * 100, tri: p.irrPeriod == null ? null : p.irrPeriod * 100, mis: (p.v0 > 0 ? p.v0 : 0) + p.net, v1: p.v1 } : null; };
  const idx = (sym, r) => { const a = E.at(S[sym], r.from), b = E.at(S[sym], r.to); return a && b ? b / a - 1 : null; };   // null = cours manquant, jamais 0
  return { all: per('Depuis le début'), per: [per('7 jours', E.addDays(today, -7)), per('Ce mois-ci', E.addDays(today.slice(0, 8) + '01', -1)), per('30 jours', E.addDays(today, -30)), per('Cette année', (+y - 1) + '-12-31' < first ? undefined : (+y - 1) + '-12-31')].filter(Boolean),
    mois: E.monthly(c.ops, S, { today }).map(r => ({ y: +r.to.slice(0, 4), m: +r.to.slice(5, 7), gain: r.v1 - r.v0 - r.flow, r: r.r, miss: (r.missing || []).length > 0, cac: idx(DIV_CAC, r), spx: idx(DIV_SPX, r) })) };
}
function kpiHtml(c, court){
  const p = c.perf; if (!p) return '';
  const per = c.range.label || 'depuis le ' + fmtD(E.addDays(p.rows[0].from, 1));
  // Le chiffre simple (2026-12-16) : argent mis (valeur de départ + versements − retraits) -> valeur aujourd'hui -> gagné.
  const mis = (p.v0 > 0 ? p.v0 : 0) + p.net, simplePct = p.irrPeriod == null ? null : p.irrPeriod * 100;   // TRI, le seul pourcentage affiché (2026-12-23)
  const fl = E.replay(c.ops).flows;
  const idx = indices().map(i => [i.n, E.sameMoneyIndex(p, fl, S, i.s, i.fx)]);
  const k = (label, val, sub, kl) => `<div class="mp-kpi"><span>${label}</span><b class="${kl || ''}">${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  return `<h3 class="mp-h">${court ? 'Face aux indices' : 'Performance'} <small>${per}</small></h3>
  ${court ? '' : `<div class="mp-simple">
    <div><span>J'ai mis</span><b>${eur(mis, 0)}</b><small>${p.v0 > 0 ? 'valeur de départ + versements − retraits' : 'versements − retraits'}</small></div>
    <i>→</i>
    <div><span>J'ai aujourd'hui</span><b>${eur(p.v1, 0)}</b><small>titres + liquidités</small></div>
    <i>=</i>
    <div class="mp-simple-res ${cls(p.gain)}"><span>J'ai gagné</span><b>${sEur(p.gain, 0)}</b><em>${pct(simplePct)}</em></div>
  </div>`}
  <h4 class="mp-h4">Si j'avais mis le même argent, aux mêmes dates, dans un indice</h4>
  <div class="mp-kpis">${idx.map(([n, x]) => x
      ? k(n, sEur(x.gain, 0) + ' <small class="mp-kpi-pct">' + pct(x.tri == null ? null : x.tri * 100) + '</small>', (p.gain - x.gain >= 0 ? 'je fais mieux de ' : 'je fais moins bien de ') + eur(Math.abs(p.gain - x.gain), 0), cls(x.gain))
      : k(n, '—', 'cours indisponible')).join('')}
  </div>`;
}
function perfLegendHtml(c){
  if (!c.perf) return '';
  const fl = E.replay(c.ops).flows, me = c.perf.gain;
  const [I, J] = indices(), ic = E.sameMoneyIndex(c.perf, fl, S, I.s, I.fx), is = E.sameMoneyIndex(c.perf, fl, S, J.s, J.fx);
  const v = x => x ? `<b class="${cls(x.gain)}">${sEur(x.gain, 0)}</b>` : '<b>—</b>';
  return `<div class="mp-legend"><span><i style="background:${COUL_PERF.moi}"></i>${esc(ACCOUNTS.find(a => a.k === c.acc).label)} <b class="${cls(me)}">${sEur(me, 0)}</b></span>
    <span><i style="background:${COUL_PERF.cac}"></i>${I.n} ${v(ic)}</span><span><i style="background:${COUL_PERF.spx}"></i>${J.n} ${v(is)}</span></div>`;
}
function chartCardHtml(c){
  return `<div class="mp-h-row"><h3 class="mp-h">Mon gain face au même argent placé dans les indices <small>${esc(c.range.label || 'depuis le début')}</small></h3>
    <div class="mp-h-tools">${perfLegendHtml(c)}<button class="mp-zoom-btn" data-mp-zoom="perf" title="Agrandir">⤢</button></div></div>
    <div class="mp-chart-box"><canvas id="mpChart"></canvas></div>`;
}
// Config Chart.js de la courbe de performance (reconstruite à chaque appel : une config ne se partage pas entre 2 instances).
// Refaite le 2026-12-23 : courbe qui passe par les vrais points, ligne du zéro marquée, résultat écrit au bout de chaque courbe.
const COUL_PERF = { moi: '#E0AE4A', cac: '#8FB4D9', spx: '#7FC6A4' };
function boutPlugin(big){   // point final, étiquette du résultat (écartées si elles se touchent) et trait vertical au survol
  return { id: 'mpBout', afterDatasetsDraw(ch){
    const g = ch.ctx, a = ch.chartArea, h = big ? 30 : 24; g.save(); g.font = `800 ${big ? 16 : 13}px Manrope, sans-serif`; g.textBaseline = 'middle';
    const act = ch.tooltip && ch.tooltip.getActiveElements ? ch.tooltip.getActiveElements() : []; if (act.length){ g.strokeStyle = 'rgba(241,239,234,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(act[0].element.x, a.top); g.lineTo(act[0].element.x, a.bottom); g.stroke(); }
    const L = ch.data.datasets.map((d, i) => { const m = ch.getDatasetMeta(i), p = m.data[m.data.length - 1], v = d.data[d.data.length - 1]; return !m.hidden && p && v != null ? { x: p.x, y0: p.y, y: p.y, c: d.borderColor, t: sEur(v, 0), i } : null; }).filter(Boolean).sort((p, q) => p.y - q.y);
    for (let i = 1; i < L.length; i++) L[i].y = Math.max(L[i].y, L[i - 1].y + h); for (let i = L.length - 1, lim = a.bottom - h / 2; i >= 0; i--, lim -= h) L[i].y = Math.min(L[i].y, lim);
    L.forEach(p => { g.fillStyle = '#22272C'; g.beginPath(); g.arc(p.x, p.y0, big ? 8 : 7, 0, 7); g.fill(); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y0, big ? 5.5 : 4.5, 0, 7); g.fill();
      if (p.i === 0){ const w = g.measureText(p.t).width + 16; g.beginPath(); g.roundRect(p.x + 11, p.y - h / 2 + 1, w, h - 2, 8); g.fill(); g.fillStyle = '#111416'; g.fillText(p.t, p.x + 19, p.y + 1); } else g.fillText(p.t, p.x + 19, p.y + 1); });
    g.restore(); } };
}
function buildPerfConfig(ctx, c, big){
  // Gain en € : moi vs le même argent, aux mêmes dates, dans le CAC 40 / le S&P 500 (même calcul que le bloc Performance).
  const fl = E.replay(c.ops).flows;
  const [I, J] = indices(), gc = E.gainCurves(c.perf, fl, S, I.s, I.fx), gs = E.gainCurves(c.perf, fl, S, J.s, J.fx);
  const dates = [E.addDays(c.perf.rows[0].from, 1)].concat(c.perf.rows.map(r => r.to)), jour = (d, o) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', o);
  const labels = dates.map(d => jour(d, c.step === 'month' ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }));
  const grad = ctx.createLinearGradient(0, 0, 0, big ? 620 : 340); grad.addColorStop(0, 'rgba(224,174,74,0.36)'); grad.addColorStop(1, 'rgba(224,174,74,0)');
  const police = { family: 'Manrope, sans-serif', size: big ? 15 : 13, weight: 600 }, ligne = (label, data, col, w) => ({ label, data, borderColor: col, borderWidth: w, pointRadius: 0, pointHoverRadius: 5, pointHoverBackgroundColor: col, pointHoverBorderColor: '#22272C', cubicInterpolationMode: 'monotone', borderCapStyle: 'round', borderJoinStyle: 'round' });
  return { type: 'line', plugins: [boutPlugin(big)], data: { labels, datasets: [
    Object.assign(ligne(ACCOUNTS.find(a => a.k === c.acc).label, gc.me, COUL_PERF.moi, big ? 4 : 3.5), { backgroundColor: grad, fill: 'origin' }),
    ligne(I.n, gc.idx, COUL_PERF.cac, 2), ligne(J.n, gs.idx, COUL_PERF.spx, 2) ] },
    options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, layout: { padding: { top: 14, right: big ? 112 : 92 } },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: '#343B41', titleColor: '#C9CDCF', bodyColor: '#F1EFEA', padding: 12, cornerRadius: 12, boxPadding: 6, usePointStyle: true, titleFont: police, bodyFont: Object.assign({}, police, { weight: 700 }),
        callbacks: { title: t => jour(dates[t[0].dataIndex], { day: 'numeric', month: 'long', year: 'numeric' }), labelColor: x => ({ borderColor: x.dataset.borderColor, backgroundColor: x.dataset.borderColor }), label: x => ' ' + x.dataset.label + ' : ' + sEur(x.parsed.y, 0) } } },
      scales: { x: { border: { display: false }, grid: { display: false }, ticks: { color: '#A3A9AD', maxTicksLimit: big ? 10 : 6, maxRotation: 0, autoSkipPadding: 24, font: police } },
        y: { border: { display: false }, grid: { color: g => g.tick.value === 0 ? 'rgba(241,239,234,0.38)' : 'rgba(241,239,234,0.07)', lineWidth: g => g.tick.value === 0 ? 1.5 : 1, drawTicks: false }, ticks: { color: '#A3A9AD', padding: 10, maxTicksLimit: 6, font: police, callback: v => v.toLocaleString('fr-FR') + ' €' } } } } };
}
function drawPerfChart(c){
  const cv = document.getElementById('mpChart'); if (!cv || !c.perf) return;
  charts.perf = new Chart(cv.getContext('2d'), buildPerfConfig(cv.getContext('2d'), c, false));
}
function positionRows(c){
  const today = c.today;
  const accOfSym = sym => c.acc !== 'perso' ? null : ['pea', 'cto'].filter(k => E.replay(D.accounts[k].ops).pos[sym]).map(k => k.toUpperCase()).join(' + ');
  return Object.keys(c.st.pos).map(sym => {
    const p = c.st.pos[sym], pe = E.priceEur(S, sym, today), val = pe != null ? p.qty * pe : null;
    return { sym, p, pe, val, pv: val != null ? val - p.cost : null, pvPct: val != null && p.cost ? (val - p.cost) / p.cost * 100 : null, acc: accOfSym(sym) };
  }).sort((a, b) => (b.val || 0) - (a.val || 0));
}
function positionsHtml(c){
  const rows = positionRows(c), total = c.now.value || 1;
  const items = rows.map(r => `<div class="mp-pos">
      ${logoHtml(r.sym, 36)}
      <div class="mp-pos-name"><b>${esc(symName(r.sym))}</b><small>${num(r.p.qty, 4)} titre${r.p.qty > 1 ? 's' : ''} · PRU ${eur(r.p.qty ? r.p.cost / r.p.qty : null)}${r.acc ? ` · <span class="mp-tag">${r.acc}</span>` : ''}</small></div>
      <div class="mp-pos-px"><small>Cours</small>${eur(r.pe)}</div>
      <div class="mp-pos-val"><b>${eur(r.val)}</b><small><span class="mp-bar"><i style="width:${Math.max(2, Math.min(100, (r.val || 0) / total * 100)).toFixed(1)}%"></i></span>${num((r.val || 0) / total * 100, 1)} %</small></div>
      <div class="mp-pos-pv ${cls(r.pv)}"><b>${sEur(r.pv)}</b><small>${pct(r.pvPct)}</small></div></div>`).join('');
  return `<div class="mp-h-row"><h3 class="mp-h">Positions <small>${rows.length} ligne${rows.length > 1 ? 's' : ''}</small></h3><span class="mp-h-val">${eur(c.now.value)}</span></div>
    <div class="mp-pos-list">${items || '<div class="mp-empty">Aucune position ouverte.</div>'}
      <div class="mp-pos mp-pos-cash"><span class="mp-logo mp-logo-txt">€</span><div class="mp-pos-name"><b>Liquidités</b><small>disponibles sur le compte</small></div><div></div>
      <div class="mp-pos-val"><b>${eur(c.now.cash)}</b><small>${num(c.now.cash / total * 100, 1)} %</small></div><div></div></div></div>`;
}
function allocationHtml(c){
  const wolf = c.acc === 'wolf';
  return `<div class="mp-h-row"><h3 class="mp-h">Répartition</h3><button class="mp-zoom-btn" data-mp-zoom="donut" title="Agrandir">⤢</button></div>
    <div class="mp-donut ${wolf ? 'mp-donut-wolf' : ''}"><canvas id="mpDonut"></canvas>${wolf ? '' : `<div class="mp-donut-center"><small>Valeur</small><b>${eur(c.now.value, 0)}</b></div>`}</div>
    ${wolf ? `<div class="mp-donut-total">Valeur <b>${eur(c.now.value, 0)}</b></div>` : ''}
    <div class="mp-alloc-legend" id="mpAllocLegend"></div>`;
}
/* Camembert : logos des titres en « bulles » autour de l'anneau (plugins d'app.js portfolioSegmentLogosPlugin /
   portfolioCenterImagePlugin, déjà utilisés par l'ancien onglet Wolf) et, pour le Wolf Portfolio, le loup au centre. */
// Logo « € » des liquidités (SVG en data URI : aucun appel réseau, jamais de « L » générique sur l'anneau).
const CASH_LOGO = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="32" fill="#1B2128"/><text x="32" y="43" font-family="Arial" font-size="32" font-weight="700" text-anchor="middle" fill="#D9A441">€</text></svg>');
function donutData(c){
  // Grandes et petites lignes ALTERNÉES autour de l'anneau : triées par taille, les petites se retrouvaient côte à
  // côte et leurs logos se chevauchaient.
  const sorted = (c.lignes || positionRows(c)).filter(r => r.val > 0);
  const rows = [];
  for (let i = 0, j = sorted.length - 1; i <= j; i++, j--){ rows.push(sorted[i]); if (i !== j) rows.push(sorted[j]); }
  const labels = rows.map(r => symName(r.sym)).concat(c.now.cash > 0.5 ? ['Liquidités'] : []);
  const vals = rows.map(r => r.val).concat(c.now.cash > 0.5 ? [c.now.cash] : []);
  const colors = labels.map((_, i) => i === rows.length ? '#3A434D' : PALETTE[i % PALETTE.length]);
  const logos = rows.map(r => logoUrl(r.sym)).concat(c.now.cash > 0.5 ? [CASH_LOGO] : []);
  return { rows, labels, vals, colors, logos };
}
const WOLF_HEAD = 'data/wolf-tete.png';
// Tête de loup (PNG transparent) posée ENTIÈRE au centre de l'anneau, sans découpe ni déformation.
function wolfHeadPlugin(){
  return { id: 'wolfHead', afterDatasetsDraw(chart){
    const img = typeof portfolioImageCache !== 'undefined' ? portfolioImageCache[WOLF_HEAD] : null;
    const arc = chart.getDatasetMeta(0).data[0]; if (!img || !arc) return;
    const box = arc.innerRadius * 1.5, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(box / w, box / h);
    chart.ctx.drawImage(img, arc.x - w * k / 2, arc.y - h * k / 2 - arc.innerRadius * 0.04, w * k, h * k);
  } };
}
function buildDonutConfig(c, locked, big){
  const d = donutData(c), wolf = c.acc === 'wolf';
  const plugins = [];
  if (typeof portfolioSegmentLogosPlugin === 'function') plugins.push(portfolioSegmentLogosPlugin());
  if (wolf) plugins.push(wolfHeadPlugin());
  const ds = { data: d.vals, backgroundColor: d.colors, borderWidth: 0, spacing: big ? 5 : 4, borderRadius: big ? 10 : 8, hoverOffset: 8 };   // parts séparées par un vide, sans contour noir
  ds._logos = d.logos;
  return { type: 'doughnut', data: { labels: d.labels, datasets: [ds] }, plugins,
    options: { responsive: true, maintainAspectRatio: false, cutout: wolf ? '56%' : '64%', layout: { padding: big ? 84 : 80 },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => ' ' + x.label + (locked ? '' : ' : ' + eur(x.parsed)) + ' (' + num(x.parsed / c.now.value * 100, 1) + ' %)' } } } } };
}
function preloadDonutImages(c, chart){
  const urls = donutData(c).logos.filter(Boolean);
  if (c.acc === 'wolf') urls.push(WOLF_HEAD);
  if (typeof loadImageCached !== 'function') return;
  urls.forEach(u => loadImageCached(u).then(img => { if (img && chart && chart.ctx) chart.draw(); }));
}
function drawDonut(c, locked){
  const cv = document.getElementById('mpDonut'); if (!cv) return;
  charts.donut = new Chart(cv.getContext('2d'), buildDonutConfig(c, locked, false));
  preloadDonutImages(c, charts.donut);
  const d = donutData(c);
  const lg = document.getElementById('mpAllocLegend');
  if (lg) lg.innerHTML = d.labels.map((l, i) => `<div><i style="background:${d.colors[i]}"></i>${d.rows[i] ? logoHtml(d.rows[i].sym, 18) : '<span class="mp-logo mp-logo-txt" style="width:18px;height:18px;font-size:10px">€</span>'}<span>${esc(l)}</span><b>${num(d.vals[i] / c.now.value * 100, 1)} %</b></div>`).join('');
}
/* Camembert de l'Accueil (js/cockpit.js) : mêmes couleurs et logos, POURCENTAGES seulement, jamais un montant.
   L = [{ sym, v }] (positions visibles), cash = liquidités, wolf = loup au centre. Rend { chart, items:[{ nom, sym, coul, logo, pct }] }. */
function camembert(cv, L, cash, wolf){
  const lignes = L.filter(l => l.v > 0).map(l => ({ sym: l.sym, val: l.v })).sort((a, b) => b.val - a.val), cs = Math.max(0, cash || 0);
  const c = { acc: wolf ? 'wolf' : 'perso', lignes, now: { cash: cs, value: lignes.reduce((t, l) => t + l.val, 0) + cs } }, d = donutData(c), cfg = buildDonutConfig(c, true, false);
  cfg.options.animation = false; cfg.options.layout.padding = 50; cfg.data.datasets[0]._badge = 32;
  const chart = new Chart(cv.getContext('2d'), cfg); preloadDonutImages(c, chart);
  return { chart, items: d.labels.map((nom, i) => ({ nom, sym: d.rows[i] ? d.rows[i].sym : null, coul: d.colors[i], logo: d.logos[i], pct: d.vals[i] / c.now.value * 100 })).sort((a, b) => b.pct - a.pct) };
}
/* Agrandir (⤢) : fenêtre plein écran avec le même graphique reconstruit en grand. */
function openZoom(kind){
  const c = cache && cache[ui.acc]; if (!c || !c.perf) return;
  const locked = isLockedAcc(ui.acc);
  const acc = ACCOUNTS.find(a => a.k === ui.acc);
  closeZoom();
  const el = document.createElement('div');
  el.className = 'mp-modal-bg mp-zoom-bg'; el.id = 'mpZoom';
  const d = kind === 'donut' ? donutData(c) : null;
  const side = kind === 'donut' ? `<div class="mp-zoom-side${locked ? ' mp-locked' : ''}">${d.labels.map((l, i) => `<div class="mp-zoom-row"><i style="background:${d.colors[i]}"></i>${d.rows[i] ? logoHtml(d.rows[i].sym, 30) : '<span class="mp-logo mp-logo-txt" style="width:30px;height:30px">€</span>'}
      <span class="mp-zoom-name">${esc(l)}</span><b>${num(d.vals[i] / c.now.value * 100, 1)} %</b><small class="mp-blur-if">${eur(d.vals[i], 0)}</small></div>`).join('')}
      <div class="mp-zoom-row mp-zoom-total"><span class="mp-zoom-name">Total</span><b></b><small class="mp-blur-if">${eur(c.now.value, 0)}</small></div></div>` : '';
  el.innerHTML = `<div class="mp-zoom-panel ${locked ? 'mp-locked' : ''}">
    <div class="mp-modal-head"><div class="mp-zoom-title">${kind === 'donut' && c.acc === 'wolf' ? '<span class="mp-zoom-wolf">🐺</span>' : ''}<h3>${kind === 'donut' ? 'Répartition' : 'Performance face aux indices'} · ${esc(acc.label)}</h3>
      <small>${esc(c.range.label || 'depuis le début')}${locked ? ' · chiffres fictifs' : ''}</small></div><button class="mp-x" data-mp-zoomclose>✕</button></div>
    ${kind === 'perf' ? `<div class="mp-zoom-periods">${[['7j', '7 jours'], ['1m', '1 mois'], ['3m', '3 mois'], ['6m', '6 mois'], ['ytd', 'Cette année'], ['1y', '1 an'], ['2y', '2 ans'], ['3y', '3 ans'], ['5y', '5 ans'], ['all', 'Depuis le début']].map(([k, l]) => `<button class="${ui.period.k === k ? 'active' : ''}" data-mp-zperiod="${k}">${l}</button>`).join('')}</div>` + perfLegendHtml(c) : ''}
    <div class="mp-zoom-body ${kind === 'donut' ? 'mp-zoom-body-donut' : ''}"><div class="mp-zoom-canvas"><canvas id="mpZoomCanvas"></canvas></div>${side}</div>
    <div class="mp-zoom-foot">Données TradingView · Wolf Analysis${typeof WOLF_LOGO_URL !== 'undefined' ? ` <img src="${esc(WOLF_LOGO_URL)}" alt="">` : ''}</div></div>`;
  document.body.appendChild(el);
  el.addEventListener('mousedown', e => { if (e.target === el) closeZoom(); });
  el.querySelector('[data-mp-zoomclose]').addEventListener('click', closeZoom);
  el.querySelectorAll('[data-mp-zperiod]').forEach(b => b.addEventListener('click', () => { ui.period = { k: b.dataset.mpZperiod }; render(); openZoom(kind); }));
  document.addEventListener('keydown', zoomEsc);
  // Graphique créé APRÈS la mise en page de la fenêtre (sinon Chart.js le dimensionne sur une taille provisoire et le
  // dessine petit dans un coin), puis redimensionné une fois de plus par sécurité.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const cv = document.getElementById('mpZoomCanvas'); if (!cv) return;
    const ctx = cv.getContext('2d');
    charts.zoom = new Chart(ctx, kind === 'donut' ? buildDonutConfig(c, locked, true) : buildPerfConfig(ctx, c, true));
    if (kind === 'donut') preloadDonutImages(c, charts.zoom);
    setTimeout(() => { if (charts.zoom) charts.zoom.resize(); }, 120);
  }));
}
function zoomEsc(e){ if (e.key === 'Escape') closeZoom(); }
function closeZoom(){
  const el = document.getElementById('mpZoom'); if (el) el.remove();
  if (charts.zoom){ try { charts.zoom.destroy(); } catch(e){} delete charts.zoom; }
  document.removeEventListener('keydown', zoomEsc);
}
function monthsHtml(c){
  if (!c.perf) return '';
  const opsOf = r => E.sortOps(c.ops).filter(o => o.date > r.from && o.date <= r.to && o.type !== 'INIT');
  if (!c.mrows || !c.mrows.length) return '<h3 class="mp-h">Mois par mois</h3><div class="mp-empty">Pas de mois complet sur cette période.</div>';
  const items = c.mrows.map((r, i) => {
    const ops = opsOf(r);
    const chips = ops.filter(o => o.symbol).slice(0, 8).map(o => `<span class="mp-chip mp-c-${o.type}" title="${esc(TYPE_LABEL[o.type] + ' ' + symName(o.symbol) + ' le ' + fmtD(o.date) + ' : ' + sEur(o.eur))}">${logoHtml(o.symbol, 16)}${esc(TYPE_LABEL[o.type])} ${esc(symName(o.symbol))}</span>`).join('');
    const money = ops.filter(o => o.type === 'DEPOT' || o.type === 'RETRAIT').reduce((s, o) => s + o.eur, 0);
    const diff = r.r - c.mcac[i].r;
    return `<div class="mp-month">
      <div class="mp-month-head"><b>${monthLabel(r.to)}${r.to === c.today ? ' <small>en cours</small>' : ''}</b>${c.acc === 'wolf' && !RO ? `<button class="mp-pub" data-mp-pubm="${r.to === c.today ? 'm0' : 'm:' + r.to.slice(0, 7)}" title="Publier le récap du mois">📤</button>` : ''}<span class="mp-pillv ${cls(r.r)}">${pct(r.r * 100)}</span></div>
      <div class="mp-month-sub"><span>CAC 40 <b class="${cls(c.mcac[i].r)}">${pct(c.mcac[i].r * 100)}</b></span><span>S&P 500 <b class="${cls(c.mspx[i].r)}">${pct(c.mspx[i].r * 100)}</b></span>
        <span>écart CAC <b class="${cls(diff)}">${pct(diff * 100)}</b></span><span>valeur fin de mois <b>${eur(r.v1, 0)}</b></span>${money ? `<span>argent versé <b>${sEur(money, 0)}</b></span>` : ''}</div>
      ${chips ? `<div class="mp-chips">${chips}${ops.filter(o => o.symbol).length > 8 ? `<span class="mp-chip">+${ops.filter(o => o.symbol).length - 8}</span>` : ''}</div>` : ''}</div>`;
  }).reverse().join('');
  return `<h3 class="mp-h">Mois par mois</h3><div class="mp-months">${items}</div>`;
}
/* « D'où vient ma plus-value » : chaque titre de la période, gagnant ou perdant, vendu ou encore détenu. Total = plus-value. */
function bilanHtml(c){
  const b = c.bilan; if (!b || !b.lines.length) return '';
  const max = Math.max(...b.lines.map(l => Math.abs(l.pnl)), 1);
  const gains = b.lines.filter(l => l.pnl > 0).reduce((s, l) => s + l.pnl, 0), pertes = b.lines.filter(l => l.pnl <= 0).reduce((s, l) => s + l.pnl, 0);
  const rows = b.lines.map(l => `<div class="mp-bl-row">${logoHtml(l.symbol, 22)}<div class="mp-bl-name"><b>${esc(symName(l.symbol))}</b>
      <small>${l.closed ? 'vendue' : 'détenue'}${l.avant ? ' · ' + sEur(l.avant, 0) + ' gagnés avant le suivi, non comptés' : ''}</small></div>
      <div class="mp-bl-bar"><i class="${cls(l.pnl)}" style="width:${(Math.abs(l.pnl) / max * 100).toFixed(1)}%"></i></div>
      <div class="mp-trade-res ${cls(l.pnl)}"><b>${sEur(l.pnl, 0)}</b><small>${pct(l.pct)}</small></div></div>`).join('');
  return `<h3 class="mp-h">D'où vient ma plus-value <small>chaque ligne de la période, gagnante ou perdante</small></h3>
    <div class="mp-bl-sum"><span>Gains <b class="pos">${sEur(gains, 0)}</b></span><span>Pertes <b class="neg">${sEur(pertes, 0)}</b></span>
      ${Math.abs(b.frais) > 0.5 ? `<span>Frais divers <b class="neg">${sEur(b.frais, 0)}</b></span>` : ''}<span>Total <b class="${cls(b.total)}">${sEur(b.total, 0)}</b></span></div>
    <div class="mp-bl">${rows}</div>
    ${b.avant ? `<p class="mp-hint">Les positions déjà détenues au début du suivi comptent à partir de leur valeur à cette date : ${sEur(b.avant, 0)} gagnés avant ne font pas partie de la période.</p>` : ''}`;
}
function statsHtml(c){
  const s = c.stats;
  const d = v => v == null ? '—' : Math.round(v) + ' j';
  const wr = s.winRate == null ? 0 : s.winRate, R = 42, L = 2 * Math.PI * R;
  const ring = `<svg viewBox="0 0 100 100" class="mp-ring"><circle cx="50" cy="50" r="${R}" class="bg"/><circle cx="50" cy="50" r="${R}" class="fg" stroke-dasharray="${(wr / 100 * L).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 50 50)"/>
    <text x="50" y="48" text-anchor="middle" class="big">${s.winRate == null ? '—' : num(s.winRate, 0) + '%'}</text><text x="50" y="64" text-anchor="middle" class="small">gagnantes</text></svg>`;
  const trades = c.trades.slice().sort((a, b) => String(b.close || '9').localeCompare(String(a.close || '9')));
  const list = trades.map(t => `<div class="mp-trade">${logoHtml(t.symbol, 26)}<div class="mp-trade-name"><b>${esc(symName(t.symbol))}</b>
      <small>${fmtD(t.open)} → ${t.close ? fmtD(t.close) : 'en cours'} · ${d(t.days)}${t.fromInit ? ' · <span class="mp-tag" title="Prix d\'achat inconnu : mesuré depuis la valeur au début du suivi">depuis le début du suivi</span>' : ''}</small></div>
      <div class="mp-trade-res ${cls(t.pnl)}"><b>${pct(t.pct)}</b><small>${sEur(t.pnl)}</small></div></div>`).join('');
  return `<h3 class="mp-h">Mes transactions <small>${c.range.label ? 'clôturées ' + c.range.label : 'toutes'}</small></h3>
    <div class="mp-stats-top">${ring}<div class="mp-stats-kv">
      <div><span>Gagnantes / perdantes</span><b>${s.wins} / ${s.losses}</b></div>
      <div><span>Gain moyen quand je gagne</span><b class="pos">${pct(s.avgWinPct)}</b><small>en ${d(s.avgDaysWin)}</small></div>
      <div><span>Perte moyenne quand je perds</span><b class="neg">${pct(s.avgLossPct)}</b><small>en ${d(s.avgDaysLoss)}</small></div>
      <div><span>Résultat moyen</span><b class="${cls(s.avgPct)}">${pct(s.avgPct)}</b><small>${sEur(s.avgPnl)} · durée ${d(s.avgDays)}</small></div>
      <div><span>Gain moyen ÷ perte moyenne</span><b>${s.payoff == null ? '—' : num(s.payoff, 2) + 'x'}</b><small>total ${sEur(s.totalPnl)}</small></div></div></div>
    <label class="mp-check"><input type="checkbox" id="mpIncludeOpen" ${ui.includeOpen ? 'checked' : ''}> Inclure les positions ouvertes (comme si je vendais aujourd'hui)</label>
    <div class="mp-trades">${list || '<div class="mp-empty">Aucune position vendue sur la période.</div>'}</div>`;
}
/* ======================= ANALYSE DE MES TRANSACTIONS (2026-11-11) =======================
   Une transaction = une position, de la première entrée à la sortie complète (dividendes compris), par compte : le PEA et
   le CTO sont rejoués séparément (un même titre détenu dans les deux comptes reste deux transactions). Comparaisons par
   compte, par pays de cotation, par secteur (TradingView) et par durée de détention, avec les indicateurs qui aident à
   décider : taux de réussite, gain et perte moyens (et leur durée), espérance par transaction, facteur de profit. */
const EXCH_COUNTRY = { EURONEXT: 'Euronext (France, Pays-Bas, Belgique…)', XETR: 'Allemagne', FWB: 'Allemagne', MIL: 'Italie', BME: 'Espagne', SIX: 'Suisse', LSE: 'Royaume-Uni',
  OMXSTO: 'Suède', OMXCOP: 'Danemark', OMXHEX: 'Finlande', OSL: 'Norvège', NYSE: 'États-Unis', NASDAQ: 'États-Unis', AMEX: 'États-Unis', CBOE: 'États-Unis', TSX: 'Canada', TSE: 'Japon', HKEX: 'Hong Kong', ASX: 'Australie' };
const SECTOR_FR = { 'Electronic Technology': 'Technologie électronique', 'Technology Services': 'Logiciels & services tech', 'Finance': 'Finance', 'Health Technology': 'Santé (pharma, medtech)',
  'Health Services': 'Services de santé', 'Consumer Non-Durables': 'Consommation de base', 'Consumer Durables': 'Biens durables', 'Retail Trade': 'Distribution', 'Consumer Services': 'Services aux consommateurs',
  'Energy Minerals': 'Énergie', 'Process Industries': 'Chimie & matériaux', 'Producer Manufacturing': 'Industrie', 'Industrial Services': 'Services industriels', 'Commercial Services': 'Services aux entreprises',
  'Transportation': 'Transport', 'Utilities': 'Services publics', 'Communications': 'Télécoms', 'Non-Energy Minerals': 'Mines & métaux', 'Distribution Services': 'Négoce', 'Miscellaneous': 'Fonds & ETF' };
let sectorCache = (() => { try { return JSON.parse(localStorage.getItem('wolfMpSectors') || '{}') || {}; } catch(e){ return {}; } })();
let sectorAsked = {};
function sectorOf(sym){
  if (sectorCache[sym]) return sectorCache[sym];
  if (!sectorAsked[sym] && !RO){
    sectorAsked[sym] = true;
    fetch('/api/tv/snapshot?cached=1&symbol=' + encodeURIComponent(sym), { cache: 'no-store' }).then(r => r.json()).then(j => {
      const sec = j && j.ok && j.data ? (j.data.sector || (j.data.type === 'fund' ? 'Miscellaneous' : '')) : '';
      sectorCache[sym] = SECTOR_FR[sec] || sec || 'Fonds & ETF';
      try { localStorage.setItem('wolfMpSectors', JSON.stringify(sectorCache)); } catch(e){}
      clearTimeout(sectorOf.tm); sectorOf.tm = setTimeout(render, 300);
    }).catch(() => {});
  }
  return '…';
}
function accTrades(c){
  const accs = c.acc === 'perso' ? ['pea', 'cto'] : [c.acc];
  let out = [];
  accs.forEach(k => {
    const ops = c.acc === 'perso' && isLockedAcc('pea') ? [] : accOps(k);
    const st = E.replay(ops);
    let t = st.trades.filter(x => inRange(x.close, c.range));
    if (ui.includeOpen) t = t.concat(E.openAsTrades(st, S, c.today));
    out = out.concat(t.map(x => Object.assign({ acc: k.toUpperCase() }, x)));
  });
  return out.filter(t => t.pct != null);
}
function segStats(trades){
  const s = E.tradeStats(trades);
  const gains = trades.filter(t => t.pnl > 0).reduce((a, t) => a + t.pnl, 0), losses = -trades.filter(t => t.pnl <= 0).reduce((a, t) => a + t.pnl, 0);
  s.profitFactor = losses > 0 ? gains / losses : gains > 0 ? Infinity : null;
  s.expEur = trades.length ? s.totalPnl / trades.length : null;
  const days = trades.map(t => t.days).sort((a, b) => a - b); s.medDays = days.length ? days[Math.floor(days.length / 2)] : null;
  s.invested = trades.reduce((a, t) => a + (t.invested || 0), 0);
  return s;
}
const durBucket = d => d < 30 ? '1. Moins d\'1 mois' : d < 182 ? '2. 1 à 6 mois' : d < 365 ? '3. 6 mois à 1 an' : '4. Plus d\'1 an';
function segTable(title, trades, keyFn){
  const groups = {};
  trades.forEach(t => { const k = keyFn(t); (groups[k] = groups[k] || []).push(t); });
  const rows = Object.keys(groups).map(k => ({ k, s: segStats(groups[k]) })).sort((a, b) => title === 'Durée de détention' ? a.k.localeCompare(b.k) : b.s.totalPnl - a.s.totalPnl);
  if (!rows.length) return '';
  const d = v => v == null ? '—' : Math.round(v) + ' j';
  const pf = v => v == null ? '—' : v === Infinity ? '∞' : num(v, 2);
  return `<div class="mp-seg-card"><h4>${esc(title)}</h4><div class="mp-seg-scroll"><table class="mp-seg-t"><thead><tr><th></th><th>Trans.</th><th>Réussite</th><th>Résultat moyen</th><th>Gain moyen</th><th>Perte moyenne</th><th>Durée moy.</th><th>Facteur de profit</th><th>Total</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td class="lb">${esc(r.k.replace(/^\d\. /, ''))}</td><td>${r.s.n}</td><td>${r.s.winRate == null ? '—' : num(r.s.winRate, 0) + ' %'}</td><td class="${cls(r.s.avgPct)}">${pct(r.s.avgPct)}</td>
      <td class="pos">${pct(r.s.avgWinPct)}<small>${d(r.s.avgDaysWin)}</small></td><td class="neg">${pct(r.s.avgLossPct)}<small>${d(r.s.avgDaysLoss)}</small></td><td>${d(r.s.avgDays)}</td><td>${pf(r.s.profitFactor)}</td>
      <td class="${cls(r.s.totalPnl)}"><span class="mp-blur-if">${sEur(r.s.totalPnl, 0)}</span></td></tr>`).join('')}</tbody></table></div></div>`;
}
function analysisHtml(c){
  const trades = accTrades(c);
  const head = `<div class="mp-h-row"><h3 class="mp-h">📊 Analyse de mes transactions <small>${esc(c.range.label || 'depuis le début')}${ui.includeOpen ? ' · positions ouvertes comprises' : ''}</small></h3></div>`;
  if (trades.length < 1) return head + '<div class="mp-empty">Pas encore de position vendue sur cette période : l\'analyse apparaîtra après tes premières ventes (ou coche « Inclure les positions ouvertes »).</div>';
  const g = segStats(trades), d = v => v == null ? '—' : Math.round(v) + ' j';
  const best = g.best, worst = g.worst, gainsTot = trades.filter(t => t.pnl > 0).reduce((a, t) => a + t.pnl, 0);
  const months = Math.max(1, E.daysBetween(E.sortOps(c.ops)[0].date, c.today) / 30.44);   // depuis le début du suivi
  let streak = 0, maxStreak = 0; trades.slice().filter(t => t.close).sort((a, b) => a.close < b.close ? -1 : 1).forEach(t => { streak = t.pnl > 0 ? streak + 1 : 0; maxStreak = Math.max(maxStreak, streak); });
  const k = (l, v, sub, kl) => `<div class="mp-an-kpi"><span>${l}</span><b class="${kl || ''}">${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const kpis = `<div class="mp-an-kpis">
    ${k('Taux de réussite', g.winRate == null ? '—' : num(g.winRate, 0) + ' %', g.wins + ' gagnantes sur ' + g.n)}
    ${k('Espérance par transaction', pct(g.expectancy), `<span class="mp-blur-if">${sEur(g.expEur, 0)}</span> en moyenne`, cls(g.expectancy))}
    ${k('Facteur de profit', g.profitFactor == null ? '—' : g.profitFactor === Infinity ? '∞' : num(g.profitFactor, 2), 'gains ÷ pertes (> 1,5 = solide)')}
    ${k('Gain moyen ÷ perte moyenne', g.payoff == null ? '—' : num(g.payoff, 2) + 'x', 'en %')}
    ${k('Quand je gagne', pct(g.avgWinPct), 'en ' + d(g.avgDaysWin) + ' en moyenne', 'pos')}
    ${k('Quand je perds', pct(g.avgLossPct), 'en ' + d(g.avgDaysLoss) + ' en moyenne', 'neg')}
    ${k('Durée de détention', d(g.avgDays), 'médiane ' + d(g.medDays))}
    ${k('Rythme', num(trades.length / months, 1) + ' / mois', 'série gagnante max : ' + maxStreak)}
    ${k('Meilleure', best ? esc(symName(best.symbol)) : '—', best ? pct(best.pct) + (gainsTot > 0 && best.pnl > 0 ? ' · ' + num(best.pnl / gainsTot * 100, 0) + ' % de mes gains' : '') : '', 'pos')}
    ${k('Pire', worst ? esc(symName(worst.symbol)) : '—', worst ? pct(worst.pct) : '', 'neg')}
  </div>`;
  // ce qui marche / ce qui ne marche pas : segments d'au moins 2 transactions, classés par espérance
  const segs = [];
  [['compte', t => t.acc], ['pays', t => EXCH_COUNTRY[t.symbol.split(':')[0]] || t.symbol.split(':')[0]], ['secteur', t => sectorOf(t.symbol)], ['durée', t => durBucket(t.days).replace(/^\d\. /, '')]].forEach(([dim, fn]) => {
    const gr = {}; trades.forEach(t => { const key = fn(t); if (key && key !== '…') (gr[key] = gr[key] || []).push(t); });
    Object.keys(gr).forEach(key => { if (gr[key].length >= 2){ const st = segStats(gr[key]); segs.push({ dim, key, st }); } });
  });
  segs.sort((a, b) => b.st.expectancy - a.st.expectancy);
  const insight = segs.length >= 2 ? `<div class="mp-an-insight"><div class="ok"><b>Ce qui marche le mieux</b>${segs.slice(0, 2).map(x => `<span>${esc(x.dim)} « ${esc(x.key)} » : ${pct(x.st.expectancy)} par transaction, ${num(x.st.winRate, 0)} % de réussite (${x.st.n})</span>`).join('')}</div>
    <div class="ko"><b>Ce qui marche le moins</b>${segs.slice(-2).reverse().map(x => `<span>${esc(x.dim)} « ${esc(x.key)} » : ${pct(x.st.expectancy)} par transaction, ${num(x.st.winRate, 0)} % de réussite (${x.st.n})</span>`).join('')}</div></div>` : '';
  return head + kpis + insight + `<div class="mp-seg-grid">
    ${c.acc === 'perso' ? segTable('PEA contre CTO', trades, t => t.acc) : ''}
    ${segTable('Pays de cotation', trades, t => EXCH_COUNTRY[t.symbol.split(':')[0]] || t.symbol.split(':')[0])}
    ${segTable('Secteur', trades, t => sectorOf(t.symbol))}
    ${segTable('Durée de détention', trades, t => durBucket(t.days))}</div>
    <p class="mp-hint">Une transaction = une position de l'achat à la vente totale, dividendes compris. Espérance = ce que rapporte en moyenne une transaction (réussite × gain moyen + échecs × perte moyenne). Facteur de profit = total des gains ÷ total des pertes.</p>`;
}

/* ======================= ÉPARGNE : LDDS + LIVRET A (soldes mis à jour à la main) ======================= */
const epTot = x => x ? (x.ldds || 0) + (x.livretA || 0) + (x.precaution || 0) : 0;
function epargneLast(){ const e = (D.epargne && D.epargne.entries) || []; return e.slice().sort((a, b) => a.date < b.date ? 1 : -1)[0] || null; }
function epargneCardHtml(){
  const last = epargneLast(), locked = !persoOk();
  const tot = last ? epTot(last) : null;
  const bourse = cache && cache.perso ? cache.perso.now.value : null, scpi = scpiTotal() || 0;
  return `<button class="mp-acc mp-acc-ep ${ui.epargne ? 'active' : ''}" data-mp-epargne>
    <span class="mp-acc-top"><span class="mp-acc-ico">💶</span><span><b>Épargne</b><small>LDDS · Livret A · précaution</small></span></span>
    <span class="mp-acc-val${locked ? ' mp-blur' : ''}">${tot == null ? '—' : eur(tot, 0)}</span>
    <span class="mp-acc-perf">${locked ? '🔒' : last ? 'au ' + fmtD(last.date) + (bourse != null ? ' · patrimoine ' + eur(bourse + tot + scpi, 0) : '') : 'à renseigner'}</span></button>`;
}
function epargneModalHtml(){
  const last = epargneLast(), e = ((D.epargne && D.epargne.entries) || []).slice().sort((a, b) => a.date < b.date ? 1 : -1), locked = !persoOk();
  const s2 = v => v == null ? '' : String(v).replace('.', ',');
  const bourse = cache && cache.perso ? cache.perso.now.value : null, tot = last ? epTot(last) : 0, scpi = scpiTotal() || 0;
  return `<div class="mp-modal-head"><h3>💶 Épargne · LDDS, Livret A, épargne de précaution</h3><button class="mp-x" data-mp-epclose>✕</button></div>
    <div class="mp-ep ${locked ? 'mp-locked' : ''}">
      ${locked ? '<div class="mp-banner err">🔒 Déverrouille le PEA / CTO (ton code) pour voir et modifier ton épargne.</div>' : `
      <div class="mp-ep-sum"><div><span>Épargne</span><b>${eur(tot, 0)}</b></div><div><span>Bourse (PEA + CTO)</span><b>${eur(bourse, 0)}</b></div><div><span>SCPI</span><b>${eur(scpi, 0)}</b></div><div class="tot"><span>Patrimoine</span><b>${bourse != null ? eur(bourse + tot + scpi, 0) : '—'}</b></div></div>
      <div class="mp-f-grid"><div><label>Date</label><input type="date" data-ep="date" value="${E.isoToday()}"></div>
        <div><label>LDDS (€)</label><input inputmode="decimal" data-ep="ldds" value="${s2(last && last.ldds)}"></div>
        <div><label>Livret A (€)</label><input inputmode="decimal" data-ep="livretA" value="${s2(last && last.livretA)}"></div>
        <div class="mp-f-full"><label>Épargne de précaution (€)</label><input inputmode="decimal" data-ep="precaution" value="${s2(last && last.precaution)}" placeholder="argent de côté pour les imprévus (compte courant, livret…)"></div>
        <div class="mp-f-full"><label>Note (facultatif)</label><input data-ep="note" placeholder="ex. intérêts de l'année, virement…"></div></div>
      <div class="mp-modal-foot"><span class="mp-err" id="mpEpErr"></span><button class="refresh-btn" data-mp-epsave>Enregistrer les soldes</button></div>
      <h4 class="mp-h">Historique</h4><div class="mp-ep-hist">${e.length ? e.map(x => `<div class="mp-ep-row"><span>${fmtD(x.date)}</span><span>LDDS <b>${eur(x.ldds, 0)}</b></span><span>Livret A <b>${eur(x.livretA, 0)}</b></span><span>Précaution <b>${eur(x.precaution || 0, 0)}</b></span><span>Total <b>${eur(epTot(x), 0)}</b></span>${x.note ? `<em>${esc(x.note)}</em>` : '<em></em>'}<button class="mp-del" data-mp-epdel="${esc(x.id)}" title="Retirer ce relevé">🗑</button></div>`).join('') : '<div class="mp-empty">Aucun relevé : saisis tes soldes actuels ci-dessus.</div>'}</div>`}
    </div>`;
}
async function epargneSave(entry, removeId){
  D.epargne = D.epargne || { entries: [], removed: [] };
  const before = JSON.stringify(D.epargne);
  if (entry) D.epargne.entries = D.epargne.entries.filter(x => x.date !== entry.date).concat([entry]);
  if (removeId){ const x = D.epargne.entries.find(y => y.id === removeId); D.epargne.entries = D.epargne.entries.filter(y => y.id !== removeId); if (x) (D.epargne.removed = D.epargne.removed || []).push(Object.assign({ removedAt: new Date().toISOString() }, x)); }
  try { await save(); ui.msg = { text: entry ? '✔ Soldes d\'épargne enregistrés.' : 'Relevé retiré (gardé dans le fichier, rubrique « removed »).' }; }
  catch(e){ D.epargne = JSON.parse(before); ui.msg = { err: true, text: e.message }; }
  render();
}
function wireEpargne(){
  const m = document.getElementById('mpEpModal'); if (!m) return;
  document.getElementById('mpEpBg').addEventListener('mousedown', e => { if (e.target.id === 'mpEpBg'){ ui.epargne = false; render(); } });
  m.querySelectorAll('[data-mp-epclose]').forEach(b => b.addEventListener('click', () => { ui.epargne = false; render(); }));
  const sv = m.querySelector('[data-mp-epsave]');
  if (sv) sv.addEventListener('click', () => {
    const g = k => m.querySelector('[data-ep="' + k + '"]').value;
    const ldds = parseNum(g('ldds')), livretA = parseNum(g('livretA')), precaution = parseNum(g('precaution')), date = g('date');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (ldds == null && livretA == null && precaution == null)){ document.getElementById('mpEpErr').textContent = 'Indique une date et au moins un solde.'; return; }
    epargneSave({ id: 'ep-' + Date.now().toString(36), date, ldds: ldds || 0, livretA: livretA || 0, precaution: precaution || 0, note: g('note').trim() || undefined, at: new Date().toISOString() });
  });
  m.querySelectorAll('[data-mp-epdel]').forEach(b => b.addEventListener('click', () => epargneSave(null, b.dataset.mpEpdel)));
}

/* ======================= SCPI (parts, revalorisations du prix de part, revenus mensuels) =======================
   D.scpi = { items:[{ id, nom, societe?, commission? (% de frais de sortie -> valeur de retrait),
                       achats:[{id, date, parts, prix (prix de souscription par part), frais? €}],
                       prix:[{id, date (date d'effet), prix (nouveau prix de part), note?}],
                       revenus:[{id, mois:'AAAA-MM', eur (net reçu), note?}] }],
              trash:[{kind, scpi, entry, at}] }
   Rien n'est supprimé pour de bon : tout retrait part dans D.scpi.trash (même fichier, mêmes sauvegardes).
   Valeur = parts × dernier prix de part en vigueur (revalorisation, sinon prix d'achat).
   Performance globale = (valeur + revenus reçus − investi) ÷ investi ; TRI = XIRR (achats, revenus, valeur du jour). */
const scItems = () => (D && D.scpi && D.scpi.items) || [];
const ymOf = iso => iso.slice(0, 7);
const ymAdd = (ym, n) => { const y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; const d = new Date(Date.UTC(y, m, 1)); return d.toISOString().slice(0, 7); };
const ymEnd = ym => addDays(ymAdd(ym, 1) + '-01', -1);
const ymLabel = ym => MOIS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
const scId = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function scPriceEvents(it){
  return (it.achats || []).map(a => ({ date: a.date, prix: a.prix, src: 'achat' }))
    .concat((it.prix || []).map(p => ({ date: p.date, prix: p.prix, src: 'revalo', id: p.id, note: p.note })))
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.src === 'revalo') - (b.src === 'revalo'));
}
function scPriceAt(it, iso){
  const ev = scPriceEvents(it); let p = ev.length ? ev[0].prix : null;
  ev.forEach(e => { if (e.date <= iso) p = e.prix; });
  return p;
}
function scStats(it, today){
  today = today || E.isoToday();
  const achats = it.achats || [], revs = it.revenus || [];
  const parts = achats.reduce((s, a) => s + (a.parts || 0), 0);
  const investi = achats.reduce((s, a) => s + a.parts * a.prix + (a.frais || 0), 0);
  const prix = scPriceAt(it, today), valeur = prix != null ? parts * prix : 0;
  const retrait = it.commission ? valeur * (1 - it.commission / 100) : null;
  const revTot = revs.reduce((s, r) => s + (r.eur || 0), 0);
  const from12 = ymAdd(ymOf(today), -11);
  const rev12 = revs.filter(r => r.mois >= from12 && r.mois <= ymOf(today)).reduce((s, r) => s + (r.eur || 0), 0);
  const prixMoyen = parts ? achats.reduce((s, a) => s + a.parts * a.prix, 0) / parts : null;
  const cfs = achats.map(a => ({ d: a.date, a: -(a.parts * a.prix + (a.frais || 0)) }))
    .concat(revs.map(r => ({ d: ymEnd(r.mois) > today ? today : ymEnd(r.mois), a: r.eur || 0 })))
    .concat([{ d: today, a: valeur }]).sort((a, b) => a.d < b.d ? -1 : 1);
  const first = achats.length ? achats.map(a => a.date).sort()[0] : null;
  return { parts, investi, prix, prixMoyen, valeur, retrait, revTot, rev12, first,
    pvParts: valeur - investi, perf: investi ? (valeur + revTot - investi) / investi : null,
    rdt12: investi ? rev12 / investi : null, distrib: valeur ? rev12 / valeur : null, tri: first && daysBetween(first, today) >= 30 ? E.xirr(cfs) : null };
}
function scpiTotal(){ const its = scItems(); if (!its.length) return null; return its.reduce((s, it) => s + scStats(it).valeur, 0); }
function scpiCardHtml(){
  const its = scItems(), locked = !persoOk();
  const st = its.map(it => scStats(it)), val = st.reduce((s, x) => s + x.valeur, 0), r12 = st.reduce((s, x) => s + x.rev12, 0), inv = st.reduce((s, x) => s + x.investi, 0);
  return `<button class="mp-acc mp-acc-ep ${ui.scpi ? 'active' : ''}" data-mp-scpi>
    <span class="mp-acc-top"><span class="mp-acc-ico">🏢</span><span><b>SCPI</b><small>${its.length ? its.length + ' SCPI · pierre-papier' : 'Immobilier'}</small></span></span>
    <span class="mp-acc-val${locked ? ' mp-blur' : ''}">${its.length ? eur(val, 0) : '—'}</span>
    <span class="mp-acc-perf ${locked ? '' : 'pos'}">${locked ? '🔒' : its.length ? 'revenus 12 mois ' + eur(r12, 0) + (inv ? ' · ' + pct(r12 / inv * 100, 2) : '') : 'à renseigner'}</span></button>`;
}
function scpiModalHtml(){
  const locked = !persoOk(), its = scItems(), today = E.isoToday(), F = ui.scForm || {};
  const s2 = v => v == null ? '' : String(v).replace('.', ',');
  const head = `<div class="mp-modal-head"><h3>🏢 SCPI · parts, revalorisations et revenus</h3><button class="mp-x" data-sc-close>✕</button></div>`;
  if (locked) return head + '<div class="mp-banner err">🔒 Déverrouille le PEA / CTO (ton code) pour voir et modifier tes SCPI.</div>';
  const st = its.map(it => scStats(it, today));
  const T = k => st.reduce((s, x) => s + (x[k] || 0), 0);
  const inv = T('investi'), val = T('valeur'), rev = T('revTot'), r12 = T('rev12');
  const k = (l, v, sub, c) => `<div><span>${l}</span><b class="${c || ''}">${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const sum = its.length ? `<div class="sc-sum">
      ${k('Valeur des parts', eur(val, 0), 'au dernier prix de part')}
      ${k('Investi', eur(inv, 0), 'prix de souscription + frais')}
      ${k('Revenus reçus', eur(rev, 0), 'depuis le début')}
      ${k('Revenus 12 mois', eur(r12, 0), inv ? pct(r12 / inv * 100, 2) + ' de l\'investi' : '')}
      ${k('Performance globale', pct(inv ? (val + rev - inv) / inv * 100 : null, 1), 'parts + revenus', cls(val + rev - inv))}</div>` : '';
  // saisie des revenus du mois : un champ par SCPI, tout s'enregistre d'un coup
  const mois = F.mois || ymAdd(ymOf(today), -1);
  const revForm = its.length ? `<div class="sc-box sc-rev"><h4 class="mp-h">💶 Revenus du mois</h4>
      <div class="sc-rev-grid"><div><label>Mois</label><input type="month" data-sc-mois value="${mois}"></div>
      ${its.map(it => { const ex = (it.revenus || []).find(r => r.mois === mois); return `<div><label>${esc(it.nom)} (€)</label><input inputmode="decimal" data-sc-rev="${esc(it.id)}" value="${s2(ex && ex.eur)}" placeholder="0,00"></div>`; }).join('')}
      <div class="sc-rev-btn"><button class="refresh-btn" data-sc-revsave>Enregistrer ${ymLabel(mois)}</button></div></div>
      <p class="mp-hint">Mets le montant NET reçu sur ton compte. Un champ laissé vide ne change rien ; un mois déjà saisi est simplement corrigé (l'ancien montant reste dans la corbeille du fichier).</p></div>` : '';
  const chart = its.some(it => (it.revenus || []).length) ? `<div class="sc-box"><h4 class="mp-h">Revenus mois par mois</h4><div class="sc-chart"><canvas id="mpScChart"></canvas></div>${scYearTable(its)}</div>` : '';
  const cards = its.map((it, i) => scItemHtml(it, st[i], F)).join('');
  const add = F.k === 'new' ? `<div class="sc-box sc-form"><h4 class="mp-h">Nouvelle SCPI</h4><div class="mp-f-grid sc-f4">
      <div><label>Nom</label><input data-sf="nom" placeholder="ex. Iroko Zen"></div>
      <div><label>Société de gestion (facultatif)</label><input data-sf="societe"></div>
      <div><label>Date d'achat</label><input type="date" data-sf="date" value="${today}"></div>
      <div><label>Nombre de parts</label><input inputmode="decimal" data-sf="parts"></div>
      <div><label>Prix de souscription par part (€)</label><input inputmode="decimal" data-sf="prix"></div>
      <div><label>Frais en plus (€, facultatif)</label><input inputmode="decimal" data-sf="frais" placeholder="souvent déjà dans le prix"></div>
      <div><label>Frais de sortie % (facultatif)</label><input inputmode="decimal" data-sf="commission" placeholder="ex. 10 → valeur de retrait"></div></div>
      <div class="mp-modal-foot"><span class="mp-err" id="mpScErr"></span><div><button class="mp-ghost" data-sc-cancel>Annuler</button><button class="refresh-btn" data-sc-newsave>Ajouter la SCPI</button></div></div></div>`
    : `<button class="mp-quick sc-addbtn" data-sc-form="new">＋ Ajouter une SCPI</button>`;
  const undo = ui.scUndo ? `<div class="mp-banner ok"><span>${esc(ui.scUndo.text)}</span><span><button class="mp-ghost" data-sc-undo>↶ Annuler</button><button class="mp-x" data-sc-undox>✕</button></span></div>` : '';
  return head + `<div class="sc">${undo}${sum}${revForm}${chart}${cards}${add}
    ${!its.length ? '<p class="mp-hint">Ajoute tes deux SCPI avec leur premier achat. Ensuite : « + Revalorisation » quand le prix de part change, et chaque mois « Revenus du mois ».</p>' : ''}</div>`;
}
function scYearTable(its){
  const years = [...new Set(its.flatMap(it => (it.revenus || []).map(r => r.mois.slice(0, 4))))].sort().reverse();
  if (!years.length) return '';
  const invAt = (it, y) => (it.achats || []).filter(a => a.date <= y + '-12-31').reduce((s, a) => s + a.parts * a.prix + (a.frais || 0), 0);
  const revY = (it, y) => (it.revenus || []).filter(r => r.mois.startsWith(y)).reduce((s, r) => s + (r.eur || 0), 0);
  const nM = (it, y) => (it.revenus || []).filter(r => r.mois.startsWith(y) && r.eur).length;
  return `<div class="mp-seg-scroll"><table class="mp-seg-t sc-yt"><thead><tr><th style="text-align:left">Année</th>${its.map(it => `<th>${esc(it.nom)}</th>`).join('')}<th>Total</th><th>Rendement</th></tr></thead><tbody>
    ${years.map(y => { const tot = its.reduce((s, it) => s + revY(it, y), 0), inv = its.reduce((s, it) => s + invAt(it, y), 0);
      return `<tr><td class="lb">${y}${y === E.isoToday().slice(0, 4) ? ' <small>en cours</small>' : ''}</td>${its.map(it => `<td>${eur(revY(it, y), 0)}<small>${nM(it, y)} mois · ${pct(invAt(it, y) ? revY(it, y) / invAt(it, y) * 100 : null, 2)}</small></td>`).join('')}<td><b>${eur(tot, 0)}</b></td><td class="pos">${pct(inv ? tot / inv * 100 : null, 2)}</td></tr>`; }).join('')}
    </tbody></table></div><p class="mp-hint">Rendement de l'année = revenus de l'année ÷ argent investi à la fin de l'année (une année en cours est forcément incomplète).</p>`;
}
function scItemHtml(it, s, F){
  const s2 = v => v == null ? '' : String(v).replace('.', ',');
  const ev = scPriceEvents(it);
  let prev = null;
  const hist = ev.map(e => { const ch = prev ? (e.prix / prev - 1) * 100 : null; prev = e.prix;
    return `<div class="sc-row"><span>${fmtD(e.date)}</span><span>${e.src === 'revalo' ? '🔁 Revalorisation' : '↗ Prix d\'achat'}</span><b>${eur(e.prix, 2)}</b><span class="${ch == null ? '' : cls(ch)}">${ch == null ? '' : pct(ch, 2)}</span><em>${esc(e.note || '')}</em>${e.src === 'revalo' ? `<button class="mp-del" data-sc-del="prix|${esc(it.id)}|${esc(e.id)}" title="Retirer">🗑</button>` : '<span></span>'}</div>`; }).reverse().join('');
  const achats = (it.achats || []).slice().sort((a, b) => a.date < b.date ? 1 : -1).map(a => `<div class="sc-row"><span>${fmtD(a.date)}</span><span>${num(a.parts, 4)} parts × ${eur(a.prix, 2)}</span><b>${eur(a.parts * a.prix + (a.frais || 0), 2)}</b><span>${a.frais ? 'frais ' + eur(a.frais) : ''}</span><em></em>${(it.achats || []).length > 1 ? `<button class="mp-del" data-sc-del="achats|${esc(it.id)}|${esc(a.id)}" title="Retirer cet achat">🗑</button>` : '<span></span>'}</div>`).join('');
  const revs = (it.revenus || []).slice().sort((a, b) => a.mois < b.mois ? 1 : -1);
  const revList = revs.slice(0, ui.scAllRev === it.id ? 999 : 6).map(r => `<div class="sc-row"><span>${ymLabel(r.mois)}</span><span>Revenus</span><b>${eur(r.eur, 2)}</b><span>${s.parts ? eur(r.eur / s.parts, 2) + ' / part' : ''}</span><em>${esc(r.note || '')}</em><button class="mp-del" data-sc-del="revenus|${esc(it.id)}|${esc(r.id)}" title="Retirer ce mois">🗑</button></div>`).join('');
  const form = F.id !== it.id ? '' : F.k === 'achat' ? `<div class="sc-form"><div class="mp-f-grid sc-f4">
      <div><label>Date</label><input type="date" data-sf="date" value="${E.isoToday()}"></div>
      <div><label>Parts achetées</label><input inputmode="decimal" data-sf="parts"></div>
      <div><label>Prix par part (€)</label><input inputmode="decimal" data-sf="prix" value="${s2(s.prix)}"></div>
      <div><label>Frais en plus (€)</label><input inputmode="decimal" data-sf="frais"></div></div>
      <div class="mp-modal-foot"><span class="mp-err" id="mpScErr"></span><div><button class="mp-ghost" data-sc-cancel>Annuler</button><button class="refresh-btn" data-sc-achatsave="${esc(it.id)}">Ajouter l'achat</button></div></div></div>`
    : F.k === 'revalo' ? `<div class="sc-form"><div class="mp-f-grid sc-f4">
      <div><label>Date d'effet de la revalorisation</label><input type="date" data-sf="date" value="${E.isoToday().slice(0, 4)}-01-01"></div>
      <div><label>Nouveau prix de part (€)</label><input inputmode="decimal" data-sf="prix" placeholder="actuel ${s2(s.prix)}"></div>
      <div class="sc-span2"><label>Note (facultatif)</label><input data-sf="note" placeholder="ex. hausse annoncée par la société de gestion"></div></div>
      <div class="mp-modal-foot"><span class="mp-err" id="mpScErr"></span><div><button class="mp-ghost" data-sc-cancel>Annuler</button><button class="refresh-btn" data-sc-revalosave="${esc(it.id)}">Enregistrer la revalorisation</button></div></div></div>`
    : F.k === 'edit' ? `<div class="sc-form"><div class="mp-f-grid sc-f4">
      <div><label>Nom</label><input data-sf="nom" value="${esc(it.nom)}"></div>
      <div><label>Société de gestion</label><input data-sf="societe" value="${esc(it.societe || '')}"></div>
      <div><label>Frais de sortie %</label><input inputmode="decimal" data-sf="commission" value="${s2(it.commission)}"></div></div>
      <div class="mp-modal-foot"><span class="mp-err" id="mpScErr"></span><div><button class="mp-ghost" data-sc-delitem="${esc(it.id)}">${ui.scDelItem === it.id ? '⚠ Confirmer : retirer la SCPI ?' : '🗑 Retirer la SCPI'}</button><button class="mp-ghost" data-sc-cancel>Annuler</button><button class="refresh-btn" data-sc-editsave="${esc(it.id)}">Enregistrer</button></div></div></div>` : '';
  const kp = (l, v, sub, c) => `<div><span>${l}</span><b class="${c || ''}">${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  return `<div class="sc-box sc-item"><div class="sc-item-head"><div><h4>${esc(it.nom)}</h4><small>${esc(it.societe || '')}${it.societe ? ' · ' : ''}${num(s.parts, 4)} parts depuis le ${fmtD(s.first)}</small></div>
      <div class="sc-acts"><button class="mp-quick" data-sc-form="achat|${esc(it.id)}">＋ Achat de parts</button><button class="mp-quick" data-sc-form="revalo|${esc(it.id)}">🔁 Revalorisation</button><button class="mp-ghost" data-sc-form="edit|${esc(it.id)}" title="Modifier">✏</button></div></div>
    ${form}
    <div class="sc-kpis">
      ${kp('Prix de part', eur(s.prix, 2), s.prixMoyen ? 'acheté ' + eur(s.prixMoyen, 2) + ' en moyenne' : '')}
      ${kp('Valeur', eur(s.valeur, 0), s.retrait != null ? 'retrait ' + eur(s.retrait, 0) : 'investi ' + eur(s.investi, 0))}
      ${kp('Plus-value des parts', sEur(s.pvParts, 0), s.investi ? pct(s.pvParts / s.investi * 100, 1) : '', cls(s.pvParts))}
      ${kp('Revenus reçus', eur(s.revTot, 0), '12 mois : ' + eur(s.rev12, 0))}
      ${kp('Rendement 12 mois', pct(s.rdt12 != null ? s.rdt12 * 100 : null, 2), 'sur l\'investi · ' + pct(s.distrib != null ? s.distrib * 100 : null, 2) + ' sur la valeur')}
      ${kp('Performance globale', pct(s.perf != null ? s.perf * 100 : null, 1), s.tri != null ? 'TRI ' + pct(s.tri * 100, 2) + ' / an' : 'parts + revenus', cls(s.perf))}</div>
    <div class="sc-cols"><div><h5>Prix de part et revalorisations</h5>${hist}</div>
      <div><h5>Achats</h5>${achats}<h5>Derniers revenus</h5>${revList || '<div class="mp-hint">Aucun revenu saisi.</div>'}${revs.length > 6 ? `<button class="mp-ghost" data-sc-allrev="${esc(it.id)}">${ui.scAllRev === it.id ? 'Moins' : 'Tout voir (' + revs.length + ')'}</button>` : ''}</div></div></div>`;
}
async function scpiSave(mutate, okText, undo){
  const before = JSON.stringify(D.scpi || null);
  D.scpi = D.scpi || { items: [], trash: [] }; D.scpi.trash = D.scpi.trash || [];
  try { mutate(D.scpi); await save(); ui.scForm = null; ui.scDelItem = null; ui.scUndo = undo || null; ui.msg = okText ? { text: okText } : ui.msg; }
  catch(e){ D.scpi = JSON.parse(before); ui.msg = { err: true, text: e.message }; }
  render();
}
const scTrash = (S, kind, scpi, entry) => S.trash.push({ kind, scpi, entry: JSON.parse(JSON.stringify(entry)), at: new Date().toISOString() });
function drawScpiChart(){
  const cv = document.getElementById('mpScChart'); if (!cv || typeof Chart === 'undefined') return;
  const its = scItems(), all = its.flatMap(it => (it.revenus || []).map(r => r.mois)).sort();
  if (!all.length) return;
  const end = ymOf(E.isoToday()) > all[all.length - 1] ? ymOf(E.isoToday()) : all[all.length - 1];
  let start = all[0]; if (start < ymAdd(end, -35)) start = ymAdd(end, -35);
  const months = []; for (let m = start; m <= end; m = ymAdd(m, 1)) months.push(m);
  charts.scpi = new Chart(cv, { type: 'bar', data: { labels: months.map(m => MOIS[+m.slice(5, 7) - 1].slice(0, 4) + ' ' + m.slice(2, 4)),
      datasets: its.map((it, i) => ({ label: it.nom, backgroundColor: PALETTE[i % PALETTE.length], borderRadius: 4, stack: 's',
        data: months.map(m => { const r = (it.revenus || []).find(x => x.mois === m); return r ? r.eur : 0; }) })) },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#C9CED6' } },
        tooltip: { callbacks: { label: c => c.dataset.label + ' : ' + eur(c.parsed.y), footer: items => 'Total : ' + eur(items.reduce((s, x) => s + x.parsed.y, 0)) } } },
      scales: { x: { stacked: true, grid: { display: false }, ticks: { color: '#8B93A0' } }, y: { stacked: true, ticks: { color: '#8B93A0', callback: v => v + ' €' }, grid: { color: 'rgba(255,255,255,0.06)' } } } } });
}
function wireScpi(){
  const m = document.getElementById('mpScModal'); if (!m) return;
  const close = () => { ui.scpi = false; ui.scForm = null; ui.scUndo = null; render(); };
  document.getElementById('mpScBg').addEventListener('mousedown', e => { if (e.target.id === 'mpScBg') close(); });
  m.querySelectorAll('[data-sc-close]').forEach(b => b.addEventListener('click', close));
  const err = t => { const x = document.getElementById('mpScErr'); if (x) x.textContent = t; };
  const g = k => { const x = m.querySelector('[data-sf="' + k + '"]'); return x ? x.value.trim() : ''; };
  const isD = d => /^\d{4}-\d{2}-\d{2}$/.test(d);
  m.querySelectorAll('[data-sc-form]').forEach(b => b.addEventListener('click', () => { const [k, id] = b.dataset.scForm.split('|'); ui.scForm = Object.assign({}, ui.scForm, { k, id }); ui.scDelItem = null; render(); }));
  m.querySelectorAll('[data-sc-cancel]').forEach(b => b.addEventListener('click', () => { ui.scForm = { mois: (ui.scForm || {}).mois }; ui.scDelItem = null; render(); }));
  m.querySelectorAll('[data-sc-allrev]').forEach(b => b.addEventListener('click', () => { ui.scAllRev = ui.scAllRev === b.dataset.scAllrev ? null : b.dataset.scAllrev; render(); }));
  const mo = m.querySelector('[data-sc-mois]');
  if (mo) mo.addEventListener('change', () => { if (/^\d{4}-\d{2}$/.test(mo.value)){ ui.scForm = Object.assign({}, ui.scForm, { mois: mo.value }); render(); } });
  const rs = m.querySelector('[data-sc-revsave]');
  if (rs) rs.addEventListener('click', () => {
    const mois = mo.value; if (!/^\d{4}-\d{2}$/.test(mois)) return;
    const vals = [...m.querySelectorAll('[data-sc-rev]')].map(x => ({ id: x.dataset.scRev, v: x.value.trim() === '' ? null : parseNum(x.value) }));
    if (vals.some(x => x.v == null && m.querySelector('[data-sc-rev="' + x.id + '"]').value.trim() !== '')){ ui.msg = { err: true, text: 'Un montant de revenus est illisible.' }; render(); return; }
    const todo = vals.filter(x => x.v != null);
    if (!todo.length) return;
    scpiSave(S => todo.forEach(x => { const it = S.items.find(i => i.id === x.id); it.revenus = it.revenus || [];
      const ex = it.revenus.find(r => r.mois === mois);
      if (ex){ if (ex.eur === x.v) return; scTrash(S, 'revenus-corrige', it.id, ex); ex.eur = x.v; ex.editedAt = new Date().toISOString(); }
      else it.revenus.push({ id: scId('rv'), mois, eur: x.v, at: new Date().toISOString() }); }),
      '✔ Revenus de ' + ymLabel(mois) + ' enregistrés.');
  });
  const ns = m.querySelector('[data-sc-newsave]');
  if (ns) ns.addEventListener('click', () => {
    const nom = g('nom'), date = g('date'), parts = parseNum(g('parts')), prix = parseNum(g('prix')), frais = parseNum(g('frais')), com = parseNum(g('commission'));
    if (!nom || !isD(date) || !(parts > 0) || !(prix > 0)) return err('Indique le nom, la date, le nombre de parts et le prix par part.');
    scpiSave(S => S.items.push({ id: scId('scpi'), nom, societe: g('societe') || undefined, commission: com || undefined, createdAt: new Date().toISOString(),
      achats: [{ id: scId('ac'), date, parts, prix, frais: frais || undefined }], prix: [], revenus: [] }), '✔ SCPI « ' + nom + ' » ajoutée.');
  });
  const as = m.querySelector('[data-sc-achatsave]');
  if (as) as.addEventListener('click', () => {
    const date = g('date'), parts = parseNum(g('parts')), prix = parseNum(g('prix')), frais = parseNum(g('frais'));
    if (!isD(date) || !(parts > 0) || !(prix > 0)) return err('Indique la date, le nombre de parts et le prix par part.');
    scpiSave(S => S.items.find(i => i.id === as.dataset.scAchatsave).achats.push({ id: scId('ac'), date, parts, prix, frais: frais || undefined }), '✔ Achat de parts ajouté.');
  });
  const vs = m.querySelector('[data-sc-revalosave]');
  if (vs) vs.addEventListener('click', () => {
    const date = g('date'), prix = parseNum(g('prix'));
    if (!isD(date) || !(prix > 0)) return err('Indique la date d\'effet et le nouveau prix de part.');
    scpiSave(S => { const it = S.items.find(i => i.id === vs.dataset.scRevalosave); it.prix = it.prix || [];
      const ex = it.prix.find(p => p.date === date); if (ex){ scTrash(S, 'prix-corrige', it.id, ex); ex.prix = prix; ex.note = g('note') || ex.note; }
      else it.prix.push({ id: scId('px'), date, prix, note: g('note') || undefined }); }, '✔ Revalorisation enregistrée.');
  });
  const es = m.querySelector('[data-sc-editsave]');
  if (es) es.addEventListener('click', () => {
    const nom = g('nom'); if (!nom) return err('Le nom est obligatoire.');
    scpiSave(S => { const it = S.items.find(i => i.id === es.dataset.scEditsave); it.nom = nom; it.societe = g('societe') || undefined; it.commission = parseNum(g('commission')) || undefined; }, '✔ SCPI modifiée.');
  });
  m.querySelectorAll('[data-sc-delitem]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.scDelitem;
    if (ui.scDelItem !== id){ ui.scDelItem = id; render(); return; }
    scpiSave(S => { const i = S.items.findIndex(x => x.id === id); scTrash(S, 'scpi', id, S.items[i]); S.items.splice(i, 1); }, null, { text: 'SCPI retirée (gardée dans la corbeille du fichier).', kind: 'scpi', id });
  }));
  m.querySelectorAll('[data-sc-del]').forEach(b => b.addEventListener('click', () => {
    const [kind, sid, eid] = b.dataset.scDel.split('|');
    scpiSave(S => { const it = S.items.find(i => i.id === sid), arr = it[kind], i = arr.findIndex(x => x.id === eid); scTrash(S, kind, sid, arr[i]); arr.splice(i, 1); },
      null, { text: 'Ligne retirée (gardée dans la corbeille du fichier).', kind, id: sid, eid });
  }));
  const ub = m.querySelector('[data-sc-undo]');
  if (ub) ub.addEventListener('click', () => {
    const u = ui.scUndo;
    scpiSave(S => { const ti = S.trash.map(t => t.kind === u.kind && t.scpi === u.id && (!u.eid || t.entry.id === u.eid)).lastIndexOf(true); if (ti < 0) return;
      const t = S.trash.splice(ti, 1)[0];
      if (u.kind === 'scpi') S.items.push(t.entry); else S.items.find(i => i.id === u.id)[u.kind].push(t.entry); }, '↶ Rétabli.');
  });
  const ux = m.querySelector('[data-sc-undox]'); if (ux) ux.addEventListener('click', () => { ui.scUndo = null; render(); });
}

function journalHtml(){
  const range = periodRange();
  const ops = E.sortOps(accOps(ui.acc)).reverse().filter(o => o.type === 'INIT' ? !range.from : inRange(o.date, range));
  const shown = ui.showAllOps ? ops : ops.slice(0, 30);
  let cur = '', html = '';
  shown.forEach(o => {
    const m = o.date.slice(0, 7);
    if (m !== cur){ cur = m; html += `<div class="mp-j-month">${monthLabel(o.date)}</div>`; }
    const what = o.symbol ? `<b>${esc(symName(o.symbol))}</b>${o.qty ? `<small>${num(o.qty, 4)} × ${num(o.px, 4)} ${esc(o.ccy || '')}${o.fee ? ' · frais ' + eur(o.fee) : ''}</small>` : ''}` : `<b>${esc(TYPE_LABEL[o.type])}</b>`;
    html += `<div class="mp-j-row">
      <span class="mp-j-date">${o.date.slice(8, 10)}</span>
      ${o.symbol ? logoHtml(o.symbol, 30) : `<span class="mp-logo mp-logo-txt mp-c-${o.type}">${TYPE_ICON[o.type]}</span>`}
      <div class="mp-j-what">${what}${o.note ? `<em>${esc(o.note)}</em>` : ''}</div>
      <span class="mp-typepill mp-c-${o.type}">${TYPE_LABEL[o.type]}${ui.acc === 'perso' ? ' · ' + String(accOfOp(o.id) || '').toUpperCase() : ''}${o.linkedTo ? ' · copie' : ''}</span>
      <b class="mp-j-amt ${o.type === 'INIT' ? '' : cls(o.eur)}">${o.type === 'INIT' ? eur(o.eur) : o.eur ? sEur(o.eur) : '—'}</b>
      ${ui.acc !== 'perso' && !isLockedAcc(ui.acc) && !RO ? `<span class="mp-j-acts">${ui.acc === 'wolf' && ['BUY', 'SELL', 'DIV'].includes(o.type) ? `<button class="mp-pub" data-mp-pub="${esc(o.id)}" data-pub-type="${o.type}" title="Créer une publication">📤</button>` : ''}${o.linkedTo ? '' : `<button class="mp-edit" data-mp-edit="${esc(o.id)}" title="Modifier">✏</button>`}<button class="mp-del ${ui.delConfirm === o.id ? 'confirm' : ''}" data-mp-del="${esc(o.id)}" title="Supprimer">${ui.delConfirm === o.id ? 'Confirmer' : '🗑'}</button></span>` : '<span></span>'}</div>`;
  });
  const trash = isLockedAcc(ui.acc) ? [] : (D.trash || []).filter(t => ui.acc === 'perso' ? t.acc !== 'wolf' : t.acc === ui.acc).slice().reverse();
  const groups = [...new Set(trash.map(t => t.group))];
  const trashHtml = !groups.length ? '' : `<details class="mp-trash"><summary>🗑 Corbeille (${groups.length}) — opérations supprimées, restaurables</summary>
    ${groups.map(g => { const it = trash.filter(t => t.group === g), o = it[0].op;
      return `<div class="mp-j-row"><span class="mp-j-date">${o.date.slice(8, 10)}</span>${o.symbol ? logoHtml(o.symbol, 30) : `<span class="mp-logo mp-logo-txt">${TYPE_ICON[o.type]}</span>`}
        <div class="mp-j-what"><b>${esc(TYPE_LABEL[o.type])}${o.symbol ? ' ' + esc(symName(o.symbol)) : ''}</b><small>du ${fmtD(o.date)} · supprimée le ${fmtD(it[0].deletedAt.slice(0, 10))}${it.length > 1 ? ' · avec sa copie Wolf' : ''}</small></div>
        <span class="mp-typepill">${it[0].acc.toUpperCase()}</span><b class="mp-j-amt">${o.type === 'INIT' ? eur(o.eur) : sEur(o.eur)}</b>
        <button class="mp-ghost" data-mp-restore="${esc(g)}">↶ Restaurer</button></div>`; }).join('')}</details>`;
  return `<div class="mp-h-row"><h3 class="mp-h">Journal des opérations <small>${ops.length}</small></h3></div><div class="mp-journal">${html}</div>${trashHtml}
    ${ops.length > 30 ? `<button class="mp-ghost" data-mp-allops>${ui.showAllOps ? 'Voir moins' : 'Voir les ' + ops.length + ' opérations'}</button>` : ''}`;
}

/* ---------- fenêtre de saisie (formulaire à gauche, récapitulatif en direct à droite) ---------- */
function openModal(type){
  ui.modal = { type, date: E.isoToday(), ccy: 'EUR', mirror: true, sugg: [] };
  ui.msg = null; render();
  setTimeout(() => { const el = document.querySelector('#mpModal [data-f="symbol-search"]') || document.querySelector('#mpModal [data-f="amount"]'); if (el) el.focus(); }, 30);
}
// Modifier une opération existante : même fenêtre que la saisie, préremplie. Le montant n'est prérempli que s'il avait
// été saisi à la main (sinon il est recalculé à partir de la quantité, du cours, du change et des frais).
function openEdit(id){
  const acc = accOfOp(id); if (!acc) return;
  const o = D.accounts[acc].ops.find(x => x.id === id); if (!o) return;
  const s2 = v => v == null ? '' : String(v).replace('.', ',');
  const gbx = o.ccy === 'GBX';
  const f = { type: o.type, date: o.date, ccy: o.ccy || 'EUR', mirror: true, sugg: [], editId: id, symbol: o.symbol || null, symName: o.symbol ? symName(o.symbol) : null,
    qty: s2(o.qty), px: s2(o.px), fx: o.fx ? s2(+(gbx ? o.fx * 100 : o.fx).toFixed(8)) : '', fee: s2(o.fee), note: o.note || '', dps: s2(o.dps), pru: s2(o.pruEur), szStop: s2(o.stop), szType: 'price' };
  if (o.type === 'BUY' || o.type === 'SELL'){
    const auto = E.netAmount(o.type, o.qty, o.px, o.fx || 1, o.fee || 0);
    if (Math.abs(Math.abs(auto) - Math.abs(o.eur)) > 0.02) f.amount = s2(Math.abs(o.eur));
    f.amountPrefill = f.amount || null;   // montant repris de l'ancienne opération (voir staleAmount)
  } else if (o.type === 'DIV' && o.montantDevise){ f.amount = s2(o.montantDevise); f.fxManuel = true; }
  else if (o.type !== 'ATTRIB') f.amount = s2(Math.abs(o.eur));
  ui.acc = acc; ui.modal = f; ui.msg = null; render();
}
function heldPositions(){ return E.replay(D.accounts[ui.acc].ops.filter(o => !ui.modal || o.id !== ui.modal.editId)).pos; }
function modalHtml(){
  const f = ui.modal, t = f.type, trade = t === 'BUY' || t === 'SELL', withSym = ['BUY', 'SELL', 'DIV', 'ATTRIB', 'INIT'].includes(t);
  const types = ['BUY', 'SELL', 'DIV', 'DEPOT', 'RETRAIT', 'FRAIS', 'ATTRIB', 'INIT'].map(k => `<button class="mp-type-btn mp-c-${k} ${k === t ? 'active' : ''}" data-mp-type="${k}"><span>${TYPE_ICON[k]}</span>${TYPE_LABEL[k]}</button>`).join('');
  const held = heldPositions();
  const heldChips = Object.keys(held).sort((a, b) => symName(a).localeCompare(symName(b))).map(sym => `<button class="mp-pick ${f.symbol === sym ? 'active' : ''}" data-mp-pick="${esc(sym)}">${logoHtml(sym, 18)}${esc(symName(sym))}</button>`).join('');
  const symField = !withSym ? '' : (t === 'SELL' || t === 'DIV' || t === 'ATTRIB')
    ? `<div class="mp-f-full"><label>Titre</label><div class="mp-picks">${heldChips || '<span class="mp-hint">Aucune position sur ce compte.</span>'}</div></div>`
    : `<div class="mp-f-full mp-search"><label>Titre</label>
        ${f.symbol ? `<div class="mp-picked">${logoHtml(f.symbol, 28)}<div><b>${esc(f.symName || symName(f.symbol))}</b><small>${esc(f.symbol)} · ${esc(f.ccyQuote || symCcy(f.symbol))}</small></div><button class="mp-x" data-mp-unpick>Changer</button></div>`
          : `<input data-f="symbol-search" placeholder="Nom de l'entreprise ou de l'ETF (ex. Air Liquide, MSCI World)…" autocomplete="off" value="${esc(f.q || '')}"><div class="mp-sugg" id="mpSugg">${suggHtml()}</div>`}</div>`;
  const ratio = D.config.wolfRatio || 0.7;
  const fld = (k, label, val, extra) => `<div><label>${label}</label><input inputmode="decimal" data-f="${k}" value="${esc(val == null ? '' : val)}" ${extra || ''}></div>`;
  return `<div class="mp-modal-head"><h3>${f.editId ? 'Modifier l\'opération' : 'Nouvelle opération'} · ${esc(ACCOUNTS.find(a => a.k === ui.acc).label)}</h3><button class="mp-x" data-mp-close>✕</button></div>
  <div class="mp-types">${types}</div>
  <div class="mp-modal-body"><div class="mp-modal-form">
    <div class="mp-f-grid">
      <div><label>Date</label><input type="date" data-f="date" value="${esc(f.date)}"></div>
      ${symField}
      ${withSym && t !== 'DIV' ? fld('qty', t === 'ATTRIB' ? 'Actions reçues' : 'Quantité', f.qty, t === 'SELL' && f.symbol && held[f.symbol] ? `placeholder="max ${num(held[f.symbol].qty, 4)}"` : '') : ''}
      ${t === 'SELL' && f.symbol && held[f.symbol] ? `<div class="mp-f-btn"><button class="mp-ghost" data-mp-sellall>Tout vendre (${num(held[f.symbol].qty, 4)})</button></div>` : ''}
      ${trade || t === 'INIT' ? fld('px', 'Cours (' + esc(f.ccy || 'EUR') + ')', f.px) + `<div><label>Devise</label><select data-f="ccy">${CCYS.map(x => `<option ${x === (f.ccy || 'EUR') ? 'selected' : ''}>${x}</option>`).join('')}</select></div>` : ''}
      ${trade && f.ccy && f.ccy !== 'EUR' ? fld('fx', 'Taux : 1 ' + esc(f.ccy === 'GBX' ? 'GBP' : f.ccy) + ' = ? €', f.fx) : ''}
      ${trade ? fld('fee', 'Frais (€)', f.fee) : ''}
      ${t === 'BUY' ? sizingBlockHtml() : ''}
      ${t === 'DIV' ? `<div><label>Devise reçue</label><select data-f="ccy">${CCYS.filter(x => x !== 'GBX').map(x => `<option ${x === (f.ccy || 'EUR') ? 'selected' : ''}>${x}</option>`).join('')}</select></div>` + fld('dps', 'Dividende par action (' + esc(f.ccy || 'EUR') + ', facultatif)', f.dps) : ''}
      ${t === 'DIV' && f.ccy && f.ccy !== 'EUR' ? fld('fx', 'Taux : 1 ' + esc(f.ccy) + ' = ? €', f.fx, 'data-mp-fxdiv') + `<div class="mp-f-full"><span class="mp-hint" id="mpFxNote">${fxNoteHtml()}</span></div>` : ''}
      ${t === 'INIT' ? fld('pru', 'Prix de revient / action (€)', f.pru) : ''}
      ${t !== 'ATTRIB' ? fld('amount', trade ? 'Montant net (€) — vide = automatique' : t === 'INIT' ? 'Valeur à cette date (€)' : t === 'DIV' ? 'Montant net reçu (' + esc(f.ccy && f.ccy !== 'EUR' ? f.ccy : '€') + ')' : 'Montant (€)', f.amount, `placeholder="${esc(f.autoAmount || '')}"`) : ''}
      <div class="mp-f-full"><label>Note (facultatif)</label><input data-f="note" value="${esc(f.note || '')}"></div>
    </div></div>
    <div class="mp-modal-recap" id="mpRecap">${recapHtml()}</div></div>
  <div class="mp-modal-foot">${f.error ? `<span class="mp-err">${esc(f.error)}</span>` : '<span></span>'}
    <div><button class="mp-ghost" data-mp-close>Annuler</button><button class="refresh-btn" data-mp-submit ${ui.saving ? 'disabled' : ''}>${ui.saving ? 'Enregistrement…' : 'Enregistrer'}</button></div></div>`;
}
function suggHtml(){
  const f = ui.modal; const q = (f.q || '').trim().toLowerCase();
  if (q.length < 2) return '';
  const local = Object.keys(D.symbols).filter(s => symName(s).toLowerCase().includes(q) || s.toLowerCase().includes(q)).slice(0, 5)
    .map(s => ({ symbol: s, name: symName(s), currency: symCcy(s), exchange: s.split(':')[0], local: true }));
  const remote = (f.sugg || []).filter(r => !local.some(l => l.symbol === r.symbol)).slice(0, 8);
  const all = local.concat(remote);
  if (!all.length) return `<div class="mp-sugg-empty">${f.searching ? 'Recherche…' : 'Aucun résultat'}</div>`;
  return all.map(r => `<button class="mp-sugg-item" data-mp-sugg="${esc(r.symbol)}" data-name="${esc(r.name)}" data-ccy="${esc(r.currency || '')}" data-logo="${esc(r.logoid || '')}">
    ${r.local ? logoHtml(r.symbol, 24) : r.logoid ? `<img class="mp-logo" style="width:24px;height:24px" src="https://s3-symbol-logo.tradingview.com/${esc(r.logoid)}--big.svg" alt="">` : `<span class="mp-logo mp-logo-txt" style="width:24px;height:24px">${esc((r.name || '?').charAt(0))}</span>`}
    <span><b>${esc(r.name)}</b><small>${esc(r.symbol)} · ${esc(r.currency || '')}${r.local ? ' · déjà suivi' : ''}</small></span></button>`).join('');
}
function fxDefault(ccy, date){
  if (!ccy || ccy === 'EUR') return '';
  const v = E.at(S['FX_IDC:EUR' + (ccy === 'GBX' ? 'GBP' : ccy)], date || E.isoToday());
  return v ? String(+(1 / v).toFixed(6)).replace('.', ',') : '';
}
// Dividende en devise (2026-12-23) : change de clôture TradingView du jour du versement (dernière clôture connue pour un jour sans bourse).
// Les séries en mémoire commencent à la 1re opération : au-delà de 7 jours d'écart, le taux est relu au lieu d'être approché.
let fxSeq = 0;
function fxJour(ccy, date){
  const s = S['FX_IDC:EUR' + ccy]; if (!s || !s.d.length || !date) return null;
  // TradingView date une journée de change de son ouverture, la veille à 22 h UTC : la bougie datée du 14 est la séance du 15 (vérifié avec la BCE).
  const veille = E.addDays(date, -1);
  let d = null; for (const x of s.d){ if (x > veille) break; d = x; }
  return d && E.addDays(d, 7) >= veille ? { d: E.addDays(d, 1), v: 1 / E.at(s, d) } : null;
}
function fxNoteHtml(){
  const f = ui.modal; if (!f || f.type !== 'DIV' || !f.ccy || f.ccy === 'EUR') return '';
  if (f.fxWait) return 'Lecture du taux de change du ' + fmtD(f.date) + '…';
  if (f.fxErr) return '<span class="neg">' + esc(f.fxErr) + ' Saisis le taux à la main.</span>';
  if (f.fxManuel) return 'Taux saisi à la main.';
  return f.fxDate ? (f.fxDate === E.isoToday() ? 'Taux TradingView du jour, encore en mouvement, ' : 'Taux de clôture TradingView du ') + fmtD(f.fxDate) + (f.fxDate !== f.date ? ' (dernier connu à la date choisie)' : '') + '. Ta banque peut appliquer un taux un peu différent : tu peux le corriger.' : '';
}
async function majFxDiv(){
  const f = ui.modal; if (!f || f.type !== 'DIV') return;
  const n = ++fxSeq; f.fxErr = f.fxDate = null; f.fxManuel = f.fxWait = false; f.fx = '';
  if (!f.ccy || f.ccy === 'EUR'){ render(); return; }
  const sym = 'FX_IDC:EUR' + f.ccy, date = f.date, today = E.isoToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || date > today){ f.fxErr = 'Choisis une date passée ou celle d’aujourd’hui.'; render(); return; }
  let r = fxJour(f.ccy, date);
  if (!r){
    f.fxWait = true; render();
    try {
      const j = await (await fetch('/api/tv/history?symbols=' + encodeURIComponent(sym) + '&from=' + E.addDays(date, -15), { cache: 'no-store' })).json();
      if (n !== fxSeq || ui.modal !== f) return;
      const s = j.ok && j.data && j.data[sym] ? E.makeSeries(j.data[sym]) : null;
      if (s && s.d.length){ if (!S[sym] || s.d[0] < S[sym].d[0]) S[sym] = s; r = fxJour(f.ccy, date); }
    } catch(e){}
    if (n !== fxSeq || ui.modal !== f) return;
    f.fxWait = false;
  }
  if (r){ f.fx = String(+r.v.toFixed(6)).replace('.', ','); f.fxDate = r.d; } else f.fxErr = 'Taux de change introuvable pour cette date.';
  render();
}
function formValues(){
  const f = ui.modal, n = k => parseNum(f[k]);
  const qty = n('qty'), px = n('px'), fee = n('fee') || 0;
  let fx = f.ccy && f.ccy !== 'EUR' ? n('fx') : 1;
  if (f.ccy === 'GBX' && fx) fx = fx / 100;
  let auto = null;
  if ((f.type === 'BUY' || f.type === 'SELL') && qty && px && fx) auto = E.netAmount(f.type, qty, px, fx, fee);
  if (f.type === 'INIT' && qty && px) auto = qty * px * (fx || 1);
  if (f.type === 'DIV' && n('dps') && f.symbol && heldPositions()[f.symbol]) auto = n('dps') * heldPositions()[f.symbol].qty;   // en devise reçue
  return { qty, px, fee, fx, amount: n('amount'), auto };
}
// Modification d'un achat / d'une vente : le montant repris de l'ancienne opération ne suit pas tout seul la quantité,
// le cours ou les frais (incident ResMed du 12/12 : 3 titres enregistrés pour le prix de 5). Écart signalé au-delà de
// 1 € ET 1 % (un petit écart d'arrondi ou de frais du relevé d'origine reste normal).
function staleAmount(){
  const f = ui.modal; if (!f || !f.editId || !f.amountPrefill || f.amount !== f.amountPrefill) return null;
  if (f.type !== 'BUY' && f.type !== 'SELL') return null;
  const v = formValues(); if (v.amount == null || v.auto == null) return null;
  const a = Math.abs(v.amount), b = Math.abs(v.auto), d = Math.abs(a - b);
  return d > 1 && d > 0.01 * b ? { kept: a, auto: b } : null;
}
function recapHtml(){
  const f = ui.modal, v = formValues(), t = f.type;
  const stale = staleAmount();
  const brut = v.amount != null ? Math.abs(v.amount) : v.auto != null ? Math.abs(v.auto) : null, divDev = t === 'DIV' && f.ccy && f.ccy !== 'EUR';
  const net = divDev ? (brut != null && v.fx ? brut * v.fx : null) : brut;
  const sign = ['BUY', 'RETRAIT', 'FRAIS'].includes(t) ? -1 : 1;
  const held = f.symbol ? heldPositions()[f.symbol] : null;
  const lines = [];
  if ((t === 'BUY' || t === 'SELL') && v.qty && v.px) lines.push(`<div><span>${num(v.qty, 4)} × ${num(v.px, 4)} ${esc(f.ccy)}${f.ccy !== 'EUR' && v.fx ? ' × ' + num(f.ccy === 'GBX' ? v.fx * 100 : v.fx, 6) : ''}</span><b>${eur(v.qty * v.px * (v.fx || 1))}</b></div>`);
  if (divDev && brut != null) lines.push(`<div><span>${num(brut, 2)} ${esc(f.ccy)}${v.fx ? ' × ' + num(v.fx, 6) : ''}</span><b>${v.fx ? eur(net) : 'taux manquant'}</b></div>`);
  if (t === 'BUY' || t === 'SELL') lines.push(`<div><span>Frais</span><b>${eur(v.fee || 0)}</b></div>`);
  if (held) lines.push(`<div><span>Détenu sur ce compte</span><b>${num(held.qty, 4)} · PRU ${eur(held.cost / held.qty)}</b></div>`);
  if (t === 'BUY' && v.qty && net) { const q2 = (held ? held.qty : 0) + v.qty; lines.push(`<div><span>Après l'achat</span><b>${num(q2, 4)} titre${q2 > 1 ? 's' : ''}</b></div>`); }
  if (t === 'SELL' && held && v.qty && net){ const pv = net - held.cost * Math.min(1, v.qty / held.qty); lines.push(`<div><span>Plus-value réalisée</span><b class="${cls(pv)}">${sEur(pv)}</b></div>`); }
  const ratio = D.config.wolfRatio || 0.7;
  const mirror = (ui.acc === 'pea' || ui.acc === 'cto') && (t === 'BUY' || t === 'SELL') && !f.editId;
  let mirrorTxt = '';
  if (mirror && v.qty){
    const wolfHeld = (E.replay(D.accounts.wolf.ops).pos[f.symbol] || {}).qty || 0;
    const q = t === 'SELL' ? (held && v.qty >= held.qty - 1e-9 ? wolfHeld : Math.min(wolfHeld, v.qty * ratio)) : v.qty * ratio;
    mirrorTxt = t === 'SELL' && !wolfHeld ? 'pas de position sur le Wolf : rien à reproduire' : (t === 'BUY' ? 'achat de ' : 'vente de ') + num(q, 4) + ' titre(s) ≈ ' + eur(net ? net * (q / v.qty) : null);
  }
  return `<div class="mp-recap-card">
    ${f.symbol ? `<div class="mp-recap-sym">${logoHtml(f.symbol, 40)}<div><b>${esc(f.symName || symName(f.symbol))}</b><small>${esc(f.symbol)}</small></div></div>` : ''}
    <small>${t === 'BUY' ? 'Débité du compte' : t === 'SELL' ? 'Crédité sur le compte' : t === 'DIV' ? 'Dividende reçu' : t === 'INIT' ? 'Valeur de départ' : t === 'ATTRIB' ? 'Actions gratuites' : 'Mouvement de liquidités'}</small>
    <div class="mp-recap-amt ${t === 'INIT' || t === 'ATTRIB' ? '' : sign > 0 ? 'pos' : 'neg'}">${t === 'ATTRIB' ? '+' + num(v.qty || 0, 4) + ' titres' : net == null ? '—' : (t === 'INIT' ? '' : sign > 0 ? '+' : '−') + eur(net)}</div>
    <div class="mp-recap-lines">${lines.join('')}</div>
    ${stale ? `<div class="mp-stale-amt">⚠ Le montant <b>${eur(stale.kept)}</b> vient de l'ancienne opération : il ne correspond plus à la quantité × le cours (<b>${eur(stale.auto)}</b>).<button class="refresh-btn" type="button" data-mp-amtauto>Utiliser ${eur(stale.auto)}</button></div>` : ''}
    ${mirror ? `<label class="mp-mirror"><input type="checkbox" data-f="mirror" ${f.mirror !== false ? 'checked' : ''}><span><b>🐺 Reproduire sur le Wolf Portfolio</b><small>× ${String(ratio).replace('.', ',')} : ${esc(mirrorTxt || 'saisis une quantité')}</small></span></label>` : ''}
  </div>`;
}
/* ---------- 📐 TAILLE DE POSITION SELON LE STOP (fenêtre d'achat) ----------
   Moteur : window.RISK_ENGINE (js/taille-position.js). Risque accepté et plafond retenus par compte dans le fichier
   (D.sizing.quick[compte]) ; le stop saisi est gardé sur l'achat (op.stop). Le plafond tient compte de ce qui est déjà
   investi sur la ligne dans ce compte. */
function sizingPrefs(acc){
  const q = (D.sizing && D.sizing.quick && D.sizing.quick[acc]) || {};
  // 2026-12-20 : 100 € par défaut (avant 50 €). Un « 50 » enregistré sans marque v:2 est l'ancien défaut -> 100 ; un 50 saisi
  // exprès après ce changement porte v:2 et est gardé tel quel.
  const risk = q.risk == null ? '100' : (q.v !== 2 && String(q.risk) === '50' ? '100' : q.risk);
  return { risk, cap: q.cap != null ? q.cap : '' };
}
function sizingBlockHtml(){
  const f = ui.modal, pr = sizingPrefs(ui.acc);
  if (f.szRisk == null) f.szRisk = pr.risk;
  if (f.szCap == null) f.szCap = pr.cap;
  if (!f.szType) f.szType = 'price';
  const open = f.szOpen !== false && !!window.RISK_ENGINE;
  return `<div class="mp-f-full mp-sz ${open ? 'open' : ''}">
    <button class="mp-sz-head" data-mp-sztoggle type="button"><span>📐 Taille de position selon le stop</span><small>${open ? 'masquer' : 'calculer la quantité'}</small></button>
    ${open ? `<div class="mp-sz-grid">
      <div><label>Stop</label><div class="mp-sz-stop"><select data-f="szType"><option value="price" ${f.szType !== 'pct' ? 'selected' : ''}>Prix</option><option value="pct" ${f.szType === 'pct' ? 'selected' : ''}>% sous</option></select><input inputmode="decimal" data-f="szStop" value="${esc(f.szStop || '')}" placeholder="${f.szType === 'pct' ? 'ex. 8' : 'prix du stop'}"></div></div>
      <div><label>Perte acceptée (€)</label><input inputmode="decimal" data-f="szRisk" value="${esc(f.szRisk)}"></div>
      <div><label>Plafond de la ligne (€)</label><input inputmode="decimal" data-f="szCap" value="${esc(f.szCap)}" placeholder="sans plafond"></div>
    </div><div class="mp-sz-res" id="mpSz">${sizingResultHtml()}</div>` : ''}
  </div>`;
}
function sizingCalc(){
  const f = ui.modal, R = window.RISK_ENGINE; if (!R || !f) return null;
  const v = formValues();
  const risk = parseNum(f.szRisk), cap = parseNum(f.szCap);
  if (!v.px || !(parseNum(f.szStop) > 0)) return { wait: true };
  if (!(risk > 0)) return { wait: true, msg: 'Indique la perte acceptée.' };
  if (!v.fx) return { wait: true, msg: 'Indique le taux de change.' };
  const held = f.symbol ? heldPositions()[f.symbol] : null;
  const already = held ? held.cost : 0;
  const pos = { ccy: f.ccy === 'EUR' ? 'EUR' : f.ccy || 'EUR', refCcy: 'EUR', fx: f.ccy === 'EUR' ? 1 : 1 / v.fx, lot: 'whole', entries: [] };
  const st = { riskMode: 'eur', riskEur: risk, cap: cap > 0 ? cap : '', feeFixed: v.fee || 0, feePct: 0, slipPct: 0, gapPct: 10, sizeOn: 'inv' };
  const capLeft = cap > 0 ? cap - already : null;
  const sz = R.sizeNewEntry(pos, st, { price: v.px, invType: f.szType === 'pct' ? 'pct' : 'price', invValue: f.szStop }, risk, capLeft);
  return Object.assign(sz, { already, cap: cap > 0 ? cap : null, risk });
}
function sizingResultHtml(){
  const r = sizingCalc(), f = ui.modal;
  if (!r) return '<span class="mp-hint">Calculateur indisponible (js/taille-position.js).</span>';
  if (r.wait) return `<span class="mp-hint">${esc(r.msg || 'Saisis le cours d\'achat et le stop : la quantité se calcule toute seule.')}</span>`;
  if (!r.ok) return `<span class="mp-err">${esc(r.errs.join(' · '))}</span>`;
  const ccy = f.ccy || 'EUR';
  const stopTxt = `stop ${num(r.inv, 4)} ${esc(ccy)} (−${num(r.distPct, 1)} %)`;
  if (r.code === 'cap') return `<span class="mp-err">Plafond atteint : ${eur(r.already)} déjà investis sur cette ligne.</span>`;
  if (r.code === 'unlimited') return `<span class="mp-hint">Le stop est au-dessus du cours : le risque ne limite pas la taille. Fixe un plafond.</span>`;
  if (r.code !== 'ok') return `<span class="mp-err">${r.code === 'fees' ? 'Les frais dépassent la perte acceptée.' : 'Moins d\'une action possible avec ce stop.'}</span>`;
  const same = parseNum(f.qty) === r.qty;
  return `<div class="mp-sz-out"><div><b class="mp-sz-q">${num(r.qty, 0)} action${r.qty > 1 ? 's' : ''}</b> <span>≈ ${eur(r.amount)}</span><br>
      <small>${stopTxt} · perte au stop <b class="neg">${eur(r.loss)}</b> · avec un gap de 10 % : ${eur(r.lossGap)}${r.already ? ' · déjà investi ' + eur(r.already) : ''}</small>
      ${r.capped ? `<small class="mp-sz-cap">🧢 Plafond appliqué : le risque permettait ${num(r.qRisk, 0)} actions.</small>` : ''}</div>
    <button class="refresh-btn" type="button" data-mp-szuse ${same ? 'disabled' : ''}>${same ? '✔ Quantité utilisée' : 'Utiliser ' + num(r.qty, 0)}</button></div>`;
}
function refreshModalBits(){
  const f = ui.modal; if (!f) return;
  const szBox = document.getElementById('mpSz'); if (szBox){ szBox.innerHTML = sizingResultHtml(); wireSizingUse(); }
  const v = formValues();
  f.autoAmount = v.auto != null ? String(Math.abs(+v.auto.toFixed(2))).replace('.', ',') : '';
  const a = document.querySelector('#mpModal [data-f="amount"]'); if (a) a.placeholder = f.autoAmount;
  const r = document.getElementById('mpRecap'); if (r){ r.innerHTML = recapHtml(); const m = r.querySelector('[data-f="mirror"]'); if (m) m.addEventListener('change', () => { f.mirror = m.checked; }); wireAmtAuto(); }
}
function wireAmtAuto(){
  const b = document.querySelector('#mpRecap [data-mp-amtauto]'); if (!b) return;
  b.addEventListener('click', () => { const f = ui.modal; f.amount = ''; f.amountPrefill = null; f.staleOk = null; render(); });
}
function buildOp(){
  const f = ui.modal, v = formValues();
  const o = { id: newId(ui.acc), date: f.date, type: f.type, createdAt: new Date().toISOString() };
  if (f.note) o.note = f.note.trim();
  if (['BUY', 'SELL', 'DIV', 'ATTRIB', 'INIT'].includes(f.type)){
    if (!f.symbol) throw new Error('Choisis le titre.');
    o.symbol = f.symbol;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date || '')) throw new Error('Date invalide.');
  if (f.type === 'BUY' || f.type === 'SELL'){
    if (!v.qty || !v.px) throw new Error('Quantité et cours obligatoires.');
    if (!v.fx) throw new Error('Taux de change obligatoire pour une devise autre que l\'euro.');
    Object.assign(o, { qty: v.qty, px: v.px, ccy: f.ccy || 'EUR', fx: +v.fx.toFixed(8), fee: v.fee });
    const net = v.amount != null ? Math.abs(v.amount) : Math.abs(v.auto);
    o.eur = +(f.type === 'BUY' ? -net : net).toFixed(2);
    if (f.type === 'BUY' && f.szOpen !== false && parseNum(f.szStop) > 0){ const sz = sizingCalc(); if (sz && sz.inv > 0) o.stop = +sz.inv.toFixed(4); }   // stop prévu, en devise de cotation
  } else if (f.type === 'INIT'){
    if (!v.qty) throw new Error('Quantité obligatoire.');
    o.qty = v.qty; if (v.px){ o.px = v.px; o.ccy = f.ccy || 'EUR'; }
    o.eur = +(v.amount != null ? v.amount : (v.auto || 0)).toFixed(2);
    if (parseNum(f.pru) != null) o.pruEur = parseNum(f.pru);
  } else if (f.type === 'ATTRIB'){
    if (!v.qty) throw new Error('Quantité obligatoire.'); o.qty = v.qty; o.eur = 0;
  } else {
    const a = v.amount != null ? Math.abs(v.amount) : v.auto != null ? Math.abs(v.auto) : null;
    if (!a) throw new Error('Montant obligatoire.');
    const dev = f.type === 'DIV' && f.ccy && f.ccy !== 'EUR';
    if (dev && f.fxWait) throw new Error('Le taux de change est en cours de lecture.');
    if (dev && !(v.fx > 0)) throw new Error('Taux de change obligatoire pour un dividende en ' + f.ccy + '.');
    o.eur = +(f.type === 'DEPOT' || f.type === 'DIV' ? a * (dev ? v.fx : 1) : -a).toFixed(2);
    if (dev) Object.assign(o, { ccy: f.ccy, fx: +v.fx.toFixed(8), montantDevise: a });   // eur reste la seule valeur utilisée par les calculs
    if (f.type === 'DIV' && parseNum(f.dps) != null) o.dps = parseNum(f.dps);
  }
  return o;
}
async function submit(){
  const f = ui.modal;
  let op;
  try { op = buildOp(); } catch(e){ f.error = e.message; render(); return; }
  const stale = staleAmount(), sk = stale ? f.qty + '|' + f.px + '|' + f.fx + '|' + f.fee : null;
  if (stale && f.staleOk !== sk){   // 1er clic : on prévient ; un 2e clic garde le montant voulu
    f.staleOk = sk;
    f.error = 'Le montant (' + eur(stale.kept) + ') ne suit pas la quantité : clique « Utiliser ' + eur(stale.auto) + ' » ou enregistre encore une fois pour le garder.';
    render(); return;
  }
  if (f.editId) return submitEdit(f, op);
  const acc = ui.acc, ops = D.accounts[acc].ops;
  const chk = E.validate(ops.concat([op]));
  if (!chk.ok){ f.error = chk.errors[0]; render(); return; }
  const added = [[acc, op]];
  if ((acc === 'pea' || acc === 'cto') && (op.type === 'BUY' || op.type === 'SELL') && f.mirror !== false){
    const heldBefore = (E.replay(ops, op.date).pos[op.symbol] || {}).qty;
    const m = E.mirrorOp(Object.assign({}, op, { _acc: acc }), D.config.wolfRatio || 0.7, D.accounts.wolf.ops, heldBefore);
    if (m){ delete m._acc; m.id = newId('wolf'); if (E.validate(D.accounts.wolf.ops.concat([m])).ok) added.push(['wolf', m]); }
  }
  if (op.type === 'BUY' && f.szRisk != null){   // risque accepté et plafond retenus pour ce compte
    D.sizing = D.sizing || {}; D.sizing.quick = D.sizing.quick || {};
    D.sizing.quick[acc] = { risk: String(f.szRisk || ''), cap: String(f.szCap || ''), v: 2 };
  }
  const newSym = op.symbol && !D.symbols[op.symbol];
  if (newSym) D.symbols[op.symbol] = Object.assign({ nom: f.symName || op.symbol, ccy: f.ccyQuote || f.ccy || 'EUR' }, f.logoid ? { logoid: f.logoid } : {});
  added.forEach(([k, o]) => D.accounts[k].ops.push(o));
  ui.saving = true; render();
  try {
    await save();
    ui.msg = { text: '✔ ' + TYPE_LABEL[op.type] + (op.symbol ? ' ' + symName(op.symbol) : '') + ' enregistré' + (added.length > 1 ? ' — reproduit sur le Wolf Portfolio (' + num(added[1][1].qty, 4) + ' titre(s))' : '') + '.' };
    ui.modal = null;
    if (op.symbol && !S[op.symbol]) loadHistory();
  } catch(e){
    added.forEach(([k, o]) => { const a = D.accounts[k].ops; const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); });
    if (newSym) delete D.symbols[op.symbol];
    f.error = e.message;
  }
  ui.saving = false; render();
}
// Enregistre une opération modifiée (même identifiant). Sa copie sur le Wolf Portfolio, s'il y en a une, suit : même date,
// même cours, même change, quantité × le même rapport qu'avant.
async function submitEdit(f, op){
  const acc = ui.acc, ops = D.accounts[acc].ops, i = ops.findIndex(o => o.id === f.editId); if (i < 0) return;
  const old = ops[i];
  op.id = old.id; op.createdAt = old.createdAt || op.createdAt; op.editedAt = new Date().toISOString();
  if (old.linkedTo) op.linkedTo = old.linkedTo;
  const next = ops.slice(); next[i] = op;
  const chk = E.validate(next); if (!chk.ok){ f.error = chk.errors[0]; render(); return; }
  const backup = { [acc]: ops.slice(), wolf: D.accounts.wolf.ops.slice() };
  D.accounts[acc].ops = next;
  let copies = 0;
  if (acc !== 'wolf' && (op.type === 'BUY' || op.type === 'SELL')){
    D.accounts.wolf.ops = D.accounts.wolf.ops.map(w => {
      if (w.linkedTo !== op.id) return w;
      const k = old.qty ? w.qty / old.qty : (D.config.wolfRatio || 0.7), qty = +(op.qty * k).toFixed(4), fee = +((op.fee || 0) * k).toFixed(2);
      copies++;
      return Object.assign({}, w, { date: op.date, px: op.px, ccy: op.ccy, fx: op.fx, qty, fee, eur: +E.netAmount(op.type, qty, op.px, op.fx, fee).toFixed(2), editedAt: op.editedAt });
    });
    if (!E.validate(D.accounts.wolf.ops).ok){ D.accounts.wolf.ops = backup.wolf; copies = 0; }
  }
  ui.saving = true; render();
  try { await save(); ui.msg = { text: '✔ Opération modifiée' + (copies ? ' (et sa copie sur le Wolf Portfolio)' : '') + '.' }; ui.modal = null; if (op.symbol && !S[op.symbol]) loadHistory(); }
  catch(e){ D.accounts[acc].ops = backup[acc]; D.accounts.wolf.ops = backup.wolf; f.error = e.message; }
  ui.saving = false; render();
}
async function del(id){
  if (ui.delConfirm !== id){ ui.delConfirm = id; render(); return; }
  const acc = accOfOp(id);
  // L'opération copiée sur le Wolf Portfolio (linkedTo) part avec l'opération perso qui l'a créée.
  const targets = [[acc, id]].concat(acc !== 'wolf' ? D.accounts.wolf.ops.filter(o => o.linkedTo === id).map(o => ['wolf', o.id]) : []);
  for (const k of new Set(targets.map(t => t[0]))){
    const ids = targets.filter(t => t[0] === k).map(t => t[1]);
    const chk = E.validate(D.accounts[k].ops.filter(o => !ids.includes(o.id)));
    if (!chk.ok){ ui.msg = { err: true, text: 'Suppression impossible : ' + chk.errors[0] }; ui.delConfirm = null; render(); return; }
  }
  const backup = {}, trashBefore = (D.trash || []).slice();
  targets.forEach(([k]) => { backup[k] = D.accounts[k].ops.slice(); });
  // CORBEILLE : une opération supprimée n'est jamais perdue, elle part dans D.trash (dans le même fichier) et se restaure
  // d'un clic (« ↶ Annuler » juste après, ou plus tard depuis la corbeille sous le journal).
  const deletedAt = new Date().toISOString(), group = 'g-' + Date.now().toString(36);
  D.trash = trashBefore.concat(targets.map(([k, x]) => ({ acc: k, op: D.accounts[k].ops.find(o => o.id === x), deletedAt, group })));
  targets.forEach(([k, x]) => { D.accounts[k].ops = D.accounts[k].ops.filter(o => o.id !== x); });
  try { await save(targets.map(t => t[1])); ui.msg = { text: 'Opération supprimée' + (targets.length > 1 ? ' (et sa copie sur le Wolf Portfolio)' : '') + ' — elle est dans la corbeille.', undo: group }; }
  catch(e){ Object.keys(backup).forEach(k => { D.accounts[k].ops = backup[k]; }); D.trash = trashBefore; ui.msg = { err: true, text: e.message }; }
  ui.delConfirm = null; render();
}
// Restaure un groupe d'opérations supprimées ensemble (une opération perso + sa copie Wolf) depuis la corbeille.
async function restore(group){
  const items = (D.trash || []).filter(t => t.group === group);
  if (!items.length) return;
  for (const k of new Set(items.map(t => t.acc))){
    const chk = E.validate(D.accounts[k].ops.concat(items.filter(t => t.acc === k).map(t => t.op)));
    if (!chk.ok){ ui.msg = { err: true, text: 'Restauration impossible : ' + chk.errors[0] }; render(); return; }
  }
  const backup = {}, trashBefore = D.trash.slice();
  items.forEach(t => { backup[t.acc] = backup[t.acc] || D.accounts[t.acc].ops.slice(); });
  items.forEach(t => { if (!D.accounts[t.acc].ops.some(o => o.id === t.op.id)) D.accounts[t.acc].ops.push(t.op); });
  D.trash = D.trash.filter(t => t.group !== group);
  try { await save(); ui.msg = { text: '↶ Opération restaurée' + (items.length > 1 ? ' (avec sa copie sur le Wolf Portfolio)' : '') + '.' }; }
  catch(e){ Object.keys(backup).forEach(k => { D.accounts[k].ops = backup[k]; }); D.trash = trashBefore; ui.msg = { err: true, text: e.message }; }
  render();
}
async function searchSymbols(q){
  const f = ui.modal; if (!f) return;
  f.searching = true;
  try {
    const r = await fetch('/api/tv/search?all=1&q=' + encodeURIComponent(q)); const j = await r.json();
    if (ui.modal === f && f.q === q){ f.sugg = j.ok ? j.results : []; }
  } catch(e){ f.sugg = []; }
  f.searching = false;
  const box = document.getElementById('mpSugg'); if (box && ui.modal === f){ box.innerHTML = suggHtml(); wireSugg(); }
}
function wireSugg(){
  document.querySelectorAll('#mpModal [data-mp-sugg]').forEach(b => b.addEventListener('click', () => {
    const f = ui.modal, sym = b.dataset.mpSugg;
    f.symbol = sym; f.symName = b.dataset.name; f.logoid = b.dataset.logo || null;
    f.ccyQuote = (D.symbols[sym] && D.symbols[sym].ccy) || String(b.dataset.ccy || 'EUR').toUpperCase();
    f.ccy = f.ccyQuote; f.fx = fxDefault(f.ccy, f.date); f.q = '';
    render();
    const q = document.querySelector('#mpModal [data-f="qty"]'); if (q) q.focus();
  }));
}
function wireSizingUse(){
  const b = document.querySelector('#mpModal [data-mp-szuse]'); if (!b) return;
  b.addEventListener('click', () => {
    const r = sizingCalc(), f = ui.modal; if (!r || r.code !== 'ok') return;
    f.qty = String(r.qty); render();
    const q = document.querySelector('#mpModal [data-f="qty"]'); if (q) q.focus();
  });
}
function wireModal(){
  const m = document.getElementById('mpModal'), f = ui.modal;
  document.getElementById('mpModalBg').addEventListener('mousedown', e => { if (e.target.id === 'mpModalBg'){ ui.modal = null; render(); } });
  m.querySelectorAll('[data-mp-close]').forEach(b => b.addEventListener('click', () => { ui.modal = null; render(); }));
  m.querySelectorAll('[data-mp-type]').forEach(b => b.addEventListener('click', () => { f.type = b.dataset.mpType; f.error = null; if (['DEPOT', 'RETRAIT', 'FRAIS'].includes(f.type)) f.symbol = null; if (f.type === 'DIV'){ if (f.ccy === 'GBX') f.ccy = 'GBP'; majFxDiv(); } else { f.fxWait = false; if (f.ccy && f.ccy !== 'EUR' && !f.fx) f.fx = fxDefault(f.ccy, f.date); render(); } }));
  m.querySelectorAll('[data-mp-pick]').forEach(b => b.addEventListener('click', () => { f.symbol = b.dataset.mpPick; f.ccy = symCcy(f.symbol) === 'GBX' ? 'GBX' : symCcy(f.symbol); if (f.type === 'DIV'){ if (f.ccy === 'GBX') f.ccy = 'GBP'; majFxDiv(); return; } f.fx = fxDefault(f.ccy, f.date); render(); }));
  const un = m.querySelector('[data-mp-unpick]'); if (un) un.addEventListener('click', () => { f.symbol = null; f.symName = null; render(); setTimeout(() => { const s = m.ownerDocument.querySelector('#mpModal [data-f="symbol-search"]'); if (s) s.focus(); }, 20); });
  const sa = m.querySelector('[data-mp-sellall]'); if (sa) sa.addEventListener('click', () => { f.qty = String(heldPositions()[f.symbol].qty).replace('.', ','); render(); });
  m.querySelector('[data-mp-submit]').addEventListener('click', submit);
  const szt = m.querySelector('[data-mp-sztoggle]'); if (szt) szt.addEventListener('click', () => { f.szOpen = !m.querySelector('.mp-sz.open'); render(); });
  wireSizingUse(); wireAmtAuto();
  wireSugg();
  m.querySelectorAll('[data-f]').forEach(el => {
    const k = el.dataset.f;
    const ev = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      f[k] = el.type === 'checkbox' ? el.checked : el.value; f.error = null;
      if (k === 'symbol-search'){
        f.q = el.value; const box = document.getElementById('mpSugg'); if (box){ box.innerHTML = suggHtml(); wireSugg(); }
        clearTimeout(searchTimer); if (el.value.trim().length >= 2) searchTimer = setTimeout(() => searchSymbols(el.value.trim()), 280);
        return;
      }
      if (f.type === 'DIV' && (k === 'ccy' || k === 'date')){ majFxDiv(); return; }
      if (f.type === 'DIV' && k === 'fx'){ f.fxManuel = true; f.fxErr = null; f.fxDate = null; const nt = document.getElementById('mpFxNote'); if (nt) nt.innerHTML = fxNoteHtml(); }
      if (k === 'ccy'){ f.fx = fxDefault(f.ccy, f.date); render(); return; }
      refreshModalBits();
    });
    if (el.tagName === 'INPUT') el.addEventListener('keydown', e => { if (e.key === 'Enter' && k !== 'symbol-search' && !k.startsWith('sz')) submit(); if (e.key === 'Escape'){ ui.modal = null; render(); } });
  });
  refreshModalBits();
}

/* Calculateur complet (fenêtre de js/taille-position.js). Ses positions et réglages sont rangés dans CE fichier
   (D.sizing.calc), avec les mêmes sauvegardes que les opérations. Verrouillé (code Perso absent) : rien n'est lu ni
   enregistré, et les lignes détenues du PEA / CTO ne sont pas proposées. */
function openSizing(){
  if (!window.TAILLE_UI) return;
  const acc = ['pea', 'cto', 'wolf'].includes(ui.acc) ? ui.acc : 'pea';
  const locked = isLockedAcc('pea');
  const today = E.isoToday();
  const fx = ccy => { const v = E.at(S['FX_IDC:EUR' + (ccy === 'GBX' ? 'GBP' : ccy)], today); return v || null; };
  const accs = ui.acc === 'wolf' ? ['wolf'] : locked ? ['wolf'] : ['pea', 'cto', 'wolf'];
  const held = [], lines = [];
  accs.forEach(k => {
    const pos = E.replay(D.accounts[k].ops).pos;
    Object.keys(pos).forEach(sym => {
      let ccy = symCcy(sym).toUpperCase(), div = 1;
      if (ccy === 'GBX'){ ccy = 'GBP'; div = 100; }
      const cur = E.at(S[sym], today), r = ccy === 'EUR' ? 1 : fx(ccy);
      const q = pos[sym].qty, pruEur = q > 0 ? pos[sym].cost / q : null;
      held.push({ nom: symName(sym) + ' · ' + D.accounts[k].label, ticker: sym, ccy, quoteCcy: symCcy(sym).toUpperCase(), div, logoid: (D.symbols[sym] || {}).logoid || '',
        qty: q, current: cur ? +(cur / div).toFixed(4) : null, pru: pruEur != null && r ? pruEur * r : null });
      // Synthèse du risque : une ligne par compte, prix de revient en €, cours en unités de cotation (pence pour GBX).
      if (q > 0) lines.push({ acc: k, accLabel: D.accounts[k].label, sym, nom: symName(sym), logoid: (D.symbols[sym] || {}).logoid || '',
        quoteCcy: symCcy(sym).toUpperCase(), qty: q, costEur: pos[sym].cost, cur: cur || null, fx: ccy === 'EUR' ? 1 : r });
    });
  });
  // Stop de chaque action : celui saisi dans la synthèse (D.sizing.stops), sinon le dernier stop prévu sur un achat (op.stop).
  const stops = {};
  accs.forEach(k => D.accounts[k].ops.forEach(o => { if (o.type === 'BUY' && o.stop > 0 && o.symbol) stops[o.symbol] = o.stop; }));
  Object.assign(stops, (D.sizing && D.sizing.stops) || {});
  // Titres déjà suivis : proposés tout de suite dans la recherche du calculateur (sans attendre TradingView).
  const known = Object.keys(D.symbols || {}).map(sym => ({ symbol: sym, name: symName(sym), currency: symCcy(sym), logoid: (D.symbols[sym] || {}).logoid || '' }));
  TAILLE_UI.open({
    fx, held, lines, stops, known,
    saveStops: locked || RO ? null : async (sym, v) => {
      D.sizing = D.sizing || {}; D.sizing.stops = D.sizing.stops || {};
      if (v > 0) D.sizing.stops[sym] = v; else D.sizing.stops[sym] = null;   // effacé = null (rien ne disparaît du fichier)
      await save();
    },
    store: locked || RO ? null : { get: () => D.sizing && D.sizing.calc, set: async st => { D.sizing = D.sizing || {}; D.sizing.calc = st; await save(); } },
    memoNote: locked ? '🔒 Verrouillé : rien n\'est enregistré (code Perso)' : null,
    onUse: r => {
      const target = acc === 'wolf' || !locked ? acc : 'wolf';
      // Action déjà suivie, ou choisie dans le calculateur (symbole TradingView « BOURSE:SYM ») : la fenêtre d'achat s'ouvre
      // préremplie (action, devise, quantité, prix, stop), RIEN n'est enregistré tant que l'utilisateur ne valide pas.
      const known = r.ticker && D.symbols[r.ticker] ? r.ticker : null, picked = !known && r.ticker && r.ticker.includes(':') ? r.ticker : null;
      const sym = known || picked, d = r.div || 1;
      const qc = known ? (symCcy(known) === 'GBX' ? 'GBX' : symCcy(known)) : String(r.quoteCcy || r.ccy || 'EUR').toUpperCase();
      ui.acc = target;
      ui.modal = { type: 'BUY', date: E.isoToday(), ccy: qc, mirror: true, sugg: [],
        symbol: sym, symName: known ? symName(known) : picked ? r.nom : null, qty: String(r.qty), px: String(+(r.price * d).toFixed(4)).replace('.', ','),
        szStop: String(+(r.stop * d).toFixed(4)).replace('.', ','), szType: 'price', q: sym ? '' : (r.nom && r.nom !== 'Nouvelle position' && r.nom !== 'Calcul rapide' ? r.nom : '') };
      if (picked){ ui.modal.logoid = r.logoid || null; ui.modal.ccyQuote = qc; }
      if (ui.modal.ccy !== 'EUR') ui.modal.fx = fxDefault(ui.modal.ccy, ui.modal.date);
      ui.msg = null; render();
    }
  });
}
function wire(){
  const page = document.getElementById(PAGE_ID);
  page.querySelectorAll('[data-mp-acc]').forEach(b => b.addEventListener('click', () => { ui.acc = b.dataset.mpAcc; ui.msg = null; ui.delConfirm = null; render(); }));
  page.querySelectorAll('[data-mp-period]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.mpPeriod;
    if (k === 'custom'){ ui.period = { k: 'custom', from: ui.period.from || E.addDays(E.isoToday(), -90), to: ui.period.to || E.isoToday(), pending: true }; render(); return; }
    ui.period = { k }; render();
  }));
  const ysel = page.querySelector('[data-mp-yearsel]'); if (ysel) ysel.addEventListener('change', () => { if (ysel.value){ ui.period = { k: 'y', year: +ysel.value }; render(); } });
  const ap = page.querySelector('[data-mp-applyrange]');
  if (ap) ap.addEventListener('click', () => {
    const f = page.querySelector('[data-mp-from]').value, t = page.querySelector('[data-mp-to]').value;
    if (f && t && f < t){ ui.period = { k: 'custom', from: f, to: t }; render(); }
  });
  page.querySelectorAll('[data-mp-add]').forEach(b => b.addEventListener('click', () => openModal(b.dataset.mpAdd)));
  const rf = page.querySelector('[data-mp-refresh]'); if (rf) rf.addEventListener('click', forceRefresh);
  const cfb = page.querySelector('[data-mp-coffre]'); if (cfb) cfb.addEventListener('click', openCoffre);
  const bib = page.querySelector('[data-mp-bilan]'); if (bib) bib.addEventListener('click', () => BILAN_ANNEE.ouvrir(ui.acc));
  const szb = page.querySelector('[data-mp-sizing]'); if (szb) szb.addEventListener('click', openSizing);
  const mx = page.querySelector('[data-mp-msgx]'); if (mx) mx.addEventListener('click', () => { ui.msg = null; render(); });
  const lk = page.querySelector('#mpLockBtn');
  if (lk && RO){   // téléphone : code 4242 puis déchiffrement avec la clé reçue par le lien du PC
    const go = async () => { const inp = page.querySelector('#mpLockInput'), v = inp.value.trim();
      if (!(typeof persoSimpleHash === 'function' && persoSimpleHash(v) === PERSO_LOCK_HASH)){ inp.value = ''; inp.placeholder = 'Code incorrect'; return inp.focus(); }
      lk.disabled = true; lk.textContent = '⏳ Ouverture…'; persoErr = null;
      try { await unlockRO(); } catch(e){ persoErr = e.message || 'copie illisible'; }
      render(); };
    lk.addEventListener('click', go); page.querySelector('#mpLockInput').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  } else if (lk){ const go = () => { const inp = page.querySelector('#mpLockInput'), v = inp.value.trim();
      if (typeof persoSimpleHash === 'function' && typeof PERSO_LOCK_HASH !== 'undefined' && persoSimpleHash(v) === PERSO_LOCK_HASH){
        try { persoUnlocked = true; } catch(e){}   // jamais mémorisé : reverrouillé à la prochaine ouverture
        if (typeof renderPersoLockUI === 'function') renderPersoLockUI();
        render();
      } else { inp.value = ''; inp.placeholder = 'Code incorrect'; } };
    lk.addEventListener('click', go); page.querySelector('#mpLockInput').addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); }
  const rl = page.querySelector('#mpRelockBtn');
  if (rl) rl.addEventListener('click', () => {
    try { persoUnlocked = false; localStorage.removeItem('wolfAnalysisPersoUnlocked'); } catch(e){}
    if (RO){ persoPlain = null; roAt = 0; ensureHistory().then(render); }   // téléphone : la copie déchiffrée est oubliée
    if (typeof renderPersoLockUI === 'function') renderPersoLockUI();
    render();
  });
  const mo = page.querySelector('[data-mp-more]'); if (mo) mo.addEventListener('click', () => { ui.more = !ui.more; render(); });
  const io = page.querySelector('#mpIncludeOpen'); if (io) io.addEventListener('change', () => { ui.includeOpen = io.checked; render(); });
  const all = page.querySelector('[data-mp-allops]'); if (all) all.addEventListener('click', () => { ui.showAllOps = !ui.showAllOps; render(); });
  page.querySelectorAll('[data-mp-del]').forEach(b => b.addEventListener('click', () => del(b.dataset.mpDel)));
  page.querySelectorAll('[data-mp-edit]').forEach(b => b.addEventListener('click', () => openEdit(b.dataset.mpEdit)));
  // 📤 : ouvre l'onglet Publications prérempli (Wolf Portfolio seulement)
  page.querySelectorAll('[data-mp-pub]').forEach(b => b.addEventListener('click', () => { if (window.WOLF_PUB) WOLF_PUB.open(b.dataset.pubType === 'DIV' ? 'div' : 'tx', { op: b.dataset.mpPub }); }));
  page.querySelectorAll('[data-mp-pubm]').forEach(b => b.addEventListener('click', () => { if (window.WOLF_PUB) WOLF_PUB.open('recap', { per: b.dataset.mpPubm }); }));
  page.querySelectorAll('[data-pt-view]').forEach(b => b.addEventListener('click', () => { ui.patriView = b.dataset.ptView; render(); }));
  page.querySelectorAll('[data-mp-scpi]').forEach(b => b.addEventListener('click', () => { ui.scpi = true; render(); }));
  page.querySelectorAll('[data-mp-epargne]').forEach(b => b.addEventListener('click', () => { ui.epargne = true; render(); }));
  page.querySelectorAll('[data-mp-zoom]').forEach(b => b.addEventListener('click', () => openZoom(b.dataset.mpZoom)));
  page.querySelectorAll('[data-mp-restore]').forEach(b => b.addEventListener('click', () => restore(b.dataset.mpRestore)));
}

// Préchargement (2026-11-15, demande de l'utilisateur : « mon portefeuille doit charger tout seul, le reste quand je le demande ») :
// fichier + cours de tous les titres lus en arrière-plan juste après le démarrage (preload, appelé par app.js), l'onglet s'ouvre
// alors tout de suite. Une seule lecture en vol : un clic pendant le préchargement attend la même demande au lieu d'en relancer une.
let loadP = null, histP = null, roAt = Date.now();
function ensureLoaded(){ if (!loadP) loadP = load().finally(() => { if (!D) loadP = null; }); return loadP; }
// Cours relus dès qu'ils ont plus de 10 minutes (2026-11-20 : avant, ils n'étaient lus qu'UNE fois par ouverture de la page ;
// un onglet resté ouvert ou un PC sorti de veille gardait les cours de l'avant-veille).
const HIST_MAX_AGE = 10 * 60 * 1000;
const histStale = () => !histAt || Date.now() - histAt.getTime() > HIST_MAX_AGE;
function ensureHistory(force){
  if (RO){   // téléphone : copie et cours relus à chaque retour sur l'appli
    if (Date.now() - roAt < 60000) return Promise.resolve();
    roAt = Date.now();
    return load().then(render);
  }
  if (!D) return Promise.resolve();
  if (histP && !force) return histP;
  if (!force && !histStale()) return Promise.resolve();
  const prev = histP || Promise.resolve();
  const p = prev.then(() => loadHistory(!!force)).finally(() => { if (histP === p) histP = null; });
  histP = p; return p;
}
// Bouton « Mettre à jour maintenant » : relit TOUS les cours sur TradingView, sans passer par le cache du serveur.
async function forceRefresh(){
  if (histLoading) return;
  await ensureHistory(true);
  const nErr = Object.keys(histErr).length;
  ui.msg = histErr._ ? { err: true, text: 'Mise à jour impossible : ' + histErr._ }
    : { text: 'Cours TradingView mis à jour à ' + histAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + (nErr ? ' · ' + nErr + ' cours manquant(s)' : '') };
  render();
}
async function preload(){ await ensureLoaded(); await ensureHistory(); }
async function onShow(){
  if (!D){ await ensureLoaded(); render(); if (D) ensureHistory(); }
  else { render(); ensureHistory(); }
}
const pageActive = () => { const pg = document.getElementById(PAGE_ID); return !!(pg && pg.classList.contains('active')); };
// Retour sur l'onglet du navigateur / sortie de veille : cours relus s'ils sont trop vieux.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D && (RO || histStale())) ensureHistory(); });
// Page ouverte longtemps : relecture toutes les 10 minutes (cache du serveur 30 min, donc sans surcharger TradingView).
setInterval(() => { if (document.visibilityState === 'visible' && pageActive() && D && histStale()) ensureHistory(); }, 60 * 1000);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-page="' + PAGE_ID + '"]');
  if (b) setTimeout(onShow, 0);
});
// Copie destinée au site public : UNIQUEMENT le Wolf Portfolio (opérations, titres et cours qu'il utilise). Les opérations du
// PEA et du CTO, la corbeille et les titres qui ne sont qu'en PEA / CTO ne quittent jamais le PC.
async function publicSnapshot(){
  if (RO) return null;
  await load(); if (!D) return null;
  await loadHistory();
  return buildPublic(D);
}
// Envoi automatique : le FICHIER est relu à part (un onglet resté ouvert peut être en retard), sans toucher à la page affichée.
async function publicSnapshotQuiet(){
  if (RO) return null;
  await ensureLoaded(); await ensureHistory(); if (!D) return null;
  const r = await fetch('/api/store/load?name=portefeuilles', { cache: 'no-store' }), j = await r.json();
  if (!j.ok || !j.data || !j.data.accounts) return null;
  const out = buildPublic(j.data), ops = out.D.accounts.wolf.ops;
  const missing = [...new Set(ops.map(o => o.symbol).filter(s => s && !rawHist[s]))];
  if (missing.length){   // titre acheté à l'instant : son historique n'est pas encore en mémoire
    const first = ops.map(o => o.date).sort()[0];
    const h = await (await fetch('/api/tv/history?symbols=' + encodeURIComponent(missing.join(',')) + '&from=' + E.addDays(first, -40), { cache: 'no-store' })).json();
    if (h.ok) Object.assign(out.hist, h.data);
  }
  if (!Object.keys(out.hist).length) throw new Error('cours TradingView indisponibles');
  return out;
}
// Copie PERSO pour le téléphone (2026-12-19) : tout le fichier sauf la corbeille, avec les cours de tous les titres. Elle est
// CHIFFRÉE par publier.js (WOLF_COFFRE.seal) avant de quitter le PC : jamais envoyée en clair.
// Fenêtre « 📱 Perso sur le téléphone » (PC) : clé aléatoire créée par l'appli (aucune phrase à retenir) et lien à ouvrir UNE
// fois sur le téléphone ; ensuite le code 4242 suffit sur le téléphone, même sans le PC.
function openCoffre(){
  const old = document.getElementById('mpCoffre'); if (old) old.remove();
  if (!persoOk()){ ui.msg = { err: true, text: 'Déverrouille d\'abord le PEA / CTO avec ton code.' }; return render(); }
  let k = window.WOLF_COFFRE && WOLF_COFFRE.pcKey(), fresh = false;
  if (!k){ k = WOLF_COFFRE.newKey(); fresh = true; window.dispatchEvent(new Event('wolf:saved')); }
  const link = WOLF_COFFRE.link(k);
  const mail = 'mailto:?subject=' + encodeURIComponent('Wolf Analysis - lien du téléphone') + '&body=' + encodeURIComponent('Ouvre ce lien une fois sur ton téléphone :\n\n' + link);
  const el = document.createElement('div'); el.className = 'mp-modal-bg'; el.id = 'mpCoffre';
  el.innerHTML = `<div class="mp-modal mp-coffre"><div class="mp-modal-head"><h3>📱 Mon perso sur le téléphone</h3><button class="mp-x" data-cf-x>✕</button></div>
    <p>${fresh ? '✔ Envoi activé.' : '✔ Envoi activé depuis le ' + new Date(k.at).toLocaleDateString('fr-FR') + '.'} Ton PEA, ton CTO, ton épargne et tes SCPI partent vers le téléphone, <b>chiffrés</b> avec une clé créée par l'appli : tu n'as rien à retenir.</p>
    <p><b>Une seule fois</b> : ouvre ce lien sur ton téléphone (envoie-le-toi par mail ou WhatsApp). Il donne la clé au téléphone. Ensuite, sur le téléphone, tu tapes juste <b>4242</b>, même quand le PC est éteint.</p>
    <input class="mp-cf-link" readonly value="${esc(link)}" data-cf-link>
    <div class="mp-modal-foot"><button class="mp-ghost" data-cf-off>Arrêter l'envoi</button><button class="mp-ghost" data-cf-new>Nouvelle clé</button><a class="mp-ghost" href="${esc(mail)}">✉ Par mail</a><button class="refresh-btn" data-cf-copy>📋 Copier le lien</button></div>
    <p class="mp-sub">Garde ce lien pour toi : il ouvre tes chiffres. « Nouvelle clé » rend l'ancien lien inutile (à faire si tu l'as envoyé à quelqu'un par erreur) ; il faudra ouvrir le nouveau sur le téléphone.</p></div>`;
  document.body.appendChild(el);
  const q = s2 => el.querySelector(s2), close = () => el.remove();
  q('[data-cf-x]').addEventListener('click', close); el.addEventListener('click', e => { if (e.target === el) close(); });
  q('[data-cf-link]').addEventListener('focus', e => e.target.select());
  q('[data-cf-copy]').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText(link); } catch(x){ q('[data-cf-link]').select(); document.execCommand('copy'); }
    e.target.textContent = '✔ Copié';
  });
  q('[data-cf-new]').addEventListener('click', () => { WOLF_COFFRE.newKey(); close(); window.dispatchEvent(new Event('wolf:saved')); openCoffre(); });
  q('[data-cf-off]').addEventListener('click', () => { WOLF_COFFRE.clearPc(); close(); ui.msg = { text: 'Envoi du perso arrêté : la copie en ligne est retirée au prochain envoi.' }; render(); window.dispatchEvent(new Event('wolf:saved')); });
  render();
}
async function persoSnapshotQuiet(){
  if (RO) return null;
  await ensureLoaded(); await ensureHistory(); if (!D) return null;
  const r = await fetch('/api/store/load?name=portefeuilles', { cache: 'no-store' }), j = await r.json();
  if (!j.ok || !j.data || !j.data.accounts) return null;
  const F = j.data, hist = {};
  const syms = new Set([F.config.cac || 'EURONEXT:PX1', F.config.spx || 'SP:SPX', 'FX_IDC:EURUSD']);
  ['pea', 'cto'].forEach(k => ((F.accounts[k] || {}).ops || []).forEach(o => { if (o.symbol) syms.add(o.symbol); }));
  [...syms].forEach(s => { const c = String((F.symbols[s] && F.symbols[s].ccy) || (S[s] && S[s].ccy) || 'EUR').toUpperCase(); if (c !== 'EUR' && !s.startsWith('FX_IDC:')) syms.add('FX_IDC:EUR' + (c === 'GBX' ? 'GBP' : c)); });
  [...syms].forEach(s => { if (rawHist[s]) hist[s] = rawHist[s]; });
  const symbols = {}; [...syms].forEach(s => { if (F.symbols[s]) symbols[s] = F.symbols[s]; });
  return { version: 1, at: new Date().toISOString(), hist,
    D: { config: F.config, symbols, accounts: { pea: F.accounts.pea || { label: 'PEA', ops: [] }, cto: F.accounts.cto || { label: 'CTO', ops: [] } }, epargne: F.epargne || null, scpi: F.scpi ? { items: F.scpi.items || [] } : null } };
}
function buildPublic(D){
  const symCcy = sym => (D.symbols[sym] && D.symbols[sym].ccy) || (S[sym] && S[sym].ccy) || 'EUR';
  const wolf = D.accounts.wolf || { label: 'Wolf Portfolio', ops: [] };
  const syms = new Set([D.config.cac || 'EURONEXT:PX1', D.config.spx || 'SP:SPX', 'FX_IDC:EURUSD']);
  wolf.ops.forEach(o => { if (o.symbol) syms.add(o.symbol); });
  [...syms].forEach(s => { const c = symCcy(s).toUpperCase(); if (c !== 'EUR' && !s.startsWith('FX_IDC:')) syms.add('FX_IDC:EUR' + (c === 'GBX' ? 'GBP' : c)); });
  const symbols = {}; wolf.ops.forEach(o => { if (o.symbol && D.symbols[o.symbol]) symbols[o.symbol] = D.symbols[o.symbol]; });
  const hist = {}; [...syms].forEach(s => { if (rawHist[s]) hist[s] = rawHist[s]; });
  const ops = wolf.ops.map(o => { const c = Object.assign({}, o); delete c.linkedTo; delete c.note; return c; });
  return { version: 1, at: new Date().toISOString(), hist,
    D: { version: 1, revision: 0, config: Object.assign({}, D.config, { wolfRatio: undefined }), symbols, accounts: { pea: { label: 'PEA', ops: [] }, cto: { label: 'CTO', ops: [] }, wolf: { label: wolf.label || 'Wolf Portfolio', ops, public: true } }, trash: [] } };
}
// Tournage (js/parcours-video.js, 2026-12-23) : la vraie page, réglée sur le Wolf Portfolio PUBLIC, sans les cartes du patrimoine, ni saisie, ni
// journal. MP_UI.video(true) avant de l'amener à l'écran, video(false) en partant : les réglages d'avant reviennent.
let avantVideo = null;
function video(on){
  if (on && !avantVideo){ avantVideo = Object.assign({}, ui); Object.assign(ui, { video: true, acc: 'wolf', period: { k: '1m' }, more: false, modal: null, epargne: false, scpi: false, msg: null }); }
  else if (!on && avantVideo){ closeZoom(); ui = Object.assign({}, avantVideo, { video: false }); avantVideo = null; }
}
window.MP_UI = { _indices: indices, _logo: logoUrl, _nom: symName, video, camembert, onShow, preload, render, publicSnapshot, publicSnapshotQuiet, persoSnapshotQuiet, isRO: () => RO, reload: async () => { await load(); await loadHistory(); }, ready: ensureLoaded, _state: () => ({ D, S, histErr, ui, histAt, histStaleAt, histLoading }) };
})();
