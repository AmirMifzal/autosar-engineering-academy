import { Feedback, validationProps } from "./Feedback";
import { useState, useEffect } from "react";
import { bytes, hex } from "./engine";
import { crc, parseHex, protect } from "./bench";
import { read, save } from "./store";
function Calc({ e2e = false }: { e2e?: boolean }) {
  const [raw, R] = useState(e2e ? "12 34 56" : "31 32 33 34 35 36 37 38 39"),
    [alg, A] = useState(0),
    [id, I] = useState(42),
    [counter, C] = useState(0),
    [prev, P] = useState(-1),
    [status, S] = useState("Awaiting frame"),
    [sent, T] = useState<number[]>([]),
    [rx, X] = useState<number[]>([]),
    [good, G] = useState(0),
    [fault, F] = useState("Healthy");
  const data = parseHex(raw),
    p2 = alg === 1,
    mod = p2 ? 16 : 15;
  const idMax = p2 ? 255 : 65535;
  const badId = !Number.isInteger(id) || id < 0 || id > idMax;
  const badCounter =
    !Number.isInteger(counter) || counter < 0 || counter >= mod;
  const result = crc(data, alg);
  function reset() {
    P(-1);
    S("Awaiting frame");
    T([]);
    X([]);
    G(0);
  }
  function cycle() {
    const n =
      (counter +
        (fault === "Missing frame" ? 1 : fault === "Wrong sequence" ? 5 : 0)) %
      mod;
    const tx = protect(data, id, n, p2),
      wire = fault === "Repeated frame" ? [...sent] : [...tx];
    if (fault === "Corrupt byte") wire[2] ^= 1;
    const delta = (wire[1] - prev + mod) % mod;
    const st =
      protect(wire.slice(2), id, wire[1], p2)[0] !== wire[0]
        ? "CRC error"
        : prev < 0
          ? "First sample"
          : delta === 0
            ? "Repeated"
            : delta === 1
              ? "OK"
              : delta === 2
                ? "OK · one lost"
                : "Wrong sequence";
    if (st !== "CRC error" && st !== "Repeated") P(wire[1]);
    G(st === "First sample" || st.startsWith("OK") ? good + 1 : 0);
    S(st + " · Δ " + (prev < 0 ? "—" : delta));
    X(wire);
    if (fault !== "Repeated frame") {
      T(tx);
      C((n + 1) % mod);
    }
  }
  return (
    <section>
      <h3>{e2e ? "Protect → channel → Check" : "CRC calculator"}</h3>
      <div className="pad">
        <div className="actions">
          <label>
            Algorithm
            <select
              value={alg}
              onChange={(e) => {
                A(+e.target.value);
                reset();
                C(0);
              }}
            >
              {(e2e
                ? ["P01 · BOTH", "P02 · constant ID list"]
                : ["CRC-8 SAE J1850", "CRC-8 H2F", "CRC-16 CCITT-FALSE"]
              ).map((a, j) => (
                <option key={a} value={j}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label className="grow">
            Payload · hex
            <input
              aria-label="Hex payload"
              {...validationProps("payload-error", !data.length)}
              className="wide mono"
              value={raw}
              onChange={(e) => R(e.target.value)}
            />
          </label>
        </div>
        {!data.length && (
          <Feedback id="payload-error">
            Enter 1 to 64 complete hex bytes, such as 12 34.
          </Feedback>
        )}
        {e2e ? (
          <>
            <div className="actions spaced">
              <label>
                Data ID · decimal
                <input
                  type="number"
                  value={Number.isNaN(id) ? "" : id}
                  {...validationProps("id-error", badId)}
                  min={0}
                  max={idMax}
                  onChange={(e) => {
                    I(e.target.valueAsNumber);
                    reset();
                  }}
                />
              </label>
              <label>
                Next counter
                <input
                  type="number"
                  min="0"
                  max={mod - 1}
                  value={Number.isNaN(counter) ? "" : counter}
                  {...validationProps("counter-error", badCounter)}
                  onChange={(e) => C(e.target.valueAsNumber)}
                />
              </label>
              <label>
                Channel
                <select value={fault} onChange={(e) => F(e.target.value)}>
                  {[
                    "Healthy",
                    "Corrupt byte",
                    "Repeated frame",
                    "Missing frame",
                    "Wrong sequence",
                  ].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <button
                disabled={
                  !data.length ||
                  badCounter ||
                  badId ||
                  (!sent.length && fault === "Repeated frame")
                }
                className="primary"
                onClick={cycle}
              >
                Send frame
              </button>
              <button
                className="btn"
                onClick={() => {
                  reset();
                  C(0);
                }}
              >
                Reset
              </button>
            </div>
            {badId && (
              <Feedback id="id-error">
                Use a decimal Data ID from 0 to {idMax}.
              </Feedback>
            )}
            {badCounter && (
              <Feedback id="counter-error">
                Use a whole counter from 0 to {mod - 1}.
              </Feedback>
            )}
            <pre>
              Protect {bytes(sent)}
              <br />
              Receive {bytes(rx)}
            </pre>
            <div className="kv">
              Profile illustration<code>{status}</code>
            </div>
            <div className="kv">
              Teaching state machine
              <code>
                {good > 1
                  ? "VALID"
                  : good
                    ? "INIT"
                    : rx.length
                      ? "INVALID"
                      : "WAIT"}
              </code>
            </div>
            <p>
              Send two healthy frames before injecting errors. Byte 0 holds CRC,
              byte 1 the counter. P01 uses both ID bytes low first with J1850
              zero initialization and zero final XOR. P02 appends the same ID
              byte for every counter in this example. The teaching monitor
              accepts a delta of 1 or 2 and requires two consecutive acceptable
              samples. It simplifies profile resynchronization and windowed E2E
              state handling.
            </p>
          </>
        ) : data.length ? (
          <>
            <h2 className="brandText">
              0x{hex(result.value, alg === 2 ? 4 : 2)}
            </h2>
            <p>
              MSB first · polynomial {["0x1D", "0x2F", "0x1021"][alg]} · initial
              all ones · {alg === 2 ? "no final XOR" : "final XOR 0xFF"}. Each
              row shows the input XOR then eight shift and conditional
              polynomial steps.
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {["Byte", "XOR", 1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.steps.map((row, j) => (
                    <tr key={j}>
                      {row.map((cell, k) => (
                        <td key={k}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
function Memory() {
  const invalid = (v: number) => !Number.isInteger(v) || v < 0 || v > 255;
  const [ram, R] = useState([120, 50]),
    [flash, F] = useState<number[][]>(() =>
      read("nv", [
        [120, crc([120]).value],
        [50, crc([50]).value],
      ]),
    ),
    [q, Q] = useState<string[]>([]),
    [msg, M] = useState("RAM defaults loaded.");
  function saveFlash(a: number[][]) {
    F(a);
    save("nv", a);
  }
  function process(jobs: string[], boot = false) {
    const r = [...ram],
      f = flash.map((x) => [...x]);
    let notes = [];
    for (const job of jobs) {
      const n = +job[1],
        ok = crc([f[n][0]]).value === f[n][1];
      if (job[0] === "W") {
        f[n] = [r[n], crc([r[n]]).value];
        notes.push("Wrote " + n);
      } else {
        r[n] = ok ? f[n][0] : [120, 50][n];
        notes.push(
          ok ? "Read " + n : "Block " + n + " CRC failed → ROM default",
        );
      }
    }
    R(r);
    saveFlash(f);
    M((boot ? "Queue discarded. " : "") + notes.join(" · "));
    Q(boot ? [] : q.slice(1));
  }
  return (
    <section>
      <h3>NvM · asynchronous block jobs</h3>
      <div className="pad">
        {ram.map((v, n) => (
          <div key={n} className="toolbar">
            <label>
              RAM {n}
              <input
                type="number"
                min="0"
                max="255"
                value={Number.isNaN(v) ? "" : v}
                {...validationProps("ram-" + n, invalid(v))}
                onChange={(e) =>
                  R(ram.map((x, k) => (k === n ? e.target.valueAsNumber : x)))
                }
              />
            </label>
            {invalid(v) && (
              <Feedback id={"ram-" + n}>
                RAM {n} needs a whole byte from 0 to 255.
              </Feedback>
            )}
            <code>
              Flash {flash[n][0]} · CRC {hex(flash[n][1])}
            </code>
            <button
              disabled={invalid(v)}
              className="btn"
              onClick={() => Q([...q, "W" + n])}
            >
              Queue write
            </button>
            <button className="btn" onClick={() => Q([...q, "R" + n])}>
              Queue read
            </button>
            <button
              className="btn"
              onClick={() =>
                saveFlash(flash.map((a, k) => (k === n ? [a[0] ^ 1, a[1]] : a)))
              }
            >
              Flip bit
            </button>
          </div>
        ))}
        <pre>
          Queue › {q.join(" → ") || "empty"}
          <br />
          {msg}
        </pre>
        <div className="actions">
          <button
            className="primary"
            disabled={
              !q.length || (q[0]?.startsWith("W") && invalid(ram[+q[0][1]]))
            }
            onClick={() => process([q[0]])}
          >
            Complete next job
          </button>
          <button
            disabled={ram.some(invalid)}
            className="btn"
            onClick={() => Q([...q, "W0", "W1"])}
          >
            WriteAll
          </button>
          <button className="btn" onClick={() => Q([...q, "R0", "R1"])}>
            ReadAll
          </button>
          <button className="btn" onClick={() => process(["R0", "R1"], true)}>
            Power cycle
          </button>
        </div>
        <p>
          Write jobs read RAM at execution. Power loss discards pending jobs and
          restores committed data. Flip one flash bit then power cycle to test
          CRC recovery. Writes here are atomic.
        </p>
      </div>
    </section>
  );
}
function Mode() {
  const [key, K] = useState(false),
    [demand, D] = useState(false),
    [ind, I] = useState(false);
  const want = key || demand;
  return (
    <section>
      <h3>BswM and ComM · rule evaluation</h3>
      <div className="pad">
        <div className="actions">
          <button className="btn" onClick={() => K(!key)}>
            Ignition · {key ? "ON" : "OFF"}
          </button>
          <button className="btn" onClick={() => D(!demand)}>
            User request · {demand ? "ON" : "OFF"}
          </button>
          <button
            className="primary"
            disabled={ind === want}
            onClick={() => I(want)}
          >
            Confirm bus mode
          </button>
        </div>
        {[
          ["ComM target", want ? "FULL" : "NO COMMUNICATION"],
          ["CanSM indication", ind ? "FULL" : "NO COMMUNICATION"],
          ["BswM rule · request AND full", String(want && ind)],
          [
            "Action list",
            want && ind
              ? "Start lighting I-PDU group"
              : "Stop lighting I-PDU group",
          ],
        ].map(([k, v]) => (
          <div key={k} className="kv">
            {k}
            <code>{v}</code>
          </div>
        ))}
        <p>
          Example policy. Change the demand and wait before confirming. A
          request and an indication are separate events. Intermediate modes and
          real network timing are omitted.
        </p>
      </div>
    </section>
  );
}
function Xcp() {
  const [on, O] = useState(false),
    [daq, D] = useState(false),
    [gain, G] = useState(50),
    [rpm, R] = useState(1800),
    [log, L] = useState<string[]>([]);
  useEffect(() => {
    if (!on || !daq) return;
    const id = setInterval(
      () =>
        L((a) =>
          [
            "DTO  " +
              bytes([1, rpm & 255, rpm >> 8, gain]) +
              "   " +
              rpm +
              " rpm · " +
              gain +
              "%",
            ...a,
          ].slice(0, 24),
        ),
      500,
    );
    return () => clearInterval(id);
  }, [on, daq, rpm, gain]);
  return (
    <section>
      <h3>XCP · virtual master</h3>
      <div className="pad">
        <div className="actions">
          <button
            className="primary"
            onClick={() => {
              D(false);
              O(!on);
              L([on ? "DISCONNECT" : "CONNECT · accepted · virtual ECU"]);
            }}
          >
            {on ? "Disconnect" : "Connect"}
          </button>
          <button className="btn" disabled={!on} onClick={() => D(!daq)}>
            {daq ? "Stop" : "Start"} DAQ
          </button>
          <label>
            Engine · {rpm} rpm
            <input
              type="range"
              value={rpm}
              min={0}
              max={7000}
              onChange={(e) => R(+e.target.value)}
            />
          </label>
          <label>
            Torque limit · {gain}%
            <input
              type="range"
              disabled={!on}
              value={gain}
              onChange={(e) => G(+e.target.value)}
            />
          </label>
        </div>
        <pre>{log.join("\n") || "Disconnected"}</pre>
        <p>
          Simulated calibration takes effect on the next sample. Example DTO
          every 500 ms · PID 01, RPM unsigned 16-bit little endian, limit
          unsigned 8-bit. No real memory access or transport.
        </p>
      </div>
    </section>
  );
}
export function Bench() {
  const [n, N] = useState(0);
  return (
    <>
      <div className="actions">
        {[
          "CRC calculator",
          "E2E protection",
          "BswM & ComM",
          "NvM storage",
          "XCP",
        ].map((x, j) => (
          <button
            key={x}
            className={j === n ? "primary" : "btn"}
            onClick={(e) => {
              N(j);
              e.currentTarget.scrollIntoView({
                block: "nearest",
                inline: "center",
              });
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {
        [
          <Calc key="crc" />,
          <Calc key="e2e" e2e />,
          <Mode />,
          <Memory />,
          <Xcp />,
        ][n]
      }
    </>
  );
}
