import data from "./network.json" with { type: "json" };
export const { ecus, scenarios, edges, layers } = data;
export const messages: Record<string, typeof data.messages.brake> =
  data.messages;
export const nodes = Object.fromEntries(ecus.map((n) => [n.id, n]));
export type Bus = keyof typeof layers;
export type Filter = Bus | "All";
export const buses = Object.keys(layers) as Bus[];
export const connections = (id: string) =>
  buses.filter((bus) =>
    edges.some((e) => e.bus === bus && (e.a === id || e.b === id)),
  );
export const labels = (ids: string[]) =>
  ids.map((id) => nodes[id].tag).join(" + ");
export const colors: Record<Bus, string> = {
  CAN: "#00873e",
  LIN: "#ffb748",
  Ethernet: "#45cfff",
};
export type Stage = {
  phase: "Tx" | "Rx" | "Bus" | "Route";
  layer: string;
  detail: string;
  frame: string;
  focus: string;
  duration: number;
};
const moduleHelp: Record<string, string[]> = data.modules;
export function trace(frames: string[]) {
  const steps: Stage[] = [];
  frames.forEach((frame, index) => {
    const m = messages[frame],
      stack = layers[m.bus as Bus];
    const forwarding = m.from === "gw" && index > 0;
    const incoming = m.to.includes("gw") && index < frames.length - 1;
    // This gateway forwards the complete I-PDU, so the route ends and restarts at PduR.
    const cut = stack.indexOf("PduR") + 1;
    const tx = forwarding ? stack.slice(cut) : stack;
    const rx = (incoming ? stack.slice(cut) : stack.slice()).reverse();
    for (const layer of tx)
      steps.push({
        phase: "Tx",
        layer,
        frame,
        focus: m.from,
        detail: moduleHelp[layer][0],
        duration: 850,
      });
    steps.push({
      phase: "Bus",
      layer: m.bus,
      frame,
      focus: m.from,
      detail:
        m.bus === "CAN"
          ? "One broadcast frame. Each configured receiver accepts its copy."
          : m.bus === "LIN"
            ? "The BCM schedules this frame and publishes its response."
            : "The Ethernet link carries a UDP datagram to the receiving ECU.",
      duration: 3300,
    });
    for (const layer of rx)
      steps.push({
        phase: "Rx",
        layer,
        frame,
        focus: m.to[0],
        detail: layer === "SWC" ? m.result : moduleHelp[layer][1],
        duration: layer === "SWC" ? 1800 : 850,
      });
    if (incoming)
      steps.push({
        phase: "Route",
        layer: "PduR",
        frame,
        focus: "gw",
        detail:
          "Route the unchanged I-PDU to SoAd. This route bypasses COM and the application at the gateway.",
        duration: 2400,
      });
  });
  return steps;
}
// Find an ordered sequence of physical cable sections, including reverse traversal.
export function route(bus: string, source: string, target: string) {
  type Hop = { index: number; reverse: boolean };
  const queue: { id: string; path: Hop[] }[] = [{ id: source, path: [] }];
  const visited = new Set([source]);
  while (queue.length) {
    const { id, path } = queue.shift()!;
    if (id === target) return path;
    edges.forEach((e, index) => {
      if (e.bus !== bus || (id !== e.a && id !== e.b)) return;
      const reverse = id === e.b,
        next = reverse ? e.a : e.b;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push({ id: next, path: [...path, { index, reverse }] });
      }
    });
  }
  throw new Error("Missing harness route " + source + " → " + target);
}
