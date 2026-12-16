import { describe, expect, it } from "vitest";
import { nextPhase, type RevealEvent, type RevealPhase } from "./reveal-phase";

const run = (events: RevealEvent[]): RevealPhase =>
  events.reduce<RevealPhase>((phase, event) => nextPhase(phase, event), "waiting");

describe("reveal phases (DESIGN.md, กาชา reveal)", () => {
  it("waits, waits for a tap, reveals, celebrates, then is done", () => {
    expect(run(["cardReady"])).toBe("ready");
    expect(run(["cardReady", "flip"])).toBe("revealing");
    expect(run(["cardReady", "flip", "timeUp"])).toBe("celebrating");
    expect(run(["cardReady", "flip", "timeUp", "timeUp"])).toBe("done");
  });

  it("can be skipped while revealing and while celebrating", () => {
    expect(run(["cardReady", "flip", "skip"])).toBe("done");
    expect(run(["cardReady", "flip", "timeUp", "skip"])).toBe("done");
  });

  it("the card does not turn before it is ready, and only a flip turns it", () => {
    expect(run(["flip"])).toBe("waiting");
    expect(run(["skip", "timeUp"])).toBe("waiting");
    expect(run(["cardReady", "timeUp", "skip"])).toBe("ready");
  });

  it("nothing moves it once it is done", () => {
    const events: RevealEvent[] = ["cardReady", "flip", "timeUp", "skip"];
    for (const event of events) {
      expect(nextPhase("done", event)).toBe("done");
    }
  });
});
