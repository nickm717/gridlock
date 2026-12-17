import type { Vehicle } from "@/game/types";

/**
 * Top-down vehicle illustrations, drawn facing right in a horizontal
 * viewBox (100 units per cell) and rotated for vertical vehicles.
 * Pixel-art influence comes from hard-edged light bars and stepped panels.
 */

/** Muted body colours for ordinary traffic; the target is always magenta. */
const PALETTE = [
  { body: "#3d6f93", dark: "#294b66", trim: "#9fd8ef" },
  { body: "#2f8578", dark: "#1f5a52", trim: "#9be8d8" },
  { body: "#a5803a", dark: "#6f5626", trim: "#f2d38f" },
  { body: "#6f57a3", dark: "#4a3a70", trim: "#cbb8f5" },
  { body: "#9a4f52", dark: "#683537", trim: "#f0b2b2" },
  { body: "#4b78a8", dark: "#325275", trim: "#b5d3f3" },
  { body: "#71843f", dark: "#4c5a2a", trim: "#d1e59a" },
  { body: "#5f6b80", dark: "#3f4757", trim: "#c8d2e2" },
];

const TARGET = { body: "#e94dbb", dark: "#9c2c7a", trim: "#ffd1f1" };

export function vehicleColors(v: Vehicle) {
  if (v.isTarget) return TARGET;
  const i = v.id.charCodeAt(0) - 65;
  return PALETTE[((i % PALETTE.length) + PALETTE.length) % PALETTE.length];
}

export function VehicleArt({ vehicle }: { vehicle: Vehicle }) {
  const L = vehicle.length * 100;
  const c = vehicleColors(vehicle);
  const vertical = vehicle.orientation === "v";
  const uid = `v-${vehicle.id}`;

  const body =
    vehicle.length === 2 ? <Car L={L} c={c} uid={uid} target={vehicle.isTarget} /> : <Truck L={L} c={c} uid={uid} />;

  return (
    <svg
      className="art"
      viewBox={vertical ? `0 0 100 ${L}` : `0 0 ${L} 100`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.body} />
          <stop offset="1" stopColor={c.dark} />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a2233" />
          <stop offset="1" stopColor="#0b0f18" />
        </linearGradient>
      </defs>
      {/* vertical vehicles: rotate the horizontal drawing to face down */}
      <g transform={vertical ? `translate(100 0) rotate(90)` : undefined}>{body}</g>
    </svg>
  );
}

type Colors = (typeof PALETTE)[number];

function Car({ L, c, uid, target }: { L: number; c: Colors; uid: string; target: boolean }) {
  return (
    <>
      {/* underglow */}
      <rect x="10" y="14" width={L - 20} height="72" rx="22" fill={target ? "#e94dbb" : c.trim} opacity="0.12" />
      {/* body */}
      <rect x="6" y="10" width={L - 12} height="80" rx="20" fill={`url(#${uid}-g)`} />
      <rect x="6" y="10" width={L - 12} height="80" rx="20" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="2" />
      {/* side panel highlight */}
      <rect x="22" y="14" width={L - 48} height="5" rx="2" fill="#fff" opacity="0.16" />
      {/* cabin */}
      <rect x="62" y="22" width="78" height="56" rx="12" fill={`url(#${uid}-glass)`} />
      {/* windscreen + rear screen glint */}
      <path d="M126 26 L136 30 L136 70 L126 74 Z" fill={c.trim} opacity="0.35" />
      <rect x="66" y="27" width="8" height="46" rx="3" fill={c.trim} opacity="0.18" />
      {/* roof stripe */}
      <rect x="82" y="46" width="40" height="8" fill={target ? "#ffd1f1" : c.body} opacity={target ? 0.85 : 0.7} />
      {/* headlight bar (front, right) */}
      <rect x={L - 16} y="20" width="6" height="22" rx="2" fill="#e8fbff" />
      <rect x={L - 16} y="58" width="6" height="22" rx="2" fill="#e8fbff" />
      {/* tail lights */}
      <rect x="10" y="22" width="5" height="16" fill="#ff4d6d" opacity="0.85" />
      <rect x="10" y="62" width="5" height="16" fill="#ff4d6d" opacity="0.85" />
      {/* hood vents */}
      <rect x="150" y="36" width="20" height="4" fill="#000" opacity="0.25" />
      <rect x="150" y="48" width="20" height="4" fill="#000" opacity="0.25" />
      <rect x="150" y="60" width="20" height="4" fill="#000" opacity="0.25" />
    </>
  );
}

function Truck({ L, c, uid }: { L: number; c: Colors; uid: string }) {
  return (
    <>
      <rect x="10" y="12" width={L - 20} height="76" rx="12" fill={c.trim} opacity="0.1" />
      {/* cargo pod */}
      <rect x="6" y="8" width="196" height="84" rx="10" fill={`url(#${uid}-g)`} />
      <rect x="6" y="8" width="196" height="84" rx="10" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="2" />
      {[30, 58, 86, 114, 142, 170].map((x) => (
        <rect key={x} x={x} y="16" width="4" height="68" fill="#000" opacity="0.18" />
      ))}
      <rect x="16" y="13" width="176" height="4" fill="#fff" opacity="0.14" />
      {/* hazard stripe at rear */}
      <rect x="10" y="14" width="6" height="72" fill={c.trim} opacity="0.6" />
      {/* coupling */}
      <rect x="200" y="40" width="14" height="20" fill="#0b0f18" />
      {/* cab */}
      <rect x="210" y="12" width={L - 216} height="76" rx="16" fill={`url(#${uid}-g)`} />
      <rect x="210" y="12" width={L - 216} height="76" rx="16" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="2" />
      <rect x="224" y="20" width="44" height="60" rx="9" fill={`url(#${uid}-glass)`} />
      <path d="M256 24 L266 28 L266 72 L256 76 Z" fill={c.trim} opacity="0.35" />
      {/* light bar */}
      <rect x={L - 15} y="18" width="6" height="64" rx="2" fill="#e8fbff" />
      <rect x={L - 15} y="44" width="6" height="12" fill={c.trim} />
    </>
  );
}
