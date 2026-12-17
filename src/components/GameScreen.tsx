"use client";

import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { formatTime } from "@/game/rules";
import {
  boardMoves,
  createSession,
  elapsedMs,
  isComplete,
  sessionReducer,
  totalMoves,
  type GameMode,
  type SessionState,
} from "@/game/session";
import { isLegalMove } from "@/game/board";
import { sounds } from "@/game/sound";
import type { Puzzle } from "@/game/types";
import { Board } from "./Board";
import { useNow } from "./useNow";

interface Props {
  puzzle: Puzzle;
  mode: GameMode;
  /** Small heading above the HUD, e.g. "Daily #4". */
  title: ReactNode;
  subtitle?: ReactNode;
  soundOn: boolean;
  showTutorial: boolean;
  onTutorialDone: () => void;
  onComplete: (s: SessionState) => void;
  /** Rendered in place of the controls once the escape animation finishes. */
  renderResults: (s: SessionState, restart: () => void) => ReactNode;
}

export function GameScreen(props: Props) {
  const { puzzle, mode, soundOn } = props;
  const [state, dispatch] = useReducer(sessionReducer, undefined, () => createSession(puzzle, mode));
  const [showResults, setShowResults] = useState(false);
  const reported = useRef(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const complete = isComplete(state);
  const now = useNow(state.startedAt !== null && !complete ? 250 : null);
  const sfx = (fn: () => void) => soundOn && fn();

  // Completion: report once, then reveal results after the escape plays.
  useEffect(() => {
    if (!complete) return;
    if (!reported.current) {
      reported.current = true;
      props.onComplete(state);
      sfx(sounds.escape);
    }
    const t = setTimeout(() => setShowResults(true), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);

  // On phones the results sit below the board: bring them into view once.
  useEffect(() => {
    if (showResults) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [showResults]);

  // Keyboard shortcuts: U / Ctrl+Z undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if ((e.key === "z" && (e.metaKey || e.ctrlKey)) || e.key === "u") {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function slide(vehicleId: string, delta: number, source: "pointer" | "keyboard") {
    if (!isLegalMove(state.vehicles, { vehicleId, delta })) return false;
    dispatch({ type: "slide", vehicleId, delta, now: Date.now(), source });
    sfx(sounds.snap);
    if (props.showTutorial) props.onTutorialDone();
    return true;
  }

  function undo() {
    if (boardMoves(state) === 0 || complete) return;
    dispatch({ type: "undo", now: Date.now() });
    sfx(sounds.undo);
  }

  function restart() {
    reported.current = false;
    setShowResults(false);
    dispatch({ type: "reset" });
  }

  const moves = totalMoves(state);
  const onBoard = boardMoves(state);
  const time = elapsedMs(state, now);
  const dailyCarry = mode === "daily" && state.resets > 0 && !complete;

  return (
    <div className="flex w-full flex-col items-center gap-5 lg:flex-row lg:items-start lg:justify-center lg:gap-12">
      {/* Board column */}
      <div className="flex flex-col items-center">
        {/* Mobile HUD (above board) */}
        <div className="mb-4 flex w-[var(--board)] items-end justify-between lg:hidden">
          <Heading title={props.title} subtitle={props.subtitle} />
          <Stats moves={moves} onBoard={onBoard} time={time} compact />
        </div>

        <Board
          vehicles={state.vehicles}
          solved={complete}
          onSlide={slide}
          onKeyboardSlideEnd={() => dispatch({ type: "endKeyboardSlide" })}
          onPick={() => sfx(sounds.pick)}
          onBlocked={() => sfx(sounds.blocked)}
        />

        <div className="mt-4 min-h-[44px] w-[var(--board)] lg:hidden">
          {props.showTutorial && !complete ? <TutorialHint /> : null}
        </div>
      </div>

      {/* Side column: HUD on desktop, controls + results everywhere */}
      <div className="flex w-[var(--board)] flex-col gap-5 lg:w-80 lg:pt-1">
        <div className="hidden flex-col gap-6 lg:flex">
          <Heading title={props.title} subtitle={props.subtitle} />
          <Stats moves={moves} onBoard={onBoard} time={time} />
          {props.showTutorial && !complete ? <TutorialHint /> : null}
        </div>

        {showResults ? (
          <div ref={resultsRef}>
            {props.renderResults(state, restart)}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <button className="btn" onClick={undo} disabled={onBoard === 0 || complete}>
                <UndoIcon /> Undo
              </button>
              <button className="btn" onClick={restart} disabled={complete || (moves === 0 && onBoard === 0)}>
                <ResetIcon /> Reset
              </button>
            </div>
            <p className="text-xs leading-relaxed text-steel">
              {mode === "daily"
                ? "Every slide counts, and so does each undo. Reset puts the cars back but keeps your move count and clock."
                : "Practice puzzles don't affect your daily results. Undo still counts as a move."}
              {dailyCarry && <span className="text-ink"> Moves carried over from {state.resets} reset{state.resets > 1 ? "s" : ""}.</span>}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Heading({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return (
    <div>
      <div className="font-display text-lg leading-none text-ink lg:text-2xl">{title}</div>
      {subtitle && <div className="mt-1.5 text-xs text-steel lg:text-sm">{subtitle}</div>}
    </div>
  );
}

function Stats({ moves, onBoard, time, compact }: { moves: number; onBoard: number; time: number; compact?: boolean }) {
  return (
    <div className={`flex ${compact ? "gap-5 text-right" : "gap-10"}`}>
      <div>
        <div className="label">Moves</div>
        <div className={`hud-num ${compact ? "text-2xl" : "text-5xl"} leading-tight text-cyan`} aria-live="polite">
          {moves}
        </div>
        {moves !== onBoard && <div className="text-[0.68rem] text-steel">{onBoard} on board</div>}
      </div>
      <div>
        <div className="label">Time</div>
        <div className={`hud-num ${compact ? "text-2xl" : "text-5xl"} leading-tight`}>{formatTime(time)}</div>
      </div>
    </div>
  );
}

function TutorialHint() {
  return (
    <div className="hint-pulse flex items-center gap-3 rounded-xl bg-magenta/10 px-3.5 py-2.5 text-[0.8rem] leading-snug ring-1 ring-magenta/30 lg:px-4 lg:py-3 lg:text-sm">
      <span className="font-display text-magenta">▸</span>
      <span>
        Drag vehicles along their lanes to clear a path. Get the <b className="text-magenta">magenta car</b> out
        through the exit on the right.
      </span>
    </div>
  );
}

const UndoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M5 3 1 7l4 4M1.5 7H10a4 4 0 0 1 0 8H7" fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);
const ResetIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M13.5 8A5.5 5.5 0 1 1 11 3.4M11 1v3h3" fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);
