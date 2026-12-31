import test from "node:test";
import assert from "node:assert/strict";
import { all, forms, matches } from "../src/engine.ts";
import {
  detectStrum,
  stableStrum,
  strumFrets,
  strumSeconds,
} from "../src/strum.ts";
function sustain(pitches: number[], rate = 16000) {
  const signal = new Float32Array(Math.round(rate * strumSeconds));
  let seed = 11;
  for (let j = 0; j < signal.length; j++) {
    const t = j / rate;
    seed = (seed * 16807) % 2147483647;
    signal[j] = 0.002 * (seed / 2147483647 - 0.5);
    for (const [i, p] of pitches.entries()) {
      const start = t + 0.02 * i;
      const w =
        2 * Math.PI * start * 440 * 2 ** ((p - 69 + (i - 1) * 0.07) / 12);
      signal[j] +=
        0.08 *
        Math.exp(-2 * start) *
        (1 - i * 0.15) *
        (Math.sin(w) +
          0.53 * Math.sin(2 * w) +
          0.3 * Math.sin(3 * w) +
          0.14 * Math.sin(4 * w));
    }
  }
  return signal;
}
test("스트로크로 세 음을 검출하고 각 문제의 유효한 프렛으로 변환", () => {
  const cache = new Map<string, number[] | null>();
  for (const k of all) {
    const answers = forms(k);
    for (const a of answers) {
      const pitches = a.map((t) => t.pitch).sort((x, y) => x - y);
      if (!cache.has(pitches.join()))
        cache.set(pitches.join(), detectStrum(sustain(pitches), 16000));
      const heard = cache.get(pitches.join());
      assert.deepEqual(heard, pitches);
      assert.ok(matches(answers, strumFrets(heard!, answers, k.s, 0, 15)));
    }
  }
});
test("다른 코드와 전위는 오답, 단음과 두 음, 네 음은 보류", () => {
  const answers = forms({ r: 0, s: 0, i: 0, q: 0 });
  for (const notes of [
    [60, 63, 67],
    [55, 60, 64],
  ]) {
    const heard = detectStrum(sustain(notes, 48000), 48000);
    assert.deepEqual(heard, notes);
    assert.equal(
      matches(answers, strumFrets(heard!, answers, 0, 0, 15)),
      false,
    );
  }
  for (const notes of [[], [60], [60, 64], [60, 64, 67, 70]])
    assert.equal(detectStrum(sustain(notes), 16000), null);
  const stable = stableStrum(),
    a = [60, 64, 67];
  assert.deepEqual([a, null, a, a, a, a].map(stable), [
    null,
    null,
    null,
    null,
    a,
    null,
  ]);
});
import { guitar } from "./guitar-fixture.ts";
import { livePitches, livePositions, liveTracker } from "../src/strum.ts";
test("작은 한 줄과 약한 공명음, 단음·두 음 실시간 표시", () => {
  for (const pitches of [
    [48, 52, 55],
    [55, 60, 64],
    [60, 63, 67],
    [64, 67, 72],
  ]) {
    for (const quiet of [0, 1, 2])
      assert.deepEqual(
        detectStrum(guitar(pitches, 16000, quiet), 16000),
        pitches,
      );
    assert.deepEqual(
      detectStrum(guitar(pitches, 16000, -1, true), 16000),
      pitches,
    );
  }
  assert.deepEqual(livePitches(sustain([48]), 16000), [48]);
  assert.deepEqual(livePitches(sustain([48, 52]), 16000), [48, 52]);
  assert.deepEqual(livePositions([48, 52], 3, 0, 15).positions, [
    [2],
    [3, 7],
    [8, 12],
  ]);
  assert.deepEqual(livePositions([48, 52, 55], 3, 0, 15).positions, [
    [5],
    [7],
    [8],
  ]);
  const display = liveTracker();
  assert.deepEqual(display(sustain([48]), 16000), []);
  assert.deepEqual(display(sustain([48, 52]), 16000), [48]);
  assert.deepEqual(display(sustain([48, 52]), 16000), [48, 52]);
});

import { frequencyTracker } from "../src/strum.ts";
test("지속되는 세 음과 순간 잡음이 겹칠 때 약한 줄을 유지한다", () => {
  const update = frequencyTracker(), grade = stableStrum();
  const results = [];
  for (let i = 0; i < 16; i++) {
    const notes = [
      {midi:60, freq:262 + (i%2)*0.3, score:5},
      {midi:64, freq:330, score:2},
      {midi:67, freq:391.7, score:0.7},
      {midi:74+i%4, freq:587*2**((i%4)/12), score:4},
    ];
    if (i === 9 || i === 10) notes.splice(2,1);
    const heard = update(notes);
    if (i >= 5) assert.deepEqual(heard,[60,64,67]);
    const result = grade(heard);
    if (result) results.push(result);
  }
  assert.deepEqual(results,[[60,64,67]]);
  assert.deepEqual(update([]), []);
});
test("잔향 중 옥타브가 달라져도 뮤트 전에는 재채점하지 않는다", () => {
  const grade = stableStrum();
  const chord = [60,64,67], overtone = [60,67,76];
  const feed = (notes: number[]) => Array.from({length: 8}, () => grade(notes)).filter(Boolean);
  assert.deepEqual(feed(chord), [chord]);
  assert.deepEqual(feed(overtone), []);
  feed([]);
  assert.deepEqual(feed(chord), [chord]);
});
