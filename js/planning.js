/* ============================================================
   PLANNING ET AVANCEMENT DES ANALYSES (2026-12-22, voir docs/cockpit.md)
   1) PLANNING des vidéos (page Programme, #plPlan) : le rythme de l'utilisateur est proposé tout seul (créneaux calculés, rien
      d'enregistré tant qu'il n'y touche pas). Enregistré : localStorage `wolfPlanning` { v, items:{id:{...}}, trash:[...] }.
   2) IDÉES de vidéo (#plIdees) : tirées de ses propres données, avec la raison. Rien d'inventé.
   3) AVANCEMENT (Accueil et fiche) : 6 étapes. `wolfAvancement` { v, co:{ '<symbole>': { nom, logo, debut, e:{v1,v2,dec,diapo}, sort } } }.
      « Mes prix » se coche tout seul quand un prix juste existe, « Décision » avec une fiche thèse, « Diaporama » avec des écrans d'Atelier.
   4) DEPUIS TA DERNIÈRE VISITE (Accueil) : `wolfVisite`, simple repère de ce navigateur (pas une donnée à sauvegarder).
   Les deux premières rubriques sont dans KEYS (js/stockage-fichier.js) : sauvegardées dans le fichier du PC.
   ============================================================ */
(function(){
'use strict';
const K = window.COCKPIT && COCKPIT.kit; if (!K) return;
const { esc, isNum, nf, sg, px, logo, tvLogo } = K, $ = id => document.getElementById(id);
const LP = 'wolfPlanning', LA = 'wolfAvancement', LV = 'wolfVisite';
const DAY = 864e5, p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), day = s => { const [y, m, j] = s.split('-').map(Number); return new Date(y, m - 1, j, 12); };
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); }, today = () => iso(new Date());
const monday = s => plus(s, -((day(s).getDay() + 6) % 7));
const fr = (s, o) => day(s).toLocaleDateString('fr-FR', o || { weekday: 'long', day: 'numeric', month: 'long' }), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const uid = () => 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let err = null, undo = null;
const lire = (k, vide) => { try { const x = JSON.parse(localStorage.getItem(k)); return x && typeof x === 'object' ? Object.assign(vide, x) : vide; } catch(e){ return vide; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); err = null; } catch(e){ err = 'Rien n’a été enregistré : ' + e.message; } };
const plan = () => lire(LP, { v: 1, items: {}, trash: [] }), avance = () => lire(LA, { v: 1, co: {} });

/* ======================= RYTHME ======================= */
const TYPES = { video: 'Vidéo', hebdo: 'Analyse hebdo', pf: 'Analyse du portefeuille', ia: 'Portefeuille IA', short: 'Short', autre: 'Autre' };
const ETATS = { idee: 'À préparer', prete: 'Prête à tourner', tournee: 'Tournée', publiee: 'Publiée', saute: 'Pas de vidéo' };
// Lundi et mercredi : une vidéo. Samedi : analyse hebdo. 1er lundi du mois : portefeuille. Deux semaines plus tard : portefeuille IA.
function creneaux(lundi, semaines){
  const out = [];
  for (let w = 0; w < semaines; w++){ const l = plus(lundi, w * 7), n = day(l).getDate();
    [[0, n <= 7 ? 'pf' : n >= 15 && n <= 21 ? 'ia' : 'video'], [2, 'video'], [5, 'hebdo']].forEach(([j, type]) => { const date = plus(l, j); out.push({ slot: date + '|' + type, date, type }); }); }
  return out;
}
function lignes(lundi, semaines){   // créneaux + ce qui est enregistré
  const its = Object.values(plan().items), t = today(), fin = plus(lundi, semaines * 7), pris = new Set(its.map(i => i.slot).filter(Boolean));
  return creneaux(lundi, semaines).filter(s => !pris.has(s.slot) && s.date >= t).map(s => Object.assign({ id: s.slot, etat: 'idee', vide: true }, s))
    .concat(its.filter(i => i.date >= lundi && i.date < fin)).sort((a, b) => a.date.localeCompare(b.date));
}
const titre = x => x.titre || x.nom || (x.vid && x.vid.g === 'tops' ? 'Opportunités et dangers' + (x.vid.divi ? ' : dividendes' : '') : x.type === 'video' ? 'Sujet à choisir' : TYPES[x.type] || 'Vidéo');
const finie = x => x.etat === 'publiee' || x.etat === 'saute';
function sauver(id, champs){   // id : élément existant, ou créneau « date|type » pas encore enregistré
  const P = plan(); let it = P.items[id];
  if (!it){ const s = /^\d{4}-\d\d-\d\d\|/.test(id || '') ? id : null, nid = uid(); it = P.items[nid] = { id: nid, slot: s, date: s ? s.slice(0, 10) : today(), type: s ? s.slice(11) : 'video', etat: 'idee', creeLe: new Date().toISOString() }; }
  const avant = it.etat; Object.assign(it, champs, { majLe: new Date().toISOString() }); ecrire(LP, P);
  if (it.sym && it.type !== 'short' && avant !== it.etat && (avant === 'publiee' || it.etat === 'publiee')) clore(it.sym, it.etat === 'publiee');
  return it.id;
}
function retirer(id){
  const P = plan(), it = P.items[id]; if (!it) return; delete P.items[id]; P.trash.unshift(Object.assign({}, it, { retireLe: new Date().toISOString() })); P.trash = P.trash.slice(0, 200); ecrire(LP, P);
  undo = { t: '« ' + titre(it) + ' » retirée du planning.', f: () => { const Q = plan(); Q.trash = Q.trash.filter(x => x.id !== id); Q.items[id] = it; ecrire(LP, Q); } };
}
const videoDe = sym => Object.values(plan().items).filter(i => i.sym === sym && i.type !== 'short' && i.etat !== 'saute').sort((a, b) => b.date.localeCompare(a.date))[0] || null;
function libre(){ return lignes(monday(today()), 12).find(x => x.vide && x.type === 'video' && x.date > today()) || null; }
function planifier(sym, nom, lg){
  const s = libre(); if (!s){ err = 'Aucun créneau libre dans les 12 prochaines semaines'; return; }
  const id = sauver(s.id, { sym, nom, logo: lg || null }); undo = { t: nom + ' : vidéo prévue le ' + fr(s.date) + '.', f: () => { const P = plan(); delete P.items[id]; ecrire(LP, P); } };
}

/* ======================= AVANCEMENT ======================= */
const ETAPES = [['v1', 'Présélection', 'Vague 1 avec Muse, rapide : je la garde ou pas'], ['v2', 'Analyse détaillée', 'Vague 2 avec Muse : le métier, les clients, les risques'], ['prix', 'Mes prix', 'Mes trois scénarios'],
  ['dec', 'Décision', 'J’achète si, je me trompe si'], ['diapo', 'Diaporama', 'Fabriqué par Claude'], ['video', 'Vidéo', 'Pas encore prévue']];
const AIDE = [['v1', 'Je clique sur « Je la garde ».'], ['v2', 'Je clique sur « C’est fait ».'], ['prix', 'Toute seule, dès que mon prix juste existe.'], ['dec', 'Toute seule quand une fiche thèse est rangée, ou « C’est fait ».'],
  ['diapo', 'Tout seul quand ses écrans sont dans l’appli, ou « C’est fait ».'], ['video', 'Toute seule quand je la passe en « Publiée » dans le planning.']];
const cle = sym => { try { return tvFullNameForTicker(sym) || null; } catch(e){ return null; } };
const etatU = sym => UNIVERS_UI.etats()[sym];
function etapes(sym, nom){
  const c = avance().co[sym] || {}, e = c.e || {}, N = [nom, c.nom, cle(sym)].filter(Boolean), some = f => N.some(n => { try { return f(n); } catch(x){ return false; } });
  const fair = UNIVERS_UI._state().fair, prix = !!(fair && fair.bySym && fair.bySym[sym]), these = !!window.FICHES_UI && some(n => FICHES_UI.fichesDe(n).length), ecr = !!(window.ATELIER_UI && ATELIER_UI.hasEcrans) && some(n => ATELIER_UI.hasEcrans(n)), v = videoDe(sym);
  const vu = prix && !c.debut;   // valorisée avant l'arrivée de ce suivi : les deux vagues sont derrière
  const ok = { v1: !!(e.v1 || e.v2 || vu), v2: !!(e.v2 || vu), prix, dec: !!e.dec || these, diapo: !!e.diapo || ecr, video: !!v && v.etat === 'publiee' };
  return ETAPES.map(([k, t, s]) => ({ k, t, ok: ok[k], main: !!e[k], v: k === 'video' ? v : null,
    s: k === 'video' && v ? (ok.video ? 'Publiée le ' : 'Prévue le ') + fr(v.date) : k === 'dec' && these ? 'Fiche thèse prête' : k === 'diapo' && ecr ? 'Écrans prêts dans l’Atelier' : e[k] ? 'Fait le ' + fr(e[k], { day: 'numeric', month: 'long' }) : s }));
}
function toucher(sym, f){ const A = avance(), c = A.co[sym] = Object.assign({ e: {} }, A.co[sym]); f(c); c.majLe = new Date().toISOString(); ecrire(LA, A); }
function commencer(sym, nom, lg){ toucher(sym, c => { if (nom) c.nom = nom; if (lg) c.logo = lg; c.debut = c.debut || today(); c.sort = null; }); UNIVERS_UI.setEtat(sym, 'analyse'); }
function cocher(sym, k, v){ toucher(sym, c => { if (v) c.e[k] = today(); else delete c.e[k]; }); }
function ecarter(sym, nom){ if (window.PIPELINE && PIPELINE.actif()){ PIPELINE.choisir(sym, 'Écartée'); return; }   // raison obligatoire : la fenêtre s'ouvre, le filtre de enCours suit l'état
  const av = etatU(sym) || null; toucher(sym, c => { c.sort = 'ecartee'; }); UNIVERS_UI.setEtat(sym, 'ecartee'); undo = { t: nom + ' écartée.', f: () => { toucher(sym, c => { c.sort = null; }); UNIVERS_UI.setEtat(sym, av); } }; }
function clore(sym, v){ toucher(sym, c => { c.sort = v ? 'finie' : null; }); if (v){ if (etatU(sym) === 'analyse') UNIVERS_UI.setEtat(sym, null); } else UNIVERS_UI.setEtat(sym, 'analyse'); }
function enCours(){
  const co = avance().co, U = UNIVERS_UI.etats();
  return [...new Set(Object.keys(co).filter(s => co[s].debut && !co[s].sort && U[s] !== 'ecartee').concat(Object.keys(U).filter(s => U[s] === 'analyse')))].map(sym => {
    const c = co[sym] || {}, i = UNIVERS_UI._info(sym), q = (COCKPIT._st.q || {})[sym] || i.q || {}, d = q.description;
    const nom = c.nom || (d ? UNIVERS_UI.short(d) : cle(sym) ? cle(sym) : sym.split(':')[1]), E = etapes(sym, nom), n = E.findIndex(x => !x.ok);
    return { sym, nom, logo: c.logo || tvLogo(i.logo || q.logoid || q['base-currency-logoid']), E, n: n < 0 ? 6 : n, maj: c.majLe || '' };
  }).sort((a, b) => b.maj.localeCompare(a.maj) || b.n - a.n);
}
const demande = (nom, v) => 'Diapo entreprise : fais le diaporama animé de ' + nom + (v ? ' pour la vidéo du ' + fr(v.date) : '') + ', dans Wolf Analysis, avec mes prix et mon analyse (skill wolf-diapo-entreprise).';
// Boutons de l'étape en cours. sym et nom sont portés par le bloc parent ([data-plco]).
function gestes(x, k, court){
  const b = (a, t, c) => `<button type="button" class="${c || (court ? 'pn-b' : 'ck-link')}" data-pl="${a}" data-k="${k}">${t}</button>`;
  if (k === 'v1') return b('ok', 'Je la garde', court ? 'pn-b main' : '') + b('non', 'Écarter');
  if (k === 'prix') return b('prix', 'Faire mes prix', court ? 'pn-b main' : '');
  if (k === 'diapo') return b('copie', 'Copier la demande pour Claude', court ? 'pn-b main' : '') + b('ok', 'C’est fait');
  if (k === 'video'){ const v = x.E.find(e => e.k === 'video').v; return v ? b('prog', 'Voir le planning') : b('plan', 'Planifier la vidéo', court ? 'pn-b main' : ''); }
  return b('ok', 'C’est fait', court ? 'pn-b main' : '');
}
// Bloc « Mon analyse » de la fiche (js/blocs.js) : liens = { cle: [[data-b, texte], …] } vers les pages existantes
function bloc(sym, nom, lg, liens){
  const E = etapes(sym, nom), n = E.findIndex(x => !x.ok), x = { E };
  return `<div class="bl-steps" data-plco="${esc(sym)}" data-nom="${esc(nom)}" data-logo="${esc(lg || '')}">${E.map((s, i) => `<div class="${s.ok ? 'ok' : i === n ? 'now' : ''}"><b>${s.ok ? '✓' : i + 1}</b><div><strong>${s.t}</strong><span>${s.s}</span>${(liens[s.k] || []).map(l => `<button type="button" class="ck-link" data-b="${l[0]}">${l[1]}</button>`).join('')}${s.ok ? (s.main ? `<button type="button" class="ck-link dim" data-pl="off" data-k="${s.k}">Décocher</button>` : '') : s.k === 'prix' ? '' : gestes(x, s.k)}</div></div>`).join('')}</div>${msg()}`;
}
const msg = () => (err ? `<p class="ck-note err" role="alert">${esc(err)}.</p>` : '') + (undo ? `<p class="pn-undo" role="status">${esc(undo.t)} ${undo.f ? '<button type="button" class="ck-link" data-pl="undo">↶ Annuler</button>' : ''}</p>` : '');

/* ======================= ACCUEIL : analyses en cours ======================= */
const an = document.createElement('section'); an.className = 'ck-card ck-w2'; an.id = 'plAnalyses';
const ui = { tout: false, add: false, q: '', hits: null, hErr: null, busy: false, open: null, aide: false, sem: 4, dec: 0, neuf: false };
function drawAn(){
  const pret = !!UNIVERS_UI._state().D, L = pret ? enCours() : [], V = ui.tout ? L : L.slice(0, 4);
  an.innerHTML = `<div class="ck-top"><h2>Mes analyses en cours${L.length ? ' (' + L.length + ')' : ''}</h2><button type="button" class="ck-link" data-pl="add">${ui.add ? 'Fermer' : 'Ajouter une entreprise'}</button></div>
    ${ui.add ? `<form class="pn-add" data-plform="add"><input type="search" name="q" value="${esc(ui.q)}" placeholder="Nom de l’entreprise" aria-label="Nom de l’entreprise" autocomplete="off"><button type="submit" class="pn-b main"${ui.busy ? ' disabled' : ''}>${ui.busy ? 'Recherche…' : 'Chercher'}</button></form>
      ${ui.hErr ? `<p class="ck-note err" role="alert">${esc(ui.hErr)}.</p>` : ui.hits ? (ui.hits.length ? `<div class="ck-chips pn-hits">${ui.hits.map(h => `<button type="button" class="ck-chip" data-pl="start" data-sym="${esc(h.symbol)}" data-nom="${esc(UNIVERS_UI.short(h.name || h.symbol))}" data-logo="${esc(h.logoid ? tvLogo(h.logoid) : '')}">${logo(tvLogo(h.logoid), h.name, 24)}${esc(UNIVERS_UI.short(h.name || h.symbol))}<small class="dim">${esc(h.symbol.split(':')[0])}</small></button>`).join('')}</div>` : '<p class="ck-note">Rien trouvé.</p>') : ''}` : ''}${msg()}
    ${!pret ? '<p class="ck-note" role="status">Lecture de tes analyses…</p>' : !L.length ? '<p class="dim" style="margin:0">Aucune analyse en cours. Ajoute une entreprise pour commencer sa présélection.</p>' : V.map(x => `<div class="pn-an" data-plco="${esc(x.sym)}" data-nom="${esc(x.nom)}" data-logo="${esc(x.logo || '')}">
      <button type="button" class="pn-co" data-open="${esc(x.sym)}">${logo(x.logo, x.nom, 36)}<span><b>${esc(x.nom)}</b><small>${x.n > 5 ? 'Terminée' : 'Étape ' + (x.n + 1) + ' sur 6 : ' + ETAPES[x.n][1]}</small></span></button>
      <span class="pn-bar" aria-hidden="true">${x.E.map((s, i) => `<i class="${s.ok ? 'ok' : i === x.n ? 'now' : ''}" title="${s.t}"></i>`).join('')}</span><span class="pn-g">${x.n > 5 ? '' : gestes(x, ETAPES[x.n][0], true)}</span></div>`).join('')}
    ${L.length > 4 ? `<button type="button" class="ck-link" data-pl="tout">${ui.tout ? 'Voir moins' : 'Voir les ' + L.length}</button>` : ''}
    <details class="pn-aide"${ui.aide ? ' open' : ''}><summary>Comment ça se coche ?</summary><p style="margin:12px 0 0">Une entreprise arrive ici avec « Ajouter une entreprise », ou « Je l’analyse » dans Entreprises.</p><dl>${AIDE.map(([k, t]) => `<dt>${ETAPES.find(e => e[0] === k)[1]}</dt><dd>${t}</dd>`).join('')}</dl><p class="dim small">Un prix juste mis avant ce suivi : les deux premières étapes comptent comme faites.</p></details>`;
}
an.addEventListener('toggle', e => { if (e.target.classList.contains('pn-aide')) ui.aide = e.target.open; }, true);

/* ======================= ACCUEIL : depuis ta dernière visite ======================= */
let visite = null;
function voir(infos, extra){   // infos : entreprises avec un prix juste ; extra : { sym: cours lus par l'Accueil }
  const q = {}; infos.forEach(i => { if (i.q && isNum(i.q.close) && isNum(i.ecart)) q[i.sym] = [i.q.close, i.ecart < 0 ? 1 : 0]; });
  if (!Object.keys(q).length) return;
  const now = Date.now(), S = lire(LV, { ref: null, cur: null }); if (S.cur && now - S.cur.at > 4 * 36e5) S.ref = S.cur;   // plus de 4 h d'absence = nouvelle visite
  S.cur = { at: now, q }; try { localStorage.setItem(LV, JSON.stringify(S)); } catch(e){}
  if (!S.ref){ visite = { premiere: true }; return; }
  const by = {}; infos.forEach(i => { by[i.sym] = i; }); const L = [], vus = new Set(), add = (sym, t, c) => { if (!vus.has(sym)){ vus.add(sym); L.push({ sym, t, c, i: by[sym] }); } };
  const ch = s => S.ref.q[s] && q[s] ? (q[s][0] / S.ref.q[s][0] - 1) * 100 : null, K2 = Object.keys(q).filter(s => S.ref.q[s] && Math.abs(ch(s)) < 60);   // au-delà : division d'actions probable
  Object.keys(extra).forEach(s => { const d = extra[s] && extra[s].earnings_release_date; if (d * 1000 > S.ref.at && d * 1000 < now) add(s, 'A publié ses résultats', 'or'); });
  K2.filter(s => q[s][1] && !S.ref.q[s][1]).forEach(s => add(s, 'Passe sous mon prix juste', 'pos'));
  K2.filter(s => !q[s][1] && S.ref.q[s][1]).forEach(s => add(s, 'Repasse au-dessus de mon prix juste', 'neg'));
  K2.filter(s => Math.abs(ch(s)) >= 5).sort((a, b) => Math.abs(ch(b)) - Math.abs(ch(a))).forEach(s => add(s, sg(ch(s)) + '\u00a0% depuis ta visite', ch(s) > 0 ? 'pos' : 'neg'));
  visite = { at: S.ref.at, L, q: extra };
}
function cardVisite(){
  const v = visite, nomDe = x => UNIVERS_UI.short((x.i && x.i.name) || (v.q[x.sym] && v.q[x.sym].description) || x.sym.split(':')[1]), lg = x => { const q = v.q[x.sym] || {}; return tvLogo((x.i && x.i.logo) || q.logoid || q['base-currency-logoid']); };
  return `<section class="ck-card ck-w1"><h2>Depuis ta dernière visite</h2>${!v ? '<p class="ck-note" role="status">Comparaison des cours…</p>' : v.premiere ? '<p class="dim" style="margin:0">Je note les cours d’aujourd’hui. À ta prochaine visite, tu verras ici ce qui a changé.</p>'
    : `<p class="dim" style="margin:0 0 8px">Le ${new Date(v.at).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${new Date(v.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>${v.L.length ? v.L.slice(0, 6).map(x => `<button type="button" class="ck-res-l pn-v" data-open="${esc(x.sym)}">${logo(lg(x), nomDe(x), 30)}<span><b>${esc(nomDe(x))}</b><small class="${x.c}">${x.t}</small></span></button>`).join('') + (v.L.length > 6 ? `<p class="dim small">et ${v.L.length - 6} autres</p>` : '') : '<p style="margin:0">Rien d’important n’a changé.</p>'}`}</section>`;
}

/* ======================= PROGRAMME : planning ======================= */
const etatTag = x => `<span class="pn-e ${x.etat}">${ETATS[x.etat] || ''}</span>`;
function form(x){
  const noms = [...new Set((UNIVERS_UI._state().D ? UNIVERS_UI._state().D.familles.flatMap(f => f.symbols) : []).concat(Object.keys(avance().co)).map(s => nomSym(s)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  return `<form class="pn-form" data-plform="item" data-id="${esc(x.id)}"><label>Sujet<input name="titre" value="${esc(x.titre || '')}" placeholder="${esc(x.type === 'video' ? 'Ex. Pourquoi cette chute est une chance' : TYPES[x.type])}"></label>
    <label>Entreprise (facultatif)<input name="nom" list="pnNoms" value="${esc(x.nom || '')}" autocomplete="off"><datalist id="pnNoms">${noms.map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
    <label>Date de publication<input type="date" name="date" required value="${x.date}"></label><label>Type<select name="type">${Object.keys(TYPES).map(k => `<option value="${k}"${x.type === k ? ' selected' : ''}>${TYPES[k]}</option>`).join('')}</select></label>
    ${Object.keys(minis()).length ? `<fieldset class="pn-w pc-pick"><legend>Miniature</legend><label><input type="radio" name="mini" value=""${x.mini && minis()[x.mini] ? '' : ' checked'}><span>Aucune</span></label>${Object.entries(minis()).sort((a, b) => (b[0] === x.mini) - (a[0] === x.mini) || (b[1].updatedAt || '').localeCompare(a[1].updatedAt || '')).slice(0, 12).map(([id, m]) => `<label title="${esc(m.title || '')}"><input type="radio" name="mini" value="${esc(id)}"${id === x.mini ? ' checked' : ''}><img src="${esc(m.preview || '')}" alt="${esc(m.title || 'Miniature')}"></label>`).join('')}</fieldset>` : ''}
    <label class="pn-w">Notes<textarea name="note" rows="2">${esc(x.note || '')}</textarea></label>
    <div class="pn-w pn-et" role="group" aria-label="Avancement">${Object.keys(ETATS).map(k => `<button type="button" data-pl="etat" data-k="${k}" aria-pressed="${x.etat === k}">${ETATS[k]}</button>`).join('')}</div>
    <div class="pn-w pn-act"><button type="submit" class="pn-b main">Enregistrer</button><button type="button" class="pn-b" data-pl="ferme">Fermer</button>${x.sym ? `<button type="button" class="pn-b" data-open="${esc(x.sym)}">Ouvrir la fiche</button><button type="button" class="pn-b" data-pl="copieV">Copier la demande pour Claude</button>` : ''}${x.mini && minis()[x.mini] ? '<button type="button" class="pn-b" data-pl="mini">Ouvrir la miniature</button>' : ''}${x.vide || x.neuf ? '' : '<button type="button" class="pn-b" data-pl="retire">Retirer</button>'}</div></form>`;
}
function nomSym(s){ const c = avance().co[s]; if (c && c.nom) return c.nom; const i = UNIVERS_UI._info(s); return i.q && i.q.description ? UNIVERS_UI.short(i.q.description) : null; }
function symNom(n){ const t = String(n || '').trim().toLowerCase(); if (!t) return null; const D = UNIVERS_UI._state().D; return (D ? D.familles.flatMap(f => f.symbols) : []).concat(Object.keys(avance().co)).find(s => (nomSym(s) || '').toLowerCase() === t) || null; }
/* CALENDRIER (2026-12-22, « ça ressemble pas à un calendrier ») : une ligne par semaine, lundi à dimanche. Une vidéo = une case avec sa
   miniature (Studio), sinon le logo. Clic = ouvrir, clic sur un jour vide = ajouter, glisser = changer la date. */
const minis = () => (window.STUDIO_UI && STUDIO_UI.minis && STUDIO_UI.minis()) || {};
const vign = x => { const m = x.mini && minis()[x.mini]; return m && m.preview ? `<img class="pc-m" src="${esc(m.preview)}" alt="Miniature">` : ''; };
const item = id => { const i = plan().items[id]; if (i) return i; return /^\d{4}-\d\d-\d\d\|/.test(id || '') ? { id, slot: id, date: id.slice(0, 10), type: id.slice(11), etat: 'idee', vide: true } : null; };
const enVideo = id => { const x = item(id); return !!x && x.type !== 'short'; };
const pubDe = x => { const p = x.vide && x.type === 'video' || x.type === 'short' || !window.VIDEO_UI ? '' : VIDEO_UI.pubDe(x); return p ? `<small class="pc-pub">Pub : ${esc(p)}</small>` : ''; };
function puce(x){
  const E = x.sym && !finie(x) ? etapes(x.sym, x.nom).filter(e => e.ok).length : null, v = vign(x), t = titre(x);
  return `<button type="button" class="pc-e ${x.vide ? 'vide' : x.etat}${ui.open === x.id ? ' open' : ''}" data-pl="open" data-id="${esc(x.id)}" aria-expanded="${ui.open === x.id}"${finie(x) ? '' : ' draggable="true"'}>${v || (x.sym || x.nom ? logo(x.logo, x.nom, 30) : '')}<b>${esc(t)}</b><small>${esc(t === TYPES[x.type] ? '' : TYPES[x.type])}${E != null ? (t === TYPES[x.type] ? '' : ', ') + 'analyse ' + E + ' sur 6' : ''}</small>${pubDe(x)}${x.vide ? '' : etatTag(x)}</button>`;
}
function semaine(a, R, w){
  const t = today(), o = R.find(x => x.id === ui.open), neuf = ui.neuf && ui.neuf >= a && ui.neuf < plus(a, 7);
  return `<section class="pc-w"><h2>${w === 0 ? 'Cette semaine' : w === 1 ? 'Semaine prochaine' : 'Semaine du ' + fr(a, { day: 'numeric', month: 'long' })}</h2><div class="pc-g">${[0, 1, 2, 3, 4, 5, 6].map(n => { const d = plus(a, n), L = R.filter(x => x.date === d);
    return `<div class="pc-d${d === t ? ' now' : ''}${d < t ? ' past' : ''}${L.length ? '' : ' rien'}" data-jour="${d}"><h3><span>${cap(fr(d, { weekday: 'short' }).replace('.', ''))}</span> ${fr(d, { day: 'numeric', month: 'short' })}</h3>${L.map(puce).join('')}${d >= t ? `<button type="button" class="pc-add" data-pl="neuf" data-jour="${d}" aria-label="Ajouter le ${fr(d)}">+</button>` : ''}</div>`; }).join('')}</div>
    ${o ? `<div class="ck-card pc-f"><h3>${esc(titre(o))}, ${fr(o.date)}</h3>${form(o)}</div>` : ''}${neuf ? `<div class="ck-card pc-f"><h3>Ajouter le ${fr(ui.neuf)}</h3>${form({ id: '_neuf', neuf: true, type: 'video', etat: 'idee', date: ui.neuf })}</div>` : ''}</section>`;
}
let mBusy = false;
function drawPlan(){
  const el = $('plPlan'); if (!el) return;
  if (!mBusy && window.STUDIO_UI && STUDIO_UI.minis && !STUDIO_UI.minis()){ mBusy = true; STUDIO_UI.ensure().catch(() => {}).then(() => { if (STUDIO_UI.minis() && actif('pageYoutube') && !document.querySelector('.pn-form')) drawPlan(); }); }
  const t = today(), l0 = plus(monday(t), ui.dec * 7), L = lignes(l0, ui.sem), retard = Object.values(plan().items).filter(i => i.date < t && i.date >= plus(t, -45) && !finie(i)).sort((a, b) => a.date.localeCompare(b.date)), nx = lignes(monday(t), 4).find(x => x.date >= t && !finie(x));
  const quand = x => { const n = Math.round((day(x.date) - day(t)) / DAY); return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : 'dans ' + n + ' jours'; };
  const m0 = cap(fr(l0, { month: 'long', year: 'numeric' })), m1 = cap(fr(plus(l0, ui.sem * 7 - 1), { month: 'long', year: 'numeric' }));
  const hors = ui.open && !L.some(x => x.id === ui.open) ? plan().items[ui.open] : null;
  el.innerHTML = `<div class="ck-page"><header class="pl-head"><div><h1>Mon planning</h1><p class="dim">Clique sur une vidéo pour ouvrir sa fiche, sur un jour pour en ajouter une. Glisse une case pour changer sa date.</p></div><div class="pc-nav"><button type="button" class="pn-b" data-pl="dec" data-k="-4" aria-label="Quatre semaines avant">‹</button><b>${m0 === m1 ? m0 : m0.replace(/ \d{4}$/, m0.slice(-4) === m1.slice(-4) ? '' : '$&') + ' à ' + m1.toLowerCase()}</b><button type="button" class="pn-b" data-pl="dec" data-k="4" aria-label="Quatre semaines après">›</button>${ui.dec ? '<button type="button" class="pn-b" data-pl="dec" data-k="0">Aujourd’hui</button>' : ''}</div></header>${msg()}
    ${nx ? `<section class="ck-card gold bl-go"><div class="pc-nx">${vign(nx)}<div><h2>Prochaine : ${esc(titre(nx))}</h2><p>${cap(fr(nx.date))}, ${quand(nx)}.${nx.type === 'hebdo' ? ' À tourner vendredi soir ou samedi matin.' : ''}</p></div></div><button type="button" class="bl-main" data-pl="open" data-id="${esc(nx.id)}" data-va="1">${nx.vide && nx.type === 'video' ? 'Choisir le sujet' : 'Ouvrir'}</button></section>` : ''}
    ${retard.length ? `<section class="ck-card pl-card"><h2>Date passée : où en es-tu ?</h2><div class="pc-g">${retard.map(x => `<div class="pc-d"><h3>${fr(x.date, { day: 'numeric', month: 'short' })}</h3>${puce(x)}</div>`).join('')}</div>${hors ? `<div class="pc-f">${form(hors)}</div>` : ''}</section>` : ''}
    ${Array.from({ length: ui.sem }, (_, w) => { const a = plus(l0, w * 7), b = plus(a, 7); return semaine(a, L.filter(x => x.date >= a && x.date < b && !retard.includes(x)), w + ui.dec); }).join('')}</div>`;
}
document.addEventListener('dragstart', e => { const b = e.target.closest && e.target.closest('#plPlan .pc-e[draggable]'); if (b){ e.dataTransfer.setData('text/x-wolf-plan', b.dataset.id); e.dataTransfer.effectAllowed = 'move'; } });
const jourDe = e => e.dataTransfer && [...e.dataTransfer.types].includes('text/x-wolf-plan') && e.target.closest ? e.target.closest('#plPlan [data-jour]:not(button)') : null;
document.addEventListener('dragover', e => { const d = jourDe(e); document.querySelectorAll('.pc-d.ici').forEach(x => { if (x !== d) x.classList.remove('ici'); }); if (d){ e.preventDefault(); d.classList.add('ici'); } });
document.addEventListener('drop', e => { const d = jourDe(e); if (!d) return; e.preventDefault(); deplacer(e.dataTransfer.getData('text/x-wolf-plan'), d.dataset.jour); redraw(); });
function deplacer(id, date){
  const it = plan().items[id], de = it ? it.date : id.slice(0, 10); if (!date || date === de) return;
  const n = sauver(id, { date }); undo = { t: '« ' + titre(plan().items[n]) + ' » passe au ' + fr(date) + '.', f: () => { if (it) sauver(n, { date: de }); else { const P = plan(); delete P.items[n]; ecrire(LP, P); } } };
}
/* Miniature du Studio reliée à une vidéo du planning. Une date vide délie la miniature, la vidéo reste au planning. */
const parMini = id => Object.values(plan().items).find(i => i.mini === id) || null;
function lierMini(id, titreM, date){
  const a = parMini(id);
  if (!date){ if (a){ sauver(a.id, { mini: null }); return 'Miniature retirée du planning. La vidéo y reste.'; } return ''; }
  if (a){ if (a.date !== date) sauver(a.id, { date }); return 'Au planning le ' + fr(date) + '.'; }
  const l = lignes(monday(date), 1).filter(x => x.date === date && x.type !== 'short' && !x.mini && !finie(x)), x = l.find(y => !y.vide) || l[0], c = { mini: id }; if (!x || (!x.titre && !x.nom)) c.titre = titreM;
  sauver(x ? x.id : null, x ? c : Object.assign(c, { date, type: 'video' })); return 'Ajoutée au planning le ' + fr(date) + '.';
}

/* ======================= PROGRAMME : idées ======================= */
let idees = null, iErr = null, iBusy = false;
async function chargerIdees(force){
  if (iBusy || (idees && !force)) return; iBusy = true; iErr = null; drawIdees();
  try {
    await BLOCS._base(); await MP_UI.ready().catch(() => {}); const D = UNIVERS_UI._state().D, co = avance().co, syms = [...new Set(D.familles.flatMap(f => f.symbols).concat(Object.keys(co)))]; await BLOCS._quotes(syms);
    const now = Date.now(), dep = new Set(((UNIVERS_UI.changes() || { list: [] }).list).filter(x => x.to === 'acheter').map(x => x.sym)), M = MP_UI._state().D, ops = M ? ((M.accounts.wolf || {}).ops || []).filter(o => o.symbol && /achat|vente|buy|sell/i.test(o.type || '') && Date.parse(o.date) > now - 21 * DAY) : [];   // Wolf Portfolio seulement : le reste est privé
    idees = BLOCS._rows(syms.filter(s => BLOCS._Q[s])).filter(r => r.etat !== 'Écartée').map(r => {
      const R = [], q = r.q, d = q.earnings_release_next_date * 1000, w = q['Perf.W'], op = ops.filter(o => o.symbol === r.sym).pop(), E = etapes(r.sym, r.nom);
      if (co[r.sym] && co[r.sym].debut && E[1].ok && E[2].ok) R.push([100, 'Analyse prête, aucune vidéo prévue']);
      if (op) R.push([80, /vente|sell/i.test(op.type) ? 'Je viens d’en vendre' : 'Je viens d’en acheter']);
      if (d > now && d < now + 12 * DAY) R.push([r.held ? 75 : 45, 'Résultats le ' + new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })]);
      if (isNum(w) && Math.abs(w) >= 8) R.push([(r.f || r.held ? 50 : 20) + Math.min(20, Math.abs(w)), sg(w) + '\u00a0% cette semaine']);
      if (dep.has(r.sym)) R.push([65, 'Vient de passer dans ma zone d’achat']);
      if (isNum(r.ecart) && r.ecart < -0.1) R.push([30 + Math.min(25, -r.ecart * 50), nf(-r.ecart * 100, 0) + '\u00a0% sous mon prix juste']);
      return { r, R: R.sort((a, b) => b[0] - a[0]), n: R.reduce((s, x) => s + x[0], 0) };
    }).filter(x => x.R.length).sort((a, b) => b.n - a.n);
  } catch(e){ iErr = e.message; }
  iBusy = false; drawIdees();
}
function drawIdees(){
  const el = $('plIdees'); if (!el) return;
  const pris = new Set(Object.values(plan().items).filter(i => i.sym && i.etat !== 'saute' && i.type !== 'short' && i.date > plus(today(), -60)).map(i => i.sym)), L = (idees || []).filter(x => !pris.has(x.r.sym)).slice(0, 8), s = libre();
  el.innerHTML = `<div class="ck-page"><section class="ck-card pl-card"><h2>Idées de vidéo</h2><p class="dim" style="margin:0 0 10px">Tirées de tes prix, de tes positions et de l’actualité des cours.${s ? ' « Planifier » la place le ' + fr(s.date) + '.' : ''}</p>${iErr ? `<p class="ck-note err">Idées indisponibles : ${esc(iErr)}. <button type="button" class="ck-link" data-pl="idees">Réessayer</button></p>` : iBusy || !idees ? '<p class="ck-note" role="status">Recherche des idées…</p>' : L.length ? L.map(x => `<div class="pn-i"><button type="button" class="pn-co" data-open="${esc(x.r.sym)}">${logo(x.r.logo, x.r.nom, 36)}<span><b>${esc(x.r.nom)}</b><small>${x.R.slice(0, 3).map(y => y[1]).join(', ')}</small></span></button><button type="button" class="pn-b" data-pl="idee" data-sym="${esc(x.r.sym)}" data-nom="${esc(x.r.nom)}" data-logo="${esc(x.r.logo || '')}">Planifier</button></div>`).join('') : '<p style="margin:0">Aucune idée nouvelle pour l’instant.</p>'}</section></div>`;
}

/* ======================= CLICS ======================= */
const actif = id => { const p = $(id); return p && p.classList.contains('active'); };
function redraw(){ if (actif('pageAccueil')) drawAn(); if (actif('pageYoutube')){ drawPlan(); drawIdees(); } if (actif('pageAnalyse') && window.BLOCS) BLOCS.fiche(typeof activeCompany !== 'undefined' ? activeCompany : null); }
function lireForm(f){ const v = n => f.elements[n].value.trim(), nom = v('nom'), sym = symNom(nom), old = plan().items[f.dataset.id] || {}, meme = nom && nom === old.nom; const i = sym ? UNIVERS_UI._info(sym) : null, c = sym ? avance().co[sym] : null;
  const R = f.querySelector('[name=mini]:checked'), mi = R ? R.value || null : old.mini || null; return { mini: mi, titre: v('titre'), nom: nom || null, sym: sym || (meme ? old.sym : null) || null, logo: (i && i.logo ? tvLogo(i.logo) : c && c.logo) || (meme ? old.logo : null) || null, date: v('date') || old.date || today(), type: v('type'), note: v('note') }; }
async function copier(t){ try { await navigator.clipboard.writeText(t); undo = { t: 'Demande copiée : colle-la dans Claude.' }; } catch(e){ undo = { t: 'Copie refusée par le navigateur. Demande à recopier : ' + t }; } }
const PLACES = ['EURONEXT', 'NYSE', 'NASDAQ', 'XETR', 'LSE', 'SIX', 'MIL', 'BME', 'OMXSTO', 'OMXCOP', 'OMXHEX', 'OSL', 'TSX', 'TSE', 'HKEX', 'VIE'];   // grandes places d'abord : pas dix fois la même action
let tU = null;
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-pl]'); if (!b) return;
  const d = b.dataset, a = d.pl, h = b.closest('[data-plco]'), sym = d.sym || (h && h.dataset.plco), nom = d.nom || (h && h.dataset.nom), lg = d.logo || (h && h.dataset.logo) || null, f = b.closest('form');
  if (a !== 'undo') undo = null;
  if (a === 'undo'){ const u = undo; undo = null; if (u && u.f) u.f(); }
  else if (a === 'ok'){ if (!(avance().co[sym] || {}).debut) commencer(sym, nom, lg); cocher(sym, d.k, true); }
  else if (a === 'off') cocher(sym, d.k, false);
  else if (a === 'non') ecarter(sym, nom);
  else if (a === 'start'){ commencer(sym, nom, lg); ui.add = false; ui.q = ''; ui.hits = null; }
  else if (a === 'prix'){ K.openCompany(sym, 'pageValorisation', nom); return; }
  else if (a === 'plan' || a === 'idee') planifier(sym, nom, lg);
  else if (a === 'prog'){ K.go('pageYoutube'); return; }
  else if (a === 'copie') await copier(demande(nom, videoDe(sym)));
  else if (a === 'copieV'){ const x = plan().items[f.dataset.id]; await copier(demande(x.nom, x)); }
  else if (a === 'add'){ ui.add = !ui.add; ui.hits = null; ui.hErr = null; }
  else if (a === 'tout') ui.tout = !ui.tout;
  else if (a === 'open' && window.VIDEO_UI && enVideo(d.id)){ VIDEO_UI.ouvrir(d.id); return; }   // une vidéo s'ouvre dans sa fiche (Ma vidéo) ; un short garde son petit formulaire
  else if (a === 'open'){ ui.open = ui.open === d.id && !d.va ? null : d.id; ui.neuf = false; if (d.va) ui.dec = 0; }
  else if (a === 'neuf'){ ui.neuf = ui.neuf === d.jour ? false : d.jour; ui.open = null; }
  else if (a === 'dec'){ ui.dec = +d.k ? ui.dec + +d.k : 0; ui.open = null; ui.neuf = false; }
  else if (a === 'mini'){ STUDIO_UI.openMini(plan().items[f.dataset.id].mini); return; }
  else if (a === 'ferme'){ ui.open = null; ui.neuf = false; }
  else if (a === 'etat'){ ui.open = sauver(f.dataset.id === '_neuf' ? null : f.dataset.id, Object.assign(lireForm(f), { etat: d.k })); ui.neuf = false; }
  else if (a === 'retire'){ retirer(f.dataset.id); ui.open = null; }
  else if (a === 'idees'){ chargerIdees(true); return; }
  redraw();
  if ((a === 'open' && ui.open) || (a === 'neuf' && ui.neuf)){ const o = document.querySelector('.pc-f'); if (o) o.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  if (a === 'add' && ui.add){ const i = an.querySelector('input'); if (i) i.focus(); }
  clearTimeout(tU); if (undo) tU = setTimeout(() => { undo = null; if (!document.querySelector('.pn-form,.pn-add')) redraw(); }, 12000);
});
document.addEventListener('submit', async e => {
  const f = e.target.closest && e.target.closest('[data-plform]'); if (!f) return; e.preventDefault();
  if (f.dataset.plform === 'item'){ const id = f.dataset.id; undo = null; sauver(id === '_neuf' ? null : id, lireForm(f)); ui.open = null; ui.neuf = false; redraw(); return; }
  ui.q = f.elements.q.value.trim(); if (!ui.q) return; ui.busy = true; ui.hErr = null; ui.hits = null; drawAn();
  try { const r = await fetch('/api/tv/search?q=' + encodeURIComponent(ui.q.slice(0, 50)), { cache: 'no-store' }), j = await r.json(); if (!j.ok) throw new Error(j.error || 'réponse ' + r.status); const R = j.results || [], P = R.filter(x => PLACES.includes(x.symbol.split(':')[0])); ui.hits = (P.length ? P : R).slice(0, 5); } catch(x){ ui.hErr = 'Recherche impossible : ' + x.message; }
  ui.busy = false; drawAn();
});
// Ouvrir une entreprise depuis le planning ou les idées (l'Accueil et la fiche gèrent déjà data-open)
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#plPlan [data-open],#plIdees [data-open]'); if (b){ e.stopPropagation(); K.openCompany(b.dataset.open, 'pageAnalyse', nomSym(b.dataset.open)); } }, true);
let annexe = false;
// Ce dont la fiche « Ma vidéo » a besoin (js/parcours-video.js) : une vidéo = un élément du planning, réglages rangés dans `vid`
const prochaines = () => lignes(plus(monday(today()), -14), 8).filter(x => x.type !== 'short' && x.etat !== 'saute');
window.PLANNING = { videoDe, item, prochaines, titre, sauver, retirer, fr, today, ETATS, err: () => err,
  monter(ph){ if (!annexe){ annexe = true; Promise.all([window.FICHES_UI ? FICHES_UI.load().catch(() => {}) : null, window.ATELIER_UI ? ATELIER_UI.ensure().catch(() => {}) : null]).then(() => { if (actif('pageAccueil') && !ui.add) drawAn(); }); } if (!ui.add || !an.innerHTML) drawAn(); ph.replaceWith(an); },
  cardVisite, voir, bloc, lierMini, dateMini: id => (parMini(id) || {}).date || '', etapes, commencer, ecarter, clore, page(){ drawPlan(); drawIdees(); chargerIdees(); }, _test: { creneaux, lignes, sauver, retirer, deplacer, enCours, plan, avance, libre }
};
})();
