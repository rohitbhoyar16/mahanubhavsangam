// Everything is compressed on the member's own device before upload.
// Goal: smallest file with no visible loss. Location data hidden in photos and videos is removed.

const MB = 1024 * 1024;
export const MAX_UPLOAD = 48 * MB;
export const MAX_VIDEO_SECONDS = 300;

export class MediaError extends Error {}

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));

let webpOk;
async function photoType() {
  if (webpOk === undefined) webpOk = (await toBlob(canvasOf(2, 2), 'image/webp', .9))?.type === 'image/webp';
  return webpOk ? 'image/webp' : 'image/jpeg';
}

function draw(src, w, h) {
  // Halve in steps: sharper than one big reduction
  let cw = src.width, ch = src.height, cur = src;
  while (cw / 2 > w && ch / 2 > h) {
    cw = Math.round(cw / 2); ch = Math.round(ch / 2);
    const c = canvasOf(cw, ch), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, cw, ch); cur = c;
  }
  const c = canvasOf(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, w, h);
  return c;
}

// Structural similarity (1 = identical) measured on tiles spread over the picture; the worst tile counts.
function tiles(w, h) {
  const s = Math.min(192, w, h), out = [];
  for (const fy of [0, .5, 1]) for (const fx of [0, .5, 1]) out.push([Math.round((w - s) * fx), Math.round((h - s) * fy), s]);
  return out;
}
function luma(ctx, [x, y, s]) {
  const d = ctx.getImageData(x, y, s, s).data, o = new Float32Array(s * s);
  for (let i = 0, j = 0; i < d.length; i += 4) o[j++] = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2];
  return o;
}
function ssim(a, b, s) {
  let sum = 0, n = 0;
  for (let by = 0; by + 8 <= s; by += 8) for (let bx = 0; bx + 8 <= s; bx += 8) {
    let ma = 0, mb = 0, aa = 0, bb = 0, ab = 0;
    for (let y = by; y < by + 8; y++) for (let x = bx; x < bx + 8; x++) {
      const p = a[y * s + x], q = b[y * s + x]; ma += p; mb += q; aa += p * p; bb += q * q; ab += p * q;
    }
    ma /= 64; mb /= 64; const va = aa / 64 - ma * ma, vb = bb / 64 - mb * mb, c = ab / 64 - ma * mb;
    sum += ((2 * ma * mb + 6.5025) * (2 * c + 58.5225)) / ((ma * ma + mb * mb + 6.5025) * (va + vb + 58.5225)); n++;
  }
  return sum / n;
}
async function similarity(ref, blob) {
  const bmp = await createImageBitmap(blob), c = draw(bmp, ref.width, ref.height);
  const A = ref.getContext('2d'), B = c.getContext('2d'); bmp.close();
  return Math.min(...tiles(ref.width, ref.height).map(t => ssim(luma(A, t), luma(B, t), t[2])));
}

const VISUALLY_SAME = .97;   // worst tile; the picture as a whole scores higher

export async function compressImage(file, { max = 2560 } = {}) {
  if (file.type === 'image/gif') {                       // keep animations as they are
    if (file.size > 10 * MB) throw new MediaError('too_big');
    const b = await createImageBitmap(file); return { blob: file, w: b.width, h: b.height, score: 1, before: file.size };
  }
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new MediaError('bad_image'); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const ref = draw(bmp, w, h); bmp.close();
  const type = await photoType();

  // Screenshots and graphics: try true lossless first (WebP at quality 1)
  if (type === 'image/webp' && file.type === 'image/png') {
    const b = await toBlob(ref, type, 1);
    if (b && b.size <= Math.min(file.size, 2 * MB)) return { blob: b, w, h, score: 1, before: file.size };
  }
  let base = ref;
  if (type === 'image/jpeg') {                           // JPEG has no transparency: put it on white
    base = canvasOf(w, h); const x = base.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(ref, 0, 0);
  }
  let best;
  for (const q of [.82, .88, .93, .97]) {                // stop at the first quality that looks the same
    const blob = await toBlob(base, type, q);
    if (!blob) throw new MediaError('bad_image');
    best = { blob, w, h, q, score: await similarity(base, blob), before: file.size };
    if (best.score >= VISUALLY_SAME) break;
  }
  return best;
}

let mb; const lib = () => mb ??= import('../vendor/mediabunny.min.mjs');

async function poster(blob) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const url = v.src = URL.createObjectURL(blob);
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 8000); });
    const w = v.videoWidth, h = v.videoHeight, k = Math.min(1, 320 / Math.max(w, h));
    const c = canvasOf(Math.round(w * k), Math.round(h * k)); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    return { w, h, duration: isFinite(v.duration) ? v.duration : 0, thumb: c.toDataURL('image/jpeg', .5) };
  } finally { URL.revokeObjectURL(url); }
}

export async function compressVideo(file, onProgress = () => {}, signal) {
  const keep = async why => {                            // device cannot re-encode: send the original untouched
    if (file.size > MAX_UPLOAD) throw new MediaError('too_big');
    if (!/^video\/(mp4|webm|quicktime)/.test(file.type)) throw new MediaError('bad_video');
    let p; try { p = await poster(file); } catch { throw new MediaError('bad_video'); }
    return { blob: file, ...p, before: file.size, mode: why };
  };
  if (typeof VideoEncoder === 'undefined') return keep('original');
  const M = await lib();
  let input, track, w, h, seconds, stats, codec;
  try {
    input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
    track = await input.getPrimaryVideoTrack(); if (!track) throw 0;
    w = await track.getDisplayWidth(); h = await track.getDisplayHeight(); codec = await track.getCodec();
    seconds = await input.computeDuration(); stats = await track.computePacketStats();
  } catch { return keep('original'); }
  if (seconds > MAX_VIDEO_SECONDS) throw new MediaError('too_long');

  const fps = Math.min(60, stats.averagePacketRate || 30);
  const room = MAX_UPLOAD * .94 * 8 / seconds - 128000;  // bits per second that still fit in the upload limit
  // 0.11 bits per pixel is where H.264 stops showing visible loss for phone footage
  const want = (a, b) => a * b * Math.max(24, fps) ** .75 * 30 ** .25 * .11;
  const even = n => Math.max(2, Math.round(n / 2) * 2);
  let k = Math.min(1, 1920 / Math.max(w, h));
  if (want(w * k, h * k) > room * 1.8) k = Math.min(k, 1280 / Math.max(w, h));   // long clip: smaller frame beats blur
  const W = even(w * k), H = even(h * k);
  const bitrate = Math.round(Math.min(want(W, H), room, Math.max(stats.averageBitrate, 3e5)));
  // Already small enough? Then only repack it, which loses nothing at all.
  const copy = codec === 'avc' && k === 1 && stats.averageBitrate <= bitrate * 1.15;
  if (!copy && !await M.canEncodeVideo('avc', { width: W, height: H, bitrate })) return keep('original');

  const output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
  let conv;
  try {
    // Sound is copied bit for bit when it is already AAC
    const sound = await input.getPrimaryAudioTrack();
    const audio = !sound || await sound.getCodec() === 'aac' ? {}
      : { codec: await M.canEncodeAudio('aac', { bitrate: 128000 }) ? 'aac' : 'opus', bitrate: 128000 };
    conv = await M.Conversion.init({
      input, output, tracks: 'primary', tags: {}, showWarnings: false,
      video: copy ? {} : { width: W, height: H, fit: 'contain', codec: 'avc', bitrate, forceTranscode: true },
      audio,
    });
    // Losing the sound would be worse than a bigger file
    if (!conv.isValid || conv.discardedTracks.some(d => d.track.type === 'audio')) return keep('original');
    conv.onProgress = onProgress;
    signal?.addEventListener('abort', () => conv.cancel(), { once: true });
    await conv.execute();
  } catch (e) { if (signal?.aborted) throw new MediaError('cancelled'); return keep('original'); }
  const blob = new Blob([output.target.buffer], { type: 'video/mp4' });
  if (blob.size > MAX_UPLOAD) throw new MediaError('too_big');
  return { blob, ...await poster(blob), before: file.size, mode: copy ? 'lossless' : 'compressed' };
}

const pick = list => list.find(t => window.MediaRecorder?.isTypeSupported(t));
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

function recorder(stream, options) {
  const parts = [], r = new MediaRecorder(stream, options), t0 = performance.now();
  const done = new Promise(ok => { r.ondataavailable = e => e.data.size && parts.push(e.data);
    r.onstop = () => { stream.getTracks().forEach(t => t.stop());
      ok({ blob: new Blob(parts, { type: r.mimeType.split(';')[0] }), duration: (performance.now() - t0) / 1000 }); }; });
  r.start(250);
  return { stop() { if (r.state !== 'inactive') r.stop(); return done; } };
}

// Voice notes: 64 kbps, clear speech at about 0.5 MB a minute
export async function recordVoice(onLevel = () => {}) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mimeType = pick(['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus']);
  const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(), buf = new Uint8Array(512), levels = [];
  an.fftSize = 512; ac.resume?.(); ac.createMediaStreamSource(stream).connect(an);
  const timer = setInterval(() => { an.getByteTimeDomainData(buf);
    let s = 0; for (const v of buf) s += (v - 128) ** 2;
    const l = Math.min(1, Math.sqrt(s / buf.length) / 40); levels.push(l); onLevel(l, levels.length / 10); }, 100);
  const r = recorder(stream, { mimeType, audioBitsPerSecond: 64000 });
  return { async stop() {
    clearInterval(timer); const out = await r.stop(); ac.close();
    const n = 36, wave = Array.from({ length: n }, (_, i) => {
      const a = levels.slice(Math.floor(i * levels.length / n), Math.max(Math.floor(i * levels.length / n) + 1, Math.floor((i + 1) * levels.length / n)));
      return Math.round(100 * Math.max(.08, ...a)) / 100; });
    return { ...out, wave };
  } };
}

export const openCamera = () => navigator.mediaDevices.getUserMedia({
  video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } },
  audio: { echoCancellation: true, noiseSuppression: true } });

export function recordCamera(stream) {
  const mimeType = pick(['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']);
  return recorder(stream, { mimeType, videoBitsPerSecond: 2500000, audioBitsPerSecond: 96000 });
}
