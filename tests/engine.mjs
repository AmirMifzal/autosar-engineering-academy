import { test } from "node:test";
import assert from "node:assert/strict";
import { trace } from "../src/foundations/engine.ts";
test("read, decide and write", () => {
  assert.deepEqual(
    trace(true).map((e) => e[0]),
    [4, 3, 2, 1, 0, 1, 2, 3, 4],
  );
  assert.equal(trace(false).at(-1)[1], "Headlights OFF");
});
test("missing mapping stops output", () =>
  assert.deepEqual(trace(true, true).at(-1), [2, "No output channel mapped"]));
