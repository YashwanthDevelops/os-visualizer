import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Play,
  Square,
  ChevronRight,
  ChevronLeft,
  Download,
  TerminalSquare,
  Save,
  RotateCcw,
} from "lucide-react";
import { type Terminal } from "@xterm/xterm";
import { example, rows, type Input } from "../../../packages/rr";
import {
  check,
  defaults,
  declarations,
  policies,
  scheduleFor,
  type Evidence,
  type Policy,
} from "../../../packages/scheduling";
import { PolicyScene } from "../../../packages/scene/PolicyScene";
import { Timeline, Metrics } from "./RoundRobin";
import { useStudy, update } from "./store";
import rrSource from "./scheduler.c?raw";
import otherSource from "./policies.c?raw";
import "./linux.css";

const tabs = ["Workload", "Program", "Terminal", "Record"];
const templates = (p: Policy) => (p === "Round Robin" ? rrSource : otherSource);
const principles = [
  "Dispatch the earliest arrival.",
  "Choose the shortest available burst. Stack height shows service time.",
  "The smallest priority number wins. Ties use row order.",
  "Run for one quantum. Return unfinished jobs to the tail.",
];
function saveJSON(records: Evidence[]) {
  const a = document.createElement("a");
  a.download = "L05-record.json";
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(records, null, 2)], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function LinuxLab() {
  const { profile, temporary } = useStudy();
  const records = profile.runs ?? [];
  const origin = profile.rr?.input ?? example;
  const saved =
    JSON.stringify(profile.linux?.origin) === JSON.stringify(origin)
      ? profile.linux
      : undefined;
  const [page, show] = useState(saved?.page === 1 ? 1 : 0),
    [input, setInput] = useState<Input>(saved?.input ?? origin),
    [policy, pick] = useState<Policy>(saved?.policy ?? "Round Robin"),
    [priority, rank] = useState(saved?.priority ?? defaults);
  const [position, seek] = useState(0),
    [playing, auto] = useState(false);
  const [access, key] = useState(""),
    [drafts, write] = useState<Partial<Record<Policy, string>>>(
      profile.linux?.drafts ?? {},
    ),
    [prediction, predict] = useState(saved?.prediction ?? "");
  useEffect(() => {
    update({
      linux: { origin, input, priority, policy, page, drafts, prediction },
    });
  }, [origin, input, priority, policy, page, drafts, prediction]);
  const [busy, lock] = useState(false),
    [status, label] = useState("Offline"),
    [proof, display] = useState<Evidence>(),
    [reflection, reflect] = useState(""),
    [replay, inspect] = useState<Evidence>();
  const socket = useRef<WebSocket | null>(null),
    container = useRef<HTMLDivElement>(null),
    term = useRef<Terminal | null>(null),
    [online, mounted] = useState(false);
  const code = drafts[policy] ?? templates(policy);
  const source = declarations(input, priority, policy) + code;
  const active = page === 3 && replay ? replay : undefined;
  const trace = scheduleFor(
    active?.input ?? input,
    active?.policy ?? policy,
    active?.priority ?? priority,
  );
  const tick = Math.min(trace.time, position);
  const stale =
    proof &&
    (proof.code !== code ||
      proof.policy !== policy ||
      JSON.stringify([input, priority]) !==
        JSON.stringify([proof.input, proof.priority]));
  const result = proof && check(proof);
  const observedEnd = proof && Number(proof.observed.trim().split(/\s+/, 2)[1]);
  const canSave =
    proof &&
    !busy &&
    !stale &&
    proof.revision &&
    proof.compile !== null &&
    !records.some((e) => e.id === proof.id);
  function reset() {
    auto(false);
    seek(0);
    predict("");
    inspect(undefined);
  }
  const attached = useRef(false);
  function send(data: { kind: string; [k: string]: unknown }) {
    if (data.kind !== "stop" && !attached.current) return;
    if (socket.current?.readyState === 1)
      socket.current.send(JSON.stringify(data));
  }
  useEffect(
    () => () => {
      socket.current?.close();
      socket.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!playing) return;
    if (tick === trace.time) {
      auto(false);
      return;
    }
    const t = setTimeout(() => seek(tick + 1), 1150);
    return () => clearTimeout(t);
  }, [playing, tick, trace.time]);
  useEffect(() => {
    if (page !== 2) return;
    let clean = () => {},
      disposed = false;
    Promise.all([
      import("@xterm/xterm"),
      import("@xterm/addon-fit"),
      import("@xterm/xterm/css/xterm.css"),
    ]).then(([{ Terminal }, { FitAddon }]) => {
      if (disposed || !container.current) return;
      const x = new Terminal({
        fontSize: 14,
        scrollback: 500,
        theme: {
          background: "#282522",
          foreground: "#fff3df",
          cursor: "#f0b293",
        },
      });
      const fit = new FitAddon();
      x.loadAddon(fit);
      x.open(container.current);
      fit.fit();
      term.current = x;
      const resize = new ResizeObserver(() => fit.fit());
      resize.observe(container.current);
      x.onData((text) => {
        for (let i = 0; i < text.length; i += 1024)
          send({ kind: "input", text: text.slice(i, i + 1024) });
      });
      x.onResize(({ cols, rows }) => send({ kind: "resize", cols, rows }));
      mounted(true);
      clean = () => {
        resize.disconnect();
        x.dispose();
        term.current = null;
      };
    });
    return () => {
      disposed = true;
      clean();
      mounted(false);
    };
  }, [page]);
  function start(terminal = false) {
    if (socket.current || !access) return;
    const id = crypto.randomUUID();
    let value: Evidence = {
      id,
      code,
      policy,
      priority,
      input,
      prediction,
      date: new Date().toISOString(),
      revision: "",
      image: "",
      toolchain: "",
      compile: null,
      exit: null,
      observed: "",
      diagnostics: "",
      failure: "",
      reflection: "",
    };
    let seq = 0,
      confirmed = false,
      completed = false;
    const ws = new WebSocket("ws://" + location.host + "/lab/L05");
    socket.current = ws;
    lock(true);
    label("Connecting");
    if (terminal) term.current?.reset();
    else {
      display(value);
      reflect("");
    }
    function fail(message: string) {
      value = { ...value, failure: message };
      label(message);
      if (!terminal) display(value);
    }
    const timeout = setTimeout(() => {
      fail("Gateway did not respond");
      ws.close();
    }, 20000);
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          kind: "start",
          mode: terminal ? "terminal" : "batch",
          source,
          id,
          code: access.trim(),
        }),
      );
    ws.onmessage = (evt) => {
      if (socket.current !== ws) return;
      const m = JSON.parse(evt.data);
      if ((m.id && m.id !== id) || m.seq !== ++seq) {
        fail("Incomplete event stream");
        ws.close();
        return;
      }
      if (m.kind === "state") {
        label(m.value);
        if (m.revision) value = { ...value, revision: m.revision };
        if (m.value === "Terminal") {
          attached.current = true;
          const x = term.current!;
          send({ kind: "resize", cols: x.cols, rows: x.rows });
          x.focus();
        }
      }
      if (m.kind === "ready") {
        clearTimeout(timeout);
        value = {
          ...value,
          toolchain: "Linux " + m.kernel + " · GCC " + m.gcc,
        };
        label("Ready");
      }
      if (m.kind === "image") value = { ...value, image: m.value };
      if (m.kind === "stdout")
        value = { ...value, observed: value.observed + m.text };
      if (m.kind === "stderr")
        value = { ...value, diagnostics: value.diagnostics + m.text };
      if (m.kind === "pty") term.current?.write(m.text);
      if (m.kind === "exit")
        value =
          m.stage === "Compile"
            ? { ...value, compile: m.code }
            : { ...value, exit: m.code };
      if (m.kind === "error") fail(String(m.message));
      if (m.kind === "done") completed = true;
      if (m.kind === "closed") {
        confirmed = m.reclaimed;
        if (!value.failure && !completed) fail("Stopped before completion");
        if (confirmed)
          label((value.failure || "Finished") + " · Guest released");
      }
      if (!terminal) display(value);
    };
    ws.onclose = () => {
      clearTimeout(timeout);
      if (socket.current !== ws) return;
      attached.current = false;
      socket.current = null;
      lock(false);
      if (!confirmed && !value.failure)
        fail("Connection lost. Cleanup unconfirmed. No automatic retry.");
    };
  }
  function go(i: number) {
    if (busy) return;
    show(i);
    auto(false);
    if (i !== 3) inspect(undefined);
  }
  const k = policies.indexOf(policy);
  return (
    <main className="browse rr linux">
      <div className="rrinner">
        <div className="rrheading">
          <div>
            <small>Practical 05 &nbsp; / &nbsp; Linux lab</small>
            <h1>CPU scheduling</h1>
          </div>
          <div className="rrtools">
            {!busy && (
              <Link to="/os/reference/round-robin">Scheduling formulas</Link>
            )}
            <Link to="/os/practicals/L05">
              <ArrowLeft /> Browser C lab
            </Link>
          </div>
        </div>
        <nav aria-label="Practical tasks">
          {tabs.map((t, i) => (
            <button
              key={t}
              disabled={busy}
              aria-current={i === page ? "step" : undefined}
              onClick={() => go(i)}
            >
              {i + 1}. {t}
            </button>
          ))}
        </nav>
        <div className="rrgrid">
          <div>
            {page === 0 && (
              <>
                <div className="rrtools policies">
                  {policies.map((p) => (
                    <button
                      key={p}
                      aria-pressed={p === policy}
                      onClick={() => {
                        pick(p);
                        reset();
                      }}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="rrscene">
                  <PolicyScene
                    trace={trace}
                    policy={policy}
                    priority={priority}
                    tick={tick}
                    reduce={profile.reduce}
                  />
                </div>
                <div className="rrplay">
                  <button
                    aria-label="Previous tick"
                    disabled={!tick}
                    onClick={() => {
                      auto(false);
                      seek(tick - 1);
                    }}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="rrprimary"
                    onClick={() => {
                      if (tick === trace.time) seek(0);
                      auto(!playing);
                    }}
                  >
                    {playing ? "Pause" : "Play"}
                  </button>
                  <button
                    aria-label="Next tick"
                    disabled={tick >= trace.time}
                    onClick={() => {
                      auto(false);
                      seek(tick + 1);
                    }}
                  >
                    <ChevronRight />
                  </button>
                  <input
                    type="range"
                    aria-label="Model time"
                    min={0}
                    max={trace.time}
                    value={tick}
                    onChange={(e) => {
                      auto(false);
                      seek(+e.target.value);
                    }}
                  />
                  Tick {tick}
                </div>
                <section className="card">
                  <Timeline
                    trace={trace}
                    tick={tick}
                    title={"Model · " + policy}
                    select={(t) => {
                      auto(false);
                      seek(t);
                    }}
                  />
                  <Metrics trace={trace} />
                </section>
              </>
            )}
            {page === 1 && (
              <section className="card">
                <div className="rrline">
                  <h2>scheduler.c</h2>
                  <button
                    disabled={busy}
                    onClick={() =>
                      write({ ...drafts, [policy]: templates(policy) })
                    }
                  >
                    Restore example
                  </button>
                </div>
                <pre>{declarations(input, priority, policy)}</pre>
                <textarea
                  spellCheck={false}
                  aria-label="Linux C source"
                  className="rreditor"
                  value={code}
                  readOnly={busy}
                  maxLength={20000}
                  onChange={(e) =>
                    write({ ...drafts, [policy]: e.target.value })
                  }
                />
                <h3>Observed output · GCC</h3>
                {proof && !stale && !busy && result?.startsWith("Verified") && (
                  <p>
                    Predicted end tick {proof.prediction} · Actual{" "}
                    {observedEnd}.{" "}
                    {Number(proof.prediction) === observedEnd
                      ? "Correct."
                      : "Check the first interval, including idle time."}
                  </p>
                )}
                {stale && (
                  <p role="alert">
                    Inputs or code changed. Run again to update the result.
                  </p>
                )}
                <pre aria-label="Linux stdout">
                  {proof?.observed
                    ? proof.observed
                        .split(/(?<=\n)/)
                        .slice(0, 128)
                        .map((line, i) => (
                          <span key={i} className="lineIn">
                            {line}
                          </span>
                        ))
                    : "No output yet"}
                  {proof && proof.observed.split("\n").length > 128
                    ? "… Preview limited to 128 lines"
                    : ""}
                </pre>
                {proof && (
                  <>
                    <small>
                      Compile exit {proof.compile ?? "—"} · Program exit{" "}
                      {proof.exit ?? "—"} · {proof.toolchain} ·{" "}
                      {proof.revision.slice(0, 10)}
                    </small>
                    {proof.diagnostics && <pre>{proof.diagnostics}</pre>}
                    <p role="status">{busy ? "Receiving events…" : result}</p>
                  </>
                )}
                <details>
                  <summary>Expected output · {policy} model</summary>
                  <pre>{rows(trace).join("\n")}</pre>
                </details>
              </section>
            )}
            {page === 2 && (
              <section className="card">
                <h2>Guest terminal</h2>
                <p>
                  Run the current source in a fresh guest. The shell starts in
                  /work. Closing this tab discards the guest.
                </p>
                <div className="linuxTerminal" ref={container} />
                <div className="rrtools">
                  <button
                    disabled={!busy || status !== "Terminal"}
                    onClick={() => {
                      send({
                        kind: "input",
                        text: "gcc -static scheduler.c -o scheduler && ./scheduler\r",
                      });
                      term.current?.focus();
                    }}
                  >
                    Build and run
                  </button>
                  <button
                    disabled={status !== "Terminal"}
                    onClick={() => send({ kind: "interrupt" })}
                  >
                    Ctrl+C
                  </button>
                </div>
              </section>
            )}
            {page === 3 && (
              <section className="card">
                <h2>Lab record</h2>
                {!records.length && (
                  <p>
                    Save an observed run from Program to begin. Terminal
                    transcripts stay out of your record.
                  </p>
                )}
                {records.map((r) => (
                  <button
                    className="rrlog"
                    key={r.id}
                    onClick={() => {
                      inspect(r);
                      seek(0);
                      auto(false);
                    }}
                  >
                    {r.policy} · {new Date(r.date).toLocaleString()} ·{" "}
                    {check(r).split(" · ")[0]}
                  </button>
                ))}
                {active && (
                  <>
                    <h3>{active.policy} · Read-only replay</h3>
                    <small>
                      {active.toolchain} · Image {active.image} · Revision{" "}
                      {active.revision.slice(0, 12)}
                    </small>
                    <pre>
                      {active.observed || active.diagnostics || "No output"}
                    </pre>
                    <p>{check(active)}</p>
                    <details>
                      <summary>Source and diagnostics</summary>
                      <pre>
                        {declarations(
                          active.input,
                          active.priority,
                          active.policy,
                        ) + active.code}
                      </pre>
                      <pre>{active.diagnostics}</pre>
                    </details>
                    <p>Prediction · {active.prediction}</p>
                    <p>{active.reflection}</p>
                    <PolicyScene
                      trace={trace}
                      policy={active.policy}
                      priority={active.priority}
                      tick={tick}
                      reduce={profile.reduce}
                    />
                    <Timeline
                      title="Model replay"
                      trace={trace}
                      tick={tick}
                      select={seek}
                    />
                    <Metrics trace={trace} />
                    <button
                      onClick={() => {
                        seek(0);
                        auto(true);
                      }}
                    >
                      <RotateCcw /> Replay model
                    </button>
                  </>
                )}
              </section>
            )}
          </div>
          <aside>
            {page === 0 && (
              <section className="card">
                <h2>{policy}</h2>
                <p>
                  {principles[k]}{" "}
                  {k !== 3
                    ? "Equal scores use input order."
                    : input.requeueFirst
                      ? "Expired jobs rejoin before simultaneous arrivals."
                      : "Simultaneous arrivals join before an expired job."}
                </p>
                <div className="jobs">
                  <small>Job</small>
                  <small>Arrival</small>
                  <small>Burst</small>
                  <small>Priority</small>
                  {input.jobs.map((j) => (
                    <div className="jobrow" key={j.id}>
                      <b>P{j.id}</b>
                      {(["arrival", "burst", "priority"] as const).map(
                        (field) => (
                          <select
                            key={field}
                            aria-label={"P" + j.id + " " + field}
                            value={
                              field === "priority"
                                ? priority[j.id - 1]
                                : j[field]
                            }
                            onChange={(e) => {
                              reset();
                              const n = +e.target.value;
                              if (field === "priority")
                                rank(
                                  priority.map((v, i) =>
                                    i === j.id - 1 ? n : v,
                                  ),
                                );
                              else
                                setInput({
                                  ...input,
                                  jobs: input.jobs.map((a) =>
                                    a.id === j.id ? { ...a, [field]: n } : a,
                                  ),
                                });
                            }}
                          >
                            {Array.from(
                              {
                                length:
                                  field === "arrival"
                                    ? 21
                                    : field === "burst"
                                      ? 8
                                      : 9,
                              },
                              (_, i) => (
                                <option key={i}>
                                  {field === "arrival" ? i : i + 1}
                                </option>
                              ),
                            )}
                          </select>
                        ),
                      )}
                    </div>
                  ))}
                </div>
                {k === 3 && (
                  <label className="rrline">
                    Quantum
                    <select
                      value={input.q}
                      onChange={(e) => {
                        reset();
                        setInput({ ...input, q: +e.target.value });
                      }}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <option key={i}>{i}</option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="rrtools">
                  <button
                    onClick={() => {
                      reset();
                      setInput(example);
                      rank(defaults);
                    }}
                  >
                    Baseline
                  </button>
                  <button
                    onClick={() => {
                      reset();
                      setInput({
                        ...input,
                        jobs: input.jobs.map((j) => ({ ...j, arrival: 2 })),
                      });
                    }}
                  >
                    All arrive at 2
                  </button>
                </div>
                <button className="rrprimary" onClick={() => go(1)}>
                  Edit C program <ChevronRight />
                </button>
              </section>
            )}
            {(page === 1 || page === 2) && (
              <section className="card">
                <h2>
                  {policy} · {page === 1 ? "GCC" : "Shell"}
                </h2>
                <p>One private guest · 1 GiB · 3 minutes · no network</p>
                <label>
                  Local access code
                  <input
                    type="password"
                    autoComplete="off"
                    aria-label="Local access code"
                    value={access}
                    disabled={busy}
                    onChange={(e) => key(e.target.value)}
                  />
                </label>
                <small>
                  On the prepared host run <code>pnpm lab:access</code>. Codes
                  last one hour.
                </small>
                {page === 1 && (
                  <label>
                    Predict the first interval’s end tick
                    <input
                      type="number"
                      min={0}
                      disabled={busy}
                      value={prediction}
                      onChange={(e) => predict(e.target.value.slice(0, 6))}
                    />
                  </label>
                )}
                <p className="rrhint" aria-live="polite">
                  {status}
                </p>
                {busy ? (
                  <button onClick={() => send({ kind: "stop" })}>
                    <Square /> Stop and release
                  </button>
                ) : (
                  <button
                    className="rrprimary"
                    disabled={
                      !access.trim() ||
                      (page === 1 ? prediction === "" : !online)
                    }
                    onClick={() => start(page === 2)}
                  >
                    {page === 2 ? (
                      <>
                        <TerminalSquare /> Start terminal
                      </>
                    ) : (
                      <>
                        <Play /> Run in Linux
                      </>
                    )}
                  </button>
                )}
                {page === 1 && proof && !busy && (
                  <>
                    <p>
                      Record one calculation or explain a change. Review your
                      source and output for sensitive details before saving.
                    </p>
                    <textarea
                      aria-label="Reflection"
                      value={reflection}
                      maxLength={2000}
                      onChange={(e) => reflect(e.target.value)}
                    />
                    <button
                      disabled={!canSave}
                      onClick={() => {
                        const item = { ...proof, reflection };
                        update({ runs: [item, ...records].slice(0, 12) });
                        inspect(item);
                        go(3);
                        seek(0);
                      }}
                    >
                      <Save /> Save evidence
                    </button>
                  </>
                )}
              </section>
            )}
            {page === 3 && (
              <section className="card">
                <h3>Evidence checklist</h3>
                <p>
                  Run all four baseline policies, change two workloads and
                  include a manual calculation. Explain why response and waiting
                  time can differ.
                </p>
                {policies.map((p) => (
                  <p key={p}>
                    {records.some(
                      (r) => r.policy === p && check(r).startsWith("Verified"),
                    )
                      ? "✓"
                      : "○"}{" "}
                    {p}
                  </p>
                ))}
                <small>
                  Latest 12 records ·{" "}
                  {temporary ? "Temporary session" : "This browser"}
                </small>
                <button
                  disabled={!records.length}
                  onClick={() =>
                    saveJSON(
                      records.map((r) => ({
                        ...r,
                        expected: rows(
                          scheduleFor(r.input, r.policy, r.priority),
                        ),
                        metrics: scheduleFor(r.input, r.policy, r.priority)
                          .stats,
                        comparison: check(r),
                      })),
                    )
                  }
                >
                  <Download /> Export record
                </button>
              </section>
            )}
            <section className="card">
              <h3>Try a change</h3>
              <p>
                {
                  [
                    "Move all arrivals to tick 2. Where does the CPU sit idle?",
                    "Delay P3 until tick 2. Which job gets the first turn?",
                    "Give P4 priority 1. What breaks its tie with P2?",
                    "Set the quantum to 3. Which process finishes first?",
                  ][k]
                }
              </p>
              <small>
                Model predictions and Linux observations are shown separately. A
                replay never reruns code.
              </small>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
