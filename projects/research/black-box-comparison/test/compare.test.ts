import { test } from "bun:test";
import assert from "node:assert/strict";
import { compare } from "../src/compare.ts";
// Acceptance tests intentionally fail until compare() is implemented.
test("identical functions: no observed difference and respects budget", () => {
  let calls = 0;
  const r = compare(
    (a, b) => {
      calls++;
      return a + b;
    },
    (a, b) => a + b,
    100,
  );
  assert.ok(r.tested > 0 && r.tested <= 100);
  assert.equal(calls, r.tested);
  assert.deepEqual(r.differences, []);
});
test("different functions: reports actual counterexamples", () => {
  const r = compare(
    (a, b) => a + b,
    (a, b) => a + b + 1,
    20,
  );
  assert.ok(r.differences.length > 0);
  for (const o of r.differences) {
    assert.equal(o.a, o.input[0] + o.input[1]);
    assert.equal(o.b, o.a + 1);
  }
});
test("inputs stay in range and are unique", () => {
  const seen = new Set<string>();
  compare(
    (a, b) => {
      assert.ok(
        Number.isInteger(a) &&
          Number.isInteger(b) &&
          Math.abs(a) <= 1e6 &&
          Math.abs(b) <= 1e6,
      );
      const key = `${a},${b}`;
      assert.ok(!seen.has(key));
      seen.add(key);
      return a + b;
    },
    (a, b) => a + b,
    100,
  );
  assert.ok(seen.size <= 100);
});
