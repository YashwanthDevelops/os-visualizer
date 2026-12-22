import LinuxLab from "./LinuxLab";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Search, X, BookOpen, FileText, BookMarked } from "lucide-react";
import { tabs, unitIcons, Disclosure, Mark } from "../../../packages/ui/shared";
import {
  catalog,
  lessons,
  href,
  groups,
  unit,
} from "../../../content/os/course";
import { RoundRobin, paths } from "./RoundRobin";
import { Lesson } from "./lesson";
import { Library, findItems } from "./library";
import { useStudy, load, update } from "./store";
import { Header, Navigation } from "./header";
import "@fontsource-variable/inter/wght.css";
import "./base.css";
import "./responsive.css";

function Finder({ close }: { close: () => void }) {
  const [q, setQ] = useState(""),
    [i, setI] = useState(0);
  const list = findItems(q);
  const ref = useRef<HTMLDialogElement>(null),
    nav = useNavigate();
  useEffect(() => {
    ref.current?.showModal();
    ref.current?.querySelector("input")?.focus();
  }, []);
  useEffect(() => {
    ref.current
      ?.querySelector("[aria-selected=true]")
      ?.scrollIntoView({ block: "nearest" });
  }, [i]);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label="Find course content"
    >
      <div className="finder">
        <div>
          <Search size={20} />
          <input
            placeholder="Search topics, practicals and more"
            aria-label="Search course"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setI(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setI(
                  Math.max(
                    0,
                    Math.min(
                      i + (e.key === "ArrowDown" ? 1 : -1),
                      list.length - 1,
                    ),
                  ),
                );
              }
              if (e.key === "Enter" && list[i]) {
                close();
                nav(list[i].to);
              }
            }}
          />
          <button className="bare" aria-label="Close search" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <section>
          {list.length ? (
            list.map((r, n) => (
              <Link
                className="row"
                aria-selected={i === n}
                onClick={close}
                key={r.to}
                to={r.to}
              >
                <BookMarked size={16} />
                <span>
                  {r.title}
                  <small>{r.label}</small>
                </span>
              </Link>
            ))
          ) : (
            <p>No matches. Try “process” or “L05”.</p>
          )}
        </section>
      </div>
    </dialog>
  );
}
function App() {
  const { profile, temporary, error } = useStudy();
  const loc = useLocation();
  const [drawer, menu] = useState(false),
    [search, find] = useState(false);
  const [system, dark] = useState(
    matchMedia("(prefers-color-scheme:dark)").matches,
  );
  const night = profile.theme === "auto" ? system : profile.theme === "dark";
  const path = loc.pathname;
  const home = path === "/os" || path === "/" || path === "/os/";
  const [, base, part, sub, id] = path.split("/");
  const tab = home ? "tutorials" : part;
  const entry = home
    ? lessons[0]
    : catalog.find((x) => base === "os" && href(x).split("?")[0] === path);
  const lesson = entry?.kind === "lesson" ? entry : undefined;
  const g = lesson
    ? unit(lesson)
    : tab === "tutorials" && sub === "start"
      ? 0
      : tab === "tutorials" && sub === "unit" && groups[+id]
        ? +id
        : -1;
  const trigger = useRef<HTMLButtonElement>(null),
    side = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = night ? "dark" : "light";
    document.documentElement.classList.toggle("reduce", profile.reduce);
  }, [night, profile.reduce]);
  useLayoutEffect(() => {
    menu(false);
    find(false);
    document.title =
      (entry?.title ?? tabs.find((t) => t[0] === tab)?.[1] ?? "Course") +
      " · CS23431";
    const k = "scroll:" + path;
    const panel = document.querySelector(".browse");
    const save = () => {
      try {
        sessionStorage.setItem(
          k,
          JSON.stringify([window.scrollY, panel?.scrollTop ?? 0]),
        );
      } catch {}
    };
    try {
      const [top, inner] = JSON.parse(sessionStorage.getItem(k) || "[0,0]");
      window.scrollTo(0, top);
      if (panel) panel.scrollTop = inner;
    } catch {}
    window.addEventListener("scroll", save);
    panel?.addEventListener("scroll", save);
    return () => {
      window.removeEventListener("scroll", save);
      panel?.removeEventListener("scroll", save);
    };
  }, [path]);
  useEffect(() => {
    const scheme = matchMedia("(prefers-color-scheme:dark)"),
      refresh = () => dark(scheme.matches);
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        menu(false);
        find((x) => !x);
      }
      if (e.key === "Escape" && drawer) {
        menu(false);
        trigger.current?.focus();
      }
      if (e.key === "Tab" && drawer) {
        const links = [
          ...side.current!.querySelectorAll<HTMLElement>("a,button"),
        ].filter((x) => x.offsetWidth && !x.closest("[inert]"));
        if (document.activeElement === links.at(-1) && !e.shiftKey) {
          e.preventDefault();
          links[0].focus();
        }
        if (document.activeElement === links[0] && e.shiftKey) {
          e.preventDefault();
          links.at(-1)?.focus();
        }
      }
    };
    const resize = () => {
      if (innerWidth >= 1280) menu(false);
    };
    window.addEventListener("resize", resize);
    scheme.addEventListener("change", refresh);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("resize", resize);
      scheme.removeEventListener("change", refresh);
      window.removeEventListener("keydown", keys);
    };
  }, [drawer]);
  useEffect(() => {
    if (drawer) side.current?.querySelector("button")?.focus();
  }, [drawer]);
  useEffect(() => {
    const a = side.current?.querySelector<HTMLElement>(".selected");
    if (!a) return;
    const t = setTimeout(() => {
      const list = side.current!.querySelector(".tree")!;
      const y = a.getBoundingClientRect();
      if (
        y.bottom > list.getBoundingClientRect().bottom ||
        y.top < list.getBoundingClientRect().top
      )
        a.scrollIntoView({ block: "nearest" });
    }, 370);
    return () => clearTimeout(t);
  }, [path]);
  return (
    <div className={"shell" + (drawer ? " drawer" : "")}>
      <Header
        tab={tab}
        temporary={temporary}
        night={night}
        openDrawer={() => menu(true)}
        trigger={trigger}
        searchTopics={() => find(true)}
        toggleTheme={() => update({ theme: night ? "light" : "dark" })}
      />
      <div className="workspace">
        <div className="veil" onClick={() => menu(false)} />
        <aside
          ref={side}
          className="sidebar"
          aria-label="Course outline"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) menu(false);
          }}
        >
          <div className="rootTitle">
            <BookOpen size={17} />
            Course<small>76 lessons</small>
            <button
              className="bare burger"
              aria-label="Close menu"
              onClick={() => {
                menu(false);
                trigger.current?.focus();
              }}
            >
              <X size={18} />
            </button>
          </div>
          <div className="tree">
            <nav className="mobileNav">
              <Navigation tab={tab} />
            </nav>
            {groups.map((name, j) => {
              const list = lessons.filter((e) => unit(e) === j),
                I = unitIcons[j];
              return (
                <Disclosure
                  key={j + "-" + (g === j)}
                  expanded={g === j}
                  active={g === j}
                  icon={<I size={16} />}
                  name={
                    (j ? "0" + j + ". " : "") +
                    [
                      "Start Here",
                      "OS Overview",
                      "Processes",
                      "Synchronization",
                      "Memory",
                      "Files",
                    ][j]
                  }
                  count={
                    list.filter((e) => profile.done.includes(e.id)).length +
                    "/" +
                    list.length
                  }
                >
                  {list.map((e) => (
                    <Link
                      key={e.key}
                      className={"leaf " + (lesson === e ? "selected" : "")}
                      aria-current={lesson === e ? "page" : undefined}
                      to={href(e)}
                    >
                      <Mark done={profile.done.includes(e.id)} />
                      {e.title}
                    </Link>
                  ))}
                </Disclosure>
              );
            })}
            <Link className="syllabus" to="/os/syllabus">
              <FileText size={15} />
              Course syllabus
            </Link>
          </div>
          <Link className="progress card" to="/os/me">
            Progress{" "}
            <span>
              <i style={{ width: (100 * profile.done.length) / 76 + "%" }} />
            </span>
            {profile.done.length} / 76
          </Link>
        </aside>
        {lesson ? (
          <Lesson key={lesson.key} entry={lesson} home={home} />
        ) : path === "/os/practicals/L05" &&
          new URLSearchParams(loc.search).has("linux") ? (
          <LinuxLab />
        ) : paths.slice(1).includes(path) ? (
          <RoundRobin key={path} />
        ) : (
          <Library key={path} tab={tab} item={entry} g={g} />
        )}
      </div>
      {error && (
        <div className="warning" role="alert">
          {error} <Link to="/os/me">My work</Link>
        </div>
      )}
      {search && <Finder close={() => find(false)} />}
    </div>
  );
}
load().then(() =>
  createRoot(document.getElementById("root")!).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  ),
);
