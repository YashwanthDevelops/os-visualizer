import { createRoot } from "react-dom/client";
import { MemoryRouter, Link } from "react-router-dom";
import { Header } from "./header";
import { useState } from "react";
import { Goals, Disclosure, Mark, StepBar } from "../../../packages/ui/shared";
import "@fontsource-variable/inter/wght.css";
import "./base.css";
import "./responsive.css";
function Samples() {
  const [i, set] = useState(0);
  const noop = () => {};
  return (
    <MemoryRouter>
      <Header
        tab="tutorials"
        temporary={false}
        night={false}
        toggleTheme={() => {
          const r = document.documentElement;
          r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark";
        }}
        openDrawer={noop}
        searchTopics={noop}
      />
      <main
        style={{
          margin: "32px auto",
          display: "grid",
          gap: 18,
          maxWidth: 1100,
          paddingInline: 16,
        }}
      >
        <h1>Component review</h1>
        <div
          style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns: "repeat(auto-fit,minmax(255px,1fr))",
          }}
        >
          <div className="card sheet" style={{ margin: 0 }}>
            <Disclosure name="Process Management" active expanded count="1/14">
              <Link className="leaf" to="/">
                <Mark done />
                Process states
              </Link>
              <Link className="leaf selected" to="/">
                <Mark done={false} />A long lesson title about sharing a CPU
                between multiple applications
              </Link>
            </Disclosure>
          </div>
          <Goals
            completed={1}
            items={[
              "Identify a process",
              "Measure its waiting time",
              "Compare two scheduling policies",
            ]}
          />
          <div className="card sheet" style={{ margin: 0 }}>
            <h3>Bookmarks</h3>
            <p>No saved steps yet.</p>
            <p role="alert">
              Invalid study record. Your current work is unchanged.
            </p>
          </div>
        </div>
        <div>
          <StepBar
            index={i}
            names={["Introduction", "How it works", "Recap"]}
            title="Round Robin"
            meta="II.12"
            finalLabel="Finish"
            set={set}
            finish={() => set(0)}
          />
        </div>
      </main>
    </MemoryRouter>
  );
}
createRoot(document.getElementById("root")!).render(<Samples />);
