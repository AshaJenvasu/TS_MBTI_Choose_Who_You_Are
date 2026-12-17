import { useCallback, useEffect, useReducer, useState } from "react";
import {
  IMAGE_WAIT_MS,
  type MotionMode,
  nextPhase,
  REVEAL_TIMING,
  type RevealPhase,
} from "./reveal-phase";
import { hasRevealTicket, takeRevealTicket } from "./reveal-ticket";

type Reveal = { phase: RevealPhase; motion: MotionMode };

function start(resultId: string): Reveal {
  if (!hasRevealTicket(resultId)) return { phase: "done", motion: "full" };
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  return { phase: "waiting", motion: reduced ? "reduced" : "full" };
}

export function useReveal(resultId: string, hasResult: boolean) {
  const [{ phase, motion }, dispatch] = useReducer(
    (state: Reveal, event: Parameters<typeof nextPhase>[1]) => ({
      ...state,
      phase: nextPhase(state.phase, event),
    }),
    resultId,
    start,
  );
  const timing = REVEAL_TIMING[motion];
  const [minWaitOver, setMinWaitOver] = useState(false);
  const [pictureDone, setPictureDone] = useState(false);
  const waiting = phase === "waiting";

  useEffect(() => {
    takeRevealTicket(resultId);
  }, [resultId]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setMinWaitOver(true), timing.minWaitMs);
    return () => clearTimeout(timer);
  }, [waiting, timing.minWaitMs]);

  useEffect(() => {
    if (!waiting || !hasResult) return;
    const timer = setTimeout(() => setPictureDone(true), IMAGE_WAIT_MS);
    return () => clearTimeout(timer);
  }, [waiting, hasResult]);

  useEffect(() => {
    if (waiting && minWaitOver && hasResult && pictureDone) dispatch("cardReady");
  }, [waiting, minWaitOver, hasResult, pictureDone]);

  useEffect(() => {
    const ms =
      phase === "revealing"
        ? timing.holdMs + timing.turnMs + timing.burstMs
        : phase === "celebrating"
          ? timing.celebrateMs
          : null;
    if (ms === null) return;
    const timer = setTimeout(() => dispatch("timeUp"), ms);
    return () => clearTimeout(timer);
  }, [phase, timing]);

  return {
    phase,
    motion,
    timing,
    flip: useCallback(() => dispatch("flip"), []),
    skip: useCallback(() => dispatch("skip"), []),
    imageSettled: useCallback(() => setPictureDone(true), []),
  };
}
