/* ================================================================================================
   COFFRE (2026-12-19) : copie CHIFFRÉE du portefeuille perso pour le téléphone.
   ------------------------------------------------------------------------------------------------
   Le site du téléphone est PUBLIC (GitHub Pages + branche « donnees-publiques ») : tout fichier envoyé peut être lu par
   n'importe qui. Le PEA, le CTO, l'épargne et les SCPI partent donc CHIFFRÉS (AES-GCM 256 bits), avec une clé tirée d'une
   phrase secrète choisie par l'utilisateur (PBKDF2-SHA256, 600 000 tours, sel aléatoire). Sans la phrase, le fichier est
   illisible. La phrase n'est JAMAIS envoyée ni écrite : le PC et le téléphone gardent seulement la clé dérivée, chacun
   dans son navigateur (localStorage, hors de la liste KEYS de stockage-fichier.js : elle ne part pas dans Google Drive).
   ================================================================================================ */
(function(){
'use strict';
const ITER = 600000;
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function pipe(u8, Stream){ return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new Stream('gzip'))).arrayBuffer()); }

// Clé brute (32 octets, base64) tirée de la phrase et du sel.
async function derive(phrase, saltB64){
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(phrase).normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: ITER }, base, 256);
  return b64(new Uint8Array(bits));
}
const aes = (rawB64, use) => crypto.subtle.importKey('raw', unb64(rawB64), 'AES-GCM', false, [use]);
const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));

async function seal(obj, key){   // key = { salt, raw }
  let data = new TextEncoder().encode(JSON.stringify(obj)), z = 0;
  if (typeof CompressionStream === 'function'){ data = await pipe(data, CompressionStream); z = 1; }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key.raw, 'encrypt'), data));
  return { v: 1, alg: 'AES-GCM', kdf: 'PBKDF2-SHA256', it: ITER, salt: key.salt, iv: b64(iv), z, ct: b64(ct), at: new Date().toISOString() };
}
async function open(blob, raw){
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, await aes(raw, 'decrypt'), unb64(blob.ct)));
  const data = blob.z ? await pipe(pt, DecompressionStream) : pt;
  return JSON.parse(new TextDecoder().decode(data));
}

const KEY_PC = 'wolfCoffrePc', KEY_TEL = 'wolfCoffreTel';
const get = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch(e){ return null; } };
const set = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch(e){} };

window.WOLF_COFFRE = {
  derive, seal, open, newSalt, ITER,
  // PC : clé qui chiffre la copie envoyée au téléphone
  pcKey: () => get(KEY_PC),
  async setPhrase(phrase){ const salt = newSalt(); const key = { salt, raw: await derive(phrase, salt), at: new Date().toISOString() }; set(KEY_PC, key); return key; },
  clearPc: () => set(KEY_PC, null),
  // Téléphone : clé retenue après la première ouverture réussie
  telKey: () => get(KEY_TEL),
  async unlock(blob, phrase){
    const k = get(KEY_TEL);
    if (!phrase && k && k.salt === blob.salt) return open(blob, k.raw);
    if (!phrase) throw new Error('phrase secrète demandée');
    const raw = await derive(phrase, blob.salt), out = await open(blob, raw);   // lève une erreur si la phrase est fausse
    set(KEY_TEL, { salt: blob.salt, raw });
    return out;
  },
  forgetTel: () => set(KEY_TEL, null)
};
})();
