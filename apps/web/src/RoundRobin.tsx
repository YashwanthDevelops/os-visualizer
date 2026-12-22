import "./linux.css";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  ChevronUp,
  ChevronDown,
  X,
  Plus,
  Pin,
  RotateCcw,
  Undo2,
  Save as Disk,
  Check,
  ArrowRight,
  Lightbulb,
} from "lucide-react";
import {
  atTick,
  example,
  pair,
  run,
  rows,
  workload,
  type Input,
  type Trace,
} from "../../../packages/rr";
import { LiveQueue } from "../../../packages/scene/Machine";
import { useStudy, update, type Profile } from "./store";
import { Notes, Save } from "./lesson";
import starter from "./scheduler.c?raw";
import "./round.css";

export const paths = [
  "/os/tutorials/lesson/II.12",
  "/os/playground/P05",
  "/os/practicals/L05",
  "/os/exercises/II.12",
  "/os/reference/round-robin",
];
type RecordRR = NonNullable<Profile["rr"]>;
function useRR() {
  const { profile } = useStudy();
  const rr = profile.rr ?? {};
  return {
    rr,
    profile,
    save: (patch: RecordRR) => update({ rr: { ...rr, ...patch } }),
  };
}
const name = (n: number) => (n ? "P" + n : "Idle");
const color = (n: number) =>
  ["#e9ded5", "#f0b293", "#f9dea9", "#b0c5b0", "#d5d4ed", "#b9d2e0"][n];
const num = (n: number) => Number(n.toFixed(2));
const labels = [
  "Tutorial",
  "Playground",
  "C practical",
  "Challenge",
  "Quick reference",
];
export function RoundRobin() {
  const { pathname } = useLocation(),
    index = paths.indexOf(pathname);
  const { profile, rr } = useRR();
  const back = profile.last?.startsWith(paths[0])
    ? profile.last
    : paths[0] + "?step=1";
  return (
    <main className="browse rr">
      <div className="rrinner">
        <div className="rrheading">
          <div>
            <small>Unit II &nbsp; / &nbsp; CPU scheduling</small>
            <h1>Round Robin</h1>
          </div>
          <Save url={pathname} />
        </div>
        {index === 4 && profile.linux && (
          <Link className="linuxGo" to="/os/practicals/L05?linux=1">
            Return to Linux draft
          </Link>
        )}
        <nav aria-label="Round Robin activities">
          {paths.map((p, i) => (
            <Link
              key={p}
              to={i ? p : back}
              aria-current={i === index ? "page" : undefined}
            >
              {labels[i]}
              {((i === 2 && rr.lab) || (i === 3 && rr.passed)) && (
                <Check size={14} />
              )}
            </Link>
          ))}
        </nav>
        {index === 1 ? (
          <Studio />
        ) : index === 2 ? (
          <>
            <Link className="linuxGo" to="/os/practicals/L05?linux=1">
              Linux lab · Compare four schedulers <ArrowRight />
            </Link>
            <Lab />
          </>
        ) : index === 3 ? (
          <Challenge />
        ) : (
          <Reference />
        )}
        <details className="card rrnotes">
          <summary>My notes</summary>
          <Notes
            id={["", "play:P05", "lab:L05", "exercise:II.12", "ref:RR"][index]}
          />
        </details>
      </div>
    </main>
  );
}
export function Timeline({
  trace: r,
  tick,
  select,
  scale = r.time,
  title,
}: {
  trace: Trace;
  tick: number;
  select?: (n: number) => void;
  scale?: number;
  title: string;
}) {
  return (
    <div className="rrtimeline">
      <div className="rrline">
        <strong>{title}</strong>
        <small>Mean wait · {num(r.mean)} ticks</small>
      </div>
      <div className="rrtrack">
        {r.turns.map((s) => (
          <button
            key={s.start}
            disabled={!select}
            onClick={() => select?.(s.start)}
            title={name(s.id) + " · " + s.start + "–" + s.end}
            aria-label={name(s.id) + " from " + s.start + " to " + s.end}
            style={{
              width: ((s.end - s.start) * 100) / scale + "%",
              background: color(s.id),
              opacity: s.start > tick ? 0.53 : 1,
            }}
          >
            {(s.end - s.start) / scale >= 0.07 ? name(s.id) : ""}
          </button>
        ))}
        <i style={{ left: Math.min(100, (tick * 100) / scale) + "%" }} />
      </div>
      <div className="rrmarks">
        {Array.from({ length: scale + 1 }, (_, n) =>
          (n % Math.ceil(scale / 12) === 0 &&
            scale - n >= Math.ceil(scale / 12)) ||
          n === scale ? (
            <span key={n} style={{ left: (n * 100) / scale + "%" }}>
              {n}
            </span>
          ) : null,
        )}
      </div>
      {select && (
        <details className="turnList">
          <summary>Scheduling events · {r.turns.length} intervals</summary>
          <ol aria-label={title + " events"}>
            {r.turns.map((s) => (
              <li key={s.start}>
                <button
                  aria-current={
                    tick >= s.start && tick < s.end ? "step" : undefined
                  }
                  onClick={() => select(s.start)}
                >
                  {s.start}–{s.end} ·{" "}
                  {s.id
                    ? "P" +
                      s.id +
                      (s.left
                        ? " returns with " + s.left + " ticks left"
                        : " finishes")
                    : "CPU idle"}
                </button>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
export function Metrics({ trace: r }: { trace: Trace }) {
  return (
    <div className="rrmetrics">
      <table>
        <thead>
          <tr>
            {[
              "Job",
              "First run",
              "Finish",
              "Wait",
              "Turnaround",
              "Response",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.stats.map((j) => (
            <tr key={j.id}>
              <th>
                <Dot id={j.id} />
              </th>
              {[j.first, j.finish, j.wait, j.turnaround, j.response].map(
                (v, i) => (
                  <td key={i}>{v}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Dot({ id }: { id: number }) {
  return (
    <span className="rrdot">
      <i style={{ background: color(id) }} />
      {name(id)}
    </span>
  );
}
function Tool({
  label,
  children,
  onClick,
  disabled,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
function Dispatch({
  r,
  tick,
  label,
}: {
  r: Trace;
  tick: number;
  label: string;
}) {
  const a = atTick(r, tick);
  return (
    <div>
      <small>
        {label} · q{r.input.q}
      </small>
      <div key={tick} className="rrdispatch">
        <strong style={{ background: color(a.cpu) }}>
          {a.now === r.time ? "Done" : name(a.cpu)}
        </strong>
        <ChevronLeft />
        {a.queue.length ? (
          a.queue.map((n) => (
            <span key={n} style={{ background: color(n) }}>
              {name(n)}
            </span>
          ))
        ) : (
          <small>Empty queue</small>
        )}
      </div>
    </div>
  );
}
function Studio() {
  const { rr, save, profile } = useRR();
  const [input, set] = useState(rr.input ?? example),
    [history, remember] = useState<Input[]>([]),
    [tick, seek] = useState(rr.tick ?? 0),
    [playing, play] = useState(false),
    [base, pin] = useState(rr.baseline),
    [notice, say] = useState(""),
    [drag, lift] = useState(0);
  const valid = workload.safeParse(input).success,
    r = run(valid ? input : example),
    b = base && run(base),
    max = Math.max(r.time, b?.time ?? 0),
    now = atTick(r, tick);
  const [speed, rate] = useState(1);
  function jump(t: number) {
    play(false);
    seek(Math.max(0, Math.min(t, max)));
  }
  useEffect(() => {
    if (!playing) return;
    if (tick >= max) {
      play(false);
      return;
    }
    const h = setTimeout(() => seek(tick + 1), 1100 / speed);
    return () => clearTimeout(h);
  }, [playing, tick, speed, max]);
  useEffect(() => {
    if (valid)
      save({
        input,
        tick,
        baseline: base,
        lab: JSON.stringify(input) === JSON.stringify(rr.input) && rr.lab,
      });
  }, [input, base, tick]);
  function change(value: Input, undo = false) {
    if (!undo) remember((h) => [...h.slice(-29), input]);
    set(value);
    play(false);
    seek(0);
    say("");
  }
  function move(id: number, j: number) {
    const list = input.jobs.slice(),
      i = list.findIndex((x) => x.id === id);
    if (i < 0 || i === j || j < 0 || j >= list.length) return;
    list.splice(j, 0, ...list.splice(i, 1));
    change({ ...input, jobs: list });
  }
  function two() {
    pin(pair);
    change({ ...pair, q: 4 });
    seek(2);
    if (innerWidth < 900)
      document.querySelector(".rrvisual")?.scrollIntoView({ block: "start" });
    else document.querySelector(".browse.rr")?.scrollTo(0, 0);
  }
  const first =
    b &&
    Array.from({ length: max }, (_, t) => t).find(
      (t) => atTick(b, t).cpu !== atTick(r, t).cpu,
    );
  const diff =
    b && first !== undefined
      ? r.stats.find((j) => j.id === atTick(b, first).cpu)
      : undefined;
  const other = b?.stats.find((j) => j.id === diff?.id);
  return (
    <div className="rrgrid">
      <div className="rrvisual">
        <div className="rrline">
          <strong>
            Tick {tick} <small>/ {max}</small>
          </strong>
          <span aria-live="polite">
            {!valid
              ? "Check inputs"
              : tick >= r.time
                ? "Finished"
                : now.cpu
                  ? name(now.cpu) + " running · " + now.left[now.cpu] + " left"
                  : "CPU idle"}
          </span>
        </div>
        {valid ? (
          <div className="rrscene">
            <LiveQueue trace={r} tick={tick} reduce={profile.reduce} />
          </div>
        ) : (
          <div className="rrscene rrerror" role="alert">
            Use whole ticks. Arrival 0–20, burst and quantum 1–8.
          </div>
        )}
        <div className="rrplay">
          <Tool label="Rewind" onClick={() => jump(0)}>
            <RotateCcw />
          </Tool>
          <Tool
            label="Previous tick"
            disabled={!tick || !valid}
            onClick={() => jump(tick - 1)}
          >
            <ChevronLeft />
          </Tool>
          <button
            className="rrprimary"
            disabled={!valid}
            onClick={() => {
              if (tick === max) seek(0);
              play(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
            {playing ? "Pause" : "Run"}
          </button>
          <Tool
            label="Next tick"
            disabled={tick === max || !valid}
            onClick={() => jump(tick + 1)}
          >
            <ChevronRight />
          </Tool>
          <input
            type="range"
            min="0"
            max={max}
            value={tick}
            disabled={!valid}
            aria-label="Simulation tick"
            onChange={(e) => jump(+e.target.value)}
          />
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => rate(+e.target.value)}
          >
            {[0.5, 1, 2].map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </div>
        {valid && (
          <section className="card">
            {b ? (
              <div className="rrcompare">
                <Dispatch label="Pinned" r={b} tick={tick} />
                <Dispatch label="Current" r={r} tick={tick} />
              </div>
            ) : (
              <p>
                Ready queue &nbsp;{" "}
                <b>{now.queue.map(name).join(" → ") || "Empty"}</b>
              </p>
            )}
            {b && (
              <Timeline
                title={"Pinned · q = " + b.input.q}
                trace={b}
                tick={tick}
                scale={max}
                select={jump}
              />
            )}
            <Timeline
              title={"Current · q = " + input.q}
              trace={r}
              tick={tick}
              scale={max}
              select={jump}
            />
            <details>
              <summary>Job metrics and dispatch log</summary>
              <Metrics trace={r} />
              {r.turns.map((s, i) => (
                <button key={i} className="rrlog" onClick={() => jump(s.start)}>
                  {s.start}–{s.end} · {name(s.id)}{" "}
                  {s.id
                    ? s.left
                      ? "returns with " + s.left + " left"
                      : "finishes"
                    : "until arrival"}
                </button>
              ))}
            </details>
          </section>
        )}
      </div>
      <aside>
        <section className="card">
          <div className="rrline">
            <h2>Workload</h2>
            <div className="rrtools">
              <Tool
                label="Undo"
                disabled={!history.length}
                onClick={() => {
                  change(history.at(-1)!, true);
                  remember(history.slice(0, -1));
                }}
              >
                <Undo2 />
              </Tool>
              <Tool
                label="Reset workload"
                onClick={() => {
                  change(example);
                  pin(undefined);
                }}
              >
                <RotateCcw />
              </Tool>
            </div>
          </div>
          <label className="rrline">
            Time quantum
            <input
              aria-label="Time quantum"
              type="number"
              min={1}
              max={8}
              value={Number.isNaN(input.q) ? "" : input.q}
              onChange={(e) => change({ ...input, q: e.target.valueAsNumber })}
            />
          </label>
          <div className="rrjob">
            <small>Job</small>
            <small>Arrival</small>
            <small>Burst</small>
          </div>
          {input.jobs.map(({ id, ...j }, i) => (
            <div
              className="rrjob"
              key={id}
              draggable
              onDragStart={(e) => {
                lift(id);
                e.dataTransfer.setData("text/plain", String(id));
              }}
              onDragEnd={() => lift(0)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                move(drag, i);
                lift(0);
              }}
            >
              <span>
                <GripVertical />
                <Dot id={id} />
              </span>
              {(["arrival", "burst"] as const).map((k) => (
                <input
                  aria-label={name(id) + " " + k}
                  key={k}
                  type="number"
                  min={k === "arrival" ? 0 : 1}
                  max={k === "arrival" ? 20 : 8}
                  value={Number.isNaN(j[k]) ? "" : j[k]}
                  onChange={(e) =>
                    change({
                      ...input,
                      jobs: input.jobs.map((a) =>
                        a.id === id ? { ...a, [k]: e.target.valueAsNumber } : a,
                      ),
                    })
                  }
                />
              ))}
              <div className="rrtools">
                <Tool
                  label={"Move " + name(id) + " up"}
                  disabled={!i}
                  onClick={() => move(id, i - 1)}
                >
                  <ChevronUp />
                </Tool>
                <Tool
                  label={"Move " + name(id) + " down"}
                  disabled={i === input.jobs.length - 1}
                  onClick={() => move(id, i + 1)}
                >
                  <ChevronDown />
                </Tool>
                <Tool
                  label={"Remove " + name(id)}
                  disabled={input.jobs.length === 1}
                  onClick={() =>
                    change({
                      ...input,
                      jobs: input.jobs.filter((a) => a.id !== id),
                    })
                  }
                >
                  <X />
                </Tool>
              </div>
            </div>
          ))}
          <button
            disabled={input.jobs.length === 5}
            onClick={() =>
              change({
                ...input,
                jobs: [
                  ...input.jobs,
                  {
                    id: [1, 2, 3, 4, 5].find(
                      (n) => !input.jobs.some((j) => j.id === n),
                    )!,
                    arrival: 0,
                    burst: 2,
                  },
                ],
              })
            }
          >
            <Plus /> Add job
          </button>
          <p>
            Drag rows or use arrows to break arrival ties. Switching costs zero
            ticks.
          </p>
          <label className="rrline">
            At expiry
            <select
              aria-label="Boundary rule"
              value={input.requeueFirst ? "first" : "last"}
              onChange={(e) =>
                change({ ...input, requeueFirst: e.target.value === "first" })
              }
            >
              <option value="last">Arrivals first</option>
              <option value="first">Requeue first</option>
            </select>
          </label>
          <div className="rrtools">
            <button
              disabled={!valid}
              onClick={() => {
                pin(base ? undefined : input);
                jump(0);
              }}
            >
              <Pin />
              {base ? "Unpin" : "Pin baseline"}
            </button>
            <button
              disabled={!valid}
              onClick={() => {
                save({
                  input,
                  tick,
                  baseline: base,
                  lab:
                    JSON.stringify(input) === JSON.stringify(rr.input) &&
                    rr.lab,
                });
                say("Saved to study record");
              }}
            >
              <Disk />
              Save
            </button>
          </div>
          <small role="status">{notice}</small>
        </section>
        {b && first !== undefined ? (
          <section className="card">
            <h3>First difference · tick {first}</h3>
            <p>
              The pinned run dispatches {name(atTick(b, first).cpu)}. The
              current run dispatches {name(atTick(r, first).cpu)}.
            </p>
            {diff && other && diff.first !== other.first && (
              <p>
                <strong>
                  {name(diff.id)} starts {Math.abs(diff.first - other.first)}{" "}
                  ticks {diff.first > other.first ? "later" : "earlier"}.
                </strong>{" "}
                {b.mean === r.mean ? "Mean waiting time stays the same." : ""}
              </p>
            )}
            <button onClick={() => jump(first)}>
              Jump to tick {first} <ArrowRight />
            </button>
          </section>
        ) : null}
        <section className="card">
          <h3>What changes at tick 2?</h3>
          <p>
            Give P1 a longer turn. Watch what happens to P2’s first response.
          </p>
          <button onClick={two}>
            Compare q = 2 and 4 <ArrowRight />
          </button>
        </section>
        <Link
          className="rrnext"
          to={paths[2]}
          onClick={(e) => {
            if (!valid) e.preventDefault();
          }}
        >
          Test these jobs in C <ArrowRight />
        </Link>
      </aside>
    </div>
  );
}

function Lab() {
  const { rr, save } = useRR(),
    input = rr.input ?? example,
    r = run(input);
  const [code, edit] = useState(rr.code ?? starter),
    [guess, predict] = useState(""),
    [result, report] = useState(""),
    [output, print] = useState(""),
    [status, statusSet] = useState(""),
    [bad, locate] = useState(-1);
  const worker = useRef<Worker | null>(null),
    timer = useRef(0);
  const header =
    "int n=" +
    input.jobs.length +
    ", quantum=" +
    input.q +
    ", requeueFirst=" +
    Number(!!input.requeueFirst) +
    ";\n" +
    (["id", "arrival", "burst"] as const)
      .map(
        (k) =>
          "int " + k + "[]={" + input.jobs.map((j) => j[k]).join(",") + "};",
      )
      .join("\n") +
    "\n";
  function stop() {
    worker.current?.terminate();
    worker.current = null;
    clearTimeout(timer.current);
  }
  useEffect(() => stop, []);
  function modify(s: string) {
    edit(s);
    report("");
    print("");
    locate(-1);
    save({ code: s, lab: false });
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([header, code], { type: "text/plain" }),
    );
    link.download = "scheduler.c";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  function execute() {
    stop();
    report("");
    print("");
    locate(-1);
    statusSet("Loading Clang and compiling…");
    const w = new Worker("/compiler/run.js");
    worker.current = w;
    function finish(message: string) {
      stop();
      statusSet("");
      report(message);
    }
    timer.current = window.setTimeout(
      () => finish("Compiler timed out. Retry after the toolchain loads."),
      45000,
    );
    w.onerror = (e) => finish(e.message || "Worker unavailable.");
    w.onmessage = ({ data }) => {
      if (w !== worker.current) return;
      if (data.running) {
        clearTimeout(timer.current);
        timer.current = window.setTimeout(
          () => finish("Stopped after 3 seconds. Check your loop conditions."),
          3000,
        );
        statusSet("Executing…");
        print(data.diagnostics);
        return;
      }
      const text = String(data.output ?? "").trim();
      print((s) => s + text);
      if (data.error) {
        finish(data.error);
        return;
      }
      const actual = text
          ? text.split(/\r?\n/).map((s) => s.trim().replace(/\s+/g, " "))
          : [],
        expected = rows(r);
      const i = Array.from(
        { length: Math.max(actual.length, expected.length) },
        (_, i) => i,
      ).find((i) => actual[i] !== expected[i]);
      if (i !== undefined) {
        locate(i);
        finish(
          "First mismatch on line " +
            (i + 1) +
            ". Expected " +
            (expected[i] ?? "end of output") +
            ". Received " +
            (actual[i] ?? "no line") +
            ".",
        );
        return;
      }
      save({ lab: true, code });
      finish(
        "All " +
          expected.length +
          " intervals match. " +
          (+guess === r.turns[0].end
            ? "Your prediction was correct."
            : "The first interval ends at tick " + r.turns[0].end + "."),
      );
    };
    w.postMessage(header + '#line 1 "scheduler.c"\n' + code);
  }
  return (
    <div className="rrgrid">
      <section className="card">
        <div className="rrline">
          <h2>scheduler.c</h2>
          <button disabled={!!status} onClick={() => modify(starter)}>
            Restore example
          </button>
        </div>
        <pre>{header}</pre>
        <textarea
          aria-label="C source"
          className="rreditor"
          disabled={!!status}
          spellCheck={false}
          value={code}
          maxLength={20000}
          onChange={(e) => modify(e.target.value)}
        />
        <div className="rrtools">
          <button
            className="rrprimary"
            onClick={execute}
            disabled={!!status || guess === "" || !code.trim()}
          >
            <Play /> Compile and run
          </button>
          {status && (
            <button
              onClick={() => {
                stop();
                statusSet("");
                report("Stopped.");
              }}
            >
              Stop
            </button>
          )}
          <button disabled={!!status} onClick={download}>
            Download C
          </button>
          <small>{status || "Clang · WebAssembly"}</small>
        </div>
        <h3>Program output</h3>
        <pre aria-label="Program output">{output || "Waiting for a run"}</pre>
        <p role="status">{result}</p>
        {result.startsWith("All ") && (
          <Timeline trace={r} tick={r.time} title="Verified schedule" />
        )}
        {bad >= 0 && r.turns[bad] && (
          <p>
            At tick {r.turns[bad].start}, the queue before dispatch is{" "}
            {r.turns[bad].order.map(name).join(" → ") || "empty"}.
          </p>
        )}
      </section>
      <aside>
        <section className="card">
          <h2>Trace a CPU turn</h2>
          <p>
            1. Use the jobs from your <Link to={paths[1]}>playground</Link>. The
            input declarations above the editor compile with your source.
          </p>
          <p>2. Predict when the first interval ends, including idle time.</p>
          <label className="rrline">
            First end tick
            <input
              type="number"
              min={0}
              value={guess}
              onChange={(e) => predict(e.target.value)}
            />
          </label>
          <p>
            3. Edit the loop. Print one line for each turn with four numbers.
          </p>
          <pre>start end job remaining</pre>
          <p>
            Job 0 means idle. Try moving the requeue before the arrival check.
            Which workload exposes the difference?
          </p>
          <details>
            <summary>Read the original example</summary>
            <pre>{starter}</pre>
          </details>
        </section>
        <section className="card">
          <h3>Local execution</h3>
          <p>
            First use loads about 60 MB. Your code runs inside a temporary
            browser worker. Execution stops after 3 seconds.
          </p>
          <a href="/compiler/LICENSE.txt">Compiler license</a>
        </section>
        <Link className="rrnext" to={paths[3]}>
          Try the boundary challenge <ArrowRight />
        </Link>
      </aside>
    </div>
  );
}
function Challenge() {
  const { rr, save } = useRR(),
    v = rr.variant ?? 0,
    q = [2, 3, 1][v];
  const [order, choose] = useState<(1 | 2)[]>(rr.draft?.order ?? []),
    [answer, setAnswer] = useState(rr.draft?.answer ?? ""),
    [hint, reveal] = useState(0),
    [feedback, tell] = useState(""),
    [reverse, flip] = useState(rr.draft?.reverse ?? false);
  useEffect(() => {
    save({ draft: { order, answer, reverse } });
  }, [order, answer, reverse]);
  const test: Input = {
    q,
    requeueFirst: reverse,
    jobs: [
      { id: 1, arrival: 0, burst: q + 2 },
      { id: 2, arrival: q, burst: 1 },
    ],
  };
  const r = run(test),
    expected = r.turns[1],
    passed = feedback.startsWith("Correct");
  function clear() {
    choose([]);
    setAnswer("");
    reveal(0);
    tell("");
  }
  function check() {
    const right = order[0] === expected.id;
    const ok = right && +answer === r.stats[1].finish;
    const message = ok
      ? "Correct. " +
        (reverse ? "A rejoins first." : "B joins first.") +
        " B finishes at tick " +
        r.stats[1].finish +
        " and waits " +
        r.stats[1].wait +
        " ticks."
      : !right
        ? "At tick " +
          q +
          ", your first dispatch differs. Check when B joins relative to A’s return."
        : "Your queue is correct. Count B’s one tick of service after its first dispatch.";
    tell(message);
    save({
      passed: rr.passed || (ok && !reverse),
      attempts: [
        (reverse ? "Requeue first" : "Arrivals first") +
          " · q=" +
          q +
          " · " +
          message,
        ...(rr.attempts ?? []),
      ].slice(0, 20),
    });
  }
  return (
    <div className="rrgrid">
      <section className="card">
        <h2>Who gets the next turn?</h2>
        <p>
          A arrives at 0 and needs {q + 2} ticks. B arrives at {q} and needs one
          tick. Quantum = {q}.
        </p>
        <div className="rrhint">
          At tick {q},{" "}
          {reverse
            ? "requeue the expired job before admitting simultaneous arrivals."
            : "admit simultaneous arrivals before requeuing the expired job."}
        </div>
        <p>Place both jobs in dispatch order. The left slot runs first.</p>
        <div className="rrslots">
          {[0, 1].map((i) => (
            <button
              key={i}
              disabled={!order[i]}
              onClick={() => {
                choose(order.filter((n) => n !== order[i]));
                tell("");
              }}
              style={
                order[i]
                  ? { background: color(order[i]), color: "#422f27" }
                  : {}
              }
            >
              {order[i] ? (order[i] === 1 ? "A" : "B") : i ? "Second" : "First"}
            </button>
          ))}
        </div>
        <div className="rrtools">
          {([1, 2] as const).map((id) => (
            <button
              key={id}
              disabled={order.includes(id)}
              onClick={() => {
                choose([...order, id]);
                tell("");
              }}
            >
              Place {id === 1 ? "A" : "B"}
            </button>
          ))}
          <button onClick={clear}>Clear</button>
        </div>
        <label className="rrline">
          When does B finish?
          <input
            type="number"
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              tell("");
            }}
          />
        </label>
        <div className="rrtools">
          <button
            className="rrprimary"
            disabled={order.length !== 2 || !answer}
            onClick={check}
          >
            Check answer
          </button>
          <button onClick={() => reveal(Math.min(3, hint + 1))}>
            <Lightbulb />
            Hint {hint}/3
          </button>
        </div>
        {hint > 0 && (
          <p>
            {
              [
                "Subtract the quantum from A’s burst. Does A finish?",
                "Two events happen at the boundary. Apply the rule above before dispatching.",
                (expected.id === 2 ? "B" : "A") +
                  " is first. B’s finish time is its start plus one.",
              ][hint - 1]
            }
          </p>
        )}
        <p role="status">{feedback}</p>
        {feedback && (
          <div className="rrhint">
            At tick {q}, just before dispatch
            <br />
            Your order · {order.map((x) => (x === 1 ? "A" : "B")).join(" → ")}
            <br />
            Rule order ·{" "}
            {expected.order.map((x) => (x === 1 ? "A" : "B")).join(" → ")}
          </div>
        )}
        {passed && (
          <>
            <Timeline title="A = P1 · B = P2" trace={r} tick={q} />
            <button
              onClick={() => {
                save({ variant: (v + 1) % 3 });
                flip(false);
                clear();
              }}
            >
              Retry with different inputs <ArrowRight />
            </button>
          </>
        )}
      </section>
      <aside>
        <section className="card">
          <h3>Compare boundary rules</h3>
          <label>
            <input
              type="checkbox"
              checked={reverse}
              onChange={() => {
                flip(!reverse);
                clear();
              }}
            />{" "}
            Requeue first
          </label>
          <p>
            Only the order of simultaneous events changes. Keep the quantum and
            workloads fixed.
          </p>
          <Link
            to={paths[1]}
            onClick={() =>
              save({ input: test, baseline: undefined, tick: q, lab: false })
            }
          >
            Copy inputs to playground <ArrowRight />
          </Link>
        </section>
        <section className="card">
          <h3>Attempt history</h3>
          {!rr.attempts?.length && <p>Your first check will appear here.</p>}
          {rr.attempts?.slice(0, 4).map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </section>
      </aside>
    </div>
  );
}
function Reference() {
  const r = run(example);
  return (
    <div className="rrgrid">
      <section className="card">
        <h2>Round Robin at a glance</h2>
        <p>
          Each ready process gets up to one quantum on the CPU. An unfinished
          process goes to the back of the queue. A process that finishes early
          releases the CPU immediately.
        </p>
        <Timeline title="Bursts 5, 3, 1, 4 · q = 2" trace={r} tick={r.time} />
        <Metrics trace={r} />
        <h3>Worked example</h3>
        <p>
          P2 first runs at 2 and finishes at 10. It arrived at 0 and used 3 CPU
          ticks, so it waited 10 − 0 − 3 = 7 ticks. Mean wait = (8 + 7 + 4 + 8)
          / 4 = 6.75 ticks.
        </p>
        <h3>Dispatch rule</h3>
        <pre>{`If empty, skip to the next arrival.
Take the front job.
Run for min(remaining, quantum).
Admit arrivals in chronological order.
Append the job if it still has work.
Repeat until all jobs finish.`}</pre>
        <Link to={paths[3]}>
          Practice an arrival at expiry <ArrowRight />
        </Link>
      </section>
      <aside>
        <section className="card">
          <h3>Formulas</h3>
          <p>Turnaround = finish − arrival</p>
          <p>Waiting = turnaround − burst</p>
          <p>Response = first start − arrival</p>
          <small>One CPU burst per job, zero switch cost.</small>
        </section>
        <section className="card">
          <h3>Common exam trap</h3>
          <p>
            Response counts only the wait before the first turn. Waiting
            includes later turns too.
          </p>
          <p>
            A quantum at least as long as every burst gives first-come,
            first-served order here. Smaller quanta may increase switching
            overhead on real hardware.
          </p>
        </section>
      </aside>
    </div>
  );
}
