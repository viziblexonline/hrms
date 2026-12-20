/**
 * Custom Next.js server with WebSocket (/ws) + TCP sockets (4001).
 * Run: npm run dev
 */
import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { createRealtimeHub, SOCKET_TCP_PORT } from "./realtime-hub.mjs";

const dev = process.argv.includes("--dev");
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = Number(process.env.PORT || 3000);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
const hub = createRealtimeHub();

app.prepare().then(async () => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url || "/", true);
    handle(req, res, parsedUrl);
  });

  const upgradeHandler = app.getUpgradeHandler();
  hub.attachHttpServer(server);
  server.on("upgrade", (req, socket, head) => {
    const url = req.url || "";
    if (url.startsWith("/ws")) return;
    upgradeHandler(req, socket, head);
  });

  try {
    await hub.startTcpServer(SOCKET_TCP_PORT);
    console.log(`[hrms] TCP sockets listening on 0.0.0.0:${SOCKET_TCP_PORT}`);
  } catch (err) {
    console.warn(
      `[hrms] TCP port ${SOCKET_TCP_PORT} unavailable:`,
      err?.message || err
    );
  }

  server.listen(port, hostname, () => {
    console.log(`[hrms] Ready on http://${hostname}:${port}`);
    console.log(`[hrms] WebSocket path /ws`);
  });
});
