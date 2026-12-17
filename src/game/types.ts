export type Orientation = "h" | "v";

/** A vehicle on the board. `row`/`col` are the top-left cell it occupies. */
export interface Vehicle {
  id: string;
  row: number;
  col: number;
  length: 2 | 3;
  orientation: Orientation;
  isTarget: boolean;
}

export type Difficulty = "easy" | "easy-medium" | "medium" | "medium-hard" | "hard" | "expert";

/**
 * A curated puzzle. `layout` is a 36-character row-major string:
 *   "."  empty cell
 *   "X"  the target vehicle (must be horizontal, on the exit row)
 *   A–Z  other vehicles (each letter one vehicle; orientation inferred)
 */
export interface Puzzle {
  id: string;
  layout: string;
  /** Optimal move count, verified by the solver (one slide = one move). */
  optimalMoves: number;
  difficulty: Difficulty;
}

export interface Move {
  vehicleId: string;
  /** Signed cell offset along the vehicle's axis. Never 0. */
  delta: number;
}
