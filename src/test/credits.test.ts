import { describe, it, expect } from "vitest";
import { referralCredits, invitesToNextMilestone } from "../lib/credits";

describe("referral credits", () => {
  it("gives 10 credits per 4 verified invites", () => {
    expect(referralCredits(3)).toBe(0);
    expect(referralCredits(4)).toBe(10);
    expect(referralCredits(9)).toBe(20);
  });
  it("counts invites to next milestone", () => {
    expect(invitesToNextMilestone(5)).toBe(3);
  });
});
