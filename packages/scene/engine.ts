export type Point = { x: number; y: number; z: number };
const cos = Math.sqrt(3) / 2;
export const project = ({ x, y, z }: Point) =>
  [(x - y) * cos, (x + y) / 2 - z] as const;
export const at = (u: number, v: number, z = 0) => ({
  x: v + u / (2 * cos),
  y: v - u / (2 * cos),
  z,
});
export type Box = [number, number, number, number];
export type Item = Point & {
  id: string;
  kind: string;
  bounds: Box;
  height: number;
  parent?: string;
  sync?: boolean;
  hop?: number;
  delay?: number;
  alpha?: number;
  layer?: number;
  order?: number;
};
export type Link = {
  id: string;
  from: string;
  to: string;
  flow?: boolean;
  speed?: number;
  offset?: number;
  reverse?: boolean;
  draw?: number;
  alpha?: number;
};
export type Scene<T extends Item = Item> = {
  nodes: T[];
  links: Link[];
  focus?: string[];
};
export type Frame<T extends Item = Item> = Scene<T> & { camera: Box };
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const key = (n: Item) => n.id + "/" + n.kind;
const depth = (n: Item) => (n.layer ?? 0) * 10000 + n.x + n.y + n.z;
export function resolve<T extends Item>(nodes: T[]) {
  const map = new Map(nodes.map((n) => [n.id, n])),
    seen = new Set<string>(),
    resolved = new Map<string, T>();
  if (map.size !== nodes.length) throw Error("Duplicate object");
  function visit(n: T): T {
    const ready = resolved.get(n.id);
    if (ready) return ready;
    if (seen.has(n.id)) throw Error("Cyclic attachment");
    seen.add(n.id);
    const p = n.parent ? visit(map.get(n.parent) ?? missing(n.parent)) : null;
    const obj = p
      ? { ...n, x: n.x + p.x, y: n.y + p.y, z: n.z + p.z + p.height }
      : n;
    resolved.set(n.id, obj);
    return obj;
  }
  return nodes.map(visit).sort((a, b) => depth(a) - depth(b));
}
function missing(id: string): never {
  throw Error("Missing endpoint " + id);
}
export function fit(nodes: Item[], phone = false): Box {
  let l = Infinity,
    r = -Infinity,
    t = Infinity,
    b = -Infinity;
  for (const n of nodes) {
    const [x, y] = project(n),
      [dx, dy, w, h] = n.bounds;
    l = Math.min(l, x + dx);
    r = Math.max(r, x + dx + w);
    t = Math.min(t, y + dy);
    b = Math.max(b, y + dy + h);
  }
  const pad = phone ? 10 : 34;
  return [
    l - pad,
    t - (phone ? 18 : 26),
    r - l + 2 * pad,
    b - t + (phone ? 34 : 56),
  ];
}
export function rest<T extends Item>(s: Scene<T>, phone = false): Frame<T> {
  const nodes = resolve(s.nodes);
  for (const l of s.links)
    for (const id of [l.from, l.to])
      if (!nodes.some((n) => n.id === id)) missing(id);
  return {
    nodes,
    links: s.links,
    camera: fit(
      nodes.filter((n) => !s.focus || s.focus.includes(n.id)),
      phone,
    ),
  };
}
export function plan<T extends Item>(
  start: Frame<T> | undefined,
  scene: Scene<T>,
  phone = false,
) {
  const end = rest(scene, phone),
    old = start?.nodes ?? [],
    next = end.nodes;
  const prev = new Map(old.map((n) => [key(n), n]));
  const leaving = old.filter((n) => !next.some((m) => key(n) === key(m)));
  const moving = next.filter((n) => {
    const a = prev.get(key(n));
    return (
      a &&
      (a.x !== n.x ||
        a.y !== n.y ||
        a.z !== n.z ||
        (a.alpha !== undefined && a.alpha < 1))
    );
  });
  const move = leaving.length ? 231 : 0,
    camera = leaving.length ? 168 : 0;
  const enter = moving.length ? move + 615 : leaving.length ? 294 : 0;
  let duration =
    start && String(start.camera) !== String(end.camera) ? camera + 820 : 0;
  if (leaving.length) duration = Math.max(duration, 420);
  const ready = new Map<string, number>(),
    arrivals = new Map<string, number>();
  let index = 0;
  function schedule(n: T): number {
    if (ready.has(n.id)) return ready.get(n.id)!;
    let time = 0;
    if (!prev.has(key(n))) {
      const parent = n.parent
        ? schedule(next.find((a) => a.id === n.parent)!)
        : 0;
      const sync = n.sync && n.parent ? arrivals.get(n.parent) : undefined;
      const delay =
        sync ??
        Math.max(
          enter + 130 * index++,
          n.parent && arrivals.has(n.parent) ? parent + 136 : parent,
        ) + (n.delay ?? 0);
      arrivals.set(n.id, delay);
      time = delay + 544;
      duration = Math.max(duration, delay + 680);
    } else if (moving.includes(n)) {
      time = move + 820;
      duration = Math.max(duration, time);
    }
    ready.set(n.id, time);
    return time;
  }
  [...next].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).forEach(schedule);
  const same = (l: Link, m: Link) =>
    l.id === m.id && l.from === m.from && l.to === m.to;
  const removed = (start?.links ?? []).filter(
    (l) => !end.links.some((m) => same(l, m)),
  );
  if (removed.length) duration = Math.max(duration, 320);
  let count = 0;
  const wires = end.links.map((l) => {
    const a = start?.links.find((m) => same(l, m));
    const delay = a
      ? 0
      : Math.max(
          ready.get(l.from)!,
          ready.get(l.to)!,
          move + (moving.length ? 492 : 0),
        ) +
        60 +
        90 * count++;
    const span = a ? (1 - (a.draw ?? 1)) * 560 : 560;
    if (span || (a?.alpha !== undefined && a.alpha < 1))
      duration = Math.max(duration, delay + Math.max(span, 320));
    return { l, a, delay, span };
  });
  function sample(ms: number): Frame<T> {
    if (ms >= duration) return end;
    const time = (delay: number, span: number) => clamp((ms - delay) / span);
    const c = ease(time(camera, 820)),
      m = ease(time(move, 820)),
      exit = ease(time(0, 420));
    function arc(n: T): number {
      const parent = next.find((a) => a.id === n.parent);
      const carried =
        parent &&
        prev.get(key(n))?.parent === parent.id &&
        moving.includes(parent);
      return carried ? arc(parent) : (n.hop ?? 0);
    }
    const nodes = next.map((n) => {
      const a = prev.get(key(n));
      if (!a) {
        const u = time(arrivals.get(n.id)!, 680);
        return {
          ...n,
          z: n.z - 120 * (2.35 * (u - 1) ** 3 + 1.35 * (u - 1) ** 2),
          alpha: 1 - (1 - u) ** 3,
        };
      }
      if (!moving.includes(n)) return n;
      return {
        ...n,
        x: lerp(a.x, n.x, m),
        y: lerp(a.y, n.y, m),
        z: lerp(a.z, n.z, m) + 4 * arc(n) * m * (1 - m),
        alpha: lerp(a.alpha ?? 1, 1, m),
      };
    });
    if (exit < 1)
      for (const a of leaving)
        nodes.push({
          ...a,
          alpha: (a.alpha ?? 1) * (1 - exit),
          z: a.z - 22 * exit,
        });
    const links: Link[] = wires.map(({ l, a, span, delay }) => ({
      ...l,
      draw: span ? lerp(a?.draw ?? 0, 1, ease(time(delay, span))) : 1,
      alpha: lerp(a?.alpha ?? 1, 1, time(0, 320)),
    }));
    if (ms < 320)
      for (const l of removed)
        links.push({
          ...l,
          flow: false,
          alpha: (l.alpha ?? 1) * (1 - time(0, 320)),
        });
    return {
      nodes: nodes.sort((a, b) => depth(a) - depth(b)),
      links,
      camera: end.camera.map((v, i) =>
        lerp(start?.camera[i] ?? v, v, c),
      ) as Box,
    };
  }
  return { sample, duration, arrivals, wires, end };
}
export function packet(ms: number, length: number, speed = 1) {
  return ((ms % 2000) * 0.175 * speed) / Math.max(length, 0.001);
}
