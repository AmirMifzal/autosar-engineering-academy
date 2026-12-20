import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  capture,
  verify,
  faults,
  arxml,
} from "../src/foundations/model.ts";
test("Headlight timing and state at both edges", () => {
  const on = capture(defaults, true);
  assert.deepEqual(
    on.map((s) => s.time),
    [0, 11, 12, 13, 20, 21, 22, 23, 25],
  );
  assert.deepEqual(
    on.map((s) => s.layer),
    [4, 3, 2, 1, 0, 1, 2, 3, 4],
  );
  assert.equal(on[6].signals.pin, false);
  assert.equal(on[7].signals.pin, true);
  assert.equal(on[7].signals.lamp, false);
  assert.equal(on[8].result, "2.4 A");
  const off = capture(defaults, false, on.at(-1).signals);
  assert.equal(off[7].signals.lamp, true);
  assert.equal(off[8].result, "0.0 A");
  assert.ok(verify(defaults).every((t) => t.pass));
});
test("All injected faults fail the check and can be repaired", () => {
  for (const { name, patch } of faults) {
    const c = { ...defaults, ...patch };
    assert.ok(
      verify(c).some((t) => !t.pass),
      name,
    );
    assert.equal(capture(c, true).at(-1).signals.lamp, false, name);
    assert.ok(verify({ ...defaults, bounce: c.bounce }).every((t) => t.pass));
  }
  assert.equal(capture({ ...defaults, output: 0 }, true).length, 7);
  assert.equal(
    capture({ ...defaults, open: true }, true).at(-1).signals.pin,
    true,
  );
  assert.equal(capture({ ...defaults, bounce: true }, true)[1].time, 22);
  assert.equal(verify({ ...defaults, period: 50 }).at(-1).pass, false);
  assert.match(arxml({ ...defaults, period: 50 })[4].xml, /0.050/);
});
