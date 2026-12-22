import { at } from "./engine";
import { Stage, type ObjectArt } from "./Stage";
import { Block } from "./Machine";
import type { Policy } from "../scheduling";
import { atTick, type Trace } from "../rr";
const tones = ["sand", "peach", "gold", "green", "violet", "steel"] as const;
export function PolicyScene({
  trace,
  policy,
  tick,
  priority,
  reduce,
}: {
  trace: Trace;
  policy: Policy;
  tick: number;
  priority: number[];
  reduce: boolean;
}) {
  const frame = atTick(trace, tick);
  const rr = policy === "Round Robin",
    short = policy === "SJF",
    rank = policy === "Priority";
  function draw() {
    const nodes: ObjectArt[] = [
      {
        id: "station",
        kind: "cpu",
        ...at(565, 266),
        bounds: [-98, -124, 196, 214],
        height: 20,
        name: "CPU",
        shadow: [108, 108],
        art: (
          <>
            <Block w={110} label="CPU" h={24} r={7}>
              <circle r="40" fill="#e9c7ad" stroke="#af7656" strokeWidth="2" />
              {rr && (
                <circle
                  r="40"
                  fill="none"
                  stroke="#c46239"
                  strokeWidth="6"
                  pathLength={1}
                  strokeDasharray={
                    ((frame.turn?.end ?? tick) - tick) / trace.input.q + " 1"
                  }
                />
              )}
            </Block>
            <Block w={61} h={12} y={-10} tone="dark" />
          </>
        ),
      },
      {
        id: "rail",
        kind: policy,
        ...at(256, 265),
        bounds: [-215, -185, 430, 329],
        height: 0,
        name: policy + " dispatch rule",
        shadow: [368, 94],
        art: (
          <>
            <Block
              w={368}
              d={94}
              h={24}
              label={
                rr
                  ? "Rotate on expiry"
                  : short
                    ? "Shortest burst first"
                    : rank
                      ? "Lowest number first"
                      : "Arrival order"
              }
            >
              {Array.from({ length: 5 }, (_, i) => (
                <rect
                  key={i}
                  x={-174 + i * 72}
                  y="-31"
                  width="60"
                  height="62"
                  rx="6"
                  strokeDasharray="4 3"
                  stroke="#ae8773"
                  fill="#e8ccaf66"
                />
              ))}
            </Block>
          </>
        ),
      },
    ];
    for (const j of trace.input.jobs) {
      const i = frame.queue.indexOf(j.id),
        active = frame.cpu === j.id;
      if (!active && i < 0) continue;
      const left = frame.left[j.id],
        tone = tones[j.id],
        levels = short || rr ? left : 1;
      const desc = rank
        ? "#" + priority[j.id - 1]
        : short
          ? left + "t"
          : rr
            ? left + "t"
            : "t" + j.arrival;
      nodes.push({
        id: "P" + j.id,
        kind: "job",
        ...at(
          active ? 565 : 256 + (2 - i) * 62.35,
          active ? 250 : 265 + (2 - i) * 36,
        ),
        height: 0,
        bounds: [-42, -116, 84, 145],
        layer: 2,
        order: j.id,
        hop: 64,
        name: "P" + j.id + " " + desc,
        art: (
          <>
            {Array.from({ length: levels }, (_, l) => (
              <Block
                key={l}
                w={45}
                h={levels === 1 ? 18 : 8}
                y={levels === 1 ? -18 : -9 * (l + 1)}
                tone={tone}
                r={4}
              />
            ))}
            <g
              transform={
                "translate(0 " + (-Math.max(18, levels * 9) - 29) + ")"
              }
            >
              {rank ? (
                <path
                  d="M-22 -13 H22 V7 L0 19 -22 7Z"
                  fill="#ffdfa1"
                  stroke="#694632"
                />
              ) : rr ? (
                <circle r="17" fill="#ffedda" stroke="#935636" />
              ) : short ? (
                <rect
                  x="-22"
                  y="-12"
                  width="44"
                  height="24"
                  rx="5"
                  fill="#fdf3e8"
                  stroke="#634737"
                />
              ) : (
                <path
                  d="M-25 -13H25V-4Q17 0 25 4V13H-25V4Q-17 0 -25 -4Z"
                  fill="#fff3d8"
                  stroke="#664832"
                />
              )}
              <text
                textAnchor="middle"
                y={5}
                fill="#39291d"
                fontWeight={700}
                fontSize={16}
              >
                P{j.id}
              </text>
              <text
                textAnchor="middle"
                y={-23}
                fill="var(--ink)"
                fontWeight={650}
                fontSize={15}
                stroke="var(--bg)"
                strokeWidth="3"
                paintOrder="stroke"
              >
                {desc}
              </text>
            </g>
          </>
        ),
      });
    }
    return [{ nodes, links: [] }];
  }
  return (
    <Stage
      name={policy + " scheduling model"}
      step={0}
      epoch={0}
      paused={false}
      reduce={reduce}
      version={JSON.stringify([policy, trace.input, tick, priority])}
      draw={draw}
    />
  );
}
