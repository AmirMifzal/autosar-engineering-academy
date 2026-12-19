import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import { create } from "zustand";
import { motion } from "motion/react";
import {
  Layers,
  CarFront,
  Network,
  Terminal,
  RotateCcw,
  Lightbulb,
  ChevronRight,
  BookOpen,
  Play,
  Puzzle,
  Bug,
  GraduationCap,
  Boxes,
  ArrowLeftRight,
  Cpu,
  CircuitBoard,
  Microchip,
  Check,
  ArrowUp,
  ArrowDown,
  Pause,
  StepForward,
} from "lucide-react";
import { ReactFlow, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { layers, trace } from "./engine.ts";
import questions from "./quiz.json";
import { VehiclePreview } from "../network/VehiclePreview";
import "./style.css";
const tabs = ["Explore", "Simulate", "Assemble", "Debug", "Quiz"];
const icons = [BookOpen, Play, Puzzle, Bug, GraduationCap];
const symbols = [Boxes, ArrowLeftRight, CircuitBoard, Cpu, Microchip];
const key = "autosar-progress-v1";
function saved(): number[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
const useProgress = create<{ done: number[]; finish: (i: number) => void }>(
  (set) => ({
    done: saved(),
    finish: (i) =>
      set((s) => {
        const done = [...new Set([...s.done, i])];
        try {
          localStorage.setItem(key, JSON.stringify(done));
        } catch {}
        return { done };
      }),
  }),
);
function Stack({
  active,
  select,
  running,
}: {
  active: number;
  select: (i: number) => void;
  running: boolean;
}) {
  const [width, resize] = useState(window.innerWidth);
  useEffect(() => {
    const update = () => resize(window.innerWidth);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const nodes = layers.map(([name, code, desc, color], i) => {
    const Icon = symbols[i];
    return {
      id: String(i),
      position: { x: 0, y: i * 80 },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
      style: { width: 440, height: 64 },
      data: {
        label: (
          <button
            className={"layer " + (active === i ? "selected" : "")}
            style={{ "--tone": color } as React.CSSProperties}
            onClick={() => select(i)}
          >
            <Icon />
            <span>
              {name}
              <small>{desc}</small>
            </span>
            <b>{code}</b>
          </button>
        ),
      },
    };
  });
  return (
    <div className="diagram">
      <ReactFlow
        key={width}
        nodes={nodes}
        edges={nodes.slice(1).map((n, i) => ({
          id: n.id,
          source: String(i),
          target: n.id,
          type: "straight",
          animated: running,
          style: {
            stroke: running ? "var(--green)" : "var(--muted)",
            strokeWidth: 2,
          },
        }))}
        fitView
        fitViewOptions={{ padding: 0, maxZoom: 1.4 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        panOnDrag={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
      />
    </div>
  );
}
function Quiz() {
  const [n, N] = useState(0),
    [answers, A] = useState<number[]>([]);
  const { finish } = useProgress();
  const score = answers.filter((a, i) => questions[i][2] === a).length;
  if (n === 5)
    return (
      <section className="exercise">
        <h2>Score · {score} / 5</h2>
        <p>
          {score === 5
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
              if (n === 4) finish(4);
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
function App() {
  const [tab, T] = useState(1),
    [seen, S] = useState<number[]>([]),
    [pick, P] = useState(-1),
    [step, D] = useState(-1),
    [run, R] = useState(false),
    [target, B] = useState(false),
    [lit, L] = useState(false),
    [order, O] = useState([2, 4, 1, 0, 3]),
    [checked, C] = useState(false),
    [speed, V] = useState(1);
  const { done, finish } = useProgress();
  const debug = tab === 3,
    explore = tab === 0,
    events = trace(debug || target, debug),
    last = events.length - 1,
    busy = step >= 0 && step < last;
  function reset() {
    D(-1);
    R(false);
    L(false);
    B(false);
    P(-1);
  }
  function go(i: number) {
    reset();
    T(i);
    if (i === 0) {
      P(0);
      S([0]);
    }
  }
  useEffect(() => {
    if (!run) return;
    if (step === last) {
      R(false);
      if (!debug) {
        L(target);
        finish(1);
      }
      return;
    }
    const timer = setTimeout(() => D(step + 1), 750 / speed);
    return () => clearTimeout(timer);
  }, [step, run, speed]);
  function select(i: number) {
    P(i);
    if (explore) {
      const viewed = [...new Set([...seen, i])];
      S(viewed);
      if (viewed.length === 5) finish(0);
    }
    if (debug && i === 2) finish(3);
  }
  function move(from: number, to: number) {
    if (to < 0 || to > 4) return;
    const next = [...order];
    next.splice(to, 0, next.splice(from, 1)[0]);
    O(next);
    C(false);
  }
  const correct = order.every((v, i) => i === v);
  const active = !run && pick >= 0 ? pick : (events[step]?.[0] ?? -1);
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <strong>
            <Layers /> AUTOSAR <em>Lab</em>
          </strong>
          <div className="progress">
            Module progress <progress value={done.length} max="5" />
            <b>{done.length * 20}%</b>
          </div>
        </div>
      </header>
      <main className="wrap">
        <label>
          MODULE 01 <span>/</span> CLASSIC PLATFORM
        </label>
        <h1>Headlight control</h1>
        <p>
          {
            [
              "Select each layer to learn its role in a single ECU.",
              "Toggle the switch to trace a signal through the AUTOSAR stack.",
              "Arrange the layers from application to hardware. Drag a row or use the arrows.",
              "The lamp stays dark. Read the failed trace and select the layer responsible.",
              "Test your understanding of the headlight signal path.",
            ][tab]
          }
        </p>
        <nav>
          {tabs.map((t, i) => {
            const Icon = done.includes(i) ? Check : icons[i];
            return (
              <button
                key={t}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => go(i)}
              >
                <Icon />
                {t}
              </button>
            );
          })}
        </nav>
        {tab === 4 ? (
          <Quiz />
        ) : tab === 2 ? (
          <section className="exercise">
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
                <span className="flex-1">{layers[v][0]}</span>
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
        ) : (
          <>
            <div className="panels">
              <section>
                <h3>
                  <CarFront />
                  Vehicle simulator{" "}
                  <small className={lit ? "lit" : ""}>
                    ● {lit ? "LIGHTS ON" : "LIGHTS OFF"}
                  </small>
                </h3>
                <div className="stage">
                  <VehiclePreview view="foundations" lamp={lit} />
                </div>
                {explore ? (
                  <div className="info">
                    {seen.length} / 5 layers explored
                    <button className="primary" onClick={() => go(1)}>
                      Simulate <ChevronRight />
                    </button>
                  </div>
                ) : debug ? (
                  <div className="info">
                    {pick === 2
                      ? "Correct! Restore the lamp channel mapping in IoHwAb."
                      : pick < 0
                        ? "Fault detected · Output missing"
                        : "Try again. Which layer maps the lamp channel?"}
                    <button className="primary" onClick={() => go(1)}>
                      Retest
                    </button>
                  </div>
                ) : (
                  <div className="info">
                    <Lightbulb />
                    <b>Headlight switch</b>
                    <button
                      role="switch"
                      aria-checked={target}
                      aria-label="Headlight switch"
                      disabled={busy}
                      onClick={() => {
                        P(-1);
                        B(!target);
                        D(0);
                        R(true);
                      }}
                    >
                      {target ? "ON" : "OFF"}
                      <i />
                    </button>
                  </div>
                )}
              </section>
              <section>
                <h3>
                  <Network />
                  AUTOSAR stack<small>CLASSIC</small>
                </h3>
                <Stack
                  active={debug && pick < 0 ? -1 : active}
                  select={select}
                  running={run}
                />
              </section>
            </div>
            {pick >= 0 && !debug && (
              <motion.section
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="detail"
              >
                <b>{layers[pick][0]}</b> · {layers[pick][4]}
              </motion.section>
            )}
            {!explore && (
              <section className="log">
                <h3>
                  <Terminal />
                  Signal log
                  <div className="controls">
                    {!debug && (
                      <>
                        <button onClick={() => V(speed === 1 ? 2 : 1)}>
                          {speed}×
                        </button>
                        <button
                          disabled={!busy}
                          aria-label={run ? "Pause" : "Resume"}
                          onClick={() => R(!run)}
                        >
                          {run ? <Pause /> : <Play />}
                        </button>
                        <button
                          disabled={!busy}
                          aria-label="Step"
                          onClick={() => {
                            R(step + 1 === last);
                            D(step + 1);
                            P(-1);
                          }}
                        >
                          <StepForward />
                        </button>
                        <button aria-label="Reset" onClick={reset}>
                          <RotateCcw />
                        </button>
                      </>
                    )}
                  </div>
                </h3>
                <div className="entries" aria-live="polite">
                  {step < 0 && !debug
                    ? "›  Ready. Waiting for switch input…"
                    : events
                        .slice(0, debug ? events.length : step + 1)
                        .map(([i, msg], j) => (
                          <div key={j}>
                            <span>0{j + 1}</span>
                            <b style={{ color: layers[i][3] }}>
                              {debug && j === last ? "ERROR" : layers[i][1]}
                            </b>
                            {msg}
                          </div>
                        ))
                        .reverse()}
                </div>
              </section>
            )}
          </>
        )}
        <footer>
          Conceptual simulation · Single ECU · Progress saved locally
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
