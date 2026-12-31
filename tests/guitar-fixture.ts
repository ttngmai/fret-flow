// Deterministic, synthetic isolated voicings, not recordings.
export function guitar(
  notes: number[],
  rate: number,
  weak: number,
  bleed = false,
) {
  const a = new Float32Array(Math.round(0.34 * rate));
  let seed = 123;
  for (let j = 0; j < a.length; j++) {
    seed = (seed * 16807) % 2147483647;
    const t = j / rate;
    let v = 0.003 * (seed / 2147483647 - 0.5);
    for (let i = 0; i < notes.length; i++) {
      const age = t + 0.04 * i;
      const w =
        age *
        2 *
        Math.PI *
        440 *
        2 ** ((notes[i] - 69 + [0.12, -0.13, 0.05][i]) / 12);
      const gain = i === weak ? 0.055 : 1 - i * 0.12;
      v +=
        gain *
        0.07 *
        Math.exp(-age * (2.3 + 0.3 * i)) *
        (Math.sin(w) +
          0.72 * Math.sin(2.001 * w) +
          0.4 * Math.sin(3.005 * w) +
          0.22 * Math.sin(4.012 * w));
    }
    if (bleed)
      v +=
        0.0065 *
        Math.sin(2 * Math.PI * 440 * 2 ** ((notes[0] + 2 - 69) / 12) * t);
    a[j] = v;
  }
  return a;
}
