/**
 * Local-only persistence (prototype). Nothing here is sent to a server, and
 * nothing here is trusted for competition — a backend must validate results.
 */
import type { Grade } from "./rules";
import type { MoveRecord } from "./session";

export interface DailyResult {
  number: number;
  date: string;
  puzzleId: string;
  moves: number;
  timeMs: number;
  optimal: number;
  grade: Grade;
  /** Full move log, kept so a future backend can replay/validate it. */
  log: MoveRecord[];
}

export interface PracticeBest {
  moves: number;
  timeMs: number;
}

export interface Prefs {
  sound: boolean;
  tutorialSeen: boolean;
}

const KEY = {
  prefs: "gridlock:prefs:v1",
  daily: "gridlock:daily:v1",
  practice: "gridlock:practice:v1",
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or disabled — play continues without persistence */
  }
}

export const loadPrefs = () => read<Prefs>(KEY.prefs, { sound: false, tutorialSeen: false });
export const savePrefs = (p: Prefs) => write(KEY.prefs, p);

export const loadDailyResults = () => read<Record<string, DailyResult>>(KEY.daily, {});
export function saveDailyResult(r: DailyResult) {
  const all = loadDailyResults();
  if (all[r.number]) return; // first completion is the one that counts
  write(KEY.daily, { ...all, [r.number]: r });
}

export const loadPracticeBests = () => read<Record<string, PracticeBest>>(KEY.practice, {});
export function savePracticeBest(id: string, best: PracticeBest) {
  const all = loadPracticeBests();
  const prev = all[id];
  if (prev && (prev.moves < best.moves || (prev.moves === best.moves && prev.timeMs <= best.timeMs))) return;
  write(KEY.practice, { ...all, [id]: best });
}

/** Consecutive completed dailies ending today (or yesterday, if today isn't done yet). */
export function computeStreaks(results: Record<string, DailyResult>, todayNumber: number) {
  const done = new Set(Object.keys(results).map(Number));
  let current = 0;
  let n = done.has(todayNumber) ? todayNumber : todayNumber - 1;
  while (done.has(n)) {
    current++;
    n--;
  }
  let best = 0;
  let run = 0;
  for (const k of [...done].sort((a, b) => a - b)) {
    run = done.has(k - 1) ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return { current, best };
}
