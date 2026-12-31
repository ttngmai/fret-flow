export const minLevel = 0.00025;
export function rms(frame: Float32Array) {
  let power = 0;
  for (const sample of frame) power += sample * sample;
  return Math.sqrt(power / frame.length);
}
// A loud second harmonic can make YIN accept a half-cycle first.
// Compare equal-length residuals at fractional lags, so quantization
// of a high note cannot by itself favor the longer period.
function octavePeriod(frame: Float32Array, period: number, maxLag: number) {
  if (2 * period > maxLag) return period;
  const n = frame.length - maxLag;
  function error(lag: number) {
    const k = Math.floor(lag), f = lag - k;
    let diff = 0, power = 0;
    for (let i = 0; i < n; i++) {
      const a = frame[i];
      const b = frame[i+k] + f * (frame[i+k+1] - frame[i+k]);
      diff += (a-b) ** 2;
      power += a*a + b*b;
    }
    return diff / (power || 1);
  }
  const short = error(period);
  // Require both an absolute improvement and a large relative drop.
  // Allow mild decay, noise and slightly stretched partials.
  if (short < 0.004) return period;
  const long = error(2 * period);
  return long < short * 0.62 && short - long > 0.004 ? period * 2 : period;
}

// Normalized squared difference (YIN) for a single vibrating string.
export function detectPitch(frame: Float32Array, rate: number, trace?: import("./trace").Peak[]): number | null {
  const maxLag = Math.ceil(rate / 76),
    minLag = Math.floor(rate / 1400);
  const length = frame.length - maxLag;
  if (length < maxLag) return null;
  if (rms(frame) < minLevel) return null;
  const scores = new Float32Array(maxLag + 1);
  let sum = 0,
    best = 0,
    end = maxLag;
  for (let lag = 1; lag <= end; lag++) {
    let diff = 0;
    for (let j = 0; j < length; j++) {
      const d = frame[j] - frame[j + lag];
      diff += d * d;
    }
    sum += diff;
    scores[lag] = sum > 0 ? (diff * lag) / sum : 1;
    const m = lag - 1;
    if (
      m < minLag ||
      scores[m] > 0.22 ||
      scores[m] >= scores[m - 1] ||
      scores[m] > scores[lag]
    )
      continue;
    // Noise can introduce shallow minima before the real period.
    if (!best) end = Math.min(maxLag, Math.ceil(m * 1.14));
    if (!best || scores[m] < scores[best]) best = m;
    if (scores[m] < 0.01) break;
  }
  if (!best) return null;
  const m = best,
    lag = best + 1;
  const left = scores[m - 1] - scores[m],
    right = scores[lag] - scores[m];
  const period = octavePeriod(frame, m + (0.5 * (left - right)) / (left + right), maxLag);
  const midi = 69 + 12 * Math.log2(rate / period / 440);
  const rounded = Math.round(midi);
  if (trace) trace.push({freq:rate/period,midi:rounded,level:rms(frame)});
  return rounded >= 40 && rounded <= 88 ? rounded : null;
}
export function stableNotes() {
  let previous: number | null = null,
    candidate: number | null = null,
    count = 0;
  return (pitch: number | null) => {
    count = candidate === pitch ? count + 1 : 1;
    candidate = pitch;
    if (pitch === null && count >= 4) previous = null;
    if (pitch === null || pitch === previous || count < 3) return null;
    previous = pitch;
    return pitch;
  };
}

// Both capture paths supply a fresh analysis window roughly every 32 ms.
// A changing pitch during a decaying note is not a new pick attack.
export function pluckDetector() {
  let stable = stableNotes();
  let locked = false,
    framesSinceHit = 0;
  let levels: number[] = [];
  let riseFrom = 0;
  return (frame: Float32Array, rate: number, pitch: number | null) => {
    const level = rms(frame.subarray(-Math.round(rate * 0.032)));
    if (locked) {
      framesSinceHit++;
      const floor = Math.max(
        minLevel * 0.8,
        levels.slice().sort((a, b) => a - b)[1] ?? level,
      );
      levels.push(level);
      if (levels.length > 4) levels.shift();
      if (framesSinceHit < 5) return null;
      // Require a short, sustained increase after the previous note.
      // A single noisy or missing sample block must not reopen the gate.
      if (riseFrom > 0 && level > riseFrom * 1.35) {
        locked = false;
        stable = stableNotes();
        riseFrom = 0;
      } else {
        riseFrom = level > floor * 1.85 ? floor : 0;
        return null;
      }
    }
    const note = stable(pitch);
    if (note !== null) {
      locked = true;
      framesSinceHit = 0;
      levels = [level];
    }
    return note;
  };
}
