/**
 * Puzzle candidate generator (editorial tool, not used at runtime).
 *
 *   npm run generate-puzzles -- [seed] [iterations] [climbSteps]
 *
 * Randomly builds legal boards, then hill-climbs toward higher optimal move
 * counts. Prints candidates grouped by optimal move count so an editor can
 * curate them into src/game/puzzles.ts. Every curated puzzle is re-verified
 * by `npm run validate-puzzles` and the test suite.
 */
import { EXIT_ROW, SIZE, parseLayout, serializeLayout, occupancy } from "../src/game/board";
import { solve } from "../src/game/solver";
import type { Vehicle } from "../src/game/types";

const seed = Number(process.argv[2] ?? 1);
const iterations = Number(process.argv[3] ?? 400);
const climbSteps = Number(process.argv[4] ?? 250);

let s = seed >>> 0 || 1;
const rand = () => {
  s ^= s << 13; s >>>= 0;
  s ^= s >> 17;
  s ^= s << 5; s >>>= 0;
  return s / 0x100000000;
};
const ri = (n: number) => Math.floor(rand() * n);

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWYZ"; // no X

function tryPlace(vs: Vehicle[], target: Vehicle): Vehicle | null {
  const used = new Set(vs.map((v) => v.id));
  const id = [...LETTERS].find((l) => !used.has(l));
  if (!id) return null;
  const length = (rand() < 0.3 ? 3 : 2) as 2 | 3;
  const orientation = rand() < 0.5 ? "h" : "v";
  const row = orientation === "h" ? ri(SIZE) : ri(SIZE - length + 1);
  const col = orientation === "h" ? ri(SIZE - length + 1) : ri(SIZE);
  if (orientation === "h" && row === EXIT_ROW) return null; // keep exit row horizontal-free
  const v: Vehicle = { id, row, col, length, orientation, isTarget: false };
  try {
    occupancy([...vs, v]);
  } catch {
    return null;
  }
  void target;
  return v;
}

function randomBoard(): Vehicle[] {
  const target: Vehicle = { id: "X", row: EXIT_ROW, col: ri(3), length: 2, orientation: "h", isTarget: true };
  const vs: Vehicle[] = [target];
  const want = 7 + ri(7);
  for (let tries = 0; vs.length < want + 1 && tries < 200; tries++) {
    const v = tryPlace(vs, target);
    if (v) vs.push(v);
  }
  return vs;
}

function mutate(vs: Vehicle[]): Vehicle[] {
  const out = vs.map((v) => ({ ...v }));
  const roll = rand();
  const others = out.filter((v) => !v.isTarget);
  if (roll < 0.35 && others.length > 4) {
    const victim = others[ri(others.length)];
    return out.filter((v) => v !== victim);
  }
  if (roll < 0.7) {
    const v = tryPlace(out, out[0]);
    if (v) out.push(v);
    return out;
  }
  // slide a random vehicle to a random legal spot
  const v = others[ri(others.length)];
  if (!v) return out;
  const idx = out.indexOf(v);
  const moved = { ...v };
  if (v.orientation === "h") moved.col = ri(SIZE - v.length + 1);
  else moved.row = ri(SIZE - v.length + 1);
  out[idx] = moved;
  try {
    occupancy(out);
    return out;
  } catch {
    return vs;
  }
}

/** Re-letter vehicles A, B, C… in reading order so layouts are tidy. */
function normalize(vs: Vehicle[]): string {
  const sorted = vs
    .filter((v) => !v.isTarget)
    .sort((a, b) => a.row * SIZE + a.col - (b.row * SIZE + b.col));
  const renamed = [vs.find((v) => v.isTarget)!, ...sorted.map((v, i) => ({ ...v, id: LETTERS[i] }))];
  return serializeLayout(renamed);
}

const best = new Map<number, string[]>();
for (let it = 0; it < iterations; it++) {
  let cur = randomBoard();
  let curScore = solve(cur).optimalMoves ?? -1;
  for (let step = 0; step < climbSteps; step++) {
    const cand = mutate(cur);
    const r = solve(cand, 300_000);
    const score = r.optimalMoves ?? -1;
    if (score >= curScore) {
      cur = cand;
      curScore = score;
    }
  }
  if (curScore >= 3) {
    const layout = normalize(cur);
    parseLayout(layout);
    const list = best.get(curScore) ?? [];
    if (!list.includes(layout)) list.push(layout);
    best.set(curScore, list);
  }
}

for (const [moves, layouts] of [...best.entries()].sort((a, b) => a[0] - b[0])) {
  console.log(`\n# optimal ${moves} (${layouts.length})`);
  for (const l of layouts.slice(0, 6)) console.log(l);
}
