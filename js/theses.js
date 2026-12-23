/* ============================================================
   MES THÈSES (2026-12-22, voir docs/theses.md) : suivi de mes positions. Étape 1 = la liste et le formulaire.
   Départ = la FICHE THÈSE DU LOUP quand elle existe (store « fiches », jamais modifié ici) : conditions, « je me trompe si », verdict, prix de ce jour-là.
   Données : store « theses » (data/mes-portefeuilles/theses.json), à part des portefeuilles car les opérations du Wolf Portfolio sont publiées :
   { version, revision, items:{ id:{ id, sym, nom, raison, trompe, chiffres:[{k, limite}], etat:'ok'|'ab'|'ca', relue, fiche:{…copie du jour}, juste:{v, devise, at},
     journal:[{at, t, d, avant?}], invalides:[{id, at, q, ref, txt, note}], createdAt, updatedAt } }, trash:[] }. Une thèse par entreprise.
   raison = une raison par ligne. etat null et relue null = thèse remplie toute seule au rangement d'une fiche validée (generer_fiche.py), pas encore relue.
   RÈGLES : l'appli prévient, l'état est choisi à la main ; aucun prix juste écrit ni inventé ici ; chiffre absent = « manquant ».
   VIE PRIVÉE : seules les positions de COCKPIT.kit.heldAll() (Wolf Portfolio, plus PEA et CTO si déverrouillés). Rien n'est publié.
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit; if (!K || !window.BLOCS) return;
const { esc, isNum, nf, sg, px, logo, tvLogo } = K, PAGE = 'pageTheses', DAY = 864e5, RELIRE = 90, $ = id => document.getElementById(id);
const PC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), NB = '\u00a0';
const pct = v => sg(v, 1) + NB + '%', x1 = v => nf(v, 1) + 'x';
// Chiffres à surveiller. s : 1 = au moins, -1 = au plus. f : { v, n } (n = précision sur la période) ou null si TradingView ne le donne pas.
const CH = {
  ca: { l: 'Croissance des ventes', s: 1, u: '%', fmt: pct, f: q => isNum(q.total_revenue_yoy_growth_fq) ? { v: q.total_revenue_yoy_growth_fq, n: 'dernier trimestre' } : isNum(q.total_revenue_yoy_growth_ttm) ? { v: q.total_revenue_yoy_growth_ttm, n: '12 derniers mois' } : null },
  marge: { l: 'Marge opérationnelle', s: 1, u: '%', fmt: v => nf(v, 1) + NB + '%', f: q => isNum(q.operating_margin_ttm) ? { v: q.operating_margin_ttm, n: '12 derniers mois' } : null },
  dette: { l: 'Dette nette sur EBITDA', s: -1, u: 'x', fmt: x1, f: q => isNum(q.net_debt_fq) && q.ebitda_ttm > 0 ? { v: q.net_debt_fq / q.ebitda_ttm, n: 'dernier bilan' } : null },
  fcf: { l: 'Croissance du FCF', s: 1, u: '%', fmt: pct, f: q => isNum(q.free_cash_flow_yoy_growth_ttm) ? { v: q.free_cash_flow_yoy_growth_ttm, n: '12 derniers mois' } : null },
  div: { l: 'Croissance du dividende', s: 1, u: '%', fmt: pct, f: q => isNum(q.dps_common_stock_prim_issue_yoy_growth_fy) ? { v: q.dps_common_stock_prim_issue_yoy_growth_fy, n: 'dernier exercice' } : null },
  roic: { l: 'ROIC', s: 1, u: '%', fmt: v => nf(v, 1) + NB + '%', f: q => isNum(q.return_on_invested_capital_fq) ? { v: q.return_on_invested_capital_fq, n: 'dernier bilan' } : null } };
const COLS = ['description', 'type', 'typespecs', 'close', 'currency', 'logoid', 'total_revenue_yoy_growth_fq', 'total_revenue_yoy_growth_ttm', 'operating_margin_ttm', 'net_debt_fq', 'ebitda_ttm', 'free_cash_flow_yoy_growth_ttm',
  'dps_common_stock_prim_issue_yoy_growth_fy', 'return_on_invested_capital_fq', 'earnings_release_date', 'earnings_release_next_date'];
const ET = { ok: ['Intacte', 'vert'], re: ['À relire', 'gris'], ab: ['Abîmée', 'ambre'], ca: ['Cassée', 'rouge'], no: ['À écrire', 'corail'] };
let D = null, F = null, C = {}, at = 0, busy = false, err = null, qErr = null, fErr = null, ferr = null, saving = false, undo = null, chain = Promise.resolve();
const ui = { f: 'tout', edit: null, drafts: {}, inv: null, mod: null };   // mod : position dont le formulaire est ouvert (« Modifier »)
const iso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const ms = s => { const t = Date.parse(String(s).length === 10 ? s + 'T12:00:00' : s); return isFinite(t) ? t : 0; };
const jour = (s, y) => new Date(typeof s === 'number' ? s : ms(s)).toLocaleDateString('fr-FR', Object.assign({ day: 'numeric', month: 'long' }, y ? { year: 'numeric' } : {}));
const court = s => new Date(typeof s === 'number' ? s : ms(s)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const num = s => { const t = String(s == null ? '' : s).replace(/[\s\u00a0\u202f%x]/gi, '').replace('−', '-').replace(',', '.'); if (!t) return null; const n = Number(t); return isFinite(n) ? n : NaN; };

/* ---------- fichier ---------- */
async function lire(){
  const r = await fetch('/api/store/load?name=theses', { cache: 'no-store' }), j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(/inconnu/.test(j.error || '') ? 'serveur à relancer avec le raccourci « Wolf Analysis »' : j.error || 'réponse ' + r.status);
  D = j.data || { version: 1, revision: 0, items: {}, trash: [] }; D.items = D.items || {}; D.trash = D.trash || [];
}
// f modifie une COPIE : si le serveur refuse, l'affichage garde le dernier état réellement enregistré.
function ecrire(f, deleted){
  const p = chain.then(async () => {
    if (!D) throw new Error('thèses non lues');
    const N = JSON.parse(JSON.stringify(D)); f(N);
    const body = JSON.stringify(Object.assign(N, { version: 1, revision: (D.revision || 0) + 1, baseRevision: D.revision || 0, deleted: deleted || [], savedAt: new Date().toISOString() }));
    const r = await fetch('/api/store/save?name=theses', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body }), j = await r.json().catch(() => ({}));
    if (r.ok && j.ok){ N.revision = j.revision; D = N; return; }
    if (window.wolfRescue) window.wolfRescue('theses', body);
    if (r.status === 409){ await lire(); throw new Error('le fichier a changé dans un autre onglet. Il est relu : vérifie, puis enregistre encore'); }
    throw new Error(j.error || 'enregistrement refusé');
  });
  chain = p.catch(() => {}); return p;
}

/* ---------- lecture ---------- */
const etf = q => !!q && (Array.isArray(q.typespecs) ? q.typespecs : []).includes('etf');
// Même entreprise sous un autre symbole (Milan, Paris, New York) : retrouvée par sa fiche ou par son nom.
const these = (sym, nom, fi) => { const T = D ? Object.values(D.items) : [], n = norm(nom); return T.find(t => t.sym === sym) || (fi && T.find(t => t.fiche && t.fiche.id === fi.id)) || (n && T.find(t => norm(t.nom) === n)) || null; };
// Ce qu'une fiche apporte à la thèse. Un champ absent reste absent : rien n'est déduit.
const deFiche = f => ({ raison: ((f && f.raisons) || []).join('\n'), trompe: (f && f.trompe_si) || '', chiffres: ((f && f.surveille) || []).filter(c => CH[c.k] && isNum(c.limite)).slice(0, 3).map(c => ({ k: c.k, limite: c.limite })) });
const raisons = t => String(t.raison || '').split('\n').map(s => s.trim()).filter(Boolean);
const manque = t => [!raisons(t).length && 'mes raisons', !String(t.trompe || '').trim() && '« je me trompe si »', !(t.chiffres || []).length && 'les chiffres à surveiller'].filter(Boolean);
// Les éléments d'une thèse, un par un, avec celui qui ne tient plus (noté à la main)
function elements(t){
  const I = t.invalides || [], e = (q, ref, txt) => ({ q, ref, txt, inv: I.find(i => i.q === q && i.ref === ref) || null });
  return raisons(t).map(r => e('raison', r, r)).concat(String(t.trompe || '').trim() ? [e('trompe', t.trompe.trim(), t.trompe.trim())] : [], (t.chiffres || []).filter(c => CH[c.k]).map(c => e('chiffre', c.k, `${CH[c.k].l} : ${CH[c.k].s > 0 ? 'au moins' : 'au plus'} ${limTxt(c)}`)));
}
function fiche(sym, nom){ const n = norm(nom); return Object.values((F && F.items) || {}).filter(x => x.symbole === sym || (n && (norm(x.entreprise) === n || norm(x.nom_prix) === n))).sort((a, b) => String(b.date + b.createdAt).localeCompare(String(a.date + a.createdAt)))[0] || null; }
async function load(force){
  if (busy || (!force && at && Date.now() - at < 5 * 60000)) return;
  busy = true; err = qErr = fErr = null; draw();
  try {
    await Promise.all([MP_UI.ready(), lire(), FICHES_UI.load(force).then(x => { F = x; if (!x) fErr = FICHES_UI.err() || 'lecture impossible'; })]);
    if (!MP_UI._state().D) throw new Error('positions illisibles');
  } catch(e){ err = e.message; }
  if (!err){ draw();
    try { const S = syms(); await BLOCS._base(); await BLOCS._quotes(S, force); if (S.length) C = Object.assign({}, C, await K.scan(S, COLS)); } catch(e){ qErr = e.message; } }
  at = err || qErr || fErr ? 0 : Date.now(); busy = false; draw();
}
// Positions visibles ; déverrouillé : aussi les thèses de positions vendues.
function syms(){ const h = K.heldAll(); return [...new Set(h.concat(K.persoOpen() && D ? Object.values(D.items).map(t => t.sym) : []))]; }
function lignes(){
  const S = MP_UI._state().D, held = new Set(K.heldAll()), all = syms(), R = {}; try { if (UNIVERS_UI._state().D) BLOCS._rows(all).forEach(r => { R[r.sym] = r; }); } catch(e){ console.error('Mes thèses', e); }
  const eu = new Set(Object.values(S.accounts).flatMap(a => (a.ops || []).map(o => o.symbol)));
  const out = all.map(sym => {
    const r = R[sym] || {}, q = C[sym] || {}, s = S.symbols[sym] || {}, t0 = these(sym), nom = q.description && r.nom ? r.nom : UNIVERS_UI.short(s.nom || (t0 && t0.nom) || sym.split(':')[1]), fi = fiche(sym, nom) || fiche(sym, s.nom) || (t0 && t0.fiche && F && F.items[t0.fiche.id]) || null, t = t0 || these(sym, nom, fi) || these(sym, s.nom);
    const ch = ((t && t.chiffres) || []).filter(c => CH[c.k]).map(c => { const d = CH[c.k], a = d.f(q); return { k: c.k, d, a, limite: c.limite, ko: !!a && isNum(c.limite) && (d.s > 0 ? a.v < c.limite : a.v > c.limite) }; });
    const pub = q.earnings_release_date * 1000, rel = t ? ms(t.relue) : 0, vide = t ? manque(t) : [], why = !t ? null : !t.etat ? (vide.length ? 'À compléter : ' + vide.join(', ') : 'Remplie depuis ma fiche') : elements(t).some(e => e.inv && ms(e.inv.at) > rel) ? 'Un élément ne tient plus' : pub > rel && pub < Date.now() ? 'Nouveaux résultats' : fi && (!t.fiche || fi.id !== t.fiche.id) && !pareil(t, deFiche(fi)) ? (t.fiche ? 'Nouvelle fiche thèse' : 'Fiche thèse ajoutée') : Date.now() - rel > RELIRE * DAY ? 'Pas relue depuis 3 mois' : null;
    const nx = q.earnings_release_next_date * 1000;
    return { sym, nom, logo: r.logo || tvLogo(q.logoid || s.logoid), fam: r.fam, q, t, fi, ch, ko: ch.filter(c => c.ko), why, held: held.has(sym), eu: eu.has(sym), etf: etf(q), e: !t ? 'no' : !t.etat ? 're' : t.etat !== 'ok' ? t.etat : why ? 're' : 'ok', close: isNum(q.close) ? q.close : null, ccy: q.currency || s.ccy, juste: isNum(r.juste) ? r.juste : null, ecart: isNum(r.ecart) ? r.ecart : null, nx: nx > Date.now() - DAY / 2 ? nx : null };
  });
  const pris = new Set(out.filter(x => x.held && x.t).map(x => x.t.id));
  return out.filter(x => x.held || !x.t || !pris.has(x.t.id));   // déjà montrée avec la position, sous son autre symbole
}

/* ---------- liste ---------- */
function aFaire(L){   // 3 au plus, un de chaque sorte d'abord
  const G = [
    L.filter(x => x.t && x.t.etat === 'ok' && x.ko.length).map(x => ({ x, h: `${x.nom} a passé ${x.ko.length > 1 ? x.ko.length + ' de mes limites' : 'une de mes limites'}`, p: x.ko.map(c => `${c.d.l} : ${c.d.fmt(c.a.v)}. Je voulais ${c.d.s > 0 ? 'au moins' : 'au plus'} ${limTxt(c)}.`).join(' '), b: 'Revoir ma thèse' })),
    L.filter(x => x.nx && x.nx < Date.now() + 10 * DAY).sort((a, b) => a.nx - b.nx).map(x => ({ x, h: `${x.nom} publie le ${jour(x.nx)}`, p: x.t ? 'Je relis pourquoi je la détiens avant de voir les chiffres.' : 'J’écris ma thèse avant de voir les chiffres.', b: x.t ? 'Relire ma thèse' : 'Écrire ma thèse' })),
    L.filter(x => !x.t).sort((a, b) => !!b.fi - !!a.fi).map(x => ({ x, h: `${x.nom} n’a pas de thèse`, p: x.fi ? `Ma fiche thèse du ${jour(x.fi.date)} sert de départ.` : 'Je la détiens, mais je n’ai pas écrit pourquoi.', b: x.fi ? 'Partir de ma fiche' : 'Écrire ma thèse' })),
    L.filter(x => x.e === 're').map(x => ({ x, h: `${x.nom} est à relire`, p: x.why + '.', b: !x.t.etat && manque(x.t).length ? 'Compléter ma thèse' : 'Relire ma thèse' }))];
  const out = [], vu = new Set(), add = a => { if (a && out.length < 3 && !vu.has(a.x.sym)){ vu.add(a.x.sym); out.push(a); } };
  G.forEach(g => add(g.find(a => !vu.has(a.x.sym)))); G.flat().forEach(add); return out;
}
const limTxt = c => !isNum(c.limite) ? String(c.limite || 'à renseigner') : nf(c.limite, Number.isInteger(c.limite) ? 0 : 1) + (CH[c.k].u === '%' ? NB + '%' : 'x');
const tag = e => `<span class="ck-tag ${ET[e][1]}">${ET[e][0]}</span>`;
const msg = () => (undo ? `<p class="pn-undo" role="status">${esc(undo.t)} ${undo.f ? '<button type="button" class="ck-link" data-th="undo">↶ Annuler</button>' : ''}</p>` : '') + (ferr && !ui.edit ? `<p class="ck-note err" role="alert">${esc(ferr)}.</p>` : '');
function table(L){
  const miss = '<span class="dim">Manquant</span>', att = busy && !Object.keys(C).length ? '<span class="dim">…</span>' : miss;
  return `<div class="en-scroll"><table class="en-t th-t"><thead><tr>${['Position', 'Ma thèse', 'Cours', 'Mon prix juste', 'Écart', 'Relue le', 'Résultats'].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${L.map(x => `<tr><th scope="row"><div class="en-co">${logo(x.logo, x.nom, 40)}<div><button type="button" class="en-name" data-th="edit" data-sym="${esc(x.sym)}">${esc(x.nom)}</button><small>${esc(x.fam || '')}</small></div></div></th>
    <td>${tag(x.e)}${x.ko.length ? `<small class="th-ko">${x.ko.length} limite${x.ko.length > 1 ? 's' : ''} dépassée${x.ko.length > 1 ? 's' : ''}</small>` : x.e === 're' ? `<small class="dim">${x.why}</small>` : !x.t && x.fi ? '<small class="dim">Fiche prête</small>' : ''}</td><td class="nw">${x.close != null ? px(x.close, x.ccy) : att}</td>
    <td class="nw">${x.juste != null ? `<b class="or">${px(x.juste, x.ccy)}</b>` : x.close != null || !busy ? `<button type="button" class="ck-link" data-th="prix" data-sym="${esc(x.sym)}">À faire</button>` : att}</td><td class="nw">${x.ecart != null ? `<b class="${x.ecart < 0 ? 'pos' : 'neg'}">${sg(x.ecart * 100, 0)}${NB}%</b>` : ''}</td><td class="nw">${x.t && x.t.relue ? court(x.t.relue) : '<span class="dim">Jamais</span>'}</td><td class="nw">${x.nx ? court(x.nx) : att}</td></tr>`).join('')}</tbody></table></div>`;
}
function liste(){
  const A = lignes(), L = A.filter(x => x.held && !x.etf), V = A.filter(x => !x.held && x.t && x.eu), W = A.filter(x => !x.held && x.t && !x.eu), nE = A.filter(x => x.held && x.etf).length, rang = { ab: 0, ca: 0, no: 1, re: 2, ok: 3 }, T = aFaire(L);
  const n = e => L.filter(x => x.e === e).length, FI = [['tout', 'Toutes', L.length], ['no', 'À écrire', n('no')], ['ab', 'Abîmées', n('ab')], ['ca', 'Cassées', n('ca')], ['re', 'À relire', n('re')], ['ok', 'Intactes', n('ok')]].filter(x => x[2] || x[0] === 'tout' || x[0] === ui.f);
  const vis = L.filter(x => ui.f === 'tout' || x.e === ui.f).sort((a, b) => rang[a.e] - rang[b.e] || a.nom.localeCompare(b.nom, 'fr')), ops = new Set(((MP_UI._state().D.accounts.wolf || {}).ops || []).map(o => o.symbol)), corb = D.trash.filter(t => K.persoOpen() || ops.has(t.sym));
  return `<header class="pl-head"><div><h1>Mes thèses</h1><p class="dim">Pourquoi je détiens chaque action, et ce qui me ferait changer d’avis.</p></div></header>${msg()}
    ${qErr ? `<p class="ck-note err">Cours et chiffres indisponibles (${esc(qErr)}). <button type="button" class="ck-link" data-th="again">Réessayer</button></p>` : ''}${fErr ? `<p class="ck-note err">Fiches thèse illisibles (${esc(fErr)}). <button type="button" class="ck-link" data-th="again">Réessayer</button></p>` : ''}
    ${T.length ? `<section class="ck-card gold"><h2>À faire cette semaine</h2><div class="th-todo">${T.map(a => `<div><div class="th-h">${logo(a.x.logo, a.x.nom, 40)}<b>${esc(a.h)}</b></div><p>${esc(a.p)}</p><button type="button" class="pn-b" data-th="edit" data-sym="${esc(a.x.sym)}">${a.b}</button></div>`).join('')}</div></section>` : L.length && !busy ? '<section class="ck-card gold"><h2>Rien à faire cette semaine</h2><p style="margin:0">Toutes tes thèses sont écrites et à jour.</p></section>' : ''}
    <section class="ck-card">${L.length ? `<div class="ck-chips th-f" role="group" aria-label="Filtrer mes thèses">${FI.map(([k, l, c]) => `<button type="button" class="pn-b" data-th="f" data-k="${k}" aria-pressed="${ui.f === k}">${l} ${c}</button>`).join('')}</div>${vis.length ? table(vis) : '<p style="margin:0">Aucune thèse dans cette case.</p>'}` : '<p style="margin:0">Aucune action en portefeuille.</p>'}${nE ? `<p class="dim small">Les ETF ne sont pas listés : ${nE} dans mes positions.</p>` : ''}</section>
    ${W.length ? `<section class="ck-card"><h2>Pas encore en portefeuille</h2><p class="dim" style="margin:0 0 10px">Thèses remplies depuis mes fiches, prêtes pour le jour où j’achète.</p>${table(W)}</section>` : ''}
    ${V.length ? `<section class="ck-card"><h2>Positions vendues</h2><p class="dim" style="margin:0 0 10px">Leurs thèses restent ici.</p>${table(V)}</section>` : ''}
    ${corb.length ? `<details class="ck-card th-corb"><summary>Corbeille (${corb.length})</summary>${corb.map(t => `<div class="pn-i"><span><b>${esc(t.nom)}</b><small class="dim"> retirée le ${jour(t.retireLe)}</small></span><button type="button" class="pn-b" data-th="rest" data-id="${esc(t.id)}" data-le="${esc(t.retireLe)}">Restaurer</button></div>`).join('')}</details>` : ''}`;
}

/* ---------- formulaire ---------- */
const empreinte = b => JSON.stringify([b.raison, b.trompe, b.c, b.etat]);
function brouillon(x){
  if (!ui.drafts[x.sym]){ const t = x.t, d = t || deFiche(x.fi), l = {}; (d.chiffres || []).forEach(c => { l[c.k] = isNum(c.limite) ? String(c.limite).replace('.', ',') : ''; });
    ui.drafts[x.sym] = { raison: d.raison || '', trompe: d.trompe || '', c: l, etat: t ? t.etat : 'ok' };
    ui.drafts[x.sym].o = empreinte(ui.drafts[x.sym]); }
  return ui.drafts[x.sym];
}
// Fiche d'une position, maquette A (2026-12-23) : en-tête rempli tout seul, la thèse lue une seule fois, le reste replié.
const prixFiche = f => f && f.justes && isNum(f.justes.real) ? { l: f.prix_max ? `Prix max de ma fiche (${Number(f.prix_max).toLocaleString('fr-FR')}${NB}%/an)` : 'Prix juste de ma fiche', v: f.justes.real, ccy: f.devise } : null;
function tete(x){
  const t = x.t, pf = prixFiche(x.fi), dec = [t && t.decision, x.fi && x.fi.decision].find(d => d && d.mot) || null, att = busy ? '<span class="dim">…</span>' : '<span class="dim">Manquant</span>', k = (a, b) => `<div><small>${a}</small><b>${b}</b></div>`;
  return `<section class="ck-card th-tete"><div class="ck-co">${logo(x.logo, x.nom, 64)}<div><h1 class="bl-h1">${esc(x.nom)} ${tag(x.e)}</h1>${x.fam ? `<p class="dim" style="margin:2px 0 0">${esc(x.fam)}</p>` : ''}</div></div>
    <div class="th-kpis">${k('Cours', x.close != null ? px(x.close, x.ccy) : att)}${pf ? k(pf.l, `<span class="or">${px(pf.v, pf.ccy)}</span>`) : ''}${k('Mon prix juste', x.juste != null ? `<span class="or">${px(x.juste, x.ccy)}</span>${x.ecart != null ? ` <small class="${x.ecart < 0 ? 'pos' : 'neg'}">${sg(x.ecart * 100, 0)}${NB}%</small>` : ''}` : `<button type="button" class="ck-link" data-th="prix" data-sym="${esc(x.sym)}">À faire</button>`)}${k('Résultats', x.nx ? jour(x.nx) : att)}${k('Relue le', t && t.relue ? jour(t.relue, true) : 'Jamais')}</div>
    ${dec ? `<p class="th-dec"><b>${esc(dec.mot)}</b>${dec.texte ? ' · ' + esc(dec.texte) : ''}</p>` : ''}</section>`;
}
function carteFiche(x){   // repliée sous la thèse ; ouverte quand la thèse reste à écrire
  const f = x.fi; if (!f) return `<details class="ck-card th-more"><summary>Ma fiche thèse <small class="dim">pas encore faite</small></summary><p class="dim th-in" style="margin-bottom:0">Quand Claude en fera une, elle servira de point de départ ici.</p></details>`;
  const j = f.justes || {}, d = f.decision || {}, pf = prixFiche(f), l = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, m = v => isNum(v) ? px(v, f.devise) : 'Manquant';
  return `<details class="ck-card th-more"${x.t ? '' : ' open'}><summary>Ma fiche du ${jour(f.date, true)}${d.mot ? ` <small class="dim">${esc(d.mot)}</small>` : ''}</summary><div class="th-in">${d.mot ? `<p style="margin:0 0 10px"><b>${esc(d.mot)}.</b> ${esc(d.texte || '')}</p>` : ''}${(f.achete_si || []).length ? `<b>J’achète si</b><ul class="th-ul">${f.achete_si.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    <dl class="bl-mis">${l('Cours ce jour-là', m(f.cours))}${l(pf ? pf.l.replace('de ma fiche', 'ce jour-là') : 'Prix juste ce jour-là', m(j.real))}</dl>${!f.trompe_si ? '<p class="dim small">« J’achète si » et « Je me trompe si » se lisent dans le PDF de cette fiche.</p>' : ''}${f.pdf ? `<a class="ck-link" href="/api/atelier/media?f=${encodeURIComponent(f.pdf)}" target="_blank" rel="noopener">Ouvrir le PDF</a>` : ''}</div></details>`;
}
// Une fiche plus récente que la thèse : son texte est montré à côté, jamais recopié sans clic.
// Même texte que la thèse (thèse écrite avant la fiche, par exemple depuis le bandeau Décision) : rien de nouveau à montrer.
const pareil = (t, d) => raisons(t).join('\n') === raisons(d).join('\n') && norm(t.trompe) === norm(d.trompe) && (!d.chiffres.length || JSON.stringify((t.chiffres || []).map(c => [c.k, c.limite])) === JSON.stringify(d.chiffres.map(c => [c.k, c.limite])));
const nouvelle = x => { if (!x.t || !x.fi || (x.t.fiche && x.t.fiche.id === x.fi.id)) return null; const d = deFiche(x.fi); return (d.raison || d.trompe || d.chiffres.length) && !pareil(x.t, d) ? d : null; };
function carteNouvelle(x){
  const d = nouvelle(x); if (!d) return ''; const l = (h, c) => `<div><b>${h}</b>${c || '<p class="dim" style="margin:6px 0 14px">Absent de la fiche : mon texte actuel reste.</p>'}</div>`, ul = L => L.length ? `<ul class="th-ul">${L.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : '';
  return `<section class="ck-card gold"><h2>Ma fiche du ${jour(x.fi.date, true)} propose un nouveau texte</h2><p style="margin:0 0 14px">Ma thèse actuelle n’a pas été touchée.</p>${l('J’achète, ou je garde, parce que', ul(raisons(d)))}${l('Je me trompe si', ul(d.trompe ? [d.trompe] : []))}${l('Les chiffres que je surveille', ul(d.chiffres.map(c => `${CH[c.k].l} : ${CH[c.k].s > 0 ? 'au moins' : 'au plus'} ${limTxt(c)}`)))}
    <button type="button" class="pn-b" data-th="reprendre">Reprendre ce texte</button><p class="dim small">L’ancien texte est gardé dans le journal. Pour garder le tien, enregistre simplement ta thèse.</p></section>`;
}
// La thèse à lire : chaque élément une seule fois, avec « Ne tient plus » sur sa ligne.
function lecture(x){
  const t = x.t, L = elements(t), old = (t.invalides || []).filter(i => !L.some(e => e.inv === i)), G = [['raison', 'Je garde parce que'], ['trompe', 'Je me trompe si'], ['chiffre', 'Les chiffres que je surveille']];
  const ligne = (e, n) => { const ici = ui.inv && ui.inv.sym === x.sym && ui.inv.q === e.q && ui.inv.ref === e.ref, c = e.q === 'chiffre' ? x.ch.find(z => z.k === e.ref) : null;
    const auj = c ? `<small class="${c.ko ? 'th-ko' : 'dim'}">${c.a ? 'Aujourd’hui : ' + c.d.fmt(c.a.v) + ', ' + c.a.n : 'Manquant chez TradingView'}</small>` : '';
    return `<div class="pn-i th-el${e.inv ? ' non' : ''}"><div><span>${e.inv ? `<s>${esc(e.txt)}</s>` : esc(e.txt)}</span>${auj}${e.inv ? `<small class="th-ko">${e.q === 'trompe' ? 'Arrivé' : 'Ne tient plus'}, noté le ${jour(e.inv.at, true)} : ${esc(e.inv.note)}</small>` : ''}</div>
      ${e.inv ? `<button type="button" class="ck-link" data-th="tient" data-id="${esc(e.inv.id)}"${saving ? ' disabled' : ''}>${e.q === 'trompe' ? 'Finalement non' : 'Tient de nouveau'}</button>` : ici ? `<form class="th-inv" data-thinv><label>Que s’est-il passé ?<input name="invnote" value="${esc(ui.inv.note)}" maxlength="300" placeholder="Une phrase"></label><button type="submit" class="pn-b main"${saving ? ' disabled' : ''}>Noter</button><button type="button" class="pn-b" data-th="invx">Fermer</button></form>` : `<button type="button" class="ck-link th-nt" data-th="inv" data-n="${n}">${e.q === 'trompe' ? 'C’est arrivé' : 'Ne tient plus'}</button>`}</div>`; };
  return `<section class="ck-card th-lec"><h2>Ma thèse</h2>${undo && undo.bas ? msg() : ''}${ferr ? `<p class="ck-note err" role="alert">${esc(ferr)}.</p>` : ''}
    ${G.map(([q, h]) => { const I = L.map((e, n) => [e, n]).filter(p => p[0].q === q); return `<h3 class="th-lbl">${h}</h3>` + (I.length ? I.map(p => ligne(p[0], p[1])).join('') : `<p class="dim" style="margin:4px 0 0">${q === 'chiffre' ? 'Aucun pour l’instant.' : 'Rien d’écrit.'} <button type="button" class="ck-link" data-th="mod">${q === 'chiffre' ? 'En choisir' : 'Écrire'}</button></p>`); }).join('')}
    ${old.length ? `<p class="dim small">Avant, dans un ancien texte : ${old.map(i => `« ${esc(i.txt)} » (${jour(i.at, true)}, ${esc(i.note)})`).join(' ; ')}</p>` : ''}
    <div class="pn-et" role="group" aria-label="État de ma thèse"><b style="flex-basis:100%">Où en est ma thèse ? C’est moi qui choisis.</b>${['ok', 'ab', 'ca'].map(k => `<button type="button" class="th-${k}" data-th="etatv" data-k="${k}" aria-pressed="${t.etat === k}"${saving ? ' disabled' : ''}>${ET[k][0]}</button>`).join('')}</div>
    <div class="pn-act">${t.etat ? `<button type="button" class="pn-b main" data-th="relue"${saving ? ' disabled' : ''}>Relue, rien ne change</button>` : ''}<button type="button" class="pn-b" data-th="mod">Modifier</button></div></section>`;
}
function journal(x){
  const J = (x.t && x.t.journal) || []; if (!J.length) return '';
  return `<details class="ck-card th-more"><summary>Journal <small class="dim">${J.length}</small></summary><div class="th-in">${J.slice(0, 40).map(j => `<div class="pn-i"><span><small class="dim">${jour(j.at, true)}</small> ${esc(j.t)}${j.d ? ` <span class="dim">: ${esc(j.d)}</span>` : ''}</span></div>`).join('')}</div></details>`;
}
function form(x){
  const t = x.t, edit = !t || ui.mod === x.sym || !raisons(t).length;
  return `<button type="button" class="ck-link" data-th="ferme">← Mes thèses</button>${tete(x)}${undo && undo.bas ? '' : msg()}${carteNouvelle(x)}
    ${t && (x.why || x.ko.length) ? `<p class="pn-undo">${[x.why, ...x.ko.map(c => `${c.d.l} à ${c.d.fmt(c.a.v)}, limite ${limTxt(c)}`)].filter(Boolean).map(esc).join('. ')}.</p>` : ''}
    ${edit ? formulaire(x) : lecture(x)}${carteFiche(x)}${journal(x)}
    ${t && !edit ? `<details class="ck-card th-more"><summary>Plus</summary><div class="th-in pn-act"><button type="button" class="pn-b" data-th="prix" data-sym="${esc(x.sym)}">${x.juste != null ? 'Revoir mon prix juste' : 'Faire mon prix juste'}</button><button type="button" class="pn-b" data-th="del">Mettre à la corbeille</button></div></details>` : ''}`;
}
function formulaire(x){
  const b = brouillon(x), t = x.t, ks = Object.keys(b.c), df = !t && x.fi ? deFiche(x.fi) : {}, repris = '<small class="dim">Repris de ma fiche thèse, modifiable.</small>', trou = '<small class="th-ko">À compléter : absent de ma fiche.</small>', auto = t && !t.etat;
  return `<form class="ck-card pn-form th-form" data-thform="${esc(x.sym)}"><h2 class="pn-w" style="margin:0">${t ? 'Modifier ma thèse' : 'Ma thèse'}</h2>
      <label class="pn-w">J’achète, ou je garde, parce que<textarea name="raison" rows="3" placeholder="Une raison par ligne, trois au plus">${esc(b.raison)}</textarea>${df.raison ? repris : auto && !b.raison.trim() ? trou : ''}</label>
      <label class="pn-w">Je me trompe si<textarea name="trompe" rows="3" placeholder="Ce qui me ferait changer d’avis">${esc(b.trompe)}</textarea>${df.trompe ? repris : auto && !b.trompe.trim() ? trou : ''}</label>
      <div class="pn-w"><b>Les chiffres que je surveille, 3 au plus</b>${auto && !ks.length ? '<br>' + trou : ''}<div class="ck-chips" style="margin-top:10px">${Object.keys(CH).map(k => `<button type="button" class="pn-b" data-th="ch" data-k="${k}" aria-pressed="${ks.includes(k)}"${!ks.includes(k) && ks.length > 2 ? ' disabled' : ''}>${CH[k].l}</button>`).join('')}</div></div>
      ${ks.map(k => { const d = CH[k], a = d.f(x.q); return `<label class="pn-w th-lim"><span>${d.l}<small>${a ? 'Aujourd’hui : ' + d.fmt(a.v) + ', ' + a.n : 'Manquant chez TradingView'}</small></span><span>${d.s > 0 ? 'au moins' : 'au plus'} <input name="lim_${k}" inputmode="decimal" value="${esc(b.c[k])}" aria-label="Limite : ${d.l}"> ${d.u}</span></label>`; }).join('')}
      ${t ? `<div class="pn-w pn-et" role="group" aria-label="État de ma thèse"><b style="flex-basis:100%">Où en est ma thèse ? C’est moi qui choisis.</b>${['ok', 'ab', 'ca'].map(k => `<button type="button" class="th-${k}" data-th="etat" data-k="${k}" aria-pressed="${b.etat === k}">${ET[k][0]}</button>`).join('')}</div>` : ''}
      ${ferr && !ui.inv ? `<p class="ck-note err pn-w" role="alert">${esc(ferr)}.</p>` : ''}
      <div class="pn-w pn-act"><button type="submit" class="pn-b main"${saving ? ' disabled' : ''}>${saving ? 'Enregistrement…' : t ? 'Enregistrer' : 'Enregistrer ma thèse'}</button>${t ? '<button type="button" class="pn-b" data-th="modx">Annuler</button>' : ''}<button type="button" class="pn-b" data-th="prix" data-sym="${esc(x.sym)}">${x.juste != null ? 'Revoir mon prix juste' : 'Faire mon prix juste'}</button></div></form>`;
}
function draw(){
  const el = $(PAGE); if (!el || !el.classList.contains('active')) return; garder();
  const carte = h => `<div class="ck-page"><h1>Mes thèses</h1><section class="ck-card">${h}</section></div>`;
  if (!PC || (window.MP_UI && MP_UI.isRO())){ el.innerHTML = carte('<p style="margin:0">Mes thèses restent sur le PC : elles ne sont pas envoyées sur cette page.</p>'); return; }
  if (err){ el.innerHTML = carte(`<p class="ck-note err">Mes thèses sont indisponibles : ${esc(err)}. <button type="button" class="ck-link" data-th="again">Réessayer</button></p>`); return; }
  if (!D || !MP_UI._state().D){ el.innerHTML = carte('<p class="ck-note" role="status">Lecture de tes positions et de tes thèses…</p>'); return; }
  const x = ui.edit && lignes().find(l => l.sym === ui.edit); if (ui.edit && !x) ui.edit = null;
  const foc = document.activeElement && el.contains(document.activeElement) && document.activeElement.name, pos = foc && document.activeElement.selectionStart;
  el.innerHTML = `<div class="ck-page">${x ? form(x) : liste()}</div>`;
  if (foc){ const i = el.querySelector(`[name="${foc}"]`); if (i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(e){} } }
}
function garder(){   // garde la saisie en cours avant chaque redessin
  const n = document.querySelector('#' + PAGE + ' [name="invnote"]'); if (n && ui.inv) ui.inv.note = n.value;
  const f = document.querySelector('#' + PAGE + ' [data-thform]'), b = f && ui.drafts[f.dataset.thform]; if (!b) return;
  b.raison = f.elements.raison.value; b.trompe = f.elements.trompe.value; Object.keys(b.c).forEach(k => { const i = f.elements['lim_' + k]; if (i) b.c[k] = i.value; });
}

/* ---------- actions ---------- */
let tU = null;
function annulable(t, f, bas){ undo = { t, f, bas }; clearTimeout(tU); tU = setTimeout(() => { undo = null; draw(); }, 15000); }
async function agir(f){ if (saving) return; saving = true; ferr = null; draw(); try { await f(); } catch(e){ ferr = 'Rien n’a été enregistré : ' + e.message; } saving = false; draw(); }
const snap = f => f ? { id: f.id, date: f.date, cours: f.cours, devise: f.devise, verdict: f.verdict, justes: f.justes, prix_max: f.prix_max || null, decision: f.decision, achete_si: f.achete_si || null, trompe_si: f.trompe_si || null } : null;
function enregistrer(x, relue){
  garder(); const b = brouillon(x), now = new Date().toISOString();
  if (!b.raison.trim()){ ferr = 'Écris au moins pourquoi tu la détiens'; draw(); return; }
  if (!b.etat){ ferr = 'Choisis où en est ta thèse : intacte, abîmée ou cassée'; draw(); return; }
  const chiffres = []; for (const k of Object.keys(b.c)){ const v = num(b.c[k]); if (v == null || !isFinite(v)){ ferr = 'Donne une limite en chiffres pour « ' + CH[k].l + ' », ou retire ce chiffre'; draw(); return; } chiffres.push({ k, limite: v }); }
  agir(async () => {
    await ecrire(N => {
      let t = x.t ? N.items[x.t.id] : Object.values(N.items).find(i => i.sym === x.sym); const J = [];
      if (x.t && !t) throw new Error('cette thèse a été retirée dans un autre onglet');
      if (!t){ const id = 'th' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); t = N.items[id] = { id, sym: x.sym, createdAt: now, journal: [] }; J.push({ at: now, t: 'Thèse écrite', d: b.raison.trim() }); }
      else {
        const a = { raison: t.raison, trompe: t.trompe, chiffres: t.chiffres };
        if (t.raison !== b.raison.trim() || t.trompe !== b.trompe.trim() || JSON.stringify(t.chiffres) !== JSON.stringify(chiffres)) J.push({ at: now, t: 'Thèse modifiée', avant: a });
        if (t.etat !== b.etat) J.push({ at: now, t: 'Thèse ' + ET[b.etat][0].toLowerCase(), avant: { etat: t.etat } });
        if (!J.length) J.push({ at: now, t: 'Thèse relue' });
      }
      if (x.held) t.sym = x.sym;
      Object.assign(t, { nom: x.nom, raison: b.raison.trim(), trompe: b.trompe.trim(), chiffres, etat: b.etat, relue: now, updatedAt: now, fiche: snap(x.fi) || t.fiche || null, juste: x.juste != null ? { v: x.juste, devise: x.ccy, at: now } : null });
      t.journal = J.concat(t.journal || []);
    });
    delete ui.drafts[x.sym]; ui.mod = null; annulable(x.nom + (relue ? ' : thèse relue.' : ' : thèse enregistrée.'));   // on reste sur la fiche, en lecture
  });
}
// Modifie une thèse existante et ajoute une ligne au journal
const surThese = (id, f) => ecrire(N => { const t = N.items[id]; if (!t) throw new Error('cette thèse a été retirée dans un autre onglet'); const now = new Date().toISOString(), j = f(t, now); t.updatedAt = now; t.journal = [Object.assign({ at: now }, j)].concat(t.journal || []); });
function reprendre(x){
  const d = nouvelle(x); if (!d) return; garder(); const b = brouillon(x);
  if (empreinte(b) !== b.o){ ferr = 'Tu as commencé à modifier ta thèse : enregistre d’abord, puis reprends le texte de la fiche'; draw(); return; }
  const id = x.t.id, av = JSON.parse(JSON.stringify({ raison: x.t.raison, trompe: x.t.trompe, chiffres: x.t.chiffres || [], fiche: x.t.fiche || null, relue: x.t.relue || null }));
  agir(async () => {
    await surThese(id, (t, now) => { if (d.raison) t.raison = d.raison; if (d.trompe) t.trompe = d.trompe; if (d.chiffres.length) t.chiffres = d.chiffres; t.fiche = snap(x.fi); t.relue = now; return { t: 'Texte repris de ma fiche du ' + jour(x.fi.date, true), avant: av }; });
    delete ui.drafts[x.sym]; annulable('Texte de la fiche repris.', () => agir(async () => { await surThese(id, t => { const a = { raison: t.raison, trompe: t.trompe, chiffres: t.chiffres }; Object.assign(t, av); return { t: 'Reprise du texte annulée', avant: a }; }); delete ui.drafts[x.sym]; }));
  });
}
function noter(x){   // « Ne tient plus » : une phrase, datée ; l'état n'est jamais changé ici
  garder(); const v = ui.inv, note = v.note.trim(), e = elements(x.t).find(i => i.q === v.q && i.ref === v.ref); if (!e) return;
  if (!note){ ferr = 'Écris en une phrase ce qui s’est passé'; draw(); return; }
  const id = x.t.id, iv = 'iv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  agir(async () => { await surThese(id, (t, now) => { t.invalides = (t.invalides || []).concat({ id: iv, at: now, q: e.q, ref: e.ref, txt: e.txt, note }); return { t: e.q === 'trompe' ? 'Condition arrivée' : 'Un élément ne tient plus', d: e.txt + ' : ' + note }; });
    ui.inv = null; annulable('C’est noté. L’état de ta thèse n’a pas changé : à toi de choisir.', () => tient(id, iv), true); });
}
function tient(id, iv){ agir(async () => { await surThese(id, t => { const i = (t.invalides || []).find(z => z.id === iv); if (!i) throw new Error('note introuvable'); t.invalides = t.invalides.filter(z => z.id !== iv); return { t: 'Tient de nouveau', d: i.txt, avant: { invalide: i } }; }); }); }
function retirer(x){ const id = x.t.id, le = new Date().toISOString(); agir(async () => { await ecrire(N => { const t = N.items[id]; delete N.items[id]; N.trash.unshift(Object.assign({}, t, { retireLe: le })); }, [id]); delete ui.drafts[x.sym]; ui.edit = null; annulable('Thèse de ' + x.nom + ' mise à la corbeille.', () => restaurer(id, le)); }); }
function restaurer(id, le){ agir(async () => {
  const c = D.trash.find(t => t.id === id && t.retireLe === le); if (!c) throw new Error('thèse introuvable dans la corbeille');
  const ex = these(c.sym);   // une thèse plus récente existe : elle part à la corbeille, rien n'est perdu
  await ecrire(N => { N.trash = N.trash.filter(t => !(t.id === id && t.retireLe === le)); if (ex){ delete N.items[ex.id]; N.trash.unshift(Object.assign({}, ex, { retireLe: new Date().toISOString() })); } const t = Object.assign({}, c); delete t.retireLe; N.items[id] = t; }, ex ? [ex.id] : []);
  delete ui.drafts[c.sym]; annulable('Thèse de ' + c.nom + ' restaurée.'); }); }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#' + PAGE + ' [data-th]'); if (!b) return;
  const a = b.dataset.th, x = ui.edit && lignes().find(l => l.sym === ui.edit); garder();
  if (a === 'undo'){ const u = undo; undo = null; if (u && u.f) u.f(); return; }
  if (a !== 'ch' && a !== 'etat') ferr = null;
  if (a === 'f') ui.f = b.dataset.k;
  else if (a === 'edit'){ ui.edit = b.dataset.sym; ui.mod = null; undo = null; draw(); window.scrollTo(0, 0); return; }
  else if (a === 'ferme'){ ui.edit = null; ui.inv = null; ui.mod = null; }
  else if (a === 'mod'){ ui.mod = x.sym; ui.inv = null; }
  else if (a === 'modx'){ delete ui.drafts[x.sym]; ui.mod = null; }
  else if (a === 'etatv'){ delete ui.drafts[x.sym]; brouillon(x).etat = b.dataset.k; enregistrer(x, b.dataset.k === x.t.etat); return; }
  else if (a === 'ch'){ const c = brouillon(x).c; if (b.dataset.k in c) delete c[b.dataset.k]; else c[b.dataset.k] = ''; document.querySelector('#' + PAGE + ' [data-thform]').removeAttribute('data-thform'); }
  else if (a === 'etat') brouillon(x).etat = b.dataset.k;
  else if (a === 'relue'){ delete ui.drafts[x.sym]; enregistrer(x, true); return; }
  else if (a === 'reprendre'){ reprendre(x); return; }
  else if (a === 'inv'){ const el = elements(x.t)[+b.dataset.n]; ui.inv = { sym: x.sym, q: el.q, ref: el.ref, note: '' }; draw(); const i = document.querySelector('#' + PAGE + ' [name="invnote"]'); if (i) i.focus(); return; }
  else if (a === 'invx') ui.inv = null;
  else if (a === 'tient'){ tient(x.t.id, b.dataset.id); return; }
  else if (a === 'del'){ retirer(x); return; }
  else if (a === 'rest'){ restaurer(b.dataset.id, b.dataset.le); return; }
  else if (a === 'prix'){ const l = lignes().find(z => z.sym === b.dataset.sym); at = 0; K.openCompany(b.dataset.sym, 'pageValorisation', l && l.nom); return; }
  else if (a === 'again'){ load(true); return; }
  draw();
});
document.addEventListener('submit', e => { if (e.target.closest && e.target.closest('#' + PAGE + ' [data-thinv]')){ e.preventDefault(); ferr = null; const x = lignes().find(l => l.sym === ui.edit); if (x && x.t && ui.inv) noter(x); return; } const f = e.target.closest && e.target.closest('[data-thform]'); if (!f) return; e.preventDefault(); garder(); ferr = null; ui.inv = null; const x = lignes().find(l => l.sym === f.dataset.thform); if (x) enregistrer(x); });
window.addEventListener('beforeunload', e => { garder(); if (Object.keys(ui.drafts).some(s => empreinte(ui.drafts[s]) !== ui.drafts[s].o) || (ui.inv && ui.inv.note.trim())) e.preventDefault(); });
/* Bandeau « Décision » (js/pipeline.js) : les mêmes données avec les clés exactes des règles de fiche. raisons = `raison` (une par ligne), trompe_si = `trompe`,
   surveille = `chiffres` ; achete_si et decision sont rangés sur la thèse, sinon lus dans la copie de la fiche, sinon dans la fiche elle-même. */
async function lireCles(sym, nom, autre, ficheSeule){
  await Promise.all([D ? null : lire(), FICHES_UI.load().then(x => { F = x; })]);
  const fi = fiche(sym, nom) || fiche(sym, autre), t = ficheSeule ? null : these(sym, nom, fi), c = (t && t.fiche) || fi || {}, L = v => Array.isArray(v) ? v : [];
  if (!t) return { existe: false, achete_si: L(c.achete_si), trompe_si: c.trompe_si || '', decision: c.decision || null, raisons: L(c.raisons), surveille: L(c.surveille) };
  return { existe: true, achete_si: L(t.achete_si || c.achete_si), trompe_si: t.trompe || '', decision: t.decision !== undefined ? t.decision : c.decision || null, raisons: raisons(t), surveille: L(t.chiffres) };
}
async function ecrireCles(sym, nom, v, titre){
  if (!D) await lire(); if (!F) F = await FICHES_UI.load(); const fi = fiche(sym, nom), ex = these(sym, nom, fi);
  await ecrire(N => {
    const now = new Date().toISOString(); let t = ex && N.items[ex.id], avant;
    if (!t){ const id = 'th' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); t = N.items[id] = { id, sym, nom, etat: null, relue: null, invalides: [], fiche: snap(fi), juste: null, journal: [], createdAt: now }; }
    else avant = { raison: t.raison, trompe: t.trompe, chiffres: t.chiffres, achete_si: t.achete_si, decision: t.decision };
    Object.assign(t, { raison: v.raisons.join('\n'), trompe: v.trompe_si, chiffres: v.surveille.map(c => ({ k: c.k, limite: c.limite })), achete_si: v.achete_si, decision: v.decision, updatedAt: now });
    t.journal = [Object.assign({ at: now, t: titre }, avant ? { avant } : {})].concat(t.journal || []);
  });
  delete ui.drafts[sym]; at = 0;
}
let vue = null;
window.THESES_UI = { lireThese: lireCles, ecrireThese: ecrireCles, onShow(){ const k = K.heldAll().join(); if (vue !== k){ undo = null; ferr = null; ui.f = 'tout'; } draw(); load(vue !== null && vue !== k); vue = k; }, _state: () => ({ D, C, ui }), _lignes: lignes };   // positions changées (achat, code entré) : relecture
})();
