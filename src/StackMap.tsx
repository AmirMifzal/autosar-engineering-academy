import { useEffect, useRef, useState } from "react";
import {
  Layers,
  BookOpen,
  X,
  Cable,
  Cpu,
  Blocks,
  Network,
  LibraryBig,
  FileCode2,
  CircuitBoard,
  ArrowRight,
  ArrowDown,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import inventory from "./inventory.json";
import guides from "./guides.json";
import "./stack-map.css";

// The diagram is a teaching view. Module names remain inventory keys.
// Each line is a set of peers. The "down" caption connects adjacent, visible rows.
type Line = [codes: string, caption?: string];
type Box = { name: string; lines: Line[]; weight?: number };
type Band = { name: string; kind: string; groups: Box[] };
const bands: Band[] = [
  {
    name: "Services",
    kind: "service",
    groups: [
      {
        name: "System services",
        weight: 1.8,
        lines: [["Os WdgM EcuM BswM Det Dlt Tm StbM Arti SwCluC"]],
      },
      { name: "Memory services", lines: [["NvM BndM"]] },
      { name: "Security services", lines: [["Csm KeyM IdsM"]] },
      {
        name: "Communication services",
        weight: 2,
        lines: [["Com PduR LdCom IpduM Mirror"], ["Dcm Dem FiM DoIP"]],
      },
    ],
  },
  {
    name: "",
    kind: "service",
    groups: [
      {
        name: "Mode, protection & measurement",
        lines: [["ComM Nm SecOC Xcp"]],
      },
      {
        name: "SAE J1939",
        weight: 1.4,
        lines: [["J1939Dcm J1939Nm J1939Rm J1939Tp"]],
      },
      { name: "V2X", lines: [["V2xBtp V2xFac V2xGn V2xM"]] },
    ],
  },
  {
    name: "Bus-specific services",
    kind: "bus",
    groups: [
      { name: "CAN", weight: 1.2, lines: [["CanSM CanNm CanTp CanTSyn"]] },
      {
        name: "FlexRay",
        weight: 1.3,
        lines: [["FrSM FrNm FrTp FrArTp FrTSyn"]],
      },
      { name: "LIN", weight: 1, lines: [["LinSM"]] },
      {
        name: "Ethernet & IP",
        weight: 2.2,
        lines: [
          ["EthSM EthTSyn"],
          ["Sd SomeIpTp UdpNm"],
          ["SoAd TcpIp", "down"],
        ],
      },
    ],
  },
  {
    name: "ECU abstraction",
    kind: "abstraction",
    groups: [
      { name: "Onboard devices", lines: [["WdgIf"]] },
      {
        name: "Memory hardware",
        weight: 1.65,
        lines: [["MemIf"], ["Fee Ea", "down"], ["MemAcc", "down"]],
      },
      { name: "Crypto hardware", lines: [["CryIf"]] },
      {
        name: "Communication hardware",
        weight: 2.65,
        lines: [
          ["CanIf TtcanIf FrIf LinIf EthIf"],
          ["CanTrcv FrTrcv LinTrcv EthTrcv WEthTrcv EthSwt"],
        ],
      },
      { name: "I/O hardware", weight: 1.15, lines: [["IoHwAb", "From RTE ↓"]] },
    ],
  },
  {
    name: "Microcontroller abstraction · MCAL",
    kind: "mcal",
    groups: [
      {
        name: "MCU drivers",
        lines: [["Mcu Gpt Wdg"], ["CorTst"]],
      },
      {
        name: "Memory drivers",
        weight: 1.65,
        lines: [["Mem"], ["Fls Eep"], ["FlsTst RamTst"]],
      },
      { name: "Crypto driver", lines: [["Crypto"]] },
      {
        name: "Communication drivers",
        weight: 2.65,
        lines: [["Can Ttcan Fr Lin Eth WEth Spi"]],
      },
      {
        name: "I/O drivers",
        weight: 1.15,
        lines: [["Port Dio Adc Pwm Icu Ocu"]],
      },
    ],
  },
];
const runtime: Box[] = [
  { name: "Runtime environment", lines: [["Rte"]] },
  { name: "BSW scheduler", lines: [["SchM"]] },
  {
    name: "Transformers called by the RTE",
    weight: 2,
    lines: [["ComXf E2EXf SomeIpXf"]],
  },
];
const paths = [
  [
    "All modules",
    "",
    "Select a module to preview its role or choose a trace to follow the signal.",
  ],
  [
    "Headlight",
    "Rte IoHwAb Dio",
    "Output path · A lighting SW-C requests a pin change through an I/O abstraction.",
  ],
  [
    "CAN transmit",
    "Rte Com PduR CanIf Can",
    "Transmit path · A switch request becomes a signal, a packed I-PDU and then a CAN frame.",
  ],
  [
    "Read DTCs",
    "Can CanIf CanTp PduR Dcm Dem",
    "Receive path · CanTp handles transport before PduR delivers the request to Dcm. Dcm queries Dem for stored faults.",
  ],
  [
    "MemAcc write",
    "Rte NvM MemIf Fee MemAcc Mem",
    "Flash-backed block · NvM queues a write. MemIf selects Fee, which accesses the Mem driver through MemAcc.",
  ],
  [
    "Flash write",
    "Rte NvM MemIf Fee Fls",
    "Legacy memory path · An application queues a block write through Fee to flash. Completion is asynchronous.",
  ],
] as const;
const descriptions: Record<string, string[]> = guides;

const catalogue = new Map(inventory.map((row) => [row[0], row]));
const legacy = new Set(["CorTst", "Fls", "Eep", "FlsTst", "RamTst"]);
function badge(k: string) {
  if (k.endsWith("Trcv")) return "EXT";
  if (legacy.has(k)) return "Legacy";
  if (k === "LinIf") return "incl. LinTp";
  return "";
}
const hardware = [
  ["On-chip", ["Core", "Flash", "RAM", "Timers"]],
  ["External", ["Transceivers", "Ext. Memory", "Sensors", "Actuators"]],
] as const;

function ModulePreview({
  moduleKey,
  open,
  close,
}: {
  moduleKey: string;
  open: (k: string) => void;
  close?: () => void;
}) {
  const [key, title, id, , layer] = catalogue.get(moduleKey)!;
  return (
    <div className="modulePeek">
      <div className="peekHeadline">
        <BookOpen /> Module preview
        {close && (
          <button aria-label="Close preview" onClick={close}>
            <X />
          </button>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true" className="peekData">
        <div className="peekId">
          <b>{key}</b> ID {id}
        </div>
        <strong>{title}</strong>
        {layer !== title && <small>{layer}</small>}
        <p>{descriptions[key][0]}</p>
      </div>
      <button
        className="peekOpen"
        onClick={() => {
          close?.();
          open(key);
        }}
      >
        Open lesson <ArrowRight />
      </button>
    </div>
  );
}

export function StackMap({
  entries,
  open,
  selection: [path, step],
  select,
  source,
}: {
  entries: string[][];
  open: (k: string) => void;
  selection: [number, number];
  select: (value: [number, number]) => void;
  source: string;
}) {
  const [expanded, expand] = useState(true);
  const flow = paths[path][1].split(" ").filter(Boolean);
  const active = flow[step];
  const visible = entries;
  const keys = new Set(visible.map(([key]) => key));
  const [inspected, inspect] = useState("");
  const preview = keys.has(inspected)
    ? inspected
    : active || (keys.has("CanIf") ? "CanIf" : visible[0]?.[0]);
  const rail = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const mq = matchMedia("(min-width:768px)");
    const onResize = () => {
      if (mq.matches) drawer.current?.close();
    };
    mq.addEventListener("change", onResize);
    return () => mq.removeEventListener("change", onResize);
  }, []);
  function choose(index: number, position: number) {
    inspect("");
    rail.current?.scrollTo(0, 0);
    select([index, position]);
  }
  function previewModule(k: string) {
    const position = flow.indexOf(k);
    if (position >= 0) choose(path, position);
    else {
      inspect(k);
      rail.current?.scrollTo(0, 0);
    }
    if (!matchMedia("(min-width:768px)").matches) drawer.current?.showModal();
  }
  const members = (codes: string) =>
    codes.split(" ").filter((key) => keys.has(key));
  function tile(k: string) {
    const tag = badge(k);
    return (
      <button
        type="button"
        key={k}
        title={catalogue.get(k)?.[1]}
        className="stackTile"
        aria-label={k}
        aria-description={tag || undefined}
        aria-pressed={preview === k}
        data-module={k}
        data-trace={
          flow.length ? (flow.includes(k) ? "match" : "dim") : undefined
        }
        aria-current={active === k ? "step" : undefined}
        onClick={() => previewModule(k)}
      >
        <span>{k}</span>
        {tag && (
          <span className="chipNote" data-tag={tag}>
            {tag}
          </span>
        )}
      </button>
    );
  }
  const filterGroups = (boxes: Box[]) =>
    boxes
      .map((box) => ({
        ...box,
        lines: box.lines
          .map(([codes, label], i) => ({
            items: members(codes),
            label:
              label === "down" && !members(box.lines[i - 1]?.[0] ?? "").length
                ? undefined
                : label,
          }))
          .filter((line) => line.items.length),
      }))
      .filter((box) => box.lines.length);
  type Group = ReturnType<typeof filterGroups>[number];
  const runtimes = filterGroups(runtime);
  const layers = bands
    .map((band) => ({ ...band, groups: filterGroups(band.groups) }))
    .filter((b) => b.groups.length);
  const resources = filterGroups(
    ["Libraries", "Headers"].map((name) => ({
      name,
      lines: [
        [
          visible
            .filter((row) => row[4] === name)
            .map((row) => row[0])
            .join(" "),
        ],
      ],
    })),
  );
  const groups = [
    ...runtimes.map((g) => g.name),
    ...layers.flatMap((b) => b.groups.map((g) => g.name)),
    ...(keys.has("CDD") ? ["Complex drivers"] : []),
    ...resources.map((g) => g.name),
  ];
  function box({ name, lines, weight }: Group) {
    return (
      <div
        className="stackBox"
        data-wide={lines.flatMap((line) => line.items).length > 5 || undefined}
        key={name}
        role="group"
        tabIndex={-1}
        aria-label={name}
        style={{ flexGrow: weight ?? 1 }}
      >
        <strong>
          {name === "Libraries" && <LibraryBig />}
          {name === "Headers" && <FileCode2 />}
          {name}
        </strong>
        <div className="stackLines">
          {lines.map(({ items, label }, i) => (
            <div className="stackLine" key={items[0]}>
              {label === "down"
                ? i > 0 && <ArrowDown aria-hidden="true" />
                : label && <small>{label}</small>}
              <div className="stackTiles">
                {items.map((k, index) =>
                  k === "TcpIp" && items[index - 1] === "SoAd" ? (
                    <span className="ipLink" key={k}>
                      <ArrowRight aria-hidden="true" />
                      {tile(k)}
                    </span>
                  ) : (
                    tile(k)
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  const diagram = (
    <div className="ecuMap">
      <div className="mainStack">
        <div className="stackBoundary">
          <Blocks />
          Application software components <span>SW-Cs</span>
        </div>
        {!!runtimes.length && (
          <div className="stackBand runtimeBand">
            <div className="bandName">
              <Layers /> Runtime environment · RTE
            </div>
            {runtimes.map(box)}
          </div>
        )}
        <div className="bswStack">
          {!!layers.length && (
            <div className="bswLayers">
              <div className="stackDivider">Basic software · BSW</div>
              {layers.map(({ name, kind, groups }, index) => (
                <div className={"stackBand " + kind} key={kind + name}>
                  {(name || index === 0) && (
                    <div className="bandName">
                      {kind === "mcal" ? (
                        <Cpu />
                      ) : kind === "service" ? (
                        <Layers />
                      ) : (
                        <Network />
                      )}
                      {name || "Services"}
                    </div>
                  )}
                  {groups.map(box)}
                </div>
              ))}
            </div>
          )}
          {keys.has("CDD") && (
            <div
              className="driverRail"
              role="group"
              aria-label="Complex drivers"
              tabIndex={-1}
            >
              <div className="bandName">
                <CircuitBoard />
                Complex drivers
              </div>
              <span>RTE</span>
              <i />
              {tile("CDD")}
              <i />
              <span>Hardware</span>
            </div>
          )}
        </div>
        <div className="stackBand hardwareBand">
          <div className="bandName">
            <Cpu />
            Hardware
          </div>
          {hardware.map(([zone, items]) => (
            <div className="hardwareZone" key={zone}>
              <strong>{zone}</strong>
              {items.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="resourceRail">
        <div className="railInner" ref={rail}>
          {preview && <ModulePreview moduleKey={preview} open={open} />}
          {resources.map(box)}
        </div>
      </div>
      <dialog
        className="peekDrawer"
        ref={drawer}
        aria-label="Module preview"
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        {preview && (
          <ModulePreview
            moduleKey={preview}
            open={open}
            close={() => drawer.current?.close()}
          />
        )}
      </dialog>
    </div>
  );
  return (
    <section className="pad stackMap" aria-label="Classic architecture">
      <div className="between">
        <button
          className="stackHeading"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          <Layers />
          Architecture explorer {expanded ? <ChevronUp /> : <ChevronDown />}
        </button>
        <a href={source} target="_blank" rel="noreferrer">
          R21-11 inventory ↗
        </a>
      </div>
      {expanded && (
        <>
          <div className="stackPaths">
            {paths.map(([name], i) => (
              <button
                key={name}
                aria-pressed={path === i}
                onClick={() => {
                  choose(i, 0);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="stackHint">{paths[path][2]}</div>
          {!!flow.length && (
            <div className="stackWalk">
              <div className="stackSteps">
                {flow.map((key, i) => (
                  <span key={key}>
                    {i > 0 && <ArrowRight />}
                    <button
                      aria-pressed={step === i}
                      onClick={() => choose(path, i)}
                    >
                      {i + 1} · {key}
                    </button>
                  </span>
                ))}
              </div>
              <div aria-live="polite">
                <b>{catalogue.get(active)?.[1]}</b> · {descriptions[active][0]}
              </div>
              <button className="link" onClick={() => open(active)}>
                Open {active} lesson <ArrowRight />
              </button>
            </div>
          )}
          <div className="stackSummary">
            <small aria-live="polite">
              {flow.length ? flow.length + " highlighted · " : ""}
              {visible.length} of {inventory.length} entries
            </small>
            {groups.length > 1 && (
              <select
                aria-label="Jump to group"
                value=""
                onChange={(event) => {
                  const select = event.currentTarget;
                  const group = select
                    .closest(".stackMap")
                    ?.querySelector<HTMLElement>(
                      '[role="group"][aria-label="' +
                        CSS.escape(select.value) +
                        '"]',
                    );
                  group?.focus({ preventScroll: true });
                  group?.scrollIntoView({ block: "center" });
                }}
              >
                <option value="" disabled>
                  Jump to group
                </option>
                {groups.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            )}
          </div>
          {!visible.length ? (
            <button
              className="link"
              onClick={() => {
                choose(0, 0);
              }}
            >
              No matching modules · Show all
            </button>
          ) : (
            diagram
          )}
          <div className="stackLegend">
            <span>
              <Cable /> Example route
            </span>
            <span>
              <b className="external">EXT</b> External transceiver
            </span>
            <span>
              <b className="legacy">Legacy</b> Legacy module
            </span>
            <span>
              <b>incl.</b> Included
            </span>
            <span className="stackSources">
              <a
                href="https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SRS_Transformer.pdf#page=9"
                target="_blank"
                rel="noreferrer"
              >
                Transformers ↗
              </a>
              {" · "}
              <a
                href="https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_MemoryAccess.pdf#page=7"
                target="_blank"
                rel="noreferrer"
              >
                Memory access ↗
              </a>
              {" · "}
              <a
                href="https://www.autosar.org/standards/classic-platform/"
                target="_blank"
                rel="noreferrer"
              >
                Classic Platform ↗
              </a>
            </span>
          </div>
        </>
      )}
    </section>
  );
}
