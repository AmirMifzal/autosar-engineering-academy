import { Feedback, validationProps } from "./Feedback";
import { segments, parseHex } from "./bench";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowLeft,
  Check,
  CircuitBoard,
  Code2,
  Download,
  Radio,
  Play,
  Pause,
  Send,
  ScanLine,
  Terminal,
  ChevronRight,
  ChevronDown,
  Stethoscope,
} from "lucide-react";
import {
  bytes,
  hex,
  time,
  state,
  dtcs,
  unpack,
  dbc,
  type Frame,
} from "./engine";
import { csv, download, useLab } from "./store";
import { FaultMenu } from "./Car";
import { Events } from "./Scope";
export function Monitor() {
  const { s, c, tx, i, mark } = useLab();
  const [id, I] = useState(0),
    [search, Q] = useState(""),
    [picked, P] = useState<Frame | null>(null),
    [raw, R] = useState("01 96 00 02 00 00 00 00");
  const [limit, setLimit] = useState(60);
  const filter = search.trim().toUpperCase();
  const frames = s.frames.filter(
    (f) => (!id || id === f.id) && (!filter || bytes(f.bytes).includes(filter)),
  );
  const f = picked ?? frames[0],
    cmd = f?.id === 801;
  const v = f && unpack(f.bytes),
    rxBit = i.fault === "Wrong Rx bit" ? 1 : c.bit;
  const valid = /^[a-fA-F\d]{16}$/.test(raw.replace(/\s/g, ""));
  function select(f: Frame) {
    if (matchMedia("(max-width: 740px)").matches)
      document
        .getElementById("frame-decoder")
        ?.scrollIntoView({ block: "start" });
    P(f);
    if (f.id === 801) mark("decoded");
  }
  return (
    <>
      <div className="two can">
        <section>
          <h3>
            <Radio />
            CAN 0 <small>500 kbit/s</small>
            <span className="grow" />
            <button
              className="btn"
              onClick={() => download("lighting.dbc", dbc)}
            >
              <Download />
              DBC
            </button>
            <button
              className="btn"
              onClick={() =>
                csv("frames", [
                  ["ms", "ID", "DLC", "Data", "Path"],
                  ...frames.map((f) => [
                    f.t,
                    "0x" + hex(f.id),
                    8,
                    bytes(f.bytes),
                    f.note,
                  ]),
                ])
              }
            >
              <Download />
              CSV
            </button>
          </h3>
          <div className="toolbar">
            <select
              aria-label="CAN identifier"
              value={id}
              onChange={(e) => {
                I(+e.target.value);
                setLimit(60);
                P(null);
              }}
            >
              <option value="0">All IDs</option>
              <option value="801">0x321 · LightingCmd</option>
              <option value="802">0x322 · LightingStatus</option>
            </select>
            <input
              placeholder="Filter hex bytes"
              type="search"
              value={search}
              onChange={(e) => {
                Q(e.target.value);
                setLimit(60);
                P(null);
              }}
            />
            <span className="grow" />
            <small>{frames.length} frames</small>
          </div>
          <div className="scroll tall" id="can-feed" key={id + "-" + search}>
            <table>
              <thead>
                <tr>
                  <th>Time (s)</th>
                  <th>ID</th>
                  <th>Data · 8 bytes</th>
                  <th>Path</th>
                </tr>
              </thead>
              <tbody>
                {frames.slice(0, limit).map((row, k) => (
                  <tr
                    key={k}
                    tabIndex={0}
                    aria-selected={row === f}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") select(row);
                    }}
                    onClick={() => select(row)}
                  >
                    <td>{time(row.t)}</td>
                    <td className={row.id === 801 ? "brandText" : "blue"}>
                      0x{hex(row.id)}
                    </td>
                    <td>{bytes(row.bytes)}</td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {frames.length > limit && (
              <button
                className="link olderFrames"
                onClick={() => setLimit(limit + 60)}
              >
                Load earlier frames
              </button>
            )}
            {!frames.length && (
              <p>
                {s.frames.length
                  ? "No matching frames in the last 600 transmissions."
                  : "Press Start to capture traffic or Step 10 ms to advance once."}
              </p>
            )}
          </div>
        </section>
        <div className="column">
          <section id="frame-decoder">
            <h3>
              <ScanLine />
              Frame decoder <span className="grow" />
              {picked ? (
                <button className="link" onClick={() => P(null)}>
                  Follow live
                </button>
              ) : (
                <small>Latest</small>
              )}
            </h3>
            {picked && (
              <button
                className="link backToFrames"
                onClick={() =>
                  document
                    .getElementById("can-feed")
                    ?.scrollIntoView({ block: "start" })
                }
              >
                ↑ Back to frames
              </button>
            )}
            {f && v ? (
              <div className="pad">
                <div className="between">
                  <b>{cmd ? "LightingCmd" : "LightingStatus"}</b>
                  <code>{time(f.t)} s</code>
                </div>
                <div className="bitrow">
                  {Array.from({ length: 8 }, (_, j) => (
                    <div
                      key={j}
                      className={
                        j === 7 ? "brandText" : cmd && j < 4 ? "blue" : ""
                      }
                    >
                      <small>b{7 - j}</small>
                      <b>{(f.bytes[0] >> (7 - j)) & 1}</b>
                    </div>
                  ))}
                </div>
                {(cmd
                  ? [
                      ["Byte 0 · b0 · LowBeamReq", +v.request],
                      ["Byte 0 · b7…4 · Counter", v.counter],
                      ["Bytes 1–2 · Intel", v.lux + " lx"],
                      ["Byte 3 · Switch", v.mode],
                      [
                        "FLM mapping · b" + rxBit,
                        +unpack(f.bytes, rxBit).request,
                      ],
                    ]
                  : [
                      ["Byte 0 · b0 · Lamp", state(Boolean(f.bytes[0] & 1))],
                      ["Byte 0 · b1 · Timeout", (f.bytes[0] >> 1) & 1],
                      ["Byte 1 · Current", (f.bytes[1] / 10).toFixed(1) + " A"],
                    ]
                ).map(([a, b]) => (
                  <div className="kv" key={a}>
                    {a}
                    <code>{b}</code>
                  </div>
                ))}
                {cmd && (
                  <button className="link" onClick={() => R(bytes(f.bytes))}>
                    Copy payload to tester ↓
                  </button>
                )}
              </div>
            ) : (
              <p>Choose a frame to decode.</p>
            )}
          </section>
          <section>
            <h3>
              <Send />
              Send test frame
            </h3>
            <div className="pad">
              <small>0x321 · Eight hexadecimal bytes</small>
              <input
                className="mono wide"
                aria-label="Payload"
                {...validationProps("frame-error", !valid)}
                value={raw}
                onChange={(e) => R(e.target.value)}
              />
              <button
                disabled={!valid}
                className="primary"
                onClick={() => {
                  tx(
                    raw
                      .replace(/\s/g, "")
                      .match(/../g)!
                      .map((b) => parseInt(b, 16)),
                  );
                  I(801);
                  Q("");
                  P(s.frames[0]);
                }}
              >
                Inject once
              </button>
              <p>
                {valid ? (
                  "Only the simulated bus is affected. Step the clock to inspect the value before the next periodic command."
                ) : (
                  <Feedback id="frame-error">
                    Enter exactly eight hex bytes, such as 01 00 00 00 00 00 00
                    00.
                  </Feedback>
                )}
              </p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
const commands = [
  ["10 01", "Default session"],
  ["10 03", "Extended session"],
  ["22 F1 90", "Read demo VIN"],
  ["19 02 FF", "Read stored DTCs"],
  ["19 02 01", "Read failed DTCs"],
  ["22 F1 00", "Read lamp & current"],
  ["22 F1 01", "Read Rx age"],
  ["14 FF FF FF", "Clear all DTCs"],
];
export function Diagnostics() {
  const { s, c, send, mark } = useLab();
  const [q, Q] = useState("19 02 FF"),
    [log, L] = useState<string[][]>([]),
    [open, O] = useState(-1);
  const [session, U] = useState("Default");
  const badRequest = !parseHex(q).length;
  function submit(query: string) {
    const q = query.toUpperCase().replaceAll(" ", "");
    const res =
      q === "1003"
        ? "50 03 00 32 01 F4"
        : q === "1001"
          ? "50 01 00 32 01 F4"
          : q.startsWith("10")
            ? "7F 10 12"
            : q === "22F190"
              ? "62 F1 90 " +
                bytes(Array.from("LAB00000000000001", (c) => c.charCodeAt(0)))
              : send(query);
    if (res.startsWith("50")) U(q === "1003" ? "Extended" : "Default");
    const note = res.startsWith("50")
      ? "Session changed"
      : q === "22F190"
        ? "Demo VIN · multi-frame transfer"
        : res.startsWith("59")
          ? res === "59 02 09"
            ? "No matching records"
            : "Status 09 = failed + confirmed · 08 = confirmed"
          : res === "54"
            ? "Memory cleared. Active faults can return."
            : res.startsWith("62 F1 00")
              ? "Lamp " +
                state(s.p.lamp) +
                " · " +
                (s.p.lamp ? "2.4" : "0.0") +
                " A"
              : res.startsWith("62 F1 01")
                ? "Age " + (s.p.age & 65535) + " ms"
                : res.startsWith("7F")
                  ? (
                      {
                        "11": "Service not supported",
                        "12": "Unsupported subfunction",
                        "13": "Incorrect length",
                        "31": "Request out of range",
                      } as Record<string, string>
                    )[res.slice(-2)]
                  : "Check format";
    L([[time(s.p.t), query, res, note], ...log].slice(0, 40));
    Q(query);
  }
  return (
    <>
      <div className="two">
        <section>
          <h3>
            <Stethoscope />
            Event memory
            <span className="grow" />
            <small>FLM · DEM</small>
          </h3>
          <div className="pad">
            <FaultMenu />
            {dtcs.map((d, j) => {
              const e = s.errors[j],
                f = e.freeze;
              return (
                <div className="dtc" key={d.code}>
                  <button
                    className="between"
                    aria-expanded={open === j}
                    onClick={() => {
                      O(open === j ? -1 : j);
                      if (f && j === 1) mark("snapshot");
                    }}
                  >
                    <code>{d.code}</code>
                    {d.name}
                    <span
                      className={
                        "tag " + (e.active ? "danger" : f ? "blue" : "mint")
                      }
                    >
                      {e.active ? "Failed" : f ? "Stored" : "Pass"}
                    </span>
                    {open === j ? <ChevronDown /> : <ChevronRight />}
                  </button>
                  <div className="segments">
                    {Array.from({ length: c.debounce }, (_, n) => (
                      <i key={n} className={n < e.count ? "fail" : ""} />
                    ))}
                  </div>
                  {open === j && (
                    <>
                      <p>{d.why}</p>
                      {f ? (
                        <div className="snapshot">
                          <b>First failure · {time(f.t)} s</b>
                          <code>
                            Req {+f.req} · Rx {+f.rx} · DIO {+f.pin} · Lamp{" "}
                            {+f.lamp} · Age {f.age} ms
                          </code>
                        </div>
                      ) : (
                        <small>No freeze frame recorded</small>
                      )}
                    </>
                  )}
                </div>
              );
            })}
            <p>
              Each bar is one failed 10 ms sample. At {c.debounce} consecutive
              samples the lab stores a snapshot. Passing clears the active flag.
              Stored records remain until cleared or reset.
            </p>
          </div>
        </section>
        <section>
          <h3>
            <Terminal />
            UDS console
            <span className="grow" />
            <button className="link" onClick={() => L([])}>
              Clear log
            </button>
          </h3>
          <div className="pad">
            <div className="actions">
              {commands.map(([a, b]) => (
                <button
                  key={a}
                  className="btn"
                  title={a}
                  onClick={() => submit(a)}
                >
                  {b}
                </button>
              ))}
            </div>
            <small>
              Session · {session} · Lab services available in both modes
            </small>
            <div className="terminal">
              {!log.length && (
                <small>Ready · Send a preset or enter a service request.</small>
              )}
              {log.map(([t, a, b, n], j) => (
                <div key={j}>
                  <small>{t} s</small>
                  <div className="blue">TX › {a}</div>
                  <div className={b.startsWith("7F") ? "danger" : "mint"}>
                    RX ‹ {b}
                  </div>
                  <small>{n}</small>
                  {parseHex(b).length > 0 && (
                    <details>
                      <summary>CAN transport</summary>
                      {segments(parseHex(b)).map((frame, k) => (
                        <div key={k}>{frame}</div>
                      ))}
                    </details>
                  )}
                </div>
              ))}
            </div>
            <form
              className="line"
              onSubmit={(e) => {
                e.preventDefault();
                if (!badRequest) submit(q);
              }}
            >
              <input
                className="mono grow"
                maxLength={50}
                aria-label="UDS request"
                {...validationProps("request-error", badRequest)}
                value={q}
                onChange={(e) => Q(e.target.value.toUpperCase())}
              />
              <button className="primary" disabled={badRequest}>
                <Send />
                Send
              </button>
            </form>
            {badRequest && (
              <Feedback id="request-error">
                Enter complete hexadecimal byte pairs, such as 19 02 FF.
              </Feedback>
            )}
            <p>
              Illustrative normal addressing, immediate flow control, no padding
              or timing. Example DTCs and session policy.
            </p>
          </div>
        </section>
      </div>
      <section>
        <h3>
          <Activity />
          Event trace
        </h3>
        <Events />
      </section>
    </>
  );
}
export function Path() {
  const { s, c, i, mark, proof, mission } = useLab(),
    p = s.p;
  const [hop, H] = useState(0),
    [auto, A] = useState(false);
  const last = s.frames.find((f) => f.id === 801);
  const path = [
    [
      "BCM",
      "LightControl",
      "SWC",
      p.mode + " · " + p.lux + " lx",
      "The runnable reads the switch and ambient sensor. Auto keeps the previous request between the two thresholds.",
      "if (mode == AUTO) {\n  if (lux < " +
        c.dark +
        ") req = TRUE;\n  if (lux > " +
        c.bright +
        ") req = FALSE;\n} else { req = (mode == ON); }",
    ],
    [
      "BCM",
      "Sender port",
      "RTE",
      "Req = " + Number(p.req),
      "The generated sender interface transfers the application value to its configured communication path.",
      "Rte_Write_P_Light_LowBeamReq(req);",
    ],
    [
      "BCM",
      "Signal packing",
      "COM",
      "0x321 · " + c.period + " ms",
      "COM packs the boolean into bit 0 of the cyclic command. A new value can wait for the next transmission.",
      "Com_SendSignal(LowBeamReq, &req);\n/* periodic I-PDU transmission */",
    ],
    [
      "BCM",
      "Routing & CAN",
      "PduR → CanIf",
      i.fault === "Bus silence" ? "Suppressed" : "CAN 0",
      "The PDU router forwards the I-PDU to the CAN interface. The CAN driver deals with the hardware.",
      "PduR_ComTransmit(CmdPdu, &info);\nCanIf_Transmit(CmdTx, &info);\nCan_Write(Hth, &canPdu);",
    ],
    [
      "BUS",
      "LightingCmd",
      "CAN",
      last ? bytes(last.bytes) : "No frames",
      "The scope models a fixed " +
        c.delay +
        " ms delay and an eight-byte command. This is the latest transmitted payload, even if routing has since stopped.",
      "ID 0x321  DLC 8\n" + (last ? bytes(last.bytes) : "—"),
    ],
    [
      "FLM",
      "Receive route",
      "CanIf → PduR",
      i.fault === "Route disabled" ? "Blocked" : s.rxCount + " received",
      "The receiving CAN interface identifies the Rx PDU. The router passes its payload to COM.",
      "CanIf_RxIndication(&mailbox, &info);\nPduR_CanIfRxIndication(CmdRx, &info);\nCom_RxIndication(CmdPdu, &info);",
    ],
    [
      "FLM",
      "Receive port",
      "COM → RTE",
      p.stale
        ? "Timeout"
        : "Rx bit " +
          (i.fault === "Wrong Rx bit" ? 1 : c.bit) +
          " = " +
          Number(p.rx),
      "COM unpacks the receiver bit. This lab substitutes OFF at the configured deadline. Raw Rx on the scope retains the last unpacked value.",
      "Rte_Read_R_Light_LowBeamReq(&cmd);\n/* effective cmd = " +
        Number(p.pin) +
        " */",
    ],
    [
      "FLM",
      "Lamp driver",
      "SWC → IoHwAb → DIO",
      p.lamp ? "2.4 A" : "0 A",
      "The FLM runnable requests the output through the RTE and I/O abstraction. A high pin with zero current indicates a load fault.",
      "Rte_Call_Lamp_Set(cmd);\nDio_WriteChannel(LampEn, level);\n/* monitor load current */",
    ],
  ];
  useEffect(() => {
    const route = document.querySelector<HTMLElement>(".route");
    const card = route?.querySelector<HTMLElement>(".focus");
    if (route && card && route.scrollWidth > route.clientWidth) {
      const delta =
        card.getBoundingClientRect().left - route.getBoundingClientRect().left;
      route.scrollBy({
        left: delta + (card.offsetWidth - route.clientWidth) / 2,
      });
    }
    mark("hop" + hop);
    if (!auto) return;
    if (hop === 7) {
      A(false);
      return;
    }
    const t = setTimeout(() => H(hop + 1), 2000);
    return () => clearTimeout(t);
  }, [hop, auto, mission]);
  const [ecu, title, layer, val, desc, code] = path[hop];
  return (
    <div className="two">
      <section>
        <h3>
          <CircuitBoard />
          Command route
          <span className="grow" />
          <button
            className="btn"
            onClick={() => {
              if (hop === 7) H(0);
              A(!auto);
            }}
          >
            {auto ? <Pause /> : <Play />}Tour
          </button>
        </h3>
        <div className="route">
          {path.map(([e, t, l, v], j) => (
            <button
              key={j}
              aria-current={hop === j ? "step" : undefined}
              className={hop === j ? "focus" : ""}
              onClick={() => {
                H(j);
                A(false);
              }}
            >
              <span
                className={
                  "tag " + (j < 4 ? "brandText" : j === 4 ? "mint" : "blue")
                }
              >
                {e}
              </span>
              <span>
                {t}
                <small>{l}</small>
              </span>
              <code>{v}</code>
              {proof.includes("hop" + j) ? <Check /> : <ChevronRight />}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>
          <Code2 />
          Hop {hop + 1} / 8
        </h3>
        <div className="pad">
          <span className="eyebrow">
            {ecu} · {layer}
          </span>
          <h2>{title}</h2>
          <p>{desc}</p>
          <div className="kv">
            Live value<code className="brandText">{val}</code>
          </div>
          <pre>{code}</pre>
          <small>
            Illustrative calls · live signals update independently of the tour.
          </small>
          <div className="between spaced">
            <button
              className="btn"
              disabled={!hop}
              onClick={() => {
                A(false);
                H(hop - 1);
              }}
            >
              <ArrowLeft />
              Back
            </button>
            <button
              className="primary"
              onClick={() => {
                A(false);
                H((hop + 1) % 8);
              }}
            >
              {hop === 7 ? "Start over" : "Next hop"}
              <ArrowRight />
            </button>
          </div>
          <hr />
          <FaultMenu />
        </div>
      </section>
    </div>
  );
}
