/* ======================= TOURNAGE AVEC PROMPTEUR (2026-12-23) =======================
   Onglet « 🎥 Tournage » du Studio : face caméra au téléphone (short vertical) ou à l'ordinateur (masterclass horizontale).
   - Le texte défile tout en haut de l'écran, contre l'objectif, à une vitesse réglable : le regard reste dans la caméra.
   - Seule l'image de la caméra est filmée (canvas) : prompteur, boutons et repères ne sont JAMAIS dans la vidéo.
   - La caméra se retourne pendant l'enregistrement : une seule vidéo, le son (flux à part) ne se coupe pas.
   - Consignes entre crochets dans le texte ([pause 2], [caméra arrière], [loup : …]) : affichées, pas à lire. Leur moment
     exact est noté dans la « feuille de montage » : les animations se posent au montage, rien à gérer en tournant.
   Données : D.scripts / D.prises de studio.json (PC) ou mémoire du téléphone (js/studio.js, load / save). Un texte supprimé
   garde sa place avec `del` (corbeille). Les réglages d'écran (vitesse, taille…) sont propres à chaque appareil. */
(function(){
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const H = () => window.STUDIO_UI && STUDIO_UI._tour;   // { D(), dirty(), phone, err() }
const data = () => { const D = H() && H().D(); if (!D) return null; D.scripts = D.scripts || {}; D.prises = D.prises || {}; D.suivi = D.suivi || {}; return D; };
const now = () => new Date().toISOString();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const tc = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return String(m).padStart(2, '0') + ':' + r.toFixed(1).padStart(4, '0').replace('.', ','); };
const durTxt = s => { s = Math.round(s); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0'); };

/* ---------- réglages de l'appareil ---------- */
const SET_KEY = 'wolfTournage', coarse = () => matchMedia('(pointer: coarse)').matches;
const settings = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch(e){}
  if (!s.haut){ delete s.size; s.haut = 43; }   // encart opaque du 2026-12-24 : texte plus gros au départ
  return Object.assign({ wpm: 150, size: coarse() ? 30 : 42, width: coarse() ? 88 : 60, pos: 'haut', guides: true, cd: 5, cam: '', mic: '' }, s); })();
const saveSet = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch(e){} };

/* ---------- texte -> blocs : une phrase par bloc, une consigne [entre crochets] par bloc ---------- */
function parse(txt){
  const out = [];
  String(txt || '').split(/\n+/).forEach(line => line.split(/(\[[^\]]+\])/).forEach(part => {
    const p = part.trim(); if (!p) return;
    if (/^\[[^\]]+\]$/.test(p)){
      const c = p.slice(1, -1).trim(), m = /^pause\s*(\d+(?:[.,]\d+)?)?/i.exec(c);
      out.push({ k: 'c', txt: c, words: 0, pause: m ? clamp(parseFloat((m[1] || '2').replace(',', '.')), 0.5, 30) : 0 }); return; }
    p.split(/(?<=[.!?…])\s+/).forEach(s => { if (!s.trim()) return; const w = s.trim().split(/\s+/).filter(z => /[\p{L}\p{N}]/u.test(z)).length; out.push({ k: 's', txt: s.trim(), words: w }); });
  }));
  return out;
}
const blockDur = (b, wpm) => b.k === 'c' ? (b.pause || 0.35) : b.words * 60 / wpm + 0.25;
const total = (blocks, wpm) => blocks.reduce((s, b) => s + blockDur(b, wpm), 0);

/* ======================= PAGE : MES SCRIPTS ======================= */
// Rangement automatique : sans texte = idée ; avec texte = à tourner ; une prise enregistrée = tourné.
// D.suivi[id] = { fait, refaire } (dates) : ce que l'utilisateur a changé à la main. À part du script, pour ne pas créer une « version du téléphone ».
function etat(D, id){ const u = D.suivi[id] || {}, P = D.prises[id] || [], last = P.length ? P[P.length - 1].at : '', f = [u.fait || '', last].sort()[1];
  return f && f > (u.refaire || '') ? 'fait' : parse(D.scripts[id].texte).some(b => b.k === 's') ? 'pret' : 'idee'; }
const GROUPS = [['pret', '🎬 À tourner'], ['idee', '💡 Idées, texte à écrire'], ['fait', '✅ Déjà tournés']];
let cur = null, undo = null, msg = '', q = '';
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const alive = D => Object.entries(D.scripts).filter(([, s]) => s && !s.del).sort((a, b) => String(b[1].updatedAt).localeCompare(String(a[1].updatedAt)));
const itemTxt = x => `${x.fmt === 'h' ? 'Horizontal' : 'Vertical'}${parse(x.texte).length ? ' · ' + durTxt(total(parse(x.texte), settings.wpm)) : ''}${x.tel ? ' · sur ce téléphone' : ''}`;
function touch(id){ const D = data(), s = D.scripts[id]; if (H().phone && !s.tel){ s.base = s.updatedAt || ''; s.tel = true; } s.updatedAt = now(); H().dirty(); }
function rows(D, L){
  const k = norm(q).trim(), M = k ? L.filter(([, x]) => norm(x.titre + ' ' + x.texte).includes(k)) : L;
  if (!L.length) return '<p class="sd-sub">Aucun script pour l’instant. Note une idée, tu écriras le texte plus tard.</p>';
  if (!M.length) return '<p class="sd-sub">Aucun script ne contient ces mots.</p>';
  return GROUPS.map(([g, name]) => { const G = M.filter(([id]) => etat(D, id) === g); if (!G.length) return '';
    return `<h4 class="tn-grp">${name} <span>${G.length}</span></h4>` + G.map(([id, x]) => `<div class="tn-row${id === cur ? ' on' : ''}"><button type="button" class="tn-it" data-tn="open" data-id="${esc(id)}"><b>${esc(x.titre || 'Sans titre')}</b><small>${itemTxt(x)}</small></button>${g === 'idee' ? '' : `<button type="button" class="tn-cam" data-tn="shoot" data-id="${esc(id)}" aria-label="Tourner « ${esc(x.titre || 'Sans titre')} »" title="Tourner">🎥</button>`}</div>`).join(''); }).join('');
}
function drawRows(){ const D = data(), el = $('tnRows'); if (D && el) el.innerHTML = rows(D, alive(D)); markBtn(); }
function markBtn(){ const D = data(), b = $('tnMark'); if (!b || !D.scripts[cur]) return; const g = etat(D, cur); b.hidden = g === 'idee'; b.dataset.tn = g === 'fait' ? 'refaire' : 'fait'; b.textContent = g === 'fait' ? '↺ Remettre à tourner' : '✅ Déjà tourné'; }
// État de l'enregistrement, écrit sous le texte : l'utilisateur doit voir que son script est gardé
function saved(){ const el = $('tnSaved'), z = H() && H().saved && H().saved(); if (!el || !z) return;
  el.textContent = z.err ? '⚠ Pas encore enregistré : ' + z.err : z.wait ? 'Enregistrement…' : '✔ Script enregistré' + (z.at ? ' à ' + z.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '') + (H().phone ? ' sur ce téléphone' : '');
  el.classList.toggle('bad', !!z.err); }
window.addEventListener('wolf:studio-status', saved);
const toEdit = () => { const el = document.querySelector('.tn-edit'); if (el && matchMedia('(max-width:800px)').matches) el.scrollIntoView({ block: 'start' }); };
function view(el){
  el = el || $('sdBody'); if (!el) return;
  const D = data();
  if (!D){ el.innerHTML = '<div class="sd-card"><p>Tes textes sont enregistrés par le serveur de l’appli. Lance-la avec le raccourci « Wolf Analysis » pour les retrouver.</p></div>'; return; }
  const L = alive(D), bin = Object.entries(D.scripts).filter(([, s]) => s && s.del);
  if (L.length <= 5) q = '';
  if (!cur || !D.scripts[cur] || D.scripts[cur].del) cur = L.length ? L[0][0] : null;
  const s = cur && D.scripts[cur], err = H().err && H().err();
  el.innerHTML = `<div class="tn-page"><div class="sd-card tn-list">
      <button type="button" class="sd-chg tn-new" data-tn="new">＋ Nouveau script</button>
      ${L.length > 5 ? `<input id="tnQ" class="tn-q" type="search" value="${esc(q)}" placeholder="Chercher un script" aria-label="Chercher un script">` : ''}
      <div id="tnRows" class="tn-rows">${rows(D, L)}</div>
      ${undo && D.scripts[undo] && D.scripts[undo].del ? `<p class="sd-sub">« ${esc(D.scripts[undo].titre || 'Sans titre')} » est dans la corbeille. <button type="button" class="sd-chg" data-tn="restore" data-id="${esc(undo)}">↶ Annuler</button></p>` : ''}
      ${bin.length ? `<details><summary>Corbeille (${bin.length})</summary>${bin.map(([id, x]) => `<p class="sd-sub">${esc(x.titre || 'Sans titre')} <button type="button" class="sd-chg" data-tn="restore" data-id="${esc(id)}">Remettre</button></p>`).join('')}</details>` : ''}
      ${H().phone && err ? `<p class="sd-sub">Textes du PC non reçus : ${esc(err)}.</p>` : ''}
    </div>
    ${s ? `<div class="sd-card tn-edit">
      <label class="sd-f">Titre<input id="tnTitre" value="${esc(s.titre || '')}" placeholder="Le sujet de la vidéo"></label>
      <div class="tn-seg" role="group" aria-label="Format">
        <button type="button" data-tn="fmt" data-v="v" class="${s.fmt === 'h' ? '' : 'on'}">Short, vertical</button><button type="button" data-tn="fmt" data-v="h" class="${s.fmt === 'h' ? 'on' : ''}">Masterclass, horizontal</button></div>
      <label class="sd-f">Ce que tu dis<textarea id="tnTexte" rows="14" placeholder="Colle ton texte ici. Une phrase par ligne, c’est encore plus facile à lire.">${esc(s.texte || '')}</textarea></label>
      <div class="tn-ins"><span class="sd-sub">Ajouter une consigne (tu la vois, tu ne la lis pas) :</span>
        ${['[pause 2]', '[caméra arrière]', '[caméra avant]', '[loup : ]', '[image : ]', '[texte : ]'].map(c => `<button type="button" class="sd-chg" data-tn="ins" data-v="${esc(c)}">${esc(c.replace(/[[\]]/g, '').replace(' : ', ''))}</button>`).join('')}</div>
      <p class="sd-sub" id="tnDur"></p>
      <div class="sd-btns"><button type="button" class="sd-main tn-go" data-tn="shoot">🎥 Tourner</button><button type="button" data-tn="save">💾 Enregistrer</button><button type="button" id="tnMark"></button><button type="button" data-tn="del">Supprimer</button></div>
      <p class="tn-saved" id="tnSaved" role="status"></p>
      <p class="sd-warn" id="tnMsg" role="status">${esc(msg)}</p>
      ${prisesHtml(D)}
    </div>` : `<div class="sd-card tn-edit"><h3>Prépare tes scripts, tourne-les plus tard</h3><p class="sd-sub">Crée un script, colle ce que tu veux dire : il reste enregistré ici. Le jour du tournage, appuie sur 🎥 et lis.</p></div>`}
  </div>`;
  durLabel(); saved(); markBtn();
}
function prisesHtml(D){
  const P = D.prises[cur] || []; if (!P.length) return '';
  return `<div class="tn-prises"><h3>Tes prises</h3>${P.map((p, i) => `<p><b>Prise ${p.n}</b> · ${durTxt(p.dur)} · ${esc(new Date(p.at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))} <button type="button" class="sd-chg" data-tn="sheet" data-i="${i}">📋 Feuille de montage</button></p>`).reverse().join('')}</div>`;
}
function durLabel(){ const el = $('tnDur'), D = data(), s = D && D.scripts[cur]; if (!el || !s) return;
  const b = parse(s.texte), w = b.reduce((n, z) => n + z.words, 0), d = total(b, settings.wpm);
  el.textContent = w ? `${w.toLocaleString('fr-FR')} mots, environ ${durTxt(d)} à ${settings.wpm} mots par minute.${s.fmt !== 'h' && d > 180 ? ' Un short YouTube s’arrête à 3 minutes : il faut raccourcir.' : ''}` : ''; }
function sheetText(s, p){
  return [`FEUILLE DE MONTAGE`, `${s.titre || 'Sans titre'} · prise ${p.n} · ${tc(p.dur)} · ${p.fmt === 'h' ? 'horizontal 16:9' : 'vertical 9:16'}`, `Vidéo : ${p.file}`, ''].concat(p.marks.map(m => `${tc(m.t)}  ${m.x}`)).join('\n');
}
async function copy(t){ try { await navigator.clipboard.writeText(t); return true; } catch(e){ const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } }
function say(t){ msg = t; const el = $('tnMsg'); if (el) el.textContent = t; }

document.addEventListener('input', e => { if (e.target.id === 'tnQ'){ q = e.target.value; return drawRows(); }
  const D = data(); if (!D || !cur || !D.scripts[cur]) return;
  if (e.target.id === 'tnTitre'){ D.scripts[cur].titre = e.target.value; touch(cur); const b = document.querySelector('.tn-row.on b'); if (b) b.textContent = e.target.value || 'Sans titre'; }
  else if (e.target.id === 'tnTexte'){ const g = etat(D, cur); D.scripts[cur].texte = e.target.value; touch(cur); durLabel(); if (etat(D, cur) !== g) drawRows(); else { const sm = document.querySelector('.tn-row.on small'); if (sm) sm.textContent = itemTxt(D.scripts[cur]); } } });
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-tn]'); if (!b || b.closest('#tnShoot')) return;
  const a = b.dataset.tn, D = data(); if (!D) return; msg = '';
  if (a === 'new'){ q = ''; cur = 's' + Date.now().toString(36); D.scripts[cur] = { titre: '', texte: '', fmt: 'v', createdAt: now(), updatedAt: '' }; touch(cur); view(); toEdit(); const t = $('tnTitre'); if (t) t.focus({ preventScroll: true }); }
  else if (a === 'open'){ cur = b.dataset.id; view(); toEdit(); }
  else if (a === 'save'){ H().save(); saved(); }
  else if (a === 'fait' || a === 'refaire'){ D.suivi[cur] = Object.assign({}, D.suivi[cur], { [a]: now() }); H().dirty(); view(); }
  else if (a === 'fmt'){ D.scripts[cur].fmt = b.dataset.v; touch(cur); view(); }
  else if (a === 'del'){ undo = cur; D.scripts[cur].del = now(); touch(cur); cur = null; view(); }
  else if (a === 'restore'){ cur = b.dataset.id; delete D.scripts[cur].del; touch(cur); undo = null; view(); }
  else if (a === 'ins'){ const t = $('tnTexte'), v = b.dataset.v, i = t.selectionStart, pre = i && t.value[i - 1] !== '\n' ? '\n' : '';
    t.setRangeText(pre + v + '\n', i, t.selectionEnd, 'end'); if (v.endsWith(': ]')) t.selectionStart = t.selectionEnd = i + pre.length + v.length - 1; t.focus(); t.dispatchEvent(new Event('input', { bubbles: true })); }
  else if (a === 'sheet'){ const ok = await copy(sheetText(D.scripts[cur], D.prises[cur][+b.dataset.i])); say(ok ? 'Feuille de montage copiée : colle-la à Claude avec la vidéo.' : '⚠ Copie refusée par le navigateur.'); }
  else if (a === 'shoot'){ if (b.dataset.id && b.dataset.id !== cur){ cur = b.dataset.id; view(); } if (!parse(D.scripts[cur].texte).length) return say('⚠ Écris ou colle ton texte avant de tourner. Ton idée est gardée.'); openShoot(); }
});

/* ======================= ÉCRAN DE TOURNAGE ======================= */
let S = null;   // tout l'état du tournage en cours (null = écran fermé)
const root = () => $('tnShoot');
const blocksHtml = B => B.map((b, i) => b.k === 'c' ? `<p class="cue" data-b="${i}"><span>${esc(b.txt)}</span></p>` : `<p data-b="${i}">${esc(b.txt)}</p>`).join('') + '<p class="cue"><span>Fin du texte</span></p>';
// Changer de script sans fermer la caméra : ceux du même format, à tourner d'abord
function others(){ const D = data(), h = S.hz; return alive(D).filter(([id, x]) => (x.fmt === 'h') === h && id !== S.id && parse(x.texte).length).map(([id, x]) => [id, x, etat(D, id)]).filter(z => z[2] !== 'idee').sort((a, b) => (a[2] === 'fait') - (b[2] === 'fait')); }
function swap(id){ const D = data(), s = D.scripts[id]; if (!S || S.state !== 'idle' || !s) return;
  if (S.result) closeDone(); $('tnPick').hidden = true; cur = id;
  Object.assign(S, { id, script: s, blocks: parse(s.texte), pos: 0, v: 0, run: false, idx: -1, hi: -1, tops: null, marks: [] });
  $('tnTxt').innerHTML = blocksHtml(S.blocks); $('tnTime').textContent = '00:00'; labels(); status(S); }
function pick(){ const L = others(), el = $('tnPick'); $('tnSet').hidden = true; S.run = false; labels();
  el.innerHTML = `<div><b>Changer de script</b>${L.map(([id, x, g]) => `<button type="button" class="tn-pk" data-tn="swap" data-id="${esc(id)}"><b>${esc(x.titre || 'Sans titre')}</b><small>${g === 'fait' ? '✅ Déjà tourné · ' : ''}${durTxt(total(parse(x.texte), settings.wpm))}</small></button>`).join('') || `<small>Aucun autre script ${S.hz ? 'horizontal' : 'vertical'} prêt à tourner.</small>`}<button type="button" data-tn="unpick">Garder celui-ci</button></div>`; el.hidden = false; }
function openShoot(){
  if (S) return;
  const D = data(), s = D.scripts[cur], hz = s.fmt === 'h';
  S = { id: cur, script: s, hz, W: hz ? 1920 : 1080, H: hz ? 1080 : 1920, blocks: parse(s.texte), pos: 0, v: 0, run: false, idx: -1, facing: 'user', vid: null, vstream: null, mic: null,
    rec: null, state: 'idle', t0: 0, marks: [], last: 0, quiet: 0, switching: false, result: null, raf: 0, wake: null, seq: 0 };
  const el = document.createElement('div'); el.id = 'tnShoot'; el.className = hz ? 'hz' : 'vt';
  el.innerHTML = `<div class="tn-stage"><div class="tn-frame"><canvas id="tnCv" width="${S.W}" height="${S.H}"></canvas><div class="tn-guides" aria-hidden="true"></div></div></div>
    <div class="tn-prompt" id="tnPrompt"><div class="tn-txt" id="tnTxt">${blocksHtml(S.blocks)}</div><i class="tn-read" aria-hidden="true"></i></div>
    <div class="tn-count" id="tnCount" aria-live="assertive"></div>
    <div class="tn-bar">
      <p class="tn-info"><span id="tnTime">00:00</span><span class="tn-lvl" title="Niveau du micro"><i id="tnLvl"></i></span><span id="tnInfo" role="status">Ouverture de la caméra…</span></p>
      <div class="tn-set" id="tnSet" hidden>
        <div><span>Taille</span><button type="button" data-tn="size" data-v="-2">−</button><b id="tnSize"></b><button type="button" data-tn="size" data-v="2">+</button></div>
        <div><span>Largeur du texte</span><button type="button" data-tn="width" data-v="-6">−</button><b id="tnWidth"></b><button type="button" data-tn="width" data-v="6">+</button></div>
        <div id="tnHautL"><span>Hauteur de l’encart</span><button type="button" data-tn="haut" data-v="-4">−</button><b id="tnHaut"></b><button type="button" data-tn="haut" data-v="4">+</button></div>
        <div><span>Départ dans</span><button type="button" data-tn="cd" class="w" id="tnCd"></button></div>
        ${hz ? '<div><span>Place du texte</span><button type="button" data-tn="pos" class="w" id="tnPos"></button></div>' : '<div><span>Repères YouTube</span><button type="button" data-tn="guides" class="w" id="tnGuides"></button></div>'}
        <div class="tn-dev"><label>Caméra<select id="tnCam"></select></label><label>Micro<select id="tnMic"></select></label></div>
      </div>
      <div class="tn-speed"><button type="button" class="tn-title" data-tn="pick" id="tnTitle" aria-label="Changer de script"></button><button type="button" data-tn="wpm" data-v="-10" aria-label="Moins vite">−</button><b id="tnWpm"></b><button type="button" data-tn="wpm" data-v="10" aria-label="Plus vite">+</button></div>
      <div class="tn-ctl"><button type="button" data-tn="set" aria-label="Réglages">⚙</button><button type="button" data-tn="redo" aria-label="Refaire la phrase">↶<small>Refaire</small></button><button type="button" data-tn="rec" class="tn-rec" id="tnRec" aria-label="Enregistrer"></button><button type="button" data-tn="run" id="tnRun"></button><button type="button" data-tn="flip" aria-label="Retourner la caméra">🔄<small>Caméra</small></button><button type="button" data-tn="quit" id="tnQuit" aria-label="Fermer">✕</button></div>
    </div><div class="tn-done" id="tnDone" hidden></div><div class="tn-done tn-pick" id="tnPick" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add('tn-on');
  S.cv = $('tnCv'); S.cx = S.cv.getContext('2d', { alpha: false });
  labels(); layout(); bindDrag(); if (window.ResizeObserver) new ResizeObserver(barH).observe(el.querySelector('.tn-bar'));
  const me = S;
  (async () => { try { if (coarse() && !document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch(e){}
    try { if (coarse() && screen.orientation && screen.orientation.lock) await screen.orientation.lock(hz ? 'landscape' : 'portrait'); } catch(e){} if (S === me) layout(); })();
  wakeOn(); openDevices(); S.last = performance.now(); S.raf = requestAnimationFrame(tick);
}
async function wakeOn(){ const me = S; try { if (navigator.wakeLock && me && !me.wake){ const w = await navigator.wakeLock.request('screen'); if (S !== me) return w.release(); me.wake = w; w.addEventListener('release', () => { me.wake = null; }); } } catch(e){} }
const info = (t, bad) => { const el = $('tnInfo'); if (el){ el.textContent = t; el.classList.toggle('bad', !!bad); } };

/* --- caméra et micro : deux flux séparés, pour retourner la caméra sans couper le son --- */
const MIC_EXT = /usb|dji|bluetooth|wireless|lav|rx|externe|external|wired/i;
const VID = extra => Object.assign({ width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, extra);
const AUD = id => Object.assign({ echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 }, sampleRate: { ideal: 48000 } }, id ? { deviceId: { exact: id } } : {});   // son brut, comme les shorts
const camErr = e => e && e.name === 'NotAllowedError' ? 'Caméra ou micro refusés : autorise-les pour ce site (cadenas à gauche de l’adresse).' : e && e.name === 'NotFoundError' ? 'Aucune caméra ou aucun micro trouvé.' : e && e.name === 'NotReadableError' ? 'La caméra est déjà utilisée par une autre appli : ferme-la.' : 'Caméra impossible à ouvrir : ' + ((e && e.message) || e);
async function openDevices(){
  const me = S; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return info('⚠ Ce navigateur ne donne pas accès à la caméra. Utilise Chrome.', true);
  let st;
  try {
    const pick = settings.cam && !coarse() ? { deviceId: { ideal: settings.cam } } : { facingMode: { ideal: 'user' } };
    st = await navigator.mediaDevices.getUserMedia({ video: VID(pick), audio: AUD('') });   // une seule demande d'autorisation
  } catch(e){ if (S === me) info('⚠ ' + camErr(e), true); return; }
  if (S !== me){ st.getTracks().forEach(t => t.stop()); return; }
  me.mic = new MediaStream(st.getAudioTracks());
  await setVideo(me, new MediaStream(st.getVideoTracks())); if (S !== me) return;
  let L = []; try { L = await navigator.mediaDevices.enumerateDevices(); } catch(e){} if (S !== me) return;
  me.cams = L.filter(d => d.kind === 'videoinput'); me.mics = L.filter(d => d.kind === 'audioinput');
  const nowId = micId(me), want = me.mics.find(d => d.deviceId === settings.mic) || me.mics.find(d => MIC_EXT.test(d.label || ''));   // micro choisi, sinon micro externe
  if (want && want.deviceId !== nowId) await openMic(me, want.deviceId); if (S !== me) return;
  meter(me); devSelects(me); status(me);
}
const micId = me => { const t = me.mic && me.mic.getAudioTracks()[0]; return t && t.getSettings ? t.getSettings().deviceId : ''; };
async function openMic(me, id){
  try { const m = await navigator.mediaDevices.getUserMedia({ audio: AUD(id) }); if (S !== me) return m.getTracks().forEach(t => t.stop());
    if (me.mic) me.mic.getTracks().forEach(t => t.stop()); me.mic = m; } catch(e){ info('⚠ Ce micro ne répond pas, l’ancien est gardé.', true); } }
function meter(me){ try { if (me.ac) me.ac.close(); me.ac = new (window.AudioContext || window.webkitAudioContext)(); me.an = me.ac.createAnalyser(); me.an.fftSize = 1024; me.ac.createMediaStreamSource(me.mic).connect(me.an); me.buf = new Float32Array(1024); } catch(e){ me.an = null; } }
function devSelects(me){
  const f = (id, L, sel, n) => { const el = $(id); if (!el) return; el.innerHTML = L.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || n + ' ' + (i + 1))}</option>`).join(''); if (sel) el.value = sel; };
  const vt = me.vstream && me.vstream.getVideoTracks()[0]; f('tnCam', me.cams || [], vt && vt.getSettings ? vt.getSettings().deviceId : '', 'Caméra'); f('tnMic', me.mics || [], micId(me), 'Micro'); }
function status(me){ if (S !== me || !me.vid) return; const w = me.vid.videoWidth, h = me.vid.videoHeight, m = me.mic && me.mic.getAudioTracks()[0];
  info(`${Math.min(w, h)}p · ${m ? m.label || 'micro' : 'aucun micro'}`, !m); }
async function setVideo(me, stream){
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream; await v.play().catch(() => {});
  if (!v.videoWidth) await new Promise(r => { const f = setTimeout(r, 4000); v.onloadedmetadata = () => { clearTimeout(f); r(); }; });
  if (S !== me){ stream.getTracks().forEach(t => t.stop()); return; }
  me.vstream = stream; me.vid = v;
  const st = stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings ? stream.getVideoTracks()[0].getSettings() : {};
  me.facing = st.facingMode || me.facing; me.camId = st.deviceId || '';
  S.cv.classList.toggle('mir', me.facing !== 'environment');   // effet miroir à l'écran seulement : la vidéo, elle, est à l'endroit
}
// Le téléphone n'ouvre qu'une caméra à la fois : l'ancienne est fermée d'abord, la dernière image reste affichée entre les deux.
async function flip(devId){
  const me = S; if (!me || me.switching || !me.vid) return;
  const back = me.facing === 'environment' ? 'user' : 'environment', oldFacing = me.facing, oldId = me.camId; let want;
  if (devId) want = { deviceId: { exact: devId } };
  else if (coarse()) want = { facingMode: { exact: back } };
  else { const C = me.cams || []; if (C.length < 2) return info('Une seule caméra branchée sur cet ordinateur.', true); want = { deviceId: { exact: C[(C.findIndex(c => c.deviceId === oldId) + 1) % C.length].deviceId } }; }
  me.switching = true; mark('Changement de caméra : image figée, couper ici'); info('Changement de caméra…');
  me.vstream.getTracks().forEach(t => t.stop());
  let ok = false, bad = '';
  try { const st = await navigator.mediaDevices.getUserMedia({ video: VID(want) }); if (S !== me) return st.getTracks().forEach(t => t.stop()); if (!devId && coarse()) me.facing = back; await setVideo(me, st); ok = true; }
  catch(e){ bad = camErr(e); try { me.facing = oldFacing; await setVideo(me, await navigator.mediaDevices.getUserMedia({ video: VID(oldId ? { deviceId: { exact: oldId } } : { facingMode: { ideal: oldFacing } }) })); } catch(e2){ me.vid = null; } }
  if (S !== me) return; me.switching = false;
  mark(ok ? 'Nouvelle caméra en place' + (coarse() ? (me.facing === 'environment' ? ' (arrière)' : ' (avant)') : '') : 'Caméra non changée');
  devSelects(me); if (ok) status(me); else info('⚠ ' + bad, true);
}

/* --- boucle : image filmée, défilement, repères --- */
const READ = () => settings.size * 0.35;   // la ligne à lire est collée au bord haut, sous l'objectif
function tops(){ return S.tops || (S.tops = [...$('tnTxt').children].map(p => p.offsetTop)); }
function tick(t){
  const me = S; if (!me) return; me.raf = requestAnimationFrame(tick);
  const dt = Math.min(1, (t - me.last) / 1000); me.last = t;
  const v = me.vid; if (v && !me.switching && v.readyState >= 2 && v.videoWidth){ const k = Math.max(me.W / v.videoWidth, me.H / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; me.cx.drawImage(v, (me.W - w) / 2, (me.H - h) / 2, w, h); }
  const T = tops(), n = me.blocks.length, end = T[n] || 0;
  let i = 0; while (i < n - 1 && T[i + 1] <= me.pos + 1) i++;
  const goal = me.run && me.pos < end ? (T[i + 1] - T[i]) / blockDur(me.blocks[i], settings.wpm) : 0;
  me.v += (goal - me.v) * Math.min(1, dt * 7); if (!me.run || me.pos >= end) me.v = 0;
  me.pos = clamp(me.pos + me.v * dt, 0, end);
  $('tnTxt').style.transform = `translateY(${(READ() - me.pos).toFixed(2)}px)`;
  // le jaune passe à la phrase suivante dès qu'elle arrive en haut (un peu avant la fin du défilement de la précédente)
  const hi = i < n - 1 && T[i + 1] - me.pos < settings.size * 0.8 ? i + 1 : i; if (hi !== me.hi){ const P = $('tnTxt').children; if (P[me.hi]) P[me.hi].classList.remove('on'); P[hi].classList.add('on'); me.hi = hi; }
  if (i !== me.idx){ const a = me.idx >= 0 && me.idx < i ? me.idx + 1 : i; me.idx = i; if (me.state === 'rec') for (let j = a; j <= i; j++) markBlock(j); }
  if (me.state === 'rec'){ const s = (t - me.t0) / 1000; $('tnTime').textContent = tc(s).slice(0, 5); }
  if (me.an){ me.an.getFloatTimeDomainData(me.buf); let m = 0; for (const z of me.buf) m = Math.max(m, Math.abs(z)); $('tnLvl').style.width = Math.min(100, Math.sqrt(m) * 110) + '%';
    me.quiet = m < 0.004 ? me.quiet + dt : 0; if (me.quiet > 4 && !me.warned){ me.warned = true; info('⚠ Le micro ne capte rien : vérifie qu’il est allumé.', true); } else if (me.warned && !me.quiet){ me.warned = false; status(me); } }
}
function mark(x){ if (S && S.state === 'rec') S.marks.push({ t: Math.max(0, (performance.now() - S.t0) / 1000), x }); }
function markBlock(i){ const b = S.blocks[i]; if (b) mark(b.k === 'c' ? '► ' + b.txt.toUpperCase() : '« ' + (b.txt.length > 70 ? b.txt.slice(0, 70) + '…' : b.txt) + ' »'); }
function setRun(on){ S.run = on; labels(); }
// Phrase ratée : le texte revient au début de la phrase, on la redit ; l'enregistrement continue et le raté est noté.
function redo(){ const T = tops(); let i = S.idx; if (S.pos - T[i] < settings.size && i > 0) i--; while (i > 0 && S.blocks[i].k === 'c') i--;
  mark('✂ RATÉ : phrase redite ensuite, garder la dernière version'); S.pos = T[i]; S.v = 0; S.idx = -1; }
function bindDrag(){ const el = $('tnPrompt'); let y = null, moved = false, was = false;
  el.addEventListener('pointerdown', e => { y = e.clientY; moved = false; was = S.run; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (y == null || !S) return; const d = e.clientY - y; if (!moved && Math.abs(d) < 8) return; if (!moved){ moved = true; S.run = false; } S.pos = clamp(S.pos - d, 0, tops()[S.blocks.length]); y = e.clientY; });
  const up = () => { if (y == null || !S) return; y = null; if (moved) setRun(was); else setRun(!S.run); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); S.pos = clamp(S.pos + e.deltaY / 2, 0, tops()[S.blocks.length]); }, { passive: false }); }

/* --- affichage --- */
function layout(){ if (!S) return; const el = root(), p = $('tnPrompt'); el.dataset.pos = S.hz ? settings.pos : 'haut'; el.style.setProperty('--tn-h', settings.haut + '%');
  barH();
  p.style.setProperty('--tn-w', settings.width + '%'); p.style.setProperty('--tn-s', settings.size + 'px'); el.classList.toggle('g', settings.guides && !S.hz);
  const T = S.tops, i = Math.max(0, S.idx), f = T && T[i + 1] > T[i] ? (S.pos - T[i]) / (T[i + 1] - T[i]) : 0;   // on garde sa place dans le texte quand la taille change
  S.tops = null; const N = tops(); S.pos = N[i] + f * ((N[i + 1] || N[i]) - N[i]); }
// L'image tient entre l'encart et les boutons, dont la hauteur change avec les messages (réglages ouverts : posés par-dessus)
function barH(){ if (S && $('tnSet').hidden) root().style.setProperty('--tn-b', document.querySelector('#tnShoot .tn-bar').offsetHeight + 4 + 'px'); }
const POS = { haut: 'En haut', gauche: 'À gauche', droite: 'À droite' };
function labels(){ if (!S) return; const set = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  set('tnWpm', settings.wpm + ' mots/min'); set('tnSize', settings.size); set('tnWidth', settings.width + ' %'); set('tnHaut', settings.haut + ' %'); $('tnHautL').hidden = S.hz && settings.pos !== 'haut'; set('tnCd', settings.cd + ' secondes'); set('tnPos', POS[settings.pos]); set('tnGuides', settings.guides ? 'Affichés' : 'Cachés');
  $('tnRun').innerHTML = (S.run ? '⏸' : '▶') + '<small>Texte</small>'; $('tnRun').setAttribute('aria-label', S.run ? 'Arrêter le texte' : 'Faire défiler le texte');
  const r = $('tnRec'), on = S.state === 'rec'; r.classList.toggle('on', on); r.disabled = S.state === 'saving'; r.setAttribute('aria-label', on ? 'Arrêter l’enregistrement' : S.state === 'count' ? 'Annuler le départ' : 'Enregistrer');
  $('tnQuit').hidden = S.state !== 'idle'; $('tnTitle').hidden = S.state !== 'idle'; set('tnTitle', '📄 ' + (S.script.titre || 'Sans titre') + ' ▾'); }

/* --- enregistrement --- */
async function record(){
  const me = S; if (!me) return;
  if (me.state === 'count'){ me.seq++; me.state = 'idle'; $('tnCount').textContent = ''; return labels(); }
  if (me.state === 'rec') return stop();
  if (me.state !== 'idle') return;
  if (!me.vid) return info('⚠ La caméra n’est pas prête.', true);
  if (!me.cv.captureStream) return info('⚠ Enregistrement impossible dans ce navigateur. Utilise Chrome.', true);
  const seq = ++me.seq; me.state = 'count'; me.run = false; me.pos = 0; me.v = 0; $('tnSet').hidden = true; labels();
  for (let c = settings.cd; c > 0; c--){ $('tnCount').textContent = c; await new Promise(r => setTimeout(r, 1000)); if (S !== me || me.seq !== seq) return; }
  $('tnCount').textContent = '';
  const stream = me.cv.captureStream(30); if (me.mic) me.mic.getAudioTracks().forEach(t => stream.addTrack(t));
  let rec = null, chunks = []; const bps = 12e6;
  // Short : vrai MP4 (YouTube sur téléphone). Masterclass : longue, donc MediaRecorder, qui ne garde pas tout en mémoire vive.
  if (!me.hz && window.WOLF_MP4) try { rec = await WOLF_MP4.create(stream, { width: me.W, height: me.H, videoBitsPerSecond: bps }); } catch(e){ rec = null; }
  if (S !== me || me.seq !== seq) return;
  try {
    if (!rec){ const mime = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
      rec = new MediaRecorder(stream, Object.assign({ videoBitsPerSecond: bps, audioBitsPerSecond: 192000 }, mime ? { mimeType: mime } : {})); }
    rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = () => finish(me, rec, chunks); rec.start(1000);
  } catch(e){ me.state = 'idle'; labels(); return info('⚠ Enregistrement impossible : ' + e.message, true); }
  me.rec = rec; me.state = 'rec'; me.t0 = performance.now(); me.marks = []; me.idx = -1; setRun(true);
}
function stop(){ if (!S || S.state !== 'rec') return; S.dur = (performance.now() - S.t0) / 1000; S.state = 'saving'; S.run = false; labels(); info('Préparation de la vidéo…'); S.rec.stop(); }
const slug = s => String(s || 'sans-titre').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'sans-titre';
function finish(me, rec, chunks){
  if (S === me){ me.state = 'idle'; me.rec = null; labels(); }
  const type = rec.mimeType || 'video/mp4', blob = rec.blob || (chunks.length ? new Blob(chunks, { type }) : null);
  if (!blob || !blob.size) return info('⚠ Vidéo non enregistrée : ' + ((rec.error && rec.error.message) || rec.error || 'aucune image reçue'), true);
  const D = data(), P = D.prises[me.id] = D.prises[me.id] || [], n = P.length ? P[P.length - 1].n + 1 : 1;
  const file = `${slug(me.script.titre)}-prise${n}-${new Date().toLocaleDateString('sv')}.${/mp4/.test(type) ? 'mp4' : 'webm'}`;
  const p = { n, at: now(), dur: me.dur, fmt: me.hz ? 'h' : 'v', file, marks: me.marks }; P.push(p); if (P.length > 30) P.shift(); H().dirty();
  const url = URL.createObjectURL(blob); dl(url, file);   // toujours téléchargée : une prise n'est jamais perdue
  if (S !== me) return setTimeout(() => URL.revokeObjectURL(url), 60000);
  me.result = { blob, url, p }; status(me);
  const el = $('tnDone'), files = [new File([blob], file, { type: blob.type })], can = navigator.canShare && navigator.canShare({ files }), nx = others().find(z => z[2] === 'pret');
  el.innerHTML = `<div><video src="${url}" controls playsinline></video><b>Prise ${n} enregistrée, ${durTxt(p.dur)}</b><small>${esc(file)} · ${(blob.size / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo, dans tes téléchargements${rec.audioError ? ' · ⚠ problème de son, réécoute-la' : ''}</small>
    <button type="button" class="sd-main" data-tn="again">Refaire une prise</button>${nx ? `<button type="button" data-tn="swap" data-id="${esc(nx[0])}">Script suivant : ${esc(nx[1].titre || 'Sans titre')}</button>` : ''}${can ? '<button type="button" data-tn="share">Partager la vidéo</button>' : ''}<button type="button" data-tn="dsheet">📋 Copier la feuille de montage</button><button type="button" data-tn="quit">Terminer</button></div>`;
  el.hidden = false;
}
function dl(url, name){ const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
function closeDone(){ const el = $('tnDone'); el.hidden = true; el.innerHTML = ''; if (S.result){ const u = S.result.url; setTimeout(() => URL.revokeObjectURL(u), 60000); S.result = null; } S.pos = 0; S.v = 0; $('tnTime').textContent = '00:00'; }
function quit(){ const me = S; if (!me || me.state !== 'idle') return; if (me.result) closeDone(); cancelAnimationFrame(me.raf); S = null;
  [me.vstream, me.mic].forEach(st => st && st.getTracks().forEach(t => t.stop())); try { if (me.ac) me.ac.close(); } catch(e){} try { if (me.wake) me.wake.release(); } catch(e){}
  root().remove(); document.body.classList.remove('tn-on'); try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch(e){} try { if (document.fullscreenElement) document.exitFullscreen(); } catch(e){} view(); }

/* --- boutons, clavier, télécommande --- */
function act(a, v, b){
  if (a === 'rec') record(); else if (a === 'run') setRun(!S.run); else if (a === 'redo') redo(); else if (a === 'flip') flip(); else if (a === 'quit') quit();
  else if (a === 'set') $('tnSet').hidden = !$('tnSet').hidden;
  else if (a === 'again') closeDone();
  else if (a === 'pick'){ if (S.state === 'idle') pick(); } else if (a === 'unpick') $('tnPick').hidden = true; else if (a === 'swap') swap(b.dataset.id);
  else if (a === 'share') navigator.share({ files: [new File([S.result.blob], S.result.p.file, { type: S.result.blob.type })] }).catch(() => {});
  else if (a === 'dsheet') copy(sheetText(S.script, S.result.p)).then(ok => { b.textContent = ok ? '✔ Copiée : colle-la à Claude avec la vidéo' : '⚠ Copie refusée'; });
  else { if (a === 'wpm') settings.wpm = clamp(settings.wpm + v, 70, 260); if (a === 'size') settings.size = clamp(settings.size + v, 16, 80); if (a === 'width') settings.width = clamp(settings.width + v, 28, 100);
    if (a === 'haut') settings.haut = clamp(settings.haut + v, 27, 59);
    if (a === 'cd') settings.cd = { 3: 5, 5: 10, 10: 3 }[settings.cd] || 5; if (a === 'pos') settings.pos = { haut: 'gauche', gauche: 'droite', droite: 'haut' }[settings.pos]; if (a === 'guides') settings.guides = !settings.guides;
    saveSet(); labels(); if (a !== 'wpm' && a !== 'cd') layout(); }
}
document.addEventListener('click', e => { const b = S && e.target.closest && e.target.closest('#tnShoot [data-tn]'); if (!b) return; try { if (navigator.vibrate) navigator.vibrate(12); } catch(x){} act(b.dataset.tn, +b.dataset.v || 0, b); if (b.blur) b.blur(); });
document.addEventListener('change', async e => { const me = S; if (!me) return;
  if (e.target.id === 'tnCam'){ settings.cam = e.target.value; saveSet(); flip(e.target.value); }
  if (e.target.id === 'tnMic'){ if (me.state !== 'idle'){ devSelects(me); return info('Change de micro avant d’enregistrer.', true); } settings.mic = e.target.value; saveSet(); await openMic(me, e.target.value); if (S === me){ meter(me); devSelects(me); status(me); } } });
document.addEventListener('keydown', e => {
  if (!S || e.ctrlKey || e.altKey || e.metaKey || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  const remote = ['Enter', 'AudioVolumeUp', 'AudioVolumeDown', 'VolumeUp', 'VolumeDown', 'MediaPlayPause', 'MediaPlay', 'Camera'].includes(e.key);   // télécommande : départ, puis texte arrêté / relancé
  const k = remote ? 'remote' : { ' ': 'run', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'redo', r: 'rec', R: 'rec', c: 'flip', C: 'flip', Escape: 'quit' }[e.key]; if (!k) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat && k !== 'up' && k !== 'down') return;
  if (!$('tnPick').hidden){ if (k === 'quit') $('tnPick').hidden = true; return; }
  if (!$('tnDone').hidden){ if (k === 'quit') quit(); return; }
  if (k === 'remote') S.state === 'idle' ? record() : S.state === 'rec' && setRun(!S.run); else if (k === 'up') act('wpm', 10); else if (k === 'down') act('wpm', -10); else act(k, 0);
}, true);
window.addEventListener('resize', () => { if (S) layout(); });
document.addEventListener('visibilitychange', () => { if (!S) return; if (document.hidden) mark('⚠ Appli quittée : image figée'); else { mark('Retour dans l’appli'); wakeOn(); } });
window.addEventListener('beforeunload', e => { if (S && S.state !== 'idle'){ e.preventDefault(); e.returnValue = ''; } });

window.TOURNAGE_UI = { view, _test: { parse, total, sheetText, etat, state: () => S, settings } };
})();
