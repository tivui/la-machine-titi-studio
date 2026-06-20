import { ServoPoint } from '../models/choreography.model';

export type AutoSensitivity = 'léger' | 'normal' | 'fort';

export interface AutoPreset {
  minGapMs:    number;
  sensitivity: number; // threshold = mean × sensitivity (lower = more detections)
  highPct:     number; // servo position at peak
  lowPct:      number; // servo position between peaks
  returnMs:    number; // ms after peak before starting the return motion
  returnDurMs: number; // duration of the return transition
}

export const AUTO_PRESETS: Record<AutoSensitivity, AutoPreset> = {
  léger:  { minGapMs: 700, sensitivity: 1.8, highPct: 65, lowPct: 12, returnMs: 200, returnDurMs: 300 },
  normal: { minGapMs: 380, sensitivity: 1.3, highPct: 80, lowPct: 10, returnMs: 150, returnDurMs: 200 },
  fort:   { minGapMs: 180, sensitivity: 0.85, highPct: 90, lowPct: 8, returnMs: 100, returnDurMs: 150 },
};

export function generateAutoChoreography(buffer: AudioBuffer, preset: AutoPreset): ServoPoint[] {
  const sr     = buffer.sampleRate;
  const length = buffer.length;

  // 1. Mix to mono
  const mono = new Float32Array(length);
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) mono[i] += data[i] / buffer.numberOfChannels;
  }

  // 2. RMS energy in 10ms windows
  const WIN_MS   = 10;
  const winSize  = Math.max(1, Math.round(sr * WIN_MS / 1000));
  const numWins  = Math.floor(length / winSize);
  const energy   = new Float32Array(numWins);
  for (let w = 0; w < numWins; w++) {
    let sum = 0;
    const from = w * winSize, to = Math.min(from + winSize, length);
    for (let i = from; i < to; i++) sum += mono[i] ** 2;
    energy[w] = Math.sqrt(sum / (to - from));
  }

  // 3. Positive spectral flux (energy increase only)
  const flux = new Float32Array(numWins);
  for (let i = 1; i < numWins; i++) flux[i] = Math.max(0, energy[i] - energy[i - 1]);

  // 4. Smooth flux (5-tap moving average)
  const smooth = new Float32Array(numWins);
  for (let i = 2; i < numWins - 2; i++) {
    smooth[i] = (flux[i - 2] + flux[i - 1] + flux[i] + flux[i + 1] + flux[i + 2]) / 5;
  }

  // 5. Adaptive threshold (mean of non-zero values × sensitivity)
  let sum = 0, cnt = 0;
  for (let i = 0; i < numWins; i++) { if (smooth[i] > 0) { sum += smooth[i]; cnt++; } }
  const mean      = cnt > 0 ? sum / cnt : 0;
  const threshold = mean * preset.sensitivity;

  // 6. Peak picking with minimum gap enforcement
  const minGapWins = Math.round(preset.minGapMs / WIN_MS);
  const onsets: { timeMs: number; strength: number }[] = [];
  let lastPeakWin  = -minGapWins;

  for (let i = 2; i < numWins - 2; i++) {
    const isLocalMax = smooth[i] >= smooth[i - 1] && smooth[i] >= smooth[i + 1]
                    && smooth[i] >= smooth[i - 2] && smooth[i] >= smooth[i + 2];
    if (isLocalMax && smooth[i] > threshold && (i - lastPeakWin) >= minGapWins) {
      // Strength 0–1 relative to the strongest onset
      onsets.push({ timeMs: i * WIN_MS, strength: smooth[i] / threshold });
      lastPeakWin = i;
    }
  }

  if (onsets.length === 0) return [];

  // Normalize strength to 0–1 range
  const maxStr = Math.max(...onsets.map(o => o.strength));
  for (const o of onsets) o.strength = Math.min(1, o.strength / maxStr);

  // 7. Convert onsets → ServoPoints (snap to peak + smooth return)
  const points: ServoPoint[] = [];
  const durMs = Math.round(buffer.duration * 1000);

  for (const onset of onsets) {
    // Scale peak position by onset strength (stronger onset = higher position)
    const range   = preset.highPct - preset.lowPct;
    const peakPos = Math.round(preset.lowPct + range * (0.55 + onset.strength * 0.45));

    // Snap up to peak (instantaneous)
    points.push({
      id:         crypto.randomUUID(),
      timeMs:     onset.timeMs,
      position:   peakPos,
      durationMs: 0,
    });

    // Return to low (smooth transition)
    const returnT = Math.min(onset.timeMs + preset.returnMs, durMs - 100);
    points.push({
      id:         crypto.randomUUID(),
      timeMs:     returnT,
      position:   preset.lowPct,
      durationMs: preset.returnDurMs,
    });
  }

  return points.sort((a, b) => a.timeMs - b.timeMs);
}
