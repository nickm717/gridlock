import type { Move, Vehicle } from "./types";

export const SIZE = 6;
/** Row (0-indexed) of the exit lane. The exit is on the right wall. */
export const EXIT_ROW = 2;
export const TARGET_ID = "X";

export class LayoutError extends Error {}

/** Parse a 36-char layout string into vehicles. Throws LayoutError if invalid. */
export function parseLayout(layout: string): Vehicle[] {
  const clean = layout.replace(/\s+/g, "");
  if (clean.length !== SIZE * SIZE) {
    throw new LayoutError(`Layout must be ${SIZE * SIZE} cells, got ${clean.length}`);
  }
  const cells = new Map<string, number[]>();
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === "." || ch === "o") continue;
    if (!/[A-Z]/.test(ch)) throw new LayoutError(`Invalid character "${ch}" at ${i}`);
    const list = cells.get(ch) ?? [];
    list.push(i);
    cells.set(ch, list);
  }

  const vehicles: Vehicle[] = [];
  for (const [id, idx] of [...cells.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (idx.length < 2 || idx.length > 3) {
      throw new LayoutError(`Vehicle ${id} must occupy 2 or 3 cells, got ${idx.length}`);
    }
    const rows = idx.map((i) => Math.floor(i / SIZE));
    const cols = idx.map((i) => i % SIZE);
    const sameRow = rows.every((r) => r === rows[0]);
    const sameCol = cols.every((c) => c === cols[0]);
    let orientation: "h" | "v";
    if (sameRow && cols.every((c, k) => c === cols[0] + k)) orientation = "h";
    else if (sameCol && rows.every((r, k) => r === rows[0] + k)) orientation = "v";
    else throw new LayoutError(`Vehicle ${id} is not a straight contiguous line`);

    vehicles.push({
      id,
      row: rows[0],
      col: cols[0],
      length: idx.length as 2 | 3,
      orientation,
      isTarget: id === TARGET_ID,
    });
  }

  const target = vehicles.find((v) => v.isTarget);
  if (!target) throw new LayoutError("Layout has no target vehicle X");
  if (target.orientation !== "h" || target.row !== EXIT_ROW) {
    throw new LayoutError(`Target must be horizontal on row ${EXIT_ROW}`);
  }
  if (vehicles.some((v) => !v.isTarget && v.orientation === "h" && v.row === EXIT_ROW && v.col > target.col)) {
    throw new LayoutError("A horizontal vehicle sits between the target and the exit; the puzzle is unsolvable");
  }
  return vehicles;
}

export function serializeLayout(vehicles: readonly Vehicle[]): string {
  const grid = Array<string>(SIZE * SIZE).fill(".");
  for (const v of vehicles) for (const [r, c] of cellsOf(v)) grid[r * SIZE + c] = v.id;
  return grid.join("");
}

export function cellsOf(v: Vehicle): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k < v.length; k++) {
    out.push(v.orientation === "h" ? [v.row, v.col + k] : [v.row + k, v.col]);
  }
  return out;
}

/** Occupancy grid: cell -> vehicle id or null. */
export function occupancy(vehicles: readonly Vehicle[]): (string | null)[] {
  const grid: (string | null)[] = Array(SIZE * SIZE).fill(null);
  for (const v of vehicles) {
    for (const [r, c] of cellsOf(v)) {
      if (grid[r * SIZE + c] !== null) throw new LayoutError(`Overlap at ${r},${c}`);
      grid[r * SIZE + c] = v.id;
    }
  }
  return grid;
}

/** How far a vehicle can slide: `min` ≤ 0 (left/up), `max` ≥ 0 (right/down). */
export function slideRange(vehicles: readonly Vehicle[], id: string): { min: number; max: number } {
  const v = vehicles.find((x) => x.id === id);
  if (!v) throw new Error(`No vehicle ${id}`);
  const grid = occupancy(vehicles);
  const free = (r: number, c: number) =>
    r >= 0 && r < SIZE && c >= 0 && c < SIZE && grid[r * SIZE + c] === null;

  let min = 0;
  let max = 0;
  if (v.orientation === "h") {
    while (free(v.row, v.col + min - 1)) min--;
    while (free(v.row, v.col + v.length + max)) max++;
  } else {
    while (free(v.row + min - 1, v.col)) min--;
    while (free(v.row + v.length + max, v.col)) max++;
  }
  return { min, max };
}

export function isLegalMove(vehicles: readonly Vehicle[], move: Move): boolean {
  if (move.delta === 0 || !Number.isInteger(move.delta)) return false;
  if (!vehicles.some((v) => v.id === move.vehicleId)) return false;
  const { min, max } = slideRange(vehicles, move.vehicleId);
  return move.delta >= min && move.delta <= max;
}

/** Returns a new vehicle array with the move applied. Throws on an illegal move. */
export function applyMove(vehicles: readonly Vehicle[], move: Move): Vehicle[] {
  if (!isLegalMove(vehicles, move)) {
    throw new Error(`Illegal move ${move.vehicleId} ${move.delta}`);
  }
  return vehicles.map((v) =>
    v.id !== move.vehicleId
      ? v
      : v.orientation === "h"
        ? { ...v, col: v.col + move.delta }
        : { ...v, row: v.row + move.delta },
  );
}

/** Solved when the target's front reaches the exit (right wall). */
export function isSolved(vehicles: readonly Vehicle[]): boolean {
  const t = vehicles.find((v) => v.isTarget);
  return !!t && t.col + t.length === SIZE;
}

/** Axis position of a vehicle (col for horizontal, row for vertical). */
export function axisPos(v: Vehicle): number {
  return v.orientation === "h" ? v.col : v.row;
}
