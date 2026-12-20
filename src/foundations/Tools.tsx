import { useState } from "react";
import {
  Check,
  Circle,
  Cpu,
  FileCode2,
  Gauge,
  Settings2,
  TriangleAlert,
  Waypoints,
} from "lucide-react";
import {
  arxml,
  capture,
  channel,
  contact,
  defaults,
  faults,
  level,
  power,
  verify,
  type Config,
  type Signals,
} from "./model";
import type { Bench } from "./useBench";
import { layers } from "./engine";

export function Watch({ b }: { b: Bench }) {
  const s = b.values;
  const data = [
    ["Switch", level(s.raw)],
    ["DIO input", level(s.sample)],
    ["Filtered", power(s.logical)],
    ["RTE input", power(s.rte)],
    ["SWC request", power(s.request)],
    ["RTE output", power(s.command)],
    ["Binding", b.pc < 14 && !s.route ? "Pending" : channel(s.route)],
    ["Lamp pin", level(s.pin)],
    ["Load", s.lamp ? "2.4 A" : "0.0 A"],
  ];
  return (
    <section>
      <h3>
        <Cpu />
        Variable watch <small>{b.time} ms</small>
      </h3>
      <div className="watch">
        {data.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b
              className={["HIGH", "ON", "2.4 A"].includes(v) ? "positive" : ""}
            >
              {v}
            </b>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Debugger({ b }: { b: Bench }) {
  const row = b.stopped ? b.pc / 2 : b.index;
  const step = b.steps[row];
  return (
    <div className="columns">
      <section>
        <h3>
          <FileCode2 />
          Headlight.c <small>Teaching code</small>
        </h3>
        <div className="source">
          <div className="function">
            <b>void</b> HeadlightCycle(<b>void</b>) {"{"}
          </div>
          {b.steps.map((event, i) => {
            const [name, args] = event.code.split("(");
            return (
              <div key={i}>
                <div className={"line " + (row === i ? "current" : "")}>
                  <button
                    className="gutter"
                    aria-label={"Breakpoint line " + (i + 1)}
                    aria-pressed={b.breaks.includes(i)}
                    onClick={() => b.toggleBreak(i)}
                  >
                    <i />
                    {i + 1}
                  </button>
                  <code>
                    {name}
                    <em>({args.split(")")[0]})</em>;
                  </code>
                </div>
                {row === i && b.inside && (
                  <code className="inner">↳ {step.inner}</code>
                )}
              </div>
            );
          })}
          <div className="function">{"}"}</div>
        </div>
        <p className="padded">
          Tap a line number to break before a call. Step into opens its body.
          Step over completes it. This trace models one cycle across ECU and
          test fixture.
        </p>
      </section>
      <div className="cards">
        <Watch b={b} />
        <section>
          <h3>
            <Waypoints />
            Call stack
          </h3>
          <div className="padded">
            <code>HeadlightCycle()</code>
            <p>
              {b.stopped
                ? "Breakpoint before "
                : b.inside
                  ? "↳ Inside "
                  : b.pc
                    ? "Returned from "
                    : "Next call · "}
              <b>{step.call}</b>
            </p>
            <pre>{step.inner}</pre>
            <p>
              {b.inside || b.stopped || !b.pc
                ? "Step over to inspect the result."
                : "Observed · " + step.result}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export function Settings({
  c,
  change,
  fixed = false,
}: {
  c: Config;
  fixed?: boolean;
  change: (v: Config) => void;
}) {
  const fields: [keyof Config, string, [number | boolean, string][]][] = [
    [
      "input",
      "Switch channel",
      [
        [1, "DIO_01 · switch"],
        [2, "DIO_02 · spare"],
      ],
    ],
    [
      "output",
      "Lamp channel",
      [
        [3, "DIO_03 · lamp"],
        [4, "DIO_04 · spare"],
        [0, "Unmapped"],
      ],
    ],
    [
      "period",
      "Runnable period",
      [5, 10, 20, 50, 100].map((n) => [n, n + " ms"]),
    ],
    [
      "debounce",
      "Stable input window",
      [0, 5, 10, 20, 30, 50].map((n) => [n, n + " ms"]),
    ],
    [
      "activeHigh",
      "Switch polarity",
      [
        [true, "Active high"],
        [false, "Active low"],
      ],
    ],
    [
      "initial",
      "Initial output",
      [
        [false, "OFF"],
        [true, "ON"],
      ],
    ],
    [
      "initialized",
      "Pin setup",
      [
        [true, "Initialized"],
        [false, "Skipped"],
      ],
    ],
    [
      "scheduled",
      "Runnable",
      [
        [true, "Scheduled"],
        [false, "Disabled"],
      ],
    ],
    [
      "frozen",
      "RTE input",
      [
        [false, "Updates enabled"],
        [true, "Frozen"],
      ],
    ],
    [
      "open",
      "Lamp circuit",
      [
        [false, "Connected"],
        [true, "Open circuit"],
      ],
    ],
    [
      "bounce",
      "Switch waveform",
      [
        [false, "Clean edge"],
        [true, "Contact bounce"],
      ],
    ],
  ];
  return (
    <div className="settings">
      {fields.map(([key, name, options]) => (
        <label key={key}>
          {name}
          <select
            aria-label={name}
            disabled={fixed && key === "bounce"}
            value={String(c[key])}
            onChange={(e) =>
              change({ ...c, [key]: options[e.target.selectedIndex][0] })
            }
          >
            {options.map(([val, text]) => (
              <option key={text} value={String(val)}>
                {text}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}

export function Configuration({ b }: { b: Bench }) {
  const [draft, change] = useState(b.config);
  const [applied, set] = useState(false);
  const expected = capture(draft, true).at(-1)!;
  const dirty = JSON.stringify(draft) !== JSON.stringify(b.config);
  return (
    <section>
      <h3>
        <Settings2 />
        ECU configuration <small>{dirty ? "Draft" : "Active"}</small>
      </h3>
      <div className="padded">
        <p>
          Board wiring is fixed. The switch drives DIO_01 high and DIO_03
          controls the lamp. Apply a variant to restart the virtual ECU.
        </p>
        <Settings
          c={draft}
          change={(v) => {
            change(v);
            set(false);
          }}
        />
        <div className="notice">
          ON preview · {expected.time} ms ·{" "}
          {expected.stop
            ? expected.title
            : power(expected.signals.lamp) +
              " · " +
              (expected.signals.lamp ? "2.4 A" : "0.0 A")}
        </div>
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              b.apply(draft);
              set(true);
            }}
          >
            Apply configuration
          </button>
          <button
            onClick={() => {
              change(defaults);
              set(false);
            }}
          >
            Load defaults
          </button>
        </div>
        {applied && (
          <p role="status">
            Applied. Run a capture or inspect the generated view in ARXML.
          </p>
        )}
      </div>
    </section>
  );
}

export function Explorer({ b, finish }: { b: Bench; finish: () => void }) {
  const [sel, pick] = useState(2);
  const nodes = arxml(b.config);
  const n = nodes[sel];
  const ids = [1, 7, 6, 3, 4];
  return (
    <section>
      <h3>
        <FileCode2 />
        ARXML explorer<small>Active variant</small>
      </h3>
      <div className="tree">
        <div>
          {nodes.map(({ name }, i) => (
            <button
              key={name}
              aria-pressed={i === sel}
              onClick={() => {
                pick(i);
                finish();
              }}
            >
              └ {name}
            </button>
          ))}
        </div>
        <div>
          <b>{n.name}</b>
          <p>{n.role}</p>
          <pre>{n.xml}</pre>
          <label>Related trace operation</label>
          <pre>
            {sel === 0
              ? b.config.initialized
                ? "setupPins();"
                : "/* startup skipped */"
              : (b.steps[ids[sel]]?.code ?? "Not reached in this variant")}
          </pre>
          <p>
            Illustrative fragments and binding notes only. References, module
            definitions and required containers are omitted. Change
            Configuration to see the active values here.
          </p>
        </div>
      </div>
    </section>
  );
}

const tracks: [keyof Signals, string][] = [
  ["raw", "Switch"],
  ["sample", "Sample"],
  ["logical", "Logical"],
  ["rte", "RTE"],
  ["request", "Request"],
  ["pin", "Pin"],
  ["lamp", "Current"],
];
export function Timing({ b, finish }: { b: Bench; finish: () => void }) {
  const end = Math.max(18, b.steps.at(-1)!.time + 4);
  const [a, A] = useState(0),
    [z, Z] = useState(end - 4),
    [zoom, setZoom] = useState(1);
  const [snap, S] = useState(false);
  const values = { ...b.from };
  const samples = Array.from({ length: end + 1 }, (_, t) => {
    const hit = b.steps.find((step) => step.time === t);
    if (hit) Object.assign(values, hit.signals);
    return { ...values, raw: contact(b.config, b.target, t) };
  });
  const x = (v: number) => (100 * v) / end + "%";
  const edge = b.steps.find((step) => step.signals.lamp !== b.from.lamp);
  return (
    <section>
      <h3>
        <Gauge />
        Signal timing<small>Full capture</small>
      </h3>
      <div className="padded">
        <div className="row">
          <b>Δ {Math.abs(a - z)} ms</b>
          <span>Load edge · {edge ? edge.time + " ms" : "No change"}</span>
          <button onClick={() => setZoom(zoom === 4 ? 1 : zoom * 2)}>
            Zoom {zoom}×
          </button>
          <button
            onClick={() => {
              A(0);
              Z(edge?.time ?? end - 4);
              S(true);
              finish();
            }}
          >
            Measure response
          </button>
        </div>
        <p>
          One sample per ms. The dashed line follows playback. This preview uses
          the applied settings. Green traces are digital signals. Blue is 0 or
          2.4 A.
        </p>
        <div className="scope">
          <div className="names">
            <b>ms</b>
            {tracks.map(([, name]) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div className="plotScroll">
            <div className="waves" style={{ width: zoom * 100 + "%" }}>
              <div className="axis">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i}>{Number(((end * i) / 4).toFixed(2))}</span>
                ))}
              </div>
              {tracks.map(([k], i) => (
                <svg
                  key={k}
                  viewBox={"0 0 " + end + " 40"}
                  preserveAspectRatio="none"
                  aria-label={tracks[i][1]}
                >
                  <path
                    d={samples
                      .map(
                        (sample, t) =>
                          (t ? "H" + t + "V" : "M0 ") + (sample[k] ? 9 : 31),
                      )
                      .join(" ")}
                    stroke={i === 6 ? "var(--blue)" : "var(--green)"}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth="2"
                    fill="none"
                  />
                </svg>
              ))}
              <i style={{ left: x(a) }} />
              <i style={{ left: x(z) }} />
              <i style={{ left: x(b.time) }} />
            </div>
          </div>
        </div>
        {(
          [
            ["A", a, A],
            ["B", z, Z],
          ] as const
        ).map(([name, t, change]) => (
          <label className="cursor" key={name}>
            Cursor {name}
            <input
              type="range"
              min={0}
              max={end}
              value={t}
              onChange={(e) => {
                change(+e.target.value);
                finish();
              }}
            />
            <b>{t} ms</b>
          </label>
        ))}
        <p>
          {snap && !edge ? "No output transition. Check the trace. " : ""}
          Current at A / B · {samples[a].lamp ? "2.4" : "0.0"} A /{" "}
          {samples[z].lamp ? "2.4" : "0.0"} A
        </p>
      </div>
    </section>
  );
}

export function FaultLab({
  b,
  credit,
}: {
  b: Bench;
  credit: (id: number) => void;
}) {
  const [caseId, choose] = useState(-1),
    [blind, hide] = useState(false),
    [guess, select] = useState(-1);
  const [draft, change] = useState(b.config);
  const [result, report] = useState<ReturnType<typeof verify> | null>(null);
  const [diagnosed, confirm] = useState(false);
  function load(id: number, challenge: boolean) {
    const next = { ...defaults, ...faults[id].patch };
    choose(id);
    hide(challenge);
    select(-1);
    change(next);
    report(null);
    confirm(false);
    b.inspect(next);
  }
  const evidence =
    caseId >= 0
      ? capture({ ...defaults, ...faults[caseId].patch }, true)
      : b.steps;
  const latest = evidence.at(-1)!;
  return (
    <section>
      <h3>
        <TriangleAlert />
        Fault injection <small>Local only</small>
      </h3>
      <div className="padded">
        <p>
          Inject one fault into the reference ECU or try a hidden case. Inspect
          the captured ON trace, identify the cause and verify a repair.
        </p>
        <div className="row">
          <select
            aria-label="Inject fault"
            value={blind ? -1 : caseId}
            onChange={(e) => load(+e.target.value, false)}
          >
            <option disabled value={-1}>
              Choose a fault
            </option>
            {faults.map((f, i) => (
              <option key={i} value={i}>
                {f.name}
              </option>
            ))}
          </select>
          <button
            className="primary"
            onClick={() =>
              load(Math.floor(Math.random() * faults.length), true)
            }
          >
            Mystery challenge
          </button>
        </div>
        {caseId >= 0 && (
          <>
            <div className="notice">
              {blind ? "Unknown fault" : faults[caseId].name} · Last event at{" "}
              {latest.time} ms · {blind ? "Switch ON" : latest.title} ·{" "}
              {latest.signals.lamp ? "2.4" : "0.0"} A
            </div>
            <details open>
              <summary>Original ON capture</summary>
              {evidence.map((s, i) => (
                <div className="evidence" key={i}>
                  <code>{s.time} ms</code>
                  <b>{layers[s.layer][1]}</b>
                  <span>
                    {s.result} ·{" "}
                    {blind && (!diagnosed || guess !== caseId)
                      ? s.call
                      : s.detail}
                  </span>
                </div>
              ))}
            </details>
            {blind && (
              <div className="row">
                <select
                  aria-label="Diagnosis"
                  value={guess}
                  onChange={(e) => {
                    select(+e.target.value);
                    confirm(false);
                    report(null);
                  }}
                >
                  <option value={-1} disabled>
                    Select a cause
                  </option>
                  {faults.map((f, i) => (
                    <option value={i} key={i}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <button disabled={guess < 0} onClick={() => confirm(true)}>
                  Check diagnosis
                </button>
              </div>
            )}
            {blind && diagnosed && guess !== caseId && (
              <p role="alert">
                Try again. Find the first unexpected value in the capture.
              </p>
            )}
            {(!blind || (diagnosed && guess === caseId)) && (
              <>
                <p>
                  {faults[caseId].hint} Restore the channel, logic or hardware.
                  Keep the test stimulus unchanged.
                </p>
                <Settings
                  fixed
                  c={draft}
                  change={(c) => {
                    change({ ...c, bounce: draft.bounce });
                    report(null);
                  }}
                />
                <button
                  className="primary"
                  onClick={() => {
                    const checks = verify(draft);
                    report(checks);
                    b.inspect(draft);
                    if (checks.every((t) => t.pass)) {
                      credit(9);
                      if (blind) credit(10);
                    }
                  }}
                >
                  Apply & verify repair
                </button>
                {result && (
                  <div role="status">
                    {result.map((t) => (
                      <div className="check" key={t.name}>
                        {t.pass ? <Check /> : <Circle />}
                        {t.name} · {t.pass ? "Pass" : "Fail"}
                      </div>
                    ))}
                    <b>
                      {result.every((t) => t.pass)
                        ? "Repair verified"
                        : "Adjust the configuration and retest"}
                    </b>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
