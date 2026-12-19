import { Feedback, validationProps } from "./Feedback";
import { useState } from "react";
import {
  SlidersHorizontal,
  Save,
  Upload,
  Download,
  Play,
  Clock3,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
} from "lucide-react";
import { checks, keys, fields, defaults, valid, type Config } from "./engine";
import { simulate, budgets, names, periods } from "./schedule";
import { csv, download, useLab } from "./store";
export function Configuration() {
  const { c, apply, mark, mission } = useLab();
  const [draft, D] = useState<Config>({ ...c }),
    [report, V] = useState<ReturnType<typeof checks>>([]),
    [note, N] = useState("");
  const changed = keys.some((k) => draft[k] !== c[k]);
  function edit(next: Config) {
    D(next);
    N("");
    V([]);
  }
  const ok = valid(draft);
  return (
    <div className="two config">
      <section>
        <h3>
          <SlidersHorizontal />
          ECU parameters
          <span className="grow" />
          <button className="link" onClick={() => edit({ ...defaults })}>
            Defaults
          </button>
        </h3>
        <div className="pad">
          {keys.map((k) => {
            const [label, min, max, step, unit, help] = fields[k];
            const value = draft[k];
            const error =
              !Number.isInteger(value) ||
              value < min ||
              value > max ||
              value % step !== 0
                ? "Enter " + min + " to " + max + " in steps of " + step + "."
                : k === "dark" && value >= draft.bright
                  ? "Set the ON threshold below the OFF threshold."
                  : "";
            const hint = "config-" + k;
            return (
              <label className="param" key={k}>
                <span>
                  {label}
                  {c[k] !== draft[k] && (
                    <b className="brandText"> · was {c[k]}</b>
                  )}
                  <small>{help}</small>
                </span>
                <input
                  type="number"
                  required
                  {...validationProps(hint, !!error)}
                  min={min}
                  max={max}
                  step={step}
                  value={Number.isNaN(draft[k]) ? "" : draft[k]}
                  onChange={(e) =>
                    edit({ ...draft, [k]: e.target.valueAsNumber })
                  }
                />
                <code>{unit}</code>
                {error && <Feedback id={hint}>{error}</Feedback>}
              </label>
            );
          })}
          {ok && draft.period > draft.timeout && (
            <Feedback warning>
              The receiver can time out between healthy transmissions.
            </Feedback>
          )}
          <div className="actions spaced">
            <button
              className="primary"
              disabled={!ok || !changed}
              onClick={() => {
                apply({ ...draft });
                N("Applied");
              }}
            >
              <Save />
              Apply changes
            </button>
            <button className="btn" onClick={() => edit({ ...c })}>
              Revert
            </button>
            <button
              className="btn"
              disabled={!ok}
              onClick={() =>
                download("lighting-config.json", JSON.stringify(draft, null, 2))
              }
            >
              <Download />
              JSON
            </button>
            <label className="btn">
              <Upload />
              Import
              <input
                type="file"
                {...validationProps("import-error", note.startsWith("Invalid"))}
                className="invisible"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    if (file.size > 4096) throw Error();
                    const parsed = JSON.parse(await file.text());
                    if (!valid(parsed)) throw Error();
                    edit(
                      Object.fromEntries(
                        keys.map((k) => [k, parsed[k]]),
                      ) as Config,
                    );
                    N("Loaded for review");
                  } catch {
                    N("Invalid lab configuration");
                  }
                }}
              />
            </label>
          </div>
          <p>
            {note.startsWith("Invalid") ? (
              <Feedback id="import-error">
                {note}. Import a JSON configuration exported from this lab (4 KB
                maximum).
              </Feedback>
            ) : (
              note
            )}{" "}
            {mission >= 0
              ? "Mission changes are temporary."
              : "Apply saves this configuration locally."}{" "}
            Applying restarts both ECUs and clears the trace and diagnostic
            memory.
          </p>
        </div>
      </section>
      <section>
        <h3>
          <ClipboardCheck />
          Regression bench
        </h3>
        <div className="pad">
          <p>
            Run eight isolated scenarios against the{" "}
            {changed ? "draft" : "active configuration"}. The live vehicle keeps
            its current state.
          </p>
          <div className="actions">
            <button
              className="primary"
              disabled={!ok}
              onClick={() => {
                V(checks(draft));
                if (!changed) mark("verified");
              }}
            >
              <Play />
              Run checks
            </button>
            {!!report.length && (
              <button
                className="btn"
                onClick={() =>
                  csv("verification", [
                    ["Check", "Pass", "Criterion"],
                    ...report,
                  ])
                }
              >
                <Download />
                CSV
              </button>
            )}
          </div>
          {report.length ? (
            <>
              <h2 className={report.every((v) => v[1]) ? "mint" : "danger"}>
                {report.filter((v) => v[1]).length} / 8 passed
              </h2>
              {report.map(([name, pass, txt]) => (
                <div key={name} className="check">
                  {pass ? (
                    <CheckCircle2 className="mint" />
                  ) : (
                    <XCircle className="danger" />
                  )}
                  <span>
                    {name}
                    <small>{txt}</small>
                  </span>
                </div>
              ))}
              {changed && (
                <p>Apply changes and rerun to earn mission credit.</p>
              )}
            </>
          ) : (
            <>
              <hr />
              <h4>Timing preview</h4>
              <div className="kv">
                Approx. worst request latency
                <code>
                  {ok ? draft.delay + draft.period - 10 + " ms" : "—"}
                </code>
              </div>
              <div className="kv">
                Nominal deadline margin
                <code>{ok ? draft.timeout - draft.period + " ms" : "—"}</code>
              </div>
              <div className="kv">
                Hysteresis width
                <code>{ok ? draft.bright - draft.dark + " lx" : "—"}</code>
              </div>
              <p>
                Latency assumes a 10 ms sample grid with fixed transport delay
                and healthy routing. The response test checks a specific input
                phase.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
export function Scheduler() {
  const { mission, mark } = useLab();
  const [cost, C] = useState(mission === 6 ? [2, 5, 6] : budgets),
    [preempt, P] = useState(true),
    [feedback, F] = useState(""),
    [slot, S] = useState(0);
  const { load, slots, jobs, missed } = simulate(cost, preempt);
  const colors = ["var(--blue)", "var(--brand)", "var(--purple)"];
  return (
    <>
      <section>
        <h3>
          <Clock3 />
          Single-core schedule
          <span className="grow" />
          <small>40 ms · Fixed priority</small>
        </h3>
        <div className="pad">
          <div className="line">
            <b className={load > 100 ? "danger" : "mint"}>{load}% load</b>
            <b className={missed.length ? "danger" : "mint"}>
              {missed.length} missed deadlines
            </b>
            <span className="grow" />
            <select
              aria-label="Scheduling policy"
              value={+preempt}
              onChange={(e) => {
                P(!!+e.target.value);
                F("");
              }}
            >
              <option value="1">Preemptive</option>
              <option value="0">Non-preemptive</option>
            </select>
          </div>
          <div className="gantt" tabIndex={0} aria-label="Task timeline">
            {names.map((name, j) => (
              <div className="track" key={name}>
                <code>{name}</code>
                {slots.map((n, k) => (
                  <button
                    key={k}
                    tabIndex={-1}
                    title={k + " ms · " + (names[n] ?? "Idle")}
                    onClick={() => S(k)}
                    style={{
                      backgroundColor: n === j ? colors[j] : "",
                      borderLeft: k % periods[j] === 0 ? "1px solid #888" : "",
                      outline: slot === k ? "1px solid white" : "",
                    }}
                  />
                ))}
              </div>
            ))}
            <div className="track">
              <code>Time (ms)</code>
              {slots.map((n, k) => (
                <small key={k}>{k % 5 === 0 ? k : ""}</small>
              ))}
            </div>
          </div>
          <label className="slotControl">
            Inspect interval
            <input
              className="grow"
              type="range"
              min="0"
              max="39"
              step="1"
              value={slot}
              onChange={(e) => S(+e.target.value)}
            />
            <code>{slot} ms</code>
          </label>
          <small>
            Selected interval · {slot}–{slot + 1} ms ·{" "}
            {names[slots[slot]] ?? "Idle"} &nbsp; / &nbsp; Vertical ticks mark
            job releases.
          </small>
        </div>
      </section>
      <div className="two">
        <section>
          <h3>Execution budgets</h3>
          <div className="pad">
            {names.map((name, j) => (
              <div className="task" key={name}>
                <div className="between">
                  <b style={{ color: colors[j] }}>{name}</b>
                  <small>Period {periods[j]} ms</small>
                  <code>{cost[j]} ms</code>
                </div>
                <input
                  type="range"
                  aria-label={name}
                  className="wide"
                  min={1}
                  max={periods[j]}
                  value={cost[j]}
                  onChange={(e) => {
                    C(cost.map((v, k) => (k === j ? +e.target.value : v)));
                    F("");
                  }}
                />
              </div>
            ))}
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  if (!missed.length && load <= 90) {
                    mark("scheduled");
                    F("Passed · All jobs completed within budget.");
                  } else
                    F(
                      "Reduce execution time or change preemption. Target ≤ 90% with zero misses.",
                    );
                }}
              >
                Verify schedule
              </button>
              <button
                className="btn"
                onClick={() => {
                  C(budgets);
                  P(true);
                  F("");
                }}
              >
                Reset
              </button>
            </div>
            <p>{feedback}</p>
          </div>
        </section>
        <section>
          <h3>Job analysis</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Release</th>
                  <th>Due</th>
                  <th>End</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j, k) => (
                  <tr key={k} className={missed.includes(j) ? "danger" : ""}>
                    <td>{names[j.i]}</td>
                    <td>{j.start}</td>
                    <td>{j.due}</td>
                    <td>{j.finish < 0 ? "Unfinished" : j.finish}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <p>
        Independent OS exercise. InputTask has highest priority and DiagTask
        lowest. Jobs queue on release. Deadlines equal periods. The model omits
        interrupts, activation limits, resources and context-switch cost.
      </p>
    </>
  );
}
