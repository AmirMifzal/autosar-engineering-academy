import { Feedback, validationProps } from "./Feedback";
import { useState, useEffect } from "react";
import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  CarFront,
  ScanLine,
} from "lucide-react";
import { hex, bytes } from "./engine";
import { VehiclePreview } from "./network/VehiclePreview";
const base = {
  on: false,
  pedal: 0,
  brake: 0,
  speed: 0,
  rpm: 0,
  manual: false,
  fault: "Healthy",
  t: 0,
  cluster: 0,
  fail: false,
  stored: false,
};
type V = typeof base;
function move(v: V) {
  const speed = v.manual
    ? v.speed
    : Math.max(
        0,
        Math.min(
          230,
          v.speed + (v.on ? v.pedal * 0.007 : 0) - v.brake * 0.012 - 0.08,
        ),
      );
  const rpm = !v.on
    ? 0
    : v.manual
      ? v.rpm
      : Math.min(6900, Math.round(800 + v.pedal * 25 + (speed % 32) * 65));
  const fail = v.fault === "Gateway offline" || v.fault === "ABS silent";
  return {
    ...v,
    speed,
    rpm,
    t: v.t + 1,
    cluster: fail ? v.cluster : Math.round(speed),
    fail,
    stored: v.stored || fail,
  };
}
const nodes = ["Engine", "Transmission", "ABS", "ADAS", "BCM", "Gateway"];
const initial = [0x180, 0x200, 0x100, 0x210, 0x321, 0x401];
export function Drive() {
  const [v, V] = useState(base),
    [run, R] = useState(false),
    [ids, I] = useState(initial),
    [sel, S] = useState(2),
    [tick, T] = useState(0),
    [replay, B] = useState(false),
    [hist, H] = useState<V[]>([]),
    [memory, M] = useState("No report requested");
  const [edits, setEdits] = useState<Record<number, string>>({});
  const invalidId = (k: number) =>
    edits[k] !== undefined && !/^[0-7]?[a-f\d]{1,2}$/i.test(edits[k]);
  const [intel, E] = useState(true);
  const patch = (x: Partial<V>) => {
    B(false);
    V({ ...v, ...x });
  };
  function step() {
    if (replay) {
      const n = tick + 1;
      if (n >= hist.length) {
        R(false);
        B(false);
        return;
      }
      T(n);
      V(hist[n]);
    } else {
      const next = move(v);
      V(next);
      H([...hist.slice(-299), next]);
    }
  }
  useEffect(() => {
    if (run) {
      const id = setTimeout(step, 100);
      return () => clearTimeout(id);
    }
  });
  const speed = Math.round(v.speed);
  const values = [
    v.rpm,
    v.on ? Math.min(6, 1 + Math.floor(speed / 32)) : 0,
    speed,
    +!!(v.brake > 65),
    +v.on,
    v.cluster,
  ];
  const frames = nodes.map((name, k) => ({
    name,
    k,
    id: ids[k],
    value: values[k],
    off:
      (k === 2 && v.fault === "ABS silent") ||
      (k === 5 && v.fault === "Gateway offline"),
  }));
  const contenders = frames
    .slice(0, 4)
    .filter((f) => !f.off)
    .sort((a, b) => a.id - b.id);
  const body = frames
    .slice(4)
    .filter((f) => !f.off)
    .sort((a, b) => a.id - b.id);
  const f = frames[sel];
  const pack = (value: number) => bytes([value & 255, value >> 8]);
  const conflict = contenders[0].id === contenders[1]?.id;
  const active = sel < 4 ? contenders : body,
    leader = active[0],
    diff = leader.id ^ f.id,
    losingBit = diff ? Math.floor(Math.log2(diff)) : -1;
  return (
    <>
      <div className="actions">
        <button
          className="primary"
          onClick={() => {
            patch({ on: !v.on });
            R(true);
          }}
        >
          {v.on ? "Stop engine" : "Start engine"}
        </button>
        <button className="btn" onClick={() => R(!run)}>
          {run ? <Pause /> : <Play />}
          {run ? "Pause" : "Run"}
        </button>
        <button
          className="btn"
          onClick={() => {
            R(false);
            step();
          }}
        >
          <StepForward />
          Step
        </button>
        <button
          className="btn"
          disabled={!hist.length || replay}
          onClick={() => {
            V(hist[0]);
            T(0);
            B(true);
            R(true);
          }}
        >
          Replay
        </button>
        <button
          className="btn"
          onClick={() => {
            B(false);
            R(false);
            V(base);
            H([]);
            E(true);
            S(2);
            I(initial);
            setEdits({});
            M("No report requested");
          }}
        >
          <RotateCcw />
          Reset
        </button>
        <code>
          {replay ? "Replay · " : ""}
          {(v.t / 10).toFixed(1)} s
        </code>
      </div>
      <div className="two">
        <section>
          <h3>
            <CarFront />
            Driving inputs
          </h3>
          <div className="pad">
            <VehiclePreview view="drive" lamp={v.on} brake={v.brake > 0} />
            <div className="between">
              <h2>{speed} km/h</h2>
              <h2>{v.rpm} rpm</h2>
              <code>Gear {values[1]}</code>
            </div>
            {(["pedal", "brake", "speed", "rpm"] as const).map((k, j) => (
              <label className="line" key={k}>
                {["Accelerator", "Brake", "Speed", "RPM"][j]}
                <input
                  className="grow"
                  type="range"
                  max={[100, 100, 230, 7000][j]}
                  value={v[k]}
                  onChange={(e) =>
                    patch({ [k]: +e.target.value, manual: j > 1 })
                  }
                />
                <code>{Math.round(v[k])}</code>
              </label>
            ))}
            <div className="actions">
              <button
                className="btn"
                onClick={() => patch({ manual: !v.manual })}
              >
                {v.manual ? "Manual override" : "Pedal model"}
              </button>
              <select
                aria-label="Network fault"
                value={v.fault}
                onChange={(e) => patch({ fault: e.target.value })}
              >
                {["Healthy", "ABS silent", "Gateway offline"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </section>
        <section>
          <h3>
            <ScanLine />
            CAN arbitration
          </h3>
          <div className="pad">
            <p>
              Edit the hexadecimal IDs. Each tick releases one two-byte data
              frame per sender. Lower standard IDs win first. Select a sender to
              trace its signal.
            </p>
            {[contenders, body].map((bus, j) => (
              <div key={j}>
                <h4>
                  {j ? "Body CAN" : "Chassis CAN"} ·{" "}
                  {bus[0].id === bus[1]?.id
                    ? "ID conflict"
                    : bus[0].name + " first"}
                </h4>
                {frames.slice(j ? 4 : 0, j ? 6 : 4).map((a) => (
                  <div key={a.k} className="line">
                    <button
                      className={"grow btn " + (sel === a.k ? "brandText" : "")}
                      onClick={() => S(a.k)}
                    >
                      {a.name}
                    </button>
                    <input
                      aria-label={a.name + " CAN ID"}
                      className="id mono"
                      value={edits[a.k] ?? hex(a.id, 3)}
                      {...validationProps("can-id-" + a.k, invalidId(a.k))}
                      onChange={(e) =>
                        setEdits({ ...edits, [a.k]: e.target.value })
                      }
                      onBlur={(e) => {
                        if (invalidId(a.k)) return;
                        const id = parseInt(e.target.value, 16);
                        I(ids.map((old, j) => (j === a.k ? id : old)));
                        const next = { ...edits };
                        delete next[a.k];
                        setEdits(next);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape")
                          setEdits({ ...edits, [a.k]: hex(a.id, 3) });
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                    />
                    <code>{a.off ? " -- --" : pack(a.value)}</code>
                    {invalidId(a.k) && (
                      <Feedback id={"can-id-" + a.k}>
                        Enter an ID from 000 to 7FF. The bus still uses{" "}
                        {hex(a.id, 3)}.
                      </Feedback>
                    )}
                  </div>
                ))}
              </div>
            ))}
            <code>
              {conflict
                ? "Resolve duplicate winning IDs"
                : contenders
                    .map((a) => a.id.toString(2).padStart(11, "0"))
                    .join(" › ")}
            </code>
            <div className="kv">
              Cluster speed
              <code className={v.fail ? "danger" : "mint"}>
                {v.cluster} km/h {v.fail ? "STALE" : ""}
              </code>
            </div>
            <button
              className="btn"
              onClick={() =>
                M(
                  v.stored
                    ? (v.fail ? "Active" : "Stored") + " · speed unavailable"
                    : "No recorded event",
                )
              }
            >
              Diagnostic tester · Read
            </button>
            <p>{memory}</p>
          </div>
        </section>
      </div>
      <section>
        <h3>
          {f.name} ·{" "}
          {
            [
              "RPM",
              "Gear",
              "Wheel speed",
              "Brake warning",
              "Ignition",
              "Forwarded speed",
            ][sel]
          }
        </h3>
        <div className="pad">
          <div className="between">
            <code>
              0x{hex(f.id, 3)} · {f.id.toString(2).padStart(11, "0")}
            </code>
            <span className="brandText">
              {f.off
                ? "Transmitter silent"
                : active.filter((x) => x.id === f.id).length > 1
                  ? "Shared identifier · unresolved"
                  : losingBit < 0
                    ? "Wins first arbitration"
                    : "Defers to " + leader.name + " at ID bit " + losingBit}
            </span>
          </div>
          <p>
            At the first differing bit the dominant zero wins. The losing sender
            retries once the bus is free. Bit 10 is transmitted first.
          </p>
          <div className="between">
            <code>Raw · {pack(f.value)}</code>
            <select
              aria-label="Receiver byte order"
              value={+intel}
              onChange={(e) => E(!!+e.target.value)}
            >
              <option value="1">Rx little endian</option>
              <option value="0">Rx big endian</option>
            </select>
            <code>
              Decoded ·{" "}
              {intel ? f.value : ((f.value & 255) << 8) + (f.value >> 8)}
            </code>
          </div>
          <div className="flowstrip">
            {[
              "SW-C " + f.value,
              "RTE uint16",
              "Com " + pack(f.value),
              "PduR SDU",
              "CanIf 0x" + hex(f.id),
              f.off ? "Silent" : "Can driver",
              ...(f.off
                ? []
                : [
                    "Rx CanIf",
                    "PduR",
                    "Com " +
                      (intel
                        ? f.value
                        : ((f.value & 255) << 8) + (f.value >> 8)),
                    "RTE",
                    "Receiver",
                  ]),
            ].map((x, j) => (
              <span key={j}>{x}</span>
            ))}
          </div>
          <p>
            Separate 100 ms teaching model. Arbitration compares ready IDs on
            each bus. The gateway forwards wheel speed to the cluster. Duplicate
            identifiers need resolution. No physical dynamics, bit timing or
            retransmission model. Replay covers up to 300 samples.
          </p>
        </div>
      </section>
    </>
  );
}
