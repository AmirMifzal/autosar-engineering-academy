import { create } from "zustand";
import {
  advance,
  defaults,
  fresh,
  inputs,
  valid,
  record,
  checks,
  inject,
  uds,
  type Config,
  type Input,
  type Sim,
} from "./engine.ts";
export const pages = [
  "Simulator",
  "Signal path",
  "CAN monitor",
  "OS scheduler",
  "Diagnostics",
  "Configuration",
  "Missions",
  "Knowledge check",
  "Foundations",
  "API reference",
  "Learning path",
  "Modules",
  "Process explorer",
  "Bench labs",
  "E2E integration",
  "Virtual vehicle",
  "Dashboard",
  "Dictionary",
  "3D network lab",
];
export type Mission = {
  title: string;
  topic: string;
  brief: string;
  hint: string;
  proof: string;
  points: number;
  page: number;
  i?: Partial<Input>;
  c?: Partial<Config>;
};
export const missions: Mission[] = [
  {
    title: "Into the tunnel",
    topic: "SWC · Hysteresis",
    brief:
      "Use Auto with the road profile off. Take the sensor below 300 lx, then return to 400 lx without losing the light.",
    hint: "Drag the slider to 150 lx. Once the lamps turn on, move it to 400 lx. The OFF threshold is 500 lx.",
    proof: "Auto retained the ON state in the hysteresis band.",
    points: 100,
    page: 0,
    i: { lux: 800 },
  },
  {
    title: "Follow the request",
    topic: "RTE · Communication",
    brief:
      "Inspect every stop along the command path from the sender runnable to the physical output.",
    hint: "Use Next hop to move between layers. Read the live values and the simplified calls.",
    proof: "All eight checkpoints inspected.",
    points: 100,
    page: 1,
    i: { mode: "On" },
  },
  {
    title: "A silent network",
    topic: "COM · Diagnostics",
    brief:
      "A driver requests light, but 0x321 is missing. Read the stored fault with UDS, restore communication and clear the event memory.",
    hint: "Send 19 02 FF after the event matures. Set Fault injection to None, wait for feedback, then send 14 FF FF FF.",
    proof: "Read, recovered and cleared the timeout.",
    points: 175,
    page: 4,
    i: { mode: "On", fault: "Bus silence" },
  },
  {
    title: "Bit alignment",
    topic: "CAN · Configuration",
    brief:
      "The sender requests ON but the FLM reads OFF. Inspect 0x321 in the decoder and correct the receiver mapping in Configuration.",
    hint: "Press Start and select a LightingCmd frame. Compare bit 0 of byte 0 with the configured start bit. Apply bit 0.",
    proof: "Captured a frame, repaired mapping and restored output.",
    points: 175,
    page: 2,
    i: { mode: "On" },
    c: { bit: 1 },
  },
  {
    title: "Missing current",
    topic: "DEM · Feedback",
    brief:
      "The output pin is high with no current. Inspect the failed event’s freeze frame, then remove the fault.",
    hint: "Open the output mismatch snapshot in Diagnostics. Set Fault injection to None and watch the feedback.",
    proof: "Examined the snapshot and restored lamp current.",
    points: 150,
    page: 4,
    i: { mode: "On", fault: "Open circuit" },
  },
  {
    title: "Timing margin",
    topic: "COM · Verification",
    brief:
      "Eliminate false deadlines with a slow Tx cycle. Keep the cycle at 120 ms and run all eight checks successfully.",
    hint: "Configure a timeout above 120 ms. The response test changes the input at 1000 ms, so the next Tx is at 1090 ms. Keep transport delay at 10 ms.",
    proof: "All checks passed with a 120 ms cycle.",
    points: 200,
    page: 5,
    i: { mode: "On" },
    c: { period: 120, timeout: 50 },
  },
  {
    title: "Meet every deadline",
    topic: "OS · Scheduling",
    brief:
      "Fix a scheduler overload without changing periods. Verify every job meets its deadline at 90% utilization or less.",
    hint: "Reduce the execution budgets. Try 1, 3 and 5 ms in top-to-bottom order, then verify.",
    proof: "Schedule meets deadlines and load target.",
    points: 150,
    page: 3,
  },
];
export function read<T>(k: string, d: T): T {
  try {
    return JSON.parse(localStorage.getItem("alab2." + k) ?? "null") ?? d;
  } catch {
    return d;
  }
}
export function save(k: string, v: unknown) {
  try {
    localStorage.setItem("alab2." + k, JSON.stringify(v));
  } catch {}
}
const initial = read("config", defaults);
const cfg = valid(initial) ? initial : defaults;
type Lab = {
  level: number;
  unit: number;
  mod: string;
  advanced: boolean;
  light: boolean;
  completed: string[];
  bookmarks: string[];
  track: (id: string, bookmark?: boolean) => void;
  page: number;
  run: boolean;
  canRunning: boolean;
  speed: number;
  i: Input;
  c: Config;
  s: Sim;
  rev: number;
  epoch: number;
  mission: number;
  done: number[];
  proof: string[];
  best: number;
  notice: string;
  modal: string;
  collapsed: boolean;
  nav: (n: number) => void;
  set: (a: Partial<Lab>) => void;
  input: (x: Partial<Input>) => void;
  step: (n: number) => void;
  reset: () => void;
  apply: (c: Config) => void;
  launch: (n: number) => void;
  mark: (p: string) => void;
  send: (q: string) => string;
  tx: (a: number[]) => void;
  score: (n: number) => void;
};
// CAN capture always requires an explicit start, even after a live lab.
export function playing(state: Lab) {
  return state.page === 2 ? state.canRunning : state.run;
}
export const useLab = create<Lab>((set, get) => ({
  level: read("level", 0),
  unit: 0,
  mod: "",
  advanced: read("advanced", false),
  light: read("academyDay", true),
  completed: read("completed", []),
  bookmarks: read("bookmarks", []),
  track(id, bookmark = false) {
    const key = bookmark ? "bookmarks" : "completed";
    const old = get()[key],
      v = old.includes(id) ? old.filter((x) => x !== id) : [...old, id];
    save(key, v);
    set({ [key]: v });
  },
  page:
    typeof location !== "undefined" && location.hash === "#network-3d"
      ? 18
      : 16,
  run: true,
  canRunning: false,
  speed: 1,
  i: inputs,
  c: cfg,
  s: fresh(),
  rev: 0,
  epoch: 0,
  mission: -1,
  done: read("done", []),
  proof: [],
  best: read("best", 0),
  notice: "",
  modal: "",
  collapsed: false,
  nav(page) {
    set({ page, modal: "", canRunning: false });
    window.scrollTo(0, 0);
  },
  set,
  input(x) {
    const { s, i, c, rev, run } = get();
    const next = { ...i, ...x };
    if (x.fault !== undefined) record(s, "Bench", "Fault → " + x.fault);
    if (!run) advance(s, next, c, 1);
    set({ i: next, rev: rev + 1 });
    get().mark("input");
  },
  step(n) {
    const { s, i, c, rev, mission } = get();
    advance(s, i, c, n);
    set({ rev: rev + 1 });
    if (mission >= 0) get().mark("tick");
  },
  reset() {
    const { epoch, mission } = get();
    if (mission >= 0) {
      get().launch(mission);
      return;
    }
    set({
      s: fresh(),
      i: inputs,
      run: true,
      canRunning: false,
      speed: 1,
      epoch: epoch + 1,
      notice: "Simulation reset · configuration retained",
    });
  },
  apply(c) {
    if (!valid(c)) return;
    const { mission, epoch } = get();
    if (mission < 0) save("config", c);
    set({
      c,
      s: fresh(),
      epoch: epoch + 1,
      run: true,
      canRunning: false,
      notice: "Configuration applied · ECU clock restarted",
    });
  },
  launch(n) {
    const m = missions[n],
      c = { ...defaults, ...m?.c },
      i = { ...inputs, road: false, ...m?.i };
    const pref = read("config", defaults),
      old = valid(pref) ? pref : defaults;
    set({
      mission: n,
      c: m ? c : old,
      i: m ? i : inputs,
      proof: [],
      run: true,
      canRunning: false,
      speed: 1,
      s: m && m.page !== 2 ? advance(fresh(), i, c, 100) : fresh(),
      epoch: get().epoch + 1,
      notice: "",
    });
    get().nav(m?.page ?? 0);
  },
  mark(p) {
    const { mission: n, done, proof, i, s, c } = get();
    if (n < 0 || proof.includes("solved")) return;
    const flags = proof.includes(p) ? proof : [...proof, p];
    const has = (x: string) => flags.includes(x);
    const ok = [
      i.mode === "Auto" &&
        !i.road &&
        s.p.lux === 400 &&
        s.p.lamp &&
        s.p.req &&
        has("dark"),
      Array.from({ length: 8 }, (_, j) => has("hop" + j)).every(Boolean),
      has("read") && p === "cleared" && s.p.lamp && i.fault === "None",
      has("decoded") && c.bit === 0 && s.p.lamp,
      has("snapshot") && i.fault === "None" && s.p.lamp,
      p === "verified" && c.period === 120 && checks(c).every((v) => v[1]),
      p === "scheduled",
    ][n];
    if (
      n === 0 &&
      i.mode === "Auto" &&
      !i.road &&
      s.p.lux < 300 &&
      s.p.lamp &&
      !has("dark")
    ) {
      set({ proof: [...flags, "dark"] });
      return;
    }
    if (ok) {
      const completed = Array.from(new Set([...done, n]));
      save("done", completed);
      set({
        done: completed,
        proof: [...flags, "solved"],
        notice: "Mission complete · " + missions[n].title,
      });
    } else if (flags !== proof) set({ proof: flags });
  },
  send(q) {
    const { s, rev } = get(),
      res = uds(s, q);
    set({ rev: rev + 1 });
    if (res.includes("C1 01 01")) get().mark("read");
    if (res === "54") get().mark("cleared");
    return res;
  },
  tx(data) {
    const { s, c, rev, i } = get();
    inject(s, c, data, i.fault);
    set({ rev: rev + 1, notice: "Test frame transmitted · 0x321" });
  },
  score(n) {
    const best = Math.max(get().best, n);
    save("best", best);
    set({ best });
  },
}));
export function download(name: string, data: string) {
  const url = URL.createObjectURL(
    new Blob([data], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function csv(name: string, rows: (string | number | boolean)[][]) {
  download(
    name + ".csv",
    rows
      .map((r) =>
        r.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n"),
  );
}
