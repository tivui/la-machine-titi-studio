// Traitement audio côté client : mono 44,1 kHz + normalisation de crête + encodage MP3.
//
// Le firmware ne sait pas régler le volume à la lecture (aucun token `volume`) :
// le niveau sonore est donc intégré directement dans le fichier MP3.

/** Niveau de crête visé à l'import : 80 % du maximum (au-delà, trop fort depuis la boîte). */
export const TARGET_PEAK = 0.8;

/** En dessous de ce niveau, le son est considéré comme silencieux : pas d'amplification. */
const SILENCE_PEAK = 0.001;

const SAMPLE_RATE = 44100;
const BITRATE_KBPS = 128;

export interface ProcessedSound {
  blob:            Blob;          // MP3 mono 44,1 kHz 128 kbps
  samples:         Float32Array;  // PCM mono après gain (pour la forme d'onde)
  durationMs:      number;
  sourceChannels:  number;
  peakBefore:      number;        // crête 0-1 avant traitement
  peakAfter:       number;        // crête 0-1 après traitement
  gain:            number;        // facteur linéaire appliqué
}

export async function decodeAudio(data: Blob | ArrayBuffer): Promise<AudioBuffer> {
  const buf = data instanceof Blob ? await data.arrayBuffer() : data;
  const ctx = new AudioContext();
  try {
    return await ctx.decodeAudioData(buf);
  } finally {
    await ctx.close();
  }
}

/** Mixe en mono et rééchantillonne en 44,1 kHz. */
export async function toMono44k(src: AudioBuffer): Promise<Float32Array> {
  const frameCount = Math.ceil(src.duration * SAMPLE_RATE);
  const offline    = new OfflineAudioContext(1, frameCount, SAMPLE_RATE);
  const node       = offline.createBufferSource();
  node.buffer      = src;
  node.connect(offline.destination);
  node.start(0);
  const mono = await offline.startRendering();
  return mono.getChannelData(0);
}

export function measurePeak(samples: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  return peak;
}

/** Gain linéaire pour amener la crête à `targetPeak` (proportions conservées). */
export function gainForPeak(peak: number, targetPeak: number): number {
  return peak < SILENCE_PEAK ? 1 : targetPeak / peak;
}

export async function encodeMp3Mono(samples: Float32Array): Promise<Blob> {
  const i16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    i16[i]  = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }

  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const encoder = new Mp3Encoder(1, SAMPLE_RATE, BITRATE_KBPS);
  const chunks: Uint8Array[] = [];
  const blockSize = 1152;
  for (let pos = 0; pos < i16.length; pos += blockSize) {
    const buf = encoder.encodeBuffer(i16.subarray(pos, pos + blockSize));
    if (buf.length > 0) chunks.push(buf);
  }
  const tail = encoder.flush();
  if (tail.length > 0) chunks.push(tail);

  return new Blob(chunks.map(c => c.buffer as ArrayBuffer), { type: 'audio/mpeg' });
}

/**
 * Pipeline complet : mono 44,1 kHz, gain linéaire pour que la crête atteigne
 * `targetPeak` (0-1), puis encodage MP3. Les écarts de volume internes au son
 * sont conservés : seul un facteur constant est appliqué.
 */
export async function processSound(
  src: AudioBuffer,
  targetPeak: number = TARGET_PEAK,
): Promise<ProcessedSound> {
  const mono       = await toMono44k(src);
  const peakBefore = measurePeak(mono);
  const gain       = gainForPeak(peakBefore, targetPeak);

  const samples = new Float32Array(mono.length);
  for (let i = 0; i < mono.length; i++) samples[i] = mono[i] * gain;

  return {
    blob:           await encodeMp3Mono(samples),
    samples,
    durationMs:     Math.round(src.duration * 1000),
    sourceChannels: src.numberOfChannels,
    peakBefore,
    peakAfter:      peakBefore * gain,
    gain,
  };
}

/** Formate un gain linéaire en dB signés, ex. « +4,2 dB ». */
export function formatGainDb(gain: number): string {
  const db = 20 * Math.log10(gain);
  const s  = (Math.abs(db) < 0.05 ? 0 : db).toFixed(1).replace('.', ',');
  return `${db >= 0.05 ? '+' : ''}${s} dB`;
}
