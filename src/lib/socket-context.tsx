"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./auth-context";
import {
  connectSocket,
  setSocketIdentity,
  subscribeSocket,
  type SocketState,
} from "./socket-client";

const SocketContext = createContext<SocketState>({
  status: "offline",
  clientId: null,
  online: [],
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<SocketState>({
    status: "offline",
    clientId: null,
    online: [],
  });

  useEffect(() => {
    connectSocket();
    return subscribeSocket(setState);
  }, []);

  useEffect(() => {
    if (!user) {
      setSocketIdentity({ id: "guest", name: "Guest", role: "guest" });
      return;
    }
    setSocketIdentity({
      id: user.id,
      name: user.name,
      role: user.role,
    });
  }, [user]);

  const value = useMemo(() => state, [state]);
  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
