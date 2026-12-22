import { useState, type ReactNode } from "react";
import { Stage, type Drawing, type ObjectArt } from "./Stage";
import { Block } from "./Machine";
import { at } from "./engine";

const demos: Record<string, [string, string, string, string, string]> = {
  L12: [
    "Installer",
    "System disk",
    "Boot from disk",
    "Installation writes a bootable system to the virtual disk.",
    "Detach the installer. A successful boot now depends on the installed disk.",
  ],
  L13: [
    "Schedule",
    "Backup",
    "Advance to 09:00",
    "A daily job is waiting for its scheduled minute.",
    "The clock reaches 09:00. Check the timestamp and restore a sample before trusting the backup.",
  ],
  L14: [
    "Build files",
    "Kernel",
    "Match versions",
    "Compare the build target and running kernel before loading a module.",
    "Matching versions satisfy one prerequisite. The guest must also allow the module.",
  ],
  L15: [
    "Source",
    "RPM build",
    "Build release 2",
    "The archive contains source code. The spec defines which files enter the package.",
    "A new release produces a different package identity. Installing it is a separate step.",
  ],
};
const ink = "#514138";
function disk(label: string) {
  return (
    <g transform="translate(0 -15)">
      {[0, -13, -26].map((y) => (
        <g
          key={y}
          transform={"translate(0 " + y + ")"}
          stroke={ink}
          strokeWidth={1.4}
        >
          <path d="M-48 0v13a48 24 0 0 0 96 0V0" fill="#c7b9a8" />
          <ellipse rx="48" ry="24" fill="#eee1cf" />
          <circle cx="26" cy="25" r="2.4" fill="#99542c" />
        </g>
      ))}
      <text y="-21" textAnchor="middle" fontWeight="700" fill={ink}>
        {label}
      </text>
    </g>
  );
}
function clock(done: boolean) {
  return (
    <g transform="translate(0 -36)" stroke={ink} strokeWidth={2}>
      <circle r="42" cx="5" fill="#d7956d" />
      <circle r="42" fill="#fff2da" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} transform={"rotate(" + i * 30 + ")"} d="M0 -31v-6" />
      ))}
      <path d="M-23 0H0" strokeWidth="5" />
      <path
        d="M0 0V-29"
        stroke="#c06232"
        strokeWidth="4"
        transform={done ? "rotate(0)" : "rotate(-60)"}
      />
      <circle r="3" fill={ink} />
    </g>
  );
}
function parcel() {
  return (
    <Block w={68} h={55} y={-55} tone="gold" label="RPM">
      <rect
        x={-8}
        y={-34}
        width={16}
        height={68}
        fill="#fff3cf"
        stroke="none"
      />
    </Block>
  );
}
export function LabPreview({ id, reduce }: { id: string; reduce: boolean }) {
  const [step, set] = useState(0);
  if (!demos[id]) return null;
  const [a, b, action, before, after] = demos[id];
  function draw(n: number): Drawing[] {
    const done = !!n;
    function node(
      name: string,
      x: number,
      y: number,
      art: ReactNode,
      kind = name,
    ): ObjectArt {
      return {
        id: name,
        kind,
        ...at(x, y),
        bounds: [-107, -115, 214, 208],
        height: 20,
        name,
        art,
        shadow: [120, 100],
      };
    }
    const nodes = [
      node(a, 205, 248, <Block w={135} d={105} h={25} label={a} />),
      node(
        b,
        512,
        248,
        <Block
          w={135}
          d={105}
          h={25}
          label={b}
          tone={done ? "green" : "sand"}
        />,
      ),
    ];
    const detail = (name: string, x: number, art: ReactNode, kind = name) =>
      nodes.push({
        ...node(name, x, 240, art, kind),
        layer: 1,
        shadow: undefined,
        hop: 65,
      });
    if (id === "L12") {
      if (!done)
        detail(
          "Installation media",
          205,
          <Block w={85} d={56} h={14} y={-15} tone="peach" label="ISO" />,
        );
      detail("Virtual disk", 512, disk(done ? "BOOT" : "OS"));
    } else if (id === "L13") {
      detail("Clock", 205, clock(done), done ? "due" : "waiting");
      if (done) detail("Snapshot", 512, disk("09:00"));
    } else if (id === "L14") {
      detail("Kernel socket", 512, <Block w={96} h={16} y={-16} tone="dark" />);
      detail(
        "Module",
        done ? 512 : 205,
        <Block w={64} h={30} y={done ? -46 : -30} tone="peach" label=".ko">
          <path d="M-21 0H21M0 -21V21" stroke={ink} strokeWidth="5" />
        </Block>,
      );
    } else {
      detail(
        "Source archive",
        205,
        <>
          <Block w={78} h={13} y={-15} label="src" />
          <Block w={70} h={14} y={-31} tone="peach" label="spec" />
        </>,
      );
      if (done) detail("Package", 512, parcel());
    }
    return [
      {
        nodes,
        links:
          id === "L12" && done
            ? []
            : [
                {
                  id: "transfer",
                  from: a,
                  to: b,
                  flow: done && id !== "L14",
                  speed: 1.4,
                },
              ],
      },
    ];
  }
  return (
    <div className="labPreview">
      <small>Concept preview · Live environment pending</small>
      <div style={{ height: 230 }}>
        <Stage
          key={id}
          step={step}
          draw={draw}
          version={id}
          paused={false}
          reduce={reduce}
          name={a + " and " + b}
          epoch={0}
        />
      </div>
      <p aria-live="polite">{step ? after : before}</p>
      <button className="textbtn" onClick={() => set(step ? 0 : 1)}>
        {step ? "Reset preview" : action}
      </button>
    </div>
  );
}
