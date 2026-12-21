import {
  useLayoutEffect,
  useRef,
  useState,
  useId,
  type ReactNode,
} from "react";
import {
  type Scene,
  type Frame,
  type Item,
  project,
  plan,
  rest,
  packet,
} from "./engine";
import styles from "./machine.module.css";
export type ObjectArt = Item & {
  art: ReactNode;
  name: string;
  port?: [number, number];
  shadow?: [number, number];
  pick?: () => void;
  active?: boolean;
};
export type Drawing = Scene<ObjectArt> & { dwell?: number };
type Picture = Frame<ObjectArt>;
type Props = {
  name: string;
  paused: boolean;
  step: number;
  epoch: number;
  version: string;
  draw: (step: number) => Drawing[];
  reduce: boolean;
  seek?: number;
};
function Wire({
  link,
  frame,
  clock,
}: {
  link: Picture["links"][number];
  frame: Picture;
  clock: number;
}) {
  function anchor(id: string) {
    const n = frame.nodes.find((a) => a.id === id)!;
    const [x, y] = project(n),
      [u, v] = n.port ?? [0, 0];
    return [x + u, y + v];
  }
  const [x, y] = anchor(link.from),
    [u, v] = anchor(link.to);
  let f = packet(
    clock - (link.offset ?? 0),
    Math.hypot(u - x, v - y),
    link.speed,
  );
  if (link.reverse) f = 1 - f;
  return (
    <g
      opacity={link.alpha}
      data-wire={link.id}
      role="img"
      aria-label={link.from + " to " + link.to}
    >
      {["#c8693c", "#ee9a66", "#f7c19b"].map((stroke, i) => (
        <path
          key={stroke}
          d={`M${x} ${y}L${u} ${v}`}
          stroke={stroke}
          strokeWidth={[7.5, 5, 1.4][i]}
          transform={i === 2 ? "translate(0 -1.2)" : undefined}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - (link.draw ?? 1)}
          opacity={link.draw === 0 ? 0 : 1}
        />
      ))}
      {link.flow &&
        clock >= (link.offset ?? 0) &&
        (link.draw ?? 1) >= 1 &&
        f >= 0 &&
        f <= 1 && (
          <circle
            cx={x + f * (u - x)}
            cy={y + f * (v - y)}
            r="5"
            fill="#fff4de"
            stroke="#b75225"
            strokeWidth="1.6"
          />
        )}
    </g>
  );
}
export function Stage({
  name,
  paused,
  step,
  epoch,
  version,
  draw,
  reduce,
  seek,
}: Props) {
  const id = "s" + useId().replace(/[^a-z0-9]/gi, "");
  const [phone, setPhone] = useState(innerWidth < 640),
    [quiet, setQuiet] = useState(
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const previous = useRef({ step, epoch, version: "" }),
    current = useRef<Picture | null>(null);
  const [view, show] = useState<{ frame: Picture; clock: number }>();
  const hold = useRef(paused);
  hold.current = paused;
  useLayoutEffect(() => {
    const mobile = matchMedia("(max-width:639.98px)"),
      motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setPhone(mobile.matches);
      setQuiet(motion.matches);
    };
    for (const q of [mobile, motion]) q.addEventListener("change", update);
    return () => {
      for (const q of [mobile, motion]) q.removeEventListener("change", update);
    };
  }, []);
  useLayoutEffect(() => {
    const old = previous.current,
      replay = old.epoch !== epoch;
    const direct = !current.current || replay || seek !== undefined;
    const forward = direct || step === old.step + 1;
    let stages = draw(step);
    let source = direct
      ? step > 0
        ? rest(draw(step - 1).at(-1)!, phone)
        : undefined
      : current.current!;
    if (!forward) stages = [stages.at(-1)!];
    previous.current = { step, epoch, version };
    const tracks = stages.map((scene) => {
      const track = plan(source, scene, phone);
      source = track.end;
      return { ...track, duration: track.duration + (scene.dwell ?? 0) };
    });
    const total = tracks.reduce((sum, t) => sum + t.duration, 0);
    let last = performance.now(),
      time = 0,
      clock = 0,
      raf = 0;
    function render(now: number) {
      const delta = Math.max(0, now - last);
      last = now;
      if (!document.hidden) {
        // A multi-beat demonstration uses simulation time. A single layout change can finish during pause.
        if (!hold.current || tracks.length === 1) time += delta;
        if (!hold.current && time > total) clock += Math.min(50, delta);
      }
      let pos = quiet || reduce ? total : (seek ?? time);
      let frame = tracks.at(-1)!.end;
      for (const track of tracks) {
        if (pos < track.duration) {
          frame = track.sample(pos);
          break;
        }
        pos -= track.duration;
      }
      current.current = frame;
      show({ frame, clock });
      if (
        !quiet &&
        !reduce &&
        seek === undefined &&
        !document.hidden &&
        ((time < total && (!hold.current || tracks.length === 1)) ||
          (frame.links.some((l) => l.flow) && !hold.current))
      )
        raf = requestAnimationFrame(render);
    }
    function resume() {
      cancelAnimationFrame(raf);
      last = performance.now();
      render(last);
    }
    resume();
    document.addEventListener("visibilitychange", resume);
    // A paused transfer sleeps until its controls change.
    const el = svg.current!;
    el.addEventListener("resume", resume);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", resume);
      el.removeEventListener("resume", resume);
    };
  }, [step, epoch, version, phone, quiet, reduce, seek]);
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (!paused) svg.current?.dispatchEvent(new Event("resume"));
  }, [paused]);
  const frame = view?.frame;
  return (
    <svg
      ref={svg}
      aria-label={name}
      className={styles.scene}
      data-paused={paused}
      viewBox={frame?.camera.join(" ")}
    >
      <defs>
        <pattern
          id={id + "grid"}
          patternUnits="userSpaceOnUse"
          width={68 * Math.cos(Math.PI / 6)}
          height="34"
        >
          <path
            d="M0 0L58.89 34M0 34L58.89 0"
            fill="none"
            stroke="var(--grid)"
            opacity=".62"
          />
        </pattern>
        <radialGradient id={id + "fade"}>
          <stop stopColor="white" />
          <stop offset=".62" stopColor="white" stopOpacity=".9" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={id + "mask"}>
          <circle cx="362" cy="270" r="600" fill={"url(#" + id + "fade)"} />
        </mask>
        <filter id={id + "shadow"} x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <rect
        x="-238"
        y="-330"
        width="1200"
        height="1200"
        fill={"url(#" + id + "grid)"}
        mask={"url(#" + id + "mask)"}
      />
      {frame?.links.map((l) => (
        <Wire
          key={l.id + l.from + l.to}
          link={l}
          frame={frame}
          clock={view!.clock}
        />
      ))}
      {frame?.nodes.map((n) => {
        const [x, y] = project(n);
        return (
          <g
            key={n.id + "/" + n.kind}
            data-entity={n.id}
            transform={`translate(${x} ${y})`}
            opacity={n.alpha}
            aria-label={n.pick ? "Inspect " + n.name : n.name}
            role={n.pick ? "button" : "img"}
            tabIndex={n.pick ? 0 : undefined}
            className={n.pick ? styles.device : undefined}
            aria-pressed={n.pick ? n.active : undefined}
            onClick={n.pick}
            onKeyDown={(e) => {
              if (n.pick && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                n.pick();
              }
            }}
          >
            {n.shadow && (
              <rect
                transform={`translate(8 ${10 + n.height + n.z}) matrix(.866 .5 -.866 .5 0 0)`}
                x={-n.shadow[0] / 2 - 3}
                y={-n.shadow[1] / 2 - 3}
                width={n.shadow[0] + 6}
                height={n.shadow[1] + 6}
                rx="7"
                fill="#513020"
                opacity=".12"
                filter={"url(#" + id + "shadow)"}
              />
            )}
            {n.pick && (
              <path
                className={styles.ring}
                opacity={n.active ? 1 : 0}
                d="M-115 3 0-63 115 3 0 70Z"
                fill="#ffbd7626"
                stroke="#db8856"
                strokeWidth="2"
              />
            )}
            {n.art}
          </g>
        );
      })}
    </svg>
  );
}
