# GRIDLOCK

*Clear the grid. Find your exit. Beat the city.*

A browser-based daily sliding-vehicle puzzle. Slide vehicles along their lanes on a 6×6 board until the magenta target car can leave through the exit in the right wall. Everyone gets the same daily puzzle. One slide counts as one move, however far it goes.

This is the **Phase 1 prototype** from the product handoff, plus the Phase 2 groundwork the handoff asks for: a solver/validator, a curated library, the daily schedule, practice mode and local stats.

## Run it

Requires Node 20+.

```bash
npm install
npm run dev            # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build and server |
| `npm test` | Unit tests: rules, solver, session/undo, daily schedule, every curated puzzle |
| `npm run typecheck` | TypeScript check |
| `npm run validate-puzzles` | Re-solves every curated puzzle and checks its stored optimal move count |
| `npm run generate-puzzles -- <seed> <count> <climbSteps>` | Editorial tool: generates candidate puzzles grouped by optimal move count |

To test on a phone, run `npm run dev -- -H 0.0.0.0` and open `http://<your-computer's-LAN-IP>:3000`.

## Project structure

```
src/
  game/                 framework-free game logic (pure TypeScript, unit-tested)
    types.ts            Vehicle, Puzzle, Move
    board.ts            layout parsing/validation, collision, slide ranges, win check
    solver.ts           BFS solver: optimal move count under "one slide = one move"
    session.ts          game session reducer: move log, undo, reset, completion
    rules.ts            scoring rules and grade thresholds (open decisions live here)
    puzzles.ts          curated, solver-verified library (daily pool + practice set)
    daily.ts            UTC daily schedule, puzzle numbering, weekly difficulty
    storage.ts          localStorage: prefs, daily results, practice bests, streaks
    sound.ts            synthesized UI sounds (Web Audio, no assets)
  components/
    GridlockApp.tsx     shell: Daily / Practice / Records, sound and help
    GameScreen.tsx      HUD, board, undo/reset, tutorial hint, completion flow
    Board.tsx           pointer drag + snapping, keyboard control, exit and escape animation
    VehicleArt.tsx      custom top-down SVG vehicles (cars and trucks)
    Results.tsx         result card, grade, spoiler-free share text, next-daily countdown
  app/                  Next.js app router entry, global styles
scripts/                puzzle generator and validator
tests/                  Vitest suites
```

Puzzle layouts are 36-character strings, read row by row. `.` is an empty cell, `X` is the target car (horizontal, on row 3) and every other letter is one vehicle; its orientation is inferred from its cells.

## Implemented

- Responsive, mobile-first layout. On desktop the HUD and controls move into a side column.
- 6×6 board with 2-cell cars and 3-cell trucks. Each vehicle is locked to its axis.
- Touch and mouse dragging with live collision clamping, rubber-band resistance at blockers, and snapping to the nearest legal cell.
- Keyboard play: Tab to a vehicle and slide it with the arrow keys. Consecutive nudges of the same vehicle count as one slide. U or Ctrl/⌘+Z undoes.
- Move counter, and a timer that starts on the first move.
- Undo restores the board but never removes a counted move. The undo itself also counts as a move, so undoing costs the same as sliding back by hand. The HUD shows both the total moves and the moves currently on the board.
- Reset: in practice, a full restart. In the daily, it restores the board but keeps the move count and clock, so Reset can't be used to erase exploration.
- An exit gate in the right wall, an escape animation with a light trail, and a success flash on completion.
- Results: moves, time, optimal, moves above optimal, grade (S–D), streak, a spoiler-free share text (native share on touch devices, clipboard elsewhere) and a countdown to the next daily.
- A daily puzzle per UTC date, numbered from #1 on 14 Dec 2026, following the weekly difficulty progression (Mon easy → Fri/Sat hard → Sun expert). The first completion is stored together with its full move log.
- Practice: 12 solver-verified puzzles, kept separate from the daily pool so practice never spoils a daily. Your best result on each is stored.
- Records: current and best streak, dailies played, optimal solves, average moves above optimal, and history.
- A first-time hint and a How to play dialog. Sound is off by default.
- Solver and validator. All 29 curated puzzles are re-verified by the tests.

## Known limitations

- **No backend, no leaderboard.** Everything is stored in `localStorage` on the device. Nothing is validated server-side, and there is no percentile. The footer and the Records screen say so.
- **A daily attempt in progress is not saved.** Reloading the page mid-puzzle starts a fresh attempt. Only completed results are stored. This needs to change before any competitive launch.
- **The puzzle library is small:** 17 daily and 12 practice puzzles. Each difficulty tier repeats after 2–4 weeks.
- **Difficulty is set from the optimal move count only.** It has not been calibrated against real play.
- The share link opens the home page, which always shows today's puzzle. There's no archive yet.
- Not yet tested on physical iOS or Android devices. Testing so far used emulated iPhone 13 and desktop Chromium via Playwright.

## Open decisions

These are kept configurable in `src/game/rules.ts` and `src/game/daily.ts`:

- **Does undo itself count as a move?** `RULES.undoCostsMove`, currently `true`.
- **Does a daily reset keep the move count?** `RULES.dailyResetKeepsMoves`, currently `true`.
- **Grade thresholds.** Uses the handoff's provisional values.
- **When to reveal the optimal move count.** Currently shown only after completion.
- **Weekly difficulty map and epoch date.** In `daily.ts`.
- **Identity model, leaderboard eligibility and result submission.** Phase 3. Each stored daily result keeps its full move log, so a backend can replay it with `applyMove` and reject impossible or manipulated results.
