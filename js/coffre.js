/* ================================================================================================
   COFFRE (2026-12-19) : copie CHIFFRÉE du portefeuille perso pour le téléphone.
   ------------------------------------------------------------------------------------------------
   Le site du téléphone est PUBLIC (GitHub Pages + branche « donnees-publiques ») : tout fichier envoyé peut être lu par
   n'importe qui. Le PEA, le CTO, l'épargne et les SCPI partent donc CHIFFRÉS (AES-GCM 256 bits).
   Choix de l'utilisateur (2026-12-19) : AUCUNE phrase à retenir. Le PC tire une clé ALÉATOIRE de 256 bits et la donne au
   téléphone UNE fois, par un lien (la clé est après le « # » : un navigateur ne l'envoie jamais au serveur). Le téléphone la
   garde ; ensuite le code 4242 suffit (simple cache-écran : la vraie protection est la clé, impossible à deviner, alors
   qu'un code à 4 chiffres se casse en quelques secondes). Clés dans localStorage, hors de la liste KEYS de
   stockage-fichier.js : elles ne partent pas dans Google Drive.
   ================================================================================================ */
(function(){
'use strict';
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function pipe(u8, Stream){ return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new Stream('gzip'))).arrayBuffer()); }

const aes = (rawB64, use) => crypto.subtle.importKey('raw', unb64(rawB64), 'AES-GCM', false, [use]);
const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));

async function seal(obj, key){   // key = { salt, raw }
  let data = new TextEncoder().encode(JSON.stringify(obj)), z = 0;
  if (typeof CompressionStream === 'function'){ data = await pipe(data, CompressionStream); z = 1; }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key.raw, 'encrypt'), data));
  return { v: 1, alg: 'AES-GCM', kdf: 'cle', salt: key.salt, iv: b64(iv), z, ct: b64(ct), at: new Date().toISOString() };
}
async function open(blob, raw){
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, await aes(raw, 'decrypt'), unb64(blob.ct)));
  const data = blob.z ? await pipe(pt, DecompressionStream) : pt;
  return JSON.parse(new TextDecoder().decode(data));
}

const KEY_PC = 'wolfCoffrePc', KEY_TEL = 'wolfCoffreTel';
const SITE = 'https://maxence-stats.github.io/wolf-analysis/';
const get = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch(e){ return null; } };
const set = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch(e){} };
const url64 = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unurl64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return s; };

// Téléphone : un lien « …#cle=<id>.<clé> » ouvert une fois range la clé puis disparaît de la barre d'adresse.
function readLink(){
  try {
    const m = /[#&]cle=([A-Za-z0-9_-]{8,40})\.([A-Za-z0-9_-]{40,60})/.exec(location.hash || '');
    if (!m) return false;
    const raw = unurl64(m[2]); if (unb64(raw).length !== 32) return false;
    set(KEY_TEL, { salt: unurl64(m[1]), raw, at: new Date().toISOString() });
    history.replaceState(null, '', location.pathname + location.search);
    return true;
  } catch(e){ return false; }
}
const linkRead = readLink();
function toast(){   // confirmation visible quelques secondes
  const t = document.createElement('div');
  t.textContent = '✔ Clé reçue : ce téléphone peut ouvrir ton perso. Va dans 💼 Portefeuille et tape ton code.';
  t.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:3000;max-width:90vw;padding:12px 16px;border-radius:12px;background:#4FD1A5;color:#0D1013;font:600 14px sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)';
  document.body.appendChild(t); setTimeout(() => t.remove(), 7000);
}
if (linkRead) window.addEventListener('DOMContentLoaded', toast);
// Lien ouvert alors que l'appli est déjà affichée (seul le « # » change : pas de rechargement)
window.addEventListener('hashchange', () => { if (readLink()){ toast(); window.dispatchEvent(new Event('wolf:coffre')); } });

window.WOLF_COFFRE = {
  seal, open, linkRead,
  // PC : clé aléatoire qui chiffre la copie envoyée au téléphone (créée une fois, gardée)
  pcKey: () => { const k = get(KEY_PC); return k && k.kind === 'cle' ? k : null; },
  newKey(){ const k = { kind: 'cle', salt: newSalt(), raw: b64(crypto.getRandomValues(new Uint8Array(32))), at: new Date().toISOString() }; set(KEY_PC, k); return k; },
  link: k => k ? SITE + '#cle=' + url64(k.salt) + '.' + url64(k.raw) : '',
  // « Arrêter l'envoi » : marque l'arrêt (au lieu d'effacer seulement la clé) pour que l'envoi automatique retire la copie en
  // ligne. Un navigateur qui n'a JAMAIS eu la clé (autre navigateur, autre profil) ne doit, lui, rien envoyer : avant le
  // 2026-12-21 il remplaçait le perso et les fiches du téléphone par une copie vide « arrêtée ».
  clearPc: () => set(KEY_PC, { kind: 'stop', at: new Date().toISOString() }),
  pcStopped: () => { const k = get(KEY_PC); return !!(k && k.kind === 'stop'); },
  // Téléphone
  telKey: () => get(KEY_TEL),
  async unlock(blob){
    const k = get(KEY_TEL);
    if (!k) throw new Error('ce téléphone n\'a pas encore la clé : ouvre une fois le lien donné par le PC');
    if (k.salt !== blob.salt) throw new Error('la clé a changé sur le PC : ouvre le nouveau lien donné par le PC');
    return open(blob, k.raw);
  },
  forgetTel: () => set(KEY_TEL, null)
};
})();
