import { memo, useState } from "react";
import {
  Bluetooth,
  Activity,
  Unplug,
  TriangleAlert,
  Terminal,
  LockKeyhole,
  CirclePlay,
  ArrowRight,
  Info,
} from "lucide-react";
import { bluetooth, pids, type PID } from "./obdService";
import {
  connect,
  disconnect,
  pause,
  request,
  setTraceMode,
  useObd,
} from "./obdStore";
import { VehiclePreview } from "./network/VehiclePreview";
import "./obd.css";

function Confirm({ close }: { close: () => void }) {
  const source = useObd((s) => s.source);
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      className="obdConfirm"
      aria-labelledby="clearTitle"
      onCancel={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!e.currentTarget.checkValidity()) return;
          close();
          request("04");
        }}
      >
        <h3 id="clearTitle">
          <TriangleAlert />
          Clear {source === "Demo" ? "demo" : "vehicle"} DTCs?
        </h3>
        <p>
          {source === "Demo"
            ? "This resets the sample codes for this demo session only."
            : "Mode 04 can erase emissions codes, freeze frames and readiness data on responding ECUs. It cannot repair a fault. Save your results first. Follow the vehicle manual and use only when safely parked with the engine off."}
        </p>
        <label>
          <input type="checkbox" required />I understand and authorize one Mode
          04 request.
        </label>
        <div className="obdTools">
          <button autoFocus className="btn" type="button" onClick={close}>
            Cancel
          </button>
          <button className="obdDanger" type="submit">
            Confirm clear
          </button>
        </div>
      </form>
    </dialog>
  );
}

const mode01Trace = [
  { name: "CanDrv", highlight: false },
  { name: "CanIf", highlight: false },
  { name: "CanTp (Single Frame)", highlight: true },
  { name: "PduR", highlight: false },
  { name: "DCM", highlight: false },
  { name: "RTE / SWC Data Provider", highlight: true },
];
const mode03Trace = [
  { name: "CanDrv", highlight: false },
  { name: "CanIf", highlight: false },
  { name: "CanTp (Reassembly)", highlight: true },
  { name: "PduR", highlight: false },
  { name: "DCM", highlight: false },
  { name: "DEM", highlight: true },
];
function formatObdRaw(tx: boolean, raw: string) {
  const normalized = raw.replace(/\r\n?/g, "\n").replace(/\n+$/, "").trimStart();
  return tx ? "> " + normalized.trim() : normalized;
}
export const ObdPanel = memo(function ObdPanel({
  monitor,
}: {
  monitor: boolean;
}) {
  const {
    source,
    values,
    ready,
    log,
    action,
    traceMode,
    message,
    codes,
    paused,
  } = useObd();
  const [confirm, C] = useState(false);
  const locked = !ready || paused || !!action;
  const supported = !!bluetooth();
  const live = source === "BLE";
  const activeTrace = traceMode === "03" ? mode03Trace : mode01Trace;
  const consolePanel = (source || log.length > 0) && (
    <details open={!!source} className="obdLog">
      <summary>
        <Terminal />
        OBD console · {source ?? "Last session"} · latest first
      </summary>
      <div tabIndex={0}>
        {log.map(({ tx, raw, text }, i) => (
          <div className="obdLogRow" key={log.length - i}>
            <code className="obdRaw">{formatObdRaw(tx, raw)}</code>
            {text && <span className="obdDecoded">{text}</span>}
          </div>
        ))}
      </div>
    </details>
  );
  return (
    <section className="obd">
      <div className="obdBar">
        <h2>
          <Activity />
          OBD-II{" "}
          <small className={ready && !paused ? "obdConnected" : ""}>
            {source
              ? ready
                ? source + (paused ? " · Paused" : " · Connected")
                : "Connecting…"
              : "Vehicle link"}
          </small>
        </h2>
        <div className="obdTools">
          {source ? (
            <>
              {ready && (
                <button
                  className="btn"
                  disabled={!!action}
                  onClick={() => pause(!paused)}
                >
                  {paused ? "Resume OBD" : "Pause OBD"}
                </button>
              )}
              <button className="obdDanger" onClick={() => disconnect()}>
                <Unplug />
                Disconnect
              </button>
            </>
          ) : (
            <>
              <button
                className="primary"
                disabled={!supported}
                onClick={() => connect("BLE")}
              >
                <Bluetooth />
                Connect Vehicle (BLE)
              </button>
              <button className="btn" onClick={() => connect("Demo")}>
                <CirclePlay />
                Demo Mode
              </button>
            </>
          )}
        </div>
      </div>
      {!source && (
        <p className="obdHint">
          {supported
            ? "Park safely. Select your ELM327 BLE adapter to monitor in read-only mode."
            : "Unsupported browser — use Simulator Mode. Select Demo Mode to try the same tools."}
        </p>
      )}
      {source && (
        <div className="obdBody">
          <div className="obdSide">
            <div className="obdBadge obdBadgeExternal">
              REAL / EXTERNAL · OBD-II (SAE J1979)
            </div>
            {!monitor && <VehiclePreview view="drive" telemetry={values} />}
            <div className="obdStats">
              {(Object.keys(pids) as PID[]).map((id) => {
                const value = values[id];
                return (
                  <button
                    type="button"
                    key={id}
                    className={
                      "obdStatCard" + (traceMode === "01" ? " selected" : "")
                    }
                    title={`Show Classic AUTOSAR Mode 01 path for ${id}`}
                    onClick={() => setTraceMode("01")}
                  >
                    <small>
                      {pids[id].name} · {id}
                    </small>
                    <b>
                      {value === undefined ? "—" : Number(value.toFixed(1))}{" "}
                      <small>{pids[id].unit}</small>
                    </b>
                  </button>
                );
              })}
            </div>
            {!monitor && (
              <p>
                The engine block stays at fixed scale and glows with a pulse
                frequency proportional to RPM while a fan indicator spins inside
                the bay. Coolant shifts tint from blue to red. Wheel rings
                brighten with speed. Illustrative view only.
              </p>
            )}
            <div className="obdTools">
              <button
                className="btn"
                disabled={locked}
                onClick={() => request("03")}
              >
                {action === "03" ? "Reading…" : "Read DTCs (Mode 03)"}
              </button>
              <button className="btn" disabled={locked} onClick={() => C(true)}>
                <LockKeyhole />
                Clear DTCs (04)
              </button>
            </div>
            {message && !codes?.length && <p role="status">{message}</p>}
            {codes?.length ? (
              <div className="obdCodes">
                <TriangleAlert />
                {codes.join(" · ")}
              </div>
            ) : null}
            <p>
              {live ? "Live adapter" : "Simulated adapter"} ·{" "}
              {action === "04"
                ? "Awaiting clear response"
                : "Read-only polling"}{" "}
              · {paused ? "Last samples" : "SAE J1979"}
            </p>
            <p>
              Stay in Diagnostics, Virtual vehicle or CAN monitor to keep the
              connection. Disconnect to resume the independent simulator.
            </p>
            {consolePanel}
          </div>
          <div className="obdLearn">
            <div className="obdBadge obdBadgeSim">
              CONCEPTUAL SIMULATION · Classic AUTOSAR R21-11 Mapping
            </div>
            <div className="obdDisclaimer" role="note">
              <Info size={18} aria-hidden="true" />
              <p>
                <strong>OBD-II is NOT AUTOSAR.</strong> This external protocol
                works on older and non-AUTOSAR cars alike. The stack diagram
                below only illustrates how an AUTOSAR-compliant ECU would
                process these same requests internally.
              </p>
            </div>
            <div className="obdModeSwitch" role="tablist" aria-label="Service mapping">
              <button
                type="button"
                role="tab"
                aria-selected={traceMode === "01"}
                className={traceMode === "01" ? "active" : ""}
                onClick={() => setTraceMode("01")}
              >
                Mode 01 · Live PIDs (Single Frame)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={traceMode === "03"}
                className={traceMode === "03" ? "active" : ""}
                onClick={() => setTraceMode("03")}
              >
                Mode 03 · Stored DTCs (Multi-Frame)
              </button>
            </div>
            <h3>
              {traceMode === "03"
                ? "Classic R21-11 · Mode 03 DTC readout"
                : "Classic R21-11 · Mode 01 live PID request"}
            </h3>
            <div className="obdTrace" aria-live="polite">
              {activeTrace.map((node, i) => (
                <div key={node.name}>
                  {i > 0 && <ArrowRight aria-hidden="true" />}
                  <code className={node.highlight ? "obdTraceActive" : ""}>
                    {node.name}
                  </code>
                </div>
              ))}
            </div>
            <p>
              {traceMode === "03"
                ? "CanTp reassembles multi-frame messages (such as multi-DTC Mode 03 replies) before PduR delivers them to DCM. DCM queries DEM for stored fault records, then replies travel back down the stack."
                : "CanTp passes single frames directly to PduR without segmentation, while reassembling multi-frame messages (like multi-DTC Mode 03 replies). For live Mode 01 PIDs, DCM reads current data through RTE / SWC data providers — not DEM."}
            </p>
            <p>
              OBD-II requests differ from private OEM bus frames. Typical 11-bit
              CAN uses 0x7DF for a functional request or 0x7E0 for one ECU, with
              0x7E8 as a typical reply. The adapter usually hides CAN headers.
            </p>
            <a
              href="https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_DiagnosticCommunicationManager.pdf"
              target="_blank"
              rel="noreferrer"
            >
              AUTOSAR DCM ↗
            </a>
          </div>
        </div>
      )}
      {!source && message && (
        <p className="obdHint" role="status">
          {message}
        </p>
      )}
      {!source && consolePanel}
      {source && confirm && <Confirm close={() => C(false)} />}
    </section>
  );
});
