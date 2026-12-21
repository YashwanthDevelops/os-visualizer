import raw from "./catalog.json";
export type Step = {
  key: string;
  title: string;
  prompt?: string;
  feedback?: string;
};
export type Entry = {
  key: string;
  id: string;
  kind: string;
  title: string;
  intro: string;
  steps: Step[];
  related: string[];
  aliases: string[];
};
export const catalog: Entry[] = raw;
export const groups = [
  "Start Here",
  "OS Overview",
  "Process Management",
  "Synchronization",
  "Memory Management",
  "File Management",
];
export const romans = ["S", "I", "II", "III", "IV", "V"];
export const unit = (e: Entry) =>
  e.id[0] === "S" ? 0 : romans.indexOf(e.id.split(".")[0]);
export const lessons = catalog.filter((x) => x.kind === "lesson");
export const section = (kind: string) =>
  ({
    lesson: "tutorials",
    lab: "practicals",
    play: "playground",
    exercise: "exercises",
  })[kind] || "";
export function href(e: Entry, step = 1) {
  return e.kind === "lesson"
    ? "/os/tutorials/lesson/" + e.id + "?step=" + step
    : "/os/" + section(e.kind) + "/" + e.id;
}
export const overview = (n: number) =>
  n ? "/os/tutorials/unit/" + n : "/os/tutorials/start";
export const byKey = (k: string) => catalog.find((e) => e.key === k)!;
export const sceneIds = [
  "computer",
  "requests",
  "queue",
  "paging",
  "reading",
] as const;
export const sceneMap: Record<string, string> = {
  S01: "computer",
  "I.01": "requests",
  "II.12": "queue",
  "IV.04": "paging",
};
export const manifest = {
  version: 1,
  entries: catalog,
  scenes: Object.fromEntries(
    lessons.flatMap((e) =>
      e.steps.map((s) => [s.key, sceneMap[e.id] ?? "reading"]),
    ),
  ) as Record<string, string>,
};
