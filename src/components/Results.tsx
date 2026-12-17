"use client";

import { useState } from "react";
import { formatTime, gradeFor, type Grade } from "@/game/rules";
import { msUntilNextDaily } from "@/game/daily";
import { DIFFICULTY_LABEL } from "@/game/puzzles";
import type { Difficulty } from "@/game/types";
import { useNow } from "./useNow";

export interface ResultSummary {
  moves: number;
  timeMs: number;
  optimal: number;
  difficulty: Difficulty;
}

const GRADE_COLOR: Record<Grade, string> = {
  S: "text-acid",
  A: "text-cyan",
  B: "text-ink",
  C: "text-steel",
  D: "text-steel",
};

const GRADE_LINE: Record<Grade, string> = {
  S: "Perfect route. Optimal solve.",
  A: "Sharp driving. Nearly optimal.",
  B: "Solid. A few detours.",
  C: "Through, the long way round.",
  D: "You made it out.",
};

export function ResultCard({
  r,
  heading,
  streak,
  children,
}: {
  r: ResultSummary;
  heading: string;
  streak?: number;
  children?: React.ReactNode;
}) {
  const grade = gradeFor(r.moves, r.optimal);
  const over = r.moves - r.optimal;
  return (
    <section className="panel results-enter p-5" aria-label="Results">
      <div className="flex items-start justify-between">
        <div>
          <div className="label text-acid">Cleared</div>
          <h2 className="mt-1 font-display text-xl">{heading}</h2>
          <p className="mt-1 text-sm text-steel">{GRADE_LINE[grade]}</p>
        </div>
        <div className={`grade-pop font-display text-6xl leading-none ${GRADE_COLOR[grade]}`} aria-label={`Grade ${grade}`}>
          {grade}
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/5 pt-4">
        <Stat label="Moves" value={r.moves} />
        <Stat label="Optimal" value={r.optimal} />
        <Stat label="Time" value={formatTime(r.timeMs)} />
      </dl>
      <p className="mt-3 text-xs text-steel">
        {over <= 0 ? "You matched the optimal solution." : `${over} move${over === 1 ? "" : "s"} above optimal.`}
        {streak ? ` · Streak ${streak}` : ""}
      </p>

      {children && <div className="mt-5 flex flex-col gap-3">{children}</div>}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="hud-num text-2xl">{value}</dd>
    </div>
  );
}

/** Spoiler-free share text: no layout, no vehicle positions, no solution. */
export function shareText(opts: { number: number; r: ResultSummary; streak: number; url: string }) {
  const { r } = opts;
  const grade = gradeFor(r.moves, r.optimal);
  const filled = Math.max(1, Math.round((r.optimal / Math.max(r.moves, 1)) * 8));
  const meter = "▰".repeat(filled) + "▱".repeat(8 - filled);
  return [
    `GRIDLOCK #${opts.number} · ${DIFFICULTY_LABEL[r.difficulty]}`,
    `Grade ${grade} · ${r.moves} moves (opt ${r.optimal}) · ${formatTime(r.timeMs)}`,
    `${meter}${opts.streak > 1 ? ` · ${opts.streak}-day streak` : ""}`,
    opts.url,
  ].join("\n");
}

export function ShareButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  async function share() {
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        try {
          await navigator.share({ text });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
          // Share sheet unavailable (e.g. embedded frame): fall back to clipboard.
        }
      }
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2200);
  }
  return (
    <>
      <button className="btn btn-primary w-full" onClick={share}>
        {status === "copied" ? "Copied to clipboard" : status === "failed" ? "Couldn't share" : "Share result"}
      </button>
      <pre className="whitespace-pre-wrap rounded-lg bg-black/30 p-3 font-sans text-xs leading-relaxed text-steel">{text}</pre>
    </>
  );
}

export function NextDailyCountdown() {
  const now = useNow(1000);
  const ms = msUntilNextDaily(now);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return (
    <div className="flex items-baseline justify-between text-sm">
      <span className="label">Next daily</span>
      <span className="hud-num text-ink">
        {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
      </span>
    </div>
  );
}
