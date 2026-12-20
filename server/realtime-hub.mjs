/**
 * HRMS realtime hub
 * - WebSocket clients (browser) on the Next HTTP server path /ws
 * - Classic TCP sockets on port 4001 (newline-delimited JSON)
 */
import net from "net";
import { WebSocketServer } from "ws";

export const SOCKET_WS_PATH = "/ws";
export const SOCKET_TCP_PORT = Number(process.env.HRMS_TCP_PORT || 4001);

function encode(message) {
  return JSON.stringify(message);
}

function decode(raw) {
  try {
    const parsed = JSON.parse(String(raw));
    if (!parsed || typeof parsed !== "object" || !parsed.type) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createRealtimeHub() {
  /** @type {Map<string, { info: object, send: (msg: object) => void, kind: string }>} */
  const clients = new Map();

  function onlineList() {
    return Array.from(clients.values()).map((c) => c.info);
  }

  function broadcast(message, exceptId) {
    const raw = encode(message);
    for (const [id, client] of clients) {
      if (exceptId && id === exceptId) continue;
      try {
        client.send(raw);
      } catch {
        /* drop */
      }
    }
  }

  function sendPresence() {
    broadcast({ type: "presence", online: onlineList() });
  }

  function removeClient(id) {
    if (!clients.has(id)) return;
    clients.delete(id);
    sendPresence();
  }

  function handleMessage(id, raw) {
    const msg = decode(raw);
    const client = clients.get(id);
    if (!msg || !client) return;

    if (msg.type === "hello" && msg.client) {
      client.info = {
        id,
        name: String(msg.client.name || "Guest").slice(0, 80),
        role: msg.client.role || "guest",
      };
      client.send(
        encode({ type: "welcome", clientId: id, online: onlineList() })
      );
      sendPresence();
      return;
    }

    if (msg.type === "ping") {
      client.send(encode({ type: "pong", at: new Date().toISOString() }));
      return;
    }

    if (msg.type === "data:sync") {
      broadcast(
        {
          type: "data:sync",
          from: id,
          at: new Date().toISOString(),
          payload: msg.payload,
        },
        id
      );
      return;
    }

    if (msg.type === "event") {
      broadcast(
        {
          type: "event",
          from: id,
          event: String(msg.event || "update"),
          payload: msg.payload,
        },
        id
      );
    }
  }

  function attachHttpServer(server) {
    const wss = new WebSocketServer({ noServer: true });

    server.on("upgrade", (req, socket, head) => {
      const url = req.url || "";
      if (!url.startsWith(SOCKET_WS_PATH)) return;
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    });

    wss.on("connection", (ws) => {
      const id = `ws-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      clients.set(id, {
        kind: "ws",
        info: { id, name: "Guest", role: "guest" },
        send: (raw) => {
          if (ws.readyState === 1) ws.send(raw);
        },
      });
      ws.send(encode({ type: "welcome", clientId: id, online: onlineList() }));
      sendPresence();

      ws.on("message", (data) => handleMessage(id, data));
      ws.on("close", () => removeClient(id));
      ws.on("error", () => removeClient(id));
    });

    return wss;
  }

  function startTcpServer(port = SOCKET_TCP_PORT) {
    const tcp = net.createServer((socket) => {
      const id = `tcp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      let buffer = "";
      clients.set(id, {
        kind: "tcp",
        info: { id, name: "TCP Client", role: "guest" },
        send: (raw) => {
          if (!socket.destroyed) socket.write(`${raw}\n`);
        },
      });
      socket.write(
        `${encode({ type: "welcome", clientId: id, online: onlineList() })}\n`
      );
      sendPresence();

      socket.on("data", (chunk) => {
        buffer += chunk.toString("utf8");
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed) handleMessage(id, trimmed);
        }
      });
      socket.on("close", () => removeClient(id));
      socket.on("error", () => removeClient(id));
    });

    return new Promise((resolve, reject) => {
      tcp.once("error", reject);
      tcp.listen(port, "0.0.0.0", () => {
        tcp.off("error", reject);
        resolve(tcp);
      });
    });
  }

  return {
    clients,
    attachHttpServer,
    startTcpServer,
    onlineList,
  };
}
