import { describe, expect, it } from "vitest";
import { applyMove, isSolved, parseLayout } from "../src/game/board";
import { ALL_PUZZLES, DAILY_POOL, PRACTICE_PUZZLES } from "../src/game/puzzles";
import { solve } from "../src/game/solver";

describe("curated library", () => {
  it.each(ALL_PUZZLES.map((p) => [p.id, p] as const))("%s has a verified optimal solution", (_id, pz) => {
    const r = solve(pz.layout);
    expect(r.solvable).toBe(true);
    expect(r.optimalMoves).toBe(pz.optimalMoves);
    let vs = parseLayout(pz.layout);
    for (const m of r.solution) vs = applyMove(vs, m);
    expect(isSolved(vs)).toBe(true);
  });

  it("has unique ids and layouts, with daily and practice disjoint", () => {
    expect(new Set(ALL_PUZZLES.map((p) => p.id)).size).toBe(ALL_PUZZLES.length);
    expect(new Set(ALL_PUZZLES.map((p) => p.layout)).size).toBe(ALL_PUZZLES.length);
    const daily = new Set(DAILY_POOL.map((p) => p.layout));
    expect(PRACTICE_PUZZLES.some((p) => daily.has(p.layout))).toBe(false);
  });
});
