import { applyMove, isLegalMove, isSolved, parseLayout } from "./board";
import { RULES } from "./rules";
import type { Puzzle, Vehicle } from "./types";

export type GameMode = "daily" | "practice";

export interface MoveRecord {
  kind: "slide" | "undo";
  vehicleId: string;
  delta: number;
  /** ms since the session clock started */
  t: number;
}

export interface SessionState {
  puzzle: Puzzle;
  mode: GameMode;
  vehicles: Vehicle[];
  /** Boards before each slide still on the board — the undo stack. */
  undoStack: Vehicle[][];
  /** Every counted move, in order. Undo never removes entries. */
  log: MoveRecord[];
  startedAt: number | null;
  solvedAt: number | null;
  resets: number;
  /** Open keyboard slide: consecutive arrow nudges of one vehicle fold into one move. */
  keyboardSlide: { vehicleId: string; logIndex: number } | null;
}

export type SessionAction =
  | { type: "slide"; vehicleId: string; delta: number; now: number; source: "pointer" | "keyboard" }
  | { type: "endKeyboardSlide" }
  | { type: "undo"; now: number }
  | { type: "reset" };

export function createSession(puzzle: Puzzle, mode: GameMode): SessionState {
  return {
    puzzle,
    mode,
    vehicles: parseLayout(puzzle.layout),
    undoStack: [],
    log: [],
    startedAt: null,
    solvedAt: null,
    resets: 0,
    keyboardSlide: null,
  };
}

export const totalMoves = (s: SessionState) => s.log.length;
export const boardMoves = (s: SessionState) => s.undoStack.length;
export const isComplete = (s: SessionState) => s.solvedAt !== null;
export const elapsedMs = (s: SessionState, now: number) =>
  s.startedAt === null ? 0 : (s.solvedAt ?? now) - s.startedAt;

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  if (state.solvedAt !== null && action.type !== "reset") return state;

  switch (action.type) {
    case "slide": {
      const move = { vehicleId: action.vehicleId, delta: action.delta };
      if (!isLegalMove(state.vehicles, move)) return state;
      const startedAt = state.startedAt ?? action.now;
      const t = action.now - startedAt;
      const vehicles = applyMove(state.vehicles, move);
      const solvedAt = isSolved(vehicles) ? action.now : null;

      const open = state.keyboardSlide;
      const merging =
        action.source === "keyboard" &&
        open?.vehicleId === action.vehicleId &&
        open.logIndex === state.log.length - 1;

      if (merging) {
        const prev = state.log[open.logIndex];
        const delta = prev.delta + action.delta;
        if (delta === 0) {
          // Nudged back to where the slide began: no move happened.
          return {
            ...state,
            vehicles,
            startedAt,
            log: state.log.slice(0, -1),
            undoStack: state.undoStack.slice(0, -1),
            keyboardSlide: null,
          };
        }
        const log = state.log.slice();
        log[open.logIndex] = { ...prev, delta, t };
        return { ...state, vehicles, startedAt, solvedAt, log };
      }

      const log = [...state.log, { kind: "slide" as const, ...move, t }];
      return {
        ...state,
        vehicles,
        startedAt,
        solvedAt,
        log,
        undoStack: [...state.undoStack, state.vehicles],
        keyboardSlide: action.source === "keyboard" ? { vehicleId: action.vehicleId, logIndex: log.length - 1 } : null,
      };
    }

    case "endKeyboardSlide":
      return state.keyboardSlide ? { ...state, keyboardSlide: null } : state;

    case "undo": {
      if (state.undoStack.length === 0) return state;
      const previous = state.undoStack[state.undoStack.length - 1];
      const last = state.log.findLast((m) => m.kind === "slide");
      const log = RULES.undoCostsMove
        ? [
            ...state.log,
            {
              kind: "undo" as const,
              vehicleId: last?.vehicleId ?? "",
              delta: -(last?.delta ?? 0),
              t: action.now - (state.startedAt ?? action.now),
            },
          ]
        : state.log;
      return { ...state, vehicles: previous, undoStack: state.undoStack.slice(0, -1), log, keyboardSlide: null };
    }

    case "reset": {
      const fresh = createSession(state.puzzle, state.mode);
      const keep = state.mode === "daily" && RULES.dailyResetKeepsMoves && state.solvedAt === null;
      if (!keep) return { ...fresh, resets: state.resets + 1 };
      return { ...fresh, log: state.log, startedAt: state.startedAt, resets: state.resets + 1 };
    }
  }
}
