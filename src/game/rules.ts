/**
 * Scoring rules. These are product decisions still open for playtesting
 * (handoff §14), so they live in one place instead of being hard-coded.
 */
export const RULES = {
  /**
   * Undo restores the previous board but never erases a counted move.
   * When true the undo itself also counts as a move, which makes "undo"
   * cost exactly the same as sliding the vehicle back by hand.
   */
  undoCostsMove: true,
  /**
   * Daily only: Reset restores the starting board but keeps the move count
   * and clock running, so reset cannot be used to wipe out exploration.
   * Practice resets are always full resets.
   */
  dailyResetKeepsMoves: true,
} as const;

export type Grade = "S" | "A" | "B" | "C" | "D";

/** Provisional thresholds from handoff §5. */
export function gradeFor(moves: number, optimal: number): Grade {
  const over = moves - optimal;
  if (over <= 0) return "S";
  if (over <= 2) return "A";
  if (over <= 5) return "B";
  if (over <= 9) return "C";
  return "D";
}

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
