import { loadProgress, saveProgress } from "./progress";
import {
  useState,
  useEffect,
  useLayoutEffect,
  type CSSProperties,
} from "react";
import {
  Activity,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BookOpen,
  Boxes,
  Bug,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
  CircuitBoard,
  Code2,
  Cpu,
  FileCode2,
  Gauge,
  GraduationCap,
  Lightbulb,
  Microchip,
  Network,
  Pause,
  Play,
  Puzzle,
  RotateCcw,
  Settings2,
  StepForward,
  Terminal,
  ArrowDownToLine,
} from "lucide-react";
import { layers } from "./engine";
import { useBench, type Bench } from "./useBench";
import { defaults, power } from "./model";
import { VehiclePreview } from "../network/VehiclePreview";
import {
  Configuration,
  Debugger,
  Explorer,
  Timing,
  FaultLab,
  Watch,
} from "./Tools";
import basic from "./quiz.json";
import "./style.css";

const advancedQuestions = [
  [
    "The request is ON and DIO_03 is HIGH. Feedback is 0 A. What should you inspect first?",
    ["The runnable period", "The lamp circuit", "The sender port"],
    1,
    "The command reached the driver. Check the load and supply.",
  ],
  [
    "Input is ready at 13 ms. The task runs every 10 ms starting at 0. Which activation reads it first?",
    ["20 ms", "13 ms", "30 ms"],
    0,
    "The next periodic activation after 13 ms is 20 ms.",
  ],
  [
    "The configured output is DIO_04. Which binding routes to the physical lamp on this board?",
    ["DIO_01", "DIO_02", "DIO_03"],
    2,
    "DIO_04 is a spare channel. The lamp is wired to DIO_03.",
  ],
  [
    "DIO reports HIGH while the interpreted value is OFF. Which configuration can explain this?",
    ["Open load", "Active-low interpretation", "Frozen RTE buffer"],
    1,
    "The interpretation happens before the value reaches the RTE.",
  ],
  [
    "Which check gives the strongest evidence that the repair works?",
    [
      "The project builds",
      "The ON request is true",
      "Verify both edges and current within the deadline",
    ],
    2,
    "Both transitions matter. A stuck lamp can pass an ON-only test.",
  ],
];
const tabs = ["Explore", "Simulate", "Assemble", "Debug", "Quiz"];
const icons = [BookOpen, Play, Puzzle, Bug, GraduationCap];
const work = [
  "Live trace",
  "Debugger",
  "Configuration",
  "Timing",
  "ARXML",
  "Fault lab",
  "Assessment",
];
const tools = [
  Activity,
  Code2,
  Settings2,
  Gauge,
  FileCode2,
  Bug,
  GraduationCap,
];
const symbols = [Boxes, ArrowLeftRight, CircuitBoard, Cpu, Microchip];
function Stack({
  b,
  pick,
  select,
  debug,
  seen,
  explore,
}: {
  b: Bench;
  pick: number;
  select: (i: number) => void;
  debug: boolean;
  seen: number[];
  explore: boolean;
}) {
  const active =
    pick >= 0
      ? pick
      : debug
        ? -1
        : b.stopped
          ? b.steps[b.pc / 2].layer
          : b.current?.layer;
  const down = (b.stopped ? b.pc / 2 : b.index) >= 4;
  return (
    <section className="architecture">
      <h3>
        <Network />
        AUTOSAR stack
        <small>
          {debug
            ? "Find fault"
            : explore
              ? seen.length + " / 5"
              : b.pc
                ? down
                  ? "↓ OUTPUT"
                  : "↑ INPUT"
                : "Classic"}
        </small>
      </h3>
      <div className="diagram">
        {layers.map(([name, short, desc, color], i) => {
          const Icon = symbols[i];
          return (
            <div key={name}>
              <button
                className={"layer " + (active === i ? "selected" : "")}
                aria-pressed={active === i}
                style={{ "--tone": color } as CSSProperties}
                onClick={() => select(i)}
              >
                <Icon />
                <span>
                  {name}
                  <small>{desc}</small>
                </span>
                <b>
                  {explore && seen.includes(i) ? "✓ " : ""}
                  {short}
                </b>
              </button>
              {i < 4 && (
                <div
                  className={
                    "connector " +
                    (b.running && (down ? active === i : active === i + 1)
                      ? "flow"
                      : "")
                  }
                >
                  {down ? <ArrowDown /> : <ArrowUp />}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
function Controls({
  b,
  advanced,
  debuggerView,
  clear,
}: {
  b: Bench;
  advanced: boolean;
  debuggerView: boolean;
  clear: () => void;
}) {
  const current = b.stopped ? b.steps[b.pc / 2] : b.current;
  return (
    <section className="transport">
      <div className="bar">
        <button
          aria-label={
            b.running
              ? "Pause"
              : b.pc && !b.complete
                ? "Resume"
                : b.complete
                  ? "Replay"
                  : "Run"
          }
          className="run"
          onClick={() => {
            clear();
            b.resume();
          }}
        >
          {b.running ? <Pause /> : <Play />}
          {b.running
            ? "Pause"
            : b.stopped
              ? "Continue"
              : b.complete
                ? "Replay"
                : b.pc
                  ? "Resume"
                  : "Run"}
        </button>
        <button
          title="Previous step"
          aria-label="Previous step"
          disabled={!b.pc}
          onClick={() => {
            clear();
            b.back();
          }}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label={debuggerView ? "Step over" : "Step"}
          title="Step forward"
          disabled={b.complete}
          onClick={() => {
            clear();
            b.next();
          }}
        >
          <StepForward />
          {debuggerView ? "Step over" : "Step"}
        </button>
        {debuggerView && (
          <button
            disabled={b.complete}
            onClick={() => {
              clear();
              b.into();
            }}
          >
            <ArrowDownToLine />
            {b.inside ? "Return" : "Step into"}
          </button>
        )}
        <button
          title="Playback speed"
          onClick={() => b.setSpeed(b.speed === 1 ? 2 : b.speed === 2 ? 4 : 1)}
        >
          {b.speed}×
        </button>
        <button
          aria-label="Reset"
          title="Reset capture"
          onClick={() => {
            clear();
            b.reset();
          }}
        >
          <RotateCcw />
        </button>
        <code>
          {advanced ? b.time + " ms · " : ""}
          {b.stopped
            ? "Break " + (b.pc / 2 + 1)
            : b.pc
              ? b.index + 1
              : 0} / {b.steps.length}
        </code>
      </div>
      <input
        type="range"
        className="scrub"
        aria-label="Trace event"
        min={0}
        max={b.steps.length}
        value={Math.ceil(b.pc / 2)}
        onChange={(e) => {
          clear();
          b.move(2 * Number(e.target.value));
        }}
      />
      <div className="rail">
        {b.steps.map((step, i) => (
          <button
            aria-label={"Inspect event " + (i + 1) + " " + step.title}
            title={step.title}
            className={
              i === b.index && b.pc ? "now" : i < b.index ? "past" : ""
            }
            key={i}
            onClick={() => {
              clear();
              b.move((i + 1) * 2);
            }}
          >
            <i />
          </button>
        ))}
      </div>
      <div
        className={"explain " + (current?.stop ? "warn" : "")}
        aria-live="polite"
      >
        <b>
          {b.stopped
            ? "Breakpoint · " + current?.call
            : b.inside
              ? "Inside " + current?.call
              : (current?.title ?? "Ready to trace")}
        </b>
        <p>
          {b.stopped || b.inside
            ? "Paused before the result. Step forward to inspect the new value."
            : (current?.detail ??
              (debuggerView
                ? "Tap a line number to set a breakpoint. Press Run to stop before that call, then step into it."
                : advanced
                  ? "Run the trace, inspect the pin and current, then try a breakpoint in Debugger."
                  : "Turn on the switch or press Run. Follow the input up to the application and back to the lamp."))}
        </p>
      </div>
    </section>
  );
}
function Vehicle({
  b,
  clear,
  debug,
  explore,
}: {
  b: Bench;
  clear: () => void;
  debug: boolean;
  explore: boolean;
}) {
  return (
    <section className="vehicle">
      <h3>
        <CarFront />
        Vehicle simulator
        <small className={b.values.lamp ? "lit" : ""}>
          ● LIGHTS {power(b.values.lamp)}
        </small>
      </h3>
      <div className="stage">
        <VehiclePreview view="foundations" lamp={b.values.lamp} />
      </div>
      <div className="switch">
        <Lightbulb />
        <b>Headlight switch</b>
        <button
          role="switch"
          aria-label="Headlight switch"
          aria-checked={b.pc || b.running ? b.target : b.from.raw}
          disabled={debug || explore || b.running || (!!b.pc && !b.complete)}
          onClick={() => {
            clear();
            b.toggle();
          }}
        >
          {power(b.pc || b.running ? b.target : b.from.raw)}
          <i />
        </button>
      </div>
    </section>
  );
}
function Events({ b, debug = false }: { b: Bench; debug?: boolean }) {
  return (
    <section>
      <h3>
        <Terminal />
        Signal log<small>Latest first</small>
      </h3>
      <div className="entries">
        {!b.pc && "No events yet."}
        {b.steps
          .slice(0, Math.floor(b.pc / 2))
          .map((s, i) => (
            <button
              disabled={debug}
              className="event"
              key={i}
              onClick={() => b.move((i + 1) * 2)}
            >
              <code>{s.time} ms</code>
              <strong style={{ color: layers[s.layer][3] }}>
                {s.stop ? "STOP" : layers[s.layer][1]}
              </strong>
              <span>{s.title}</span>
            </button>
          ))
          .reverse()}
      </div>
    </section>
  );
}

const debuggerTool = 1;

export function App() {
  const [advanced, mode] = useState(() => {
      try {
        return localStorage.getItem("alab2.advanced") === "true";
      } catch {
        return false;
      }
    }),
    [tab, T] = useState(1),
    [tool, U] = useState(debuggerTool),
    [done, save] = useState(loadProgress);
  const [seen, S] = useState<number[]>([]),
    [pick, P] = useState(-1),
    [repaired, repair] = useState(false);
  const [order, O] = useState([2, 4, 1, 0, 3]),
    [checked, C] = useState(false);
  const [prediction, predict] = useState(-1);
  function finish(id: number) {
    save((old) => (old.includes(id) ? old : [...old, id]));
  }
  useEffect(() => {
    saveProgress(done);
  }, [done]);
  useLayoutEffect(() => {
    const sync = (e: Event) => {
      const v = (e as CustomEvent).detail;
      if (v !== advanced) {
        mode(v);
        setGuide(false);
        P(-1);
        T(1);
        U(debuggerTool);
        b.pause();
      }
    };
    window.addEventListener("academy-mode", sync);
    return () => window.removeEventListener("academy-mode", sync);
  }, [advanced]);
  const b = useBench(advanced, finish);
  const variant = JSON.stringify(b.config) !== JSON.stringify(defaults);
  function switchMode(next: boolean) {
    if (advanced === next) return;
    b.pause();
    P(-1);
    T(1);
    U(debuggerTool);
    mode(next);
    setGuide(false);
    try {
      localStorage.setItem("alab2.advanced", JSON.stringify(next));
    } catch {}
    if (window.parent !== window)
      window.parent.dispatchEvent(
        new CustomEvent("foundation-mode", { detail: next }),
      );
  }
  const debug = !advanced && tab === 3,
    explore = !advanced && tab === 0;
  const sim = advanced ? tool === 0 : tab === 1;
  function go(n: number) {
    P(-1);
    b.pause();
    if (advanced) {
      U(n);
      return;
    }
    if (n === 3) {
      repair(false);
      b.inspect({ ...defaults, output: 0 });
    } else if (debug || n === 0) b.reset(defaults);
    T(n);
  }
  function select(i: number) {
    P(i);
    b.pause();
    if (explore) {
      const viewed = [...new Set([...seen, i])];
      S(viewed);
      if (viewed.length === 5) finish(0);
    }
    if (debug && i === 2) finish(3);
  }
  function move(from: number, to: number) {
    if (to < 0 || to > 4 || from < 0 || from > 4 || !Number.isInteger(from))
      return;
    const next = [...order];
    next.splice(to, 0, next.splice(from, 1)[0]);
    O(next);
    C(false);
  }
  const correct = order.every((v, i) => v === i);
  const actions = advanced ? work : tabs;
  const ids = advanced ? [12, 6, 5, 7, 8, 9, 11] : [0, 1, 2, 3, 4];
  const count = ids.filter((id) => done.includes(id)).length;
  const [guide, setGuide] = useState(false);
  const goals = advanced
    ? [
        "Capture the transition and compare request, pin and load.",
        "Stop before line 7, then step into the lamp mapping.",
        "Apply a different period or channel to restart the ECU.",
        "Measure latency using the two cursors. Aim for 50 ms or less.",
        "Select an item to inspect its active configuration.",
        "Fix a known fault or identify a mystery fault. Pass all four checks.",
        "Score at least four out of five.",
      ]
    : [
        "Select all five layers and read their roles.",
        "Switch the lamp on, then trace the return path.",
        "Arrange the layers from application to hardware.",
        "Find the missing mapping and restore DIO_03.",
        "Answer five questions and review the feedback.",
      ];
  const percent = Math.round((count * 100) / ids.length);
  return (
    <main>
      <header>
        <div>
          <label className="eyebrow">
            Foundations <span>/</span> Single ECU
          </label>
          <h1>Headlight control</h1>
        </div>
        <div
          className="modes"
          role="group"
          aria-label="Headlight learning mode"
        >
          {["Beginner", "Advanced"].map((v, i) => (
            <button
              aria-pressed={advanced === !!i}
              key={i}
              onClick={() => switchMode(!!i)}
            >
              {v}
            </button>
          ))}
        </div>
      </header>
      <div className="progress">
        <span>
          {advanced ? "Engineering practice" : "Guided practice"} · {count} of{" "}
          {ids.length}
        </span>
        <progress aria-label="Activity progress" value={percent} max={100} />
        <b>{percent}%</b>
        <button
          className="guideLink"
          aria-expanded={guide}
          onClick={() => setGuide(!guide)}
        >
          <BookOpen />
          {guide ? "Close guide" : "Lab guide"}
        </button>
      </div>
      {guide && (
        <section className="goals">
          {goals.map((text, i) => (
            <button
              key={i}
              onClick={() => {
                setGuide(false);
                go(i);
              }}
            >
              <strong>
                {done.includes(ids[i]) ? "✓" : "0" + (i + 1)} · {actions[i]}
              </strong>
              <span>{text}</span>
            </button>
          ))}
        </section>
      )}
      <nav aria-label="Activities" key={advanced ? "engineer" : "guided"}>
        {actions.map((name, i) => {
          const Icon = done.includes(ids[i])
            ? Check
            : (advanced ? tools : icons)[i];
          return (
            <button
              key={name}
              aria-current={(advanced ? tool : tab) === i ? "page" : undefined}
              onClick={(e) => {
                go(i);
                e.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                });
              }}
            >
              <Icon />
              {name}
            </button>
          );
        })}
      </nav>
      {sim || debug || explore ? (
        <>
          {sim && variant && (
            <div className="notice row">
              <span>Custom ECU settings active</span>
              <button
                onClick={() => {
                  P(-1);
                  b.reset(defaults);
                  repair(false);
                }}
              >
                Restore reference ECU
              </button>
            </div>
          )}
          {explore && (
            <div className="notice">
              Select all five layers to learn their roles. The input travels up
              the stack. The output travels down.
            </div>
          )}
          {debug && (
            <div className="notice">
              The switch is ON but the lamp is dark. Read the last event and
              select the responsible layer.
            </div>
          )}
          <div className="overview">
            <Vehicle
              b={b}
              clear={() => P(-1)}
              debug={debug}
              explore={explore}
            />
            <Stack
              b={b}
              debug={debug}
              seen={seen}
              explore={explore}
              pick={pick}
              select={select}
            />
            {sim && (
              <Controls
                b={b}
                advanced={advanced}
                debuggerView={false}
                clear={() => P(-1)}
              />
            )}
          </div>
          {debug && (
            <section className="padded">
              <b>
                {pick < 0
                  ? "Find the missing output"
                  : pick === 2
                    ? "Correct · The output channel is missing in IoHwAb."
                    : "Try again. Which layer selects the output channel?"}
              </b>
              {pick === 2 && (
                <button
                  className="primary"
                  onClick={() => {
                    repair(true);
                    T(1);
                    P(-1);
                    b.start(defaults);
                  }}
                >
                  Restore DIO_03 & retest
                </button>
              )}
            </section>
          )}
          {!debug && pick >= 0 && (
            <div className="notice">
              <b>
                {layers[pick][0]} · {layers[pick][1]}
              </b>
              <p>{layers[pick][4]}</p>
            </div>
          )}
          {explore && (
            <div className="row">
              <button className="primary" onClick={() => go(1)}>
                Try the switch <ChevronRight />
              </button>
            </div>
          )}
          {sim && repaired && b.complete && b.values.lamp && (
            <div className="notice">
              Repair verified · Lamp current is 2.4 A.
            </div>
          )}
          {advanced && <Watch b={b} />}
          {sim && !advanced && b.complete && (
            <section className="padded">
              <label className="eyebrow">Checkpoint</label>
              <h2>Which layer decides what the lamp should do?</h2>
              <div className="row">
                {["RTE", "Application", "DIO"].map((a, i) => (
                  <button
                    key={i}
                    aria-pressed={prediction === i}
                    onClick={() => predict(i)}
                  >
                    {a}
                  </button>
                ))}
              </div>
              {prediction >= 0 && (
                <p>
                  {prediction === 1
                    ? "Correct. The SWC decides, the RTE transfers and DIO writes."
                    : "Follow the input to the top of the stack. Which component applies the rule?"}
                </p>
              )}
            </section>
          )}
          {!explore && <Events b={b} debug={debug} />}
        </>
      ) : null}
      {!advanced && tab === 2 && (
        <section className="exercise">
          <h2>Build the AUTOSAR stack</h2>
          <p>
            Arrange application to hardware. Use the arrows or drag a layer.
          </p>
          {order.map((v, i) => (
            <div
              className={
                "choice flex items-center " +
                (checked ? (i === v ? "good" : "bad") : "")
              }
              key={v}
              draggable
              onDragStart={(e) =>
                e.dataTransfer.setData("text/plain", String(i))
              }
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) =>
                move(Number(e.dataTransfer.getData("text/plain")), i)
              }
            >
              <b>0{i + 1}</b>
              <span className="orderLabel">{layers[v][0]}</span>
              <button
                aria-label="Move up"
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp />
              </button>
              <button
                aria-label="Move down"
                disabled={i === 4}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown />
              </button>
            </div>
          ))}
          <button
            className="primary"
            onClick={() => {
              C(true);
              if (correct) finish(2);
            }}
          >
            Check order
          </button>
          {checked && (
            <p>
              {correct
                ? "Correct! The RTE connects the application to Basic Software."
                : "Move the highlighted red rows and check again."}
            </p>
          )}
        </section>
      )}
      {advanced && tool === debuggerTool && (
        <>
          <Controls b={b} advanced debuggerView clear={() => P(-1)} />
          <Debugger b={b} />
        </>
      )}
      {advanced && tool === 2 && <Configuration b={b} />}
      {advanced && tool === 3 && (
        <>
          <Controls b={b} advanced debuggerView={false} clear={() => P(-1)} />
          <Timing
            key={JSON.stringify(b.config)}
            b={b}
            finish={() => finish(7)}
          />
        </>
      )}
      {advanced && tool === 4 && <Explorer b={b} finish={() => finish(8)} />}
      {advanced && (
        <div hidden={tool !== 5}>
          <FaultLab b={b} credit={finish} />
        </div>
      )}
      {advanced && tool === 5 && done.includes(10) && (
        <p className="notice">Mystery challenge solved · Repair verified.</p>
      )}
      {(advanced ? tool === 6 : tab === 4) && (
        <Quiz advanced={advanced} finish={finish} />
      )}
      {sim && !advanced && (
        <details>
          <summary>Glossary & engineering view</summary>
          {layers.map(([name, code, , , desc]) => (
            <p key={name}>
              <b>
                {code} · {name}
              </b>{" "}
              — {desc}
            </p>
          ))}
          <button className="primary" onClick={() => switchMode(true)}>
            Open engineering tools <ChevronRight />
          </button>
        </details>
      )}
      <footer>
        Classic R21-11 · Local teaching model · Illustrative timings, channels
        and current
      </footer>
    </main>
  );
}

function Quiz({
  advanced,
  finish,
}: {
  advanced: boolean;
  finish: (i: number) => void;
}) {
  const questions = advanced ? advancedQuestions : basic;
  const [n, N] = useState(0),
    [answers, A] = useState<number[]>([]);

  const score = answers.filter((a, i) => questions[i][2] === a).length;
  if (n === 5)
    return (
      <section className="exercise">
        {advanced && <p>Engineering assessment · Pass with 4 of 5 correct.</p>}
        <h2>Score · {score} / 5</h2>
        <p>
          {advanced && score >= 4
            ? "Assessment passed. Both the signal path and measured current matter."
            : score === 5
              ? "You traced the entire signal path correctly."
              : "Review the layers, then try for five correct answers."}
        </p>
        <button
          className="primary"
          onClick={() => {
            N(0);
            A([]);
          }}
        >
          Retry quiz
        </button>
      </section>
    );
  const [q, options, right, why] = questions[n] as [
    string,
    string[],
    number,
    string,
  ];
  const answered = answers.length > n;
  return (
    <section className="exercise">
      {advanced && <p>Pass with at least four correct answers.</p>}
      <label>QUESTION 0{n + 1} / 05</label>
      <h2>{q}</h2>
      {options.map((o, i) => (
        <button
          className={
            "choice " +
            (answered
              ? i === right
                ? "good"
                : i === answers[n]
                  ? "bad"
                  : ""
              : "")
          }
          key={o}
          disabled={answered}
          onClick={() => A([...answers, i])}
        >
          {o}
        </button>
      ))}
      {answered && (
        <>
          <p>
            {answers[n] === right ? "Correct. " : "Incorrect. "}
            {why}
          </p>
          <button
            className="primary"
            onClick={() => {
              if (n === 4 && (!advanced || score >= 4))
                finish(advanced ? 11 : 4);
              N(n + 1);
            }}
          >
            {n === 4 ? "View score" : "Next question"}
          </button>
        </>
      )}
    </section>
  );
}
