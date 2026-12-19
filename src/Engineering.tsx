import { useRef, useEffect } from "react";
import { useLab } from "./store";

export function Swimlanes({ steps, n }: { steps: string[][]; n: number }) {
  const actors = [...new Set(steps.map((x) => x[0]))];
  const x = (name: string) => 75 + actors.indexOf(name) * 132;
  const w = Math.max(330, actors.length * 132 + 20),
    h = steps.length * 47 + 44;
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = track.current;
    if (!box || !steps[n]) return;
    const center = box.querySelectorAll("circle")[n]?.getBoundingClientRect();
    if (!center) return;
    const offset =
      center.left - box.getBoundingClientRect().left + center.width / 2;
    if (offset < 64 || offset > box.clientWidth - 64)
      box.scrollBy({ left: offset - box.clientWidth / 2 });
  }, [n]);
  return (
    <div
      className="swim"
      ref={track}
      tabIndex={0}
      aria-label="Sequence diagram"
    >
      <svg
        role="img"
        aria-label="Sequence diagram in execution order"
        viewBox={"0 0 " + w + " " + h}
        style={{ minWidth: Math.min(w, 750), width: "100%", maxHeight: h + 40 }}
      >
        {actors.map((a) => (
          <g key={a}>
            <rect
              x={x(a) - 60}
              y="4"
              rx="6"
              width="120"
              height="29"
              fill="var(--dim)"
            />
            <text x={x(a)} y="23">
              {a}
            </text>
            <path
              d={"M" + x(a) + " 34V" + h}
              stroke="var(--muted)"
              strokeDasharray="4 5"
              opacity=".45"
            />
          </g>
        ))}
        {steps.map(([a], j) => {
          const start = j ? x(steps[j - 1][0]) : x(a) - 45,
            end = x(a),
            y = 62 + j * 47,
            back = end < start ? -1 : 1;
          return (
            <g
              key={j}
              style={{
                color:
                  j === n
                    ? "var(--brand)"
                    : j < n
                      ? "var(--mint)"
                      : "var(--muted)",
                transition: "color .25s",
              }}
            >
              <path
                d={
                  start === end
                    ? "M" + start + " " + (y - 12) + "h34v16h-34"
                    : "M" + start + " " + y + "H" + end
                }
                stroke="currentColor"
                strokeWidth={j === n ? 3 : 1.5}
                fill="none"
              />
              {start !== end && (
                <path
                  d={
                    "M" +
                    (end - back * 16) +
                    " " +
                    y +
                    "l" +
                    -8 * back +
                    " -5v10Z"
                  }
                  fill="currentColor"
                />
              )}
              <circle
                cx={end}
                cy={y}
                r="12"
                fill="var(--panel)"
                stroke="currentColor"
                strokeWidth="2"
              />
              <text x={end} y={y + 4} style={{ fill: "currentColor" }}>
                {j + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
const detail: Record<string, [string, string, string, number]> = {
  Com: [
    "Periodic lighting command",
    "A running group releases an eight-byte I-PDU every 50 ms. LowBeamReq occupies bit 0. Each transmission samples the most recent signal.",
    "Observe group activation, Tx mode selection and Rx deadline separately. Compare ComBitPosition on the sender and receiver before blaming CAN arbitration.",
    5,
  ],
  PduR: [
    "Gateway command routing",
    "Route LightingCmd from COM to CanIf. A PDU ID is local to an interface. The destination handle can differ numerically from the source.",
    "Compare a routing group stopped at runtime with a missing destination reference at generation. Neither requires changing the CAN identifier.",
    1,
  ],
  CanIf: [
    "Transmit the lamp request",
    "Bind a Tx PDU to standard ID 0x321, a controller and its hardware transmit handle. Inspect both controller mode and PDU mode.",
    "Check the return at Can_Write, then the Tx confirmation path. A software queue can delay submission. Do not infer reception from a successful call.",
    2,
  ],
  Can: [
    "Mailbox arbitration",
    "Queue two standard data frames with IDs 0x100 and 0x180 on separate nodes. At the first differing ID bit the transmitter sending recessive loses arbitration.",
    "Compare pending hardware requests, bus analyzer and ISR trace. Polling and interrupt processing require different integration paths.",
    15,
  ],
  CanTp: [
    "Multi-frame VIN response",
    "A 20-byte payload with normal addressing needs a first frame and two consecutive frames on Classical CAN. The receiver sends flow control.",
    "Inspect sequence number progression, block size, separation time and PduR buffer callbacks. A tester that never sends flow control can stall progress.",
    4,
  ],
  CanSM: [
    "Recover a body-network channel",
    "Request full communication and observe controller indications before enabling traffic. A bus-off indication can lead to restart and supervised recovery.",
    "Compare repeated bus-off timestamps with the configured recovery levels. Avoid forcing online flags to bypass recovery.",
    13,
  ],
  ComM: [
    "Two requesters on one channel",
    "Model ignition demand and diagnostic demand independently. Release one while the other remains active.",
    "Inspect channel mapping and inhibition. A full-communication request is separate from the indicated bus state.",
    13,
  ],
  BswM: [
    "Enable a lighting group",
    "Evaluate a rule after mode indication. In this example, start traffic only if both demand and full communication are present.",
    "Compare triggered versus repeated execution, initial mode values and immediate versus deferred arbitration. Identify conflicting action lists.",
    13,
  ],
  Rte: [
    "Transfer lamp intent",
    "Use a sender–receiver port with one boolean. Compare a local connection with a port deployed on a remote ECU.",
    "Identify generated read/write access in the runnable mapping. The last value may survive several reads. Decide whether freshness is separately signaled.",
    1,
  ],
  NvM: [
    "Persist a lamp threshold",
    "Queue a write of block 0 then cut power before completion. Compare the next ReadAll against the committed flash copy.",
    "Check the asynchronous result, RAM ownership and block descriptor. A write request and a committed record are distinct events.",
    13,
  ],
  Dem: [
    "Diagnose an open lamp",
    "Qualify three consecutive failed samples and take one snapshot. Restore the load and compare active versus stored status.",
    "This bench combines confirmation and debounce for teaching. Production confirmation depends on configured operation cycles and event rules.",
    4,
  ],
  Dcm: [
    "Read event status",
    "Issue 19 02 FF and compare the response with 19 02 01. Distinguish requested status mask from the supported mask.",
    "Check session authorization, service availability and payload length before inspecting transport segmentation.",
    4,
  ],
  Dio: [
    "Switch a lamp output",
    "Use a logical LampEnable channel with an active-high driver. Check the commanded pin and separate current feedback.",
    "A logic-high readback cannot establish whether the load is connected. Inspect the output stage and diagnostic circuit.",
    0,
  ],
  Os: [
    "Dispatch competing tasks",
    "Use a 5 ms sampling task, a 10 ms control task and a 20 ms diagnostic task.",
    "Compare preemptive scheduling to non-preemptive blocking. A budget smaller than the period does not guarantee every job completes in time.",
    3,
  ],
  E2E: [
    "Protect a cyclic request",
    "Compare profile 1 BOTH with profile 2 on the same payload. Advance the counter, introduce a gap and replay the previous frame.",
    "Keep separate state per sender and receiver. Map library status to the consumer policy rather than relying only on API success.",
    13,
  ],
  Crc: [
    "Check a known vector",
    "Compare the byte string 31 32 33 34 35 36 37 38 39 under CRC-8 J1850 and CRC-8 H2F.",
    "Expected results are 4B and DF respectively. Match byte range, initial state and final XOR before testing an arbitrary payload.",
    13,
  ],
  Xcp: [
    "Read live RPM",
    "Configure a virtual DAQ event for the RPM measurement. Compare raw bytes to the A2L conversion.",
    "Check event assignment, timestamping and rate before attributing missed samples to the control loop.",
    13,
  ],
};
export function Engineering({
  k,
  layer,
  issue,
  action,
}: {
  k: string;
  layer: string;
  issue: string;
  action: string;
}) {
  const { nav } = useLab();
  const family =
    layer === "Headers"
      ? "build"
      : layer === "Libraries"
        ? "library"
        : /Memory/.test(layer)
          ? "memory"
          : /Crypto/.test(layer)
            ? "crypto"
            : /Driver|Abstraction/.test(layer)
              ? "driver"
              : /Communication|Comm\./.test(layer)
                ? "network"
                : "system";
  const cases = {
    build: [
      "Compile the body-controller variant",
      "Check preprocessor output, section boundaries and the final map before executing code.",
      "A build-time definition has no runnable state. Compare the translation units on either side of this boundary.",
      14,
    ],
    library: [
      "Validate a component calculation",
      "Use a fixed reference input in a unit test and compare boundary values before integrating the runnable.",
      "Distinguish caller-owned state from pure calculations. Check width, scaling and input lifetime in the selected routine.",
      13,
    ],
    memory: [
      "Recover a saved vehicle setting",
      "Separate placement, logical block handling and physical completion. Interrupt the transaction and check what the next startup restores.",
      "Observe accepted, pending, completed and failed outcomes at the relevant interface. Do not assume a queued job completed.",
      13,
    ],
    crypto: [
      "Review vehicle data authenticity",
      "Trace which caller owns the trust decision and what happens if a dependency cannot provide a result.",
      "Test failure reporting with synthetic statuses. Never use real keys or enable fallback acceptance in this exercise.",
      14,
    ],
    driver: [
      "Commission an ECU channel",
      "Confirm board wiring and clock prerequisites before evaluating a transfer. Correlate one software request with a scope or analyzer observation.",
      "Compare the configured instance, the peripheral status and the consumer-visible result. A callback may follow hardware completion.",
      15,
    ],
    network: [
      "Bring up a vehicle network",
      "Capture the producer, network boundary and receiver on a common timeline. Change one route or mode at a time.",
      "Distinguish readiness, a pending request and observed data. Check channel availability before interpreting a missing callback.",
      2,
    ],
    system: [
      "Investigate ECU startup",
      "Record the first invocation after reset and which dependency makes the operation eligible. Compare startup with normal cyclic operation.",
      "Identify whether the call is synchronous, deferred or driven by an indication. Recreate a missed activation under load.",
      3,
    ],
  };
  const [name, body, deep, page] = detail[k] ?? cases[family];
  return (
    <div className="deep">
      <b>{name}</b>
      <p>
        {body} {deep}
      </p>
      <small>
        Review point · {action}. Inspect {issue}.
      </small>
      <button className="link spaced" onClick={() => nav(Number(page))}>
        Open related exercise →
      </button>
    </div>
  );
}
