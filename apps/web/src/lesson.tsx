import { example } from "../../../packages/rr";
import { useEffect, useLayoutEffect, useRef, useState, Fragment } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Pause,
  Play,
  RotateCcw,
  Bookmark,
  Lightbulb,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { Goals, StepBar, unitIcons, Row } from "../../../packages/ui/shared";
import { Machine, Queue, Paging } from "../../../packages/scene/Machine";
import { featured, parts } from "../../../content/os/featured";
import {
  byKey,
  groups,
  href,
  lessons,
  manifest,
  overview,
  unit,
  type Entry,
} from "../../../content/os/course";
import { useStudy, update, toggle } from "./store";

function Copy({ value }: { value: string }) {
  return (
    <p>
      {value
        .split("**")
        .map((s, i) =>
          i % 2 ? (
            <strong key={i}>{s}</strong>
          ) : (
            <Fragment key={i}>{s}</Fragment>
          ),
        )}
    </p>
  );
}
export function Save({ url }: { url: string }) {
  const saved = useStudy().profile.saved.includes(url);
  return (
    <button
      aria-label={saved ? "Remove bookmark" : "Bookmark this page"}
      title={saved ? "Remove bookmark" : "Bookmark this page"}
      className="bare"
      onClick={() => toggle("saved", url)}
    >
      <Bookmark fill={saved ? "currentColor" : "none"} size={16} />
    </button>
  );
}
export function Lesson({
  entry,
  home = false,
}: {
  entry: Entry;
  home?: boolean;
}) {
  const nav = useNavigate(),
    loc = useLocation(),
    { profile } = useStudy();
  const id = entry.id,
    steps = entry.steps,
    g = unit(entry),
    Icon = unitIcons[g],
    idx = lessons.indexOf(entry);
  const i = Math.max(
    0,
    Math.min(
      steps.length,
      parseInt(new URLSearchParams(loc.search).get("step") || "1") || 1,
    ) - 1,
  );
  const step = steps[i],
    url = href(entry, i + 1),
    demo = featured[id],
    scene = manifest.scenes[step.key];
  const [part, select] = useState(""),
    [pause, setPause] = useState(false),
    [epoch, replay] = useState(0),
    [letter, type] = useState("A"),
    [commit, save] = useState(false),
    [show, reveal] = useState(false);
  const [allowed, allow] = useState(true);
  const [direction, dir] = useState(1);
  const [guess, chooseProcess] = useState("");
  const end = i === steps.length - 1,
    predict = i === steps.length - 2,
    complete = profile.done.includes(id);
  const reader = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    if (id === "I.01" && i === 3 && !allowed && n === 4) return;
    if (n < 0 || n >= steps.length || n === i) return;
    dir(n > i ? 1 : -1);
    if (
      !profile.reduce &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      const body = reader.current!;
      body.querySelector(".outgoing")?.remove();
      const card = body.querySelector(".copy")!;
      const old = card.cloneNode(true) as HTMLElement;
      old.className = "outgoing";
      old.inert = true;
      old.style.top = -body.scrollTop + "px";
      old.style.setProperty("--shift", (n > i ? -36 : 36) + "px");
      body.append(old);
      setTimeout(() => old.remove(), 180);
    }
    nav(href(entry, n + 1), { replace: !home });
  };
  useLayoutEffect(() => {
    if (!home) update({ last: url });
    if (
      stage.current &&
      window.scrollY > 0 &&
      window.matchMedia("(max-width:899px)").matches
    )
      window.scrollTo(
        0,
        Math.min(
          window.scrollY,
          stage.current
            .parentElement!.querySelector(".lessonTop")!
            .getBoundingClientRect().bottom +
            window.scrollY +
            12,
        ),
      );
    select("");
    setPause(false);
    reveal(false);
    save(false);
    allow(true);
    if (reader.current) reader.current.scrollTop = 0;
  }, [url, home]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector("dialog[open],.drawer") ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as Element)?.closest(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
      if (
        e.code === "Space" &&
        demo &&
        !(e.target as Element)?.closest("button,[role=button]")
      ) {
        e.preventDefault();
        setPause((x) => !x);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function finish() {
    if (!complete) toggle("done", id);
    nav(
      lessons[idx + 1] && unit(lessons[idx + 1]) === g
        ? href(lessons[idx + 1])
        : overview(g),
    );
  }
  const goals = demo?.goals ?? [
    steps[0].title,
    steps[2].title,
    steps[4].title,
    "Test your prediction",
    "Explain the outcome",
  ];
  const intro =
    home && profile.last
      ? lessons.find((x) =>
          profile.last?.startsWith(href(x).split("?")[0] + "?"),
        )
      : undefined;
  const value =
    id === "S01"
      ? ["", letter, "A", "AB", "ABC", commit ? "ABC" : "AB", "", "AB"][i]
      : id === "I.01" && i > 4
        ? "AB"
        : "";
  const badge = end
    ? "Recap"
    : predict
      ? "Predict"
      : i === 0
        ? "Concept"
        : i < 4
          ? "How it works"
          : "Example";
  return (
    <>
      <main className="lesson">
        <div className="lessonTop">
          <div className="intro">
            <h1>{entry.title}</h1>
            <p>{demo?.summary ?? entry.intro}</p>
          </div>
          <div className="crumbs">
            <Link to="/os/tutorials">
              <BookOpen size={14} />
              Tutorials
            </Link>
            <Link to={overview(g)}>
              <Icon size={14} />
              {groups[g]}
            </Link>
          </div>
        </div>
        <div className={"stage " + (demo ? "" : "readingStage")} ref={stage}>
          {scene === "reading" ? (
            <div key={step.key} className="reading card">
              <small>
                {id} · {badge}
              </small>
              <h2>{step.title}</h2>
              <Copy value={step.prompt!} />
              {!predict && <aside>{step.feedback}</aside>}
              <Link to={overview(g)}>
                Explore {groups[g]} <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <>
              {scene === "queue" ? (
                <Queue
                  epoch={epoch}
                  reduce={profile.reduce}
                  step={i}
                  paused={pause}
                />
              ) : scene === "paging" ? (
                <Paging
                  epoch={epoch}
                  reduce={profile.reduce}
                  step={i}
                  paused={pause}
                />
              ) : (
                <Machine
                  epoch={epoch}
                  reduce={profile.reduce}
                  paused={pause}
                  step={i}
                  request={id === "I.01"}
                  allowed={allowed}
                  selected={part}
                  onSelect={(x) => select(x === part ? "" : x)}
                  value={value}
                  saved={
                    id === "S01" && i >= 4 && i !== 6
                      ? commit && i === 5
                        ? "ABC"
                        : "AB"
                      : ""
                  }
                />
              )}
              <div className="hud">
                <button
                  className="tool"
                  title={pause ? "Resume" : "Pause"}
                  aria-label={pause ? "Resume" : "Pause"}
                  onClick={() => setPause(!pause)}
                >
                  {pause ? <Play size={16} /> : <Pause size={16} />}
                </button>
                <button
                  className="tool"
                  title="Replay scene"
                  aria-label="Replay scene"
                  onClick={() => {
                    replay((v) => v + 1);
                    setPause(false);
                  }}
                >
                  <RotateCcw size={16} />
                </button>
                {pause && <span>Paused</span>}
              </div>
            </>
          )}
        </div>
      </main>
      <aside className="rail">
        <section className="card stepCard">
          <div className="stepHead">
            <span>
              Step {i + 1} of {steps.length}
            </span>
            <Save url={url} />
            <b className="kind" key={badge}>
              {badge}
            </b>
          </div>
          <div className="reader" ref={reader}>
            <div
              className="copy"
              key={step.key}
              style={
                { "--shift": direction * 36 + "px" } as React.CSSProperties
              }
            >
              <h2 aria-live="polite">{step.title}</h2>
              {demo ? (
                demo.copy[i].map((t) => <Copy key={t} value={t} />)
              ) : (
                <Copy value={entry.intro} />
              )}
              {id === "II.12" && (
                <>
                  {i === 0 && (
                    <label>
                      Who runs after P1’s first two ticks?{" "}
                      <select
                        aria-label="Next process prediction"
                        value={guess}
                        onChange={(e) => chooseProcess(e.target.value)}
                      >
                        <option value="">Predict</option>
                        {["P1", "P2", "P3", "P4"].map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  {i === 1 && guess && (
                    <p role="status">
                      {guess === "P2" ? "Correct." : "You chose " + guess + "."}{" "}
                      P2 was waiting first. P1 returns behind P4.
                    </p>
                  )}
                  <div className="rrhandoff">
                    <button
                      className="textbtn"
                      onClick={() => {
                        update({
                          rr: {
                            ...profile.rr,
                            input: {
                              ...example,
                              q: i === 5 ? 3 : i === 6 ? 6 : 2,
                            },
                            tick: i === 1 ? 2 : i === 2 ? 5 : 0,
                            baseline: example,
                            lab: false,
                          },
                        });
                        nav("/os/playground/P05");
                      }}
                    >
                      Copy example to playground →
                    </button>
                    {profile.rr?.input && (
                      <Link to="/os/playground/P05">Resume playground</Link>
                    )}
                    <Link to="/os/practicals/L05">C practical</Link>
                    <Link to="/os/exercises/II.12">Challenge</Link>
                    <Link to="/os/reference/round-robin">Quick reference</Link>
                  </div>
                </>
              )}
              {intro && (
                <Link className="continue" to={profile.last!}>
                  Continue {intro.id} · Step {profile.last!.split("=").pop()}{" "}
                  <ChevronRight size={14} />
                </Link>
              )}
              {predict ? (
                <div className="inset">
                  <Copy value={step.prompt!} />
                  <button className="textbtn" onClick={() => reveal(!show)}>
                    {show ? "Hide answer" : "Reveal answer"}
                  </button>
                  {show && <Copy value={step.feedback!} />}
                </div>
              ) : end ? (
                <>
                  <div className="inset">{step.feedback}</div>
                  {entry.related.map((k) => (
                    <Row
                      key={k}
                      title={byKey(k).title}
                      label={k.split(":")[1]}
                      to={href(byKey(k))}
                    />
                  ))}
                </>
              ) : (
                <>
                  {id === "S01" && i === 0 && (
                    <div className="flow">
                      <div>
                        Keyboard <span>Input</span>
                      </div>
                      <small>↓</small>
                      <div>
                        CPU <span>Processing</span>
                      </div>
                      <small>↓</small>
                      <div>
                        Display <span>Output</span>
                      </div>
                    </div>
                  )}
                  {id === "S01" && i === 1 && (
                    <div className="inset">
                      Type a letter{" "}
                      {["A", "B"].map((c) => (
                        <button
                          key={c}
                          aria-pressed={letter === c}
                          className="tool"
                          onClick={() => {
                            type(c);
                            select("");
                          }}
                        >
                          {c}
                        </button>
                      ))}
                      <p>Editor · {letter} &nbsp; Drive · empty</p>
                    </div>
                  )}
                  {id === "S01" && i === 5 && (
                    <div className="inset">
                      <label>
                        <input
                          type="checkbox"
                          checked={commit}
                          onChange={(e) => save(e.target.checked)}
                        />{" "}
                        Save C before restart
                      </label>
                      <p>Reopened file · {value}</p>
                    </div>
                  )}
                  {id === "I.01" && i === 3 && (
                    <div className="inset">
                      <label>
                        <input
                          type="checkbox"
                          checked={allowed}
                          onChange={(e) => allow(e.target.checked)}
                        />{" "}
                        Allow this user to read
                      </label>
                      <p role="status">
                        {allowed
                          ? "Read access granted. Continue to storage."
                          : "Access denied. No data was read. Restore permission to continue."}
                      </p>
                    </div>
                  )}
                  {id === "II.12" && i === 0 && (
                    <table>
                      <thead>
                        <tr>
                          <th>Process</th>
                          <th>Burst</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[5, 3, 1, 4].map((v, j) => (
                          <tr key={j}>
                            <td>P{j + 1}</td>
                            <td>{v} ticks</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {part ? (
                    <div className="inset" role="status">
                      <strong>{part}</strong>
                      <p>{parts[part]}</p>
                    </div>
                  ) : (
                    demo &&
                    !(id === "I.01" && i === 3) &&
                    !(id === "S01" && [0, 1, 5].includes(i)) && (
                      <div className="inset">
                        <Lightbulb size={16} /> {step.feedback}
                      </div>
                    )
                  )}
                  {!demo && (
                    <>
                      <p>
                        Record what you expect to happen and compare your
                        reasoning with the example.
                      </p>
                      <Notes id={step.key} />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
        <Goals
          items={goals}
          completed={
            complete
              ? 5
              : Math.min(5, [0, 1, 2, 3, 3, 4, 4, 5][i] + (end ? 1 : 0))
          }
        />
      </aside>
      <StepBar
        names={steps.map((x) => x.title)}
        index={i}
        set={go}
        title={entry.title}
        meta={"Lesson " + (idx + 1) + " of 76   ·   " + entry.id}
        finish={finish}
        blocked={id === "I.01" && i === 3 && !allowed}
        finalLabel={complete ? "Continue" : "Finish"}
      />
    </>
  );
}
export function Notes({ id }: { id: string }) {
  const { profile } = useStudy();
  return (
    <label className="notes">
      My notes
      <textarea
        maxLength={20000}
        value={profile.notes[id] ?? ""}
        placeholder="Write your prediction…"
        onChange={(e) =>
          update({ notes: { ...profile.notes, [id]: e.target.value } })
        }
      />
    </label>
  );
}
