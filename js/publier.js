/* ================================================================================================
   PUBLIER EN LIGNE + VERSION À JOUR (2026-11-10)
   ------------------------------------------------------------------------------------------------
   Les données vivent dans des fichiers du PC (serveur local). Le site public (GitHub Pages, ouvert depuis un téléphone
   ou un autre ordinateur) n'a pas ce serveur : il lit des COPIES EN LECTURE SEULE rangées dans data/public/.
   Le bouton « 🌐 Publier en ligne » (visible seulement sur le PC) prépare ces copies et les envoie sur GitHub :
     - Wolf Portfolio seul (JAMAIS le PEA ni le CTO : la copie est construite par MP_UI.publicSnapshot),
     - Atelier d'analyses (sans la corbeille) et ses images,
     - Prix par secteur,
     - données de l'onglet Analyse (data/tv-analyse.json, choix de l'utilisateur du 2026-11-10).

   ENVOI AUTOMATIQUE VERS LE TÉLÉPHONE (2026-12-02, demande de l'utilisateur) : le Wolf Portfolio part
   seul, 15 s après chaque enregistrement, à l'ouverture de l'appli s'il a changé, et au moins toutes les 6 h. Il va sur la
   branche « donnees-publiques » (un seul commit, remplacé à chaque envoi : ni le code ni master ne sont touchés), lue par
   wolfPublicCopy() (app.js). Prix par secteur (notes et valorisations :
   AUTO_PRIX, désactivé tant que l'utilisateur ne l'a pas demandé), l'Atelier et les données de l'onglet Analyse : au clic seulement.

   VERSION À JOUR : quand l'onglet redevient visible (ou toutes les 10 minutes), la page compare sa version à celle du
   serveur et se recharge seule s'il y en a une plus récente et qu'aucune saisie n'est en cours.
   ================================================================================================ */
(function(){
'use strict';
const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const post = (url, body, raw) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Wolf-IA': '1' }, body: raw ? body : JSON.stringify(body) });

function setMsg(t, kind){
  let el = document.getElementById('publishMsg');
  if (!el){ el = document.createElement('div'); el.id = 'publishMsg'; el.className = 'at-toast'; document.body.appendChild(el); }
  el.innerHTML = '<span></span>'; el.firstChild.textContent = t;
  el.style.borderColor = kind === 'err' ? 'var(--red)' : kind === 'ok' ? 'var(--green)' : '';
  el.classList.add('on');
  clearTimeout(setMsg.tm); if (kind) setMsg.tm = setTimeout(() => el.classList.remove('on'), kind === 'err' ? 12000 : 7000);
}
async function publish(btn){
  if (btn.disabled) return; btn.disabled = true;
  try {
    setMsg('Préparation des copies à publier…');
    const done = [];
    const send = async (name, data) => { const r = await post('/api/publish/file?name=' + name, data); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(name + ' : ' + (j.error || 'refusé')); };
    const wolf = window.MP_UI && window.MP_UI.publicSnapshot ? await window.MP_UI.publicSnapshot() : null;
    if (wolf){
      // garde-fou : la copie ne doit contenir AUCUNE opération du PEA ni du CTO
      if ((wolf.D.accounts.pea.ops || []).length || (wolf.D.accounts.cto.ops || []).length) throw new Error('copie du portefeuille invalide (comptes personnels présents) : rien n\'a été publié');
      await send('portefeuille-wolf.json', wolf); done.push('Wolf Portfolio');
    }
    const at = window.ATELIER_UI && window.ATELIER_UI.snapshot ? await window.ATELIER_UI.snapshot() : null;
    if (at){ await send('atelier.json', at.data); done.push('Atelier d\'analyses'); }
    const px = window.PRIX_UI && window.PRIX_UI.snapshot ? await window.PRIX_UI.snapshot() : null;
    if (px){ await send('prix.json', px); done.push('Prix par secteur'); }
    setMsg('Envoi sur le site public…');
    setMsg('Envoi sur le site public (cours et logos TradingView : 1 à 2 minutes)…');
    // symboles TradingView des entreprises de l'onglet Analyse : leurs cours hebdomadaires et leurs logos sont publiés
    const prices = typeof companies === 'undefined' ? [] : [...new Set(Object.values(companies).map(h => { const l = h[h.length - 1] || {}; return String(l.ticker || '').includes(':') ? l.ticker : (l.tvSymbol || ''); }).filter(x => /^[A-Za-z0-9_.!&-]{1,24}:[A-Za-z0-9_.!&-]{1,24}$/.test(x)))].slice(0, 400);
    const r = await post('/api/publish/go', { media: at ? at.media : [], tv: true, prices });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error((j.error || 'envoi refusé') + (j.log ? ' — ' + String(j.log).trim().split('\n').pop() : ''));
    if (j.tv) done.push('données de l\'onglet Analyse');
    if (j.prices) done.push('cours et logos de ' + j.prices + ' entreprises');
    setMsg(j.test ? '🧪 Instance de test : copies écrites, rien n\'a été envoyé.' : '🌐 Publié : ' + done.join(', ') + '. Le site public se met à jour d\'ici 1 à 2 minutes.', 'ok');
  } catch(e){ setMsg('⚠ Publication impossible : ' + (e.message || 'erreur'), 'err'); }
  btn.disabled = false;
}
function addButton(){
  if (!isLocal) return;
  const ref = document.getElementById('refreshBtn'); if (!ref || document.getElementById('publishBtn')) return;
  const b = document.createElement('button'); b.type = 'button'; b.id = 'publishBtn'; b.className = 'refresh-btn publish-btn'; b.textContent = '🌐 Publier en ligne';
  b.title = 'Met à jour le site public (téléphone, autres ordinateurs) : Wolf Portfolio, Atelier d\'analyses, Prix par secteur, onglet Analyse. Jamais le PEA ni le CTO.';
  b.addEventListener('click', () => publish(b));
  ref.parentNode.insertBefore(b, ref.nextSibling);
}

/* ---------- envoi automatique vers le téléphone ---------- */
const AUTO_KEY = 'wolfAutoPub', AUTO_MAX = 6 * 3600 * 1000, AUTO_PRIX = false;
let autoTimer = null, autoBusy = false, autoWarned = false;
const autoSoon = ms => { clearTimeout(autoTimer); autoTimer = setTimeout(autoPublish, ms); };
async function autoPublish(){
  if (!isLocal) return;
  if (autoBusy) return autoSoon(15000);
  autoBusy = true;
  try {
    const wolf = window.MP_UI && await MP_UI.publicSnapshotQuiet();
    if (!wolf) throw new Error('portefeuille illisible');
    if (wolf.D.accounts.pea.ops.length || wolf.D.accounts.cto.ops.length) throw new Error('copie invalide');
    const pj = !AUTO_PRIX ? {} : await (await fetch('/api/store/load?name=prix', { cache: 'no-store' })).json();
    const prix = pj.ok && pj.data ? { version: 1, publishedAt: new Date().toISOString(), items: pj.data.items || {} } : null;
    // Perso (PEA, CTO, épargne, SCPI) : seulement si une phrase secrète a été choisie, et toujours CHIFFRÉ (js/coffre.js).
    const key = window.WOLF_COFFRE && WOLF_COFFRE.pcKey();
    // sans clé : on ne touche aux copies perso / fiches QUE si l'envoi a été arrêté ici (sinon ce navigateur n'a juste pas la clé)
    const stopped = !key && window.WOLF_COFFRE && WOLF_COFFRE.pcStopped && WOLF_COFFRE.pcStopped();
    const perso = key && window.MP_UI && MP_UI.persoSnapshotQuiet ? await MP_UI.persoSnapshotQuiet() : null;
    if (key && !perso) throw new Error('copie perso illisible');
    const studio = await studioCopy(key);
    const fiches = key ? await fichesCopy() : null;
    const txt = JSON.stringify([wolf.D, prix && prix.items, perso && perso.D, key && key.salt, studio, fiches && fiches.sig]);
    let h = 5381; for (let i = 0; i < txt.length; i++) h = (h * 33 ^ txt.charCodeAt(i)) >>> 0;
    const sig = h + '-' + txt.length;
    let last = {}; try { last = JSON.parse(localStorage.getItem(AUTO_KEY)) || {}; } catch(e){}
    if (last.sig !== sig || Date.now() - (last.at || 0) > AUTO_MAX){
      const send = async (url, body, raw) => { const r = await post(url, body, raw); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || 'serveur à redémarrer, relance le raccourci'); };
      await send('/api/publish/file?auto=1&name=portefeuille-wolf.json', wolf);
      if (prix) await send('/api/publish/file?auto=1&name=prix.json', prix);
      // perso : la copie chiffrée, ou une copie vide « arrêtée » qui remplace l'ancienne si l'envoi a été désactivé
      if (key || stopped) await send('/api/publish/file?auto=1&name=perso.enc.json', perso ? await WOLF_COFFRE.seal(perso, key) : { v: 1, off: true, at: new Date().toISOString() });
      if (studio) await send('/api/publish/file?auto=1&name=studio.json', studio);
      // fiches thèse (short « Fiche thèse » sur le téléphone) : CHIFFRÉES avec la même clé que le perso, jamais en clair
      if (key || stopped) await send('/api/publish/file?auto=1&name=fiches.enc.json', fiches ? await WOLF_COFFRE.seal({ items: fiches.items }, key) : { v: 1, off: true, at: new Date().toISOString() });
      await autoStickers(send);
      if (studio) await autoMinis(studio.items);
      await send('/api/publish/auto', {});
      try { localStorage.setItem(AUTO_KEY, JSON.stringify({ sig, at: Date.now() })); } catch(e){}
      if (last.sig !== sig) setMsg('📱 Envoyé au téléphone (visible d\'ici une minute).', 'ok');
    }
    autoWarned = false;
  } catch(e){
    if (!autoWarned) setMsg('⚠ Envoi vers le téléphone impossible : ' + (e.message || 'erreur') + '. Nouvel essai toutes les 5 minutes.', 'err');
    autoWarned = true; autoSoon(5 * 60 * 1000);
  }
  autoBusy = false;
}
/* ---------- pour tourner les shorts sur le téléphone (2026-12-19) ----------
   Le téléphone ne peut pas lire les cours passés de TradingView (le websocket refuse tout autre site que tradingview.com) :
   le PC envoie les clôtures HEBDOMADAIRES (ajustées des divisions) des titres suivis — onglet Analyse, watchlists
   TradingView, Prix par secteur, Wolf Portfolio, Studio, Tier list, indices et matières premières. JAMAIS les titres qui ne
   sont qu'en PEA / CTO (la liste trahirait le portefeuille perso ; leurs cours voyagent dans la copie chiffrée).
   Le serveur lance la relecture en arrière-plan (sans bloquer l'appli) ; le fichier part au prochain envoi automatique.
   Miniatures enregistrées et programmes du Sommaire hebdo (studio.json : rien de personnel) et loups des shorts partent aussi. */
const PRICES_KEY = 'wolfAutoPrices', PRICES_MAX = 20 * 3600 * 1000;
const SYM_RE = /^[A-Za-z0-9_.!&-]{1,24}:[A-Za-z0-9_.!&-]{1,24}$/;
/* Fiches thèse pour le téléphone : les infos de chaque fiche + ses 2 aperçus réduits (JPEG 720 px, intégrés), sans le PDF.
   Les aperçus montrent le verdict : la copie part CHIFFRÉE (même clé que le perso), seulement si « 📱 Perso sur le téléphone » est actif. */
const ficheImgCache = {};
async function fichePage(f){
  if (ficheImgCache[f]) return ficheImgCache[f];
  const im = new Image(); im.src = '/api/atelier/media?f=' + encodeURIComponent(f);
  await im.decode();
  const w = Math.min(720, im.naturalWidth), h = Math.round(im.naturalHeight * w / im.naturalWidth), c = document.createElement('canvas');
  c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
  return (ficheImgCache[f] = c.toDataURL('image/jpeg', 0.78));
}
async function fichesCopy(){
  try { const j = await (await fetch('/api/store/load?name=fiches', { cache: 'no-store' })).json();
    if (!j.ok || !j.data) return null;
    const items = {}, sig = [];
    for (const [id, it] of Object.entries(j.data.items || {})){
      const o = Object.assign({}, it); delete o.pdf; o.pages = [];
      for (const f of (it.pages || []).slice(0, 2)){ try { o.pages.push(await fichePage(f)); } catch(e){} }
      items[id] = o; sig.push(id + ':' + (it.pages || []).join(',') + ':' + (it.date || ''));
    }
    return { items, sig: sig.sort().join('|') };
  } catch(e){ return null; }
}
async function studioCopy(key){
  try { const j = await (await fetch('/api/store/load?name=studio', { cache: 'no-store' })).json();
    if (!j.ok || !j.data) return null;
    const out = { version: 1, at: new Date().toISOString(), items: j.data.items || {}, progs: j.data.progs || {} };
    // textes du prompteur (js/tournage.js) : pas encore publiés, donc CHIFFRÉS avec la clé du coffre ; sans clé, rien ne part
    const scripts = Object.fromEntries(Object.entries(j.data.scripts || {}).filter(([, s]) => s && !s.del));
    if (key && Object.keys(scripts).length) out.tour = await WOLF_COFFRE.seal({ scripts }, key);
    return out;
  } catch(e){ return null; }
}
async function priceUniverse(){
  const out = new Set(['EURONEXT:PX1', 'SP:SPX', 'TVC:CAC40', 'TVC:SPX', 'FX_IDC:EURUSD', 'TVC:GOLD', 'TVC:SILVER', 'TVC:USOIL', 'TVC:UKOIL', 'COMEX:HG1!', 'NYMEX:NG1!', 'TVC:PLATINUM', 'BITSTAMP:BTCUSD', 'BITSTAMP:ETHUSD']);
  const add = s => { if (typeof s === 'string' && SYM_RE.test(s) && !s.startsWith('###')) out.add(s); };
  const scan = txt => { (String(txt).match(/"(?:sym|symbol|tvSym|tv)"\s*:\s*"([^"]{3,50})"/g) || []).forEach(m => add(m.replace(/^.*:\s*"|"$/g, ''))); };
  try { if (typeof companies !== 'undefined') Object.values(companies).forEach(h => { const l = h[h.length - 1] || {}; add(String(l.ticker || '').includes(':') ? l.ticker : l.tvSymbol); }); } catch(e){}
  try { const w = await (await fetch('data/tv-watchlists.json', { cache: 'no-store' })).json(); (w.lists || []).forEach(l => (l.symbols || []).forEach(add)); } catch(e){}
  try { if (window.PRIX_UI) (await PRIX_UI.pubItems()).forEach(it => add(it.sym)); } catch(e){}
  try { const wolf = window.MP_UI && await MP_UI.publicSnapshotQuiet(); if (wolf) Object.keys(wolf.hist || {}).forEach(add); } catch(e){}
  try { const j = await (await fetch('/api/store/load?name=studio', { cache: 'no-store' })).json(); if (j.ok) scan(JSON.stringify(j.data)); } catch(e){}
  try { if (typeof tierListLogos !== 'undefined') Object.values(tierListLogos || {}).forEach(v => add(v && v.sym)); } catch(e){}
  return [...out].slice(0, 1500);
}
async function autoPrices(){
  let last = 0; try { last = +localStorage.getItem(PRICES_KEY) || 0; } catch(e){}
  if (Date.now() - last < PRICES_MAX) return;
  const symbols = await priceUniverse();
  const r = await post('/api/publish/autoprices', { symbols }); const j = await r.json().catch(() => ({}));
  if (r.ok && j.ok){ try { localStorage.setItem(PRICES_KEY, String(Date.now())); } catch(e){} setTimeout(() => autoSoon(0), 12 * 60 * 1000); }   // envoi une fois les cours relus
}
// Miniatures enregistrées en image COMPLÈTE (loup de la banque compris : le téléphone n'a pas la banque) -> stk/mini_<id>_<date>.jpg,
// lues par le short « Nouvelle vidéo » du téléphone. Une miniature modifiée change de nom (date) : jamais d'ancienne image servie.
async function autoMinis(items){
  if (!window.STUDIO_UI || !STUDIO_UI.miniJpeg) return;
  let done = {}; try { done = JSON.parse(localStorage.getItem('wolfAutoMinis')) || {}; } catch(e){}
  for (const [id, it] of Object.entries(items || {})){
    const k = STUDIO_UI.miniKey(id, it); if (done[id] === k) continue;
    try { const b64 = await STUDIO_UI.miniJpeg(it);
      const r = await post('/api/publish/file?auto=1&name=' + encodeURIComponent('stk/' + k + '.jpg'), { b64 });
      if (r.ok) done[id] = k; } catch(e){ console.warn('miniature pour le téléphone', id, e); }
  }
  try { localStorage.setItem('wolfAutoMinis', JSON.stringify(done)); } catch(e){}
}
async function autoStickers(send){
  const list = window.STUDIO_UI && STUDIO_UI.stickers ? STUDIO_UI.stickers() : [];
  let done = {}; try { done = JSON.parse(localStorage.getItem('wolfAutoStickers')) || {}; } catch(e){}
  for (const [k, url] of list){
    if (done[k] === url) continue;
    try { const b = await (await fetch(url)).blob(); if (!b.size || !/^image\/(png|jpeg)/.test(b.type) || b.size > 2.5e6) continue;
      const b64 = await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = ko; fr.readAsDataURL(b); });
      // toujours « .png » côté téléphone (js/studio.js, stkUrl) : le navigateur lit le contenu, pas l'extension
      const r = await post('/api/publish/file?auto=1&name=' + encodeURIComponent('stk/' + k + '.png'), { b64 });
      if (r.ok) done[k] = url; } catch(e){}
  }
  try { localStorage.setItem('wolfAutoStickers', JSON.stringify(done)); } catch(e){}
}
if (isLocal){
  window.addEventListener('load', () => setTimeout(() => autoPrices().catch(() => {}), 60000));
  setInterval(() => autoPrices().catch(() => {}), 2 * 3600 * 1000);
}
if (isLocal){
  window.addEventListener('wolf:saved', () => autoSoon(3000));   // téléphone à jour en moins d'une minute (2026-12-20)
  window.addEventListener('load', () => autoSoon(20000));
  setInterval(() => autoSoon(0), 30 * 60 * 1000);
}

/* ---------- toujours la dernière version ---------- */
const myVersion = () => [...document.querySelectorAll('script[src*="?v="], link[href*="?v="]')].map(e => (e.getAttribute('src') || e.getAttribute('href'))).join('|');
let checking = false;
async function checkVersion(){
  if (checking || document.hidden) return; checking = true;
  try {
    const r = await fetch('index.html?_=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0;
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    const remote = [...doc.querySelectorAll('script[src*="?v="], link[href*="?v="]')].map(e => (e.getAttribute('src') || e.getAttribute('href'))).join('|');
    const a = document.activeElement, typing = a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    // jamais de rechargement pendant un tournage (.tn-on, .sd-shooting) : la prise serait perdue
    const busy = typing || document.querySelector('.at-modal-bg, .mp-modal-bg, .at-fiche, .stylo-on, .tn-on, .sd-shooting, .sd-done');
    if (remote && remote !== myVersion() && !busy){
      // Garde-fou : une seule tentative par version distante toutes les 2 minutes (jamais de boucle de rechargements)
      const memo = (() => { try { return JSON.parse(sessionStorage.getItem('wolfVerTry')) || {}; } catch(x){ return {}; } })();
      if (memo.v === remote && Date.now() - memo.t < 120000) return;
      try { sessionStorage.setItem('wolfVerTry', JSON.stringify({ v: remote, t: Date.now() })); } catch(x){}
      // Adresse neuve (?maj=…) : le téléphone ne peut pas resservir l'ancienne page gardée en mémoire (GitHub la garde 10 min)
      location.replace(location.pathname + '?maj=' + Date.now() + location.hash);
    }
  } catch(e){ /* hors ligne : on réessaiera */ }
  checking = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
window.addEventListener('pageshow', () => checkVersion());   // aussi à l'ouverture de l'appli (pas seulement au retour)
setTimeout(checkVersion, 3000);
// Après une mise à jour : adresse nettoyée et petit message
if (/[?&]maj=\d+/.test(location.search)){
  try { history.replaceState(null, '', location.pathname + location.hash); } catch(e){}
  window.addEventListener('DOMContentLoaded', () => {
    const t = document.createElement('div'); t.textContent = '✔ Appli mise à jour';
    t.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:3000;padding:10px 16px;border-radius:12px;background:#D9A441;color:#0D1013;font:600 14px sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)';
    document.body.appendChild(t); setTimeout(() => t.remove(), 4000);
  });
}
setInterval(checkVersion, 10 * 60 * 1000);

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
})();
