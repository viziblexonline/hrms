import net from "net";
import { afterEach, describe, expect, it } from "vitest";
import { createRealtimeHub } from "../server/realtime-hub.mjs";

function readLine(socket: net.Socket): Promise<string> {
  return new Promise((resolve, reject) => {
    let buffer = "";
    const onData = (chunk: Buffer) => {
      buffer += chunk.toString("utf8");
      const idx = buffer.indexOf("\n");
      if (idx >= 0) {
        socket.off("data", onData);
        resolve(buffer.slice(0, idx));
      }
    };
    socket.on("data", onData);
    socket.on("error", reject);
  });
}

describe("TCP socket server", () => {
  let server: net.Server | null = null;

  afterEach(async () => {
    if (!server) return;
    await new Promise<void>((resolve) => server!.close(() => resolve()));
    server = null;
  });

  it("welcomes a TCP client and answers ping", async () => {
    const hub = createRealtimeHub();
    server = await hub.startTcpServer(0);
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("TCP server did not bind a port");
    }

    const socket = net.connect(address.port, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", () => resolve());
      socket.once("error", reject);
    });

    const welcome = JSON.parse(await readLine(socket));
    expect(welcome.type).toBe("welcome");
    expect(welcome.clientId).toMatch(/^tcp-/);

    socket.write(`${JSON.stringify({ type: "ping" })}\n`);
    const pong = JSON.parse(await readLine(socket));
    expect(pong.type).toBe("pong");

    socket.end();
  });
});
