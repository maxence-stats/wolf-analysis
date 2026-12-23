/* 🎥 Studio › Analyse hebdo : le déroulé de la vidéo de la semaine, construit à partir du Sommaire hebdo.
   Séquences dans l'ordre (sommaire → taux et cycle → rotation sectorielle → Wolf Univers → Wolf Portfolio → une séquence par
   entreprise du programme → conclusion), chacune avec sa durée cible, son écran (on y saute d'un clic) et ce qu'il y a à dire.
   « 🎬 Lancer le tournage » affiche une petite barre en bas de l'écran, sur TOUS les onglets : ◀ ▶ (ou Alt+← / Alt+→,
   Page précédente / suivante quand la barre est active) passent à la séquence suivante ET ouvrent le bon onglet.
   Réglages (ordre, séquences retirées, durées, notes) : localStorage « wolfHebdo » (copié dans le fichier par stockage-fichier.js).
   Rien n'est écrit dans les onglets visités : on ne fait que les ouvrir. */
(() => {
'use strict';
const LS = 'wolfHebdo';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isNum = v => typeof v === 'number' && isFinite(v);
const pct = (v, d = 1) => !isNum(v) ? '—' : (v = Math.round(v * 10 ** d) / 10 ** d, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %');
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const S = { target: 15, progs: {} };
try{ Object.assign(S, JSON.parse(localStorage.getItem(LS) || '{}')); }catch(e){}
const save = () => { try{ localStorage.setItem(LS, JSON.stringify(S)); }catch(e){} };
let progId = null, run = null, tick = 0, sugg = null, overlay = null;

const PROG = () => window.STUDIO_UI && STUDIO_UI.prog;
function curProg(){ const P = PROG(); if (!P) return null; const L = P.list(); return (progId && P.get(progId)) || L[0] || null; }
function ps(p){ const k = p ? p.id : '_'; S.progs[k] = S.progs[k] || { order: null, off: {}, dur: {}, notes: {} }; return S.progs[k]; }

/* --- les séquences --- */
const BASE = [
  { key: 'sommaire', ico: '🗓', t: 'Le sommaire', pub: 'Au programme cette semaine', w: 0.5, what: 'Ton sommaire en plein écran', say: ['Bonjour, la semaine en 3 temps : le marché, mon univers, mes actions.', 'Annonce les entreprises du jour.'] },
  { key: 'taux', ico: '📉', t: 'Taux et cycle', pub: 'Où en est le marché ?', w: 1.5, what: 'Macroéconomie › Secteur : verdict du cycle, taux à 10 ans', say: ['Le cycle : offensif ou défensif ?', 'Les taux à 10 ans montent ou baissent ? Écart 10 ans − 2 ans, taux réel.'],
    sub: [['Cycle', () => goMacro('mxVerdict')], ['Taux', () => goMacro('mxRates')], ['Crédit', () => go('pageMacroCredit')]] },
  { key: 'rotation', ico: '🔄', t: 'Rotation sectorielle', pub: 'Où va l’argent ?', w: 1.5, what: 'Macroéconomie › Secteur : ta rotation, le classement, les flux', say: ['Quels secteurs reçoivent l’argent ? Lesquels le perdent ?', 'Le classement de la semaine : qui monte, qui descend.'],
    sub: [['Rotation', () => goMacro('macroRotationRangeButtons')], ['Classement', () => goMacro('chartMacroRanking')], ['Flux', () => goMacro('mxFlux')]] },
  { key: 'univers', ico: '🔥', t: 'Wolf Univers', pub: 'Mes entreprises de qualité cette semaine', w: 1.5, what: 'Wolf Univers › Carte de chaleur', say: [],
    sub: [['Carte de chaleur', () => goUnivers('chaleur')], ['Mes 4 cases', () => goUnivers('cases')]] },
  { key: 'portef', ico: '🐺', t: 'Mon portefeuille', pub: 'Le Wolf Portfolio cette semaine', w: 1.5, what: 'Mes portefeuilles › Wolf Portfolio', say: ['Le Wolf Portfolio cette semaine, face au CAC 40 et au S&P 500.', 'Mes achats et mes ventes.'] }
];
const FIN = { key: 'fin', ico: '🎯', t: 'Conclusion', pub: 'À la semaine prochaine', w: 0.5, what: 'Ton sommaire en plein écran', say: ['Ce que je surveille la semaine prochaine.', 'Le guide Wolf Univers et le Discord : liens en description.'] };
function coSeq(it, col){ const tag = it.tag && PROG() && PROG().TAGS[it.tag] && PROG().TAGS[it.tag][1] ? PROG().TAGS[it.tag][0] : '';
  return { key: 'co:' + it.sym, ico: col === 'port' ? '💼' : '👀', t: it.name || it.sym, w: 0, co: it, col, tag, what: (col === 'port' ? 'Portefeuille' : 'Watchlist') + (tag ? ' · ' + tag : '') + ' › ton analyse sur TradingView',
    say: [] }; }
function allSeqs(p){
  const port = (p && p.port || []).map(it => coSeq(it, 'port')), watch = (p && p.watch || []).map(it => coSeq(it, 'watch'));
  const L = BASE.slice(0, 5).concat(port, watch, [FIN]), cfg = ps(p);
  if (cfg.order){ const pos = k => { const i = cfg.order.indexOf(k); return i < 0 ? 1e3 + L.findIndex(x => x.key === k) : i; }; L.sort((a, b) => pos(a.key) - pos(b.key)); }
  return L;
}
function seqs(p){ const cfg = ps(p); return allSeqs(p).filter(x => !cfg.off[x.key]); }
// durée : la tienne si tu l'as réglée, sinon le temps restant partagé entre les entreprises
function durs(p){
  const L = seqs(p), cfg = ps(p), fixed = L.filter(x => !x.co || isNum(cfg.dur[x.key])), cos = L.filter(x => x.co && !isNum(cfg.dur[x.key]));
  const used = fixed.reduce((t, x) => t + (isNum(cfg.dur[x.key]) ? cfg.dur[x.key] : x.w), 0), each = cos.length ? Math.max(0.75, (S.target - used) / cos.length) : 0;
  const out = {}; L.forEach(x => { out[x.key] = isNum(cfg.dur[x.key]) ? cfg.dur[x.key] : x.co ? each : x.w; }); return out;
}

/* --- navigation dans l'appli --- */
function go(page){ if (typeof switchPage === 'function') switchPage(page); }
function scrollTo(id){ setTimeout(() => { const el = $(id); if (!el) return; (el.closest('.mx-card, .chart-card, .macro-card, section') || el).scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 350); }
function goMacro(id){ go('pageMacroSecteur'); scrollTo(id); }
function goUnivers(v){ go('pageUnivers'); if (window.UNIVERS_UI) setTimeout(() => UNIVERS_UI.setView(v), 50); window.scrollTo({ top: 0 }); }
async function goWolf(){ go('pageMesPortefeuilles'); window.scrollTo({ top: 0 }); if (!window.MP_UI) return; try{ await MP_UI.onShow(); }catch(e){} const st = MP_UI._state(); if (st && st.ui){ st.ui.acc = 'wolf'; try{ MP_UI.render(); }catch(e){} } }
async function goCo(it, page){ go('pageAnalyse'); window.scrollTo({ top: 0 });
  try{ if (typeof selectTvCompany === 'function') await selectTvCompany(it.sym, it.name); }catch(e){ console.warn('Analyse hebdo', e); }
  if (page !== 'pageAnalyse') go(page); }
function openSeq(x){
  if (x.key === 'sommaire' || x.key === 'fin') return showSommaire(x.key === 'fin');
  closeSommaire();
  if (x.key === 'taux') return goMacro('mxVerdict');
  if (x.key === 'rotation') return goMacro('macroRotationRangeButtons');
  if (x.key === 'univers') return goUnivers('chaleur');
  if (x.key === 'portef') return goWolf();
  if (x.co) return goCo(x.co, 'pageAnalyse');
}

/* --- le sommaire en plein écran (image du Sommaire hebdo) --- */
async function showSommaire(fin){
  const p = curProg(), P = PROG(); if (!p || !P) return;
  closeSommaire(); overlay = document.createElement('div'); overlay.className = 'hb-over'; overlay.innerHTML = `<canvas width="1920" height="1080"></canvas>${fin ? '<div class="hb-over-fin">À la semaine prochaine 🐺</div>' : ''}`;
  document.body.appendChild(overlay); overlay.addEventListener('click', () => closeSommaire());
  try{ await P.preload(p); P.render(overlay.querySelector('canvas'), p); }catch(e){ console.warn('Sommaire', e); }
}
function closeSommaire(){ if (overlay){ overlay.remove(); overlay = null; } }

/* --- l'écran d'étape (filmé) : la frise de toutes les étapes + l'étape du moment en grand ; un clic ouvre son écran dans l'appli
   (macro, Wolf Univers, portefeuille) ; pour une entreprise, le clic ferme juste l'écran : tu passes sur TradingView. --- */
const logoSrc = id => `https://s3-symbol-logo.tradingview.com/${esc(id)}--big.svg`;
function showStep(x){
  const p = curProg(), L = seqs(p), i = L.findIndex(y => y.key === x.key); if (i < 0) return;
  closeSommaire(); overlay = document.createElement('div'); overlay.className = 'hb-over hb-step'; overlay._step = x.key;
  const F = x.co ? (factsCache[x.key] || []).slice(0, 1) : [];
  const sub = x.co ? (x.col === 'port' ? 'Dans mon portefeuille' : 'Dans ma watchlist') + (x.tag ? ' · ' + x.tag : '') : (x.pub || '');
  overlay.innerHTML = `<div class="hb-st">
    <div class="hb-st-path">${L.map((y, k) => `<button type="button" data-st="${k}" class="${k < i ? 'done' : k === i ? 'on' : ''}"><i>${k < i ? '✓' : k + 1}</i>${y.co && y.co.logoid ? `<img alt="" src="${logoSrc(y.co.logoid)}">` : `<em>${y.ico}</em>`}<span>${esc(y.t)}</span></button>`).join('')}</div>
    <div class="hb-st-main" data-st-go>
      ${x.co && x.co.logoid ? `<img class="hb-st-logo" alt="" src="${logoSrc(x.co.logoid)}">` : `<div class="hb-st-ico">${x.ico}</div>`}
      <div class="hb-st-n">Étape ${i + 1} sur ${L.length}</div><h2>${esc(x.t)}</h2>${sub ? `<p class="hb-st-sub">${esc(sub)}</p>` : ''}
      ${F.length ? `<p class="hb-st-f">${esc(F[0])}</p>` : ''}</div>
    <div class="hb-st-hint">${x.co ? 'Clic : fermer l’écran (je passe sur TradingView)' : 'Clic : ouvrir l’écran'} · ← → : étape précédente / suivante · Échap : fermer</div></div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { const b = e.target.closest('[data-st]');
    if (b){ e.stopPropagation(); const y = L[+b.dataset.st]; if (y) jumpTo(y); return; }
    goStep(x); });
}
function goStep(x){ closeSommaire(); if (!x.co) openSeq(x); }
function jumpTo(y){ if (run){ run.key = y.key; run.t0 = Date.now(); run.list = false; bar(); } screenOf(y); }
// sommaire et conclusion = l'image du sommaire ; le reste = l'écran d'étape
function screenOf(y){ if (y.key === 'sommaire' || y.key === 'fin') return showSommaire(y.key === 'fin'); showStep(y); }

/* --- ce qu'il y a à dire (calculé) --- */
async function facts(p){
  const out = {}; const U = window.UNIVERS_UI, E = window.UNIVERS_EXPORT;
  try{
    if (E && await E.ready()){
      const H = E.heatData(), best = H.fams[0], worst = H.fams[H.fams.length - 1];
      out.univers = [`Wolf Univers ${H.lab.toLowerCase()} : ${pct(H.all)} (${H.idx.map(x => x.n + ' ' + pct(x.v)).join(', ')}).`,
        best ? `En tête : ${best.f.court} (${pct(best.avg)}). En queue : ${worst.f.court} (${pct(worst.avg)}).` : ''];
      const ch = U.changes(); if (ch && ch.list.length){ const nm = c => (U.CASES.find(z => z.k === c) || {}).name || 'sans case';
        out.univers.push('Changé de case : ' + ch.list.slice(0, 6).map(c => `${U.short(c.name)} (${nm(c.from)} → ${nm(c.to)})`).join(', ') + '.'); }
      const now = U.casesNow(), buy = Object.keys(now).filter(s => now[s] === 'acheter').map(s => U.short(U._info(s).name));
      if (buy.length) out.univers.push('Dans « À acheter » : ' + buy.join(', ') + '.');
      (p ? (p.port || []).concat(p.watch || []) : []).forEach(it => { const i = U._info(it.sym); if (!i || !i.q || !isNum(i.q.close)) return; const L = [];
        L.push(`Semaine ${pct(i.q['Perf.W'])}, 1 an ${pct(i.q['Perf.Y'])}${isNum(i.drop) ? ', ' + pct(i.drop * 100, 0) + ' sous son plus haut' : ''}.`);
        if (i.f && isNum(i.ecart)) L.push(`Cours ${pct(i.ecart * 100, 0)} vs mon prix juste · ${(U.CASES.find(c => c.k === i.kase) || {}).name || ''} · tendance ${i.tend}.`);
        else if (U.famOf(it.sym)) L.push('Pas encore de prix juste : à valoriser.');
        out['co:' + it.sym] = L; });
    }
  }catch(e){ console.warn('Analyse hebdo, chiffres', e); }
  return out;
}

/* --- l'écran du Studio --- */
let factsCache = {};
function view(box){
  if (!box) return; const P = PROG(), p = curProg();
  if (!P){ box.innerHTML = '<p class="sd-sub">Studio pas encore prêt.</p>'; return; }
  if (!p){ box.innerHTML = `<div class="sd-card hb-empty"><h3>Commence par ton sommaire</h3><p>Fais le programme de la semaine dans « 🗓 Sommaire hebdo » : le déroulé de la vidéo se construit tout seul à partir de lui.</p><button type="button" class="sd-main" data-hb="toprog">🗓 Faire mon sommaire</button></div>`; return; }
  progId = p.id; const cfg = ps(p), L = allSeqs(p), on = seqs(p), D0 = durs(p), tot = on.reduce((t, x) => t + D0[x.key], 0), nCo = on.filter(x => x.co).length;
  let acc = 0;
  const row = (x, i) => { const off = !!cfg.off[x.key], d = D0[x.key], start = acc; if (!off) acc += d; const F = factsCache[x.key] || [], say = x.say.concat(x.key === 'univers' ? (factsCache.univers || []) : []).concat(x.co ? F : []);
    return `<div class="hb-seq ${off ? 'off' : ''} ${run && run.key === x.key ? 'cur' : ''}">
      <div class="hb-num">${off ? '–' : on.findIndex(y => y.key === x.key) + 1}</div>
      <div class="hb-main"><div class="hb-top"><b>${x.ico} ${esc(x.t)}</b>${x.co && x.co.logoid ? `<img class="hb-logo" alt="" src="https://s3-symbol-logo.tradingview.com/${esc(x.co.logoid)}--big.svg">` : ''}${x.tag ? `<span class="hb-tag">${esc(x.tag)}</span>` : ''}
        <span class="hb-when">${off ? 'retirée' : mmss(start * 60) + ' → ' + mmss((start + d) * 60)}</span></div>
        <div class="hb-what">${esc(x.what)}</div>
        ${say.filter(Boolean).length ? `<ul class="hb-say">${say.filter(Boolean).map(t0 => `<li>${esc(t0)}</li>`).join('')}</ul>` : ''}
        <textarea class="hb-note" data-hb-note="${esc(x.key)}" rows="1" placeholder="Mes notes pour cette séquence…">${esc(cfg.notes[x.key] || '')}</textarea></div>
      <div class="hb-side"><label class="hb-dur"><input type="number" min="0.25" step="0.25" data-hb-dur="${esc(x.key)}" value="${isNum(cfg.dur[x.key]) ? cfg.dur[x.key] : ''}" placeholder="${(Math.round(d * 4) / 4).toLocaleString('fr-FR')}"> min</label>
        <div class="hb-btns"><button type="button" data-hb-step="${i}" title="L'écran d'étape à filmer">▦ Étape</button>${x.co ? '' : `<button type="button" data-hb-open="${i}" title="Ouvrir l'écran de l'appli">▶ Ouvrir</button>`}<button type="button" data-hb-up="${i}" title="Avancer">↑</button><button type="button" data-hb-off="${esc(x.key)}" title="${off ? 'Remettre' : 'Retirer de la vidéo'}">${off ? '＋' : '✕'}</button></div></div></div>`; };
  box.innerHTML = `<div class="hb-wrap">
    <div class="sd-card hb-head">
      <div><h3>🎥 Ma vidéo d'analyse hebdo</h3><p class="sd-sub">Le déroulé se construit à partir de ton sommaire. « ▶ Ouvrir » t'emmène sur le bon écran ; Le nouveau tournage, tout sur un seul écran, est dans « Préparer ma vidéo ». L’ancien affiche une petite barre par-dessus tes onglets.</p></div>
      <div class="hb-ctl"><label class="sd-f">Programme<select data-hb-prog>${P.list().map(q => `<option value="${esc(q.id)}" ${q.id === p.id ? 'selected' : ''}>${esc((q.titre || 'Analyse hebdo') + ' · ' + (q.sem || ''))}</option>`).join('')}</select></label>
        <label class="sd-f">Durée visée<select data-hb-target>${[10, 12, 15, 18, 20].map(m => `<option value="${m}" ${S.target === m ? 'selected' : ''}>${m} min</option>`).join('')}</select></label>
        <div class="hb-total ${tot > S.target + 0.5 ? 'over' : ''}"><b>${mmss(tot * 60)}</b><span>${on.length} séquences · ${nCo} entreprise${nCo > 1 ? 's' : ''}${nCo ? ' · ' + mmss(D0[on.find(x => x.co).key] * 60) + ' chacune' : ''}</span></div>
        <button type="button" class="sd-main" data-page="pageVideo">Préparer et tourner ma vidéo</button><button type="button" data-hb="start">Ancien tournage</button></div></div>
    <div class="hb-cols"><div class="hb-list">${L.map(row).join('')}</div>
      <aside class="hb-aside">
        <div class="sd-card"><h3>💡 À mettre au programme</h3><div id="hbSugg"><p class="sd-sub">Chargement de Wolf Univers…</p></div></div>
        <div class="sd-card"><h3>📱 Les shorts de la semaine</h3><div class="hb-shorts">
          <button type="button" data-hb-short="univers">📘 Guide Wolf Univers (lien en description)</button>
          <button type="button" data-hb-short="programme">🗓 Au programme</button>
          <button type="button" data-hb-short="hebdo">📊 Récap du Wolf Portfolio</button>
          <button type="button" data-hb-short="valo">🎯 Valorisation d'une action</button>
          <button type="button" data-hb-short="chute">📉 Action qui chute</button>
          <button type="button" data-hb-heat>🔥 Image de la carte de chaleur (short)</button></div></div>
        <div class="sd-card"><h3>📘 Le guide à offrir</h3><p class="sd-sub">Le PDF de toutes les entreprises de Wolf Univers, avec leurs logos (sans tes prix justes), pour ta newsletter.</p><button type="button" data-hb-lead>📘 Faire le guide PDF</button></div>
      </aside></div></div>`;
  box.querySelectorAll('.hb-note').forEach(grow);
  facts(p).then(f => { const before = JSON.stringify(factsCache); factsCache = f; if (JSON.stringify(f) !== before && box.isConnected && $('hbSugg')) view(box); else suggest(); });
  suggest();
}
function grow(t){ t.style.height = 'auto'; t.style.height = Math.max(34, t.scrollHeight) + 'px'; }
function suggest(){
  const box = $('hbSugg'), U = window.UNIVERS_UI, p = curProg(); if (!box || !U || !p) return;
  const have = new Set((p.port || []).concat(p.watch || []).map(z => z.sym));
  let ch = null, now = {}; try{ ch = U.changes(); now = U.casesNow(); }catch(e){}
  const nm = c => (U.CASES.find(z => z.k === c) || {}).name || 'sans case';
  const items = [];
  (ch ? ch.list : []).forEach(c => items.push({ sym: c.sym, name: U.short(c.name), logo: c.logo, why: nm(c.from) + ' → ' + nm(c.to) }));
  Object.keys(now).filter(s => now[s] === 'acheter' && !items.some(z => z.sym === s)).forEach(s => { const i = U._info(s); items.push({ sym: s, name: U.short(i.name), logo: i.logo, why: 'dans « À acheter »' }); });
  const L = items.filter(z => !have.has(z.sym)).slice(0, 10);
  box.innerHTML = (ch ? '' : '<p class="sd-sub">Les changements de case s’afficheront dès la semaine prochaine (Wolf Univers les note chaque semaine).</p>')
    + (L.length ? L.map(z => `<div class="hb-sg">${z.logo ? `<img alt="" src="https://s3-symbol-logo.tradingview.com/${esc(z.logo)}--big.svg">` : '<i></i>'}<b>${esc(z.name)}</b><span>${esc(z.why)}</span>
        <button type="button" data-hb-add="watch|${esc(z.sym)}|${esc(z.name)}|${esc(z.logo || '')}" title="Ajouter à la watchlist du sommaire">+ Watchlist</button></div>`).join('') : '<p class="sd-sub">Rien de nouveau à ajouter.</p>');
}

/* --- la barre de tournage --- */
function bar(){
  let b = $('hbBar'); if (!run){ if (b) b.remove(); clearInterval(tick); tick = 0; return; }
  const p = curProg(), L = seqs(p), D0 = durs(p), i = Math.max(0, L.findIndex(x => x.key === run.key)), x = L[i]; if (!x) return stop();
  if (!b){ b = document.createElement('div'); b.id = 'hbBar'; b.className = 'hb-bar'; document.body.appendChild(b); b.addEventListener('click', barClick); }
  const el = (Date.now() - run.t0) / 1000, tot = (Date.now() - run.start) / 1000, lim = D0[x.key] * 60;
  b.classList.toggle('mini', !!run.mini);
  b.innerHTML = `<button type="button" data-b="prev" title="Séquence précédente (Alt+←)" ${i ? '' : 'disabled'}>◀</button>
    <div class="hb-bcur"><span class="hb-bn">${i + 1}/${L.length}</span><b>${x.ico} ${esc(x.t)}</b><span class="hb-bt ${el > lim ? 'over' : ''}">${mmss(el)} / ${mmss(lim)}</span><span class="hb-btot">vidéo ${mmss(tot)}</span></div>
    ${(x.sub || []).map((s, k) => `<button type="button" class="hb-bsub" data-b="sub" data-k="${k}">${esc(s[0])}</button>`).join('')}
    <button type="button" data-b="next" title="Séquence suivante (Alt+→)">${i < L.length - 1 ? '▶ ' + esc((L[i + 1].ico || '') + ' ' + L[i + 1].t).slice(0, 28) : '✔ Fin'}</button>
    <button type="button" data-b="steps" title="Revoir l'écran de l'étape">▦</button><button type="button" data-b="list" title="Toutes les séquences">☰</button><button type="button" data-b="mini" title="Barre discrète">${run.mini ? '▢' : '_'}</button><button type="button" data-b="stop" title="Arrêter le tournage">✕</button>
    ${run.list ? `<div class="hb-blist">${L.map((y, k) => `<button type="button" data-b="jump" data-k="${k}" class="${k === i ? 'on' : ''}">${k + 1}. ${y.ico} ${esc(y.t)}</button>`).join('')}</div>` : ''}`;
}
function barClick(e){ const t = e.target.closest('[data-b]'); if (!t) return; const a = t.dataset.b, p = curProg(), L = seqs(p), i = L.findIndex(x => x.key === run.key);
  if (a === 'prev') step(-1); else if (a === 'next'){ if (i >= L.length - 1) stop(); else step(1); }
  else if (a === 'sub'){ const s = (L[i].sub || [])[+t.dataset.k]; closeSommaire(); if (s) s[1](); }
  else if (a === 'list'){ run.list = !run.list; bar(); } else if (a === 'mini'){ run.mini = !run.mini; bar(); }
  else if (a === 'jump'){ const y = L[+t.dataset.k]; run.list = false; if (y) jumpTo(y); }
  else if (a === 'steps'){ if (L[i]) screenOf(L[i]); }
  else if (a === 'stop') stop(); }
function step(d){ if (!run) return; const L = seqs(curProg()), i = L.findIndex(x => x.key === run.key), y = L[Math.max(0, Math.min(L.length - 1, i + d))]; if (!y || y.key === run.key) return;
  run.key = y.key; run.t0 = Date.now(); run.list = false; screenOf(y); bar(); }
function start(){ const L = seqs(curProg()); if (!L.length) return; run = { key: L[0].key, t0: Date.now(), start: Date.now(), mini: false, list: false }; if (!Object.keys(factsCache).length) facts(curProg()).then(f => { factsCache = f; }); screenOf(L[0]); bar(); clearInterval(tick); tick = setInterval(bar, 1000); }
function stop(){ run = null; closeSommaire(); bar(); }
document.addEventListener('keydown', e => {
  if (!run) return; const tg = e.target, typing = tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName));
  if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')){ e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); return; }
  if (typing || e.ctrlKey || e.metaKey) return;
  if (e.key === 'PageDown' || e.key === 'PageUp'){ e.preventDefault(); step(e.key === 'PageDown' ? 1 : -1); }
  else if (e.key === 'Escape' && overlay) closeSommaire();
  else if (overlay && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')){ e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
  else if (overlay && overlay._step && e.key === 'Enter'){ e.preventDefault(); const x = seqs(curProg()).find(y => y.key === overlay._step); if (x) goStep(x); }
});

/* --- clics de l'onglet --- */
document.addEventListener('click', async e => {
  const t = e.target.closest && e.target.closest('[data-hb],[data-hb-open],[data-hb-step],[data-hb-up],[data-hb-off],[data-hb-add],[data-hb-short],[data-hb-heat],[data-hb-lead]'); if (!t || !t.closest('#sdBody')) return;
  const box = $('sdBody'), p = curProg(), cfg = ps(p), ds = t.dataset, L = allSeqs(p);
  if (ds.hb === 'toprog'){ STUDIO_UI.tab('prog'); return; }
  if (ds.hb === 'start'){ start(); return; }
  if (ds.hbOpen != null){ const x = L[+ds.hbOpen]; if (x) (x.co ? showStep(x) : openSeq(x)); return; }
  if (ds.hbStep != null){ const x = L[+ds.hbStep]; if (x && !ps(p).off[x.key]) screenOf(x); return; }
  if (ds.hbUp != null){ const i = +ds.hbUp; if (i > 0){ const keys = L.map(x => x.key); [keys[i - 1], keys[i]] = [keys[i], keys[i - 1]]; cfg.order = keys; save(); view(box); } return; }
  if (ds.hbOff){ if (cfg.off[ds.hbOff]) delete cfg.off[ds.hbOff]; else cfg.off[ds.hbOff] = 1; save(); view(box); return; }
  if (ds.hbAdd){ const [col, sym, name, logoid] = ds.hbAdd.split('|'); const r = PROG().addTo(p.id, col, { sym, name, logoid: logoid || null }); t.textContent = r === 'ok' ? '✔ Ajoutée' : r === 'plein' ? 'Watchlist pleine' : r; if (r === 'ok') setTimeout(() => view(box), 600); return; }
  if (ds.hbShort){ STUDIO_UI.openShort(ds.hbShort, ds.hbShort === 'programme' ? { prog: p.id } : {}); return; }
  if (ds.hbHeat != null){ goUnivers('chaleur'); return; }
  if (ds.hbLead != null){ goUnivers('chaleur'); setTimeout(() => { const b = document.querySelector('#pageUnivers [data-act="lead"]'); if (b) b.click(); }, 900); return; }
});
document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('#sdBody')) return; const box = $('sdBody');
  if (t.matches('[data-hb-prog]')){ progId = t.value; view(box); }
  else if (t.matches('[data-hb-target]')){ S.target = +t.value; save(); view(box); }
  else if (t.matches('[data-hb-dur]')){ const cfg = ps(curProg()), v = parseFloat(String(t.value).replace(',', '.')); if (isNum(v) && v > 0) cfg.dur[t.dataset.hbDur] = v; else delete cfg.dur[t.dataset.hbDur]; save(); view(box); }
});
document.addEventListener('input', e => { const t = e.target; if (!t.matches || !t.matches('[data-hb-note]')) return; grow(t); const cfg = ps(curProg()); if (t.value.trim()) cfg.notes[t.dataset.hbNote] = t.value; else delete cfg.notes[t.dataset.hbNote]; clearTimeout(t._s); t._s = setTimeout(save, 600); });

window.HEBDO_UI = { view, start, stop, showStep,  _seqs: () => seqs(curProg()), _durs: () => durs(curProg()) };
})();
