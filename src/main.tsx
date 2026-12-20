import { ObdPanel } from "./ObdPanel";
import { useObd, disconnect } from "./obdStore";
import { createRoot } from "react-dom/client";
import { Component, useState, useEffect, useRef, type ReactNode } from "react";
import {
  Box,
  Menu,
  Ellipsis,
  House,
  LayoutDashboard,
  BookOpen,
  Boxes,
  Milestone,
  Route,
  CarFront,
  Lightbulb,
  Radio,
  FlaskConical,
  Clock3,
  Stethoscope,
  SlidersHorizontal,
  Target,
  GraduationCap,
  Library,
  BookMarked,
  CircuitBoard,
  Layers,
  Search,
  PanelLeft,
  ChevronRight,
  Sun,
  Moon,
  Pause,
  Play,
  StepForward,
  RotateCcw,
  X,
  CheckCircle2,
} from "lucide-react";
import {
  pages,
  pageSlugs,
  pageFromHash,
  save,
  useLab,
  missions,
  playing,
} from "./store";
import Vehicle from "./Car";
import Scope from "./Scope";
import { Monitor, Diagnostics, Path } from "./Instruments";
import { Scheduler, Configuration } from "./Config";
import { Bench } from "./Experiments";
import { Drive } from "./Vehicle";
import { Catalogue, Processes, openModule } from "./Library";
import {
  Dashboard,
  Course,
  Missions,
  Quiz,
  Dictionary,
  IntegrationStudy,
  MissionBanner,
  lesson,
} from "./Study";
import inventory from "./inventory.json";
import { levels, terms } from "./course";
import { flows } from "./flows";
import old from "./foundations/lab.html?raw";
import { NetworkLab } from "./network/NetworkLab";
import "./style.css";
import "./details.css";
import "./responsive.css";
import "./identity.css";
import "./dashboard.css";
const icons = [
  Lightbulb,
  Route,
  Radio,
  Clock3,
  Stethoscope,
  SlidersHorizontal,
  Target,
  GraduationCap,
  Layers,
  Library,
  BookOpen,
  Boxes,
  Milestone,
  FlaskConical,
  CircuitBoard,
  CarFront,
  LayoutDashboard,
  BookMarked,
  Box,
];
const groups: [string, number[]][] = [
  ["Learn", [16, 10, 11, 12, 6, 7]],
  ["Engineering labs", [18, 15, 0, 2, 1, 13, 4, 3, 5]],
  ["Resources", [17, 9, 14, 8]],
];
const names = pages.map((n, j) => (j === 0 ? "Lighting control" : n));
function Foundations() {
  const frame = useRef<HTMLIFrameElement>(null);
  const light = useLab((state) => state.light);
  const advanced = useLab((state) => state.advanced);
  const observer = useRef<ResizeObserver | null>(null);
  function syncTheme() {
    const child = frame.current?.contentWindow;
    if (!child) return;
    child.document.documentElement.classList.toggle("light", light);
    child.dispatchEvent(new CustomEvent("academy-mode", { detail: advanced }));
  }
  function attach() {
    const el = frame.current;
    const root = el?.contentDocument?.getElementById("root");
    if (!el || !root) return;
    syncTheme();
    observer.current?.disconnect();
    observer.current = new ResizeObserver(() => {
      el.style.height =
        Math.ceil(root.getBoundingClientRect().height) + 1 + "px";
    });
    observer.current.observe(root);
  }
  useEffect(syncTheme, [light, advanced]);
  useEffect(() => {
    function change(event: Event) {
      const value = (event as CustomEvent).detail;
      if (typeof value !== "boolean") return;
      useLab.getState().set({ advanced: value });
      save("advanced", value);
    }
    window.addEventListener("foundation-mode", change);
    return () => {
      window.removeEventListener("foundation-mode", change);
      observer.current?.disconnect();
    };
  }, []);
  return (
    <iframe
      ref={frame}
      onLoad={attach}
      title="Single ECU training"
      srcDoc={old}
    />
  );
}
function Content({ page }: { page: number }) {
  return [
    <>
      <Vehicle />
      <Scope />
    </>,
    <Path />,
    <Monitor />,
    <Scheduler />,
    <Diagnostics />,
    <Configuration />,
    <Missions />,
    <Quiz />,
    <Foundations />,
    <Catalogue apis />,
    <Course />,
    <Catalogue />,
    <Processes />,
    <Bench />,
    <IntegrationStudy />,
    <Drive />,
    <Dashboard />,
    <Dictionary />,
    <NetworkLab />,
  ][page];
}
function Transport() {
  const lab = useLab();
  const { page, speed, set, step, reset, s } = lab;
  const run = playing(lab);
  const toggle = (next: boolean) =>
    set(page === 2 ? { canRunning: next } : { run: next });
  return (
    <div className="transport">
      <span className={run ? "mint" : "danger"}>
        <i className="dot" />
        {run ? "Live" : "Paused"}
      </span>
      <code>{(s.p.t / 1000).toFixed(2)} s</code>
      <button className="icon" title="Reset" onClick={reset}>
        <RotateCcw />
      </button>
      <button
        className="icon"
        title="Step 10 ms"
        onClick={() => {
          toggle(false);
          step(1);
        }}
      >
        <StepForward />
      </button>
      <select
        aria-label="Simulation speed"
        value={speed}
        onChange={(e) => set({ speed: +e.target.value })}
      >
        {[0.1, 0.5, 1, 2].map((v) => (
          <option key={v} value={v}>
            {v}×
          </option>
        ))}
      </select>
      <button className="primary" onClick={() => toggle(!run)}>
        {run ? <Pause /> : <Play />}
        {run ? "Pause" : page === 2 ? "Start" : "Run"}
      </button>
    </div>
  );
}
class ErrorBoundary extends Component<
  { resetKey: string; onReset: () => void; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (this.state.error && prev.resetKey !== this.props.resetKey)
      this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="card errorFallback" role="alert">
        <h2>Unable to display this workspace</h2>
        <p>{this.state.error.message || "An unexpected error occurred."}</p>
        <div className="actions">
          <button
            className="primary"
            onClick={() => {
              this.setState({ error: null });
              this.props.onReset();
            }}
          >
            Return to Dashboard
          </button>
          <button className="btn" onClick={() => location.reload()}>
            Reload page
          </button>
        </div>
      </section>
    );
  }
}
function SearchBox() {
  const { set, nav } = useLab.getState();
  const [q, Q] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const options: [string, string, () => void][] = [
    ...names.map(
      (n, j) =>
        [
          n,
          "Workspace",
          () => {
            set({ mod: "" });
            nav(j);
          },
        ] as [string, string, () => void],
    ),
    ...levels.map(
      (n, j) =>
        [n, "Level " + (j + 1), () => lesson(j)] as [
          string,
          string,
          () => void,
        ],
    ),
    ...inventory.map(
      ([k, t]) =>
        [k + " · " + t, "Module", () => openModule(k)] as [
          string,
          string,
          () => void,
        ],
    ),
    ...missions.map(
      (m, j) =>
        [
          m.title + " · " + m.topic,
          "Mission " + (j + 1),
          () => {
            set({ mod: "" });
            nav(6);
          },
        ] as [string, string, () => void],
    ),
    ...flows.map(
      (f, j) =>
        [
          f.name,
          "Process",
          () => {
            set({ mod: "", unit: j, modal: "" });
            nav(12);
          },
        ] as [string, string, () => void],
    ),
    ...Object.keys(terms).map(
      (t) =>
        [
          t,
          "Term",
          () => {
            set({ mod: "" });
            nav(17);
          },
        ] as [string, string, () => void],
    ),
  ];
  const query = q.trim().toLowerCase();
  const found = options
    .filter(([n, label]) =>
      query ? (n + " " + label).toLowerCase().includes(query) : true,
    )
    .slice(0, 20);
  const safeActive = found.length ? Math.min(active, found.length - 1) : 0;
  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-idx="${safeActive}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [safeActive]);
  return (
    <div className="overlay" onClick={() => set({ modal: "" })}>
      <section
        className="searchBox"
        role="dialog"
        aria-modal="true"
        aria-label="Search academy"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="toolbar">
          <Search />
          <input
            type="search"
            autoFocus
            placeholder="Search labs, lessons, modules, flows and terms"
            value={q}
            className="grow"
            role="combobox"
            aria-expanded="true"
            aria-controls="academy-search-list"
            aria-activedescendant={
              found.length ? "search-opt-" + safeActive : undefined
            }
            onChange={(e) => {
              Q(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => (found.length ? (i + 1) % found.length : 0));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) =>
                  found.length ? (i - 1 + found.length) % found.length : 0,
                );
              } else if (e.key === "Enter") {
                e.preventDefault();
                found[safeActive]?.[2]();
              }
            }}
          />
          <button
            className="icon"
            title="Close search"
            onClick={() => set({ modal: "" })}
          >
            <X />
          </button>
        </div>
        <div
          id="academy-search-list"
          role="listbox"
          aria-label="Search results"
          ref={listRef}
        >
          {found.map(([name, label, action], idx) => (
            <button
              id={"search-opt-" + idx}
              data-idx={idx}
              role="option"
              aria-selected={idx === safeActive}
              className={"row" + (idx === safeActive ? " active" : "")}
              key={name + label}
              onMouseEnter={() => setActive(idx)}
              onClick={action}
            >
              {name}
              <span className="grow" />
              <small>{label}</small>
            </button>
          ))}
        </div>
        {!found.length && <p>No results.</p>}
      </section>
    </div>
  );
}
function MobileBar({ page, more }: { page: number; more: () => void }) {
  const { set, nav } = useLab.getState();
  const sheet = useRef<HTMLDialogElement>(null);
  const labs = groups[1][1];
  const labels = ["Home", "Learn", "Labs", "Modules", "More"];
  const selected = labs.includes(page)
    ? 2
    : page === 16
      ? 0
      : page === 11
        ? 3
        : [10, 6, 7, 12].includes(page)
          ? 1
          : 4;
  useEffect(() => {
    const width = matchMedia("(max-width:920px)");
    const close = () => sheet.current?.close();
    width.addEventListener("change", close);
    return () => width.removeEventListener("change", close);
  }, []);
  return (
    <>
      <nav className="dock" aria-label="Quick navigation">
        {[House, BookOpen, FlaskConical, Boxes, Ellipsis].map((Icon, i) => (
          <button
            key={i}
            aria-current={i === selected ? "location" : undefined}
            aria-haspopup={i === 2 || i === 4 ? "dialog" : undefined}
            onClick={() => {
              if (i === 2) sheet.current?.showModal();
              else if (i === 4) more();
              else {
                set({ mod: "" });
                nav([16, 10, 13, 11][i]);
              }
            }}
          >
            <Icon />
            {labels[i]}
          </button>
        ))}
      </nav>
      <dialog
        className="labSheet"
        ref={sheet}
        aria-labelledby="lab-title"
        onClick={(e) => {
          if (e.target === sheet.current) sheet.current.close();
        }}
      >
        <div>
          <div className="between">
            <h2 id="lab-title">Engineering labs</h2>
            <button
              className="icon"
              aria-label="Close labs"
              onClick={() => sheet.current?.close()}
            >
              <X />
            </button>
          </div>
          <div className="labChoices">
            {labs.map((n) => {
              const Icon = icons[n];
              return (
                <button
                  key={n}
                  className={page === n ? "brandText" : ""}
                  onClick={() => {
                    sheet.current?.close();
                    nav(n);
                  }}
                >
                  <Icon />
                  {names[n]}
                </button>
              );
            })}
          </div>
        </div>
      </dialog>
    </>
  );
}

function App() {
  const page = useLab((a) => a.page),
    set = useLab((a) => a.set),
    nav = useLab((a) => a.nav),
    mission = useLab((a) => a.mission),
    modal = useLab((a) => a.modal),
    advanced = useLab((a) => a.advanced),
    light = useLab((a) => a.light),
    done = useLab((a) => a.done),
    notice = useLab((a) => a.notice),
    epoch = useLab((a) => a.epoch);
  const [mini, M] = useState(false),
    [drawer, D] = useState(false);
  const [mobile, setMobile] = useState(
    () => matchMedia("(max-width:920px)").matches,
  );
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const query = matchMedia("(max-width:920px)");
    const resize = () => {
      setMobile(query.matches);
      D(false);
    };
    query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (drawer) closeButton.current?.focus();
    return () => {
      if (drawer) menuButton.current?.focus();
    };
  }, [drawer]);
  useEffect(
    () => () => {
      if (modal) searchButton.current?.focus();
    },
    [modal],
  );
  const obdSource = useObd((s) => s.source);
  const [diagTab, setDiagTab] = useState<"autosar" | "obd">("autosar");
  useEffect(() => {
    if (mission >= 0 && page === 4) setDiagTab("autosar");
  }, [mission, page]);
  const isDiagObd = page === 4 && diagTab === "obd";
  const vehicleLab = [2, 4, 15].includes(page);
  const linked = vehicleLab && !!obdSource;
  const hideSim = page === 4 ? diagTab === "obd" : linked;
  const displayName = isDiagObd
    ? "Diagnostics · Live OBD-II Input"
    : names[page];
  useEffect(() => {
    if (!vehicleLab && obdSource)
      disconnect("OBD session closed on leaving vehicle labs.");
  }, [vehicleLab, obdSource]);
  const live = !hideSim && !linked && [0, 1, 2, 4, 5].includes(page);
  const ticking = useLab(playing) && live;
  useEffect(() => {
    if (!ticking) return;
    let accum = 0,
      last = performance.now();
    const update = () => {
      const a = useLab.getState(),
        now = performance.now();
      if (
        playing(a) &&
        a.page === page &&
        !document.hidden &&
        !(useObd.getState().source && [2, 4].includes(a.page))
      ) {
        accum += Math.min(200, now - last) * a.speed;
        const n = Math.floor(accum / 10);
        if (n > 0) {
          a.step(n);
          accum -= n * 10;
        }
      }
      last = now;
    };
    let timer: number | undefined;
    function syncTimer() {
      window.clearInterval(timer);
      last = performance.now();
      if (!document.hidden) timer = window.setInterval(update, 65);
    }
    syncTimer();
    document.addEventListener("visibilitychange", syncTimer);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", syncTimer);
    };
  }, [page, ticking]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        set({ modal: "" });
        D(false);
        document
          .querySelector<HTMLButtonElement>(".full [title^=Restore]")
          ?.click();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        D(false);
        set({ modal: "search" });
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => set({ notice: "" }), 3500);
      return () => clearTimeout(id);
    }
  }, [notice]);
  useEffect(() => {
    document.title =
      page === 16
        ? "AUTOSAR Engineering Academy"
        : displayName + " · AUTOSAR Engineering Academy";
    const slug = pageSlugs[page] ?? "dashboard";
    const targetHash = "#" + slug;
    if (location.hash !== targetHash && !(page === 16 && !location.hash)) {
      try {
        history.pushState(null, "", targetHash);
      } catch {}
    }
  }, [page, displayName]);
  useEffect(() => {
    const onHash = () => {
      const nextPage = pageFromHash(location.hash);
      if (nextPage !== useLab.getState().page) {
        set({ page: nextPage, modal: "", canRunning: false });
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const surface = light ? "#F8F9FA" : "#121212";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", light ? "#00873E" : "#121212");
    document.body.style.backgroundColor = surface;
  }, [light]);
  return (
    <div
      className={
        "academy " +
        (light ? "light " : "") +
        (mini ? "miniNav " : "") +
        (drawer ? "drawer" : "")
      }
    >
      {drawer && <div className="curtain" onClick={() => D(false)} />}
      <aside
        id="academy-menu"
        aria-label="All workspaces"
        role={mobile ? "dialog" : undefined}
        aria-modal={drawer || undefined}
        inert={(mobile && !drawer) || !!modal}
      >
        <button
          ref={closeButton}
          className="icon closeDrawer"
          aria-label="Close menu"
          onClick={() => D(false)}
        >
          <X />
        </button>
        <button
          className="brand"
          onClick={() => {
            nav(16);
            D(false);
          }}
        >
          <svg viewBox="0 0 40 40">
            <path
              fill="currentColor"
              d="M1 35L17 5H25L9 35ZM13 35L27 9L39 35H30L26 25L21 35Z"
            />
          </svg>
          <span>
            AUTOSAR<small>Engineering Academy</small>
          </span>
        </button>
        <div className="navbody">
          {groups.map(([name, items]) => (
            <div key={name}>
              <div className="group">{name}</div>
              {items.map((j) => {
                const Icon = icons[j];
                return (
                  <button
                    className={page === j ? "here" : ""}
                    aria-current={page === j ? "page" : undefined}
                    key={j}
                    title={names[j]}
                    onClick={() => {
                      D(false);
                      set({
                        mod: "",
                        unit: j === 12 ? 0 : useLab.getState().unit,
                      });
                      nav(j);
                    }}
                  >
                    <Icon />
                    <span>{names[j]}</span>
                    {j === 6 && <small>{done.length}/7</small>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <button
          className="profile"
          onClick={() => {
            nav(16);
            D(false);
          }}
        >
          <b>AE</b>
          <span>
            My workspace
            <small>
              {done.reduce((v, n) => v + missions[n].points, 0)} XP · Local
              profile
            </small>
          </span>
        </button>
      </aside>
      <div className="body" inert={drawer || !!modal}>
        <header>
          <button
            className="icon"
            ref={menuButton}
            aria-controls="academy-menu"
            aria-expanded={mobile ? drawer : !mini}
            title="Toggle sidebar"
            onClick={() => (window.innerWidth <= 920 ? D(!drawer) : M(!mini))}
          >
            {mobile ? <Menu /> : <PanelLeft />}
          </button>
          <span className="crumb">
            {isDiagObd ? "External Input" : "Classic Platform"} <ChevronRight />
          </span>
          <b className="currentName">{displayName}</b>
          <button
            className="compactBrand"
            onClick={() => nav(16)}
            aria-label="Academy home"
          >
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path
                fill="currentColor"
                d="M1 35L17 5H25L9 35ZM13 35L27 9L39 35H30L26 25L21 35Z"
              />
            </svg>
            <span>
              AUTOSAR<small>Engineering Academy</small>
            </span>
          </button>
          <span className="release">R21-11</span>
          <span className="grow" />
          <button
            className="searchButton"
            title="Search"
            ref={searchButton}
            onClick={() => set({ modal: "search" })}
          >
            <Search />
            <span>Search academy</span>
            <kbd>Ctrl K</kbd>
          </button>
          {pageSlugs[page] !== "foundations" && (
            <button
              className="level"
              title="Switch between Beginner and Advanced in Foundations, lessons and modules"
              onClick={() => {
                set({ advanced: !advanced });
                save("advanced", !advanced);
              }}
            >
              {advanced ? "Advanced" : "Beginner"}
            </button>
          )}
          <button
            className="icon themeSwitch"
            title="Toggle theme"
            aria-label={light ? "Switch to night mode" : "Switch to day mode"}
            onClick={() => {
              set({ light: !light });
              save("academyDay", !light);
            }}
          >
            {light ? <Moon /> : <Sun />}
            <span>{light ? "Night mode" : "Day mode"}</span>
          </button>
        </header>
        <main data-page={page}>
          {page !== 16 && page !== 8 && (
            <div className="between heading">
              <h1>{displayName}</h1>
              {live && <Transport />}
            </div>
          )}
          {page === 4 && (
            <div
              className="diagSwitch"
              role="tablist"
              aria-label="Diagnostics workspace mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={diagTab === "autosar"}
                className={diagTab === "autosar" ? "active" : ""}
                onClick={() => setDiagTab("autosar")}
              >
                AUTOSAR Lab (Exercises)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={diagTab === "obd"}
                className={diagTab === "obd" ? "active" : ""}
                onClick={() => setDiagTab("obd")}
              >
                Live Vehicle (OBD-II Input)
                {obdSource && <span className="diagDot" aria-hidden="true" />}
              </button>
            </div>
          )}
          {mission >= 0 && <MissionBanner key={mission} />}
          {vehicleLab && (page !== 4 || diagTab === "obd") && (
            <ObdPanel key={obdSource ?? "idle"} monitor={page === 2} />
          )}
          {!hideSim && (
            <ErrorBoundary
              resetKey={page + "-" + mission}
              onReset={() => nav(16)}
            >
              <Content
                page={page}
                key={
                  page +
                  "-" +
                  mission +
                  "-" +
                  ([2, 4].includes(page) ? epoch : 0)
                }
              />
            </ErrorBoundary>
          )}
          <footer>
            AUTOSAR Engineering Academy · R21-11 · Educational labs · Optional
            OBD-II · Local browser storage
          </footer>
        </main>
        {mobile && <MobileBar page={page} more={() => D(true)} />}
      </div>
      {modal && <SearchBox />}
      {notice && (
        <div role="status" className="toast">
          <CheckCircle2 />
          {notice}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

if (
  import.meta.env.PROD &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
) {
  window.addEventListener("load", () => {
    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker
      .register(base + "sw.js", { scope: base })
      .catch((error) => console.warn("Offline mode unavailable", error));
  });
}
