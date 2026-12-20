/** Shared JSON messages for HRMS WebSocket + TCP sockets */

export const SOCKET_WS_PATH = "/ws";
export const SOCKET_TCP_PORT = 4001;

export type SocketRole = "student" | "teacher" | "admin" | "guest";

export type SocketClientInfo = {
  id: string;
  name: string;
  role: SocketRole;
};

export type SocketMessage =
  | { type: "hello"; client: SocketClientInfo }
  | { type: "welcome"; clientId: string; online: SocketClientInfo[] }
  | { type: "presence"; online: SocketClientInfo[] }
  | { type: "ping" }
  | { type: "pong"; at: string }
  | {
      type: "data:sync";
      from: string;
      at: string;
      payload: unknown;
    }
  | {
      type: "event";
      from: string;
      event: string;
      payload?: unknown;
    }
  | { type: "error"; message: string };

export function encodeSocketMessage(message: SocketMessage): string {
  return JSON.stringify(message);
}

export function decodeSocketMessage(raw: string): SocketMessage | null {
  try {
    const parsed = JSON.parse(raw) as SocketMessage;
    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isAppDataPayload(value: unknown): value is {
  users: unknown[];
  classes: unknown[];
} {
  if (!value || typeof value !== "object") return false;
  const data = value as { users?: unknown; classes?: unknown };
  return Array.isArray(data.users) && Array.isArray(data.classes);
}
