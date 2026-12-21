import { createRoot } from "react-dom/client";
import { useState } from "react";
import "./base.css";
import { before, after, block } from "../../../packages/scene/fixture";
import { Stage, type Drawing } from "../../../packages/scene/Stage";
import { Block } from "../../../packages/scene/Machine";
function Study() {
  const [time, set] = useState<number>(),
    [epoch, replay] = useState(0);
  const single = location.search === "?block";
  function draw(step: number): Drawing[] {
    const scene = single
      ? { nodes: [block("OS", 362, 270)], links: [] }
      : step
        ? after
        : before;
    return [
      {
        ...scene,
        nodes: scene.nodes.map((n) => ({
          ...n,
          name: n.id,
          shadow: single ? [152, 152] : [90, 68],
          bounds: single ? [-132, -76, 264, 176] : n.bounds,
          art: (
            <Block
              w={single ? 152 : 90}
              d={single ? 152 : 68}
              r={7}
              h={single ? 24 : 22}
              label={n.id}
              tone={n.id === "A" ? "peach" : n.id === "C" ? "green" : "sand"}
            />
          ),
        })),
      },
    ];
  }
  return (
    <main style={{ maxWidth: 850, margin: "4vh auto", padding: 16 }}>
      <h1>Scene timing</h1>
      <div style={{ height: "62vh" }}>
        <Stage
          name="Timing study"
          epoch={epoch}
          step={1}
          paused={false}
          version="test"
          draw={draw}
          reduce={false}
          seek={time}
        />
      </div>
      <input
        aria-label="Transition time"
        style={{ width: "100%" }}
        type="range"
        min={0}
        max={2010}
        value={time ?? 2010}
        onChange={(e) => set(+e.target.value)}
      />
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {[0, 150, 231, 580, 641, 846, 1051, 1450, 2010].map((t) => (
          <button key={t} onClick={() => set(t)}>
            {t} ms
          </button>
        ))}
        <button
          onClick={() => {
            set(undefined);
            replay(epoch + 1);
          }}
        >
          Replay
        </button>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Study />);
