/* ============================================================
   PIPELINE (2026-12-23, voir docs/pipeline.md) : où en est chaque entreprise, et quoi décider.
   1) MOTEUR sans affichage : window.PIPELINE_ENGINE (tests : tests/pipeline.test.html).
   2) INTERFACE : window.PIPELINE. Bandeau « Décision » de la fiche, barre d'états et mise en place dans Wolf Univers, export TradingView.
   Données : localStorage `wolfPipeline` (dans KEYS, donc copié dans le fichier du PC) :
   { v, applique, co:{ '<symbole>': { nom, etat, prive?, hist:[{at, de, a, raison, src}], zone:{bas, haut}|null, invalidation, resultats, liens:{fiche, diapo, video}, mail:true|false|null, note } } }
   La THÈSE (achete_si, trompe_si, decision, raisons, surveille) n'est PAS ici : elle vit dans le store « theses » (js/theses.js), un seul endroit.
   RÈGLES : valeur absente = null, affichée « à renseigner » ; la décision ne change jamais l'état toute seule ; « Écartée » exige une raison.
   VIE PRIVÉE : une entreprise en « Suivi » seulement grâce au PEA ou au CTO porte `prive` et s'affiche « Univers » tant que le code n'est pas entré.
   ============================================================ */
(function(){
'use strict';
const ETATS = ['Univers', 'Surveillance', 'À analyser', 'Tri vitesse 1', 'Dossier vitesse 2', 'Valorisée', 'Fiche et diapo', 'Vidéo', 'Suivi', 'Écartée'];
// À l'écran, l'état « Univers » se lit « Pas commencée » : il était confondu avec la liste Wolf Univers entière (2026-12-23). Le nom enregistré ne change pas.
const lib = e => e === 'Univers' ? 'Pas commencée' : e;
const COUL = { 'Univers': '#6B7278', 'Surveillance': '#E0AE4A', 'À analyser': '#9DB7D5', 'Tri vitesse 1': '#5FB3D9', 'Dossier vitesse 2': '#4A7FE0', 'Valorisée': '#C9A2F2', 'Fiche et diapo': '#F28CC0', 'Vidéo': '#F6932F', 'Suivi': '#7FC6A4', 'Écartée': '#EC9483' };
const MOTS = ['Acheter', 'Attendre', 'Écarter'], CLES = ['achete_si', 'trompe_si', 'decision', 'raisons', 'surveille'], K_OK = ['ca', 'marge', 'dette', 'fcf', 'div', 'roic'], VERIF = 'À VÉRIFIER';
const isNum = v => typeof v === 'number' && isFinite(v), copie = x => JSON.parse(JSON.stringify(x)), objet = x => !!x && typeof x === 'object' && !Array.isArray(x);
const dateOk = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s;

/* ======================= MOTEUR ======================= */
// Banque ou assureur selon le métier TradingView. Un courtier d'assurance ne porte pas le risque : il n'en est pas un. null = métier inconnu.
const financier = industrie => !industrie ? null : /bank|insurance/i.test(industrie) && !/broker/i.test(industrie);

// Texte collé -> thèse aux clés exactes. Tout ce qui sort des règles est refusé en bloc, avec toutes les raisons : rien n'est jeté ni corrigé.
function lireThese(texte, fin){
  let o = texte;
  if (typeof texte === 'string'){
    let t = texte.trim().replace(/^```\w*\s*|\s*```$/g, '').trim().replace(/,\s*$/, ''); if (!t) return { ok: false, erreurs: ['Rien à lire : colle le bloc de ta fiche.'] };
    if (t[0] !== '{') t = '{' + t + '}';
    try { o = JSON.parse(t); } catch(e){ return { ok: false, erreurs: ['Texte illisible : il manque sans doute un guillemet, une virgule ou un crochet.'] }; }
  }
  if (!objet(o)) return { ok: false, erreurs: ['Ce texte n’est pas un bloc de fiche thèse.'] };
  const E = [], vide = v => v == null, T = { achete_si: [], trompe_si: '', decision: null, raisons: [], surveille: [] };
  Object.keys(o).filter(k => !CLES.includes(k)).forEach(k => E.push(`Rubrique « ${k} » inconnue. Rubriques acceptées : ${CLES.join(', ')}.`));
  [['achete_si', 'conditions'], ['raisons', 'raisons']].forEach(([k, l]) => { const v = o[k]; if (vide(v)) return;
    if (!Array.isArray(v) || v.some(x => typeof x !== 'string' || !x.trim())) E.push(`« ${k} » doit être une liste de phrases.`);
    else if (v.length > 3) E.push(`« ${k} » a ${v.length} ${l}, 3 au maximum.`);
    else if (v.some(x => /\n/.test(x))) E.push(`« ${k} » : une phrase par ligne, sans retour à la ligne à l’intérieur.`);
    else T[k] = v.slice(); });
  if (!vide(o.trompe_si)){ if (typeof o.trompe_si !== 'string') E.push('« trompe_si » doit être une phrase.'); else T.trompe_si = o.trompe_si; }
  if (!vide(o.decision)){ const d = o.decision;
    if (!objet(d)) E.push('« decision » doit contenir « mot » et « texte ».');
    else if (!MOTS.includes(d.mot)) E.push(`Décision « ${d.mot == null ? '' : d.mot} » refusée. Mots acceptés : ${MOTS.join(', ')}.`);
    else if (d.texte != null && typeof d.texte !== 'string') E.push('Le texte de la décision doit être une phrase.');
    else if (Object.keys(d).some(k => k !== 'mot' && k !== 'texte')) E.push('« decision » accepte seulement « mot » et « texte ».');
    else T.decision = { mot: d.mot, texte: d.texte || '' }; }
  if (!vide(o.surveille)){ const L = o.surveille, vus = new Set();
    if (!Array.isArray(L)) E.push('« surveille » doit être une liste.');
    else {
      if (L.length > 3) E.push(`« surveille » a ${L.length} entrées, 3 au maximum.`);
      L.forEach(c => { if (!objet(c)){ E.push('Chaque entrée de « surveille » doit contenir « k » et « limite ».'); return; }
        if (!K_OK.includes(c.k)) E.push(`Chiffre « ${c.k == null ? '' : c.k} » inconnu dans « surveille ». Acceptés : ${K_OK.join(', ')}.`);
        else if (vus.has(c.k)) E.push(`« ${c.k} » est présent deux fois dans « surveille ».`);
        if (c.k === 'dette' && fin !== false) E.push(fin === true ? '« dette » n’a pas de sens pour une banque ou un assureur : retire cette entrée.' : '« dette » refusée : le métier de l’entreprise est inconnu, impossible de vérifier que ce n’est ni une banque ni un assureur.');
        if (!isNum(c.limite) && c.limite !== VERIF) E.push(`La limite de « ${c.k} » doit être un nombre, ou « ${VERIF} ».`);
        if (Object.keys(c).some(k => k !== 'k' && k !== 'limite')) E.push(`L’entrée « ${c.k} » accepte seulement « k » et « limite ».`);
        vus.add(c.k); });
      if (!E.length) T.surveille = L.map(c => ({ k: c.k, limite: c.limite }));
    } }
  return E.length ? { ok: false, erreurs: E } : { ok: true, these: T, vides: CLES.filter(k => Array.isArray(T[k]) ? !T[k].length : !T[k]) };
}

// Classement automatique. ctx : { syms, noms, held, prives, fiches, prix, zones : Set, anciens:{sym:'analyse'|'ecartee'} }
function migrer(ctx){
  const has = (s, x) => !!(s && s.has(x)), out = {};
  [...new Set(ctx.syms)].forEach(s => {
    const a = (ctx.anciens || {})[s]; let etat = 'Univers', raison = 'aucune donnée dans l’appli', prive = false;
    if (has(ctx.held, s)){ etat = 'Suivi'; raison = 'en portefeuille'; prive = has(ctx.prives, s); }
    else if (a === 'ecartee'){ etat = 'Écartée'; raison = 'déjà écartée avant ce suivi, raison non notée à l’époque'; }
    else if (a === 'analyse'){ etat = 'À analyser'; raison = 'marquée « En analyse » avant ce suivi'; }
    else if (has(ctx.fiches, s)){ etat = 'Fiche et diapo'; raison = 'une fiche thèse est rangée dans l’appli'; }
    else if (has(ctx.prix, s)){ const z = has(ctx.zones, s); etat = z ? 'Surveillance' : 'Valorisée'; raison = z ? 'valorisation et zone d’action présentes' : 'valorisation présente, pas de zone d’action'; }
    out[s] = { etat, raison, prive };
  });
  return out;
}
// Fichier d'états connus « wolf-etats/1 » : { type, source, etats:[{ sym, nom, etat, raison, zone, invalidation, resultats, note, these }] }
function lireEtats(o, syms){
  const E = [], vus = new Set(), S = new Set(syms);
  if (!objet(o) || o.type !== 'wolf-etats/1' || !Array.isArray(o.etats)) return { ok: false, erreurs: ['Fichier d’états illisible : type « wolf-etats/1 » attendu.'] };
  o.etats.forEach(x => { const n = x.nom || x.sym;
    if (!S.has(x.sym)) E.push(`${n} (${x.sym}) n’est pas dans la liste.`);
    if (vus.has(x.sym)) E.push(`${n} est présente deux fois.`); vus.add(x.sym);
    if (!ETATS.includes(x.etat)) E.push(`${n} : état « ${x.etat} » inconnu.`);
    if (x.etat === 'Écartée' && !String(x.raison || '').trim()) E.push(`${n} : une raison est obligatoire pour « Écartée ».`);
    E.push(...erreursChamps(x).map(e => n + ' : ' + e)); });
  return E.length ? { ok: false, erreurs: E } : { ok: true, source: o.source || 'fichier d’états', etats: o.etats };
}
function erreursChamps(x){
  const E = [], z = x.zone;
  if (z != null){ if (!isNum(z.bas) || !isNum(z.haut) || z.bas <= 0) E.push('la zone demande un prix bas et un prix haut.'); else if (z.bas >= z.haut) E.push('le bas de la zone doit être sous le haut.'); }
  if (x.invalidation != null && !(isNum(x.invalidation) && x.invalidation > 0)) E.push('l’invalidation doit être un prix.');
  if (x.resultats != null && !dateOk(x.resultats)) E.push('la date des résultats est incorrecte.');
  return E;
}
// Applique les états imposés après le classement automatique et dit ce qui change.
function imposer(auto, etats){
  const F = {}; Object.keys(auto).forEach(s => { F[s] = Object.assign({}, auto[s]); });
  const ecarts = (etats || []).map(x => { const avant = auto[x.sym].etat; F[x.sym] = Object.assign({}, auto[x.sym], { etat: x.etat, impose: x, prive: x.etat === 'Suivi' && auto[x.sym].prive }); return { sym: x.sym, nom: x.nom, avant, apres: x.etat, change: avant !== x.etat, x }; });
  return { final: F, ecarts };
}
function compter(map, syms){ const n = {}; ETATS.forEach(e => { n[e] = 0; }); syms.forEach(s => { n[map[s].etat]++; }); return { n, total: ETATS.reduce((a, e) => a + n[e], 0) }; }

const neuve = () => ({ etat: 'Univers', hist: [], zone: null, invalidation: null, resultats: null, liens: {}, mail: null, note: null });
function construire(final, noms, now, source){
  const co = {};
  Object.keys(final).forEach(s => { const f = final[s], c = Object.assign(neuve(), { nom: noms[s] || s.split(':')[1] }), x = f.impose;
    const auto = x ? f.autoEtat : f.etat;
    c.hist.push({ at: now, de: null, a: auto, raison: f.raison, src: 'migration automatique' });
    if (x){ c.hist.push({ at: now, de: auto, a: x.etat, raison: x.raison || '', src: source });
      c.zone = x.zone || null; c.invalidation = x.invalidation == null ? null : x.invalidation; c.resultats = x.resultats || null; c.note = x.note || null; }
    c.etat = f.etat; if (f.prive) c.prive = true; co[s] = c; });
  return { v: 1, applique: now, co };
}
// Change l'état sur une COPIE. Lève une erreur claire si la règle n'est pas respectée.
function changer(store, sym, etat, o){
  const S = copie(store), c = S.co[sym] = Object.assign(neuve(), S.co[sym]), r = String((o && o.raison) || '').trim();
  if (!ETATS.includes(etat)) throw new Error('état « ' + etat + ' » inconnu');
  if (etat === 'Écartée' && !r) throw new Error('écris pourquoi tu l’écartes');
  if (c.etat === etat) return S;
  c.hist.push({ at: o.now, de: c.etat, a: etat, raison: r, src: o.src || 'choix à la main' }); c.etat = etat; if (o.nom && !c.nom) c.nom = o.nom;
  if (etat === 'Suivi' && o.prive) c.prive = true; else delete c.prive;
  return S;
}
const enZone = (cours, z) => !!z && isNum(cours) && cours >= z.bas && cours <= z.haut;
const joursAvant = (d, auj) => Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(auj + 'T12:00:00Z')) / 864e5);
// Cinq listes. L : [{ sym, etat, cours, zone, resultats (AAAA-MM-JJ ou null), held }]
function listes(L, auj){
  const f = t => L.filter(t).map(x => x.sym), res = x => { if (!x.resultats || x.etat === 'Écartée') return false; const j = joursAvant(x.resultats, auj); return j >= 0 && j <= 15; };
  return { 'Surveillance': f(x => x.etat === 'Surveillance'), 'À analyser': f(x => x.etat === 'À analyser'), 'En zone': f(x => x.etat !== 'Écartée' && enZone(x.cours, x.zone)), 'Portefeuille': f(x => x.held), 'Résultats sous 15 jours': f(res) };
}
const fichier = (nom, syms) => ['###' + nom].concat([...new Set(syms)]).join('\r\n') + '\r\n';   // une ligne par valeur : format d'import des watchlists TradingView
window.PIPELINE_ENGINE = { ETATS, COUL, MOTS, CLES, VERIF, financier, lireThese, migrer, lireEtats, imposer, compter, construire, changer, enZone, listes, fichier, erreursChamps, dateOk, neuve };

/* ======================= INTERFACE ======================= */
const K = window.COCKPIT && COCKPIT.kit; if (!K) return;
const { esc, nf, px, logo, tvLogo } = K, LS = 'wolfPipeline', $ = id => document.getElementById(id), NB = '\u00a0', VIDE = '<span class="pi-vide">à renseigner</span>';
const PC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let S = null, lu = null, err = null, undo = null, tU = null;
function store(){   // relu si un autre onglet a écrit ; illisible = on n'écrit jamais par-dessus
  const t = localStorage.getItem(LS); if (t === lu) return S; lu = t; S = null; err = null;
  if (t) try { const o = JSON.parse(t); if (!objet(o) || !objet(o.co)) throw new Error(); S = o; } catch(e){ err = 'Le suivi des états est illisible. Ouvre « Sauvegardes » pour revenir à une copie'; }
  return S;
}
function ecrire(N){ if (err) throw new Error(err); try { localStorage.setItem(LS, JSON.stringify(N)); } catch(e){ throw new Error('mémoire du navigateur pleine, rien n’a été enregistré'); } S = N; lu = localStorage.getItem(LS); }
const actif = () => PC && !!(store() && S.applique);
const cache = c => !!(c && c.prive && !K.persoOpen());
const fiche = sym => actif() ? S.co[sym] || neuve() : null;
const etat = sym => { const c = fiche(sym); return !c ? null : cache(c) ? 'Univers' : c.etat; };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const jour = s => new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const nomDe = sym => { const c = actif() && S.co[sym]; const i = UNIVERS_UI._info(sym); return UNIVERS_UI.short(i.q.description || (c && c.nom) || sym.split(':')[1]); };
const prevenir = () => window.dispatchEvent(new Event('wolf:pipeline'));
const wolfOps = () => ((MP_UI._state().D || { accounts: {} }).accounts.wolf || {}).ops || [];
const wolfHeld = () => new Set(Object.keys(MP_ENGINE.replay(wolfOps()).pos).filter(s => MP_ENGINE.replay(wolfOps()).pos[s].qty > 1e-9));
const prive = sym => K.heldAll().includes(sym) && !wolfHeld().has(sym);

// Verrouillé : une thèse écrite pour une position du PEA ou du CTO ne se montre pas (la page Mes thèses la cache aussi). On lit alors la fiche seule.
const persoCache = sym => { if (K.persoOpen()) return false; const A = (MP_UI._state().D || { accounts: {} }).accounts; return !wolfHeld().has(sym) && ['pea', 'cto'].some(k => { const p = MP_ENGINE.replay((A[k] || {}).ops || []).pos[sym]; return !!p && p.qty > 1e-9; }); };
const maThese = async (sym, nom, autre) => { await MP_UI.ready(); if (!MP_UI._state().D) throw new Error('positions illisibles'); return THESES_UI.lireThese(sym, nom, autre, persoCache(sym)); };

/* ---------- changement d'état ---------- */
let dem = null;   // demande de raison en cours : { sym, texte, err, apres }
function annulable(t, f){ undo = { t, f }; clearTimeout(tU); tU = setTimeout(() => { undo = null; prevenir(); }, 20000); }
function mettre(sym, e, raison, src){
  const av = JSON.stringify(S.co[sym] || null), de = etat(sym);
  ecrire(changer(S, sym, e, { raison, src, now: new Date().toISOString(), nom: nomDe(sym), prive: prive(sym) }));
  annulable(`${nomDe(sym)} : ${lib(de)} → ${lib(e)}.`, () => { const N = copie(store()), a = JSON.parse(av), c = N.co[sym]; c.hist.push({ at: new Date().toISOString(), de: c.etat, a: a ? a.etat : 'Univers', raison: '', src: 'annulation' }); c.etat = a ? a.etat : 'Univers'; if (a && a.prive) c.prive = true; else delete c.prive; ecrire(N); });
}
function choisir(sym, e, apres, texte){   // porte unique : « Écartée » passe toujours par une raison écrite
  if (!actif() || etat(sym) === e) return;
  if (e === 'Écartée'){ dem = { sym, texte: texte || '', err: null, apres }; dessinerDem(); prevenir(); return; }
  try { mettre(sym, e); if (apres) apres(); } catch(x){ annulable('Rien n’a été enregistré : ' + x.message + '.'); }
  prevenir();
}
const boite = document.createElement('div'); boite.className = 'pi-dem ck-page'; boite.hidden = true; document.body.appendChild(boite);
function dessinerDem(){
  boite.hidden = !dem; if (!dem){ boite.innerHTML = ''; return; }
  boite.innerHTML = `<form class="ck-card" data-pidem role="dialog" aria-modal="true" aria-label="Écarter une entreprise"><h2>Écarter ${esc(nomDe(dem.sym))}</h2><label>Pourquoi ? C’est obligatoire.<textarea name="raison" rows="3" maxlength="400" placeholder="Une phrase">${esc(dem.texte)}</textarea></label>${dem.err ? `<p class="ck-note err" role="alert">${esc(dem.err)}.</p>` : ''}<div class="pn-act"><button type="submit" class="pn-b main">Écarter</button><button type="button" class="pn-b" data-pi="demx">Annuler</button></div></form>`;
  boite.querySelector('textarea').focus();
}
const select = (sym, cls) => { const e = etat(sym); return `<select class="en-sel ${cls || ''}" data-pietat="${esc(sym)}" aria-label="État de ${esc(nomDe(sym))}">${ETATS.map(x => `<option value="${x}"${x === e ? ' selected' : ''}>${lib(x)}</option>`).join('')}</select>`; };
const messages = () => undo ? `<p class="pn-undo" role="status">${esc(undo.t)} ${undo.f ? '<button type="button" class="ck-link" data-pi="undo">↶ Annuler</button>' : ''}</p>` : '';

/* ---------- bandeau « Décision » de la fiche ---------- */
const B = { nom: null, sym: null, r: null, t: null, tErr: null, err: null, edit: null, tok: 0, fx: {}, hist: false, prop: false };
let attente = null;
// Même entreprise, autre cotation : la fiche de Bureau Veritas s'ouvre en LSIN:0MH1 alors que son état est suivi en EURONEXT:BVI.
const plat = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const suivi = (sym, nom) => { if (!sym || S.co[sym]) return sym; const k = plat(nom); return (k && Object.keys(S.co).find(s => plat(S.co[s].nom) === k)) || sym; };
async function bandeau(nom, sym){
  if (actif()) sym = suivi(sym, nom);
  const el = $('pipeBandeau'); if (!el) return; if (!actif() || !sym){ el.innerHTML = err && PC ? `<div class="ck-page"><p class="ck-note err">${esc(err)}.</p></div>` : ''; B.sym = null; return; }
  if (B.sym !== sym){ Object.assign(B, { r: null, t: null, tErr: null, err: null, edit: null, hist: false, prop: false }); if (undo) undo = null; }
  B.nom = nom; B.sym = sym; const tok = ++B.tok; dessiner();
  await Promise.all([
    (async () => { await BLOCS._base(); await BLOCS._quotes([sym]); const r = BLOCS._rows([sym])[0]; if (!r || !isNum(r.q.close)) throw new Error('TradingView ne donne pas le cours'); if (tok === B.tok){ B.r = r; B.err = null; } })().catch(e => { if (tok === B.tok) B.err = e.message; }),
    maThese(sym, nomDe(sym), nom).then(t => { if (tok === B.tok){ B.t = t; B.tErr = null; } }).catch(e => { if (tok === B.tok) B.tErr = e.message; }),
    MP_UI.ready().catch(() => {}), window.FICHES_UI ? FICHES_UI.load().catch(() => {}) : null, window.ATELIER_UI ? ATELIER_UI.ensure().catch(() => {}) : null]);
  if (tok !== B.tok) return;
  const dv = B.r && B.r.q.currency; if (dv && dv !== 'EUR' && !B.fx[dv]) try { const p = dv === 'GBX' || dv === 'GBp' ? 'GBP' : dv, o = await K.scan(['FX_IDC:EUR' + p], ['close']), v = o['FX_IDC:EUR' + p]; if (v && v.close > 0) B.fx[dv] = v.close * (p === dv ? 1 : 100); } catch(e){}
  if (tok === B.tok){ dessiner(); relire(12); }
}
const maxi = () => window.BOUGIES ? BOUGIES.achats(B.nom, B.sym, B.r && B.r.q.currency) : { non: 'indisponible' };   // Prix par secteur, comme « Mon graphique »
function relire(n){ clearTimeout(attente); if (n > 0 && B.sym && maxi().charge) attente = setTimeout(() => { if (!maxi().charge) dessiner(); else relire(n - 1); }, 1500); }
function tranche(c, q){   // même moteur que « Taille de position » : perte acceptée ÷ distance entre l'entrée et l'invalidation
  if (!K.persoOpen()) return '<span class="dim">entre ton code</span>';
  const D = MP_UI._state().D, R = window.RISK_ENGINE; if (!c.zone || c.invalidation == null) return '<span class="pi-vide">zone et invalidation à renseigner</span>'; if (!D || !R || !q) return '<span class="dim">indisponible</span>';
  const p = (D.sizing && D.sizing.quick && D.sizing.quick.wolf) || {}, nb = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; }, risk = nb(p.risk == null || (p.v !== 2 && String(p.risk) === '50') ? 100 : p.risk), cap = nb(p.cap), ccy = q.currency, fx = ccy === 'EUR' ? 1 : B.fx[ccy];
  if (!fx) return '<span class="dim">taux de change manquant</span>';
  if (c.invalidation >= c.zone.haut) return '<span class="pi-vide">invalidation au-dessus de la zone, à vérifier</span>';
  const r = R.sizeNewEntry({ ccy, refCcy: 'EUR', fx, lot: 'whole', entries: [] }, { riskMode: 'eur', riskEur: risk, cap: cap > 0 ? cap : '', feeFixed: 0, feePct: 0, slipPct: 0, gapPct: 10, sizeOn: 'inv' }, { price: c.zone.haut, invType: 'price', invValue: String(c.invalidation) }, risk, cap > 0 ? cap : null);
  return r && r.ok !== false && r.code === 'ok' ? `<b>${nf(r.qty, 0)} action${r.qty > 1 ? 's' : ''}</b><small>${nf(r.amount, 0)}${NB}€, perte de ${nf(risk, 0)}${NB}€ au plus, entrée en haut de zone</small>` : '<span class="dim">moins d’une action possible</span>';
}
function statuts(c){   // ce que l'appli sait déjà, sinon mon lien, sinon « à renseigner »
  const N = [...new Set([B.nom, nomDe(B.sym)])], f = window.FICHES_UI && N.map(n => FICHES_UI.fichesDe(n)[0]).find(Boolean), ec = !!(window.ATELIER_UI && ATELIER_UI.hasEcrans) && N.some(n => ATELIER_UI.hasEcrans(n)), v = window.PLANNING && PLANNING.videoDe ? PLANNING.videoDe(B.sym) : null;
  const lien = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`, L = c.liens || {};
  return [['Fiche', L.fiche ? lien(L.fiche, 'ouvrir') : f ? (f.pdf ? lien('/api/atelier/media?f=' + encodeURIComponent(f.pdf), 'du ' + jour(f.date)) : 'du ' + jour(f.date)) : VIDE], ['Diapo', L.diapo ? lien(L.diapo, 'ouvrir') : ec ? 'dans l’appli' : VIDE],
    ['Vidéo', L.video ? lien(L.video, 'ouvrir') : v ? (v.etat === 'publiee' ? 'publiée' : 'prévue') + ' le ' + jour(v.date) : VIDE], ['Mail', c.mail === true ? 'envoyé' : c.mail === false ? 'pas envoyé' : VIDE]];
}
const LIB = { ca: 'Croissance des ventes', marge: 'Marge opérationnelle', dette: 'Dette nette sur EBITDA', fcf: 'Croissance du FCF', div: 'Croissance du dividende', roic: 'ROIC' }, limite = c => isNum(c.limite) ? (c.k === 'dette' ? 'au plus ' : 'au moins ') + nf(c.limite, Number.isInteger(c.limite) ? 0 : 1) + (c.k === 'dette' ? 'x' : NB + '%') : esc(c.limite || VERIF);
function dessiner(){
  const el = $('pipeBandeau'); if (!el || !B.sym || !actif()) return; if (B.edit) garder();
  const c = fiche(B.sym), r = B.r, q = r && r.q, dv = q ? q.currency : null, p = v => dv ? px(v, dv) : nf(v, 2), att = B.err ? '<span class="dim">indisponible</span>' : '<span class="dim">…</span>', mx = maxi(), z = c.zone, cl = q && q.close;
  const nx = q && q.earnings_release_next_date * 1000 > Date.now() - 864e5 ? new Date(q.earnings_release_next_date * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : null, t = B.t, d = t && t.decision;
  const l = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, ul = (L, vide) => L && L.length ? `<ul class="th-ul">${L.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${vide || VIDE}</p>`;
  el.innerHTML = `<div class="ck-page"><section class="ck-card gold pi-band"><div class="ck-top"><h2>Décision</h2><div class="pi-et"><i style="--e:${COUL[etat(B.sym)]}"></i>${select(B.sym, 'big')}<button type="button" class="pn-b" data-pi="${B.edit ? 'fermer' : 'edit'}">${B.edit ? 'Fermer' : 'Modifier'}</button></div></div>${messages()}
    ${r && r.held && etat(B.sym) !== 'Suivi' ? `<p class="pn-undo">Tu la détiens, mais son état n’est pas « Suivi ». <button type="button" class="ck-link" data-pi="suivi">Passer en Suivi</button></p>` : ''}
    ${B.prop ? `<p class="pn-undo" role="status">Ta décision est « Écarter ». L’état n’a pas changé. <button type="button" class="ck-link" data-pi="ecarter">Passer en Écartée</button> <button type="button" class="ck-link dim" data-pi="nonecarter">Non, laisser</button></p>` : ''}
    ${B.err ? `<p class="ck-note err">Cours et prix indisponibles : ${esc(B.err)}. <button type="button" class="ck-link" data-pi="again">Réessayer</button></p>` : ''}
    <dl class="pi-g">${l('Prix juste réaliste', r ? (isNum(r.juste) ? `<b>${p(r.juste)}</b><small>cours ${p(cl)}</small>` : VIDE) : att)}${l('Achat maximum', mx.p ? `<b>${dv ? p(mx.p) : px(mx.p, mx.devise)}</b><small>pour ${nf(mx.r, mx.r % 1 ? 1 : 0)}${NB}% par an</small>` : mx.charge ? '<span class="dim">…</span>' : VIDE)}
      ${l('Zone d’action', z ? `<b>${p(z.bas)} à ${p(z.haut)}</b><small>${!isNum(cl) ? 'cours manquant' : enZone(cl, z) ? 'le cours est dans la zone' : cl > z.haut ? 'cours ' + nf((cl / z.haut - 1) * 100, 0) + NB + '% au-dessus' : 'cours sous la zone'}</small>` : VIDE)}${l('Invalidation', c.invalidation != null ? `<b>${p(c.invalidation)}</b><small>clôture weekly dessous</small>` : VIDE)}
      ${l('Tranche', tranche(c, q))}${l('Prochains résultats', c.resultats ? `<b>${jour(c.resultats)}</b><small>ma date${joursAvant(c.resultats, today()) < 0 ? ', passée : à mettre à jour' : ''}</small>` : nx ? `<b>${nx}</b><small>selon TradingView</small>` : r || B.err ? VIDE : '<span class="dim">…</span>')}</dl>
    <p class="pi-st">${statuts(c).map(([a, b]) => `<span>${a} : ${b}</span>`).join('')}</p>${c.note ? `<p class="pi-note">${esc(c.note)}</p>` : ''}
    ${B.tErr ? `<p class="ck-note err">Thèse illisible : ${esc(B.tErr)}. <button type="button" class="ck-link" data-pi="again">Réessayer</button></p>` : !t ? '<p class="ck-note" role="status">Lecture de ta thèse…</p>' : `<p class="pi-dec">${d ? `<b>${esc(d.mot)}.</b> ${esc(d.texte || '')}` : 'Ma décision : ' + VIDE}</p>
    <div class="pi-th"><div><h3>J’achète si</h3>${ul(t.achete_si.map(esc))}</div><div><h3>Je me trompe si</h3><p>${t.trompe_si ? esc(t.trompe_si) : VIDE}</p></div><div><h3>Mes raisons</h3>${ul(t.raisons.map(esc))}</div><div><h3>Limites que je surveille</h3>${ul(t.surveille.map(x => `${LIB[x.k] || esc(x.k)} : ${limite(x)}`))}</div></div>`}
    ${B.edit ? formulaire(p) : ''}
    ${cache(c) ? '' : `<details class="pi-h"${B.hist ? ' open' : ''}><summary>Historique (${c.hist.length})</summary>${c.hist.slice().reverse().map(h => `<p><b>${jour(h.at)}</b> : ${h.de ? esc(h.de) + ' → ' : ''}${esc(h.a)}${h.raison ? '. ' + esc(h.raison) : ''} <small class="dim">(${esc(h.src)})</small></p>`).join('')}</details>`}</section></div>`;
}
/* Formulaire : prix, date, liens et thèse. « Lire ce bloc » remplit la thèse à partir de la fiche, sans rien enregistrer. */
const vir = v => v == null ? '' : String(v).replace('.', ',');
function ouvrir(){
  const c = fiche(B.sym), t = B.t || {}, d = t.decision || {}, L = c.liens || {}, w = {}; (t.surveille || []).forEach((x, i) => { w['k' + i] = x.k; w['l' + i] = isNum(x.limite) ? vir(x.limite) : x.limite || ''; });
  B.edit = Object.assign({ bas: vir(c.zone && c.zone.bas), haut: vir(c.zone && c.zone.haut), inv: vir(c.invalidation), res: c.resultats || '', fiche: L.fiche || '', diapo: L.diapo || '', video: L.video || '', mail: c.mail == null ? '' : c.mail ? 'oui' : 'non', bloc: '',
    achete: (t.achete_si || []).join('\n'), trompe: t.trompe_si || '', mot: d.mot || '', texte: d.texte || '', raisons: (t.raisons || []).join('\n'), k0: '', l0: '', k1: '', l1: '', k2: '', l2: '' }, w); B.fErr = null; B.fMsg = null; B.origine = theseTxt();
}
const CH_TH = ['achete', 'trompe', 'mot', 'texte', 'raisons', 'k0', 'l0', 'k1', 'l1', 'k2', 'l2'], theseTxt = () => JSON.stringify(CH_TH.map(k => B.edit[k].trim()));
function garder(){ const f = document.querySelector('#pipeBandeau [data-piform]'); if (f && B.edit) Object.keys(B.edit).forEach(k => { if (f.elements[k]) B.edit[k] = f.elements[k].value; }); }
function formulaire(){
  const e = B.edit, i = (n, l, x) => `<label>${l}<input name="${n}" value="${esc(e[n])}" ${x || 'inputmode="decimal"'}></label>`, opt = (v, l, s) => `<option value="${esc(v)}"${v === s ? ' selected' : ''}>${esc(l)}</option>`;
  const ancien = e.mot && !MOTS.includes(e.mot);
  return `<form class="pn-form pi-form" data-piform>${i('bas', 'Zone, prix bas')}${i('haut', 'Zone, prix haut')}${i('inv', 'Invalidation, clôture weekly sous')}${i('res', 'Prochains résultats', 'type="date"')}${i('fiche', 'Lien de la fiche PDF', 'type="url" placeholder="https://"')}${i('diapo', 'Lien du diaporama', 'type="url" placeholder="https://"')}${i('video', 'Lien de la vidéo', 'type="url" placeholder="https://"')}<label>Mail envoyé<select name="mail">${opt('', 'À renseigner', e.mail)}${opt('oui', 'Oui', e.mail)}${opt('non', 'Non', e.mail)}</select></label>
    <h3 class="pn-w">Ma thèse</h3><label class="pn-w">Coller le bloc de ma fiche (facultatif)<textarea name="bloc" rows="3" placeholder='"achete_si": […], "trompe_si": "…"'>${esc(e.bloc)}</textarea></label><div class="pn-w"><button type="button" class="pn-b" data-pi="lire">Lire ce bloc</button></div>${B.fMsg ? `<p class="pn-w pn-undo" role="status">${esc(B.fMsg)}</p>` : ''}
    <label>Décision<select name="mot">${opt('', 'À renseigner', e.mot)}${ancien ? opt(e.mot, e.mot + ' (ancien mot)', e.mot) : ''}${MOTS.map(m => opt(m, m, e.mot)).join('')}</select></label>${i('texte', 'En une phrase', '')}
    <label class="pn-w">J’achète si, une condition par ligne, 3 au plus<textarea name="achete" rows="3">${esc(e.achete)}</textarea></label><label class="pn-w">Je me trompe si<textarea name="trompe" rows="2">${esc(e.trompe)}</textarea></label><label class="pn-w">Mes raisons, une par ligne, 3 au plus<textarea name="raisons" rows="3">${esc(e.raisons)}</textarea></label>
    ${[0, 1, 2].map(n => `<label>Limite ${n + 1}<select name="k${n}">${opt('', 'Aucune', e['k' + n])}${K_OK.map(k => opt(k, LIB[k], e['k' + n])).join('')}</select></label>${i('l' + n, 'Sa valeur, ou ' + VERIF, '')}`).join('')}
    ${B.fErr ? `<div class="pn-w ck-note err" role="alert">Rien n’a été enregistré.<ul class="th-ul">${B.fErr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}<div class="pn-w pn-act"><button type="submit" class="pn-b main"${B.busy ? ' disabled' : ''}>${B.busy ? 'Enregistrement…' : 'Enregistrer'}</button><button type="button" class="pn-b" data-pi="fermer">Fermer sans enregistrer</button></div></form>`;
}
function lireBloc(){
  garder(); const e = B.edit, r = lireThese(e.bloc, financier(B.r && B.r.q.industry)); B.fMsg = null; B.fErr = null; if (!r.ok){ B.fErr = r.erreurs; return; }
  const t = r.these, garde = []; const met = (k, v, n) => { if (v) e[k] = v; else if (e[k].trim()) garde.push(n); };
  met('achete', t.achete_si.join('\n'), 'J’achète si'); met('trompe', t.trompe_si, 'Je me trompe si'); met('raisons', t.raisons.join('\n'), 'Mes raisons'); if (t.decision){ e.mot = t.decision.mot; e.texte = t.decision.texte; } else if (e.mot) garde.push('Décision');
  if (t.surveille.length) [0, 1, 2].forEach(i => { const c = t.surveille[i]; e['k' + i] = c ? c.k : ''; e['l' + i] = c ? (isNum(c.limite) ? vir(c.limite) : c.limite) : ''; }); else if (e.k0 || e.k1 || e.k2) garde.push('Limites');
  e.bloc = ''; const N = { achete_si: 'J’achète si', trompe_si: 'Je me trompe si', decision: 'Décision', raisons: 'Mes raisons', surveille: 'Limites' };
  B.fMsg = 'Bloc lu. Vérifie, puis enregistre.' + (r.vides.length ? ' Absent du bloc : ' + r.vides.map(k => N[k]).join(', ') + (garde.length ? '. Ton texte actuel est gardé pour : ' + garde.join(', ') + '.' : ', laissé « à renseigner ».') : '');
}
async function enregistrer(){
  garder(); if (B.busy) return; const e = B.edit, E = [], sym = B.sym, nb = (k, l) => { const s = e[k].replace(/[\s\u00a0\u202f€$]/g, '').replace(',', '.'); if (!s) return null; const n = Number(s); if (!isFinite(n) || n <= 0){ E.push(l + ' : écris un prix.'); return null; } return n; };
  const bas = nb('bas', 'Zone, prix bas'), haut = nb('haut', 'Zone, prix haut'), inv = nb('inv', 'Invalidation'), liens = {};
  if (!E.length && (bas == null) !== (haut == null)) E.push('La zone demande un prix bas et un prix haut.');
  const zone = bas != null && haut != null ? { bas, haut } : null; if (!E.length) E.push(...erreursChamps({ zone, invalidation: inv, resultats: e.res || null }).map(x => x[0].toUpperCase() + x.slice(1)));
  ['fiche', 'diapo', 'video'].forEach(k => { const u = e[k].trim(); if (!u) return; if (!/^https?:\/\/\S+$/i.test(u)) E.push(`Lien « ${k} » : il doit commencer par https://`); else liens[k] = u; });
  const lignes = s => s.split('\n').map(x => x.trim()).filter(Boolean), th = theseTxt() !== B.origine; let T = null;
  if (e.bloc.trim()) E.push('Un bloc est collé mais pas lu : clique sur « Lire ce bloc », ou efface-le.');
  if (th){
    if (!B.t) E.push('Ta thèse actuelle n’a pas pu être lue : réessaie avant de la modifier.');
    const sur = [0, 1, 2].filter(n => e['k' + n] || e['l' + n].trim()).map(n => { const s = e['l' + n].trim(), v = Number(s.replace(/[\s\u00a0%x]/g, '').replace(',', '.')); return { k: e['k' + n], limite: s && isFinite(v) ? v : s === VERIF ? VERIF : null }; });
    const ancien = B.t && B.t.decision && e.mot === B.t.decision.mot && !MOTS.includes(e.mot), r = lireThese({ achete_si: lignes(e.achete), trompe_si: e.trompe.trim(), decision: e.mot && !ancien ? { mot: e.mot, texte: e.texte.trim() } : null, raisons: lignes(e.raisons), surveille: sur }, financier(B.r && B.r.q.industry));
    if (!e.mot && e.texte.trim()) E.push('Choisis un mot pour ta décision.'); if (!r.ok) E.push(...r.erreurs); else { T = r.these; if (ancien) T.decision = { mot: e.mot, texte: e.texte.trim() }; }
  }
  if (E.length){ B.fErr = E; dessiner(); return; }
  B.busy = true; B.fErr = null; dessiner(); const avT = B.t ? copie(B.t) : null, avC = copie(fiche(sym));
  try {
    if (T && persoCache(sym)) throw new Error('Entre ton code pour modifier cette thèse.');
    if (T) await THESES_UI.ecrireThese(sym, nomDe(sym), T, 'Thèse modifiée depuis le bandeau Décision');
    const N = copie(store()), c = N.co[sym] = Object.assign(neuve(), { nom: nomDe(sym) }, N.co[sym]), z = x => x ? vir(x.bas) + '-' + vir(x.haut) : 'vide', J = [];
    if (z(c.zone) !== z(zone)) J.push('zone ' + z(c.zone) + ' → ' + z(zone)); if (c.invalidation !== inv) J.push('invalidation ' + (vir(c.invalidation) || 'vide') + ' → ' + (vir(inv) || 'vide')); if ((c.resultats || '') !== e.res) J.push('résultats ' + (c.resultats || 'vide') + ' → ' + (e.res || 'vide'));
    Object.assign(c, { zone, invalidation: inv, resultats: e.res || null, liens, mail: e.mail === '' ? null : e.mail === 'oui' }); if (J.length) c.hist.push({ at: new Date().toISOString(), de: null, a: c.etat, raison: J.join(', '), src: 'champs modifiés' }); ecrire(N);
    if (B.sym === sym){ if (T){ B.t = await THESES_UI.lireThese(sym, nomDe(sym), B.nom); B.prop = !!(T.decision && T.decision.mot === 'Écarter' && etat(sym) !== 'Écartée'); } B.edit = null; }
    annulable('Enregistré.', async () => { const M = copie(store()), k = M.co[sym]; ['zone', 'invalidation', 'resultats', 'liens', 'mail'].forEach(f => { k[f] = avC[f]; }); k.hist.push({ at: new Date().toISOString(), de: null, a: k.etat, raison: 'retour aux valeurs d’avant', src: 'annulation' }); ecrire(M); if (T && avT){ await THESES_UI.ecrireThese(sym, nomDe(sym), avT, 'Modification annulée'); if (B.sym === sym) B.t = await THESES_UI.lireThese(sym, nomDe(sym), B.nom); } B.prop = false; });
  } catch(x){ B.fErr = [x.message]; }
  B.busy = false; prevenir();
}

/* ---------- Wolf Univers : états, filtre, compteurs, export, mise en place ---------- */
const V = { f: null, fam: false, exp: false, prep: null, sur: false, busy: false, err: null };
const univers = () => { const D = UNIVERS_UI._state().D; return D ? D.familles.flatMap(f => f.symbols) : []; };
const passe = sym => !actif() || !V.f || etat(sym) === V.f;
const point = sym => { const e = etat(sym); return e ? `<i class="un-et${e === 'Univers' ? ' vide' : ''}" style="--e:${COUL[e]}" title="${lib(e)}"></i>` : ''; };
function barre(){
  if (!PC) return ''; if (err || !actif()) return miseEnPlace();
  const U = univers(), n = {}; ETATS.forEach(e => { n[e] = U.filter(s => etat(s) === e).length; }); const F = UNIVERS_UI._state().D.familles;
  return `<section class="pi-barre ck-page"><div class="en-chips" role="group" aria-label="Filtrer par état"><button type="button" data-pif="" aria-pressed="${!V.f}">Toutes <span>${U.length}</span></button>${ETATS.map(e => `<button type="button" data-pif="${e}" aria-pressed="${V.f === e}"><i class="pi-pt" style="--e:${COUL[e]}"></i>${lib(e)} <span>${n[e]}</span></button>`).join('')}</div>${messages()}
    <details data-pid="fam"${V.fam ? ' open' : ''}><summary>Compter par filière</summary><div class="en-scroll"><table class="en-t pi-t"><thead><tr><th scope="col">Filière</th>${ETATS.map(e => `<th scope="col">${lib(e)}</th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${F.map(f => `<tr><th scope="row">${esc(f.court)}</th>${ETATS.map(e => { const c = f.symbols.filter(s => etat(s) === e).length; return `<td>${c || '<span class="dim">0</span>'}</td>`; }).join('')}<td><b>${f.symbols.length}</b></td></tr>`).join('')}<tr><th scope="row">Total</th>${ETATS.map(e => `<td><b>${n[e]}</b></td>`).join('')}<td><b>${U.length}</b></td></tr></tbody></table></div></details>
    <details data-pid="exp"${V.exp ? ' open' : ''}><summary>Exporter mes watchlists pour TradingView</summary>${V.exp ? exportHtml() : ''}</details></section>`;
}
function donneesExport(){   // l'univers, mes positions visibles et les entreprises hors liste déjà suivies
  const held = new Set(K.heldAll()), Q = BLOCS._Q, q = UNIVERS_UI._state().quotes, iso = t => { const d = new Date(t * 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  return [...new Set(univers().concat([...held], Object.keys(S.co)))].map(sym => { const x = Object.assign({}, q[sym], Q[sym]), c = fiche(sym); return { sym, etat: etat(sym), cours: x.close, zone: c.zone, resultats: c.resultats || (x.earnings_release_next_date ? iso(x.earnings_release_next_date) : null), held: held.has(sym) }; });
}
function exportHtml(){
  if (V.xErr) return `<p class="ck-note err">Cours et dates indisponibles : ${esc(V.xErr)}. « En zone » et « Résultats » seraient faux, l’export attend. <button type="button" class="ck-link" data-pi="xagain">Réessayer</button></p>`; if (!V.xOk) return '<p class="ck-note" role="status">Lecture des cours et des dates de résultats…</p>';
  const D = donneesExport(), L = listes(D, today()), sans = D.filter(x => x.zone && x.etat !== 'Écartée' && !isNum(x.cours)).length;
  return `<div class="bl-acts">${Object.keys(L).map(k => `<button type="button" class="pn-b" data-piexp="${k}"${L[k].length ? '' : ' disabled'}>${k} (${L[k].length})</button>`).join('')}</div><p class="dim small">Un fichier texte par liste. Dans TradingView : menu de la watchlist, « Importer une liste ».${K.persoOpen() ? '' : ' Portefeuille : Wolf Portfolio seulement, PEA et CTO sont verrouillés.'}${sans ? ` ${sans} entreprise${sans > 1 ? 's ont' : ' a'} une zone mais pas de cours : absente de « En zone ».` : ''}</p>`;
}
async function preparerExport(){ V.xErr = null; V.xOk = false; prevenir(); try { await MP_UI.ready(); const L = [...new Set(univers().concat(K.heldAll(), Object.keys(S.co)))]; await BLOCS._quotes(L); V.xOk = true; } catch(e){ V.xErr = e.message; } prevenir(); }
function telecharger(k){
  const L = listes(donneesExport(), today())[k], a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([fichier(k, L)], { type: 'text/plain;charset=utf-8' }));
  a.download = 'Wolf - ' + k + ' - ' + today() + '.txt'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// Mise en place : rien n'est écrit avant « Appliquer », confirmé en deux clics.
async function preparer(){
  V.busy = true; V.err = null; V.sur = false; prevenir();
  try {
    if (!await UNIVERS_EXPORT.ready()) throw new Error('liste Wolf Univers introuvable'); await MP_UI.ready(); if (!MP_UI._state().D) throw new Error('positions illisibles');
    const F = await FICHES_UI.load(true); if (!F) throw new Error('fiches thèse illisibles');
    const st = UNIVERS_UI._state(), U = univers(), held = new Set(K.heldAll()), w = wolfHeld(), prix0 = Object.keys((st.fair && st.fair.bySym) || {}), fi = new Set(Object.values(F.items || {}).map(x => x.symbole).filter(Boolean)), regles = Object.keys((typeof objectifsFile !== 'undefined' && objectifsFile && objectifsFile.courant) || {}), symNom = n => { const h = typeof companies !== 'undefined' && companies[n], l = h && h[h.length - 1]; return l && /:/.test(l.ticker || '') ? l.ticker : null; };
    const reg = new Set(regles.map(symNom).filter(Boolean)), tous = [...new Set(U.concat([...held], prix0, [...fi], [...reg]))];   // reg : réglages de Valorisation présents, même sans prix juste calculable
    if (new Set(U).size !== U.length) throw new Error('la liste contient des doublons');
    const hors0 = tous.filter(s => !U.includes(s)), Qh = hors0.length ? await K.scan(hors0, ENTREPRISES_UI.COLS) : {}, info = s => UNIVERS_UI._info(s, Qh[s]), noms = {}; tous.forEach(s => { noms[s] = UNIVERS_UI.short(info(s).name); });
    // Cotation secondaire venue de Valorisation ou de Prix par secteur (Bureau Veritas : LSIN:0MH1 en plus d'EURONEXT:BVI) : même nom qu'une autre = même entreprise, un seul état.
    const cle = s => plat(noms[s]), seul = s => !U.includes(s) && !held.has(s) && !fi.has(s);
    const syms = tous.filter((s, i) => !(seul(s) && cle(s) && tous.some((x, j) => x !== s && cle(x) === cle(s) && (!seul(x) || j < i)))), hors = syms.filter(s => !U.includes(s));
    const auto = migrer({ syms, held, prives: new Set([...held].filter(s => !w.has(s))), fiches: fi, prix: new Set(syms.filter(s => info(s).f || reg.has(s))), zones: new Set(), anciens: st.U.etats || {} });
    let imp = { ok: true, etats: [], source: null }; const r = await fetch('data/etats-initiaux.json?_=' + Date.now(), { cache: 'no-store' });
    if (r.ok){ let j; try { j = await r.json(); } catch(e){ throw new Error('le fichier des états connus est illisible'); } imp = lireEtats(j, syms); if (!imp.ok) throw new Error(imp.erreurs.join(' '));
      imp.etats.forEach(x => { if (x.these){ const t = lireThese(x.these, financier(info(x.sym).q.industry || (Qh[x.sym] || {}).industry || (x.these.surveille && x.these.surveille.length ? null : 'aucun'))); if (!t.ok) throw new Error((x.nom || x.sym) + ' : ' + t.erreurs.join(' ')); } }); }
    else if (r.status !== 404) throw new Error('fichier des états connus : réponse ' + r.status);
    const o = imposer(auto, imp.etats); o.ecarts.forEach(e => { o.final[e.sym].autoEtat = e.avant; });
    const vus = new Set(syms.map(s => info(s).f && info(s).f.nom).filter(Boolean).concat(Object.values(F.items || {}).flatMap(x => [x.entreprise, x.nom_prix]))), perdues = [...new Set(regles.concat((await PRIX_UI.pubItems()).map(x => x.nom)))].filter(n => !vus.has(n) && !symNom(n));
    V.prep = { perdues, auto, final: o.final, ecarts: o.ecarts, noms, U, hors, source: imp.source, ouvert: K.persoOpen() };
  } catch(e){ V.err = e.message; V.prep = null; }
  V.busy = false; prevenir();
}
function miseEnPlace(){
  const P = V.prep, carte = h => `<section class="pi-barre ck-page"><div class="ck-card gold"><h2>Suivi des entreprises, état par état</h2>${h}</div></section>`;
  if (err) return carte(`<p class="ck-note err">${esc(err)}.</p>`); if (V.busy) return carte('<p class="ck-note" role="status">Calcul du classement…</p>');
  if (V.err) return carte(`<p class="ck-note err">Classement impossible : ${esc(V.err)}. Rien n’a été écrit.</p><button type="button" class="pn-b" data-pi="prep">Réessayer</button>`);
  if (!P) return carte('<p style="margin:0 0 14px">Chaque entreprise recevra un état. Tu vois d’abord le résultat, rien n’est écrit avant ton accord.</p><button type="button" class="pn-b main" data-pi="prep">Voir le classement proposé</button>');
  const a = compter(P.auto, P.U), b = compter(P.final, P.U), h = P.hors.length ? compter(P.final, P.hors) : null, pr = x => x.zone ? `zone ${vir(x.zone.bas)} à ${vir(x.zone.haut)}` : null;
  return carte(`<div class="en-scroll"><table class="en-t pi-t"><thead><tr><th scope="col">État</th><th scope="col">Automatique</th><th scope="col">Avec tes décisions</th></tr></thead><tbody>${ETATS.map(e => `<tr><th scope="row"><i class="pi-pt" style="--e:${COUL[e]}"></i>${lib(e)}</th><td>${a.n[e]}</td><td><b>${b.n[e]}</b></td></tr>`).join('')}<tr><th scope="row">Total</th><td>${a.total}</td><td><b>${b.total}</b> sur ${P.U.length}</td></tr></tbody></table></div>
    ${P.ecarts.length ? `<h3>Tes décisions, appliquées par-dessus</h3><div class="en-scroll"><table class="en-t pi-t"><thead><tr><th scope="col">Entreprise</th><th scope="col">Automatique</th><th scope="col">Ta décision</th><th scope="col">Ce qui sera noté</th></tr></thead><tbody>${P.ecarts.map(e => `<tr><th scope="row">${esc(e.nom || P.noms[e.sym])}</th><td>${e.avant}</td><td><b>${e.apres}</b>${e.change ? '' : ' <small class="dim">identique</small>'}</td><td>${[pr(e.x), e.x.invalidation != null ? 'invalidation ' + vir(e.x.invalidation) : null, e.x.resultats ? 'résultats le ' + jour(e.x.resultats) : null, e.x.these ? 'thèse' : null, e.x.note ? esc(e.x.note) : null].filter(Boolean).join(', ') || '<span class="dim">état seulement</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="ck-note">Aucun fichier d’états connus trouvé : classement automatique seul.</p>'}
    ${h ? `<p class="dim small">Hors Wolf Univers, suivies aussi mais pas comptées : ${P.hors.map(s => `${esc(P.noms[s])} (${P.final[s].etat})`).join(', ')}.</p>` : ''}${P.perdues.length ? `<p class="dim small">Valorisées mais sans symbole TradingView dans l’appli, donc sans état : ${P.perdues.map(esc).join(', ')}. Leurs prix ne bougent pas.</p>` : ''}${P.ouvert ? '' : '<p class="dim small">PEA et CTO verrouillés : seules les positions du Wolf Portfolio passent en Suivi. Entre ton code avant de lancer le calcul si tu veux les compter.</p>'}
    <div class="pn-act" style="margin-top:14px"><button type="button" class="pn-b main" data-pi="${V.sur ? 'appliquer' : 'sur'}">${V.sur ? 'Oui, écrire ces états' : 'Appliquer ce classement'}</button><button type="button" class="pn-b" data-pi="prepx">Pas maintenant</button></div>`);
}
async function appliquer(){
  const P = V.prep; if (!P || V.busy || actif()) return; V.busy = true; prevenir();
  try {
    if (compter(P.final, P.U).total !== P.U.length) throw new Error('le total ne correspond pas à la liste');
    for (const e of P.ecarts) if (e.x.these){ const t = lireThese(e.x.these, false).these, av = await THESES_UI.lireThese(e.sym, P.noms[e.sym], e.nom); if (!av.existe) await THESES_UI.ecrireThese(e.sym, P.noms[e.sym], t, 'Thèse importée : ' + P.source); }
    ecrire(construire(P.final, P.noms, new Date().toISOString(), P.source)); V.prep = null; annulable('Le suivi est en place : ' + P.U.length + ' entreprises classées.');
  } catch(e){ V.err = e.message; }
  V.busy = false; V.sur = false; prevenir();
}

/* ---------- clics ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-pi],[data-pif],[data-piexp]'); if (!b) return; const d = b.dataset;
  if (d.pif != null){ V.f = d.pif || null; prevenir(); return; }
  if (d.piexp){ telecharger(d.piexp); return; }
  const a = d.pi;
  if (a === 'demx'){ dem = null; dessinerDem(); }
  else if (a === 'undo'){ const u = undo; undo = null; if (u && u.f) try { await u.f(); } catch(x){ annulable('Annulation impossible : ' + x.message + '.'); } prevenir(); }
  else if (a === 'edit'){ ouvrir(); dessiner(); } else if (a === 'fermer'){ B.edit = null; dessiner(); } else if (a === 'lire'){ lireBloc(); const f = document.querySelector('#pipeBandeau [data-piform]'); if (f) f.removeAttribute('data-piform'); dessiner(); }
  else if (a === 'suivi') choisir(B.sym, 'Suivi'); else if (a === 'ecarter'){ B.prop = false; choisir(B.sym, 'Écartée', null, B.t && B.t.decision ? B.t.decision.texte : ''); } else if (a === 'nonecarter'){ B.prop = false; dessiner(); }
  else if (a === 'again') bandeau(B.nom, B.sym); else if (a === 'xagain') preparerExport();
  else if (a === 'prep') preparer(); else if (a === 'prepx'){ V.prep = null; V.sur = false; prevenir(); } else if (a === 'sur'){ V.sur = true; prevenir(); } else if (a === 'appliquer') appliquer();
});
document.addEventListener('change', e => { const s = e.target.dataset && e.target.dataset.pietat; if (s) choisir(s, e.target.value); });
document.addEventListener('submit', e => {
  if (e.target.matches('[data-piform]')){ e.preventDefault(); enregistrer(); return; }
  if (!e.target.matches('[data-pidem]')) return; e.preventDefault(); dem.texte = e.target.elements.raison.value;
  try { mettre(dem.sym, 'Écartée', dem.texte); const f = dem.apres; dem = null; if (f) f(); } catch(x){ dem.err = x.message[0].toUpperCase() + x.message.slice(1); }
  dessinerDem(); prevenir();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && dem){ dem = null; dessinerDem(); } });
document.addEventListener('toggle', e => { const t = e.target; if (!t.classList) return; if (t.classList.contains('pi-h')) B.hist = t.open; const k = t.dataset && t.dataset.pid; if (k && V[k] !== t.open){ V[k] = t.open; if (k === 'exp' && t.open) preparerExport(); } }, true);
window.addEventListener('wolf:pipeline', () => { if (B.sym) dessiner(); });
window.addEventListener('storage', e => { if (e.key === LS) prevenir(); });

// Ancien suivi (« En analyse » / « Écartée ») : les mêmes boutons passent maintenant par ici. Une analyse terminée ne change pas l'état.
function ancien(sym, k){ if (k === 'analyse' && ['Univers', 'Surveillance', 'Écartée'].includes(etat(sym))) choisir(sym, 'À analyser'); else if (k === 'ecartee') choisir(sym, 'Écartée'); }
function anciens(){ const o = {}; if (actif()) Object.keys(S.co).forEach(s => { const e = etat(s); if (e === 'Écartée') o[s] = 'ecartee'; else if (['À analyser', 'Tri vitesse 1', 'Dossier vitesse 2'].includes(e)) o[s] = 'analyse'; }); return o; }
window.PIPELINE = { lib, ETATS, COUL, actif, etat, choisir, select, bandeau, barre, passe, point, ancien, anciens, filtre: () => V.f, _state: () => ({ S: store(), V, B }) };
})();
