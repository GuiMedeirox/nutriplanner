import { describe, expect, it } from "vitest";
import { calculateBmr, estimateCalories } from "../src/services/calories.js";

describe("calories service", () => {
  it("calculates BMR with Mifflin-St Jeor for male", () => {
    const bmr = calculateBmr({
      sex: "male",
      age: 30,
      heightCm: 180,
      weightKg: 80,
    });

    expect(bmr).toBe(1780);
  });

  it("applies activity multiplier and goal adjustment", () => {
    const result = estimateCalories({
      sex: "female",
      age: 28,
      heightCm: 165,
      weightKg: 65,
      activityMultiplier: 1.55,
      goalAdjustmentKcal: -500,
    });

    expect(result.bmr).toBe(1380);
    expect(result.tdee).toBe(2139);
    expect(result.targetKcal).toBe(1639);
  });
});
