import { tuning, type Form } from "./engine.ts";
import { minLevel, rms } from "./pitch.ts";

export const strumSeconds = 0.34;

// Blackman window and zero-padded radix-2 FFT. Keep several bins per semitone
// even around E2. The capture paths low-pass before decimation.
function spectrum(frame: Float32Array, rate: number) {
  const step = Math.max(1, Math.floor(rate / 8000));
  const count = Math.floor(frame.length / step);
  const size = 2 ** Math.ceil(Math.log2(2 * count));
  const real = new Float64Array(size),
    imag = new Float64Array(size);
  for (let i = 0; i < count; i++) {
    let x = 0;
    for (let j = 0; j < step; j++) x += frame[i * step + j];
    const angle = (2 * Math.PI * i) / (count - 1);
    real[i] =
      (x / step) * (0.42 - 0.5 * Math.cos(angle) + 0.08 * Math.cos(2 * angle));
  }
  for (let i = 1, j = 0; i < size; i++) {
    let bit = size >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [real[i], real[j]] = [real[j], real[i]];
  }
  for (let len = 2; len <= size; len *= 2) {
    const angle = (-2 * Math.PI) / len,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    for (let i = 0; i < size; i += len) {
      let c = 1,
        s = 0;
      for (let j = i; j < i + len / 2; j++) {
        const k = j + len / 2;
        const re = c * real[k] - s * imag[k],
          im = c * imag[k] + s * real[k];
        real[k] = real[j] - re;
        imag[k] = imag[j] - im;
        real[j] += re;
        imag[j] += im;
        const next = c * cos - s * sin;
        s = c * sin + s * cos;
        c = next;
      }
    }
  }
  const hz = rate / step / size;
  const mag = Float64Array.from({ length: Math.ceil(3100 / hz) + 2 }, (_, i) =>
    Math.hypot(real[i], imag[i]),
  );
  return { mag, hz };
}

// Estimate absolute pitches independently of the target so that playing
// a different quality or inversion can produce an actual wrong answer.
type Candidate = { midi: number; freq: number; score: number; recovered?: boolean };
function candidates(frame: Float32Array, rate: number, trace?: import("./trace").Peak[], evidence?: Set<number>): Candidate[] {
  const level = rms(frame);
  if (frame.length < rate * 0.26 || level < minLevel) return [];
  const edge = Math.floor(rate * 0.05);
  if (rms(frame.subarray(-edge)) < level * 0.035) return [];
  const attack = rms(frame.subarray(0, edge)) < level * 0.18;
  if (attack && rms(frame.subarray(0, Math.round(rate * 0.19))) < level * 0.1)
    return [];
  const { mag, hz } = spectrum(frame, rate);
  const floor = mag.slice(Math.floor(75 / hz), Math.ceil(1400 / hz)).sort()[
    Math.floor(1400 / hz * 0.45)
  ];
  const peaks: { freq: number; level: number; midi: number }[] = [];
  let max = 0;
  for (let i = Math.ceil(78 / hz); i <= Math.floor(1400 / hz); i++) {
    const level = mag[i];
    if (level < mag[i - 1] || level <= mag[i + 1] || level < floor * 5)
      continue;
    const offset =
      (0.5 * (mag[i - 1] - mag[i + 1])) / (mag[i - 1] + mag[i + 1] - 2 * level);
    const freq = (i + offset) * hz;
    const note = 69 + 12 * Math.log2(freq / 440);
    const midi = Math.round(note);
    if (midi < 40 || midi > 88 || Math.abs(note - midi) > 0.47) continue;
    max = Math.max(max, level);
    peaks.push({ freq, level, midi });
  }
  if (trace) trace.push(...peaks.slice().sort((a,b)=>b.level-a.level).slice(0,16).map(p=>({...p})));
  // Reject diffuse background below the minimum coherent peak level.
  if (max < 0.00004 * Math.floor(frame.length / Math.max(1, Math.floor(rate / 8000)))) return [];
  // A weak bass may be masked by a nearby resonance. Anchor its
  // frequency to a stable second partial, but require evidence at
  // both odd harmonics, the fourth and the fundamental itself.
  const recovered = new Map<number,number>();
  for (const second of peaks) {
    if (second.level < max * 0.18 || second.midi < 52) continue;
    const f = second.freq / 2;
    const fundamental = peaks.find(p=>p.midi === second.midi-12 &&
      Math.abs(p.freq/f-1)<0.025 && p.level >= second.level*0.018);
    if (!fundamental || fundamental.level > second.level*0.42) continue;
    function partial(n:number, fraction:number) {
      const center = Math.round(f*n/hz);
      const width = Math.ceil(Math.max(2, f*n*(n===3 ? 0.012 : 0.005))/hz);
      if (center+width >= mag.length) return false;
      for(let b=center-width;b<=center+width;b++){
        if(mag[b]>=mag[b-1] && mag[b]>mag[b+1] &&
           mag[b]>Math.max(4*floor,second.level*fraction)) return true;
      }
      return false;
    }
    if (partial(3,0.12) && partial(4,0.035) && partial(5,0.04)){
      recovered.set(fundamental.midi,second.level);
      fundamental.freq=f;
    }
  }
  const notes: ((typeof peaks)[number] & { score: number; recovered: boolean; partials: number; odd: boolean })[] = [];
  for (const peak of peaks) {
    const family = recovered.get(peak.midi);
    if (!family && peak.level < max * 0.014) continue;
    // Include a quiet string if its partials support the fundamental.
    let support = 0, partials = 0, odd = false;
    for (const multiple of [2, 3, 4]) {
      const bin = Math.round((peak.freq * multiple) / hz);
      if (bin + 2 >= mag.length) continue;
      const strength = Math.max(...mag.subarray(bin - 2, bin + 4));
      if (strength > floor * 5) {
        support += Math.min(1, strength / peak.level);
        if (strength > peak.level * (multiple === 4 ? 0.075 : 0.12) && strength < peak.level * 2.5) {
          partials++;
          if (multiple === 3) odd = true;
        }
      }
    }
    if (!family && peak.level < max * (attack ? 0.14 : 0.022) && partials < 2) continue;
    if (!family && peak.level < max * 0.05 && support < 0.34) continue;
    const harmonic = notes.some((base) => {
      const ratio = peak.freq / base.freq,
        multiple = Math.round(ratio);
      if (recovered.has(base.midi) && multiple >= 2 &&
          Math.abs(ratio / multiple - 1) < 0.012) return true;
      // A ringing lower octave need not own a strong, independently
      // voiced upper note. Preserve both until the full set is known.
      if (multiple === 2 && !base.odd && base.level < max * 0.16 &&
          partials >= 2 && peak.level > base.level * 3 && notes.length >= 2) return false;
      return (
        multiple >= 2 &&
        Math.abs(ratio / multiple - 1) < 0.024 &&
        (peak.level < base.level * 6 ||
          // A weak fundamental can be masked by its octave. Require
          // tighter tuning and corroboration for particularly weak bases.
          (multiple === 2 && Math.abs(ratio / 2 - 1) < 0.006 &&
            (base.level >= peak.level * 0.095 ||
              (base.level >= peak.level * 0.045 &&
                peaks.some(p => Math.abs(p.freq / (3 * base.freq) - 1) < 0.006 &&
                  p.level > peak.level * 0.04)))))
      );
    });
    if (!harmonic && !notes.some((n) => n.midi === peak.midi)) {
      if (family || support >= 0.12) evidence?.add(peak.midi);
      notes.push({ ...peak, recovered: !!family, partials: family ? 4 : partials, odd: !!family || odd,
        score: Math.max(family ?? 0,peak.level * (1 + 0.6 * support)) });
    }
  }
  // Only reject weak, isolated resonances when three other voices
  // have independent evidence. Keep real four-note inputs ambiguous.
  const supported = notes.filter(n => n.level >= max * 0.18 || n.partials >= 2);
  if (supported.length === 3 && notes.length > 3 &&
      notes.every(n => supported.includes(n) || (n.level < max * 0.15 && !n.odd))) {
    return supported.sort((a,b) => b.score-a.score);
  }
  notes.sort((a, b) => b.score - a.score);
  return notes;
}

export function livePitches(frame: Float32Array, rate: number): number[] {
  return strongest(candidates(frame, rate));
}

function strongest(notes: Candidate[]) {
  // Ignore low-level bleed only when the first three peaks clearly dominate.
  if (notes.length > 3 && notes[3].score < notes[2].score * 0.38)
    notes.length = 3;
  return notes
    .slice(0, 6)
    .map((x) => x.midi)
    .sort((a, b) => a - b);
}
export function detectStrum(frame: Float32Array, rate: number) {
  const pitches = livePitches(frame, rate);
  return pitches.length === 3 ? pitches : null;
}

export function stableStrum() {
  const history: number[][] = [];
  let locked = false;
  return (notes: number[] | null) => {
    history.push(notes ?? []);
    if (history.length > 6) history.shift();
    if (history.slice(-3).every((frame) => !frame.length)) locked = false;
    if (!notes || notes.length !== 3 || history.length < 5) return null;
    const key = notes.join(",");
    if (locked) return null;
    const votes = history.filter((frame) => frame.join(",") === key).length;
    if (votes < 4) return null;
    locked = true; // Ignore changing overtones until the strings are muted.
    return notes;
  };
}

// Track frequency, not just the rounded semitone. Short-lived neighboring
// peaks can otherwise displace a sustained quiet string before voting.
export function frequencyTracker() {
  const history: Candidate[][] = [];
  return (current: Candidate[]) => {
    history.push(current);
    if (history.length > 8) history.shift();
    if (!current.length || history.length < 2) return [];
    const persistent: Candidate[] = [];
    for (const peak of history.slice(-3).reverse().flat()) {
      // Do not vote for an old octave while a new frame resolves
      // the bass and explains that peak as its harmonic.
      if (current.some(p=>p.recovered && peak.midi === p.midi+12) &&
          !current.some(p=>p.midi===peak.midi)) continue;
      if (persistent.some(p => p.midi === peak.midi)) continue;
      const matches = history.flatMap(frame => frame.filter(p =>
        p.midi === peak.midi && Math.abs(p.freq - peak.freq) < Math.max(1, peak.freq * 0.005)
      ));
      if (matches.length < Math.min(5, Math.max(2, history.length - 1))) continue;

      const scores = matches.map(p => p.score).sort((a,b) => a-b);
      persistent.push({...peak, score: scores[Math.floor(scores.length / 2)]});
    }
    return strongest(persistent.sort((a,b) => b.score-a.score));
  };
}

export function liveTracker() {
  const update = frequencyTracker();
  return (frame: Float32Array, rate: number, trace?: import("./trace").Peak[], evidence?: Set<number>) => update(candidates(frame, rate, trace, evidence));
}

// Microphones cannot identify a physical string. For a valid set of pitches
// choose its compact representative. Otherwise suggest the least stretched
// possible fingering and label it as an estimate.
export function strumFrets(
  notes: number[],
  answers: Form[],
  s: number,
  lo: number,
  hi: number,
) {
  const pitches = notes.slice().sort((a, b) => a - b);
  const correct = answers.find((form) =>
    form
      .map((t) => t.pitch)
      .sort((a, b) => a - b)
      .every((p, j) => p === pitches[j]),
  );
  if (correct) return correct.map((t) => t.fret);
  const span = (f: number[]) => Math.max(...f) - Math.min(...f);
  return [
    [2, 1, 0],
    [2, 0, 1],
    [1, 2, 0],
    [1, 0, 2],
    [0, 2, 1],
    [0, 1, 2],
  ]
    .map((order) => order.map((n, j) => pitches[n] - tuning[s + j]))
    .filter((f) => f.every((v) => v >= lo && v <= hi))
    .sort((a, b) => span(a) - span(b))[0];
}

// Display every possible fret for incomplete input. Once three pitches fit
// the range, show the most compact assignment without consulting the answer.
export function livePositions(
  notes: number[],
  s: number,
  lo: number,
  hi: number,
) {
  const compact =
    notes.length === 3 ? strumFrets(notes, [], s, lo, hi) : undefined;
  const positions = tuning
    .slice(s, s + 3)
    .map((open, j) =>
      compact
        ? [compact[j]]
        : notes.map((n) => n - open).filter((f) => f >= lo && f <= hi),
    );
  return { positions, compact: !!compact };
}









