import { describe, expect, it } from "vitest";
import { simulateExperiment } from "@/lib/science";

describe("Virtual Science Lab calculations", () => {
  it("calculates a level 20 m/s launch at 45 degrees on Earth", () => {
    const result = simulateExperiment({ kind: "projectile", speed: 20, angle: 45, gravity: 9.81, height: 0 });
    expect(result.metrics[0]?.value).toBeCloseTo(40.774, 3);
    expect(result.metrics[1]?.value).toBeCloseTo(2.883, 3);
    expect(result.metrics[2]?.value).toBeCloseTo(10.194, 3);
  });

  it("calculates two 100 ohm resistors in parallel at 10 volts", () => {
    const result = simulateExperiment({ kind: "circuit", voltage: 10, resistance1: 100, resistance2: 100, mode: "parallel" });
    expect(result.metrics[0]?.value).toBe(50);
    expect(result.metrics[1]?.value).toBeCloseTo(200, 8);
    expect(result.metrics[2]?.value).toBeCloseTo(2, 8);
  });

  it("finds 25 mL equivalence for 25 mL of 0.1 M acid and 0.1 M base", () => {
    const result = simulateExperiment({ kind: "titration", acidConcentration: 0.1, acidVolume: 25, baseConcentration: 0.1 });
    expect(result.metrics[0]?.value).toBeCloseTo(25, 8);
    expect(result.metrics[2]?.value).toBe(7);
    expect(result.points.some((point) => point.x === 25 && point.y === 7)).toBe(true);
  });
});
