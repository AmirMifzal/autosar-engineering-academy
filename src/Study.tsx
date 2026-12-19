import basicQuestions from "./quiz.json";
import { useRef, useEffect, useState } from "react";
import {
  Box,
  BookOpen,
  Zap,
  Radio,
  Route,
  Stethoscope,
  ArrowUpRight,
  Trophy,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Bookmark,
  Check,
  Layers,
  Activity,
  Cpu,
  Network,
  Target,
  CarFront,
  Download,
  Upload,
} from "lucide-react";
import {
  useLab,
  missions,
  save,
  pages,
  exportProgress,
  importProgress,
} from "./store";
import { levels, lessons, practice, terms } from "./course";
import { flows } from "./flows";
import { Progress, Ask, Source, Code, cp, openModule } from "./Library";
import { VehiclePreview } from "./network/VehiclePreview";

const id = (l: number, u: number) => "lesson-" + l + "-" + u;
export function lesson(l: number, u = 0) {
  const { set, nav } = useLab.getState();
  save("level", l);
  set({ level: l, unit: u });
  nav(10);
}
function openBook(k: string) {
  if (k.startsWith("lesson-")) lesson(+k.split("-")[1], +k.split("-")[2]);
  else if (k.startsWith("flow"))
    useLab.getState().set({ page: 12, unit: +k.slice(4) });
  else openModule(k);
}
const quickLabs = [
  { page: 2, Icon: Radio },
  { page: 1, Icon: Route },
  { page: 4, Icon: Stethoscope },
  { page: 15, Icon: CarFront },
];
const missionPreview = [
  "Test automatic lighting as the vehicle enters a tunnel.",
  "Trace a lighting command from the runnable to the lamp.",
  "Read a stored fault and restore a missing CAN message.",
];
export function Dashboard() {
  const { nav, completed, done, bookmarks, best } = useLab();
  const track = useRef<HTMLDivElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  function measure() {
    const el = track.current!;
    const start = el.scrollLeft <= 2,
      end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEdges((prev) =>
      prev.start === start && prev.end === end ? prev : { start, end },
    );
  }
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(track.current!);
    return () => observer.disconnect();
  }, []);
  function advance(direction: number) {
    const el = track.current!;
    const step =
      (el.children[1] as HTMLElement).offsetLeft -
      (el.children[0] as HTMLElement).offsetLeft;
    el.scrollBy({
      left: direction * step * Math.max(1, Math.round(el.clientWidth / step)),
    });
  }
  const next = lessons.findIndex((a, i) =>
    a.some((_, j) => !completed.includes(id(i, j))),
  );
  function resume(n: number) {
    const u = lessons[n].findIndex((_, i) => !completed.includes(id(n, i)));
    lesson(n, Math.max(0, u));
  }
  useEffect(() => {
    const el = track.current;
    if (!el || next <= 0) return;
    const from = el.children[0] as HTMLElement;
    const card = el.children[next] as HTMLElement;
    if (card.offsetLeft - from.offsetLeft + card.offsetWidth > el.clientWidth)
      el.scrollTo({
        left: card.offsetLeft - from.offsetLeft,
        behavior: "instant",
      });
  }, [next]);
  const learned = completed.filter((x) => x.startsWith("lesson")).length;
  return (
    <>
      <section className="dashhero">
        <div className="sweep" aria-hidden="true" />
        <div className="intro">
          <span className="eyebrow">
            <Box />
            Interactive 3D lab
          </span>
          <h1>3D network lab</h1>
          <p>
            Explore a vehicle’s ECU network in 3D. Follow a signal from the
            brake pedal to the rear lamps.
          </p>
          <div className="launchLinks">
            <button className="primary" onClick={() => nav(18)}>
              Launch simulator <ArrowRight />
            </button>
            <button className="btn" onClick={() => resume(Math.max(0, next))}>
              <BookOpen />
              {next < 0
                ? "Review Level 01"
                : (learned ? "Resume Level " : "Start Level ") +
                  String(next + 1).padStart(2, "0")}
            </button>
          </div>
        </div>
        <div className="showcar">
          <VehiclePreview view="dashboard" />
        </div>
      </section>
      <section className="progressStrip" aria-label="My progress">
        <h3>
          <Activity /> My progress
        </h3>
        {[
          {
            title: "Lessons",
            score: learned + "/" + lessons.flat().length,
            Icon: BookOpen,
          },
          {
            title: "Missions",
            score: done.length + "/" + missions.length,
            Icon: Target,
          },
          { title: "Quiz best", score: best + "/10", Icon: Trophy },
        ].map(({ title, score, Icon }) => (
          <div key={title}>
            <Icon />
            <span>{title}</span>
            <strong>{score}</strong>
          </div>
        ))}
      </section>
      <div className="between sectiontitle">
        <h2>Learning path</h2>
        <span className="grow" />
        <button className="link" onClick={() => resume(Math.max(0, next))}>
          All 12 levels <ChevronRight />
        </button>
        <button
          className="icon"
          aria-label="Previous courses"
          disabled={edges.start}
          onClick={() => advance(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="icon"
          aria-label="Next courses"
          disabled={edges.end}
          onClick={() => advance(1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div
        className="cards courseCards"
        ref={track}
        onScroll={measure}
        aria-label="Course levels"
      >
        {levels.map((l, n) => {
          const a = lessons[n],
            count = a.filter((_, u) => completed.includes(id(n, u))).length,
            Icon = [CarFront, Layers, Network, Cpu][n % 4];
          return (
            <button
              key={l}
              className={"course" + (n === next ? " recommended" : "")}
              onClick={() => resume(n)}
            >
              <div className="between">
                <div className="badge">
                  <Icon />
                </div>
                <small>LEVEL {String(n + 1).padStart(2, "0")}</small>
                {n === next ? (
                  <span className="nextBadge">
                    {learned ? "Next Up" : "Start Here"}
                  </span>
                ) : count === a.length ? (
                  <Check className="mint" aria-label="Completed" />
                ) : null}
                <ChevronRight />
              </div>
              <h4>{l}</h4>
              <div className="between">
                <small>
                  {count} / {a.length} lessons
                </small>
                <small>{Math.round((count / a.length) * 100)}%</small>
              </div>
              <progress
                aria-label={l + " completion"}
                value={count}
                max={a.length}
              />
            </button>
          );
        })}
      </div>
      <div className="dashboardLower">
        <section className="homeMissions">
          <h3>
            <Target /> Engineering missions
            <span className="grow" />
            <button className="link" onClick={() => nav(6)}>
              View all <ChevronRight />
            </button>
          </h3>
          {missions.slice(0, 3).map((m, j) => (
            <button
              className="row"
              key={m.title}
              onClick={() => useLab.getState().launch(j)}
            >
              <i className="missionNumber">
                {done.includes(j) ? (
                  <Check aria-label="Completed" />
                ) : (
                  "0" + (j + 1)
                )}
              </i>
              <span>
                {m.title}
                <small>{missionPreview[j]}</small>
              </span>
              <code>+{m.points} XP</code>
              <ChevronRight />
            </button>
          ))}
        </section>
        <section className="quickArea">
          <h3>
            <Zap /> Quick Launch Labs
          </h3>
          <div className="quickGrid">
            {quickLabs.map(({ page, Icon }) => (
              <button key={page} onClick={() => nav(page)}>
                <Icon />
                {pages[page]}
                <ArrowUpRight />
              </button>
            ))}
          </div>
          <div className="homeBookmarks">
            <h4>
              <Bookmark />
              Bookmarks
            </h4>
            {bookmarks.length ? (
              <div className="bookmarkList">
                {bookmarks.map((k) => (
                  <button key={k} className="link" onClick={() => openBook(k)}>
                    {k.startsWith("lesson-")
                      ? lessons[+k.split("-")[1]][+k.split("-")[2]][0]
                      : k.startsWith("flow")
                        ? flows[+k.slice(4)].name
                        : k}
                    <ChevronRight />
                  </button>
                ))}
              </div>
            ) : (
              <div className="emptyBookmarks">
                <small>Save a lesson or module to find it here.</small>
                <button
                  className="link"
                  onClick={() => {
                    useLab.getState().set({ mod: "" });
                    nav(11);
                  }}
                >
                  Browse Modules
                  <ChevronRight />
                </button>
              </div>
            )}
          </div>
          <div className="homeBackup">
            <small>Local progress backup</small>
            <div className="backupActions">
              <button className="link" onClick={exportProgress}>
                <Download size={14} />
                Export
              </button>
              <button
                className="link"
                onClick={() => importInput.current?.click()}
              >
                <Upload size={14} />
                Import
              </button>
              <input
                ref={importInput}
                type="file"
                accept="application/json,.json"
                hidden
                aria-label="Import progress backup JSON"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const err = importProgress(await file.text());
                  if (err) useLab.getState().set({ notice: err });
                }}
              />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
const refs = [
  [
    "CAN arbitration",
    "https://kvaser.com/wp-content/uploads/2014/08/canoverview2of3.pdf",
  ],
  ["System Template", cp + "AUTOSAR_TPS_SystemTemplate.pdf"],
  ["COM", cp + "AUTOSAR_SWS_COM.pdf"],
  ["OS", cp + "AUTOSAR_SWS_OS.pdf"],
  ["NvM", cp + "AUTOSAR_SWS_NVRAMManager.pdf"],
  ["Dcm", cp + "AUTOSAR_SWS_DiagnosticCommunicationManager.pdf"],
  ["ISO 26262-9", "https://www.iso.org/standard/68391.html"],
  ["ASAM MCD-1 XCP", "https://www.asam.net/standards/detail/mcd-1-xcp/"],
  ["MCU driver", cp + "AUTOSAR_SWS_MCUDriver.pdf"],
  ["ISO/SAE 21434", "https://www.iso.org/standard/70918.html"],
  ["RTE", cp + "AUTOSAR_SWS_RTE.pdf"],
  ["Classic Platform", "https://www.autosar.org/standards/classic-platform"],
];
export function Course() {
  const { level: l, unit: u, advanced, set, nav, completed } = useLab();
  const a = lessons[l],
    j = Math.min(u, a.length - 1),
    [name, intro, deep, q, yes, no] = a[j];
  return (
    <div className="split">
      <select
        className="picker"
        aria-label="Choose level"
        value={l}
        onChange={(e) => lesson(+e.target.value)}
      >
        {levels.map((title, n) => (
          <option key={title} value={n}>
            {n + 1}. {title}
          </option>
        ))}
      </select>
      <section className="toc">
        {levels.map((m, n) => (
          <button
            key={m}
            className={l === n ? "focus" : ""}
            onClick={() => lesson(n)}
          >
            <code>{String(n + 1).padStart(2, "0")}</code>
            {m}
            {lessons[n].every((_, x) => completed.includes(id(n, x))) && (
              <Check />
            )}
          </button>
        ))}
      </section>
      <section className="pad reader">
        <div className="between">
          <span className="eyebrow">LEVEL {l + 1}</span>
          <Progress id={id(l, j)} />
        </div>
        <h2>{levels[l]}</h2>
        <select
          className="picker"
          aria-label="Choose lesson"
          value={j}
          onChange={(e) => lesson(l, +e.target.value)}
        >
          {a.map(([title], n) => (
            <option key={title} value={n}>
              Lesson {n + 1} · {title}
            </option>
          ))}
        </select>
        <div className="actions units">
          {a.map(([title], v) => (
            <button
              className={v === j ? "primary" : "btn"}
              key={title}
              onClick={() => lesson(l, v)}
            >
              {v + 1}. {title}
            </button>
          ))}
        </div>
        <h2>{name}</h2>
        <p>{intro}</p>
        {advanced ? (
          <p className="deep">{deep}</p>
        ) : (
          <button
            className="link"
            onClick={() => {
              set({ advanced: true });
              save("advanced", true);
            }}
          >
            Read engineering detail <ChevronRight />
          </button>
        )}
        <div className="actions spaced">
          <Source href={refs[l][1]}>{refs[l][0]}</Source>
          {l === 6 && (
            <Source href={cp + "AUTOSAR_SWS_E2ELibrary.pdf"}>
              E2E Library
            </Source>
          )}
          {l === 7 && (
            <Source href="https://www.asam.net/standards/detail/mcd-2-mc/">
              ASAM MCD-2 MC
            </Source>
          )}
        </div>
        <hr />
        <Ask key={q} q={q} yes={yes} no={no} />
        <div className="between spaced">
          <button
            className="btn"
            onClick={() => {
              set({ mod: "" });
              nav(practice[l]);
            }}
          >
            Practice · {pages[practice[l]]}
          </button>
          <button
            className="primary"
            onClick={() => {
              if (!completed.includes(id(l, j)))
                useLab.getState().track(id(l, j));
              if (j + 1 < a.length) lesson(l, j + 1);
              else if (l < 11) lesson(l + 1);
              else nav(7);
            }}
          >
            Complete & continue <ArrowRight />
          </button>
        </div>
      </section>
    </div>
  );
}
export function Missions() {
  const { launch, done } = useLab();
  return (
    <>
      <p>
        Each mission starts an isolated scenario with temporary settings.
        Leaving a mission restores your saved configuration.
      </p>
      <div className="cards">
        {missions.map((m, n) => (
          <section className="pad" key={n}>
            <span className="eyebrow">{m.topic}</span>
            <h2>{m.title}</h2>
            <p>{m.brief}</p>
            <div className="between">
              <button className="primary" onClick={() => launch(n)}>
                {done.includes(n) ? "Replay" : "Start mission"}
              </button>
              <code>{m.points} XP</code>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
export function MissionBanner() {
  const { mission, proof, launch } = useLab(),
    [hint, H] = useState(false);
  const m = missions[mission],
    won = proof.includes("solved");
  return (
    <section className={"pad banner" + (won ? " complete" : "")}>
      <div className="between">
        <b>
          {won ? "✓ Completed · " : ""}
          {m.title}
        </b>
        <span className="grow" />
        {won && mission < 6 ? (
          <button className="link" onClick={() => launch(mission + 1)}>
            Next mission
          </button>
        ) : (
          <button className="link" onClick={() => H(!hint)}>
            {hint ? "Hide hint" : "Hint"}
          </button>
        )}
        <button className="btn" onClick={() => launch(-1)}>
          Exit mission
        </button>
      </div>
      <p>{won ? m.proof : m.brief}</p>
      {hint && !won && <p>{m.hint}</p>}
    </section>
  );
}
const quizPool = [
  ...lessons.flat(),
  ...basicQuestions.map((item) => {
    const [question, answers, right, why] = item as [
      string,
      string[],
      number,
      string,
    ];
    return [
      "Foundations",
      why,
      "",
      question,
      answers[right],
      answers[(right + 1) % answers.length],
    ];
  }),
];
export function Quiz() {
  const { score, best } = useLab();
  const [items, L] = useState(() =>
      quizPool
        .map((x) => ({ x, order: Math.random() < 0.5 }))
        .sort(() => Math.random() - 0.5)
        .slice(0, 10),
    ),
    [n, N] = useState(0),
    [ans, A] = useState<string[]>([]);
  const correct = ans.filter((a, j) => a === items[j].x[4]).length;
  if (n === 10)
    return (
      <section className="pad">
        <h2>
          {correct} / 10 · Personal best {best}
        </h2>
        <button
          className="primary"
          onClick={() => {
            A([]);
            N(0);
            L(
              quizPool
                .map((x) => ({ x, order: Math.random() < 0.5 }))
                .sort(() => Math.random() - 0.5)
                .slice(0, 10),
            );
          }}
        >
          Try again
        </button>
        {items.map(({ x }, j) => (
          <div key={j} className="kv">
            {x[3]}
            <span className={ans[j] === x[4] ? "mint" : "danger"}>
              {ans[j] === x[4] ? "Correct" : "Review"} · {x[4]}
            </span>
          </div>
        ))}
      </section>
    );
  const { x, order } = items[n];
  return (
    <section className="pad reader">
      <span className="eyebrow">QUESTION {n + 1} / 10</span>
      <h2>{x[3]}</h2>
      {(order ? [x[4], x[5]] : [x[5], x[4]]).map((a) => (
        <button
          key={a}
          className={
            "choice " + (ans[n] ? (a === x[4] ? "mint" : "danger") : "")
          }
          disabled={!!ans[n]}
          onClick={() => A([...ans, a])}
        >
          {a}
        </button>
      ))}
      {ans[n] && (
        <>
          <h4>{ans[n] === x[4] ? "Correct" : "Review · " + x[4]}</h4>
          <p>
            {x[1]} {x[2]}
          </p>
          <button
            className="primary"
            onClick={() => {
              if (n === 9) score(correct);
              N(n + 1);
            }}
          >
            {n === 9 ? "View results" : "Next question"}
          </button>
        </>
      )}
    </section>
  );
}
export function Dictionary() {
  const [query, Q] = useState(""),
    [index, I] = useState(0),
    [turned, F] = useState(false);
  const words = Object.entries(terms).filter((x) =>
    x.join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <input
        type="search"
        placeholder="Search terms"
        value={query}
        onChange={(e) => {
          Q(e.target.value);
          I(0);
          F(false);
        }}
      />
      {words.length ? (
        <>
          <section className="pad">
            <span className="eyebrow">
              FLASHCARD {index + 1} / {words.length}
            </span>
            <h2>{turned ? words[index][1] : words[index][0]}</h2>
            <div className="actions">
              <button className="primary" onClick={() => F(!turned)}>
                Flip card
              </button>
              <button
                className="btn"
                onClick={() => {
                  F(false);
                  I((index + 1) % words.length);
                }}
              >
                Next card
              </button>
            </div>
          </section>
          <section className="pad">
            {words.map(([k, v]) => (
              <div key={k} className="kv">
                <b>{k}</b>
                <span>{v}</span>
              </div>
            ))}
          </section>
        </>
      ) : (
        <p>No matching terms.</p>
      )}
    </>
  );
}
export function IntegrationStudy() {
  return (
    <section className="pad reader">
      <span className="eyebrow">Classic Platform · R21-11</span>
      <h2>Protect a lighting command without transformers</h2>
      <h4>Standard reference points</h4>
      <p>
        Review ComIPduCallout in the R21-11 COM specification. Compare its
        direction, invocation point, editable data, return semantics and
        trigger-transmit handling with the delivered manual. The E2E Library
        defines protection and checking separately from transformer integration.
      </p>
      <div className="actions">
        <Source href={cp + "AUTOSAR_SWS_COM.pdf"}>COM</Source>
        <Source href={cp + "AUTOSAR_SWS_E2ELibrary.pdf"}>E2E</Source>
        <Source href={cp + "AUTOSAR_SWS_E2ETransformer.pdf"}>E2EXf</Source>
      </div>
      <h4>Generic study · E2EXf and ComXf unavailable</h4>
      <p>
        1. Freeze the network contract. Resolve SW-C ports, ECU Extract, signal
        bit order, unused bits, counter position, Data ID mode, protected length
        and CRC position. Reserve protection fields so COM cannot overwrite
        them.
      </p>
      <p>
        2. Generate the RTE and BSW against matching ECUC values. Check the
        generated sender and receiver symbols, COM groups, PduR references,
        CanIf handles, main functions, callback declarations and memory
        sections. Never patch generated files as a permanent fix.
      </p>
      <p>
        3. Consider a Tx callout only if the stack permits access to the final
        packed bytes with a writable buffer, sufficient lifetime and a defined
        relationship to retries. A callout for one I-PDU cannot silently
        reproduce the contract of several individually protected elements. If
        the contract differs, place an approved wrapper at the serialization
        boundary instead.
      </p>
      <Code
        text={
          "// Integration sketch only.\n// Caller owns validated buffer and per-stream state.\n// Confirm the profile, length and return contract.\nif (tx_ready) {\n  result = E2E_P01Protect(&cfg, &tx_state, buf);\n}\n// Receive path, separate state\nresult = E2E_P01Check(&cfg, &rx_state, buf);\n// Inspect API result AND profile status. Beware stale data."
        }
      />
      <p>
        4. Check at Rx before signal consumption. Define how invalid data
        propagates, what restarts the deadline, and how missing data is reported
        even when no callout runs. A discarded frame may leave an old value
        visible. Do not treat a successful API return as proof of valid data.
      </p>
      <p>
        5. Validate concurrency, initialization and reset of per-stream state.
        Capture known-good frames, wraparound, repeated and skipped counters,
        Data ID mismatch, data corruption, timeout, retransmission and network
        restart. Compare both endpoints against independent golden vectors.
      </p>
      <h4>Integration review</h4>
      <p>
        Record package version, manual chapter, generated declaration, call
        site, task or ISR context, return path, reentrancy, restrictions and
        observed test result. Escalate discrepancies before relying on any
        safety claim.
      </p>
    </section>
  );
}
