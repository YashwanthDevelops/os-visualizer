import { evidence, policies } from "../../../packages/scheduling";
import Dexie from "dexie";
import { z } from "zod";
import { useSyncExternalStore } from "react";
const path = z
  .string()
  .max(300)
  .regex(/^\/os(?:[/?]|$)/);
import { workload } from "../../../packages/rr";
const data = z.object({
  v: z.literal(1),
  linux: z
    .object({
      input: workload,
      origin: workload,
      priority: evidence.shape.priority,
      policy: evidence.shape.policy,
      drafts: z.partialRecord(z.enum(policies), evidence.shape.code),
      prediction: evidence.shape.prediction,
      page: z.number().int().min(0).max(3),
    })
    .optional(),
  runs: z.array(evidence).max(12).optional(),
  rr: z
    .object({
      draft: z
        .object({
          order: z.array(z.union([z.literal(1), z.literal(2)])).max(2),
          answer: z.string().max(40),
          reverse: z.boolean(),
        })
        .optional(),
      input: workload.optional(),
      baseline: workload.optional(),
      tick: z.number().int().nonnegative().optional(),
      code: z.string().max(20000).optional(),
      attempts: z.array(z.string().max(200)).max(20).optional(),
      passed: z.boolean().optional(),
      lab: z.boolean().optional(),
      variant: z.number().int().min(0).max(2).optional(),
    })
    .optional(),
  last: path.optional(),
  done: z.array(z.string()),
  saved: z.array(path),
  notes: z.record(z.string(), z.string().max(20000)),
  theme: z.enum(["light", "dark", "auto"]),
  reduce: z.boolean(),
});
export type Profile = z.infer<typeof data>;
const initial: Profile = {
  v: 1,
  done: [],
  saved: [],
  notes: {},
  theme: "auto",
  reduce: false,
};
const db = new Dexie("CS23431");
db.version(1).stores({ profile: "id" });
db.version(2)
  .stores({ profile: "id" })
  .upgrade((tx) =>
    tx
      .table("profile")
      .toCollection()
      .modify((row) => {
        row.value = { ...initial, ...row.value, v: 1 };
      }),
  );
let state = { profile: initial, temporary: false, error: "" };
const subs = new Set<() => void>();
function emit(change: Partial<typeof state>) {
  state = { ...state, ...change };
  subs.forEach((f) => f());
}
export function useStudy() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => state,
  );
}
const key = "cs23431.temp";
function error() {
  emit({
    error:
      "Storage unavailable. Your work is in memory. Export a copy before leaving.",
  });
}
export async function load() {
  try {
    const temp = sessionStorage.getItem(key);
    const v = temp
      ? JSON.parse(temp)
      : (await db.table("profile").get("me"))?.value;
    emit({
      temporary: !!temp,
      profile: v ? data.parse(v) : initial,
      error: "",
    });
  } catch {
    error();
  }
}
let writes = Promise.resolve();
export function update(change: Partial<Profile>) {
  const profile = { ...state.profile, ...change };
  emit({ profile });
  if (state.temporary) {
    try {
      sessionStorage.setItem(key, JSON.stringify(profile));
    } catch {
      error();
    }
  } else
    writes = writes
      .then(async () => {
        await db.table("profile").put({ id: "me", value: profile });
        if (!state.temporary) emit({ error: "" });
      })
      .catch(error);
}
export async function switchMode() {
  try {
    await writes;
    if (state.temporary) {
      sessionStorage.removeItem(key);
      emit({ profile: initial, temporary: false });
      await load();
    } else {
      sessionStorage.setItem(key, JSON.stringify(initial));
      emit({ profile: initial, temporary: true, error: "" });
    }
  } catch {
    error();
  }
}
export function exportData() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state.profile, null, 2)], {
      type: "application/json",
    }),
  );
  a.download = "CS23431-progress.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export async function restore(file: File) {
  if (file.size > 5_000_000) throw Error();
  const profile = data.parse(JSON.parse(await file.text()));
  if (confirm("Replace this session’s progress with your exported record?"))
    update(profile);
}
export function toggle(key: "done" | "saved", value: string) {
  const items = state.profile[key];
  update({
    [key]: items.includes(value)
      ? items.filter((x) => x !== value)
      : [...items, value],
  });
}
