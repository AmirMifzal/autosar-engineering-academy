import { Engineering, Swimlanes } from "./Engineering";
import { useEffect, useState } from "react";
import {
  Bookmark,
  ArrowLeft,
  ArrowRight,
  Check,
  Play,
  Pause,
} from "lucide-react";
import inventory from "./inventory.json";
import guides from "./guides.json";
import spec from "./spec.json";
import { flows } from "./flows";
import { useLab } from "./store";
export const cp = "https://www.autosar.org/fileadmin/standards/R21-11/CP/";
export const list = cp + "AUTOSAR_TR_BSWModuleList.pdf";
const info = guides as Record<string, string[]>;
const meta = spec as Record<
  string,
  { api: Record<string, number>; cfg: Record<string, number> }
>;
const rows = inventory.slice().sort((a, b) => a[0].localeCompare(b[0]));
const link = (file: string) => (file.endsWith("pdf") ? cp + file : list);
export function Source({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children} ↗
    </a>
  );
}
export function Code({ text }: { text: string }) {
  return (
    <pre>
      {text
        .split(
          /(\/\/[^\n]*|\b(?:if|return|void|static|const|int|unsigned|enum|else|boolean)\b|\b\w+(?=\())/g,
        )
        .map((x, i) => (
          <span
            key={i}
            className={
              i % 2
                ? x.startsWith("//")
                  ? "mint"
                  : x.includes("_")
                    ? "brandText"
                    : "blue"
                : ""
            }
          >
            {x}
          </span>
        ))}
    </pre>
  );
}
export function Progress({ id }: { id: string }) {
  const { track, completed, bookmarks } = useLab();
  return (
    <div className="actions">
      <button className="btn" onClick={() => track(id)}>
        <Check />
        {completed.includes(id) ? "Completed" : "Mark complete"}
      </button>
      <button
        className={"icon " + (bookmarks.includes(id) ? "brandText" : "")}
        title="Bookmark"
        aria-pressed={bookmarks.includes(id)}
        onClick={() => track(id, true)}
      >
        <Bookmark />
      </button>
    </div>
  );
}
export function Sequence({
  steps,
  error,
  output,
}: {
  steps: string[][];
  error: string;
  output: string;
}) {
  const [n, N] = useState(0),
    [run, R] = useState(false),
    [bad, B] = useState(false);
  useEffect(() => {
    if (!run) return;
    if (n >= steps.length) {
      R(false);
      return;
    }
    const t = setTimeout(() => N(n + 1), 1300);
    return () => clearTimeout(t);
  }, [n, run, steps.length]);
  return (
    <div className="sequence">
      <div className="actions">
        <button
          className="primary"
          onClick={() => {
            if (n >= steps.length) N(0);
            R(!run);
          }}
        >
          {run ? <Pause /> : <Play />}
          {run ? "Pause" : "Animate"}
        </button>
        <button
          className="btn"
          onClick={() => {
            R(false);
            N((n + 1) % (steps.length + 1));
          }}
        >
          Step
        </button>
        <button
          className={"btn " + (bad ? "danger" : "")}
          onClick={() => B(!bad)}
        >
          {bad ? "Restore success" : "Show fault path"}
        </button>
      </div>
      <Swimlanes steps={steps} n={n} />
      <div className="flowstrip">
        {steps.map(([a], i) => (
          <button
            key={i}
            className={i === n ? "brandText" : ""}
            onClick={() => {
              N(i);
              R(false);
            }}
          >
            {a}
          </button>
        ))}
      </div>
      {steps.map(([actor, msg], j) => (
        <button
          key={j}
          className={"seq " + (j === n ? "focus" : "")}
          onClick={() => {
            N(j);
            R(false);
          }}
        >
          <code>{j + 1}</code>
          <b>{actor}</b>
          <ArrowRight />
          <span>{msg}</span>
        </button>
      ))}
      <div className={"result " + (bad ? "danger" : "mint")}>
        {bad ? "Exception · " + error : "Output · " + output}
      </div>
    </div>
  );
}
export function Processes() {
  const [n, N] = useState(Math.min(useLab.getState().unit, 20)),
    f = flows[n];
  return (
    <div className="split">
      <select
        className="picker"
        aria-label="Choose process"
        value={n}
        onChange={(e) => N(+e.target.value)}
      >
        {flows.map(({ name }, j) => (
          <option key={name} value={j}>
            {j + 1}. {name}
          </option>
        ))}
      </select>
      <section className="toc">
        {flows.map(({ name }, j) => (
          <button
            key={name}
            className={j === n ? "focus" : ""}
            onClick={() => N(j)}
          >
            <code>{String(j + 1).padStart(2, "0")}</code>
            {name}
          </button>
        ))}
      </section>
      <section className="pad">
        <div className="between">
          <small>PROCESS {n + 1} / 21</small>
          <Progress id={"flow" + n} />
        </div>
        <h2>{f.name}</h2>
        <p>
          Trigger · {f.trigger}
          <br />
          Input · {f.input}
        </p>
        <Sequence key={n} {...f} />
        <small>
          Illustrative order. The project configuration determines scheduling,
          callback context and variants.
        </small>
        <div className="actions spaced">
          {Array.from(new Set(f.steps.map((x) => x[0])))
            .filter((x) => info[x])
            .map((x) => (
              <button className="btn" key={x} onClick={() => openModule(x)}>
                {x} ↗
              </button>
            ))}
        </div>
      </section>
    </div>
  );
}
export function openModule(x: string) {
  const { nav, set } = useLab.getState();
  set({ mod: x });
  nav(11);
}
function Symbols({ k, all = false }: { k: string; all?: boolean }) {
  const m = meta[k],
    file = rows.find((x) => x[0] === k)![3];
  return (
    <>
      {(
        [
          ["API & callback symbols", m.api],
          ["Configuration names", m.cfg],
        ] as const
      ).map(([name, items]) => (
        <div key={name}>
          <h4>{name}</h4>
          <div className="symbols">
            {Object.entries(items)
              .slice(0, all ? Infinity : 10)
              .map(([n, p]) => (
                <Source key={n} href={link(file) + "#page=" + p}>
                  {n}
                </Source>
              ))}
          </div>
          {!Object.keys(items).length && (
            <small>
              No entries indexed here. Consult the linked specification or
              project contract.
            </small>
          )}
        </div>
      ))}
    </>
  );
}
export function Ask({ q, yes, no }: { q: string; yes: string; no: string }) {
  const [answer, A] = useState(""),
    [flip] = useState(() => Math.random() < 0.5);
  return (
    <div>
      <h4>{q}</h4>
      {(flip ? [yes, no] : [no, yes]).map((x) => (
        <button
          key={x}
          className={
            "choice " + (answer === x ? (x === yes ? "mint" : "danger") : "")
          }
          onClick={() => A(x)}
        >
          {x}
        </button>
      ))}
      {answer && (
        <p>
          {answer === yes
            ? "Correct. " + yes
            : "Try again. Compare the input and expected output."}
        </p>
      )}
    </div>
  );
}
function Detail({ k }: { k: string }) {
  const { advanced, set, nav } = useLab(),
    [, title, id, file, layer] = rows.find((x) => x[0] === k)!;
  const [purpose, input, action, output, issue] = info[k],
    [from, data] = input.split(","),
    [out, to] = output.split(",");
  const simple = layer === "Libraries" || layer === "Headers";
  const [config, C] = useState(true),
    [ready, R] = useState(true),
    [res, S] = useState("Waiting for input");
  const first = Object.keys(meta[k].api).find((n) => n.endsWith("_Init"));
  const setup = Object.keys(meta[k].cfg)
    .filter((s) => !s.endsWith("General"))
    .slice(0, 3);
  const example: Record<string, string> = {
    Com: "// Generated signal handle, illustrative boolean type\nboolean req = TRUE;\n(void)Com_SendSignal(LowBeamReq, &req);",
    Dio: "// Symbolic channel from project configuration\nDio_WriteChannel(LampEnable, STD_HIGH);",
    NvM: "// Keep buffer alive until asynchronous completion\nstatic unsigned char data[8];\n(void)NvM_ReadBlock(blockId, data);",
    Crc: "// Complete J1850 calculation\nuint8 crc = Crc_CalculateCRC8(data, len, 0, TRUE);",
    Dem: "(void)Dem_SetEventStatus(eventId, DEM_EVENT_STATUS_FAILED);",
  };
  return (
    <>
      <div className="between">
        <button className="link" onClick={() => set({ mod: "" })}>
          <ArrowLeft />
          Catalogue
        </button>
        <Progress id={k} />
      </div>
      <section className="pad">
        <span className="eyebrow">
          {layer} · ID {id}
        </span>
        <h2>
          {k} · {title}
        </h2>
        <p>
          {purpose}. In this example, {from} provides {data.toLowerCase()} and{" "}
          {to} needs {out.toLowerCase()}.
        </p>
        <div className="flowstrip">
          <span>{from}</span>
          <span className="brandText">{k}</span>
          <span>{to}</span>
        </div>
        <h4>Inside the boundary</h4>
        <p>
          {action}. Separating this responsibility lets {from} work without
          duplicating the details of {issue}.
        </p>
        {!advanced && (
          <button className="link" onClick={() => set({ advanced: true })}>
            Show initialization, APIs and configuration names →
          </button>
        )}
        {advanced && (
          <>
            <h4>Initialization and runtime</h4>
            <p>
              {simple
                ? "Check includes, types and build settings before the first use. No runtime state machine is assumed."
                : first
                  ? "Check " +
                    first +
                    " and its configuration references before runtime use."
                  : "Check the activation prerequisites in the source before enabling this path."}{" "}
              Inspect {data.toLowerCase()} at entry and capture{" "}
              {out.toLowerCase()} at the {to} boundary. Verify {issue}.
            </p>
            <Symbols k={k} />
          </>
        )}
        <Engineering k={k} layer={layer} issue={issue} action={action} />
        <h4>Example sequence · {data}</h4>
        <Sequence
          steps={[
            [from, data],
            [k, action],
            [to, out],
          ]}
          output={out}
          error={"Check " + issue}
        />
        <h4>Configuration and debugging</h4>
        <p>
          Lab binding · {from} → {k} → {to}.{" "}
          {setup.length
            ? "Review " + setup.join(", ") + " in the selected variant."
            : ""}{" "}
          A mismatch in {issue} can invalidate this example. Compare the
          configured binding to generated artifacts, then isolate the first
          unexpected value in the sequence.
        </p>
        <Code
          text={
            example[k] ??
            "// Teaching harness only · " +
              k +
              "\n// Input: " +
              data +
              "  Output: " +
              out +
              "\nstatic int check_" +
              k +
              "(int ready, int binding_ok) {\n  if (!ready) return -1;\n  return binding_ok ? 0 : -2;\n}"
          }
        />
        <h4>Contract simulator</h4>
        <small>
          Teaching states only. The module specification defines actual state
          and error behavior.
        </small>
        <div className="actions spaced">
          <button className="btn" onClick={() => R(!ready)}>
            Prerequisites · {ready ? "ready" : "missing"}
          </button>
          <button className="btn" onClick={() => C(!config)}>
            Binding · {config ? "matched" : "wrong"}
          </button>
          <button
            className="primary"
            onClick={() =>
              S(
                !ready
                  ? "Blocked · prerequisites missing"
                  : !config
                    ? "Mismatch · inspect " + issue
                    : "Delivered · " + out,
              )
            }
          >
            Submit {data}
          </button>
        </div>
        <p>{res}</p>
        <Ask
          q={"What is the purpose of " + k + "?"}
          yes={purpose}
          no={info[k === "Can" ? "NvM" : "Can"][0]}
        />
        <div className="actions spaced">
          <Source href={link(file)}>
            R21-11 · {file.endsWith("pdf") ? file : "BSW inventory"}
          </Source>
          <button className="link" onClick={() => nav(9)}>
            API index
          </button>
        </div>
      </section>
    </>
  );
}
export function Catalogue({ apis = false }: { apis?: boolean }) {
  const [q, Q] = useState(""),
    [group, G] = useState(""),
    [pair, P] = useState<string[]>([]);
  const { mod } = useLab();
  if (!apis && mod) return <Detail k={mod} key={mod} />;
  const filtered = rows.filter(
    ([k, t, id, , l]) =>
      (!group || l === group) &&
      [
        k,
        t,
        id,
        l,
        ...info[k],
        ...Object.keys(meta[k].api),
        ...Object.keys(meta[k].cfg),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="actions">
        <input
          type="search"
          placeholder={
            apis
              ? "Search APIs or ECUC names"
              : "Search modules, layers or functions"
          }
          value={q}
          onChange={(e) => Q(e.target.value)}
          className="grow"
        />
        <select
          aria-label="Software layer"
          value={group}
          onChange={(e) => G(e.target.value)}
        >
          <option value="">All layers</option>
          {Array.from(new Set(rows.map((x) => x[4])))
            .sort()
            .map((x) => (
              <option key={x}>{x}</option>
            ))}
        </select>
        <small>{filtered.length} entries</small>
      </div>
      {!apis ? (
        <>
          <section className="pad">
            <div className="between">
              <b>Architecture explorer</b>
              <Source href={list}>R21-11 inventory</Source>
            </div>
            {[
              ["RTE", "Rte"],
              ["Services", "Com PduR ComM Dcm Dem NvM BswM Os"],
              ["Abstraction", "CanIf EthIf LinIf IoHwAb Fee"],
              ["MCAL", "Can Eth Lin Dio Adc Mcu"],
            ].map(([l, a], j) => (
              <div className={"arch layer" + j} key={l}>
                <b>{l}</b>
                {a.split(" ").map((k) => (
                  <button key={k} onClick={() => openModule(k)}>
                    {k}
                  </button>
                ))}
              </div>
            ))}
            <small>
              Selected paths · Compare up to two entries below. LinTp shares the
              LinIf document.
            </small>
          </section>
          {pair.length > 0 && (
            <section className="pad">
              <div className="between">
                <b>Comparison</b>
                <button className="link" onClick={() => P([])}>
                  Clear
                </button>
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Module</th>
                      <th>Purpose</th>
                      <th>Input</th>
                      <th>Output</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pair.map((k) => (
                      <tr key={k}>
                        <td>{k}</td>
                        <td>{info[k][0]}</td>
                        <td>{info[k][1]}</td>
                        <td>{info[k][3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          <div className="cards">
            {filtered.map(([k, t, id, , layer]) => (
              <section key={k} className="module">
                <button onClick={() => openModule(k)}>
                  <small>
                    {layer} · {id}
                  </small>
                  <h4>{k}</h4>
                  {info[k][0]}
                </button>
                <button
                  className={"link " + (pair.includes(k) ? "mint" : "")}
                  onClick={() =>
                    P(
                      pair.includes(k)
                        ? pair.filter((x) => x !== k)
                        : [...pair.slice(-1), k],
                    )
                  }
                >
                  {pair.includes(k) ? "✓ Selected" : "+ Compare"}
                </button>
              </section>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>
            Symbol and configuration index extracted from R21-11 PDF text. Links
            point to an occurrence, which may be a usage or a generated pattern.
            Verify signatures and availability in the specification and your
            generated headers.
          </p>
          {filtered.map(([k, t]) => (
            <section className="pad" key={k}>
              <details open={!!q}>
                <summary>
                  {k} · {t} · {Object.keys(meta[k].api).length} API symbols
                </summary>
                <Symbols k={k} all />
              </details>
            </section>
          ))}
        </>
      )}
      {!filtered.length && (
        <p>No matching entries. Change the layer or search term.</p>
      )}
    </>
  );
}
