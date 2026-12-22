import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
const dir = join(homedir(), ".os-visualizer");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const code = randomBytes(16).toString("hex");
writeFileSync(
  join(dir, "L05.json"),
  JSON.stringify({ code, expires: Date.now() + 3600000 }),
  { mode: 0o600 },
);
console.log("Local L05 access for one hour. Keep this code private.\n" + code);
