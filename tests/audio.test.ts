import { test } from "node:test";
import assert from "node:assert/strict";
import { detectPitch, stableNotes } from "../src/pitch.ts";
import { summary, stats } from "../src/practice.ts";
test("표준 튜닝 0~24프렛 단음과 배음, 약간의 튜닝 오차", () => {
  for (const rate of [44100, 48000, 96000]) {
    for (let midi = 40; midi <= 88; midi++) {
      const freq = 440 * 2 ** ((midi - 69 + 0.13) / 12);
      const frame = Float32Array.from(
        { length: rate > 48000 ? 4096 : 2048 },
        (_, j) => {
          const x = (2 * Math.PI * freq * j) / rate;
          return (
            0.1 *
            Math.exp((-j / rate) * 3) *
            (Math.sin(x) + 0.8 * Math.sin(2 * x) + 0.28 * Math.sin(3 * x))
          );
        },
      );
      assert.equal(detectPitch(frame, rate), midi);
    }
  }
  assert.equal(detectPitch(new Float32Array(2048), 48000), null);
});
test("지속음 중복 및 순간 잡음 제외", () => {
  const filter = stableNotes();
  assert.deepEqual(
    [55, 55, 55, 55, 56, 55, 55, 55, 60, 60, 60]
      .map(filter)
      .filter((n) => n !== null),
    [55, 60],
  );
});
test("이전 기록 통합, 정답 보기와 오답 제외 평균", () => {
  const a = {
    r: 0,
    i: 0,
    s: 0,
    q: 0,
    lo: 0,
    hi: 15,
    time: 0,
    seconds: 4,
    grade: 0,
  };
  const rows = [
    a,
    { ...a, grade: 1, seconds: 7 },
    { ...a, grade: 2 },
    { ...a, correct: false },
    { ...a, revealed: true },
  ];
  assert.deepEqual(summary(rows), { hits: 2, misses: 3, average: 5.5 });
  assert.equal(stats(rows)[0].hard, 3);
  assert.equal(summary([]).average, null);
});
test("작은 탄현 소리와 무작위 저레벨 잡음을 구분", () => {
  let seed = 7;
  function noise() {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647 - 0.5) * 0.0008;
  }
  for (const midi of [40, 48, 52, 55, 60, 64, 67]) {
    const freq = 440 * 2 ** ((midi - 69) / 12);
    const frame = Float32Array.from(
      { length: 4096 },
      (_, j) => 0.001 * Math.sin((2 * Math.PI * freq * j) / 48000) + noise(),
    );
    assert.equal(detectPitch(frame, 48000), midi);
  }
  assert.equal(
    detectPitch(
      Float32Array.from({ length: 4096 }, () => noise() * 4),
      48000,
    ),
    null,
  );
});
