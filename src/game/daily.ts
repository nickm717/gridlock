import { DAILY_POOL } from "./puzzles";
import type { Difficulty, Puzzle } from "./types";

/** Day #1. A Monday, so week cycles line up with the difficulty schedule. */
export const DAILY_EPOCH_UTC = Date.UTC(2026, 11, 14);
const DAY_MS = 86_400_000;

/** Weekly progression, indexed by UTC weekday (0 = Sunday). Handoff §4. */
export const WEEKDAY_DIFFICULTY: Record<number, Difficulty> = {
  0: "expert",
  1: "easy",
  2: "easy-medium",
  3: "medium",
  4: "medium-hard",
  5: "hard",
  6: "hard",
};

export interface DailyInfo {
  /** 1-based global puzzle number, one per UTC date. */
  number: number;
  /** YYYY-MM-DD (UTC) */
  date: string;
  puzzle: Puzzle;
}

export function dayIndex(now: number): number {
  return Math.floor((now - DAILY_EPOCH_UTC) / DAY_MS);
}

/**
 * Deterministic daily puzzle for a UTC date. Each difficulty pool is walked
 * in order, so a puzzle only repeats after its whole tier has been used.
 * (Prototype: the pools are small, so repeats come within weeks.)
 */
export function dailyFor(now: number): DailyInfo {
  const idx = Math.max(0, dayIndex(now));
  const weekdayOf = (i: number) => new Date(DAILY_EPOCH_UTC + i * DAY_MS).getUTCDay();
  const tier = WEEKDAY_DIFFICULTY[weekdayOf(idx)];

  const perWeek = Object.values(WEEKDAY_DIFFICULTY).filter((d) => d === tier).length;
  let occurrence = Math.floor(idx / 7) * perWeek;
  for (let i = idx - (idx % 7); i < idx; i++) if (WEEKDAY_DIFFICULTY[weekdayOf(i)] === tier) occurrence++;

  const pool = DAILY_POOL.filter((p) => p.difficulty === tier);
  return {
    number: idx + 1,
    date: new Date(DAILY_EPOCH_UTC + idx * DAY_MS).toISOString().slice(0, 10),
    puzzle: pool[occurrence % pool.length],
  };
}

export function msUntilNextDaily(now: number): number {
  const next = DAILY_EPOCH_UTC + (dayIndex(now) + 1) * DAY_MS;
  return next - now;
}
