import { describe, expect, it } from "vitest";
import {
  decodeSocketMessage,
  encodeSocketMessage,
  isAppDataPayload,
} from "@/lib/socket-protocol";

describe("socket protocol", () => {
  it("round-trips JSON messages", () => {
    const raw = encodeSocketMessage({ type: "ping" });
    expect(decodeSocketMessage(raw)).toEqual({ type: "ping" });
  });

  it("rejects invalid frames", () => {
    expect(decodeSocketMessage("not-json")).toBeNull();
    expect(decodeSocketMessage("{}")).toBeNull();
  });

  it("accepts AppData-like payloads", () => {
    expect(isAppDataPayload({ users: [], classes: [] })).toBe(true);
    expect(isAppDataPayload({ users: [] })).toBe(false);
  });
});
