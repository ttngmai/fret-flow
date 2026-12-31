import test from "node:test";
import assert from "node:assert/strict";
import { questionPool, unrestricted, draw } from "../src/practice.ts";
import { id, forms } from "../src/engine.ts";
test("네 조건의 복수 선택 교집합과 유효한 프렛 범위", () => {
  assert.equal(questionPool(unrestricted, 0, 15).length, 864);
  const example = { ...unrestricted, q: [0, 1], s: [0, 1] };
  const pool = questionPool(example, 0, 15);
  assert.equal(pool.length, 144);
  assert.ok(pool.every((k) => k.q < 2 && k.s < 2));
  const chosen = { ...example, r: [0, 7], i: [0, 2] };
  const exact = questionPool(chosen, 0, 15);
  assert.equal(new Set(exact.map(id)).size, 16);
  assert.ok(
    exact.every(
      (k) =>
        chosen.r.includes(k.r) && chosen.i.includes(k.i) && k.s < 2 && k.q < 2,
    ),
  );
  const narrow = questionPool(chosen, 0, 3);
  assert.deepEqual(
    narrow,
    exact.filter((k) => forms(k, 0, 3).length),
  );
  assert.deepEqual(questionPool(chosen, 0, 0), [{ r: 7, q: 0, s: 1, i: 2 }]);
  assert.equal(questionPool({ ...chosen, r: [0] }, 0, 0).length, 0);
  const last = exact[0];
  for (let i = 0; i < 100; i++) {
    const next = draw(exact, [], last, () => i / 100)!;
    assert.ok(exact.includes(next) && id(next) !== id(last));
  }
});
