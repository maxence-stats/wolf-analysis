/* ============================================================
   MES PUBS (2026-12-23, maquette « Parcours vidéo et pubs » validée, voir docs/pubs-videos.md)
   Une seule source pour les textes, les liens et les écrans de pub des vidéos : page #pagePubs, tournage et description (js/parcours-video.js).
   Enregistré : localStorage `wolfPubs` { v, p:{ cle:{ dire, desc, lien, n } } } = seulement ce qu'il a changé, le reste vient de BASE.
   Les écrans font 1600 × 900 et sont mis à l'échelle de leur boîte (poser). Images : data/pubs/ (ses visuels, loups détourés).
   Les fiches montrées sont ses VRAIES fiches thèse (store « fiches »), jamais une image fixe : l'écran suit l'entreprise de la vidéo.
   ============================================================ */
(() => {
'use strict';
const K = window.COCKPIT && COCKPIT.kit; if (!K) return;
const { esc } = K, $ = id => document.getElementById(id), LS = 'wolfPubs', PAGE = 'pagePubs', IMG = 'data/pubs/', nb = '\u00a0';
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const F = 'https://masterclass.wolfacademy.fr/fiche-analyse', E1 = '[l’entreprise]';
const BASE = {
  fiche: { t: 'Ma fiche d’analyse', s: 'Vidéos sur une entreprise. Le nom et la fiche se mettent tout seuls.', dire: 'J’ai résumé tout mon travail sur ' + E1 + ' dans une fiche de 2 pages. Elle est gratuite : laisse ton mail, le lien est juste en dessous.', desc: '📄 Ma fiche sur ' + E1 + ' et toutes les autres, gratuites', lien: F },
  univers: { t: 'Ma liste Wolf Univers', s: 'Vidéos sur un secteur ou la valorisation. Contre un mail.', dire: 'Les entreprises que je suis sont dans un guide gratuit. Laisse ton mail, je te l’envoie.', desc: '📘 Ma liste Wolf Univers, mon guide gratuit', lien: F, n: '183' },
  news: { t: 'Ma newsletter', s: 'Analyse hebdo du samedi.', dire: 'Abonne-toi à ma newsletter : tu reçois mes analyses gratuitement dans ta boîte mail. Le lien est juste en dessous.', desc: '📩 Abonne-toi à ma newsletter, mes analyses gratuites', lien: F },
  discord: { t: 'Discord La Meute', s: 'Rappel de fin, ou pub principale quand il n’y a rien à offrir ce jour-là.', dire: 'Et pour en discuter avec nous, rejoins La Meute sur Discord.', desc: '🐺 Rejoins La Meute sur Discord', lien: 'https://masterclass.wolfacademy.fr/discord' },
  abo: { t: 'Abonne-toi à la chaîne', s: 'Rappel de 5 secondes, avant la conclusion. Pas de lien à mettre.', dire: 'Si la vidéo t’aide, abonne-toi à la chaîne, c’est gratuit et ça m’aide beaucoup.' },
  tv: { t: 'TradingView', s: 'Une page de 10 secondes, avant le graphique. Offre : 15 $ de réduction sur le 2e abonnement.', dire: 'J’ai une offre pour toi sur TradingView, l’outil que j’utilise : 15 dollars de réduction sur ton deuxième abonnement, au mois ou à l’année. Passe par mon lien en description, ça soutient aussi la chaîne.', desc: '📈 TradingView, l’outil que j’utilise dans mes vidéos, 15 $ de réduction sur ton 2e abonnement (lien affilié)', lien: 'https://fr.tradingview.com/?aff_id=1178084' },
  kit: { t: 'Kit Investisseur du Loup', s: 'Seulement dans la description, pas d’écran.', desc: '🎁 Kit Investisseur du Loup', lien: 'https://share.google/9nPYZSa3sh1jdv1B5' } };
const CHOIX = ['fiche', 'univers', 'news', 'discord'], VAR = { news: [['boite', 'La boîte aux lettres'], ['enveloppes', 'Les enveloppes']], abo: [['pointe', 'Il pointe le bouton'], ['bouton', 'Le bouton rouge']] };

/* ---------- mes textes ---------- */
let illisible = false, err = null, undo = null, tU = 0, test = {}, voir = null;
function lire(){ try { const t = localStorage.getItem(LS); illisible = false; if (!t) return { v: 1, p: {} }; const o = JSON.parse(t); if (!o || typeof o.p !== 'object' || !o.p) throw new Error('format'); return o; } catch(e){ illisible = true; return { v: 1, p: {} }; } }
function ecrire(o){ if (illisible){ err = 'Tes textes enregistrés sont illisibles : rien ne sera écrit par-dessus'; return false; } try { localStorage.setItem(LS, JSON.stringify(o)); err = null; return true; } catch(e){ err = 'Rien n’a été enregistré : ' + e.message; return false; } }
const get = k => Object.assign({}, BASE[k], lire().p[k]);
const remplir = (t, nom) => nom ? t.split(E1).join(nom) : t.replace('J’ai résumé tout mon travail sur ' + E1 + ' dans une fiche de 2 pages. Elle est gratuite', 'Mes fiches d’analyse sont gratuites').replace('Ma fiche sur ' + E1 + ' et toutes les autres, gratuites', 'Mes fiches d’analyse, gratuites').split(E1).join('l’entreprise');
const dire = (k, nom) => remplir(get(k).dire || '', nom), ligne = (k, nom) => { const p = get(k); return remplir(p.desc || '', nom) + ' : ' + p.lien; };

/* ---------- les fiches thèse ---------- */
let D = null;
async function charger(){ if (!window.FICHES_UI) return; const d = await FICHES_UI.load(true); D = d ? Object.values(d.items || {}).filter(f => f.pages && f.pages[0]) : null; }
const media = f => /^data:/.test(f) ? f : '/api/atelier/media?f=' + encodeURIComponent(f);
function fiches(){   // la dernière fiche de chaque entreprise, la plus récente d'abord
  const vu = new Set(); return (D || []).slice().sort((a, b) => String(b.date + b.createdAt).localeCompare(String(a.date + a.createdAt))).filter(f => !vu.has(norm(f.entreprise)) && vu.add(norm(f.entreprise)));
}
const ficheDe = (noms, sym) => { const N = noms.filter(Boolean).map(norm); return fiches().find(f => (sym && f.symbole === sym) || N.includes(norm(f.entreprise)) || N.includes(norm(f.nom_prix))) || null; };

/* ---------- les écrans ---------- */
const fl = '<svg width="30" height="36" viewBox="0 0 24 28" aria-hidden="true"><path d="M12 3v21M4 16l8 8 8-8"/></svg>', pill = t => `<div class="pb-pill">${t}${fl}</div>`, fond = `<img class="pb-f" src="${IMG}fond.webp" alt=""><i class="pb-o"></i>`;
const tag = t => `<div class="pb-tag"><img src="${IMG}logo.webp" alt="">WOLF ACADEMY INVEST · ${t}</div>`, note = '<div class="pb-note">Contenu pédagogique, ceci n’est pas un conseil en investissement.</div>';
const loup = (n, h, r) => `<img class="pb-l" src="${IMG}${n}.webp" alt="" style="height:${h}px;right:${r}px">`;
const page = (src, st, flou) => `<div class="pb-p" style="${st}"><img src="${esc(src)}" alt="">${flou ? ['inset(12% 0 0 0);filter:blur(2.4px)', 'inset(12.5% 0 80% 0);filter:blur(8px)', 'inset(54% 0 4% 0);filter:blur(8px)'].map(c => `<img class="x" src="${esc(src)}" alt="" style="clip-path:${c}">`).join('') : ''}</div>`;
const LOGO_TV = `<div class="pb-tv"><svg aria-hidden="true" style="color:#fff;display:block;fill:none;stroke:none" width="120" height="93" viewBox="0 0 36 28"><path d="M14 22H7V11H0V4h14v18zM28 22h-8l7.5-18h8L28 22z" fill="currentColor"/><circle cx="20" cy="8" r="4" fill="currentColor"/></svg><svg role="img" aria-label="TradingView" style="color:#fff;display:block;fill:none;stroke:none" width="420" height="80" viewBox="0 0 147 28"><path d="M4.793 22.024h3.702V7.519h4.843V4.02H0v3.5h4.793v14.504zM13.343 22.024h3.474v-6.06c0-2.105 1.09-3.373 2.74-3.373.582 0 1.039.101 1.571.279V9.345a3.886 3.886 0 00-1.166-.152c-1.42 0-2.713.938-3.145 2.18V9.346h-3.474v12.679zM27.796 22.303c1.75 0 3.068-.888 3.652-1.7v1.42h3.474V9.346h-3.474v1.42c-.584-.811-1.902-1.699-3.652-1.699-3.372 0-5.959 3.043-5.959 6.618 0 3.576 2.587 6.619 5.96 6.619zm.736-3.17c-1.928 0-3.196-1.445-3.196-3.448 0-2.004 1.268-3.45 3.196-3.45 1.927 0 3.195 1.446 3.195 3.45 0 2.003-1.268 3.448-3.195 3.448zM43.193 22.303c1.75 0 3.068-.888 3.651-1.7v1.42h3.474V3.007h-3.474v7.76c-.583-.812-1.901-1.7-3.651-1.7-3.373 0-5.96 3.043-5.96 6.618 0 3.576 2.587 6.619 5.96 6.619zm.735-3.17c-1.927 0-3.195-1.445-3.195-3.448 0-2.004 1.268-3.45 3.195-3.45 1.927 0 3.195 1.446 3.195 3.45 0 2.003-1.268 3.448-3.195 3.448zM55.166 7.412a2.213 2.213 0 002.232-2.206A2.213 2.213 0 0055.166 3a2.224 2.224 0 00-2.206 2.206 2.224 2.224 0 002.206 2.206zm-1.724 14.612h3.474V9.49h-3.474v12.533zM59.998 22.024h3.474v-6.187c0-2.435 1.192-3.601 2.815-3.601 1.445 0 2.232 1.116 2.232 2.941v6.847h3.474v-7.43c0-3.296-1.826-5.528-4.894-5.528-1.649 0-2.942.71-3.627 1.724V9.345h-3.474v12.679zM80.833 18.65c-1.75 0-3.22-1.319-3.22-3.246 0-1.952 1.47-3.246 3.22-3.246 1.75 0 3.22 1.294 3.22 3.246 0 1.927-1.47 3.246-3.22 3.246zm-.406 8.85c3.88 0 6.822-1.978 6.822-6.543V9.268h-3.474v1.42C83.09 9.7 81.72 8.99 80.098 8.99c-3.322 0-5.985 2.84-5.985 6.415 0 3.55 2.663 6.39 5.985 6.39 1.623 0 2.992-.735 3.677-1.673v.862c0 2.029-1.344 3.474-3.398 3.474-1.42 0-2.84-.482-3.956-1.572l-1.902 2.586c1.445 1.395 3.702 2.029 5.908 2.029zM94.594 22.024h3.27L105.32 4.02h-4.057l-5.021 12.501L91.145 4.02h-3.981l7.43 18.004zM108.508 7.266a2.213 2.213 0 002.231-2.206 2.213 2.213 0 00-2.231-2.206c-1.192 0-2.207.988-2.207 2.206 0 1.217 1.015 2.206 2.207 2.206zm-1.725 14.758h3.474V9.345h-3.474v12.679zM119.248 22.303c2.662 0 4.691-1.116 5.883-2.84l-2.587-1.927c-.583.887-1.673 1.597-3.271 1.597-1.673 0-3.169-.938-3.372-2.637h9.483c.076-.533.051-.888.051-1.192 0-4.133-2.916-6.238-6.238-6.238-3.854 0-6.669 2.865-6.669 6.618 0 4.007 2.942 6.619 6.72 6.619zm-3.221-8.165c.33-1.547 1.775-2.207 3.069-2.207 1.293 0 2.561.685 2.865 2.207h-5.934zM138.45 22.024h3.449l4.184-12.679h-3.728l-2.383 8.114-2.587-8.114h-2.662l-2.561 8.114-2.409-8.114h-3.703l4.21 12.679h3.448l2.359-7.202 2.383 7.202z" fill="currentColor"/></svg></div>`;
const cloche = '<svg width="66" height="66" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500a6 6 0 0 1 12 0c0 5 2 6.500 2 6.500H4s2-1.500 2-6.500M10 19.500a2.200 2.200 0 0 0 4 0"/></svg>';
/* o : { nom, fiche, mode: 'pages' | 'trois', flou, v } — v = variante (loup) */
const DESSIN = {
  fiche(o){
    const L = fiches(), f = o.fiche, deux = f && f.pages[1] && o.mode !== 'trois', T = (f ? [f] : []).concat(L.filter(x => x !== f)).slice(0, 3); if (!T.length) return DESSIN.news(o);   // aucune fiche faite : la newsletter, jamais une fausse fiche
    const P = deux ? page(media(f.pages[1]), 'right:80px;top:120px;transform:rotate(5deg)') + page(media(f.pages[0]), 'right:475px;top:130px;transform:rotate(-4deg)', o.flou)
      : (T[1] ? page(media(T[1].pages[0]), 'width:370px;right:510px;top:190px;transform:rotate(-8deg)', o.flou) : '') + (T[2] ? page(media(T[2].pages[0]), 'width:370px;right:80px;top:190px;transform:rotate(8deg)', o.flou) : '') + page(media(T[0].pages[0]), 'width:400px;right:285px;top:110px', o.flou);
    const n = f ? f.entreprise : ''; return fond + tag('FICHE THÈSE') + P + `<div class="pb-t" style="left:80px;top:60px;width:620px;gap:28px"><h1 style="font-size:100px">${deux ? 'TOUT MON<br>TRAVAIL EN<br><b>2 PAGES</b>' : 'MES FICHES<br>D’ANALYSE<br><b>GRATUITES</b>'}</h1><p class="s">${esc(deux ? 'Ma fiche sur ' + n + ', gratuite contre ton mail.' : n ? n + ' et toutes les autres, directement dans ta boîte mail.' : 'Directement dans ta boîte mail.')}</p>${pill('LIEN JUSTE EN DESSOUS')}</div>` + note; },
  univers: () => fond + tag('LA LISTE DU LOUP') + page(IMG + 'guide-2.webp', 'width:385px;right:470px;top:190px;transform:rotate(-8deg)') + page(IMG + 'guide-3.webp', 'width:385px;right:70px;top:190px;transform:rotate(8deg)') + page(IMG + 'guide-1.webp', 'width:425px;right:255px;top:100px')
    + `<div class="pb-t" style="left:80px;top:60px;width:640px;gap:28px"><h1 style="font-size:100px">MA LISTE<br>DU LOUP<br><b>${esc(get('univers').n)} ACTIONS</b></h1><p class="s">Rangées par filière,<br>dans un guide gratuit.</p>${pill('LIEN JUSTE EN DESSOUS')}</div>` + note,
  news: o => o.v === 'enveloppes' ? fond + loup('enveloppes', 800, 75) + `<div class="pb-t"><h1>MES ANALYSES<br><b>GRATUITES</b></h1><p>Abonne-toi à ma newsletter.</p>${pill('LIEN EN DESSOUS')}</div>`
    : fond + loup('boite', 800, 75) + `<div class="pb-t c"><h1 style="line-height:1.24">ABONNE-TOI<br>À MA<br><b>NEWSLETTER</b></h1><p>Mes analyses gratuites,<br>dans ta boîte mail.</p>${pill('LIEN EN DESSOUS')}</div>`,
  abo: o => { const b = o.v === 'bouton'; if (b) return fond + `<div class="pb-t" style="top:70px;bottom:auto"><h1 style="font-size:128px">ABONNE-TOI<br><b class="h">À LA CHAÎNE</b></h1></div><div class="pb-rg"><span>S’ABONNER</span>${cloche}</div>` + loup('pointe', 800, 18) + '<div class="pb-t" style="top:auto;bottom:95px"><p>C’est gratuit, et ça m’aide beaucoup.</p></div>'; return fond + loup('pointe', 780, 18) + `<div class="pb-t" style="bottom:130px"><h1 style="font-size:128px">ABONNE-TOI<br><b class="h">À LA CHAÎNE</b></h1><div class="pb-yt"><span>S’abonner</span>${cloche}</div></div>`; },
  discord: () => `<img class="pb-f" src="${IMG}discord.webp" alt=""><i class="pb-o v"></i>` + tag('LA MEUTE') + `<div class="pb-d"><h1 style="font-size:86px">REJOINS <b>LA MEUTE</b><br>SUR DISCORD</h1><div><span>100 % GRATUIT</span>${pill('LIEN EN DESCRIPTION')}</div></div>` + note,
  tv: () => fond + loup('cadeau', 800, 70) + `<div class="pb-t" style="bottom:20px;gap:40px">${LOGO_TV}<h1 style="font-size:138px"><b>15 $ OFFERTS</b></h1><p>Sur ton deuxième abonnement,<br>au mois ou à l’année.</p>${pill('LIEN EN DESCRIPTION')}</div><div class="pb-note" style="left:95px;right:auto">Lien affilié, pour les nouveaux comptes.</div>` };
const ecran = (k, o) => `<div class="pb-box"><div class="pb-e" role="img" aria-label="Écran de pub : ${esc(BASE[k].t)}">${DESSIN[k](o || {})}<i class="pb-c"></i></div></div>`;
const taille = b => { const e = b.firstElementChild; if (e) e.style.transform = `translate(-50%,-50%) scale(${Math.min(b.clientWidth / 1600, b.clientHeight / 900)})`; };
const RO = new ResizeObserver(L => L.forEach(x => taille(x.target)));
function poser(el){ el.querySelectorAll('.pb-box').forEach(b => { taille(b); RO.observe(b); }); }
function precharger(){ ['fond', 'boite', 'enveloppes', 'cadeau', 'pointe', 'discord', 'logo', 'guide-1', 'guide-2', 'guide-3'].forEach(n => { new Image().src = IMG + n + '.webp'; }); fiches().slice(0, 4).forEach(f => f.pages.slice(0, 2).forEach(p => { new Image().src = media(p); })); if (document.fonts) ['700 40px Oswald', '500 40px Oswald', '700 30px Manrope'].forEach(f => document.fonts.load(f).catch(() => {})); }

/* ---------- la page ---------- */
const champ = (k, c, t, v, lg) => `<label class="${lg ? 'g' : ''}">${t}${c === 'dire' ? `<textarea rows="3" data-pbf="${c}" data-k="${k}">${esc(v)}</textarea>` : `<input data-pbf="${c}" data-k="${k}" value="${esc(v)}"${c === 'lien' ? ' type="url" inputmode="url"' : ''} autocomplete="off">`}</label>`;
const etat = k => { const t = test[k]; return !t ? '' : t === 'cours' ? '<span class="dim" role="status">Vérification…</span>' : t === 'ok' ? '<span class="pos" role="status">Le site répond</span>' : '<span class="neg" role="status">Le site ne répond pas</span>'; };
function dessine(){
  const el = $(PAGE); if (!el || !el.classList.contains('active')) return; const S = lire().p;
  el.innerHTML = `<div class="ck-page pb-page"><header><h1>Mes pubs</h1><p class="dim">Tu changes un texte ou un lien ici, et il change partout : tournage, description, shorts.</p></header>${illisible ? '<p class="ck-note err">Tes textes enregistrés sont illisibles : ceux d’origine sont affichés, rien ne sera écrit par-dessus.</p>' : ''}${err ? `<p class="ck-note err" role="alert">${esc(err)}.</p>` : ''}${undo ? `<p class="pn-undo" role="status">${esc(undo.t)} <button type="button" class="ck-link" data-pb="undo">↶ Annuler</button></p>` : ''}
    ${Object.keys(BASE).map(k => { const p = get(k); return `<section class="ck-card" data-pbk="${k}"><div class="pb-h"><div><h2>${p.t}</h2><p class="dim">${p.s}</p></div><span class="pb-et">${etat(k)}</span>${p.lien ? `<button type="button" class="pn-b" data-pb="test" data-k="${k}">Vérifier le lien</button>` : ''}${DESSIN[k] ? `<button type="button" class="pn-b" data-pb="voir" data-k="${k}">Voir l’écran</button>` : ''}</div>
      <div class="pb-ch">${p.dire != null ? champ(k, 'dire', 'Ce que je dis', p.dire, true) : ''}${p.desc != null ? champ(k, 'desc', 'Dans la description', p.desc) : ''}${p.lien != null ? champ(k, 'lien', 'Le lien', p.lien) : ''}${p.n != null ? champ(k, 'n', 'Nombre d’entreprises dans le guide', p.n) : ''}</div>${S[k] ? `<button type="button" class="ck-link" data-pb="base" data-k="${k}">Remettre les textes d’origine</button>` : ''}</section>`; }).join('')}
    <p class="dim small">« ${E1} » est remplacé par le nom de l’entreprise de la vidéo. « Vérifier le lien » dit si le site répond, pas si la bonne page s’affiche : ouvre-la de temps en temps.</p></div>`;
}
function dire1(t, f){ undo = { t, f }; clearTimeout(tU); tU = setTimeout(() => { undo = null; const p = document.querySelector('#' + PAGE + ' .pn-undo'); if (p) p.remove(); }, 12000); }
document.addEventListener('change', e => {   // pas de redessin ici : un clic en cours sur un bouton serait perdu
  const c = e.target; if (!c.dataset || !c.dataset.pbf || !c.closest('#' + PAGE)) return; const k = c.dataset.k, f = c.dataset.pbf, v = c.value.trim(), o = lire(), m = Object.assign({}, o.p[k]);
  if (f === 'lien' && !/^https:\/\/\S+\.\S+$/.test(v)){ c.setAttribute('aria-invalid', 'true'); c.title = 'Le lien doit commencer par https://'; const s = c.closest('section').querySelector('.pb-et'); s.innerHTML = '<span class="neg" role="alert">Lien non enregistré : il doit commencer par https://</span>'; return; } c.removeAttribute('aria-invalid');
  if (!v || v === BASE[k][f]) delete m[f]; else m[f] = v; if (!v) c.value = BASE[k][f]; if (Object.keys(m).length) o.p[k] = m; else delete o.p[k]; delete test[k];
  const ok = ecrire(o), s = c.closest('section').querySelector('.pb-et'); s.innerHTML = ok ? '<span class="pos" role="status">Enregistré</span>' : `<span class="neg" role="alert">${esc(err)}</span>`;
});
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('#' + PAGE + ' [data-pb]'); if (!b) return; const k = b.dataset.k, a = b.dataset.pb;
  if (a === 'voir') return montrer(k);
  if (a === 'undo'){ const u = undo; undo = null; if (u) u.f(); }
  else if (a === 'base'){ const o = lire(), av = o.p[k]; delete o.p[k]; if (ecrire(o)) dire1(BASE[k].t + ' : textes d’origine remis.', () => { const q = lire(); q.p[k] = av; ecrire(q); }); }
  else if (a === 'test') return verifier(k, () => { const s = document.querySelector(`#${PAGE} [data-pbk="${k}"] .pb-et`); if (s) s.innerHTML = etat(k); });
  dessine();
});
async function verifier(k, suite){ test[k] = 'cours'; suite(); const c = new AbortController(), t = setTimeout(() => c.abort(), 10000); try { await fetch(get(k).lien, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal }); test[k] = 'ok'; } catch(e){ test[k] = 'ko'; } clearTimeout(t); suite(); return test[k]; }
/* un écran en grand, avec ses variantes */
function montrer(k, o){
  if (voir) voir.fin(); const V = VAR[k] || [], av = document.activeElement, d = document.createElement('div'); let v = (o && o.v) || (V[0] && V[0][0]);
  d.className = 'pb-voir'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', BASE[k].t);
  const f = () => { d.innerHTML = ecran(k, Object.assign({ fiche: fiches()[0], flou: true }, o, { v })) + `<div class="pb-bar">${V.map(x => `<button type="button" data-v="${x[0]}" aria-pressed="${x[0] === v}">${x[1]}</button>`).join('')}<button type="button" data-v="">Fermer</button></div>`; poser(d); };
  const touche = e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); fin(); } }, fin = () => { d.remove(); window.removeEventListener('keydown', touche, true); voir = null; if (av && av.isConnected) av.focus(); };
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (!b.dataset.v) return fin(); v = b.dataset.v; f(); const n = d.querySelector(`[data-v="${v}"]`); if (n) n.focus(); });
  window.addEventListener('keydown', touche, true); document.body.append(d); f(); d.querySelector('button:last-child').focus(); voir = { fin };
}
function onShow(){ err = null; test = {}; dessine(); charger().catch(() => {}); }
window.PUBS = { BASE, CHOIX, VAR, get, dire, ligne, charger, fiches, ficheDe, ecran, poser, precharger, montrer, verifier, onShow, _lire: lire };
})();
