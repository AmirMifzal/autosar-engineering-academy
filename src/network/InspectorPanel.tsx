import { useEffect, useRef } from "react";
import { ChevronDown, ChevronRight, ScanLine, X } from "lucide-react";
import {
  connections,
  ecus,
  labels,
  messages,
  nodes,
  type Stage,
} from "./Scenarios";
type Props = {
  playback: import("react").ReactNode;
  open: boolean;
  selected: string;
  steps: Stage[];
  index: number;
  toggle: () => void;
  pick: (id: string) => void;
  jump: (i: number) => void;
};
export function InspectorPanel({
  open,
  selected,
  steps,
  index,
  toggle,
  pick,
  jump,
  playback,
}: Props) {
  const node = nodes[selected],
    stage = steps[index],
    m = messages[stage.frame],
    payload = m.payload.split(" ");
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [stage.frame]);
  const groups = steps
    .map((s, i) => ({ ...s, i }))
    .filter((s) => s.frame === stage.frame);
  return (
    <div className={"netInspector" + (open ? " expanded" : "")}>
      <button
        className="netHandle"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="ecu-details"
      >
        <ScanLine /> <b>Inspector</b>
        <span>
          {node.tag} · {stage.layer}
        </span>
        <ChevronDown />
      </button>
      <div className="netSheet" id="ecu-details" hidden={!open}>
        <div className="netSheetTitle">
          <ScanLine /> AUTOSAR inspector
          <button type="button" aria-label="Close inspector" onClick={toggle}>
            <X />
          </button>
        </div>
        <div className="netSheetControls netTransportRow">
          {playback}
          <small>
            {index + 1} / {steps.length}
          </small>
        </div>
        <div className="netDetails" ref={body}>
          <select
            aria-label="Inspect ECU"
            value={selected}
            onChange={(e) => pick(e.target.value)}
          >
            {ecus.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
          <div className="netRole">
            <b>{connections(selected).join(" / ")}</b> · {node.role}
          </div>
          <div className="netFrameTitle">
            <b>{m.name}</b>
            <span>{m.bus}</span>
          </div>
          <div className="netEndpoints">
            {nodes[m.from].tag} <ChevronRight /> {labels(m.to)}
          </div>
          <dl className="netMeta">
            <div>
              <dt>
                {m.bus === "CAN"
                  ? "CAN ID"
                  : m.bus === "LIN"
                    ? "Frame ID"
                    : "Endpoint"}
              </dt>
              <dd>{m.address}</dd>
            </div>
            <div>
              <dt>{m.bus === "CAN" ? "DLC" : "Length"}</dt>
              <dd>
                {payload.length}
                {m.bus !== "CAN" ? " B" : ""}
              </dd>
            </div>
            <div>
              <dt>Cycle</dt>
              <dd>{m.cycle} ms</dd>
            </div>
          </dl>
          <div className="netHex" aria-label="Hex payload">
            {payload.map((byte, i) => (
              <code key={i}>{byte}</code>
            ))}
          </div>
          <div className="netDecode">{m.signal}</div>
          <div className="netFrameTitle">
            <b>ComStack trace</b>
            <small>
              {index + 1} / {steps.length}
            </small>
          </div>
          {(["Tx", "Bus", "Rx", "Route"] as const).map((phase) => {
            const group = groups.filter((s) => s.phase === phase);
            return group.length ? (
              <div key={phase} className="netGroup">
                <span>{phase}</span>
                <div>
                  {group.map((s) => (
                    <button
                      aria-label={
                        "Step " + (s.i + 1) + " " + phase + " " + s.layer
                      }
                      key={s.i}
                      aria-current={s.i === index ? "step" : undefined}
                      className={s.i < index ? "passed" : ""}
                      onClick={() => jump(s.i)}
                    >
                      {s.layer}
                    </button>
                  ))}
                </div>
              </div>
            ) : null;
          })}
          <div className="netExplanation">
            <strong>
              {stage.phase === "Bus" ? "Physical bus" : stage.phase} ·{" "}
              {stage.layer}
            </strong>
            <div>{stage.detail}</div>
          </div>
          {new Set(steps.map((s) => s.frame)).size > 1 && (
            <div className="netLegs">
              {[...new Set(steps.map((s) => s.frame))].map((key, i) => (
                <button
                  key={key}
                  aria-pressed={stage.frame === key}
                  onClick={() => jump(steps.findIndex((s) => s.frame === key))}
                >
                  {i + 1} · {messages[key].bus}
                </button>
              ))}
            </div>
          )}
          <small>
            Educational frames and timings. Playback is slowed down. Trace shows
            logical data flow.
          </small>
        </div>
      </div>
    </div>
  );
}
