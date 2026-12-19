import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pack,
  unpack,
  inputs,
  fresh,
  advance,
  defaults,
  checks,
  uds,
  decide,
  inject,
  valid,
} from "../src/engine.ts";
import { crc, protect, segments } from "../src/bench.ts";
import { simulate, budgets } from "../src/schedule.ts";
import { flows } from "../src/flows.ts";
import inventory from "../src/inventory.json" with { type: "json" };
import lessons from "../src/guides.json" with { type: "json" };
import refs from "../src/spec.json" with { type: "json" };
const manual = { ...inputs, road: false, mode: "On" };
test("complete indexed inventory and 21 flows", () => {
  assert.equal(inventory.length, 114);
  assert.equal(flows.length, 21);
  for (const [k] of inventory) {
    assert.equal(lessons[k].length, 5);
    assert.ok(refs[k]);
  }
});
test("J1850, H2F and CCITT-FALSE check vectors", () => {
  for (const [j, w] of [0x4b, 0xdf, 0x29b1].entries())
    assert.equal(crc([...Buffer.from("123456789")], j).value, w);
});
test("P01 layout, ID binding and segmentation", () => {
  const a = protect([1, 2, 3], 42, 1, false);
  assert.deepEqual(a.slice(1), [1, 1, 2, 3]);
  assert.notEqual(a[0], protect([1, 2, 3], 43, 1, false)[0]);
  assert.deepEqual(segments([1, 2, 3, 4, 5, 6, 7, 8]), [
    "10 08 01 02 03 04 05 06",
    "FC ‹ 30 00 00",
    "21 07 08",
  ]);
});
test("packing and hysteresis", () => {
  for (let n = 0; n < 16; n++) {
    const a = pack(true, n, 0x1234, "Auto");
    assert.deepEqual(a.slice(0, 4), [n * 16 + 1, 52, 18, 1]);
    assert.equal(unpack(a).lux, 4660);
    assert.equal(unpack(a, 1).request, false);
  }
  for (const x of [true, false])
    assert.equal(decide("Auto", 400, x, defaults), x);
});
test("timeouts, DTC aging and recovery", () => {
  const s = advance(fresh(), manual, defaults, 10);
  assert.ok(s.p.lamp);
  advance(s, { ...manual, fault: "Bus silence" }, defaults, 25);
  assert.ok(s.p.stale && !s.p.lamp);
  assert.equal(uds(s, "19 02 FF"), "59 02 09 C1 01 01 09");
  advance(s, manual, defaults, 12);
  assert.equal(uds(s, "19 02 FF"), "59 02 09 C1 01 01 08");
  assert.equal(uds(s, "14 FF FF FF"), "54");
  assert.equal(uds(s, "19 02 FF"), "59 02 09");
});
test("fault localization", () => {
  for (const [fault, idx] of [
    ["Route disabled", 0],
    ["Frozen counter", 2],
    ["Open circuit", 1],
  ]) {
    const s = advance(fresh(), { ...manual, fault }, defaults, 100);
    assert.ok(s.errors[idx].freeze);
  }
  const s = advance(
    fresh(),
    { ...manual, fault: "Wrong Rx bit" },
    defaults,
    100,
  );
  assert.ok(!s.p.rx && s.p.req && !s.p.stale);
});
test("test injection and nominal regression", () => {
  const s = advance(fresh(), manual, defaults, 4);
  inject(s, defaults, pack(false, 2, 32, "Off"), "None");
  advance(s, manual, defaults, 1);
  assert.equal(s.p.lamp, false);
  assert.ok(checks(defaults).every((x) => x[1]));
  assert.ok(checks({ ...defaults, period: 120 }).every((x) => x[1]));
  assert.ok(!valid({ ...defaults, dark: 800 }));
});
test("scheduling and overload", () => {
  assert.equal(simulate(budgets, true).missed.length, 0);
  assert.ok(simulate([2, 5, 6], true).missed.length);
});
