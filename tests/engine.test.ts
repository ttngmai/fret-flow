import test from "node:test";
import assert from "node:assert/strict";
import {
  all,
  id,
  forms,
  tuning,
  intervals,
  matches,
  pairs,
} from "../src/engine.ts";
import { draw, repository } from "../src/practice.ts";
const c = { r: 0, q: 0, s: 0, i: 0 };
test("C Major 세 전위와 대체 정답", () => {
  assert.deepEqual(
    forms(c)[0].map((t) => t.fret),
    [3, 5, 5],
  );
  assert.deepEqual(
    forms({ ...c, i: 1 })[0].map((t) => t.fret),
    [8, 8, 9],
  );
  const a = forms({ ...c, i: 2 });
  assert.ok(matches(a, [0, 1, 0]) && matches(a, [12, 13, 12]));
  assert.ok(!matches(a, [0, 1, 12]));
  assert.ok(!matches(forms({ ...c, i: 2 }, 1, 15), [0, 1, 0]));
  assert.equal(forms(c, 0, 0).length, 0);
});
test("864개 조건을 프렛 전수 탐색과 대조", () => {
  assert.equal(new Set(all.map(id)).size, 864);
  for (const k of all) {
    const a = forms(k);
    assert.ok(a.length > 0);
    const expected = new Set<string>();
    for (let x = 0; x <= 15; x++)
      for (let y = 0; y <= 15; y++)
        for (let z = 0; z <= 15; z++) {
          const frets = [x, y, z];
          const p = frets
            .map((f, j) => f + tuning[k.s + j])
            .sort((x, y) => x - y);
          if (
            p[2] - p[0] < 12 &&
            p.every((v, j) => (v - k.r) % 12 === intervals[k.q][(k.i + j) % 3])
          )
            expected.add(frets.join());
        }
    assert.deepEqual(
      new Set(a.map((f) => f.map((t) => t.fret).join())),
      expected,
    );
    for (const f of a) {
      assert.equal(
        f.find((t) => t.bass)?.pitch,
        Math.min(...f.map((t) => t.pitch)),
      );
      assert.equal(f.find((t) => t.role === 0)?.degree, "R");
      if (k.q >= 4)
        assert.equal(
          f.find((t) => t.role === 1)?.degree,
          k.q === 4 ? "2" : "4",
        );
    }
  }
});
test("가까운 Minor 폼과 베이스 변화", () => {
  const major = forms({ ...c, i: 1 }),
    minor = forms({ ...c, i: 1, q: 1 });
  const { x, y, d } = pairs(major, minor)[0];
  assert.equal(d, 1);
  assert.equal(x.find((t) => t.bass)?.name, "E");
  assert.equal(y.find((t) => t.bass)?.name, "E♭");
});
test("저장소 재연결 및 가중치, 직전 문제 제외", () => {
  const b = { ...c, r: 1 };
  let value = "";
  const storage = {
    getItem: () => value,
    setItem: (_: string, v: string) => {
      value = v;
    },
  };
  const rows = [{ ...c, grade: 0, seconds: 18, time: 1, lo: 0, hi: 15 }];
  repository(storage).save(rows);
  assert.deepEqual(repository(storage).load(), rows);
  assert.equal(
    draw([c, b], [], undefined, () => 0.6),
    b,
  );
  assert.equal(
    draw([c, b], rows, undefined, () => 0.6),
    c,
  );
  assert.equal(
    draw([c, b], rows, c, () => 0),
    b,
  );
  assert.equal(draw([c], rows, c), undefined);
});
test("입력과 가장 가까운 대체 폼, 미입력 프렛 제외", async () => {
  const { closestAnswer } = await import("../src/engine.ts");
  const answers = forms({ ...c, i: 2 });
  assert.equal(closestAnswer(answers, [11, 13, 12]), 1);
  assert.equal(closestAnswer(answers, [-1, 13, -1]), 1);
  assert.equal(closestAnswer(answers, [0, 1, 2]), 0);
  assert.equal(closestAnswer(answers, [-1, -1, -1]), 0);
});
