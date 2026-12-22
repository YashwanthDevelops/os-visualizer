import { z } from "zod";
export const workload = z
  .object({
    q: z.number().int().min(1).max(8),
    requeueFirst: z.boolean().optional(),
    jobs: z
      .array(
        z.object({
          id: z.number().int().min(1).max(5),
          arrival: z.number().int().min(0).max(20),
          burst: z.number().int().min(1).max(8),
        }),
      )
      .min(1)
      .max(5),
  })
  .refine((x) => new Set(x.jobs.map((j) => j.id)).size === x.jobs.length);
export type Input = z.infer<typeof workload>;
export const example: Input = {
  q: 2,
  jobs: [5, 3, 1, 4].map((burst, i) => ({ id: i + 1, arrival: 0, burst })),
};
export const pair: Input = { q: 2, jobs: example.jobs.slice(0, 2) };
export type Turn = {
  id: number;
  start: number;
  end: number;
  left: number;
  order: number[];
};
export function run(input: Input) {
  const { jobs, q, requeueFirst } = workload.parse(input);
  const pending = jobs.slice().sort((a, b) => a.arrival - b.arrival);
  const queue: typeof jobs = [],
    turns: Turn[] = [];
  let time = 0;
  function admit(inclusive = true) {
    while (
      pending.length &&
      (inclusive ? pending[0].arrival <= time : pending[0].arrival < time)
    )
      queue.push(pending.shift()!);
  }
  while (queue.length || pending.length) {
    admit();
    if (!queue.length) {
      turns.push({
        start: time,
        end: pending[0].arrival,
        id: 0,
        left: 0,
        order: [],
      });
      time = pending[0].arrival;
      continue;
    }
    const order = queue.map((j) => j.id),
      j = queue.shift()!,
      start = time,
      d = Math.min(j.burst, q);
    time += d;
    j.burst -= d;
    turns.push({ start, end: time, id: j.id, left: j.burst, order });
    admit(!requeueFirst);
    if (j.burst) queue.push(j);
    admit();
  }
  const stats = input.jobs.map(({ id, arrival, burst }) => {
    const slices = turns.filter((t) => t.id === id);
    const first = slices[0].start,
      finish = slices.at(-1)!.end,
      turnaround = finish - arrival;
    return {
      id,
      first,
      finish,
      turnaround,
      wait: turnaround - burst,
      response: first - arrival,
    };
  });
  return {
    turns,
    stats,
    time,
    mean: stats.reduce((a, s) => a + s.wait, 0) / stats.length,
    input: workload.parse(input),
  };
}
export type Trace = ReturnType<typeof run>;
export function atTick(r: Trace, t: number) {
  const now = Math.min(r.time, Math.max(0, Math.floor(t)));
  const turn = r.turns.find((s) => s.start <= now && s.end > now);
  const cpu = turn?.id ?? 0;
  const queue = turn
    ? turn.order.slice(1).concat(
        r.input.jobs
          .filter((j) => j.arrival > turn.start && j.arrival <= now)
          .sort((a, b) => a.arrival - b.arrival)
          .map((j) => j.id),
      )
    : [];
  const left: Record<number, number> = {};
  for (const j of r.input.jobs)
    left[j.id] =
      j.burst -
      r.turns
        .filter((s) => s.id === j.id && s.start < now)
        .reduce((a, s) => a + Math.min(now, s.end) - s.start, 0);
  return {
    now,
    cpu,
    queue,
    left,
    turn,
    bars: r.turns
      .filter((s) => s.start < now)
      .map((s) => [s.id, Math.min(now, s.end) - s.start]),
  };
}
export const rows = (r: Trace) =>
  r.turns.map((s) => [s.start, s.end, s.id, s.left].join(" "));
