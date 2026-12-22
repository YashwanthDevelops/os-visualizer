import { run, rows, workload, type Input, type Trace, type Turn } from "./rr";
import { z } from "zod";
export const policies = ["FCFS", "SJF", "Priority", "Round Robin"] as const;
export type Policy = (typeof policies)[number];
export const defaults = [2, 1, 4, 3, 5];
export const evidence = z.object({
  id: z.string().uuid(),
  revision: z.string().max(64),
  image: z.string().max(32),
  toolchain: z.string().max(120),
  date: z.string().max(40),
  input: workload,
  priority: z.array(z.number().int().min(1).max(9)).length(5),
  policy: z.enum(policies),
  code: z.string().max(20000),
  observed: z.string().max(66000),
  diagnostics: z.string().max(66000),
  compile: z.number().nullable(),
  exit: z.number().nullable(),
  reflection: z.string().max(2000),
  prediction: z.string().max(60),
  failure: z.string().max(500),
});
export type Evidence = z.infer<typeof evidence>;
export function scheduleFor(
  input: Input,
  policy: Policy,
  priority: number[],
): Trace {
  if (policy === "Round Robin") return run(input);
  const pending = workload.parse(input).jobs;
  const turns: Turn[] = [];
  let time = 0;
  while (pending.length) {
    const score = (j: Input["jobs"][number]) =>
      policy === "FCFS"
        ? j.arrival
        : policy === "SJF"
          ? j.burst
          : priority[j.id - 1];
    const ready = pending
      .filter((x) => x.arrival <= time)
      .sort((a, b) => score(a) - score(b));
    if (!ready.length) {
      const end = Math.min(...pending.map((x) => x.arrival));
      turns.push({ id: 0, start: time, end, left: 0, order: [] });
      time = end;
      continue;
    }
    const j = ready[0];
    turns.push({
      id: j.id,
      start: time,
      end: time + j.burst,
      left: 0,
      order: ready.map((x) => x.id),
    });
    time += j.burst;
    pending.splice(pending.indexOf(j), 1);
  }
  const stats = input.jobs.map((j) => {
    const t = turns.find((x) => x.id === j.id)!;
    return {
      id: j.id,
      first: t.start,
      finish: t.end,
      wait: t.start - j.arrival,
      response: t.start - j.arrival,
      turnaround: t.end - j.arrival,
    };
  });
  return {
    input,
    turns,
    time,
    stats,
    mean: stats.reduce((s, j) => s + j.wait, 0) / stats.length,
  };
}
export function check(e: Evidence) {
  if (e.failure || e.compile !== 0 || e.exit !== 0)
    return e.failure || "Run incomplete. No comparison available.";
  const expected = rows(scheduleFor(e.input, e.policy, e.priority));
  const actual = e.observed.trim()
    ? e.observed
        .trim()
        .split(/\r?\n/)
        .map((l) => l.trim().replace(/\s+/g, " "))
    : [];
  for (let i = 0; i < Math.max(expected.length, actual.length); i++) {
    if (actual[i] !== undefined && !/^\d+ \d+ \d+ \d+$/.test(actual[i]))
      return (
        "Unsupported format on line " +
        (i + 1) +
        ". Print start, end, job and remaining as integers."
      );
    if (actual[i] !== expected[i])
      return (
        "First mismatch on line " +
        (i + 1) +
        ". Expected " +
        (expected[i] ?? "end of trace") +
        ". Received " +
        (actual[i] ?? "no line") +
        "."
      );
  }
  return "Verified · " + expected.length + " intervals match.";
}
export function declarations(input: Input, priority: number[], policy: Policy) {
  const array = (values: number[]) => "{" + values.join(",") + "}";
  return (
    [
      "int n=" +
        input.jobs.length +
        ", policy=" +
        policies.indexOf(policy) +
        ", quantum=" +
        input.q +
        ", requeueFirst=" +
        Number(!!input.requeueFirst) +
        ";",
      ...(["id", "arrival", "burst"] as const).map(
        (k) => "int " + k + "[]=" + array(input.jobs.map((j) => j[k])) + ";",
      ),
      "int priority[]=" +
        array(input.jobs.map((j) => priority[j.id - 1])) +
        ";",
    ].join("\n") + "\n"
  );
}
