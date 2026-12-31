import { id, all, forms, type Key } from "./engine.ts";
export type QuizFilters = Record<keyof Key, number[]>;
export const unrestricted: QuizFilters = { r: [], q: [], s: [], i: [] };
export function questionPool(filter: QuizFilters, lo: number, hi: number) {
  const fields = Object.keys(filter) as (keyof Key)[];
  return all.filter(
    (k) =>
      fields.every(
        (field) => !filter[field].length || filter[field].includes(k[field]),
      ) && forms(k, lo, hi).length > 0,
  );
}
export const grades = ["잡음", "못 잡음"];
export type Attempt = Key & {
  grade: number;
  seconds: number;
  time: number;
  lo: number;
  hi: number;
  correct?: boolean;
  revealed?: boolean;
};
// Preserve v1 grade codes. Both former success labels count as a hit.
export function caught(a: Attempt) {
  return !a.revealed && a.correct !== false && (a.grade === 0 || a.grade === 1);
}
export function summary(rows: Attempt[]) {
  const hits = rows.filter(caught);
  return {
    hits: hits.length,
    misses: rows.length - hits.length,
    average: hits.length
      ? hits.reduce((sum, a) => sum + a.seconds, 0) / hits.length
      : null,
  };
}
export function repository(storage: Pick<Storage, "getItem" | "setItem">) {
  const key = "triad-lab.v1";
  return {
    load: (): Attempt[] => JSON.parse(storage.getItem(key) ?? "[]"),
    save: (rows: Attempt[]) => storage.setItem(key, JSON.stringify(rows)),
  };
}
export function stats(rows: Attempt[]) {
  const map = new Map<
    string,
    { key: Key; total: number; hard: number; weight: number }
  >();
  for (const a of rows) {
    const v = map.get(id(a)) ?? { key: a, total: 0, hard: 0, weight: 1 };
    v.total++;
    const difficulty = !caught(a) ? 5 : a.seconds >= 15 ? 2 : 0;
    if (difficulty) v.hard++;
    v.weight = Math.min(12, 1 + (v.weight - 1) * 0.7 + difficulty);
    map.set(id(a), v);
  }
  return [...map.values()].sort(
    (a, b) => b.hard - a.hard || b.weight - a.weight,
  );
}
export function draw(
  pool: Key[],
  rows: Attempt[],
  last?: Key,
  random = Math.random,
) {
  const weights = new Map(stats(rows).map((v) => [id(v.key), v.weight]));
  const options = pool.filter((k) => !last || id(k) !== id(last));
  const weight = (k: Key) => weights.get(id(k)) ?? 1;
  let n = random() * options.reduce((sum, k) => sum + weight(k), 0);
  return options.find((k) => (n -= weight(k)) < 0);
}
