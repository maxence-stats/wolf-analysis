/* ============================================================
   PAGE GRAPHIQUE (2026-12-22, voir docs/graphique.md) : le grand graphique (js/bougies.js) avec sa liste de valeurs à droite.
   La liste (`BOUGIES.cote`) fait partie de la carte : elle reste donc là en plein écran, aussi depuis une fiche.
   Listes : Mon portefeuille, puis À acheter / Juste prix / Je surveille (les cases de Wolf Univers, relues à chaque affichage, donc
   jamais enregistrées), Wolf Univers (toutes les filières), Liste de surveillance (TradingView, relevée par Claude) et celles
   que je crée. Les deux dernières se modifient ici : `wolfListes` (dans KEYS) { L: [{ id, nom, S: [{ titre, syms }], base }], corbeille }.
   La liste de surveillance n'y est copiée qu'à ma première modification ; `base` = les valeurs TradingView déjà vues, pour n'ajouter
   ensuite que les nouvelles sans remettre celles que j'ai retirées. `wolfGraphique` { liste, sym, nom, plie } = affichage seulement.
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit, B = window.BOUGIES; if (!K || !B) return;
const { esc, isNum, sg, px, logo, tvLogo } = K, PAGE = 'pageGraphique', LS = 'wolfGraphique', LM = 'wolfListes', C = B.cote, $ = id => document.getElementById(id);
const COLS = ['description', 'close', 'change', 'currency', 'logoid', 'base-currency-logoid'];
let ui = {}; try { ui = JSON.parse(localStorage.getItem(LS)) || {}; } catch(e){}
const garder = () => { try { localStorage.setItem(LS, JSON.stringify(ui)); } catch(e){} };
let L = null, tv = null, tvErr = null, err = null, Q = {}, QA = {}, occupe = null, recherche = '', trouves = [], cherche = '', seq = 0, tok = 0, minuteur = null, attente = null;
let edit = false, plus = false, pile = [], mot = null, mesErr = null, corbeille = [], tire = null, ici = null;   // ici : ligne en cours, utile si une valeur est dans deux filières
const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nomDe = s => { const d = Q[s] && Q[s].description; return d ? UNIVERS_UI.short(d) : s.split(':')[1] || s; };

/* ---------- listes ---------- */
async function lireListes(){
  if (!await UNIVERS_EXPORT.ready()) throw new Error('liste Wolf Univers introuvable');
  await MP_UI.preload().catch(() => {});
  if (!tv){ try { const r = await fetch('data/tv-watchlists.json?_=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('fichier absent'); tv = await r.json(); tvErr = null; } catch(e){ tvErr = e.message; } }
}
const lireMes = () => { const t = localStorage.getItem(LM); if (!t) return { v: 1, L: [], corbeille: [] }; const o = JSON.parse(t); if (!o || !Array.isArray(o.L)) throw new Error('format inattendu'); o.corbeille = o.corbeille || []; return o; };   // illisible = on n'écrit pas par-dessus
// Mes cases de Wolf Univers : valeurs rangées par filière, comme dans l'onglet ; elles suivent le cours, mes prix justes et mes choix à la main.
const CASES = ['acheter', 'juste', 'surveiller'], estCase = a => !!a && a.id.startsWith('case:');
function listesCases(fam){
  const now = UNIVERS_UI.casesNow();
  return CASES.map(k => { const c = UNIVERS_UI.CASES.find(x => x.k === k), S = fam.map(f => ({ titre: f.titre, syms: f.syms.filter(s => now[s] === k) })).filter(s => s.syms.length); return { id: 'case:' + k, nom: c.name, auto: c.rule, S }; });
}
const copie = o => JSON.parse(JSON.stringify(o));
function listeTv(){   // ma « Liste de surveillance » de TradingView, rangée par sections
  const l = ((tv && tv.lists) || []).find(x => /surveillance/i.test(x.name)); if (!l) return null; const S = []; let c = { titre: '', syms: [] };
  (l.symbols || []).forEach(x => { if (x.startsWith('###')){ if (c.syms.length) S.push(c); c = { titre: x.slice(3).replace(/^[\s\u2060-\u206f]+/, ''), syms: [] }; } else if (x.includes(':')) c.syms.push(x); }); if (c.syms.length) S.push(c);
  return { id: 'sur', nom: 'Liste de surveillance', S, base: S.flatMap(s => s.syms) };
}
function ajouterA(l, sym, titre){ let s = l.S.find(x => x.titre === titre); if (!s) l.S.unshift(s = { titre, syms: [] }); s.syms.push(sym); }
function mesListes(){   // la surveillance d'abord, puis les miennes
  let M = { L: [], corbeille: [] }; try { M = lireMes(); mesErr = null; } catch(e){ mesErr = e.message; }
  const t = listeTv(), i = M.L.findIndex(l => l.id === 'sur'), a = i < 0 ? null : M.L[i];
  if (a && t) t.S.forEach(s => s.syms.forEach(x => { if (!(a.base || []).includes(x) && !a.S.some(z => z.syms.includes(x))) ajouterA(a, x, s.titre); }));   // nouveautés de TradingView
  return { sur: a || t, miennes: M.L.filter(l => l.id !== 'sur'), corbeille: M.corbeille };
}
function listes(){
  const s = UNIVERS_UI._state(), m = mesListes(), fam = ((s.D && s.D.familles) || []).map(x => ({ titre: x.court, syms: x.symbols }));
  const out = [{ id: 'pos', nom: 'Mon portefeuille', S: [{ titre: '', syms: K.heldAll() }] }].concat(listesCases(fam), [{ id: 'uni', nom: 'Wolf Univers', S: fam }]);
  if (m.sur) out.push(Object.assign({ mod: true }, m.sur)); m.miennes.forEach(l => out.push(Object.assign({ mod: true, mienne: true }, l))); corbeille = m.corbeille; return out;
}
function modifier(f){   // seule porte d'écriture de mes listes ; f(M, liste active) ; false = rien à faire
  try {
    const avant = localStorage.getItem(LM), M = lireMes(), t = listeTv(); let s = M.L.find(l => l.id === 'sur');
    if (!s && t) M.L.unshift(s = copie(t)); else if (s && t){ s.S = copie(mesListes().sur.S); s.base = [...new Set((s.base || []).concat(t.base))]; }
    if (f(M) === false) return false; localStorage.setItem(LM, JSON.stringify(M)); pile.push(avant); if (pile.length > 50) pile.shift(); mot = null; L = listes(); return true;
  } catch(e){ mot = 'Liste non enregistrée : ' + (/quota/i.test(e.name + e.message) ? 'mémoire du navigateur pleine' : e.message) + '.'; return false; }
}
function annuler(){ if (!pile.length) return; const a = pile.pop(); if (a == null) localStorage.removeItem(LM); else localStorage.setItem(LM, a); mot = null; L = listes(); }
const cible = () => { const a = active(); return a && a.mod ? a : (L || []).find(l => l.id === 'sur') || (L || []).find(l => l.mod) || null; };   // la liste qui reçoit un « + »
const dansListe = (l, s) => !!l && l.S.some(x => x.syms.includes(s));
function ajouter(sym){ const c = cible(); if (!c){ mot = 'Crée d’abord une liste.'; plus = true; return; } if (dansListe(c, sym)) return; if (modifier(M => { const l = M.L.find(x => x.id === c.id); if (!l) return false; ajouterA(l, sym, c.S.some(s => s.titre) ? 'Mes ajouts' : ''); })) mot = nomDe(sym) + ' : ajouté à ' + c.nom + '.'; }
function deplacer(sym, si, i){ const a = active(); modifier(M => { const l = M.L.find(x => x.id === a.id), d = l.S.findIndex(s => s.syms.includes(sym)), k = l.S[d].syms.indexOf(sym); l.S[d].syms.splice(k, 1); if (d === si && k < i) i--; l.S[si].syms.splice(i, 0, sym); }); }
function pasA(sym, d){ const S = active().S, si = S.findIndex(s => s.syms.includes(sym)), i = S[si].syms.indexOf(sym); if (d < 0) return i ? deplacer(sym, si, i - 1) : si && deplacer(sym, si - 1, S[si - 1].syms.length); return i < S[si].syms.length - 1 ? deplacer(sym, si, i + 2) : si < S.length - 1 && deplacer(sym, si + 1, 0); }
const active = () => (L || []).find(l => l.id === ui.liste) || (L || []).find(l => l.id === 'sur') || (L || [])[0] || null;
const syms = () => { const l = active(); return l ? l.S.flatMap(s => s.syms) : []; };
async function cours(S){
  const need = [...new Set(S)].filter(s => !QA[s] || Date.now() - QA[s] > 5 * 60000);
  for (let i = 0; i < need.length; i += 150){ const o = await K.scan(need.slice(i, i + 150), COLS); need.slice(i, i + 150).forEach(s => { QA[s] = Date.now(); if (o[s]) Q[s] = o[s]; }); }
}
async function charger(force){
  if (occupe) return occupe; if (force) QA = {};
  return occupe = (async () => { try { err = null; if (!L) dessine(); await lireListes(); L = listes(); squelette(); dessine(); await cours(syms()); } catch(e){ err = e.message; } occupe = null; dessine(); })();
}

/* ---------- la liste à droite ---------- */
const I = { plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', haut: '<path d="M6 14l6-6 6 6"/>', bas: '<path d="M6 10l6 6 6-6"/>', non: '<path d="M6 6l12 12M18 6L6 18"/>', oui: '<path d="M5 13l4 4L19 7"/>' };
const bt = (a, i, t, v, x) => `<button type="button" class="bg-i gq-i" data-gqa="${a}"${v == null ? '' : ` data-v="${esc(v)}"`} title="${esc(t)}" aria-label="${esc(t)}"${x || ''}><svg viewBox="0 0 24 24" aria-hidden="true">${I[i]}</svg></button>`;
function squelette(){
  if (!C.querySelector('.gq-q')) C.innerHTML = `<input type="search" class="gq-q" placeholder="Chercher une entreprise" aria-label="Chercher une entreprise" autocomplete="off"><div class="gq-h"><select class="en-sel gq-s" aria-label="Choisir une liste"></select>${bt('plus', 'plus', 'Ajouter')}${bt('edit', 'edit', 'Modifier cette liste')}</div><div class="gq-p" hidden></div><div class="gq-l"></div><div class="gq-n" role="status"></div>`;
  const a = active(), h = (L || []).map(l => `<option value="${esc(l.id)}">${esc(l.nom)}${estCase(l) ? ' (' + l.S.reduce((n, s) => n + s.syms.length, 0) + ')' : ''}</option>`).join(''), s = C.querySelector('.gq-s'); if (s.dataset.h !== h){ s.dataset.h = h; s.innerHTML = h; } if (a) s.value = a.id;
  if (!a || !a.mod) edit = false; const e = C.querySelector('[data-gqa="edit"]'); e.hidden = !a || !a.mod; e.setAttribute('aria-pressed', edit); C.querySelector('[data-gqa="plus"]').setAttribute('aria-pressed', plus);
}
function panneau(){   // le « + » : la valeur affichée dans ma liste, ou une nouvelle liste
  const p = C.querySelector('.gq-p'); if (p.hidden = !plus) { p.innerHTML = ''; return; } if (p.contains(document.activeElement) && document.activeElement.value) return;
  const c = B.cur(), l = cible(), n = c && (c.titre || c.nom), J = corbeille.filter(x => x.l);
  p.innerHTML = `${c && l ? dansListe(l, c.sym) ? `<p class="dim">${esc(n)} est déjà dans ${esc(l.nom)}.</p>` : `<button type="button" class="gq-b or" data-gqa="add" data-v="${esc(c.sym)}">Ajouter ${esc(n)} à ${esc(l.nom)}</button>` : ''}<form class="gq-f"><input class="gq-t" maxlength="40" placeholder="Nom de ma nouvelle liste" aria-label="Nom de ma nouvelle liste"><button type="submit" class="gq-b">Créer</button></form>${J.map(x => `<button type="button" class="gq-b" data-gqa="relist" data-v="${esc(x.l.id)}">Remettre la liste ${esc(x.l.nom)}</button>`).join('')}`;
}
function ligne(s, nom, sous, e){
  const q = Q[s] || {}, c = B.cur(), on = c && c.sym === s, n = nom || nomDe(s), l = sous && cible();
  return `<div class="gq-w"${e ? ` draggable="true" data-w="${esc(s)}"` : ''}><button type="button" class="gq-r" data-gq="${esc(s)}" data-nom="${esc(n)}"${on ? ' aria-current="true"' : ''}>${logo(tvLogo(q.logoid || q['base-currency-logoid']), n, 28)}<span class="n">${esc(n)}${sous ? `<small>${esc(sous)}</small>` : ''}</span>${e ? '' : `<span class="v">${isNum(q.close) ? px(q.close, q.currency) : QA[s] ? '—' : ''}${isNum(q.change) ? `<small class="${q.change < 0 ? 'neg' : 'pos'}">${sg(q.change)}\u00a0%</small>` : ''}</span>`}</button>${e ? bt('haut', 'haut', 'Monter ' + n, s) + bt('bas', 'bas', 'Descendre ' + n, s) + bt('del', 'non', 'Retirer ' + n, s) : l ? dansListe(l, s) ? `<span class="gq-ok" title="Déjà dans ${esc(l.nom)}"><svg viewBox="0 0 24 24" role="img" aria-label="Déjà dans ${esc(l.nom)}">${I.oui}</svg></span>` : bt('add', 'plus', 'Ajouter à ' + l.nom, s) : ''}</div>`;
}
const plis = a => ((ui.plie || {})[a.id] || []);
function contenu(a){
  if (edit) return (a.mienne ? `<div class="gq-f"><input class="gq-t" data-nl maxlength="40" value="${esc(a.nom)}" aria-label="Nom de la liste">${bt('dell', 'non', 'Supprimer cette liste')}</div>` : '') + a.S.map((s, i) => `<div class="gq-f" data-si="${i}"><input class="gq-t" data-ns="${i}" maxlength="40" value="${esc(s.titre)}" placeholder="Titre de section, facultatif" aria-label="Titre de la section">${s.syms.length ? '' : bt('dels', 'non', 'Retirer cette section vide', i)}</div>` + s.syms.map(x => ligne(x, null, null, true)).join('')).join('')
    + `<button type="button" class="gq-b" data-gqa="sec">Ajouter une section</button>` + (() => { const J = corbeille.filter(x => x.id === a.id && x.sym && !dansListe(a, x.sym)); return J.length ? '<h3>Retirées</h3>' + J.slice(-12).reverse().map(x => `<div class="gq-w"><span class="gq-x">${esc(nomDe(x.sym))}</span><button type="button" class="gq-b" data-gqa="rem" data-v="${esc(x.sym)}">Remettre</button></div>`).join('') : ''; })();
  const T = a.S.filter(s => s.titre).map(s => s.titre), P = plis(a);
  if (!a.S.some(s => s.syms.length)) return `<p class="ck-note">${a.id === 'pos' ? 'Aucune position à montrer.' : estCase(a) ? 'Aucune entreprise dans cette case. La liste se remplit toute seule depuis Wolf Univers, dès qu’une entreprise a ton prix juste ou que tu la glisses dans la case.' : 'Liste vide. Cherche une entreprise au-dessus, puis clique sur son +.'}</p>`;
  return (T.length > 1 ? `<button type="button" class="ck-link gq-tt" data-gqa="tout">${T.every(t => P.includes(t)) || P.length ? 'Tout dérouler' : 'Tout replier'}</button>` : '') + a.S.filter(s => s.syms.length).map(s => { const f = s.titre && P.includes(s.titre); return (s.titre ? `<h3><button type="button" class="gq-tl" data-gqa="pli" data-v="${esc(s.titre)}" aria-expanded="${!f}"><svg viewBox="0 0 24 24" aria-hidden="true">${I.bas}</svg>${esc(s.titre)}<small>${s.syms.length}</small></button></h3>` : '') + (f ? '' : s.syms.map(x => ligne(x)).join('')); }).join('');
}
function dessine(force){
  if (C.hidden && !B.ouvert()) return; if (!C.querySelector('.gq-l')) squelette(); panneau();
  const box = C.querySelector('.gq-l'), a = active(), y = box.scrollTop, act = document.activeElement, foc = act && box.contains(act) ? [act.dataset.gq, act.dataset.gqa, act.dataset.v] : null; let h;
  if (act && box.contains(act) && act.tagName === 'INPUT' && force !== true || tire) return;   // un titre en cours de saisie ou une ligne tirée : on ne redessine pas dessous
  if (recherche){
    const w = plain(recherche), vus = new Set(), uf = UNIVERS_UI._state().fair, loc = [...new Set((L || []).flatMap(l => l.S.flatMap(s => s.syms)).concat(Object.keys((uf && uf.bySym) || {})))].filter(s => plain(nomDe(s) + ' ' + s).includes(w)).slice(0, 12); loc.forEach(s => vus.add(s));
    const ail = trouves.filter(r => !vus.has(r.symbol));
    h = (loc.length ? '<h3>Dans l’appli</h3>' + loc.map(s => ligne(s, null, s)).join('') : '') + (ail.length ? '<h3>Sur TradingView</h3>' + ail.map(r => ligne(r.symbol, r.name, r.symbol)).join('') : '') + (cherche ? `<p class="ck-note" role="status">${esc(cherche)}</p>` : !loc.length && !ail.length ? '<p class="ck-note">Rien trouvé.</p>' : '');
  } else if (err) h = `<p class="ck-note err">Liste indisponible : ${esc(err)}. <button type="button" class="ck-link" data-gqa="re">Réessayer</button></p>`;
  else if (!a) h = '<p class="ck-note" role="status">Lecture de tes listes…</p>';
  else h = contenu(a);
  if (box.dataset.h !== h){ box.dataset.h = h; box.innerHTML = h; box.scrollTop = y; if (foc){ const b = [...box.querySelectorAll('button')].find(x => x.dataset.gq === foc[0] && x.dataset.gqa === foc[1] && x.dataset.v === foc[2]); if (b) b.focus({ preventScroll: true }); } }
  const d = tv && tv.importedAt, m = mot || (mesErr ? 'Mes listes sont illisibles : ' + mesErr + '.' : tvErr ? 'Liste TradingView illisible : ' + tvErr + '.' : estCase(a) ? 'Wolf Univers : ' + a.auto + '. Se met à jour toute seule.' : a && a.id === 'sur' && d ? 'Relevée sur TradingView le ' + new Date(d).toLocaleDateString('fr-FR') + '.' : ''), z = pile.length && (edit || mot);
  C.querySelector('.gq-n').innerHTML = `<span>${esc(m)}</span>${z ? '<button type="button" class="ck-link" data-gqa="undo">↶ Annuler</button>' : ''}${edit ? '<button type="button" class="ck-link" data-gqa="edit">Terminé</button>' : ''}`;
}
function montre(){ const b = C.querySelector('[aria-current]'), l = C.querySelector('.gq-l'); if (!b || !l) return; const r = b.getBoundingClientRect(), R = l.getBoundingClientRect(); if (r.top < R.top || r.bottom > R.bottom) l.scrollTop += r.top - R.top - R.height / 2; }
async function chercher(){
  const q = recherche.trim(), n = ++seq; trouves = []; if (q.length < 2){ cherche = ''; return dessine(); } cherche = 'Recherche sur TradingView…'; dessine();
  try { const r = await fetch('/api/tv/search?all=1&q=' + encodeURIComponent(q.slice(0, 50)), { cache: 'no-store' }), j = await r.json(); if (n !== seq) return; if (!j.ok) throw new Error(j.error || 'réponse ' + r.status);
    const R = j.results || [], x1 = R[0] && R[0].symbol.startsWith('XETR:'), rang = x => /^(LSIN|GETTEX|LSX|LS|EUROTLX|TRADEGATE|MUN|FWB|HAN|DUS|HAM|BER|SWB|BMV|OTC)\w*:/.test(x) || /^LSE:\d/.test(x) ? 2 : !x1 && x.startsWith('XETR:') ? 1 : 0;   // la cotation principale d'abord, les bourses secondaires ensuite
    trouves = R.slice().sort((a, b) => rang(a.symbol) - rang(b.symbol)).slice(0, 10); cherche = ''; await cours(trouves.map(x => x.symbol)).catch(() => {});
  } catch(e){ if (n === seq) cherche = 'Recherche TradingView indisponible : ' + e.message; }
  if (n === seq) dessine();
}

/* ---------- ouvrir une valeur ---------- */
async function fiche(sym, nom){   // mes prix et le nom exact de l'appli, pour que la valorisation soit retrouvée
  let r = null; try { await UNIVERS_EXPORT.ready(); const q = await K.scan([sym], ENTREPRISES_UI.COLS); r = ENTREPRISES_UI.rows([sym], q)[0]; } catch(e){ console.warn('Graphique : cours indisponibles', e); }
  let n = null; try { n = tvFullNameForTicker(sym); if (n) n = canonicalCompanyName(n); } catch(e){}
  const q = (r && r.q) || {}, titre = (q.description && r.nom) || nom || nomDe(sym);
  return { sym, nom: n || titre, titre, logo: (r && r.logo) || tvLogo(q.logoid || (Q[sym] || {}).logoid || (Q[sym] || {})['base-currency-logoid']), dev: q.currency || (Q[sym] || {}).currency || '', pess: r && r.pess, juste: r && r.juste, opt: r && r.opt, cours: q.close };
}
async function ouvrir(sym, nom){
  const n = ++tok; C.querySelectorAll('[data-gq]').forEach(b => b.toggleAttribute('aria-current', false)); C.querySelectorAll('[data-gq]').forEach(b => { if (b.dataset.gq === sym) b.setAttribute('aria-current', 'true'); });
  const x = await fiche(sym, nom); if (n !== tok || !B.ouvert()) return; B.prendre(x);
}
function action(a, v){
  if (a === 're') return charger(true);
  if (a === 'plus'){ plus = !plus; mot = null; }
  else if (a === 'edit'){ edit = !edit; mot = null; if (edit){ recherche = ''; C.querySelector('.gq-q').value = ''; } }
  else if (a === 'add') ajouter(v);
  else if (a === 'undo') annuler();
  else if (a === 'haut' || a === 'bas') pasA(v, a === 'haut' ? -1 : 1);
  else if (a === 'del'){ const id = active().id; if (modifier(M => { const l = M.L.find(x => x.id === id), s = l.S.find(x => x.syms.includes(v)); s.syms = s.syms.filter(x => x !== v); M.corbeille.push({ at: new Date().toISOString(), id, titre: s.titre, sym: v }); })) mot = nomDe(v) + ' : retiré de la liste.'; }
  else if (a === 'rem'){ const id = active().id; modifier(M => { const x = M.corbeille.filter(c => c.id === id && c.sym === v).pop(); M.corbeille = M.corbeille.filter(c => !(c.id === id && c.sym === v)); ajouterA(M.L.find(l => l.id === id), v, x ? x.titre : ''); }); }
  else if (a === 'sec'){ const id = active().id; modifier(M => { M.L.find(l => l.id === id).S.push({ titre: 'Nouvelle section', syms: [] }); }); }
  else if (a === 'dels'){ const id = active().id; modifier(M => { M.L.find(l => l.id === id).S.splice(+v, 1); }); }
  else if (a === 'dell'){ const id = active().id, n = active().nom; if (modifier(M => { M.corbeille.push({ at: new Date().toISOString(), l: M.L.find(l => l.id === id) }); M.L = M.L.filter(l => l.id !== id); })){ mot = n + ' : liste supprimée.'; edit = false; } }
  else if (a === 'relist') modifier(M => { const x = M.corbeille.find(c => c.l && c.l.id === v); M.corbeille = M.corbeille.filter(c => c !== x); M.L.push(x.l); ui.liste = v; garder(); });
  else if (a === 'pli' || a === 'tout'){ const l = active(), P = plis(l); ui.plie = ui.plie || {}; ui.plie[l.id] = a === 'tout' ? (P.length ? [] : l.S.map(s => s.titre).filter(Boolean)) : P.includes(v) ? P.filter(t => t !== v) : P.concat(v); garder(); }
  squelette(); dessine(true); if (a === 'plus' && plus){ const i = C.querySelector('.gq-p input'); if (i) i.focus(); } cours(syms()).then(dessine).catch(() => {});
}
C.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.gqa) return action(b.dataset.gqa, b.dataset.v); if (b.dataset.gq){ ici = b.closest('.gq-w'); ouvrir(b.dataset.gq, b.dataset.nom); } });
C.addEventListener('submit', e => { e.preventDefault(); const i = C.querySelector('.gq-p input'), n = i.value.trim(); if (!n) return i.focus(); const id = 'm' + Date.now().toString(36); i.value = '';
  if (modifier(M => { M.L.push({ id, nom: n, S: [{ titre: '', syms: [] }] }); })){ ui.liste = id; garder(); plus = false; } squelette(); dessine(true); });
C.addEventListener('change', e => { const t = e.target;
  if (t.dataset.ns != null || t.dataset.nl != null){ const id = active().id, v = t.value.trim(); modifier(M => { const l = M.L.find(x => x.id === id); if (t.dataset.nl != null){ if (!v) return false; l.nom = v; } else l.S[+t.dataset.ns].titre = v; }); setTimeout(() => { squelette(); dessine(); }, 0); return; }
  if (!t.classList.contains('gq-s')) return; ui.liste = t.value; edit = false; mot = null; garder(); C.querySelector('.gq-l').scrollTop = 0; squelette(); dessine(); cours(syms()).catch(x => { err = x.message; }).then(dessine); });
/* tirer une ligne pour la ranger ailleurs */
const vise = e => e.target.closest && e.target.closest('.gq-w[data-w],.gq-f[data-si]'), efface = () => C.querySelectorAll('.av,.ap').forEach(x => x.classList.remove('av', 'ap'));
C.addEventListener('dragstart', e => { const w = e.target.closest && e.target.closest('.gq-w[data-w]'); if (!w) return; tire = w.dataset.w; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', tire); });
C.addEventListener('dragover', e => { const w = tire && vise(e); if (!w) return; e.preventDefault(); efface(); const r = w.getBoundingClientRect(); w.classList.add(w.dataset.si == null && e.clientY < r.top + r.height / 2 ? 'av' : 'ap'); });
C.addEventListener('drop', e => { const w = tire && vise(e); if (!w) return; e.preventDefault(); const s = tire, av = w.classList.contains('av'), S = active().S; tire = null; efface(); if (w.dataset.w === s) return;
  if (w.dataset.si != null) deplacer(s, +w.dataset.si, 0); else { const si = S.findIndex(x => x.syms.includes(w.dataset.w)); deplacer(s, si, S[si].syms.indexOf(w.dataset.w) + (av ? 0 : 1)); } dessine(true); });
C.addEventListener('dragend', () => { tire = null; efface(); dessine(); });
window.addEventListener('wolf:univers', () => { if (L){ L = listes(); squelette(); dessine(); } });   // une entreprise a changé de case
window.addEventListener('storage', e => { if (e.key === LM && L){ L = listes(); squelette(); dessine(); } });   // autre onglet
C.addEventListener('input', e => { if (!e.target.classList.contains('gq-q')) return; recherche = e.target.value.trim(); clearTimeout(minuteur); seq++; trouves = []; cherche = recherche.length > 1 ? 'Recherche sur TradingView…' : ''; dessine(); minuteur = setTimeout(chercher, 350); });
C.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.gq-t') && !e.target.closest('form')) e.target.blur(); if (e.key !== 'Enter' || !e.target.classList.contains('gq-q')) return; const b = C.querySelector('.gq-l [data-gq]'); if (recherche && b) ouvrir(b.dataset.gq, b.dataset.nom); });   // Entrée : le premier résultat
document.addEventListener('keydown', e => {   // flèches haut et bas : valeur suivante, comme sur TradingView
  if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || C.hidden || !B.ouvert() || e.ctrlKey || e.altKey || e.metaKey) return;
  const t = e.target; if (t && /^(TEXTAREA|SELECT)$/.test(t.tagName) || t && t.tagName === 'INPUT' && !t.classList.contains('gq-q')) return;
  const R = [...C.querySelectorAll('[data-gq]')]; if (!R.length) return; e.preventDefault();
  let i = ici && ici.isConnected ? R.indexOf(ici.querySelector('[data-gq]')) : -1; if (i < 0 || !R[i].hasAttribute('aria-current')) i = R.findIndex(b => b.hasAttribute('aria-current')); const b = R[Math.max(0, Math.min(R.length - 1, i < 0 ? 0 : i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (i >= 0 && b === R[i]) return; ici = b.closest('.gq-w');
  R.forEach(x => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true'); b.scrollIntoView({ block: 'nearest' }); clearTimeout(attente); attente = setTimeout(() => ouvrir(b.dataset.gq, b.dataset.nom), 250);
});
window.addEventListener('wolf:graphique', () => {
  if (!B.ouvert()) return; const c = B.cur(); if ($(PAGE).classList.contains('active')){ ui.sym = c.sym; ui.nom = c.titre || c.nom; garder(); }
  if (!L) charger().then(montre); else { L = listes(); squelette(); dessine(); montre(); cours(syms()).then(dessine).catch(() => {}); UNIVERS_EXPORT.ready().then(() => { L = listes(); squelette(); dessine(); }).catch(() => {}); }
});

/* ---------- la page ---------- */
async function onShow(){
  const el = $(PAGE); if (!el) return; el.innerHTML = '<div class="ck-page"><div id="gqSlot"><section class="ck-card"><p class="ck-note" role="status">Ouverture du graphique…</p></section></div></div>';
  const n = ++tok; await charger(); if (n !== tok || !el.classList.contains('active')) return;
  const c = B.cur(), s = c ? c.sym : ui.sym || syms().find(x => !/^(FRED|TVC|ECONOMICS):/.test(x));
  if (!s){ $('gqSlot').innerHTML = `<section class="ck-card"><p class="ck-note err">${esc(err ? 'Listes indisponibles : ' + err : 'Aucune valeur dans tes listes')}. <button type="button" class="ck-link" onclick="GRAPHIQUE_UI.onShow()">Réessayer</button></p></section>`; return; }
  const x = await fiche(s, c && c.sym === s ? c.titre || c.nom : ui.nom); if (n === tok && el.classList.contains('active')) B.monter($('gqSlot'), x, true);
}
async function ouvrirNom(nom){   // depuis la recherche du haut, qui donne le nom de l'appli
  const r = companies[nom] && companies[nom][0], s = r && /:/.test(r.ticker || '') ? r.ticker : await tvResolveSymbol(nom).catch(() => null); if (s) return ouvrir(s, nom);
  mot = nom + ' : introuvable sur TradingView.'; dessine();
}
window.GRAPHIQUE_UI = { onShow, ouvrir, ouvrirNom, fiche, surveillance: async () => { await lireListes(); const s = mesListes().sur; if (!s) throw new Error(tvErr || 'Liste de surveillance introuvable'); return s; }, _st: () => ({ L, ui, Q, err, trouves, mot, pile, active: active() }) };
})();
