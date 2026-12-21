import { strict as assert } from "node:assert";
import {
  plan,
  project,
  rest,
  packet,
  at,
  type Scene,
} from "../packages/scene/engine";
import { before, after, block } from "../packages/scene/fixture";
const old = rest(before),
  track = plan(old, after);
assert.equal(track.duration, 2010);
assert.deepEqual(
  [...track.arrivals],
  [
    ["C", 846],
    ["D", 976],
  ],
);
assert.equal(track.wires[0].delay, 1450);
assert.deepEqual(project({ x: 152, y: 152, z: 24 }), [0, 128]);
assert.deepEqual(project({ x: 0, y: 0, z: 24 }), [0, -24]);
assert.deepEqual(project({ x: 152, y: 0, z: 24 }), [76 * Math.sqrt(3), 52]);
assert.deepEqual(project({ x: 0, y: 152, z: 24 }), [-76 * Math.sqrt(3), 52]);
const pos = (ms: number) =>
  project(track.sample(ms).nodes.find((n) => n.id === "A")!).map(Math.round);
assert.deepEqual(pos(231), [174, 295]);
assert.deepEqual(pos(641), [194, 265]);
assert.deepEqual(pos(1051), [214, 235]);
assert.deepEqual(track.sample(168).camera, old.camera);
assert.notDeepEqual(track.sample(580).camera, old.camera);
assert.equal(
  track.sample(320).links.some((l) => l.id === "old"),
  false,
);
assert.equal(
  track.sample(420).nodes.some((n) => n.id === "B"),
  false,
);
assert.equal(track.sample(846).nodes.find((n) => n.id === "C")!.alpha, 0);
assert.equal(track.sample(1450).links[0].draw, 0);
assert.equal(track.sample(1730).links[0].draw, 0.5);
assert.deepEqual(track.sample(2010), rest(after));
const mid = track.sample(580),
  reverse = plan(mid, before);
assert.deepEqual(reverse.sample(0).camera, mid.camera);
assert.deepEqual(reverse.sample(reverse.duration), old);
const camera = plan(old, { ...before, focus: ["B"] });
assert.equal(camera.duration, 820);
assert.deepEqual(camera.sample(410).nodes, old.nodes);
assert.notDeepEqual(rest(before, true).camera, old.camera);
const child = { ...block("child", 30, 0), parent: "A", sync: true };
const carried: Scene = { nodes: [...before.nodes, child], links: [] };
const move = plan(rest(carried), {
  nodes: [{ ...before.nodes[0], ...at(440, 130) }, before.nodes[1], child],
  links: [],
});
for (const ms of [0, 410, 820]) {
  const nodes = move.sample(ms).nodes;
  const [x, y] = project(nodes.find((n) => n.id === "A")!),
    [u, v] = project(nodes.find((n) => n.id === "child")!);
  assert.ok(Math.abs(u - x - 30) < 1e-6 && Math.abs(v - y + 22) < 1e-6);
}
assert.throws(() => rest({ ...before, nodes: [] }), /Missing endpoint/);
assert.equal(packet(500, 175), 0.5);
assert.equal(packet(2000, 175), 0);
console.log(
  "Projection, mixed scene, wire, parent, camera, packet and interruption checks passed",
);
