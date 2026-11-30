import { describe, it, expect } from "vitest";
import { currentStreak } from "../lib/streak";

describe("streak", () => {
  it("counts consecutive days ending today", () => {
    expect(currentStreak(["2026-11-28", "2026-11-29", "2026-11-30"], "2026-11-30")).toBe(3);
  });
  it("keeps the streak alive if yesterday was active", () => {
    expect(currentStreak(["2026-11-28", "2026-11-29"], "2026-11-30")).toBe(2);
  });
  it("resets after a missed day", () => {
    expect(currentStreak(["2026-11-27"], "2026-11-30")).toBe(0);
  });
});
