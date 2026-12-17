import { describe, expect, it } from "vitest";
import { boardMoves, createSession, elapsedMs, sessionReducer, totalMoves, type SessionAction, type SessionState } from "../src/game/session";
import { gradeFor } from "../src/game/rules";
import type { Puzzle } from "../src/game/types";

const puzzle: Puzzle = {
  id: "t1",
  layout: "......" + "....A." + "XX..A." + ".".repeat(18),
  optimalMoves: 2,
  difficulty: "easy",
};

const run = (s: SessionState, ...actions: SessionAction[]) => actions.reduce(sessionReducer, s);
const slide = (vehicleId: string, delta: number, now = 1000, source: "pointer" | "keyboard" = "pointer"): SessionAction => ({
  type: "slide", vehicleId, delta, now, source,
});

describe("session", () => {
  it("counts one move per slide regardless of distance", () => {
    const s = run(createSession(puzzle, "practice"), slide("A", 3));
    expect(totalMoves(s)).toBe(1);
  });

  it("ignores illegal slides", () => {
    const s = run(createSession(puzzle, "practice"), slide("X", 4));
    expect(totalMoves(s)).toBe(0);
    expect(s.startedAt).toBeNull();
  });

  it("undo restores the board but never erases counted moves", () => {
    const start = createSession(puzzle, "practice");
    const s = run(start, slide("A", 2), { type: "undo", now: 2000 });
    expect(s.vehicles).toEqual(start.vehicles);
    expect(boardMoves(s)).toBe(0);
    expect(totalMoves(s)).toBe(2); // the slide + the undo
  });

  it("folds consecutive keyboard nudges of one vehicle into a single move", () => {
    let s = run(createSession(puzzle, "practice"), slide("A", 1, 1000, "keyboard"), slide("A", 1, 1100, "keyboard"));
    expect(totalMoves(s)).toBe(1);
    expect(s.log[0].delta).toBe(2);
    s = run(s, { type: "endKeyboardSlide" }, slide("A", -1, 1200, "keyboard"));
    expect(totalMoves(s)).toBe(2);
  });

  it("drops a keyboard slide nudged back to its start", () => {
    const s = run(createSession(puzzle, "practice"), slide("A", 1, 1000, "keyboard"), slide("A", -1, 1100, "keyboard"));
    expect(totalMoves(s)).toBe(0);
  });

  it("completes and freezes the clock when the target reaches the exit", () => {
    const s = run(createSession(puzzle, "practice"), slide("A", 2, 1000), slide("X", 4, 5000));
    expect(s.solvedAt).toBe(5000);
    expect(elapsedMs(s, 99999)).toBe(4000);
    const after = run(s, slide("A", -1, 6000), { type: "undo", now: 6000 });
    expect(after).toBe(s);
  });

  it("practice reset is a full reset", () => {
    const s = run(createSession(puzzle, "practice"), slide("A", 2), { type: "reset" });
    expect(totalMoves(s)).toBe(0);
    expect(s.startedAt).toBeNull();
  });

  it("daily reset restores the board but keeps moves and clock", () => {
    const start = createSession(puzzle, "daily");
    const s = run(start, slide("A", 2, 1000), { type: "reset" });
    expect(s.vehicles).toEqual(start.vehicles);
    expect(totalMoves(s)).toBe(1);
    expect(s.startedAt).toBe(1000);
  });
});

describe("grades", () => {
  it("follows the provisional thresholds", () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10].map((o) => gradeFor(10 + o, 10))).toEqual(["S", "A", "A", "B", "B", "C", "C", "D"]);
  });
});
