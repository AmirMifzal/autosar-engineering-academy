import { useState, useMemo, useRef, useEffect } from "react";
import {
  CircleStop,
  Gauge,
  Route,
  Play,
  Pause,
  StepForward,
  StepBack,
  RotateCcw,
  ScanLine,
  Camera,
  Orbit,
  Scan,
  ChevronDown,
} from "lucide-react";
import { Scene, presets } from "./Scene";
import { InspectorPanel } from "./InspectorPanel";
import {
  buses,
  colors,
  scenarios,
  trace,
  messages,
  nodes,
  labels,
  type Filter,
} from "./Scenarios";
import "./network.css";

const icons = [CircleStop, Gauge, Route];
const filters: Filter[] = ["All", ...buses];
export function NetworkLab() {
  const [scenario, setScenario] = useState(0),
    [sample, setSample] = useState(""),
    [index, setIndex] = useState(0);
  const [filter, setFilter] = useState<Filter>("All"),
    [xray, setXray] = useState(62),
    [preset, setPreset] = useState(0),
    [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(
      messages[scenarios[0].frames[0]].from,
    ),
    [running, setRunning] = useState(false),
    [ended, setEnded] = useState(false);
  const [open, setOpen] = useState(
    () => matchMedia("(min-width:768px)").matches,
  );
  const progress = useRef(0);
  const steps = useMemo(
    () => trace(sample ? [sample] : scenarios[scenario].frames),
    [sample, scenario],
  );
  const stage = steps[index],
    m = messages[stage.frame];
  function start(i: number) {
    setScenario(i);
    setSample("");
    setIndex(0);
    setRunning(false);
    setEnded(false);
    setFilter("All");
    progress.current = 0;
    setSelected(messages[scenarios[i].frames[0]].from);
  }
  function jump(i: number, play = false) {
    const s = steps[i];
    if (!s) {
      setEnded(true);
      setRunning(false);
      return;
    }
    progress.current = s.phase === "Bus" && !play ? 0.46 : 0;
    setEnded(false);
    setIndex(i);
    setSelected(s.focus);
    setRunning(play);
  }
  function pick(id: string, packet = false) {
    setSelected(id);
    setOpen(true);
    setRunning(false);
    if (packet) return;
    if (m.from === id || m.to.includes(id)) return;
    const match = steps.findIndex(
      (s) => messages[s.frame].to.includes(id) || messages[s.frame].from === id,
    );
    progress.current = 0;
    setEnded(false);
    const routeScenario = scenarios.findIndex(
      (s) =>
        s.frames.some((key) => messages[key].to.includes(id)) &&
        s.frames.some((key) => messages[key].from === id),
    );
    if (id === "gw" && match < 0 && routeScenario >= 0) {
      start(routeScenario);
      setSelected(id);
      setIndex(
        Math.max(
          0,
          trace(scenarios[routeScenario].frames).findIndex(
            (s) => s.phase === "Route",
          ),
        ),
      );
    } else if (match >= 0) setIndex(match);
    else {
      setSample(nodes[id].sample);
      setIndex(0);
    }
  }
  function play() {
    if (ended) jump(0, true);
    else setRunning((v) => !v);
  }
  useEffect(() => {
    const size = matchMedia("(min-width:768px)");
    function resize() {
      setOpen(size.matches);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    size.addEventListener("change", resize);
    window.addEventListener("keydown", escape);
    return () => {
      size.removeEventListener("change", resize);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  const hidden = filter !== "All" && m.bus !== filter;
  const activity =
    stage.phase === "Bus"
      ? nodes[m.from].tag + " → " + labels(m.to)
      : stage.phase === "Rx" && stage.layer === "SWC"
        ? m.result
        : stage.phase === "Route"
          ? "Gateway · CAN I-PDU → UDP"
          : null;
  const objective = sample
    ? nodes[m.from].name + " → " + labels(m.to)
    : scenarios[scenario].objective;
  const playback = (
    <>
      <button className="netPlay" onClick={play}>
        {running ? <Pause /> : ended ? <RotateCcw /> : <Play />}
        {running ? "Pause" : ended ? "Replay" : "Play"}
      </button>
      <button
        disabled={!index}
        onClick={() => jump(index - 1)}
        title="Previous step"
        aria-label="Previous step"
      >
        <StepBack />
      </button>
      <button
        disabled={index === steps.length - 1}
        onClick={() => jump(index + 1)}
        title="Next step"
        aria-label="Next step"
      >
        <StepForward />
      </button>
    </>
  );
  return (
    <div className="netLab">
      <div className="netScenarios" role="group" aria-label="Driving scenarios">
        {scenarios.map((s, i) => {
          const Icon = icons[i] ?? Route;
          return (
            <button
              key={s.title}
              aria-pressed={!sample && scenario === i}
              onClick={() => start(i)}
              title={s.objective}
            >
              <Icon />
              {s.title}
            </button>
          );
        })}
      </div>
      <div className={"netWorkspace" + (open ? " withPanel" : "")}>
        <div className="netLeft">
          <div className="netStudio">
            <div
              className="netFilters"
              aria-label="Isolate network"
              role="group"
            >
              {filters.map((f) => (
                <button
                  key={f}
                  aria-pressed={f === filter}
                  onClick={() => setFilter(f)}
                >
                  {f !== "All" && <i style={{ backgroundColor: colors[f] }} />}
                  {f}
                </button>
              ))}
            </div>
            <div className="netCamera">
              <label>
                <Camera />
                <span>{presets[preset]}</span>
                <ChevronDown />
                <select
                  aria-label="Camera preset"
                  value={preset}
                  onChange={(e) => setPreset(+e.target.value)}
                >
                  {presets.map((p, i) => (
                    <option value={i} key={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => setRevision((x) => x + 1)}
                title="Reset view"
                aria-label="Reset view"
              >
                <RotateCcw />
              </button>
            </div>
            <Scene
              {...{
                stage,
                filter,
                xray,
                selected,
                preset,
                revision,
                running,
                progress,
              }}
              onNext={() => jump(index + 1, true)}
              onPick={pick}
            />
            <div className="netReadout">
              {hidden ? (
                <button onClick={() => setFilter("All")}>
                  Show hidden {m.bus} transmission
                </button>
              ) : activity ? (
                <b>{activity}</b>
              ) : (
                <>
                  <Orbit /> Drag to orbit · Pinch or scroll to zoom
                </>
              )}
            </div>
            <div className="netXray">
              <label htmlFor="network-fade">
                <Scan /> X-ray
              </label>
              <span>Solid</span>
              <input
                type="range"
                min="0"
                max="100"
                id="network-fade"
                value={xray}
                aria-valuetext={
                  xray +
                  "% " +
                  (xray === 100
                    ? "wireframe"
                    : xray === 0
                      ? "solid"
                      : "translucent")
                }
                onChange={(e) => setXray(+e.target.value)}
              />
              <span>Wireframe</span>
              <output>{xray}%</output>
            </div>
          </div>
          <div className="netTransport">
            <div className="netObjective">
              <strong>{objective}</strong>
              <small>
                {index + 1} / {steps.length}
              </small>
            </div>
            <div className="netProgress">
              <i style={{ width: ((index + 1) * 100) / steps.length + "%" }} />
            </div>
            <div className="netTransportRow">
              {playback}
              <div className="netCurrent">
                <b>{ended ? "Complete" : stage.phase + " · " + stage.layer}</b>
                <small>{m.name}</small>
              </div>
              {!open && (
                <button
                  className="netOpen"
                  onClick={() => setOpen(true)}
                  aria-label="Open inspector"
                >
                  <ScanLine /> <span>Inspector</span>
                </button>
              )}
            </div>
            <div className="netCaption">{stage.detail}</div>
          </div>
        </div>
        <InspectorPanel
          playback={playback}
          {...{ selected, steps, index, open, pick }}
          jump={(i) => jump(i)}
          toggle={() => setOpen((v) => !v)}
        />
      </div>
      <div className="netNote">
        Illustrative Classic R21-11 network · Local simulation ·{" "}
        <a
          href="https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_PDURouter.pdf"
          target="_blank"
          rel="noreferrer"
        >
          PDU Router specification ↗
        </a>
      </div>
    </div>
  );
}
