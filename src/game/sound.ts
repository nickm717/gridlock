/** Tiny synthesized UI sounds (no audio assets). Muted unless the player enables sound. */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, duration: number, opts: { type?: OscillatorType; gain?: number; delay?: number; to?: number } = {}) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + (opts.delay ?? 0);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = opts.type ?? "triangle";
  osc.frequency.setValueAtTime(freq, t0);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + duration);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.05, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const sounds = {
  pick: () => tone(420, 0.05, { gain: 0.025 }),
  snap: () => tone(220, 0.07, { type: "square", gain: 0.02, to: 160 }),
  blocked: () => tone(110, 0.09, { type: "sawtooth", gain: 0.015 }),
  undo: () => tone(300, 0.08, { gain: 0.025, to: 200 }),
  escape: () => {
    tone(330, 0.5, { type: "sawtooth", gain: 0.03, to: 1320 });
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { delay: 0.35 + i * 0.08, gain: 0.035 }));
  },
};
