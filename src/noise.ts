import { rms } from "./pitch.ts";

// A switched-on pure tone can have a clear attack. Check for a partial
// before treating a sustained single pitch as a string.
function hasPartial(frame: Float32Array, rate: number, midi: number) {
  const f = 440 * 2 ** ((midi - 69) / 12);
  function power(h: number) {
    const c = 2 * Math.cos(2 * Math.PI * f * h / rate);
    let a = 0, b = 0;
    for (let i = 0; i < frame.length; i++) {
      const weight = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / frame.length);
      const x = frame[i] * weight + c * a - b;
      b = a;
      a = x;
    }
    return a*a + b*b - c*a*b;
  }
  return Math.max(power(2), power(3)) > 0.0016 * power(1);
}

export type NoiseMode = "normal" | "strong" | "off";

// Each quiz receiver owns its own envelope. Use only the newest hop
// after priming, since the analysis windows overlap.
export function noiseGate(mode: NoiseMode, strum: boolean) {
  const strict = mode === "strong";
  const minimum = strict ? 0.0015 : 0.00042;
  let initial = 0, windows = 0;
  let floor = 0, peak = 0, age = 0, weak = 0, initialized = false;
  return (frame: Float32Array, rate: number, supported: Set<number>, live?: number[] | null, pitch?: number | null, original?: Float32Array) => {
    if (mode === "off") return true;
    const block = Math.round(rate * 0.016);
    // Capture may start just after a pick attack. A sustained decay
    // across the first window can identify that attack retrospectively.
    const count = initialized ? 2 : Math.floor(frame.length / block);
    if (!initialized) initial = rms(frame.subarray(0, 2 * block));
    if (!age && windows++ < (strum ? 1 : 5)) {
      const head = initial;
      const tail = rms(frame.subarray(-2 * block));
      if (head >= minimum && tail > head * 0.16 && tail < head * (strict ? 0.55 : 0.76)) {
        initialized = true;
        age = 1; peak = head; weak = 0; floor = 0;
      }
    }
    for (let i = count; i > 0; i--) {
      const start = frame.length - i * block;
      const level = rms(frame.subarray(start, start + block));
      if (!initialized) {
        initialized = true;
        floor = level;
      }
      if (!age) {
        if (level >= Math.max(minimum, floor * (strict ? 3.5 : 2.2))) {
          age = 1;
          peak = level;
          weak = 0;
        } else {
          floor += (level - floor) * (level < floor ? 0.35 : 0.04);
        }
      } else {
        peak = Math.max(peak, level);
        weak = level < Math.max(minimum * 0.65, floor * 1.45, peak * (strict ? 0.14 : 0.07)) ? weak + 1 : 0;
        if (++age > 100 || weak >= 3) {
          age = 0;
          floor = level;
        }
      }
    }
    if (age < (strict ? 8 : 6) || weak >= 2) return false;
    if (!strum) return pitch == null || hasPartial(original ?? frame, rate, pitch);
    const matches = live && live.length >= 3
      ? live.filter(note => supported.has(note)).length : supported.size;
    return matches >= (strict ? 3 : 2);
  };
}


