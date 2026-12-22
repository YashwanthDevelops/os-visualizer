import { run, atTick, example, type Trace } from "../rr";
import { type ReactNode } from "react";
import { Stage, type Drawing, type ObjectArt } from "./Stage";
import { at, type Box } from "./engine";
const ink = "#463830";
const plane = "matrix(.866 .5 -.866 .5 0 0)";
const face = "matrix(.866 .5 0 1 0 0)";
const right = "matrix(.866 -.5 0 1 0 0)";
const tones = {
  violet: ["#d5d4ed", "#a6a3cd", "#bdb9dc"],
  sand: ["#f7e5d8", "#e3cdbc", "#eddacb"],
  peach: ["#f0b293", "#cd7d5c", "#df8f6b"],
  steel: ["#efebe5", "#b8aea4", "#d2c9c0"],
  dark: ["#887e75", "#514943", "#665d56"],
  green: ["#b0c5b0", "#748f82", "#98b39e"],
  gold: ["#f9dea9", "#dcac6a", "#f0c784"],
};
export function Block({
  w,
  d = w,
  h = 18,
  y = 0,
  x = 0,
  tone = "sand",
  label,
  r = 6,
  children,
}: {
  w: number;
  d?: number;
  h?: number;
  x?: number;
  y?: number;
  tone?: keyof typeof tones;
  label?: string;
  r?: number;
  children?: ReactNode;
}) {
  const [top, left, side] = tones[tone],
    ax = (0.866 * (w + d)) / 2,
    ay = (d - w) / 4,
    bx = (0.866 * (w - d)) / 2,
    by = (w + d) / 4;
  return (
    <g
      transform={"translate(" + x + " " + y + ")"}
      stroke={ink}
      strokeWidth="1.3"
      strokeLinejoin="round"
    >
      <path
        fill={left}
        d={`M${-ax + 2} ${ay}v${h - 3}q0 3 4 5L${bx} ${by + h - 1}L${bx} ${by - 4}Z`}
      />
      <path
        fill={side}
        d={`M${ax - 2} ${-ay}v${h - 3}q0 3 -4 5L${bx} ${by + h - 1}L${bx} ${by - 4}Z`}
      />
      <g transform={plane}>
        <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={r} fill={top} />
        <rect
          x={-w / 2 + 2}
          y={-d / 2 + 2}
          width={w - 4}
          height={d - 4}
          rx={r - 1}
          fill="none"
          stroke="#fff9"
        />
        {children}
      </g>
      {label && (
        <g transform={"translate(" + (-ax + 2) + " " + ay + ")"}>
          <text
            transform={face}
            x={w / 2 - 2}
            y={h / 2 + 4}
            textAnchor="middle"
            stroke="none"
            fontSize="14"
            fontWeight="600"
            fill={ink}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
}
function Processor({ name = "CPU" }) {
  return (
    <>
      <Block w={126} h={20} tone="dark" y={-6} />
      <g transform={"translate(0 -1) " + plane} stroke={ink} strokeWidth={0.8}>
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={"rotate(" + a + ")"}>
            {Array.from({ length: 10 }, (_, i) => (
              <rect
                key={i}
                x={-53 + 11 * i}
                y={59}
                width={5.5}
                height={14}
                rx={1.6}
                fill="#d1c7b8"
              />
            ))}
          </g>
        ))}
      </g>
      <Block w={117} y={-13} h={9} tone="steel">
        <rect
          x="-46"
          y="-46"
          width="92"
          height="92"
          rx="6"
          fill="#e6dfd5"
          stroke="#a4988a"
        />
        <text
          transform="rotate(-90)"
          y="9"
          fontSize={name.length > 3 ? 18 : 26}
          textAnchor="middle"
          fontWeight="700"
          stroke="none"
          fill="#38312c"
        >
          {name}
        </text>
      </Block>
    </>
  );
}
function Monitor({ value }: { value: string }) {
  return (
    <>
      <Block w={55} d={35} h={5} y={-4} tone="steel" />
      <Block w={22} d={13} y={-35} h={30} tone="dark" />
      <g transform="translate(0 -72)">
        <path d="M-51 -64l6 -3 100 58v74l-6 3" fill="#c6bbb2" stroke={ink} />
        <g transform={face} stroke={ink}>
          <rect x="-60" y="-35" width="120" height="76" rx="4" fill="#e1d9ce" />
          <rect
            x="-54"
            y="-29"
            width="108"
            height="59"
            rx="2"
            fill={value === "off" ? "#484446" : "#84969a"}
          />
          {value !== "off" && (
            <g stroke="none">
              <rect
                x="-42"
                y="-22"
                width="83"
                height="45"
                rx="2"
                fill="#fff5e9"
              />
              <path d="M-42 -14h83v-8h-83Z" fill="#e0b293" />
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={-37 + i * 5} cy="-18" r="1.5" fill={ink} />
              ))}
              {value ? (
                <text x="-36" y="10" fontSize="15" fill={ink}>
                  {value}│
                </text>
              ) : (
                [0, 1, 2].map((i) => (
                  <rect
                    key={i}
                    x="-35"
                    y={-7 + i * 9}
                    width={[52, 64, 35][i]}
                    height="3"
                    rx="1"
                    fill="#b29e90"
                  />
                ))
              )}
            </g>
          )}
          <circle cx="0" cy="35" r="1.4" fill={ink} />
        </g>
      </g>
    </>
  );
}
function Memory({ value }: { value: string }) {
  return (
    <>
      <Block w={35} d={129} h={6} y={-5} tone="dark" />
      <g transform="translate(0 -31)">
        <path d="M-54 3l-4 -2v53l4 3" stroke={ink} fill="#50665a" />
        <g transform={right} stroke={ink}>
          <rect x="-63" y="-26" width="126" height="53" rx="2" fill="#90a99b" />
          {Array.from({ length: 24 }, (_, i) => (
            <rect
              key={i}
              x={i * 5 - 60}
              y="19"
              width="3"
              height="7"
              fill="#f7c46e"
              stroke="none"
            />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={"translate(" + (i * 30 - 58) + " -19)"}>
              <rect width="25" height="32" fill="#46534e" rx="2" />
              <path d="M2 29V2H23" fill="none" stroke="#88918a" />
              <text
                x="12"
                y="21"
                textAnchor="middle"
                fontSize="15"
                fill="#fff"
                stroke="none"
              >
                {value[i]}
              </text>
            </g>
          ))}
        </g>
      </g>
    </>
  );
}
function Drive({ value }: { value: string }) {
  return (
    <g stroke={ink}>
      {[0, -13, -26].map((y) => (
        <g key={y} transform={"translate(0 " + y + ")"}>
          <path d="M-39 -19v15a39 20 0 0 0 78 0v-15" fill="#c2bbb2" />
          <ellipse cy="-19" rx="39" ry="20" fill="#f1e9df" />
          <path d="M-33 -9q12 9 31 9" stroke="#fff" fill="none" />
          <circle cx="25" cy="1" r="2" fill="#ea995b" />
        </g>
      ))}
      <ellipse cy="-45" rx="13" ry="7" fill="#d1c9bc" />
      {value && (
        <text
          transform={right}
          x="3"
          y="-12"
          fontWeight="700"
          stroke="none"
          fill={ink}
        >
          {value}
        </text>
      )}
    </g>
  );
}
function Keyboard({ value }: { value: string }) {
  return (
    <Block w={145} d={63} h={8} y={-9} tone="steel">
      {Array.from({ length: 5 }, (_, r) => (
        <g key={r}>
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={-66 + i * 11}
              y={-26 + r * 11}
              width={9}
              height={8}
              strokeWidth=".75"
              rx="1.7"
              fill={value && i === 2 && r === 2 ? "#ef9361" : "#fff8eb"}
            />
          ))}
        </g>
      ))}
      <rect x="-34" y="17" width="65" height="10" rx="2" fill="#fff8eb" />
    </Block>
  );
}
type Controls = {
  step: number;
  paused: boolean;
  epoch: number;
  reduce: boolean;
};
function object(
  id: string,
  kind: string,
  x: number,
  y: number,
  bounds: Box,
  art: ReactNode,
  options: Partial<ObjectArt> = {},
): ObjectArt {
  return {
    id,
    kind,
    ...at(x, y),
    bounds,
    art,
    name: id,
    height: 0,
    ...options,
  };
}
const colors = ["sand", "peach", "gold", "green", "violet", "steel"] as const;
export function Tile({ label, index }: { label: string; index: number }) {
  return (
    <Block w={60} d={75} h={24} r={5} tone={colors[index]} label={label}>
      <text
        textAnchor="middle"
        transform="rotate(-90)"
        fill={ink}
        stroke="none"
        fontWeight="650"
        y="6"
        fontSize="20"
      >
        {label}
      </text>
    </Block>
  );
}
function badge(text: string, x: number, y: number, width = 250) {
  return object(
    "result",
    "badge",
    x,
    y,
    [-width / 2, -22, width, 44],
    <>
      <rect
        x={-width / 2}
        y="-22"
        width={width}
        height={44}
        rx={11}
        stroke="var(--thin)"
        fill="var(--surface)"
      />
      <text
        fill="var(--ink)"
        textAnchor="middle"
        y={6}
        fontSize="17"
        fontWeight="550"
      >
        {text}
      </text>
    </>,
    { name: text, layer: 3 },
  );
}
export function Machine(
  props: Controls & {
    request: boolean;
    selected: string;
    onSelect: (s: string) => void;
    value: string;
    saved: string;
    allowed: boolean;
  },
) {
  const { request, selected, onSelect, value, saved, allowed } = props;
  function draw(step: number): Drawing[] {
    const active = request
      ? ["Display", "OS", "OS", "OS", "Storage", "Display"][step]
      : ["", "Keyboard", "CPU", "RAM", "Storage", "Display"][step];
    const focus = selected || active;
    const nodes: ObjectArt[] = [],
      links: Drawing["links"] = [];
    function device(
      id: string,
      x: number,
      y: number,
      w: number,
      d: number,
      art: ReactNode,
    ) {
      nodes.push(
        object(
          id,
          id,
          x,
          y,
          [
            -(w + d) * 0.435,
            -(w + d) / 4 - 26,
            (w + d) * 0.87,
            (w + d) / 2 + 54,
          ],
          art,
          {
            active: focus === id,
            pick: () => onSelect(id),
            shadow: [w, d],
            height: 22,
          },
        ),
      );
    }
    device(
      "OS",
      362,
      277,
      152,
      152,
      <g transform="scale(.85)">
        <Block w={152} y={16} h={24} r={7} />
        <Block w={145} y={-3} h={20} tone="peach" label="Kernel" />
        <Block w={144} y={-24} h={22}>
          <rect
            x="-62"
            y="-62"
            width="124"
            height="124"
            rx="7"
            fill="#fff6ed"
            stroke="#cfbdb1"
          />
          <text
            fontSize="48"
            textAnchor="middle"
            transform="rotate(-90)"
            y="17"
            fontWeight="650"
            fill="#514941"
            stroke="none"
          >
            OS
          </text>
        </Block>
      </g>,
    );
    device(
      "CPU",
      362,
      87,
      106,
      106,
      <g transform="scale(.74)">
        <Processor />
      </g>,
    );
    for (const [label, x, y, w, d, art] of [
      ["Display", 153, 183, 134, 102, <Monitor value={value} />],
      [
        "RAM",
        569,
        168,
        134,
        164,
        <Memory value={value === "off" ? "" : value} />,
      ],
      ["Keyboard", 153, 400, 174, 90, <Keyboard value={value} />],
      ["Storage", 569, 398, 134, 102, <Drive value={saved} />],
    ] as const) {
      device(label, x, y, w, d, <Block w={w} d={d} label={label} h={22} />);
      nodes.push(
        object(
          label + "-detail",
          "detail",
          0,
          22,
          [
            -102,
            label === "Display" ? -139 : -88,
            204,
            label === "Display" ? 180 : 125,
          ],
          art,
          { parent: label, layer: 1, name: label + " detail" },
        ),
      );
    }
    if (!request && step === 1)
      device(
        "Controller",
        244,
        349,
        64,
        64,
        <g transform="scale(.46)">
          <Processor name="I/O" />
        </g>,
      );
    for (const id of ["CPU", "Display", "RAM", "Keyboard", "Storage"]) {
      const transfer = request
        ? (
            [
              ["Display"],
              ["Display"],
              [],
              [],
              ["Storage", "RAM"],
              ["RAM", "Display"],
            ][step] ?? []
          ).includes(id)
        : !!focus && focus === id;
      const from =
        id === "Keyboard" && !request && step === 1 ? "Controller" : "OS";
      links.push({
        id,
        from,
        to: id,
        flow: transfer,
        offset:
          request &&
          ((step === 4 && id === "RAM") || (step === 5 && id === "Display"))
            ? 1000
            : 0,
        speed: request ? 1.5 : 1,
        reverse:
          id === "Keyboard" ||
          (request &&
            (id === "Storage" ||
              (id === "RAM" && step === 5) ||
              (id === "Display" && step < 2))),
      });
    }
    if (!request && step === 1)
      links.push({
        id: "event",
        from: "Controller",
        to: "OS",
        flow: true,
        offset: 596,
      });
    if (request && step > 0 && step < 6)
      nodes.push(
        badge(
          [
            "",
            "open · notes.txt",
            "Look up the file name",
            allowed ? "Read access granted" : "Read access denied",
            "Storage → RAM",
            "Cache → editor",
          ][step],
          362,
          470,
        ),
      );
    const zoom =
      step !== 0 &&
      focus &&
      focus !== "OS" &&
      (selected || (!request && step === 2));
    return [
      {
        nodes,
        links,
        focus: zoom ? [focus, focus + "-detail", "OS"] : undefined,
      },
    ];
  }
  return (
    <Stage
      {...props}
      name="Explore the components of a computer"
      draw={draw}
      version={JSON.stringify([selected, allowed, value, saved, request])}
    />
  );
}
const tutorial = run(example);
const barsFor = (q: number) =>
  run({ ...example, q }).turns.map((s) => [s.id, s.end - s.start]);
const original = barsFor(2),
  trial = barsFor(3),
  long = barsFor(6);
function timeline(bars: number[][], title: string, y: number) {
  let t = 0;
  return object(
    title,
    "timeline",
    63,
    y,
    [0, -32, 610, 100],
    <g fill="var(--ink)">
      <text y={-13} fontWeight="650" fontSize="18">
        {title}
      </text>
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} transform={"translate(" + i * 46 + " 0)"}>
          <path d="M0 0v43" stroke="var(--thin)" />
          <text y="62" fontSize="15" textAnchor="middle">
            {i}
          </text>
        </g>
      ))}
      {bars.map(([n, d], i) => {
        const x = t * 46;
        t += d;
        return (
          <g key={i} transform={"translate(" + x + " 0)"}>
            <rect
              width={46 * d - 2}
              height="41"
              rx="5"
              fill={tones[colors[n]][0]}
              stroke={ink}
              strokeWidth=".9"
            />
            <text
              x={23 * d}
              y="26"
              textAnchor="middle"
              fontSize="15"
              fontWeight={600}
              fill={ink}
            >
              P{n}
            </text>
          </g>
        );
      })}
    </g>,
    {
      layer: 3,
      name:
        title + " " + bars.map(([n, d]) => "P" + n + " for " + d).join(", "),
    },
  );
}
function Rail({ front }: { front: boolean }) {
  return (
    <g transform={front ? "translate(-33 19)" : "translate(44 -25)"}>
      {Array.from({ length: 6 }, (_, i) => (
        <g
          key={i}
          transform={`translate(${(i - 2.5) * 47} ${(i - 2.5) * 27.14})`}
        >
          {i < 5 && (
            <path
              d="M0 -29 Q20 -5 47 -2"
              stroke="#bb5038"
              strokeWidth="3"
              fill="none"
            />
          )}
          <ellipse rx="7" ry="4" opacity=".12" />
          <rect
            x="-4"
            y="-34"
            width="8"
            height="34"
            rx="3"
            fill="#978477"
            stroke={ink}
          />
          <circle
            cy="-34"
            r="4.4"
            fill="#e9b757"
            stroke={ink}
            strokeWidth="1.3"
          />
        </g>
      ))}
    </g>
  );
}
function Stack({ n, left }: { n: number; left: number }) {
  return (
    <>
      <Block w={34} h={5} y={-5} r={3} />
      {Array.from({ length: left }, (_, i) => (
        <Block key={i} w={28} y={-18 - i * 14} h={11} r={2} tone={colors[n]} />
      ))}
      <text
        textAnchor="middle"
        y={-15 - left * 14}
        fontWeight="750"
        stroke="var(--bg)"
        strokeWidth="3"
        paintOrder="stroke"
        fill="var(--ink)"
        fontSize="15"
      >
        P{n}
      </text>
    </>
  );
}
function Cpu({ quantum, busy }: { quantum: number; busy: boolean }) {
  return (
    <>
      <Block w={144} h={24} r={7} label="CPU">
        <text
          y="-53"
          fontSize="12"
          textAnchor="middle"
          stroke="none"
          fontWeight="750"
          fill="#975b43"
        >
          QUANTUM {quantum} TICKS
        </text>
        <circle
          r="51"
          fill="#de885421"
          stroke={busy ? "#da794d" : "#e6cdbb"}
          strokeWidth="5"
        />
      </Block>
      <g transform="scale(.54)">
        <Processor name=" " />
        <Block w={102} y={-17} h={6} tone="dark">
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={30}
              y={i * 17 - 16}
              width={12}
              height={11}
              fill={busy ? "#f0b293" : "#af9b8c"}
            />
          ))}
        </Block>
      </g>
    </>
  );
}
function strip(bars: number[][]) {
  let t = 0;
  return object(
    "strip",
    "timeline",
    210,
    351,
    [-203, -125, 412, 271],
    <>
      <Block w={400} d={56} h={6} r={4}>
        <text
          x="-165"
          y="6"
          fontWeight="700"
          fontSize="19"
          textAnchor="middle"
          fill="#826551"
          stroke="none"
        >
          CPU
        </text>
        {bars.map(([n, d], i) => {
          const x = -130 + t * 25;
          t += d;
          return (
            <g key={i} transform={"translate(" + x + " 0)"}>
              <rect
                y="-22"
                width={25 * d - 1}
                height="44"
                rx="2"
                fill={tones[colors[n]][0]}
              />
              <text
                y="6"
                fontWeight="700"
                stroke="none"
                textAnchor="middle"
                fill={ink}
                x={d * 12.5}
                fontSize="16"
              >
                P{n}
              </text>
            </g>
          );
        })}
        <path d={`M${-130 + t * 25} 28v-56`} stroke="#c85029" strokeWidth="3" />
      </Block>
      <g transform={plane} fill="var(--muted)" fontWeight="650">
        {Array.from({ length: 14 }, (_, i) => (
          <text
            key={i}
            x={-130 + i * 25}
            y={54}
            textAnchor="middle"
            fontSize="15"
          >
            {i}
          </text>
        ))}
      </g>
    </>,
    {
      name:
        "CPU timeline " +
        bars.map(([n, d]) => "P" + n + " for " + d).join(", "),
      shadow: [400, 56],
      height: 6,
    },
  );
}
export function schedule(
  step: number,
  live?: { trace: Trace; tick: number },
): Drawing[] {
  const moment = live && atTick(live.trace, live.tick);
  function state(order: number[], count: number, running = 0): Drawing {
    const quantum =
      live?.trace.input.q ?? (step === 5 ? 3 : step === 6 ? 6 : 2);
    const nodes = [
      object(
        "ready",
        "tray",
        275,
        204,
        [-155, -184, 310, 278],
        <>
          <rect
            transform={plane}
            x="-136"
            y="-27"
            width="272"
            height="54"
            fill="#d1b39b44"
          />
          <Rail front={false} />
          <text
            transform={plane}
            x="-132"
            y={57}
            fill="var(--muted)"
            fontSize={14}
            fontWeight="700"
          >
            READY QUEUE
          </text>
        </>,
        { name: "Ready queue" },
      ),
      object("front", "rail", 0, 0, [-155, -100, 310, 200], <Rail front />, {
        parent: "ready",
        sync: true,
        layer: 3,
        name: "Queue boundary",
      }),
      object(
        "CPU",
        "cpu",
        496,
        319,
        [-127, -77, 254, 183],
        <Cpu quantum={quantum} busy={!!running} />,
        { height: 10, shadow: [144, 144] },
      ),
      object(
        "policy",
        "desk",
        610,
        216,
        [-69, -70, 138, 144],
        <>
          <Block w={61} h={50} label=" " />
          <Block w={78} y={-7} h={9} tone={running ? "peach" : "sand"} />
          <g transform={face}>
            <rect
              x="-36"
              y="-44"
              width="72"
              height="31"
              fill="#423b36"
              stroke={ink}
              rx="3"
            />
            <text
              y="-22"
              fill="#fff8ed"
              fontWeight="700"
              textAnchor="middle"
              fontSize={16}
            >
              RR
            </text>
          </g>
        </>,
        { name: "Round Robin scheduler", shadow: [61, 61], height: 50 },
      ),
      ...(live ? [] : [strip(original.slice(0, count))]),
    ];
    for (const n of [...order, ...(running ? [running] : [])]) {
      const run = n === running,
        slot = 2 - order.indexOf(n);
      const left =
        moment?.left[n] ??
        example.jobs[n - 1].burst -
          original
            .slice(0, count)
            .reduce((v, [id, d]) => v + (id === n ? d : 0), 0);
      nodes.push(
        object(
          "P" + n,
          "tile",
          run ? 0 : slot * 48,
          run ? -1 : slot * 27.71,
          [-30, -32 - left * 14, 60, 52 + left * 14],
          <Stack n={n} left={left} />,
          {
            parent: run ? "CPU" : "ready",
            order: n,
            delay: !live && step === 0 ? 480 + n * 60 : 0,
            layer: 2,
            hop: 90,
            height: 0,
            name:
              "P" +
              n +
              ", " +
              left +
              " ticks remaining, " +
              (run ? "executing" : "queue position " + (order.indexOf(n) + 1)),
          },
        ),
      );
    }
    if (step === 5 || step === 6)
      nodes.push(
        timeline(
          step === 5 ? trial : long,
          step === 5
            ? "Quantum 3 · mean wait 6.25 ticks"
            : "Quantum 6 · one turn per process",
          555,
        ),
      );
    if (step === 4)
      nodes.push(badge("Waits   8 + 7 + 4 + 8 = 27 ticks", 531, 470, 278));
    return { nodes, links: [], dwell: running ? 400 : 0 };
  }
  if (moment) return [state(moment.queue, 0, moment.cpu)];
  const turn = (i: number) => tutorial.turns[i];
  const ready = (i: number) => state(turn(i)?.order ?? [], i);
  const active = (i: number) => state(turn(i).order.slice(1), i, turn(i).id);
  if (step === 0) return [ready(0)];
  if (step === 1) return [active(0), ready(1)];
  if (step === 2) return [active(1), active(2), ready(3)];
  if (step === 3)
    return [
      ...tutorial.turns.slice(3).map((_, i) => active(i + 3)),
      ready(tutorial.turns.length),
    ];
  return [ready(tutorial.turns.length)];
}
export function LiveQueue({
  trace,
  tick,
  reduce,
}: {
  trace: Trace;
  tick: number;
  reduce: boolean;
}) {
  return (
    <Stage
      name="Live CPU and ready queue"
      draw={() => schedule(-1, { trace, tick })}
      step={0}
      epoch={0}
      version={JSON.stringify([trace.input, tick])}
      paused={false}
      reduce={reduce}
    />
  );
}

export function Queue(props: Controls) {
  return (
    <Stage
      {...props}
      name="Ready queue and CPU timeline"
      draw={schedule}
      version="queue"
    />
  );
}

export function paging(step: number): Drawing[] {
  const page = step === 5 ? 1 : 2,
    offset = step === 5 ? 6 : 452,
    frame = step === 5 ? 4 : step === 4 ? 3 : 7;
  const nodes = [
    object(
      "page",
      "slab",
      165,
      199,
      [-122, -75, 244, 174],
      <Block w={144} d={130} h={25} label="Logical page">
        <text
          transform="rotate(-90)"
          textAnchor="middle"
          y={10}
          fontSize={30}
          stroke="none"
          fill={ink}
        >
          {step ? "P" + page : "1 KiB"}
        </text>
      </Block>,
      { shadow: [144, 130], height: 25 },
    ),
  ];
  if (step > 0)
    nodes.push(
      badge("Page " + page + "     +     " + offset + " bytes", 356, 369, 320),
    );
  if (step >= 2) {
    nodes.push(
      object(
        "memory",
        "tray",
        530,
        198,
        [-148, -86, 296, 200],
        <Block w={198} d={134} h={28} label="Physical memory" />,
        { height: 28, shadow: [198, 134] },
      ),
    );
    nodes.push(
      object(
        "frame",
        "tile",
        frame === 7 ? 46 : -43,
        frame === 7 ? 24 : -27,
        [-65, -40, 130, 100],
        <Tile label={"F" + frame} index={2} />,
        {
          parent: "memory",
          layer: 2,
          height: 24,
          hop: 52,
          name: "Frame " + frame,
        },
      ),
    );
  }
  if (step >= 3 && step !== 5) nodes.push(badgeOutput(frame, offset));
  return [
    {
      nodes,
      links:
        step >= 2
          ? [{ id: "lookup", from: "page", to: "frame", flow: true }]
          : [],
    },
  ];
}
function badgeOutput(frame: number, offset: number) {
  return {
    ...badge(
      frame + " × 1024 + " + offset + " = " + (frame * 1024 + offset),
      356,
      426,
      320,
    ),
    id: "physical",
  };
}
export function Paging(props: Controls) {
  return (
    <Stage
      {...props}
      name="Page to physical frame translation"
      draw={paging}
      version="paging"
    />
  );
}
