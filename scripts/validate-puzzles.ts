/** Verifies every curated puzzle: valid layout, solvable, stored optimum correct, no duplicates. */
import { parseLayout } from "../src/game/board";
import { ALL_PUZZLES } from "../src/game/puzzles";
import { solve } from "../src/game/solver";

let failures = 0;
const seen = new Set<string>();
for (const pz of ALL_PUZZLES) {
  try {
    const vs = parseLayout(pz.layout);
    const r = solve(pz.layout);
    const ok = r.solvable && r.optimalMoves === pz.optimalMoves && !seen.has(pz.layout);
    seen.add(pz.layout);
    console.log(
      `${ok ? "ok  " : "FAIL"} ${pz.id.padEnd(6)} ${pz.difficulty.padEnd(12)} vehicles=${String(vs.length).padStart(2)} ` +
        `stored=${pz.optimalMoves} solver=${r.optimalMoves} states=${r.statesExplored}`,
    );
    if (!ok) failures++;
  } catch (e) {
    console.log(`FAIL ${pz.id}: ${(e as Error).message}`);
    failures++;
  }
}
console.log(failures ? `\n${failures} puzzle(s) failed` : `\nAll ${ALL_PUZZLES.length} puzzles valid`);
process.exit(failures ? 1 : 0);
