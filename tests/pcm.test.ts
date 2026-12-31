import test from "node:test";
import assert from "node:assert/strict";
import { guitarFrames } from "../src/pcm.ts";
import { detectPitch, pluckDetector } from "../src/pitch.ts";

test("직접 입력에서 강한 첫 탄현, 무음, 약한 두 번째와 세 번째 탄현을 순서대로 처리", () => {
  for (const rate of [16000, 44100, 48000, 96000]) {
    const consume = guitarFrames(rate);
    const stable = pluckDetector();
    const heard: number[] = [];
    const levels: number[] = [];
    const pcm = new Float32Array(rate * 3);
    for (const [j, note] of [48, 52, 55].entries()) {
      for (let i = 0; i < rate * 0.47; i++) {
        const x = (2 * Math.PI * 440 * 2 ** ((note - 69) / 12) * i) / rate;
        pcm[j * rate + i] =
          (j === 0 ? 0.08 : 0.0018) *
          Math.exp((-i / rate) * 3) *
          (Math.sin(x) + 0.45 * Math.sin(2 * x));
      }
    }
    for (let i = 0; i < pcm.length; i += 777) {
      consume(pcm.subarray(i, i + 777), (samples, hz, level) => {
        levels.push(level);
        const note = stable(samples, hz, detectPitch(samples, hz));
        if (note !== null) heard.push(note);
      });
    }
    assert.deepEqual(heard, [48, 52, 55]);
    assert.ok(
      levels.includes(0) && levels.some((v) => v > 0.0005 && v < 0.002),
    );
  }
});

test("한 번의 탄현에서 배음만 남아도 중복으로 입력하지 않고 새 탄현은 허용", () => {
  for (const rate of [44100, 48000, 96000]) {
    const filter = pluckDetector();
    const heard: number[] = [];
    const pitches = new Set<number | null>();
    const consume = guitarFrames(rate);
    const data = Float32Array.from({ length: 2 * rate }, (_, i) => {
      const t = i / rate;
      const x = 2 * Math.PI * 130.81 * t;
      if (t < 1)
        return (
          0.1 *
          (Math.exp(-14 * t) * Math.sin(x) +
            0.35 * Math.exp(-2 * t) * Math.sin(2 * x))
        );
      return 0.1 * Math.exp(-4 * (t - 1)) * Math.sin(2 * Math.PI * 164.81 * t);
    });
    consume(data, (frame, hz) => {
      const p = detectPitch(frame, hz);
      pitches.add(p);
      const note = filter(frame, hz, p);
      if (note !== null) heard.push(note);
    });
    assert.ok(pitches.has(60));
    assert.deepEqual(heard, [48, 52]);
  }
});
test("일시적인 음높이 검출 실패나 한 프레임 음량 감소는 새 탄현이 아니다", () => {
  const detect = pluckDetector();
  const heard = [];
  for (let i = 0; i < 35; i++) {
    const note = detect(
      new Float32Array(1024).fill(i === 12 ? 0 : 0.03),
      16000,
      i > 5 && i < 14 ? null : 55,
    );
    if (note !== null) heard.push(note);
  }
  assert.deepEqual(heard, [55]);
});
