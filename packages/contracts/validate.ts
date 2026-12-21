import { manifest, sceneIds } from "../../content/os/course";
export function validate(data: typeof manifest) {
  if (data.version !== 1) throw Error("Unsupported content version");
  const ids = new Set(data.entries.map((e) => e.key));
  if (ids.size !== data.entries.length) throw Error("Repeated activity ID");
  for (const e of data.entries) {
    if (!e.title || !e.intro) throw Error(e.key + " missing text");
    for (const k of e.related)
      if (!ids.has(k)) throw Error(e.key + " broken link " + k);
    for (const s of e.steps) {
      if (ids.has(s.key) || !s.key.startsWith(e.key + ":"))
        throw Error("Invalid ID " + s.key);
      ids.add(s.key);
      if (
        e.kind === "lesson" &&
        (!sceneIds.some((id) => id === data.scenes[s.key]) ||
          !s.prompt ||
          !s.feedback)
      )
        throw Error(s.key + " missing scene or fallback");
    }
  }
}
