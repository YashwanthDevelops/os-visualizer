import { strict as assert } from "node:assert";
import { run, example, atTick, type Input } from "../packages/rr";
const trace = (q: number, ...rows: number[][]) =>
  run({
    q,
    jobs: rows.map(([arrival, burst], i) => ({ id: i + 1, arrival, burst })),
  });
assert.deepEqual(
  trace(2, [0, 1]).turns.map((t) => t.end),
  [1],
);
assert.deepEqual(
  trace(2, [0, 4], [2, 1]).turns.map((t) => t.id),
  [1, 2, 1],
);
assert.deepEqual(
  trace(2, [3, 1], [8, 2]).turns.map((t) => t.id),
  [0, 1, 0, 2],
);
assert.deepEqual(
  run({ ...example, jobs: example.jobs.slice().reverse() })
    .turns.slice(0, 4)
    .map((t) => t.id),
  [4, 3, 2, 1],
);
assert.throws(() => trace(0, [0, 1]));
assert.throws(() => trace(2, [-1, 1]));
assert.throws(() => trace(2, [0, 0]));
assert.equal(run(example).mean, 6.75);
assert.equal(run({ ...example, q: 3 }).mean, 6.25);
assert.deepEqual(
  run(example).stats.map((x) => x.finish),
  [13, 10, 5, 12],
);
assert.equal(atTick(trace(2, [0, 5], [0, 3]), 2).cpu, 2);
assert.equal(atTick(trace(4, [0, 5], [0, 3]), 2).cpu, 1);
for (let i = 0; i < 120; i++) {
  const input: Input = {
    q: (i % 8) + 1,
    jobs: example.jobs.map((j, k) => ({
      ...j,
      arrival: (i * k + 5) % 10,
      burst: ((i + 3 * k) % 8) + 1,
    })),
  };
  const r = run(input),
    copy = JSON.stringify(r);
  let end = 0;
  for (const turn of r.turns) {
    assert.equal(turn.start, end);
    end = turn.end;
    if (turn.id)
      assert.ok(
        turn.start >= input.jobs.find((j) => j.id === turn.id)!.arrival &&
          turn.end - turn.start <= input.q,
      );
  }
  for (const j of input.jobs)
    assert.equal(
      r.turns.reduce((a, t) => a + (t.id === j.id ? t.end - t.start : 0), 0),
      j.burst,
    );
  for (let t = end; t >= 0; t--) atTick(r, t);
  assert.equal(JSON.stringify(r), copy);
}
console.log("Round Robin fixtures and 120 workload checks passed");
