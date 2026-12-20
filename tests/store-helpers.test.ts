import { describe, expect, it } from "vitest";
import { SEED_DATA } from "@/lib/seed";
import {
  getAttendanceStats,
  getTeacherClasses,
  getUnassignedStudents,
  gradeFromScore,
} from "@/lib/store";
import { mergeProfilesIntoUsers } from "@/lib/supabase/sync";
import type { AttendanceRecord } from "@/lib/types";

describe("HRMS store helpers", () => {
  it("maps scores to grades", () => {
    expect(gradeFromScore(95)).toBe("A+");
    expect(gradeFromScore(85)).toBe("A");
    expect(gradeFromScore(80)).toBe("B+");
    expect(gradeFromScore(75)).toBe("B");
    expect(gradeFromScore(70)).toBe("C+");
    expect(gradeFromScore(60)).toBe("C");
    expect(gradeFromScore(40)).toBe("D");
  });

  it("counts attendance statuses", () => {
    const records: AttendanceRecord[] = [
      {
        id: "1",
        classId: "c-hifz-a",
        studentId: "u-student-1",
        teacherId: "u-teacher-1",
        date: "2026-12-20",
        status: "present",
        markedAt: "2026-12-20T08:00:00.000Z",
      },
      {
        id: "2",
        classId: "c-hifz-a",
        studentId: "u-student-2",
        teacherId: "u-teacher-1",
        date: "2026-12-20",
        status: "late",
        markedAt: "2026-12-20T08:00:00.000Z",
      },
      {
        id: "3",
        classId: "c-hifz-a",
        studentId: "u-student-3",
        teacherId: "u-teacher-1",
        date: "2026-12-20",
        status: "absent",
        markedAt: "2026-12-20T08:00:00.000Z",
      },
    ];
    expect(getAttendanceStats(records)).toEqual({
      present: 1,
      absent: 1,
      late: 1,
      excused: 0,
      total: 3,
    });
  });

  it("finds teacher classes and unassigned students from seed", () => {
    const classes = getTeacherClasses(SEED_DATA, "u-teacher-1");
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.every((c) => c.teacherId === "u-teacher-1")).toBe(true);
    expect(Array.isArray(getUnassignedStudents(SEED_DATA))).toBe(true);
  });

  it("merges signup profiles into the users directory", () => {
    const merged = mergeProfilesIntoUsers(SEED_DATA.users, [
      {
        id: "new-1",
        email: "new.student@hrms.edu.pk",
        name: "New Student",
        role: "student",
        active: true,
      },
    ]);
    expect(merged.some((u) => u.email === "new.student@hrms.edu.pk")).toBe(
      true
    );
    expect(merged.length).toBe(SEED_DATA.users.length + 1);
  });
});
