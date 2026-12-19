import { useState } from "react";
import {
  CarFront,
  Maximize2,
  Minimize2,
  Network,
  Sun,
  Power,
  Lightbulb,
  SlidersHorizontal,
  OctagonAlert,
  ChevronDown,
  ArrowRight,
  Focus,
} from "lucide-react";
import { faults, modes, state, type Fault } from "./engine";
import { useLab } from "./store";
import { VehiclePreview } from "./network/VehiclePreview";
export function FaultMenu() {
  const { i, input } = useLab();
  return (
    <label className={"select fault " + (i.fault !== "None" ? "danger" : "")}>
      <OctagonAlert />
      <select
        aria-label="Fault injection"
        value={i.fault}
        onChange={(e) => input({ fault: e.target.value as Fault })}
      >
        {faults.map((f) => (
          <option value={f} key={f}>
            {f === "None" ? "No fault" : f}
          </option>
        ))}
      </select>
      <ChevronDown />
    </label>
  );
}
function Controls() {
  const { i, s, input } = useLab();
  return (
    <section className="controls">
      <h3>
        <SlidersHorizontal />
        Input controls
      </h3>
      <div className="form">
        <div>
          <div className="field">Light switch</div>
          <div className="seg">
            {modes.map((m, n) => (
              <button
                key={m}
                className={i.mode === m ? "active" : ""}
                aria-pressed={i.mode === m}
                onClick={() => input({ mode: m })}
              >
                {n === 0 ? (
                  <Power />
                ) : n === 1 ? (
                  <span className="auto">A</span>
                ) : (
                  <Lightbulb />
                )}
                {m}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="field">
            <label htmlFor="light">Ambient light</label>
            <span className="grow" />
            <span className="read">{s.p.lux} lx</span>
          </div>
          <div className="range">
            <Sun size={14} />
            <input
              id="light"
              type="range"
              min="0"
              max="1000"
              step="10"
              style={{
                background:
                  "linear-gradient(to right,var(--brand) " +
                  s.p.lux / 10 +
                  "%,var(--line) " +
                  s.p.lux / 10 +
                  "%)",
              }}
              value={i.road ? s.p.lux : i.lux}
              onChange={(e) => input({ road: false, lux: +e.target.value })}
            />
            <Sun size={21} />
          </div>
          <button
            className="cycle"
            role="switch"
            aria-checked={i.road}
            onClick={() =>
              input({ road: !i.road, lux: Math.round(s.p.lux / 10) * 10 })
            }
          >
            <i />
            Cycle daylight
          </button>
        </div>
        <div>
          <div className="field">Fault injection</div>
          <FaultMenu />
        </div>
      </div>
    </section>
  );
}
export default function Vehicle() {
  const { s, i, nav, run } = useLab(),
    p = s.p;
  const [diagram, D] = useState(false),
    [full, F] = useState(false),
    [pins, P] = useState(true);
  return (
    <div className="hero">
      <section className={"vehicle " + (full ? "full" : "")}>
        <h3>
          <CarFront />
          Vehicle view
          <span className="grow" />
          <button
            title={diagram ? "Vehicle view" : "Network view"}
            className={"icon " + (diagram ? "chosen" : "")}
            onClick={() => D(!diagram)}
          >
            {diagram ? <CarFront /> : <Network />}
          </button>
          {!diagram && (
            <button
              title="Toggle ECU labels"
              className={"icon " + (pins ? "chosen" : "")}
              onClick={() => P(!pins)}
            >
              <Focus />
            </button>
          )}
          <button
            className="icon"
            title={full ? "Restore vehicle" : "Expand vehicle"}
            onClick={() => F(!full)}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
        </h3>
        <div className={"scene " + (p.lamp ? "glow" : "")}>
          <div className="floor" />
          {diagram ? (
            <div className="topology">
              <button onClick={() => nav(1)}>
                BCM<small>Req {+p.req}</small>
              </button>
              <div
                className={run && i.fault !== "Bus silence" ? "traffic" : ""}
              >
                <span>0x321 →</span>
                <small>← 0x322</small>
              </div>
              <button onClick={() => nav(1)}>
                FLM<small>Rx {+p.rx}</small>
              </button>
              <ArrowRight />
              <button
                onClick={() => nav(4)}
                className={p.lamp ? "brandText" : ""}
              >
                <Lightbulb />
                {state(p.lamp)}
              </button>
            </div>
          ) : (
            <div className="model">
              <VehiclePreview
                view="lighting"
                lamp={p.lamp}
                pins={pins}
                nav={nav}
              />
            </div>
          )}
        </div>
        <div className="metrics">
          <div>
            <small>Low beam</small>
            <b className={p.lamp ? "mint" : ""}>
              <i className="dot" />
              {state(p.lamp)}
            </b>
          </div>
          <div>
            <small>Lamp current</small>
            <b>{p.lamp ? "2.4" : "0.0"} A</b>
          </div>
          <div>
            <small>Rx age</small>
            <b className={p.stale ? "danger" : ""}>{p.age} ms</b>
          </div>
        </div>
      </section>
      <Controls />
    </div>
  );
}
