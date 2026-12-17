"use client";

import { useEffect, useMemo, useState } from "react";
import { dailyFor, type DailyInfo } from "@/game/daily";
import { DIFFICULTY_LABEL, PRACTICE_PUZZLES } from "@/game/puzzles";
import { formatTime, gradeFor } from "@/game/rules";
import { elapsedMs, totalMoves, type SessionState } from "@/game/session";
import {
  computeStreaks,
  loadDailyResults,
  loadPracticeBests,
  loadPrefs,
  saveDailyResult,
  savePracticeBest,
  savePrefs,
  type DailyResult,
  type PracticeBest,
  type Prefs,
} from "@/game/storage";
import type { Puzzle } from "@/game/types";
import { GameScreen } from "./GameScreen";
import { NextDailyCountdown, ResultCard, ShareButton, shareText, type ResultSummary } from "./Results";

type Tab = "daily" | "practice" | "records";

export function GridlockApp() {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<Tab>("daily");
  const [prefs, setPrefs] = useState<Prefs>({ sound: false, tutorialSeen: true });
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  const [results, setResults] = useState<Record<string, DailyResult>>({});
  const [bests, setBests] = useState<Record<string, PracticeBest>>({});
  const [helpOpen, setHelpOpen] = useState(false);

  // Everything here depends on the clock and localStorage: client only.
  useEffect(() => {
    setPrefs(loadPrefs());
    setDaily(dailyFor(Date.now()));
    setResults(loadDailyResults());
    setBests(loadPracticeBests());
    setMounted(true);
  }, []);

  const updatePrefs = (p: Partial<Prefs>) =>
    setPrefs((prev) => {
      const next = { ...prev, ...p };
      savePrefs(next);
      return next;
    });

  const streaks = useMemo(() => (daily ? computeStreaks(results, daily.number) : { current: 0, best: 0 }), [results, daily]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col overflow-x-clip px-4 pb-10 sm:px-6">
      <div className="city-bg" aria-hidden="true" />

      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-3 pb-2 sm:flex-nowrap sm:py-6">
        <h1 className="font-display text-xl tracking-wide sm:text-2xl">
          GRID<span className="text-cyan">LOCK</span>
        </h1>
        <nav className="order-last flex w-full items-center justify-center gap-7 sm:order-none sm:w-auto" aria-label="Main">
          {(["daily", "practice", "records"] as Tab[]).map((t) => (
            <button key={t} className="tab" aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </nav>
        <div className="flex gap-2">
          <button
            className="btn btn-icon"
            onClick={() => updatePrefs({ sound: !prefs.sound })}
            aria-pressed={prefs.sound}
            aria-label={prefs.sound ? "Mute sound" : "Turn sound on"}
            title={prefs.sound ? "Sound on" : "Sound off"}
          >
            <SoundIcon on={prefs.sound} />
          </button>
          <button className="btn btn-icon" onClick={() => setHelpOpen(true)} aria-label="How to play">
            ?
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center pt-2 sm:pt-6">
        {!mounted || !daily ? null : tab === "daily" ? (
          <DailyView
            daily={daily}
            existing={results[daily.number]}
            streak={streaks.current}
            prefs={prefs}
            onTutorialDone={() => updatePrefs({ tutorialSeen: true })}
            onSaved={() => setResults(loadDailyResults())}
            goPractice={() => setTab("practice")}
          />
        ) : tab === "practice" ? (
          <PracticeView
            bests={bests}
            prefs={prefs}
            onTutorialDone={() => updatePrefs({ tutorialSeen: true })}
            onSaved={() => setBests(loadPracticeBests())}
          />
        ) : (
          <RecordsView results={results} bests={bests} streaks={streaks} />
        )}
      </main>

      <footer className="mt-10 text-center text-[0.7rem] text-steel/70">
        Prototype · results are stored on this device only · no global leaderboard yet
      </footer>

      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Daily */

function summary(s: SessionState): ResultSummary {
  return {
    moves: totalMoves(s),
    timeMs: elapsedMs(s, s.solvedAt ?? Date.now()),
    optimal: s.puzzle.optimalMoves,
    difficulty: s.puzzle.difficulty,
  };
}

function siteUrl() {
  return typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname}`;
}

function DailyView(props: {
  daily: DailyInfo;
  existing?: DailyResult;
  streak: number;
  prefs: Prefs;
  onTutorialDone: () => void;
  onSaved: () => void;
  goPractice: () => void;
}) {
  const { daily, existing } = props;
  // "play" = the ranked attempt; "stored" = today's saved result; "replay" = unranked replay.
  const [phase, setPhase] = useState<"play" | "stored" | "replay">(existing ? "stored" : "play");
  const [replayN, setReplayN] = useState(0);
  const startReplay = () => {
    setReplayN((n) => n + 1);
    setPhase("replay");
  };
  const dateLabel = new Date(daily.date + "T00:00:00Z").toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const subtitle = `${dateLabel} · ${DIFFICULTY_LABEL[daily.puzzle.difficulty]}`;

  const dailyResultCard = (r: ResultSummary, streak: number) => (
    <ResultCard r={r} heading={`Daily #${daily.number}`} streak={streak}>
      <ShareButton text={shareText({ number: daily.number, r, streak, url: siteUrl() })} />
      <NextDailyCountdown />
      <div className="grid grid-cols-2 gap-3">
        <button className="btn" onClick={startReplay}>
          Replay
        </button>
        <button className="btn" onClick={props.goPractice}>
          Practice
        </button>
      </div>
      <p className="text-[0.7rem] text-steel">Replays don&apos;t change today&apos;s result.</p>
    </ResultCard>
  );

  if (phase === "stored" && existing) {
    return (
      <div className="flex w-full max-w-sm flex-col gap-4">
        <div>
          <div className="font-display text-2xl">Daily #{daily.number}</div>
          <div className="mt-1 text-sm text-steel">{subtitle}</div>
        </div>
        {dailyResultCard(
          { moves: existing.moves, timeMs: existing.timeMs, optimal: existing.optimal, difficulty: daily.puzzle.difficulty },
          props.streak,
        )}
      </div>
    );
  }

  if (phase === "replay") {
    return (
      <GameScreen
        key={`replay-${daily.number}-${replayN}`}
        puzzle={daily.puzzle}
        mode="practice"
        title={`Daily #${daily.number}`}
        subtitle={`${subtitle} · replay (unranked)`}
        soundOn={props.prefs.sound}
        showTutorial={false}
        onTutorialDone={props.onTutorialDone}
        onComplete={() => {}}
        renderResults={(s) => (
          <ResultCard r={summary(s)} heading={`Daily #${daily.number} · replay`}>
            <button className="btn" onClick={() => setPhase("stored")}>
              Back to today&apos;s result
            </button>
          </ResultCard>
        )}
      />
    );
  }

  return (
    <GameScreen
      key={`daily-${daily.number}`}
      puzzle={daily.puzzle}
      mode="daily"
      title={`Daily #${daily.number}`}
      subtitle={subtitle}
      soundOn={props.prefs.sound}
      showTutorial={!props.prefs.tutorialSeen}
      onTutorialDone={props.onTutorialDone}
      onComplete={(s) => {
        const r = summary(s);
        saveDailyResult({
          number: daily.number,
          date: daily.date,
          puzzleId: daily.puzzle.id,
          moves: r.moves,
          timeMs: r.timeMs,
          optimal: r.optimal,
          grade: gradeFor(r.moves, r.optimal),
          log: s.log,
        });
        props.onSaved();
      }}
      renderResults={(s) => dailyResultCard(summary(s), props.streak)}
    />
  );
}

/* --------------------------------------------------------------- Practice */

function PracticeView(props: {
  bests: Record<string, PracticeBest>;
  prefs: Prefs;
  onTutorialDone: () => void;
  onSaved: () => void;
}) {
  const [active, setActive] = useState<Puzzle | null>(null);
  const [attempt, setAttempt] = useState(0);

  if (active) {
    const idx = PRACTICE_PUZZLES.indexOf(active);
    const next = PRACTICE_PUZZLES[idx + 1];
    return (
      <div className="flex w-full flex-col items-center">
        <div className="mb-4 w-[var(--board)] lg:w-auto lg:self-stretch lg:px-[max(0px,calc(50%-26rem))]">
          <button className="text-sm text-steel hover:text-ink" onClick={() => setActive(null)}>
            ← All practice puzzles
          </button>
        </div>
        <GameScreen
          key={`${active.id}-${attempt}`}
          puzzle={active}
          mode="practice"
          title={`Practice ${idx + 1}`}
          subtitle={DIFFICULTY_LABEL[active.difficulty]}
          soundOn={props.prefs.sound}
          showTutorial={!props.prefs.tutorialSeen}
          onTutorialDone={props.onTutorialDone}
          onComplete={(s) => {
            const r = summary(s);
            savePracticeBest(active.id, { moves: r.moves, timeMs: r.timeMs });
            props.onSaved();
          }}
          renderResults={(s, restart) => (
            <ResultCard r={summary(s)} heading={`Practice ${idx + 1}`}>
              {next && (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setActive(next);
                    setAttempt((n) => n + 1);
                  }}
                >
                  Next puzzle
                </button>
              )}
              <div className="grid grid-cols-2 gap-3">
                <button className="btn" onClick={restart}>
                  Retry
                </button>
                <button className="btn" onClick={() => setActive(null)}>
                  All puzzles
                </button>
              </div>
            </ResultCard>
          )}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl">
      <h2 className="font-display text-2xl">Practice</h2>
      <p className="mt-1 text-sm text-steel">Unlimited and unranked. Every puzzle here is solver-verified.</p>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {PRACTICE_PUZZLES.map((pz, i) => {
          const best = props.bests[pz.id];
          return (
            <li key={pz.id}>
              <button
                className="panel flex w-full flex-col items-start gap-2 p-4 text-left transition hover:ring-1 hover:ring-cyan/40 focus-visible:outline-2 focus-visible:outline-cyan"
                onClick={() => setActive(pz)}
              >
                <span className="font-display text-2xl leading-none">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-xs text-steel">{DIFFICULTY_LABEL[pz.difficulty]}</span>
                <span className="text-xs">
                  {best ? (
                    <>
                      <span className={best.moves <= pz.optimalMoves ? "text-acid" : "text-cyan"}>
                        {gradeFor(best.moves, pz.optimalMoves)} · {best.moves} moves
                      </span>
                    </>
                  ) : (
                    <span className="text-steel/70">Not cleared</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- Records */

function RecordsView(props: {
  results: Record<string, DailyResult>;
  bests: Record<string, PracticeBest>;
  streaks: { current: number; best: number };
}) {
  const list = Object.values(props.results).sort((a, b) => b.number - a.number);
  const avgOver = list.length ? list.reduce((s, r) => s + (r.moves - r.optimal), 0) / list.length : null;
  const perfect = list.filter((r) => r.moves <= r.optimal).length;
  return (
    <div className="w-full max-w-xl">
      <h2 className="font-display text-2xl">Records</h2>
      <p className="mt-1 text-sm text-steel">Stored on this device only.</p>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Streak", props.streaks.current],
          ["Best streak", props.streaks.best],
          ["Dailies", list.length],
          ["Optimal solves", perfect],
        ].map(([k, v]) => (
          <div key={k} className="panel p-4">
            <dt className="label">{k}</dt>
            <dd className="hud-num mt-1 text-3xl">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-steel">
        {avgOver === null ? "Finish a daily to start your record." : `Average ${avgOver.toFixed(1)} moves above optimal.`}{" "}
        Practice cleared: {Object.keys(props.bests).length}/{PRACTICE_PUZZLES.length}.
      </p>

      {list.length > 0 && (
        <table className="mt-6 w-full text-left text-sm">
          <thead>
            <tr className="label">
              <th className="py-2 font-semibold">#</th>
              <th className="font-semibold">Date</th>
              <th className="font-semibold">Grade</th>
              <th className="text-right font-semibold">Moves</th>
              <th className="text-right font-semibold">Time</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.number} className="border-t border-white/5">
                <td className="py-2 font-display">{r.number}</td>
                <td className="text-steel">{r.date}</td>
                <td className={r.grade === "S" ? "text-acid" : "text-cyan"}>{r.grade}</td>
                <td className="hud-num text-right">
                  {r.moves} <span className="text-steel">/ {r.optimal}</span>
                </td>
                <td className="hud-num text-right">{formatTime(r.timeMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="panel mt-8 p-4 text-sm text-steel">
        <div className="label mb-1">Daily leaderboard</div>
        Not available in this prototype. Global rankings need a backend that validates each result.
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- Help */

function HelpDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        className="panel results-enter w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="help-title" className="font-display text-xl">
          How to play
        </h2>
        <ul className="mt-4 flex flex-col gap-3 text-sm leading-relaxed">
          <li>Slide vehicles along their lane: horizontal cars move left and right, vertical cars move up and down.</li>
          <li>
            Clear a path and drive the <b className="text-magenta">magenta car</b> out through the exit on the right.
          </li>
          <li>One slide is one move, however far it goes. Fewer moves is better; time breaks ties.</li>
          <li>Undo puts the board back, but the move still counts, and so does the undo.</li>
          <li className="text-steel">Keyboard: Tab to a vehicle, arrow keys to slide, U to undo.</li>
        </ul>
        <button className="btn btn-primary mt-6 w-full" onClick={onClose} autoFocus>
          Got it
        </button>
      </div>
    </div>
  );
}

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path d="M2 7h3l4-3v10l-4-3H2z" fill="currentColor" />
      {on ? (
        <path d="M12 6.5a3.5 3.5 0 0 1 0 5M14 4.5a6 6 0 0 1 0 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
      ) : (
        <path d="m12 7 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.6" />
      )}
    </svg>
  );
}
