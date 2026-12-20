/* ======================= ENREGISTREUR MP4 « CLASSIQUE » (2026-12-20) =======================
   Les shorts du Studio étaient enregistrés avec MediaRecorder : le fichier sort « en flux » (MP4 fragmenté ou WebM, sans
   durée ni index au début). L'appli YouTube du téléphone refusait de l'afficher (« impossible de voir l'aperçu »).
   Ici : images du canvas et son du micro encodés par le navigateur (WebCodecs : H.264 + AAC, sinon Opus), puis rangés
   nous-mêmes dans un MP4 standard (ftyp + moov AVANT les données + mdat), lisible partout (YouTube, galerie, WhatsApp).
   Aucune bibliothèque extérieure. Si le navigateur ne sait pas faire, WOLF_MP4.create renvoie null et le Studio garde
   l'ancien MediaRecorder. Interface calquée sur MediaRecorder : start(), stop(), state, mimeType, onstop, puis .blob. */
(function(){
'use strict';
const u16 = v => [(v >> 8) & 255, v & 255];
const u32 = v => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const str = s => [...s].map(c => c.charCodeAt(0));
const bytes = p => p instanceof Uint8Array ? p : new Uint8Array(p);
function cat(parts){ let n = 0; parts.forEach(p => { n += p.length; }); const o = new Uint8Array(n); let i = 0; parts.forEach(p => { o.set(p, i); i += p.length; }); return o; }
function box(type, ...parts){ const body = cat(parts.map(bytes)); return cat([new Uint8Array(u32(8 + body.length).concat(str(type))), body]); }
function full(type, v, f, ...parts){ return box(type, [v, (f >> 16) & 255, (f >> 8) & 255, f & 255], ...parts); }
const MATRIX = [].concat(u32(0x10000), u32(0), u32(0), u32(0), u32(0x10000), u32(0), u32(0), u32(0), u32(0x40000000));
const zeros = n => new Array(n).fill(0);
function u32list(a){ const o = new Uint8Array(a.length * 4); a.forEach((v, i) => { o[i * 4] = (v >>> 24) & 255; o[i * 4 + 1] = (v >>> 16) & 255; o[i * 4 + 2] = (v >>> 8) & 255; o[i * 4 + 3] = v & 255; }); return o; }
function toU8(d){ if (!d) return null; if (d instanceof ArrayBuffer) return new Uint8Array(d.slice(0)); return new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); }

/* ---------- boîtes d'une piste ---------- */
function stts(durs){ const runs = []; durs.forEach(d => { const r = runs[runs.length - 1]; if (r && r[1] === d) r[0]++; else runs.push([1, d]); });
  return full('stts', 0, 0, u32(runs.length), u32list([].concat(...runs))); }
function trak(t, id, movieDurMs){
  const isV = t.kind === 'v', n = t.sizes.length;
  const tkhd = full('tkhd', 0, 3, [].concat(u32(0), u32(0), u32(id), u32(0), u32(movieDurMs), u32(0), u32(0), u16(0), u16(isV ? 0 : 1), u16(isV ? 0 : 0x100), u16(0), MATRIX, u32((t.w || 0) * 65536), u32((t.h || 0) * 65536)));
  const mdhd = full('mdhd', 0, 0, [].concat(u32(0), u32(0), u32(t.timescale), u32(t.total), u16(0x55c4), u16(0)));
  const hdlr = full('hdlr', 0, 0, [].concat(u32(0), str(isV ? 'vide' : 'soun'), u32(0), u32(0), u32(0), str(isV ? 'VideoHandler' : 'SoundHandler'), [0]));
  const xmhd = isV ? full('vmhd', 0, 1, zeros(8)) : full('smhd', 0, 0, zeros(4));
  const dinf = box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1)));
  const parts = [full('stsd', 0, 0, u32(1), t.entry), stts(t.durs)];
  if (isV){ const keys = []; t.keys.forEach((k, i) => { if (k) keys.push(i + 1); }); parts.push(full('stss', 0, 0, u32(keys.length), u32list(keys))); }
  parts.push(full('stsc', 0, 0, [].concat(u32(1), u32(1), u32(n), u32(1))));
  parts.push(full('stsz', 0, 0, [].concat(u32(0), u32(n)), u32list(t.sizes)));
  parts.push(full('stco', 0, 0, [].concat(u32(1), u32(t.offset))));
  const out = [tkhd];
  if (t.edits) out.push(box('edts', full('elst', 0, 0, u32(t.edits.length), cat(t.edits.map(e => new Uint8Array([].concat(u32(e[0]), u32(e[1] < 0 ? 0xFFFFFFFF : e[1]), u16(1), u16(0))))))));
  out.push(box('mdia', mdhd, hdlr, box('minf', xmhd, dinf, box('stbl', ...parts))));
  return box('trak', ...out);
}
function avc1(w, h, avcC){
  return box('avc1', [].concat(zeros(6), u16(1), u16(0), u16(0), u32(0), u32(0), u32(0), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(0x18), u16(0xffff)), box('avcC', avcC));
}
const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
function mp4a(sr, ch, asc, br){
  if (!asc || !asc.length){ const i = Math.max(0, AAC_RATES.indexOf(sr)); asc = new Uint8Array([(2 << 3) | (i >> 1), ((i & 1) << 7) | (ch << 3)]); }
  const dsi = [5, asc.length].concat([...asc]);
  const dcd = [4, 13 + dsi.length, 0x40, 0x15, 0, 0, 0].concat(u32(br), u32(br), dsi);
  const sl = [6, 1, 2];
  const es = [3, 3 + dcd.length + sl.length, 0, 0, 0].concat(dcd, sl);
  return box('mp4a', [].concat(zeros(6), u16(1), u32(0), u32(0), u16(ch), u16(16), u16(0), u16(0), u32((sr * 65536) >>> 0)), full('esds', 0, 0, es));
}
function opus(sr, ch, head){
  let pre = 312; if (head && head.length >= 12 && String.fromCharCode(...head.slice(0, 8)) === 'OpusHead') pre = head[10] | (head[11] << 8);
  return box('Opus', [].concat(zeros(6), u16(1), u32(0), u32(0), u16(ch), u16(16), u16(0), u16(0), u32((48000 * 65536) >>> 0)),
    box('dOps', [].concat([0, ch], u16(pre), u32(sr), u16(0), [0])));
}

/* ---------- l'enregistreur ---------- */
async function pickVideo(w, h, vbr){
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640032', 'avc1.4d0032', 'avc1.42e032']){
    const c = { codec, width: w, height: h, bitrate: vbr, framerate: 30, avc: { format: 'avc' } };
    try { const s = await VideoEncoder.isConfigSupported(c); if (s && s.supported) return c; } catch(e){}
  }
  return null;
}
async function pickAudio(sr, ch){
  for (const c of [{ codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: ch, bitrate: 160000 }, { codec: 'opus', sampleRate: 48000, numberOfChannels: ch, bitrate: 160000 }]){
    try { const s = await AudioEncoder.isConfigSupported(c); if (s && s.supported) return c; } catch(e){}
  }
  return null;
}
async function create(stream, opts){
  opts = opts || {};
  if (!(window.VideoEncoder && window.MediaStreamTrackProcessor && window.EncodedVideoChunk)) return null;
  const vSrc = stream.getVideoTracks()[0], aSrc = stream.getAudioTracks()[0];
  if (!vSrc) return null;
  // Certains encodeurs de téléphone refusent le 1080×1920 vertical : repli en 720×1280 (le navigateur réduit l'image)
  let W = opts.width & ~1, H = opts.height & ~1, vcfg = await pickVideo(W, H, opts.videoBitsPerSecond || 8e6);
  if (!vcfg && W > 720){ const k = 720 / W; W = 720; H = Math.round(H * k) & ~1; vcfg = await pickVideo(W, H, 5e6); }
  if (!vcfg) return null;
  let acfg = null;
  if (aSrc){
    if (!window.AudioEncoder) return null;
    const st = aSrc.getSettings ? aSrc.getSettings() : {};
    acfg = await pickAudio(st.sampleRate || 48000, Math.min(2, st.channelCount || 1)); if (!acfg) return null;
  }
  const V = { chunks: [], ts: [], keys: [], desc: null }, A = { chunks: [], ts: [], durs: [], desc: null, sr: 0, ch: 0 };
  let err = null, running = false, vTrack = null, aTrack = null, vReader = null, aReader = null, aenc = null;
  const venc = new VideoEncoder({
    output: (c, meta) => { if (!V.desc && meta && meta.decoderConfig && meta.decoderConfig.description) V.desc = toU8(meta.decoderConfig.description);
      const b = new Uint8Array(c.byteLength); c.copyTo(b); V.chunks.push(b); V.ts.push(c.timestamp); V.keys.push(c.type === 'key'); },
    error: e => { err = err || e; } });
  venc.configure(vcfg);
  const rec = { mimeType: 'video/mp4', state: 'inactive', onstop: null, blob: null, error: null, audioCodec: acfg ? acfg.codec : null };

  async function videoLoop(){
    let lastKey = -1e15;
    while (running){
      const r = await vReader.read().catch(() => ({ done: true })); if (r.done) break; const f = r.value;
      if (!running || venc.state !== 'configured' || venc.encodeQueueSize > 8){ f.close(); continue; }   // file d'attente pleine : image sautée plutôt que retard
      const key = f.timestamp - lastKey >= 2e6; if (key) lastKey = f.timestamp;
      try { venc.encode(f, { keyFrame: key }); } catch(e){ err = err || e; }
      f.close();
    }
  }
  async function audioLoop(){
    while (running){
      const r = await aReader.read().catch(() => ({ done: true })); if (r.done) break; const d = r.value;
      if (!running){ d.close(); break; }
      if (!aenc){   // réglé sur le premier morceau de son (fréquence réelle du micro)
        A.sr = d.sampleRate; A.ch = Math.min(2, d.numberOfChannels);
        const cfg = Object.assign({}, acfg, { numberOfChannels: A.ch, sampleRate: acfg.codec === 'opus' ? 48000 : A.sr });
        aenc = new AudioEncoder({
          output: (c, meta) => { if (!A.desc && meta && meta.decoderConfig && meta.decoderConfig.description) A.desc = toU8(meta.decoderConfig.description);
            const b = new Uint8Array(c.byteLength); c.copyTo(b); A.chunks.push(b); A.ts.push(c.timestamp); A.durs.push(c.duration || 0); },
          error: e => { err = err || e; } });
        try { aenc.configure(cfg); } catch(e){ err = err || e; }
      }
      try { if (aenc.state === 'configured') aenc.encode(d); } catch(e){ err = err || e; }
      d.close();
    }
  }
  rec.start = function(){
    if (rec.state === 'recording') return;
    vTrack = vSrc.clone(); vReader = new MediaStreamTrackProcessor({ track: vTrack }).readable.getReader();
    if (aSrc){ aTrack = aSrc.clone(); aReader = new MediaStreamTrackProcessor({ track: aTrack }).readable.getReader(); }
    running = true; rec.state = 'recording';
    rec._loops = [videoLoop(), aSrc ? audioLoop() : Promise.resolve()];
  };
  rec.stop = function(){
    if (rec.state !== 'recording') return; rec.state = 'inactive'; running = false;
    (async () => {
      try { vReader.cancel(); } catch(e){} try { aReader && aReader.cancel(); } catch(e){}
      await Promise.all(rec._loops).catch(() => {});
      try { await venc.flush(); } catch(e){ err = err || e; } try { if (aenc && aenc.state === 'configured') await aenc.flush(); } catch(e){ err = err || e; }
      try { venc.close(); } catch(e){} try { aenc && aenc.close(); } catch(e){}
      try { vTrack.stop(); } catch(e){} try { aTrack && aTrack.stop(); } catch(e){}
      rec.blob = build(V, A, W, H, rec.audioCodec);
    })().catch(e => { rec.error = e; }).finally(() => { if (err && !rec.blob) rec.error = err; rec.audioError = err && rec.blob ? err : null; if (rec.onstop) rec.onstop(); });
  };
  return rec;
}

/* ---------- assemblage du fichier ---------- */
function build(V, A, W, H, acodec){
  // la vidéo commence toujours par une image clé
  let k0 = V.keys.indexOf(true); if (k0 < 0) throw new Error('aucune image enregistrée');
  ['chunks', 'ts', 'keys'].forEach(f => { V[f] = V[f].slice(k0); });
  if (!V.desc) throw new Error('réglages vidéo absents');
  const n = V.chunks.length, t0 = V.ts[0];
  const vd = []; for (let i = 0; i < n; i++){ const d = i < n - 1 ? Math.round((V.ts[i + 1] - V.ts[i]) * 0.09) : 3000; vd.push(Math.max(1, d)); }
  const vTotal = vd.reduce((s, d) => s + d, 0);
  const tracks = [{ kind: 'v', timescale: 90000, durs: vd, total: vTotal, sizes: V.chunks.map(c => c.length), keys: V.keys, entry: avc1(W, H, V.desc), w: W, h: H }];
  let aBytes = 0, hasA = false;
  if (A.chunks.length){
    // son d'avant la première image : retiré ; son qui démarre après : décalé par une liste de montage (edts)
    let s0 = 0; while (s0 < A.chunks.length - 1 && A.ts[s0 + 1] <= t0) s0++;
    if (Math.abs(A.ts[s0] - t0) > 3e6) s0 = 0;   // horloges différentes : on ne coupe rien
    const ch = A.chunks.slice(s0), at = A.ts.slice(s0), ad = A.durs.slice(s0);
    const isOpus = acodec === 'opus', ts2 = isOpus ? 48000 : (A.sr || 48000);
    const durs = ch.map((c, i) => isOpus ? Math.max(1, Math.round((ad[i] || 20000) * 0.048)) : 1024);
    const total = durs.reduce((s, d) => s + d, 0);
    const entry = isOpus ? opus(A.sr || 48000, A.ch || 1, A.desc) : mp4a(ts2, A.ch || 1, A.desc, 160000);
    const tr = { kind: 'a', timescale: ts2, durs, total, sizes: ch.map(c => c.length), entry };
    const off = at[0] - t0, totalMs = Math.round(total * 1000 / ts2);
    if (off > 30000 && off < 3e6) tr.edits = [[Math.round(off / 1000), -1], [totalMs, 0]];
    tracks.push(tr); A.out = ch; aBytes = ch.reduce((s, c) => s + c.length, 0); hasA = true;
  }
  const durMs = t => Math.round(t.total * 1000 / t.timescale) + (t.edits ? t.edits[0][0] : 0);
  const movieMs = Math.max(...tracks.map(durMs));
  const ftyp = box('ftyp', [].concat(str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41')));
  const moov = () => box('moov', full('mvhd', 0, 0, [].concat(u32(0), u32(0), u32(1000), u32(movieMs), u32(0x10000), u16(0x100), u16(0), u32(0), u32(0), MATRIX, zeros(24), u32(tracks.length + 1))),
    ...tracks.map((t, i) => trak(t, i + 1, durMs(t))));
  tracks.forEach(t => { t.offset = 0; });
  const mlen = moov().length, vBytes = V.chunks.reduce((s, c) => s + c.length, 0);
  tracks[0].offset = ftyp.length + mlen + 8; if (hasA) tracks[1].offset = tracks[0].offset + vBytes;
  const mv = moov();
  return new Blob([ftyp, mv, new Uint8Array(u32(8 + vBytes + aBytes).concat(str('mdat'))), ...V.chunks, ...(hasA ? A.out : [])], { type: 'video/mp4' });
}

window.WOLF_MP4 = { create };
})();
