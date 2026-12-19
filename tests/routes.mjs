import assert from "node:assert/strict";
import test from "node:test";
import {
  edges,
  ecus,
  trace,
  scenarios,
  messages,
  route,
} from "../src/network/Scenarios.ts";
test("Network configuration links every sample to its ECU and every receiver to the sender", () => {
  for (const node of ecus) {
    const m = messages[node.sample];
    assert.ok(m.from === node.id || m.to.includes(node.id));
  }
  for (const [key, m] of Object.entries(messages)) {
    assert.match(m.payload, /^[\dA-F]{2}( [\dA-F]{2})*$/);
    assert.ok(trace([key]).every((s) => s.detail));
    for (const dest of m.to) {
      let current = m.from;
      for (const { index, reverse } of route(m.bus, current, dest)) {
        const edge = edges[index];
        assert.equal(edge.bus, m.bus);
        assert.equal(current, reverse ? edge.b : edge.a);
        current = reverse ? edge.a : edge.b;
      }
      assert.equal(current, dest);
    }
  }
});
test("Three lessons deliver their outputs and the speed gateway preserves the full I-PDU", () => {
  const [brake, steer, gateway] = scenarios.map((s) => trace(s.frames));
  assert.equal(brake.at(-1).focus, "lamp");
  assert.ok(messages[brake[0].frame].to.includes("cluster"));
  assert.deepEqual(messages[steer[0].frame].to, ["esc", "cluster"]);
  const j = gateway.findIndex((s) => s.phase === "Route");
  assert.deepEqual(
    gateway.slice(j - 2, j + 3).map((s) => s.layer),
    ["CanDrv", "CanIf", "PduR", "SoAd", "TcpIp"],
  );
  assert.equal(
    messages[gateway[j - 1].frame].payload,
    messages[gateway[j + 1].frame].payload,
  );
  assert.equal(gateway.at(-1).focus, "screen");
});
