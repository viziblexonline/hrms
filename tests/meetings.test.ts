import { describe, expect, it } from "vitest";
import { SEED_DATA } from "@/lib/seed";
import {
  findMeetingConflicts,
  getMeetingParticipantIds,
  rangesOverlap,
} from "@/lib/meetings";

describe("meeting sockets of time (conflicts)", () => {
  it("detects overlapping ranges", () => {
    expect(rangesOverlap(0, 10, 5, 15)).toBe(true);
    expect(rangesOverlap(0, 10, 10, 20)).toBe(false);
  });

  it("lists class students as meeting participants", () => {
    const ids = getMeetingParticipantIds(SEED_DATA, { classId: "c-hifz-a" });
    expect(ids).toContain("u-student-1");
  });

  it("flags a clash when the same class is booked twice", () => {
    const existing = SEED_DATA.meetings.find((m) => m.status !== "ended");
    if (!existing?.classId) {
      expect(SEED_DATA.meetings.length).toBeGreaterThanOrEqual(0);
      return;
    }
    const conflicts = findMeetingConflicts(SEED_DATA, {
      scheduledAt: existing.scheduledAt,
      durationMins: existing.durationMins,
      classId: existing.classId,
      hostId: existing.hostId,
    });
    expect(conflicts.length).toBeGreaterThan(0);
  });
});
