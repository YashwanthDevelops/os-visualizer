import type { Plugin } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { homedir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { z } from "zod";

const start = z
  .object({
    kind: z.literal("start"),
    id: z.string().uuid(),
    code: z.string().length(32),
    mode: z.enum(["batch", "terminal"]),
    source: z.string().min(1).max(24000),
  })
  .strict();
const action = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("stop") }),
  z.object({ kind: z.literal("interrupt") }),
  z.object({ kind: z.literal("input"), text: z.string().max(1024) }),
  z.object({
    kind: z.literal("resize"),
    cols: z.number().int().min(2).max(400),
    rows: z.number().int().min(2).max(160),
  }),
]);
function permit(code: string) {
  try {
    const a = JSON.parse(
      readFileSync(join(homedir(), ".os-visualizer", "L05.json"), "utf8"),
    );
    return a.code === code && a.expires > Date.now()
      ? Math.min(a.expires - Date.now(), 180000)
      : 0;
  } catch {
    return 0;
  }
}
export function lab(): Plugin {
  return {
    name: "local-l05",
    apply: "serve",
    configureServer(server) {
      const http = server.httpServer;
      if (!http) return;
      const ws = new WebSocketServer({
        noServer: true,
        maxPayload: 131072,
        perMessageDeflate: false,
      });
      const used = new Map<string, number>();
      let busy = false;
      http.on("upgrade", (req, socket, head) => {
        if (req.url !== "/lab/L05") return;
        const host = req.headers.host;
        if (
          !host ||
          !/^(localhost|127\.0\.0\.1):\d+$/.test(host) ||
          req.headers.origin !== "http://" + host ||
          !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
            req.socket.remoteAddress ?? "",
          ) ||
          ws.clients.size >= 5
        ) {
          socket.destroy();
          return;
        }
        ws.handleUpgrade(req, socket, head, (c) =>
          ws.emit("connection", c, req),
        );
      });
      http.on("close", () => {
        for (const c of ws.clients) c.terminate();
        ws.close();
      });
      ws.on("connection", (client) => {
        let seq = 0,
          id = "",
          terminal = false,
          ready = false;
        let child: ReturnType<typeof spawn> | undefined;
        let timer = setTimeout(() => client.close(), 5000);
        function send(data: Record<string, unknown>) {
          if (client.readyState === WebSocket.OPEN)
            client.send(JSON.stringify({ ...data, id, seq: ++seq }));
        }
        function stop() {
          clearTimeout(timer);
          if (child?.stdin?.writable) child.stdin.end('{"kind":"stop"}\n');
        }
        function reject(message: string) {
          send({ kind: "error", message });
          stop();
          client.close();
        }
        client.on("close", stop);
        client.on("error", stop);
        client.on("message", (raw) => {
          let msg;
          try {
            msg = JSON.parse(raw.toString());
          } catch {
            return reject("Invalid request");
          }
          if (child) {
            if (msg?.kind === "start") {
              send({ kind: "duplicate" });
              return;
            }
            const a = action.safeParse(msg);
            if (!a.success) return reject("Invalid control");
            if (a.data.kind === "stop") return stop();
            if (
              !terminal ||
              !ready ||
              !child.stdin?.writable ||
              child.stdin.writableLength > 8192
            )
              return reject("Terminal unavailable");
            child.stdin.write(JSON.stringify(a.data) + "\n");
            return;
          }
          const job = start.safeParse(msg);
          if (!job.success) return reject("Invalid lab request");
          const { source, mode, code } = job.data;
          id = job.data.id;
          const ms = permit(code);
          if (!ms)
            return reject(
              "Access expired or invalid. Generate a fresh L05 code.",
            );
          for (const [k, t] of used) if (t < Date.now()) used.delete(k);
          if (used.has(id)) return reject("Run already submitted");
          if (busy) return reject("One local guest is already active");
          busy = true;
          used.set(id, Date.now() + 3600000);
          terminal = mode === "terminal";
          clearTimeout(timer);
          timer = setTimeout(() => {
            send({ kind: "error", message: "Lease expired" });
            stop();
          }, ms);
          send({
            kind: "state",
            value: "Starting",
            revision: createHash("sha256").update(source).digest("hex"),
          });
          const path = "/var/cache/os-visualizer-l05/start.sh";
          const proc =
            process.platform === "win32"
              ? spawn(
                  "wsl.exe",
                  ["-d", "Ubuntu-24.04", "--", "/bin/sh", path],
                  { windowsHide: true },
                )
              : spawn("/bin/sh", [path]);
          child = proc;
          proc.stdin.on("error", () => {});
          proc.stderr.resume();
          let reclaimed = false;
          proc.on("error", () => reject("Runner unavailable"));
          proc.on("close", () => {
            busy = false;
            clearTimeout(timer);
            if (!reclaimed)
              send({
                kind: "error",
                message:
                  "No cleanup confirmation. Check the local runner installation.",
              });
            send({ kind: "closed", reclaimed });
            client.close();
          });
          createInterface({ input: proc.stdout }).on("line", (line) => {
            let event;
            try {
              event = JSON.parse(line);
            } catch {
              return reject("Invalid runner response");
            }
            if (event.kind === "closed") {
              reclaimed = event.reclaimed === true;
              return;
            }
            send(event);
            if (event.kind === "ready" && !ready && proc.stdin.writable) {
              ready = true;
              proc.stdin.write(JSON.stringify({ source, mode }) + "\n");
            }
          });
        });
      });
    },
  };
}
