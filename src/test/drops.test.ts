import { describe, expect, it } from "vitest";
import { dropCreditCost, videoTrialRequest } from "@/lib/drops";

// These values mirror begin_drop_job's fixed trial charges.
describe("Monthly Drop trial credits", () => {
  it("charges 5 credits for a CAD attempt", () => {
    expect(dropCreditCost("cad")).toBe(5);
  });

  it("charges 5 credits for a video attempt", () => {
    expect(dropCreditCost("video")).toBe(5);
  });

  it("charges 3 credits for an AI science analysis", () => {
    expect(dropCreditCost("science")).toBe(3);
  });
});

describe("Video trial request", () => {
  it.each([4, 6, 8] as const)("preserves a %i second shot without a separate system instruction", (duration) => {
    const request = videoTrialRequest({ prompt: "A red ball rolling across a wooden table", duration, aspectRatio: "16:9" });
    expect(request).not.toHaveProperty("system_instruction");
    expect(request.input).toContain("A red ball rolling across a wooden table");
    expect(request.response_format).toEqual({ type: "video", duration: `${duration}s`, resolution: "720p", aspect_ratio: "16:9" });
  });

  it("preserves portrait framing", () => {
    expect(videoTrialRequest({ prompt: "A waterfall", duration: 4, aspectRatio: "9:16" }).response_format.aspect_ratio).toBe("9:16");
  });
});
