import { Search, Sun, Moon, Menu, Bookmark } from "lucide-react";
import type { Ref } from "react";
import { Link } from "react-router-dom";
import { tabs } from "../../../packages/ui/shared";
import icon from "../chip.svg";
export function Navigation({ tab }: { tab: string }) {
  return (
    <>
      {tabs.map(([key, label, I]) => (
        <Link
          key={key}
          className={tab === key ? "active" : ""}
          aria-label={label}
          to={"/os/" + key}
        >
          <I size={19} />
          <span>{label}</span>
        </Link>
      ))}
    </>
  );
}
export function Header({
  tab,
  temporary,
  night,
  trigger,
  openDrawer,
  searchTopics,
  toggleTheme,
}: {
  tab: string;
  temporary: boolean;
  night: boolean;
  trigger?: Ref<HTMLButtonElement>;
  openDrawer: () => void;
  searchTopics: () => void;
  toggleTheme: () => void;
}) {
  return (
    <header className="header">
      <button
        ref={trigger}
        className="tool burger"
        aria-label="Open course menu"
        onClick={() => openDrawer()}
      >
        <Menu size={18} />
      </button>
      <Link to="/os" className="brand">
        <img src={icon} alt="" width={34} />
        <span>
          <strong>Operating Systems</strong>
          <small>CS23431{temporary ? " · Temporary" : ""}</small>
        </span>
      </Link>
      <nav className="topnav">
        <Navigation tab={tab} />
      </nav>
      <div className="tools">
        <button
          className="search"
          onClick={() => searchTopics()}
          aria-label="Search topics"
        >
          <Search size={17} />
          <span>Search topics…</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          aria-label="Toggle theme"
          className="tool"
          onClick={() => toggleTheme()}
        >
          {night ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <Link className="tool" aria-label="My work" title="My work" to="/os/me">
          <Bookmark size={17} />
        </Link>
      </div>
    </header>
  );
}
