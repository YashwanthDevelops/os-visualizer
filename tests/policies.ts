import { strict as assert } from "node:assert";
import { example, rows } from "../packages/rr";
import {
  policies,
  defaults,
  scheduleFor,
  check,
  type Evidence,
} from "../packages/scheduling";
for (const [i, p] of policies.entries()) {
  const t = scheduleFor(example, p, defaults);
  assert.equal(t.mean, [5.5, 3.25, 5.75, 6.75][i]);
  assert.equal(
    t.turns
      .slice(0, 4)
      .map((t) => t.id)
      .join(""),
    ["1234", "3241", "2143", "1234"][i],
  );
  assert.equal(t.time, 13);
  const e = {
    policy: p,
    priority: defaults,
    input: example,
    observed: rows(t).join("\n"),
    compile: 0,
    exit: 0,
  } as Evidence;
  assert.match(check(e), /^Verified/);
  assert.match(check({ ...e, observed: "custom" }), /^Unsupported/);
  assert.match(check({ ...e, observed: "0 1 1 0" }), /^First mismatch/);
  assert.doesNotMatch(check({ ...e, exit: 1 }), /^Verified/);
}
const delayed = {
  ...example,
  jobs: example.jobs.map((j) => ({ ...j, arrival: j.id === 3 ? 2 : 0 })),
};
assert.equal(scheduleFor(delayed, "SJF", defaults).turns[0].id, 2);
assert.equal(scheduleFor(example, "Priority", [2, 1, 4, 1, 5]).turns[0].id, 2);
assert.deepEqual(
  rows(scheduleFor({ ...example, q: 8 }, "Round Robin", defaults)),
  rows(scheduleFor(example, "FCFS", defaults)),
);
console.log("L05 model checks passed");
