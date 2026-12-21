import {
  BookOpen,
  FlaskConical,
  Play,
  Braces,
  LibraryBig,
  Home,
  Layers,
  Copy,
  LockKeyhole,
  MemoryStick,
  Folder,
  Check,
  ChevronRight,
  ChevronLeft,
  BookMarked,
  GraduationCap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useState, type ReactNode } from "react";
export const tabs = [
  ["tutorials", "Tutorials", BookOpen],
  ["practicals", "Practicals", FlaskConical],
  ["playground", "Playground", Play],
  ["exercises", "Exercises", Braces],
  ["reference", "Reference", LibraryBig],
] as const;
export const unitIcons = [Home, Layers, Copy, LockKeyhole, MemoryStick, Folder];
export function Disclosure({
  name,
  count,
  icon,
  children,
  active = false,
  expanded = false,
}: {
  name: string;
  count?: string;
  icon?: ReactNode;
  children: ReactNode;
  active?: boolean;
  expanded?: boolean;
}) {
  const [open, set] = useState(expanded);
  return (
    <div
      className={"group" + (open ? " open" : "") + (active ? " active" : "")}
    >
      <button
        className="groupHead"
        onClick={() => set(!open)}
        aria-expanded={open}
      >
        <ChevronRight size={14} />
        {icon}
        <span>{name}</span>
        <small>{count}</small>
      </button>
      <div className="reveal" inert={!open}>
        <div>
          <div className="branch">{children}</div>
        </div>
      </div>
    </div>
  );
}
export function Mark({ done }: { done: boolean }) {
  return (
    <i className={"mark" + (done ? " done" : "")}>
      {done && <Check size={9} strokeWidth={3.5} />}
    </i>
  );
}
export function Goals({
  items,
  completed,
}: {
  items: string[];
  completed: number;
}) {
  return (
    <section className="card goals">
      <h3>
        <GraduationCap size={20} />
        You’ll learn{" "}
        <small>
          {completed}/{items.length}
        </small>
      </h3>
      {items.map((x, i) => (
        <div
          className={i < completed ? "reached" : ""}
          key={x}
          style={{ animationDelay: i * 50 + "ms" }}
        >
          <Mark done={i < completed} />
          {x}
        </div>
      ))}
    </section>
  );
}
export function Row({
  to,
  title,
  label,
  icon = <BookMarked size={17} />,
}: {
  to: string;
  title: string;
  label?: string;
  icon?: ReactNode;
}) {
  return (
    <Link to={to} className="row">
      {icon}
      <span>
        {title}
        {label && <small>{label}</small>}
      </span>
      <ChevronRight size={16} />
    </Link>
  );
}
export function StepBar({
  names,
  index,
  set,
  finish,
  title,
  meta,
  finalLabel,
  blocked,
}: {
  names: string[];
  index: number;
  set: (i: number) => void;
  finish: () => void;
  title: string;
  meta: string;
  finalLabel: string;
  blocked?: boolean;
}) {
  const last = index === names.length - 1;
  return (
    <footer className="lessonbar">
      <div className="meta">
        <i>
          <BookMarked size={19} />
        </i>
        <div>
          <small>{meta}</small>
          <strong>{title}</strong>
        </div>
      </div>
      <div className="steps">
        {names.map((n, i) => (
          <button
            key={i}
            disabled={blocked && i === index + 1}
            title={n}
            aria-label={"Step " + (i + 1) + " · " + n}
            aria-current={i === index ? "step" : undefined}
            className={i === index ? "current" : i < index ? "past" : ""}
            onClick={() => set(i)}
          >
            <b>{i + 1}</b>
            <span>
              <em>{n}</em>
            </span>
          </button>
        ))}
      </div>
      <div className="paging">
        <button
          aria-label="Previous step"
          className="btn ghost"
          disabled={!index}
          onClick={() => set(index - 1)}
        >
          <ChevronLeft size={17} />
        </button>
        <button
          disabled={blocked}
          className="btn primary"
          onClick={() => (last ? finish() : set(index + 1))}
        >
          {last ? finalLabel : "Next"} <ChevronRight size={17} />
        </button>
      </div>
    </footer>
  );
}
