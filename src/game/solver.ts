import { SIZE, parseLayout } from "./board";
import type { Move, Vehicle } from "./types";

export interface SolveResult {
  solvable: boolean;
  /** Optimal number of moves (one slide of any distance = one move). */
  optimalMoves: number | null;
  /** One optimal solution. */
  solution: Move[];
  /** Number of distinct board states explored. */
  statesExplored: number;
}

/**
 * Breadth-first search over board states. Each edge is one slide of one
 * vehicle by any legal distance, so BFS depth = optimal move count under
 * GRIDLOCK's scoring rule.
 */
export function solve(input: string | readonly Vehicle[], maxStates = 2_000_000): SolveResult {
  const vehicles = typeof input === "string" ? parseLayout(input) : [...input];
  const n = vehicles.length;
  const fixed = vehicles.map((v) => (v.orientation === "h" ? v.row : v.col));
  const horiz = vehicles.map((v) => v.orientation === "h");
  const len = vehicles.map((v) => v.length);
  const targetIdx = vehicles.findIndex((v) => v.isTarget);
  const start = vehicles.map((v) => (v.orientation === "h" ? v.col : v.row));

  const key = (pos: number[]) => String.fromCharCode(...pos.map((p) => 48 + p));
  const solved = (pos: number[]) => pos[targetIdx] + len[targetIdx] === SIZE;

  type Node = { pos: number[]; parent: string | null; move: Move | null };
  const seen = new Map<string, Node>();
  const startKey = key(start);
  seen.set(startKey, { pos: start, parent: null, move: null });

  const rebuild = (k: string): Move[] => {
    const path: Move[] = [];
    let cur = seen.get(k)!;
    while (cur.move) {
      path.push(cur.move);
      cur = seen.get(cur.parent!)!;
    }
    return path.reverse();
  };

  if (solved(start)) return { solvable: true, optimalMoves: 0, solution: [], statesExplored: 1 };

  let frontier = [startKey];
  let depth = 0;
  const grid = new Int8Array(SIZE * SIZE);

  while (frontier.length && seen.size < maxStates) {
    depth++;
    const next: string[] = [];
    for (const k of frontier) {
      const pos = seen.get(k)!.pos;
      grid.fill(-1);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < len[i]; j++) {
          const r = horiz[i] ? fixed[i] : pos[i] + j;
          const c = horiz[i] ? pos[i] + j : fixed[i];
          grid[r * SIZE + c] = i;
        }
      }
      for (let i = 0; i < n; i++) {
        const cell = (p: number) => (horiz[i] ? fixed[i] * SIZE + p : p * SIZE + fixed[i]);
        for (const dir of [-1, 1]) {
          let p = dir < 0 ? pos[i] - 1 : pos[i] + len[i];
          let delta = dir;
          while (p >= 0 && p < SIZE && grid[cell(p)] === -1) {
            const np = pos.slice();
            np[i] = pos[i] + delta;
            const nk = key(np);
            if (!seen.has(nk)) {
              const move = { vehicleId: vehicles[i].id, delta };
              seen.set(nk, { pos: np, parent: k, move });
              if (solved(np)) {
                return { solvable: true, optimalMoves: depth, solution: rebuild(nk), statesExplored: seen.size };
              }
              next.push(nk);
            }
            p += dir;
            delta += dir;
          }
        }
      }
    }
    frontier = next;
  }
  return { solvable: false, optimalMoves: null, solution: [], statesExplored: seen.size };
}
