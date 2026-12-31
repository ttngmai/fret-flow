export const roots = [
  "C",
  "D♭",
  "D",
  "E♭",
  "E",
  "F",
  "F♯",
  "G",
  "A♭",
  "A",
  "B♭",
  "B",
];
export const qualities = [
  "Major",
  "Minor",
  "Diminished",
  "Augmented",
  "sus2",
  "sus4",
];
export const inversions = ["기본형", "1전위", "2전위"];
export const sets = ["1 · 2 · 3", "2 · 3 · 4", "3 · 4 · 5", "4 · 5 · 6"];
export const tuning = [64, 59, 55, 50, 45, 40];
export const intervals = [
  [0, 4, 7],
  [0, 3, 7],
  [0, 3, 6],
  [0, 4, 8],
  [0, 2, 7],
  [0, 5, 7],
];
const degrees = ["R", "", "2", "♭3", "3", "4", "♭5", "5", "♯5"];
export type Key = { r: number; q: number; i: number; s: number };
export type Tone = {
  string: number;
  fret: number;
  pitch: number;
  name: string;
  degree: string;
  role: number;
  bass: boolean;
};
export type Form = Tone[];
export const id = ({ r, q, i, s }: Key) => [r, q, i, s].join("-");
export const title = (k: Key) => roots[k.r] + " " + qualities[k.q];
export const all: Key[] = roots.flatMap((_, r) =>
  qualities.flatMap((_, q) =>
    inversions.flatMap((_, i) => sets.map((_, s) => ({ r, q, i, s }))),
  ),
);
function spell(r: number, d: number) {
  const letters = "CDEFGAB";
  const step = d === 0 ? 0 : d === 2 ? 1 : d === 5 ? 3 : d < 5 ? 2 : 4;
  const l = (letters.indexOf(roots[r][0]) + step) % 7;
  const offset = ((r + d - [0, 2, 4, 5, 7, 9, 11][l] + 18) % 12) - 6;
  return letters[l] + (offset < 0 ? "♭" : "♯").repeat(Math.abs(offset));
}
const spread = (a: Form) =>
  Math.max(...a.map((t) => t.fret)) - Math.min(...a.map((t) => t.fret));
export function forms({ r, q, i, s }: Key, lo = 0, hi = 15) {
  const result: Form[] = [];
  // Build the three absolute pitches in ascending order within one octave.
  const roles = [i, (i + 1) % 3, (i + 2) % 3];
  for (let base = 24 + r; base <= 64 + hi; base += 12) {
    const notes = roles.map((role) => {
      const d = intervals[q][role];
      return {
        role,
        name: spell(r, d),
        degree: degrees[d],
        pitch: base + d + (role < i ? 12 : 0),
        bass: role === i,
      };
    });
    // Pitch order can differ from string order when the strings cross.
    for (const order of [
      [2, 1, 0],
      [2, 0, 1],
      [1, 2, 0],
      [1, 0, 2],
      [0, 2, 1],
      [0, 1, 2],
    ]) {
      const a = order.map((n, j) => ({
        ...notes[n],
        string: s + j + 1,
        fret: notes[n].pitch - tuning[s + j],
      }));
      if (a.every((t) => t.fret >= lo && t.fret <= hi)) result.push(a);
    }
  }
  return result.sort((a, b) => spread(a) - spread(b) || a[0].fret - b[0].fret);
}
export const matches = (answers: Form[], frets: number[]) =>
  frets.length === 3 &&
  answers.some((a) => a.every((t, j) => t.fret === frets[j]));
export function closestAnswer(answers: Form[], frets: number[]) {
  const cost = (a: Form) =>
    a.reduce(
      (sum, t, j) => sum + (frets[j] < 0 ? 0 : Math.abs(t.fret - frets[j])),
      0,
    );
  return answers.reduce(
    (best, a, i) => (cost(a) < cost(answers[best]) ? i : best),
    0,
  );
}
export const distance = (a: Form, b: Form) =>
  a.reduce((n, t, j) => n + Math.abs(t.fret - b[j].fret), 0);
export const pairs = (a: Form[], b: Form[]) =>
  a
    .flatMap((x) => b.map((y) => ({ x, y, d: distance(x, y) })))
    .sort(
      (u, v) =>
        u.d - v.d || spread(u.x) + spread(u.y) - spread(v.x) - spread(v.y),
    );
