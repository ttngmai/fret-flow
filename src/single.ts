import { detectPitch, minLevel, rms, stableNotes } from "./pitch.ts";
import { noiseGate, type NoiseMode } from "./noise.ts";
import type { Peak } from "./trace.ts";

// A string's fundamental and its harmonics repeat after one period.
// Subtract a fractional-period delay using the measured (unrounded)
// pitch. Never modify the original audio used by the meter and trace.
function cancelString(samples: Float32Array, period: number) {
  const lag = Math.floor(period), fraction = period - lag;
  const out = new Float32Array(samples.length - lag - 1);
  for (let i = 0; i < out.length; i++) {
    const delayed = samples[i+1] + fraction * (samples[i] - samples[i+1]);
    out[i] = (samples[i+lag+1] - delayed) * Math.SQRT1_2;
  }
  return out;
}

export function singleListener(mode: NoiseMode) {
  const ringing: Peak[] = [];
  let gate = noiseGate(mode, false);
  let stable = stableNotes();
  let quiet = 0;
  const evidence = new Set<number>();
  return (frame: Float32Array, rate: number, peaks?: Peak[]) => {
    const level = rms(frame.subarray(-Math.round(rate * 0.032)));
    quiet = level < minLevel ? quiet + 1 : 0;
    if (quiet === 2) {
      ringing.length = 0;
      gate = noiseGate(mode, false);
      stable = stableNotes();
    }
    let signal = frame;
    for (const note of ringing) signal = cancelString(signal, rate / note.freq);
    const measured: Peak[] = [];
    const pitch = detectPitch(signal, rate, measured);
    if (peaks) peaks.push(...measured);
    const allowed = gate(signal, rate, evidence, undefined, pitch, frame);
    // A drifting overtone left behind by cancellation isn't a new pluck.
    const echo = pitch !== null && ringing.some(n =>
      pitch === n.midi || pitch === n.midi + 12 || pitch === n.midi + 19 || pitch === n.midi + 24);
    const hit = stable(allowed && !echo ? pitch : null);
    if (hit !== null) {
      ringing.push(measured[0]);
      if (ringing.length > 3) ringing.shift();
      gate = noiseGate(mode, false);
      stable = stableNotes();
    }
    return {pitch: echo ? null : pitch, hit};
  };
}


