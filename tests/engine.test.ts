import { describe, expect, it } from "vitest";
import { LayoutError, applyMove, isLegalMove, isSolved, parseLayout, serializeLayout, slideRange } from "../src/game/board";
import { solve } from "../src/game/solver";

// Row 2 is the exit row. A blocks the target X.
const SIMPLE =
  "......" +
  "....A." +
  "XX..A." +
  "......" +
  "......" +
  "......";

describe("parseLayout", () => {
  it("parses vehicles with orientation and length", () => {
    const vs = parseLayout(SIMPLE);
    expect(vs).toHaveLength(2);
    const a = vs.find((v) => v.id === "A")!;
    expect(a).toMatchObject({ row: 1, col: 4, length: 2, orientation: "v", isTarget: false });
    expect(vs.find((v) => v.isTarget)).toMatchObject({ row: 2, col: 0, orientation: "h" });
  });

  it("round-trips through serializeLayout", () => {
    expect(serializeLayout(parseLayout(SIMPLE))).toBe(SIMPLE);
  });

  it.each([
    ["wrong length", "XX...."],
    ["no target", ".".repeat(36)],
    ["bent vehicle", "AA....A....." + "XX...." + ".".repeat(18)],
    ["single cell", "A....." + "......" + "XX...." + ".".repeat(18)],
    ["length 4", "AAAA.." + "......" + "XX...." + ".".repeat(18)],
    ["target off exit row", "XX...." + ".".repeat(30)],
    ["horizontal blocker in exit lane", "......" + "......" + "XX.AA." + ".".repeat(18)],
  ])("rejects %s", (_name, layout) => {
    expect(() => parseLayout(layout)).toThrow(LayoutError);
  });
});

describe("movement", () => {
  it("computes slide range bounded by walls and vehicles", () => {
    const vs = parseLayout(SIMPLE);
    expect(slideRange(vs, "X")).toEqual({ min: 0, max: 2 });
    expect(slideRange(vs, "A")).toEqual({ min: -1, max: 3 });
  });

  it("rejects overlapping, off-board, zero and fractional moves", () => {
    const vs = parseLayout(SIMPLE);
    expect(isLegalMove(vs, { vehicleId: "X", delta: 3 })).toBe(false);
    expect(isLegalMove(vs, { vehicleId: "X", delta: -1 })).toBe(false);
    expect(isLegalMove(vs, { vehicleId: "A", delta: -2 })).toBe(false);
    expect(isLegalMove(vs, { vehicleId: "A", delta: 0 })).toBe(false);
    expect(isLegalMove(vs, { vehicleId: "A", delta: 1.5 })).toBe(false);
    expect(isLegalMove(vs, { vehicleId: "Q", delta: 1 })).toBe(false);
    expect(() => applyMove(vs, { vehicleId: "X", delta: 3 })).toThrow();
  });

  it("detects the solved state", () => {
    let vs = parseLayout(SIMPLE);
    vs = applyMove(vs, { vehicleId: "A", delta: 2 });
    expect(isSolved(vs)).toBe(false);
    vs = applyMove(vs, { vehicleId: "X", delta: 4 });
    expect(isSolved(vs)).toBe(true);
  });
});

describe("solver", () => {
  it("counts a multi-cell slide as one move", () => {
    const open = "......" + "......" + "XX...." + ".".repeat(18);
    expect(solve(open).optimalMoves).toBe(1);
  });

  it("finds the optimal solution and the solution replays to solved", () => {
    const r = solve(SIMPLE);
    expect(r.optimalMoves).toBe(2);
    let vs = parseLayout(SIMPLE);
    for (const m of r.solution) vs = applyMove(vs, m);
    expect(isSolved(vs)).toBe(true);
  });

  it("reports unsolvable layouts", () => {
    // A 3-long truck that cannot leave the exit row (rows 0-2 blocked above, rows 3-5 by B).
    const stuck =
      "....A." +
      "....A." +
      "XX..A." +
      "....B." +
      "....B." +
      "....B.";
    expect(solve(stuck).solvable).toBe(false);
  });
});
