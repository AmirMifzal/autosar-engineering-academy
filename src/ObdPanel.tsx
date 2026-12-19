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
} from "lucide-react";
import { bluetooth, pids, type PID } from "./obdService";
import { connect, disconnect, pause, request, useObd } from "./obdStore";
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

const trace = ["CanDrv", "CanIf", "CanTp", "PduR", "DCM", "DEM"];
export const ObdPanel = memo(function ObdPanel({
  monitor,
}: {
  monitor: boolean;
}) {
  const { source, values, ready, log, action, message, codes, paused } =
    useObd();
  const [confirm, C] = useState(false);
  const locked = !ready || paused || !!action;
  const supported = !!bluetooth();
  const live = source === "BLE";
  const consolePanel = (source || log.length > 0) && (
    <details open={!!source} className="obdLog">
      <summary>
        <Terminal />
        OBD console · {source ?? "Last session"} · latest first
      </summary>
      <div tabIndex={0}>
        {log.map(({ tx, raw, text }, i) => (
          <div key={log.length - i}>
            <code>
              {tx ? "> " : ""}
              {raw.trim().replace(/\r\n?/g, "\n")}
            </code>
            <span>{text}</span>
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
            {!monitor && <VehiclePreview view="drive" telemetry={values} />}
            <div className="obdStats">
              {(Object.keys(pids) as PID[]).map((id) => {
                const value = values[id];
                return (
                  <div key={id}>
                    <small>
                      {pids[id].name} · {id}
                    </small>
                    <b>
                      {value === undefined ? "—" : Number(value.toFixed(1))}{" "}
                      <small>{pids[id].unit}</small>
                    </b>
                  </div>
                );
              })}
            </div>
            {!monitor && (
              <p>
                The engine highlight pulses with RPM. Coolant shifts the tint
                from blue to red. Wheel rings brighten with speed. Illustrative
                scale only.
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
              connection. Disconnect to return to local exercises.
            </p>
          </div>
          <div className="obdLearn">
            {consolePanel}
            <h3>Classic R21-11 · Diagnostic request</h3>
            <div className="obdTrace">
              {trace.map((name, i) => (
                <div key={name}>
                  {i > 0 && <ArrowRight />}
                  <code>{name}</code>
                </div>
              ))}
            </div>
            <p>
              On CAN, CanTp reassembles segmented messages before PduR delivers
              them to DCM. DCM can query DEM for stored faults. Replies travel
              back through the stack. This is an example ECU path.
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
