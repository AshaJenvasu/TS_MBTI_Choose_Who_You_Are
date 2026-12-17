export type RevealPhase = "waiting" | "ready" | "revealing" | "celebrating" | "done";
export type RevealEvent = "cardReady" | "flip" | "timeUp" | "skip";

const TRANSITIONS: Record<RevealPhase, Partial<Record<RevealEvent, RevealPhase>>> = {
  waiting: { cardReady: "ready" },
  ready: { flip: "revealing" },
  revealing: { timeUp: "celebrating", skip: "done" },
  celebrating: { timeUp: "done", skip: "done" },
  done: {},
};

export function nextPhase(phase: RevealPhase, event: RevealEvent): RevealPhase {
  return TRANSITIONS[phase][event] ?? phase;
}

export type MotionMode = "full" | "reduced";

export const REVEAL_TIMING: Record<
  MotionMode,
  { minWaitMs: number; holdMs: number; turnMs: number; burstMs: number; celebrateMs: number }
> = {
  full: { minWaitMs: 1500, holdMs: 600, turnMs: 800, burstMs: 600, celebrateMs: 1500 },
  reduced: { minWaitMs: 600, holdMs: 0, turnMs: 200, burstMs: 0, celebrateMs: 0 },
};

export const IMAGE_WAIT_MS = 3000;
