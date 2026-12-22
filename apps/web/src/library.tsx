import { LabPreview } from "../../../packages/scene/LabPreview";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Check, ChevronLeft, Folder, FileText } from "lucide-react";
import { Disclosure, Row, tabs, unitIcons } from "../../../packages/ui/shared";
import {
  byKey,
  catalog,
  groups,
  lessons,
  href,
  unit,
  overview,
  section,
  type Entry,
} from "../../../content/os/course";
import { exportData, restore, switchMode, update, useStudy } from "./store";
import { Save, Notes } from "./lesson";
export const topics = [
  [
    "Definitions and Terminology",
    "Process",
    "A running instance of a program with its own identity, execution state and resources.",
    "II.01",
  ],
  [
    "Formulas",
    "Waiting time",
    "For a CPU-only job with no I/O, waiting time = completion − arrival − CPU burst. A job arriving at 0 and finishing at 13 after 5 ticks of service waited 8 ticks.",
    "II.09",
  ],
  [
    "Algorithms",
    "Round Robin",
    "Dispatch the first ready job. Run it until completion or the end of its quantum. Put an unfinished runnable job at the tail.",
    "II.12",
  ],
  [
    "Important Diagrams",
    "Process states",
    "Ready → Running → Waiting → Ready. I/O completion makes a job eligible to run. Dispatch gives it the CPU.",
    "II.02",
  ],
  [
    "Comparison Tables",
    "FIFO and LRU",
    "A hit leaves the FIFO order unchanged. LRU moves the referenced page to the newest position in its recency list.",
    "IV.09",
  ],
  [
    "Linux Commands",
    "pwd",
    "Print the current working directory. Compare the result before and after changing into a different directory.",
    "S06",
  ],
];
export function findItems(q: string) {
  const term = q.toLowerCase().trim();
  return [
    ...catalog.map((e) => ({
      title: e.title,
      label: e.id + " · " + tabs.find((t) => t[0] === section(e.kind))?.[1],
      to: href(e),
      extra: e.aliases.map((a) => "Ex " + a).join(" "),
    })),
    {
      title: "Round Robin",
      label: "Quick Reference",
      to: "/os/reference/round-robin",
      extra: "CPU scheduling quantum",
    },
    ...topics.map(([name, title], i) => ({
      title,
      label: name,
      to: "/os/reference/item/" + (i + 1),
      extra: "",
    })),
    ...[
      ["Syllabus", "syllabus"],
      ["My work", "me"],
      ["Reference", "reference"],
    ].map(([title, id]) => ({
      title,
      label: "Course",
      to: "/os/" + id,
      extra: "",
    })),
  ].filter((x) =>
    term
      .split(/\s+/)
      .every((t) =>
        (x.title + " " + x.label + " " + x.extra).toLowerCase().includes(t),
      ),
  );
}
const labels = [
  "Quick Reference",
  "Study Materials",
  "Previous-Year Questions",
];
export function Library({
  tab,
  item,
  g,
}: {
  tab: string;
  item?: Entry;
  g: number;
}) {
  const { profile, temporary } = useStudy();
  const loc = useLocation(),
    path = loc.pathname,
    tail = path.split("/").at(-1)!,
    url = path + loc.search;
  const [error, setError] = useState("");
  const isTab = path === "/os/" + tab;
  let title = tabs.find((t) => t[0] === tab)?.[1] ?? "Course",
    summary = "",
    content: React.ReactNode = null;
  const origin = lessons.find((e) =>
    profile.last?.startsWith(href(e).split("?")[0] + "?"),
  );
  const lessonRows = (u: number) =>
    lessons
      .filter((e) => unit(e) === u)
      .map((e) => (
        <Row
          key={e.id}
          title={e.title}
          label={e.id}
          to={href(e)}
          icon={
            profile.done.includes(e.id) ? (
              <Check size={18} />
            ) : (
              <BookOpen size={17} />
            )
          }
        />
      ));
  const groupRows = groups.map((name, n) => {
    const I = unitIcons[n];
    return (
      <Row
        key={n}
        icon={<I size={18} />}
        title={name}
        label={lessons.filter((e) => unit(e) === n).length + " lessons"}
        to={overview(n)}
      />
    );
  });
  const row = (e: Entry) => (
    <Row key={e.key} to={href(e)} title={e.title} label={e.id} />
  );
  if (item) {
    title = item.title;
    summary = item.intro;
    content = (
      <>
        <div className="sheetTop">
          {item.kind === "lab"
            ? "Practical brief"
            : item.kind === "play"
              ? "Experiment guide"
              : "Practice question"}{" "}
          · {item.id}
          <Save url={url} />
        </div>
        <LabPreview id={item.id} reduce={profile.reduce} />
        {item.steps.length > 0 && (
          <ol>
            {item.steps.map((x) => (
              <li key={x.key}>{x.title}</li>
            ))}
          </ol>
        )}
        <Notes id={item.key} />
        <h3>Related tutorials</h3>
        {lessons.filter((e) => e.related.includes(item.key)).map(row)}
      </>
    );
  } else if (tab === "tutorials" && g >= 0) {
    title = groups[g];
    summary =
      g === 0
        ? "Eight short lessons to get comfortable with computers, files and terminals."
        : "Unit " + g + " · 9 theory hours";
    content = (
      <>
        {lessonRows(g)}
        <h3>Explore this unit</h3>
        {[
          ...new Set(
            lessons.filter((e) => unit(e) === g).flatMap((e) => e.related),
          ),
        ]
          .filter((k) => !k.startsWith("exercise"))
          .map((k) => row(byKey(k)))}
      </>
    );
  } else if (path === "/os/syllabus" || path === "/os/tutorials") {
    if (tail === "syllabus") {
      title = "Course syllabus";
      summary =
        "CS23431 · 5 credits · 45 theory hours and 60 practical hours. Start Here is optional.";
    } else summary = "Choose a starting point. Every unit is open.";
    content = (
      <>
        {groupRows}
        <Row title="15 practicals" to="/os/practicals" />
      </>
    );
  } else if (path === "/os/me") {
    title = "My work";
    summary = profile.done.length + " of 76 lessons completed";
    content = (
      <>
        {profile.last && (
          <Row
            title={"Continue " + (origin?.title ?? "learning")}
            to={profile.last}
          />
        )}
        {profile.rr && (
          <>
            <h3>Round Robin</h3>
            <Row
              title="Resume workload"
              label={"Tick " + (profile.rr.tick ?? 0)}
              to="/os/playground/P05"
            />
            <Row
              title="C practical"
              label={profile.rr.lab ? "Trace verified" : "Continue"}
              to="/os/practicals/L05"
            />
            <Row
              title="Boundary challenge"
              label={profile.rr.passed ? "Solved" : "Continue"}
              to="/os/exercises/II.12"
            />
          </>
        )}
        <h3>Bookmarks</h3>
        {profile.saved.length ? (
          profile.saved.map((s) => {
            const e = catalog.find(
              (x) => href(x).split("?")[0] === s.split("?")[0],
            );
            return (
              <Row
                key={s}
                title={e?.title ?? s}
                label={
                  s.includes("?step=") ? "Step " + s.split("=").pop() : e?.id
                }
                to={s}
              />
            );
          })
        ) : (
          <p>Bookmark a step to keep it here.</p>
        )}
        <h3>Notes</h3>
        {Object.keys(profile.notes)
          .filter((k) => profile.notes[k])
          .map((k) => {
            const e = catalog.find(
              (x) => x.key === k || x.steps.some((s) => s.key === k),
            );
            if (k === "ref:RR")
              return (
                <Row
                  key={k}
                  title="Round Robin reference"
                  label={profile.notes[k].slice(0, 90)}
                  to="/os/reference/round-robin"
                />
              );
            return e ? (
              <Row
                key={k}
                title={e.title}
                label={profile.notes[k].slice(0, 90)}
                to={href(
                  e,
                  Math.max(1, e.steps.findIndex((s) => s.key === k) + 1),
                )}
              />
            ) : null;
          })}
        <h3>Preferences</h3>
        <label>
          <input
            type="checkbox"
            checked={profile.reduce}
            onChange={(e) => update({ reduce: e.target.checked })}
          />{" "}
          Reduce motion
        </label>
        <p>
          {temporary
            ? "Temporary session. Close this tab to discard its progress."
            : "Your progress stays in this browser. Use a temporary session on a shared computer."}
        </p>
        <div className="actions">
          <button className="btn ghost" onClick={switchMode}>
            {temporary ? "End temporary session" : "Start temporary session"}
          </button>
          <button className="btn ghost" onClick={exportData}>
            Export
          </button>
          <label className="btn ghost">
            Import
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f)
                  try {
                    await restore(f);
                    setError("");
                  } catch {
                    setError(
                      "Invalid study record. Your current work is unchanged.",
                    );
                  }
              }}
            />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
      </>
    );
  } else if (tab === "reference" && isTab) {
    summary = "Look up a concept or find course resources.";
    content = labels.map((name, i) => (
      <Row
        key={name}
        title={name}
        icon={<Folder size={18} />}
        to={"/os/reference/" + ["library", "materials", "papers"][i]}
      />
    ));
  } else if (path === "/os/reference/library") {
    title = labels[0];
    content = (
      <>
        <Row
          title="Round Robin"
          label="CPU scheduling · Worked example"
          to="/os/reference/round-robin"
        />
        {topics.map(([name, t], i) => (
          <Row
            key={name}
            title={name}
            label={t}
            to={"/os/reference/item/" + (i + 1)}
          />
        ))}
      </>
    );
  } else if (path.startsWith("/os/reference/item/") && topics[+tail - 1]) {
    const [name, t, body, id] = topics[+tail - 1];
    title = t;
    summary = name;
    content = (
      <>
        <p>{body}</p>
        <Row
          title="Open related lesson"
          label={id}
          to={href(byKey("lesson:" + id))}
        />
      </>
    );
  } else if (path === "/os/reference/materials") {
    title = labels[1];
    content = (
      <>
        <Disclosure name="Theory" icon={<FileText size={17} />}>
          {groupRows}
        </Disclosure>
        <Disclosure name="Practicals" icon={<FileText size={17} />}>
          {catalog.filter((e) => e.kind === "lab").map(row)}
        </Disclosure>
      </>
    );
  } else if (path === "/os/reference/papers") {
    title = labels[2];
    content = (
      <>
        {["CAT Papers", "Semester Papers", "Frequently Repeated Questions"].map(
          (t, i) => (
            <Disclosure key={t} name={t}>
              {i < 2 ? (
                <p>No verified papers are available yet.</p>
              ) : (
                ["CAT", "Semester"].map((type) => (
                  <Disclosure name={type} key={type}>
                    {groups.slice(1).map((n) => (
                      <p key={n}>{n} · No verified repeats yet</p>
                    ))}
                  </Disclosure>
                ))
              )}
            </Disclosure>
          ),
        )}
      </>
    );
  } else if (isTab && ["practicals", "exercises", "playground"].includes(tab)) {
    const records = catalog.filter((e) => section(e.kind) === tab);
    summary =
      tab === "exercises"
        ? "Choose a question and record your reasoning."
        : tab === "practicals"
          ? "Browse the 15 laboratory briefs and plan your approach."
          : "Explore the guided experiments and their checkpoints.";
    content =
      tab === "exercises"
        ? groups.slice(1).map((x, i) => (
            <Disclosure name={x} key={x}>
              {records.filter((r) => unit(r) === i + 1).map(row)}
            </Disclosure>
          ))
        : records.map(row);
  } else {
    title = "Page unavailable";
    summary = "Choose a unit to continue.";
    content = groupRows;
  }
  return (
    <main className="browse">
      <div className="page">
        <div className="intro">
          <h1>{title}</h1>
          <p>{summary}</p>
        </div>
        <div className="card sheet">{content}</div>
      </div>
      <aside className="sideLinks card">
        <h3>Course links</h3>
        {profile.last && (
          <Row
            title={"Return to " + (origin?.id ?? "lesson")}
            label={"Step " + profile.last.split("=").pop()}
            icon={<ChevronLeft size={16} />}
            to={profile.last}
          />
        )}
        <Row title="Course home" to="/os" />
        <Row title="Syllabus" to="/os/syllabus" />
        <Row title="My work" to="/os/me" />
        {tab === "reference" && !isTab && (
          <Row title="Reference" to="/os/reference" />
        )}
      </aside>
    </main>
  );
}
