import WebSocket from "ws";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
const host = process.env.CS23431_URL || "http://127.0.0.1:5173";
const { code } = JSON.parse(
  readFileSync(join(homedir(), ".os-visualizer/L05.json"), "utf8"),
);
function session(source, options = {}) {
  return new Promise((resolve, reject) => {
    const w = new WebSocket(host.replace("http", "ws") + "/lab/L05", {
      origin: host,
    });
    const events = [];
    const timer = setTimeout(() => {
      w.terminate();
      reject(Error("session timeout"));
    }, 26000);
    const send = (m) => w.send(JSON.stringify(m));
    const start = {
      kind: "start",
      mode: "batch",
      id: randomUUID(),
      code,
      source,
      ...options.start,
    };
    w.on("open", () => {
      send(start);
      if (options.duplicate) send(start);
    });
    w.on("message", (line) => {
      const m = JSON.parse(line);
      events.push(m);
      assert.equal(m.seq, events.length);
      options.control?.(m, send, w);
    });
    w.on("error", reject);
    w.on("close", () => {
      clearTimeout(timer);
      resolve(events);
    });
  });
}
const program = "int main(void){return 0;}";
const expired = await session(program, { start: { code: "0".repeat(32) } });
assert.match(expired[0].message, /expired/);
const run = async (src, opts) => {
  const e = await session(src, opts);
  console.log(
    e
      .map((m) =>
        m.kind === "error"
          ? m.message
          : m.kind === "exit"
            ? m.code
            : m.kind === "ready"
              ? m.kernel
              : m.kind,
      )
      .filter((x) => x !== "stdout" && x !== "pty"),
  );
  assert.equal(e.at(-1).reclaimed, true);
  return e;
};
const ok = await run('#include <stdio.h>\nint main(void){puts("OK");}', {
  duplicate: true,
});
assert.equal(ok.filter((e) => e.kind === "ready").length, 1);
assert.ok(ok.some((e) => e.kind === "duplicate"));
assert.equal(ok.find((e) => e.kind === "stdout").text, "OK\n");
assert.ok(
  (await run("int main( {")).some(
    (e) => e.kind === "exit" && e.stage === "Compile" && e.code !== 0,
  ),
);
assert.ok(
  (await run("int main(){while(1){}}")).some((e) =>
    e.message?.includes("timed out"),
  ),
);
assert.ok(
  (
    await run(
      '#include <stdio.h>\nint main(){for(;;) puts("012345678901234567890123456789");}',
    )
  ).some((e) => e.message?.includes("Output limit")),
);
let terminal = "",
  interrupted = false;
await run(program, {
  start: { mode: "terminal" },
  control(m, send) {
    if (m.value === "Terminal") {
      send({ kind: "resize", rows: 31, cols: 98 });
      send({ kind: "input", text: "stty size; id; sleep 10\r" });
    }
    if (m.kind === "pty") {
      terminal += m.text;
      console.log(JSON.stringify(m.text));
      if (terminal.includes("uid=") && !interrupted) {
        interrupted = true;
        setTimeout(() => {
          send({ kind: "interrupt" });
          send({ kind: "input", text: "echo HELLO; exit\r" });
        }, 200);
      }
    }
  },
});
console.log(terminal.slice(-300));
assert.ok(
  terminal.includes("31 98") &&
    terminal.includes("uid=1000") &&
    terminal.includes("\nHELLO"),
);
await session(program, {
  control(m, send, w) {
    if (m.kind === "ready") w.close();
  },
});
await new Promise((resolve) => setTimeout(resolve, 1200));
assert.ok((await run(program)).some((e) => e.stage === "Run" && e.code === 0));
console.log("Linux gateway checks passed");
