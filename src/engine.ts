// One deterministic sample per 10 ms. No wall clock, UI or device access.
export const modes = ["Off", "Auto", "On"] as const;
export const faults = [
  "None",
  "Bus silence",
  "Route disabled",
  "Wrong Rx bit",
  "Open circuit",
  "Frozen counter",
] as const;
export type Fault = (typeof faults)[number];
export type Mode = (typeof modes)[number];
export type Input = { mode: Mode; lux: number; road: boolean; fault: Fault };
export const inputs: Input = {
  mode: "Auto",
  lux: 140,
  road: true,
  fault: "None",
};
export const defaults = {
  dark: 300,
  bright: 500,
  period: 50,
  timeout: 150,
  delay: 10,
  bit: 0,
  debounce: 3,
};
export type Config = typeof defaults;
export const fields: Record<
  keyof Config,
  [string, number, number, number, string, string]
> = {
  dark: [
    "Switch on below",
    10,
    900,
    10,
    "lx",
    "Lower threshold for Auto. Inside the band, retain the last decision.",
  ],
  bright: [
    "Switch off above",
    20,
    1000,
    10,
    "lx",
    "Upper threshold. Use a gap to suppress toggling near dusk.",
  ],
  period: [
    "Tx cycle",
    20,
    250,
    10,
    "ms",
    "COM sends LightingCmd periodically on the BCM.",
  ],
  timeout: [
    "Rx timeout",
    20,
    500,
    10,
    "ms",
    "Maximum allowed age at the FLM. Expiry substitutes OFF.",
  ],
  delay: [
    "Transport delay",
    10,
    200,
    10,
    "ms",
    "Fixed lab delay between Tx and the receive indication.",
  ],
  bit: [
    "Rx start bit",
    0,
    1,
    1,
    "",
    "Bit 0 is the sender contract. Bit 1 is reserved and zero.",
  ],
  debounce: [
    "Failed samples",
    1,
    10,
    1,
    "ticks",
    "Consecutive 10 ms fault samples needed to store a diagnostic event.",
  ],
};
export const keys = Object.keys(fields) as (keyof Config)[];
export function valid(c: Config) {
  return (
    !!c &&
    keys.every((k) => {
      const [, min, max, step] = fields[k];
      return (
        Number.isInteger(c[k]) &&
        c[k] >= min &&
        c[k] <= max &&
        c[k] % step === 0
      );
    }) &&
    c.dark < c.bright
  );
}
export const dtcs = [
  {
    code: "C10101",
    name: "Command timeout",
    why: "COM has no fresh command. Compare Tx cadence, routing and the FLM deadline.",
  },
  {
    code: "910201",
    name: "Lamp output mismatch",
    why: "The output is commanded high but current feedback is zero. Inspect the lamp circuit.",
  },
  {
    code: "C10301",
    name: "Repeated sequence",
    why: "The application monitor saw identical consecutive counters. Check byte 0, bits 4–7.",
  },
];
export type Point = {
  t: number;
  lux: number;
  req: boolean;
  rx: boolean;
  pin: boolean;
  lamp: boolean;
  stale: boolean;
  age: number;
  mode: Mode;
  seq: number;
};
export type Frame = { t: number; id: number; bytes: number[]; note: string };
export type Event = { t: number; source: string; msg: string };
export type Dtc = { count: number; active: boolean; freeze: Point | null };
export type Sim = {
  p: Point;
  history: Point[];
  frames: Frame[];
  events: Event[];
  queue: Frame[];
  errors: Dtc[];
  tx: number;
  lastRx: number;
  prev: number;
  repeated: boolean;
  started: number;
  rxCount: number;
};
export const hex = (n: number, width = 2) =>
  n.toString(16).toUpperCase().padStart(width, "0");
export const bytes = (a: number[]) => a.map((n) => hex(n)).join(" ");
export const state = (v: boolean) => (v ? "ON" : "OFF");
export const time = (t: number) => (t / 1000).toFixed(3);
export const pack = (req: boolean, seq: number, lux: number, mode: Mode) => [
  (seq << 4) | Number(req),
  lux & 255,
  lux >> 8,
  modes.indexOf(mode),
  0,
  0,
  0,
  0,
];
export const unpack = (a: number[], bit = 0) => ({
  request: Boolean(a[0] & (1 << bit)),
  counter: a[0] >> 4,
  lux: a[1] + 256 * a[2],
  mode: modes[a[3]] ?? "Invalid",
});
export function decide(mode: Mode, lux: number, last: boolean, c: Config) {
  return mode === "Auto"
    ? lux < c.dark || (last && lux <= c.bright)
    : mode === "On";
}
export function clean(): Dtc[] {
  return dtcs.map(() => ({ count: 0, active: false, freeze: null }));
}
export function fresh(): Sim {
  return {
    p: {
      t: 0,
      lux: 0,
      req: false,
      rx: false,
      pin: false,
      lamp: false,
      stale: false,
      age: 0,
      mode: "Off",
      seq: 0,
    },
    history: [],
    frames: [],
    events: [],
    queue: [],
    errors: clean(),
    tx: 0,
    lastRx: -1,
    prev: -1,
    repeated: false,
    started: 0,
    rxCount: 0,
  };
}
export function record(s: Sim, source: string, msg: string) {
  s.events.unshift({ t: s.p.t, source, msg });
  s.events.length = Math.min(240, s.events.length);
}
function frame(s: Sim, f: Frame) {
  s.frames.unshift(f);
  s.frames.length = Math.min(600, s.frames.length);
}
export function inject(s: Sim, c: Config, data: number[], fault: Fault) {
  const f = { t: s.p.t, id: 0x321, bytes: [...data], note: "Test" };
  frame(s, f);
  if (fault !== "Route disabled") s.queue.push({ ...f, t: s.p.t + c.delay });
  record(s, "Tester", "Injected 0x321 · " + bytes(data));
}
export function daylight(t: number) {
  const phase = t % 8000;
  return Math.round(
    475 +
      345 * Math.cos((phase * Math.PI) / 4000) +
      45 * Math.sin((phase * Math.PI) / 900) +
      16 * Math.sin((phase * Math.PI) / 270),
  );
}
export function tick(s: Sim, i: Input, c: Config) {
  const old = s.p,
    t = old.t + 10,
    lux = i.road ? daylight(t) : i.lux;
  const p = {
    ...old,
    t,
    lux,
    mode: i.mode,
    req: decide(i.mode, lux, old.req, c),
  };
  s.p = p;
  if (p.req !== old.req || p.mode !== old.mode)
    record(
      s,
      "BCM",
      "LightControl · " + i.mode + " · " + lux + " lx → " + state(p.req),
    );
  if ((t - 10) % c.period === 0) {
    if (i.fault === "Bus silence") {
      if (!s.events.length || s.events[0].source !== "CanIf")
        record(s, "CanIf", "LightingCmd Tx suppressed");
    } else {
      const f = {
        t,
        id: 0x321,
        bytes: pack(p.req, s.tx, lux, i.mode),
        note: i.fault === "Route disabled" ? "Unrouted" : "BCM → FLM",
      };
      frame(s, f);
      if (i.fault !== "Frozen counter") s.tx = (s.tx + 1) % 16;
      if (i.fault !== "Route disabled") s.queue.push({ ...f, t: t + c.delay });
      else if (!s.events.length || s.events[0].source !== "PduR")
        record(s, "PduR", "Rx route disabled for LightingCmd");
    }
  }
  while (s.queue.length && s.queue[0].t <= t) {
    const msg = s.queue.shift()!;
    const v = unpack(msg.bytes, i.fault === "Wrong Rx bit" ? 1 : c.bit);
    p.rx = v.request;
    p.seq = v.counter;
    s.repeated = s.prev === p.seq;
    s.prev = p.seq;
    s.lastRx = t;
    s.rxCount++;
    if (p.rx !== old.rx || old.stale || s.rxCount === 1 || msg.note === "Test")
      record(s, "COM", "Rx indication · LowBeamReq = " + Number(p.rx));
  }
  p.age = t - (s.lastRx < 0 ? s.started : s.lastRx);
  p.stale = p.age >= c.timeout;
  if (p.stale !== old.stale)
    record(
      s,
      "COM",
      p.stale ? "Deadline expired → substitute OFF" : "Reception restored",
    );
  p.pin = p.rx && !p.stale;
  p.lamp = p.pin && i.fault !== "Open circuit";
  if (old.pin !== p.pin) record(s, "DIO", "Lamp_EN = " + Number(p.pin));
  if (old.lamp !== p.lamp)
    record(s, "FLM", "Current feedback · " + (p.lamp ? "2.4 A" : "0 A"));
  const flags = [p.stale, p.pin !== p.lamp, s.repeated && !p.stale];
  s.errors.forEach((d, n) => {
    d.count = flags[n] ? Math.min(c.debounce, d.count + 1) : 0;
    const active = d.count >= c.debounce;
    if (d.active !== active)
      record(s, "DEM", dtcs[n].code + (active ? " failed" : " passed"));
    d.active = active;
    if (active && !d.freeze) d.freeze = { ...p };
  });
  if (t % 100 === 0)
    frame(s, {
      t,
      id: 0x322,
      bytes: [+p.lamp + 2 * Number(p.stale), p.lamp ? 24 : 0, 0, 0, 0, 0, 0, 0],
      note: "FLM → BCM",
    });
  s.history.push(p);
  if (s.history.length > 1600) s.history.shift();
  return p;
}
export function advance(s: Sim, i: Input, c: Config, n: number) {
  for (let j = 0; j < n; j++) tick(s, i, c);
  return s;
}
export function uds(s: Sim, query: string) {
  const q = query.toUpperCase().trim().replace(/\s+/g, "");
  if (!/^([A-F\d]{2})+$/.test(q)) return "Enter complete hexadecimal bytes";
  const service = q.slice(0, 2),
    reject = (code: string) => "7F " + service + " " + code;
  if (service === "19") {
    if (q.length < 4) return reject("13");
    if (q.slice(2, 4) !== "02") return reject("12");
    if (q.length !== 6) return reject("13");
    const mask = parseInt(q.slice(4), 16);
    return [
      "59 02 09",
      ...s.errors.flatMap((d, n) =>
        d.freeze && (d.active ? 9 : 8) & mask
          ? [
              dtcs[n].code.match(/../g)!.join(" ") +
                " " +
                (d.active ? "09" : "08"),
            ]
          : [],
      ),
    ].join(" ");
  }
  if (service === "14") {
    if (q.length !== 8) return reject("13");
    if (q !== "14FFFFFF") return reject("31");
    s.errors = clean();
    record(s, "DCM", "Cleared event memory");
    return "54";
  }
  if (service === "22") {
    if (q.length !== 6) return reject("13");
    if (q === "22F100")
      return "62 F1 00 " + hex(+s.p.lamp) + " " + hex(s.p.lamp ? 24 : 0);
    if (q === "22F101")
      return "62 F1 01 " + hex((s.p.age >> 8) & 255) + " " + hex(s.p.age & 255);
    return reject("31");
  }
  return reject("11");
}
export function checks(c: Config) {
  const run = (x: Partial<Input>, count = 100) =>
    advance(fresh(), { ...inputs, road: false, ...x }, c, count);
  const low = run({ mode: "On" }),
    high = run({ mode: "Off" }),
    dark = run({ lux: 150 }),
    bright = run({ lux: 750 });
  const broken = run({ mode: "On", fault: "Open circuit" });
  const timeout = advance(
    run({ mode: "On" }),
    { ...inputs, mode: "On", fault: "Bus silence" },
    c,
    100,
  );
  const transition = run({ mode: "Off" });
  advance(transition, { ...inputs, mode: "On" }, c, 50);
  const latency = transition.history.find((x) => x.lamp)?.t;
  return [
    ["Manual ON", low.p.lamp, "Lamp feedback high after 1 s"],
    ["Manual OFF", !high.p.lamp, "Lamp feedback low after 1 s"],
    ["Tunnel entry", dark.p.lamp, "Auto lights at 150 lx"],
    ["Daylight", !bright.p.lamp, "Auto stays off at 750 lx"],
    ["Healthy network", !low.errors[0].freeze, "No timeout event during 1 s"],
    [
      "Response budget",
      !!latency && latency - 1000 <= 100,
      "ON within 100 ms · observed " +
        (latency ? latency - 1000 + " ms" : "no response"),
    ],
    [
      "Lost command",
      timeout.errors[0].active && !timeout.p.lamp,
      "Timeout and substitute OFF after 1 s silence",
    ],
    ["Open load", broken.errors[1].active, "Output mismatch stored within 1 s"],
  ] as [string, boolean, string][];
}
export const dbc = `VERSION "Lighting lab 1.0"
NS_ :
BS_:
BU_: BCM FLM
BO_ 801 LightingCmd: 8 BCM
 SG_ LowBeamReq : 0|1@1+ (1,0) [0|1] "" FLM
 SG_ Counter : 4|4@1+ (1,0) [0|15] "" FLM
 SG_ AmbientLight : 8|16@1+ (1,0) [0|1000] "lx" FLM
 SG_ Mode : 24|8@1+ (1,0) [0|2] "" FLM
BO_ 802 LightingStatus: 8 FLM
 SG_ LampOn : 0|1@1+ (1,0) [0|1] "" BCM
 SG_ Stale : 1|1@1+ (1,0) [0|1] "" BCM
 SG_ Current : 8|8@1+ (0.1,0) [0|25.5] "A" BCM
VAL_ 801 Mode 0 "Off" 1 "Auto" 2 "On" ;
`;
