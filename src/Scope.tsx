import { useState, useEffect } from "react";
import {
  Activity,
  ListTree,
  Download,
  Maximize2,
  Minimize2,
  ScanLine,
} from "lucide-react";
import { time } from "./engine";
import { csv, useLab } from "./store";
const lines = [
  ["lux", "Ambient light", "var(--brand)"],
  ["req", "LowBeamReq", "var(--blue)"],
  ["rx", "FLM receive", "var(--purple)"],
  ["lamp", "Lamp output", "var(--teal)"],
  ["pin", "DIO output", "var(--plum)"],
  ["stale", "Timeout", "var(--caution)"],
] as const;
export function Events() {
  const { s } = useLab();
  const [filter, Q] = useState("");
  const rows = s.events.filter((v) =>
    (v.msg + v.source).toLowerCase().includes(filter.toLowerCase()),
  );
  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Filter events"
          value={filter}
          onChange={(e) => Q(e.target.value)}
        />
        <small>{rows.length} events</small>
        <span className="grow" />
        <button
          onClick={() =>
            csv("events", [
              ["ms", "Source", "Message"],
              ...rows.map((e) => [e.t, e.source, e.msg]),
            ])
          }
        >
          <Download />
          CSV
        </button>
      </div>
      <div className="scroll eventTable">
        <table>
          <thead>
            <tr>
              <th>Time (s)</th>
              <th>Source</th>
              <th>Event</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e, j) => (
              <tr key={j}>
                <td>{time(e.t)}</td>
                <td className="blue">{e.source}</td>
                <td>{e.msg}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching events.</p>}
      </div>
    </>
  );
}
export default function Scope() {
  const { s, run, set } = useLab();
  const [tab, T] = useState(0),
    [full, F] = useState(false),
    [span, W] = useState(5000),
    [cursor, H] = useState<number | null>(null),
    [shift, S] = useState(0),
    [more, M] = useState(false);
  useEffect(() => {
    if (run) {
      H(null);
      S(0);
    }
  }, [run]);
  const end = s.p.t - (run ? 0 : Math.min(shift, Math.max(0, s.p.t - span))),
    start = end - span;
  const data = s.history.filter((p) => p.t >= start && p.t <= end);
  const current =
    cursor === null
      ? data.at(-1)
      : data[
          Math.min(
            data.length - 1,
            Math.max(
              0,
              Math.round((start + cursor * span - (data[0]?.t || 0)) / 10),
            ),
          )
        ];
  const selected = more ? lines : lines.slice(0, 4);
  const point = current ?? s.p;
  const exportScope = () =>
    csv("scope", [
      ["time_ms", ...lines.map((l) => l[0])],
      ...data.map((d) => [d.t, ...lines.map((l) => +d[l[0]])]),
    ]);
  function line(key: (typeof lines)[number][0]) {
    let d = "",
      prev = -1;
    for (const p of data) {
      const y = key === "lux" ? 93 - p.lux * 0.086 : p[key] ? 20 : 79,
        x = ((p.t - start) / span) * 1000;
      if (!d) d = "M" + x + " " + y;
      else if (key === "lux") d += "L" + x + " " + y;
      else if (prev !== y) d += "H" + x + "V" + y;
      prev = y;
    }
    return d ? d + "H1000" : "";
  }
  return (
    <section className={"scope " + (full ? "full" : "")}>
      <div className="tabs">
        <button className={tab === 0 ? "sel" : ""} onClick={() => T(0)}>
          <Activity />
          Signal scope
        </button>
        <button className={tab === 1 ? "sel" : ""} onClick={() => T(1)}>
          <ListTree />
          Event trace
        </button>
        <span className="grow" />
        {!tab && (
          <>
            <button
              title="Show extra channels"
              className={"icon " + (more ? "brandText" : "")}
              onClick={() => M(!more)}
            >
              <ScanLine />
            </button>
            <select
              aria-label="Scope window"
              value={span}
              onChange={(e) => {
                W(+e.target.value);
                S(0);
              }}
            >
              {[500, 1000, 2000, 5000, 10000].map((n) => (
                <option key={n} value={n}>
                  {n / 1000} s
                </option>
              ))}
            </select>
            <button
              title="Export scope CSV"
              className="icon"
              onClick={exportScope}
            >
              <Download />
            </button>
          </>
        )}
        <button
          className="icon"
          title={full ? "Restore scope" : "Expand scope"}
          onClick={() => F(!full)}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      {tab ? (
        <Events />
      ) : (
        <>
          <div className="scopeBody">
            <div className="legend">
              {selected.map(([k, label, c]) => (
                <div key={k}>
                  <i style={{ background: c }} />
                  {label}
                  <b style={{ color: c }}>
                    {+point[k]}
                    {k === "lux" ? " lx" : ""}
                  </b>
                </div>
              ))}
            </div>
            <div
              className="plot"
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse" && !e.buttons) return;
                const r = e.currentTarget.getBoundingClientRect();
                H(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") H(null);
              }}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                H(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
                if (run) {
                  set({ run: false });
                  S(0);
                }
              }}
              title="Tap to pause and inspect"
            >
              {selected.map(([k, , c]) => {
                const d = line(k);
                return (
                  <svg
                    key={k}
                    viewBox="0 0 1000 100"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id={"fill" + k} x2="0" y2="1">
                        <stop stopColor={c} stopOpacity=".22" />
                        <stop offset="1" stopColor={c} stopOpacity=".025" />
                      </linearGradient>
                    </defs>
                    {d && (
                      <>
                        <path
                          d={
                            d +
                            "V100H" +
                            ((data[0].t - start) / span) * 1000 +
                            "Z"
                          }
                          fill={"url(#fill" + k + ")"}
                        />
                        <path
                          d={d}
                          fill="none"
                          stroke={c}
                          strokeWidth="1.8"
                          vectorEffect="non-scaling-stroke"
                        />
                      </>
                    )}
                  </svg>
                );
              })}
              <div className="axis">
                {Array.from({ length: 6 }, (_, j) => (
                  <span key={j}>
                    {((start + (j * span) / 5) / 1000).toFixed(2)}s
                  </span>
                ))}
                <span aria-hidden="true">
                  {((start + span / 2) / 1000).toFixed(2)}s
                </span>
              </div>
              {cursor !== null && (
                <div className="cursor" style={{ left: cursor * 100 + "%" }}>
                  <em
                    style={{
                      transform: cursor > 0.65 ? "translateX(-100%)" : "",
                    }}
                  >
                    {time(point.t)} s
                  </em>
                </div>
              )}
            </div>
          </div>
          {!run && (
            <label className="sampleReader">
              Inspect
              <input
                type="range"
                min={0}
                max={Math.max(0, data.length - 1)}
                value={Math.max(0, data.indexOf(point))}
                disabled={!data.length}
                onChange={(e) => H((data[+e.target.value].t - start) / span)}
              />
              <code>{time(point.t)} s</code>
            </label>
          )}
          {!run && (
            <div className="toolbar">
              <button className="btn" onClick={() => set({ run: true })}>
                Resume
              </button>
              <small>Review buffer</small>
              <input
                className="grow"
                type="range"
                aria-label="Review buffer"
                min={0}
                step={10}
                max={Math.max(0, Math.min(s.p.t, 16000) - span)}
                value={Math.max(0, Math.min(s.p.t, 16000) - span - shift)}
                onChange={(e) => S(+e.target.max - +e.target.value)}
              />
              <button
                onClick={() => {
                  H(null);
                  S(0);
                }}
              >
                Latest
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
