import { describe, expect, it } from "vitest";
import { DAILY_EPOCH_UTC, dailyFor, msUntilNextDaily } from "../src/game/daily";
import { computeStreaks, type DailyResult } from "../src/game/storage";

const DAY = 86_400_000;

describe("daily schedule", () => {
  it("numbers days from the epoch and is stable within a UTC day", () => {
    expect(dailyFor(DAILY_EPOCH_UTC).number).toBe(1);
    expect(dailyFor(DAILY_EPOCH_UTC + 5 * DAY + 1).puzzle).toEqual(dailyFor(DAILY_EPOCH_UTC + 6 * DAY - 1).puzzle);
    expect(dailyFor(DAILY_EPOCH_UTC + 3 * DAY).date).toBe("2026-12-17");
  });

  it("follows the weekly difficulty progression", () => {
    const tiers = Array.from({ length: 7 }, (_, i) => dailyFor(DAILY_EPOCH_UTC + i * DAY).puzzle.difficulty);
    expect(tiers).toEqual(["easy", "easy-medium", "medium", "medium-hard", "hard", "hard", "expert"]);
  });

  it("does not repeat a puzzle within its tier until the tier pool is used up", () => {
    const fridayAndSaturday = [4, 5, 11].map((d) => dailyFor(DAILY_EPOCH_UTC + d * DAY).puzzle.id);
    expect(new Set(fridayAndSaturday).size).toBe(3);
  });

  it("counts down to the next UTC midnight", () => {
    expect(msUntilNextDaily(DAILY_EPOCH_UTC + DAY - 1000)).toBe(1000);
  });
});

describe("streaks", () => {
  const r = (n: number) => ({ [n]: { number: n } as DailyResult });
  it("counts consecutive days ending today or yesterday", () => {
    const results = { ...r(1), ...r(2), ...r(3), ...r(5), ...r(6) };
    expect(computeStreaks(results, 6)).toEqual({ current: 2, best: 3 });
    expect(computeStreaks(results, 7)).toEqual({ current: 2, best: 3 });
    expect(computeStreaks(results, 8)).toEqual({ current: 0, best: 3 });
  });
});
