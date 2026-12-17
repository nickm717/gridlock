"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { EXIT_ROW, SIZE, slideRange } from "@/game/board";
import type { Vehicle } from "@/game/types";
import { VehicleArt } from "./VehicleArt";

interface Drag {
  id: string;
  pointerId: number;
  start: number;
  cell: number;
  min: number;
  max: number;
  moved: boolean;
  hitWall: boolean;
}

interface Props {
  vehicles: Vehicle[];
  solved: boolean;
  onSlide: (vehicleId: string, delta: number, source: "pointer" | "keyboard") => boolean;
  onKeyboardSlideEnd: () => void;
  onPick?: () => void;
  onBlocked?: () => void;
}

/** Fraction of a cell the player can push past a blocker (rubber-band feedback). */
const OVERDRAG = 0.12;

export function Board({ vehicles, solved, onSlide, onKeyboardSlideEnd, onPick, onBlocked }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [dragOffset, setDragOffset] = useState<{ id: string; px: number } | null>(null);
  const [bump, setBump] = useState<{ id: string; dir: number; n: number } | null>(null);

  const axis = (v: Vehicle, e: { clientX: number; clientY: number }) => (v.orientation === "h" ? e.clientX : e.clientY);

  function onPointerDown(e: PointerEvent<HTMLButtonElement>, v: Vehicle) {
    if (solved || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    const rect = boardRef.current!.getBoundingClientRect();
    const { min, max } = slideRange(vehicles, v.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: v.id, pointerId: e.pointerId, start: axis(v, e), cell: rect.width / SIZE, min, max, moved: false, hitWall: false };
    setDragOffset({ id: v.id, px: 0 });
    onPick?.();
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>, v: Vehicle) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const raw = axis(v, e) - d.start;
    const lo = d.min * d.cell;
    const hi = d.max * d.cell;
    let px = raw;
    // Clamp to the legal range, with a little resistance beyond it.
    if (raw < lo) px = lo - Math.min((lo - raw) * 0.25, OVERDRAG * d.cell);
    if (raw > hi) px = hi + Math.min((raw - hi) * 0.25, OVERDRAG * d.cell);
    const pushingWall = raw < lo - d.cell * 0.2 || raw > hi + d.cell * 0.2;
    if (pushingWall && !d.hitWall) onBlocked?.();
    d.hitWall = pushingWall;
    if (Math.abs(raw) > 3) d.moved = true;
    setDragOffset({ id: v.id, px });
  }

  function endDrag(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    const px = dragOffset?.id === d.id ? dragOffset.px : 0;
    const cells = Math.max(d.min, Math.min(d.max, Math.round(px / d.cell)));
    // Commit in the same render that re-enables the CSS transition, so the
    // vehicle glides from the release point to its snapped cell.
    setDragOffset(null);
    if (cells !== 0) onSlide(d.id, cells, "pointer");
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, v: Vehicle) {
    const dir =
      v.orientation === "h"
        ? { ArrowLeft: -1, ArrowRight: 1 }[e.key]
        : { ArrowUp: -1, ArrowDown: 1 }[e.key];
    const crossAxis = v.orientation === "h" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    if (dir === undefined) {
      if (crossAxis.includes(e.key)) e.preventDefault();
      return;
    }
    e.preventDefault();
    if (solved) return;
    if (!onSlide(v.id, dir, "keyboard")) {
      setBump({ id: v.id, dir, n: (bump?.n ?? 0) + 1 });
      onBlocked?.();
    }
  }

  const target = vehicles.find((v) => v.isTarget);

  return (
    <div className={`board-wrap ${solved ? "solved" : ""}`}>
      <div
        ref={boardRef}
        className={`board ${solved ? "flash" : ""}`}
        role="group"
        aria-label="Puzzle board. Tab to a vehicle, then use the arrow keys to slide it."
      >
        {Array.from({ length: SIZE * SIZE }, (_, i) => (
          <div
            key={i}
            className="board-cell"
            style={{ left: `${((i % SIZE) * 100) / SIZE}%`, top: `${(Math.floor(i / SIZE) * 100) / SIZE}%` }}
          />
        ))}
        <div className="exit-lane" />
        {solved && <div className="light-trail" />}

        {vehicles.map((v) => {
          const isDragging = dragOffset?.id === v.id;
          const off = isDragging ? dragOffset.px : 0;
          const bumpPx = bump?.id === v.id ? `${bump.dir * 4}px` : "0px";
          const style: CSSProperties & Record<string, string> = {
            width: `${((v.orientation === "h" ? v.length : 1) * 100) / SIZE}%`,
            height: `${((v.orientation === "v" ? v.length : 1) * 100) / SIZE}%`,
            transform:
              v.orientation === "h"
                ? `translate(calc(${v.col} * 100% / ${v.length} + ${off}px), ${v.row * 100}%)`
                : `translate(${v.col * 100}%, calc(${v.row} * 100% / ${v.length} + ${off}px))`,
            "--bump-x": v.orientation === "h" ? bumpPx : "0px",
            "--bump-y": v.orientation === "v" ? bumpPx : "0px",
          };
          const classes = [
            "vehicle",
            v.isTarget && "target",
            isDragging && "dragging",
            solved && v.isTarget && "escaping",
            bump?.id === v.id && "bump",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={v.isTarget ? `${v.id}` : v.id}
              type="button"
              className={classes}
              style={style}
              aria-label={`${v.isTarget ? "Target car" : `Vehicle ${v.id}`}, ${v.orientation === "h" ? "horizontal" : "vertical"}, row ${v.row + 1}, column ${v.col + 1}`}
              onPointerDown={(e) => onPointerDown(e, v)}
              onPointerMove={(e) => onPointerMove(e, v)}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={(e) => onKeyDown(e, v)}
              onBlur={onKeyboardSlideEnd}
              onAnimationEnd={() => bump?.id === v.id && setBump(null)}
            >
              <VehicleArt vehicle={v} />
            </button>
          );
        })}
      </div>

      <div className="exit-gate" aria-hidden="true">
        <span className="exit-chevron" />
        <span className="exit-chevron" />
        <span className="exit-chevron" />
      </div>
      {target && !solved && <span className="sr-only">Exit is on the right wall of row {EXIT_ROW + 1}.</span>}
    </div>
  );
}
