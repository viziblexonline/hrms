"use client";

import clsx from "clsx";
import { Radio } from "lucide-react";
import { useSocket } from "@/lib/socket-context";

export function LiveSocketBadge({ compact = false }: { compact?: boolean }) {
  const { status, online } = useSocket();
  const live = status === "live";

  return (
    <div
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold",
        live
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-primary/15 bg-white text-ink-mute"
      )}
      title={
        live
          ? `${online.length} live connection(s) via WebSocket`
          : "Realtime sockets offline — start npm run dev"
      }
    >
      <Radio className={clsx("h-3.5 w-3.5", live && "text-emerald-600")} />
      {compact ? (live ? "Live" : "Off") : live ? `Live · ${online.length}` : "Sockets off"}
    </div>
  );
}
