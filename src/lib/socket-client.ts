"use client";

import {
  decodeSocketMessage,
  encodeSocketMessage,
  isAppDataPayload,
  SOCKET_WS_PATH,
  type SocketClientInfo,
  type SocketMessage,
} from "./socket-protocol";
import type { AppData } from "./types";

type Status = "offline" | "connecting" | "live";

type Listener = (state: SocketState) => void;

export type SocketState = {
  status: Status;
  clientId: string | null;
  online: SocketClientInfo[];
};

const DATA_KEY = "hrms_data_v3";

let socket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let applyingRemote = false;
let identity: SocketClientInfo = {
  id: "guest",
  name: "Guest",
  role: "guest",
};

let state: SocketState = {
  status: "offline",
  clientId: null,
  online: [],
};

const listeners = new Set<Listener>();

function emit() {
  for (const fn of listeners) fn(state);
}

function setState(patch: Partial<SocketState>) {
  state = { ...state, ...patch };
  emit();
}

function wsUrl() {
  if (typeof window === "undefined") return "";
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}${SOCKET_WS_PATH}`;
}

function applyRemoteData(payload: unknown) {
  if (!isAppDataPayload(payload) || typeof window === "undefined") return;
  applyingRemote = true;
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(payload as AppData));
    window.dispatchEvent(new Event("hrms-data-updated"));
  } finally {
    applyingRemote = false;
  }
}

function handleMessage(raw: string) {
  const msg = decodeSocketMessage(raw);
  if (!msg) return;

  if (msg.type === "welcome") {
    setState({
      status: "live",
      clientId: msg.clientId,
      online: msg.online || [],
    });
    send({ type: "hello", client: identity });
    return;
  }

  if (msg.type === "presence") {
    setState({ online: msg.online || [] });
    return;
  }

  if (msg.type === "data:sync") {
    applyRemoteData(msg.payload);
  }
}

function send(message: SocketMessage) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  socket.send(encodeSocketMessage(message));
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectSocket();
  }, 2500);
}

export function getSocketState() {
  return state;
}

export function subscribeSocket(listener: Listener) {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}

export function setSocketIdentity(next: Partial<SocketClientInfo>) {
  identity = { ...identity, ...next };
  if (state.status === "live") {
    send({ type: "hello", client: identity });
  }
}

export function isApplyingRemoteData() {
  return applyingRemote;
}

export function broadcastDataSync(data: AppData) {
  if (applyingRemote) return;
  send({ type: "data:sync", from: identity.id, at: new Date().toISOString(), payload: data });
}

export function connectSocket() {
  if (typeof window === "undefined") return;
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }

  setState({ status: "connecting" });
  try {
    socket = new WebSocket(wsUrl());
  } catch {
    setState({ status: "offline" });
    scheduleReconnect();
    return;
  }

  socket.onopen = () => {
    setState({ status: "live" });
    send({ type: "hello", client: identity });
  };
  socket.onmessage = (event) => handleMessage(String(event.data));
  socket.onerror = () => {
    setState({ status: "offline" });
  };
  socket.onclose = () => {
    socket = null;
    setState({ status: "offline", clientId: null, online: [] });
    scheduleReconnect();
  };
}

export function disconnectSocket() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  socket?.close();
  socket = null;
}
