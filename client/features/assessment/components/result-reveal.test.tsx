// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guestTokenKey } from "@/features/assessment/hooks/guest-token-storage";
import { REVEAL_TIMING } from "@/features/assessment/hooks/reveal-phase";
import { issueRevealTicket, takeRevealTicket } from "@/features/assessment/hooks/reveal-ticket";
import { ResultScreen } from "./result-screen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const FULL = REVEAL_TIMING.full;
const REVEALING_MS = FULL.holdMs + FULL.turnMs + FULL.burstMs;

const RESULT_ID = "7b1f3c0e-5d0a-4c53-9a39-0a3c2b8d1e11";
const PICTURE = "/characters/intj.webp";

const result = {
  mbtiType: "INTJ",
  character: {
    name: "INTJ",
    imageUrl: PICTURE,
    tagline: "คนที่วางแผนไว้ล่วงหน้าสามก้าวเสมอ",
    body: "เงียบๆ แต่หัวไม่เคยหยุดคิด",
  },
  house: "Foxwit",
  goldenPair: "ENTP",
  compatibleTypes: ["ENFP"],
  challengingTypes: ["ESFP"],
  breakdown: { ei: 30, sn: 40, tf: 80, jp: 70 },
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const stubResult = () => vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(json(result))));

function stubLateResult() {
  let deliver = () => {};
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>((resolve) => (deliver = () => resolve(json(result))))),
  );
  return () => deliver();
}

function renderScreen(strict = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = (
    <QueryClientProvider client={client}>
      <ResultScreen resultId={RESULT_ID} />
    </QueryClientProvider>
  );
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

const flipButton = () => screen.queryByRole("button", { name: "แตะเพื่อพลิกไพ่" });
const typeHeading = () => screen.queryByRole("heading", { level: 1 });
const phase = (container: HTMLElement) =>
  container.querySelector("[data-reveal]")?.getAttribute("data-reveal");
const house = (container: HTMLElement) =>
  container.querySelector("[data-house]")?.getAttribute("data-house") ?? null;
const picture = (container: HTMLElement) =>
  container.querySelector(`img[src="${PICTURE}"]`) as HTMLImageElement;

function reduceMotion() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({ matches: query.includes("reduce"), media: query }),
  });
}

async function readyCard(strict = false) {
  stubResult();
  const view = renderScreen(strict);
  await advance(0);
  fireEvent.load(picture(view.container));
  await advance(FULL.minWaitMs);
  return view;
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  localStorage.setItem(guestTokenKey(RESULT_ID), "0c2a2b74-6bd6-4c0e-a4a2-6f2e4d3b9d10");
  issueRevealTicket(RESULT_ID);
});
afterEach(() => {
  cleanup();
  takeRevealTicket(RESULT_ID);
  delete (window as { matchMedia?: unknown }).matchMedia;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("F1-3 AC12: the card lies face down until it is ready", () => {
  it("shows nothing of the result before the flip: no type, no house colour, no axes", async () => {
    const { container } = await readyCard();
    expect(flipButton()).toBeTruthy();
    expect(typeHeading()).toBeNull();
    expect(screen.queryByRole("img", { name: /ตัวละคร|รูปสำรอง/ })).toBeNull();
    expect(house(container)).toBeNull();
    expect(screen.queryByText("E 30%")).toBeNull();
    expect(screen.queryByText("คู่ทอง")).toBeNull();
  });

  it("stays face down for the minimum wait even when the result and picture come at once", async () => {
    stubResult();
    const { container } = renderScreen();
    await advance(0);
    fireEvent.load(picture(container));
    await advance(FULL.minWaitMs - 1);
    expect(flipButton()).toBeNull();
    await advance(1);
    expect(flipButton()).toBeTruthy();
  });

  it("waits for the picture, then gives the focus to the card", async () => {
    stubResult();
    const { container } = renderScreen();
    await advance(FULL.minWaitMs + 500);
    expect(flipButton()).toBeNull();
    fireEvent.load(picture(container));
    await advance(0);
    expect(document.activeElement).toBe(flipButton());
  });

  it("gives up on the picture 3s after the result came, and turns with the stand-in", async () => {
    const deliver = stubLateResult();
    const { container } = renderScreen();
    await advance(1000);
    deliver();
    await advance(2999);
    expect(flipButton()).toBeNull();
    await advance(1);
    fireEvent.click(flipButton() as HTMLElement);
    expect(typeHeading()?.textContent).toBe("INTJ");
    expect(screen.getByRole("img", { name: /รูปสำรอง/ })).toBeTruthy();
    expect(phase(container)).toBe("revealing");
  });

  it("works the same under StrictMode (effects run twice)", async () => {
    await readyCard(true);
    expect(flipButton()).toBeTruthy();
    fireEvent.click(flipButton() as HTMLElement);
    expect(typeHeading()?.textContent).toBe("INTJ");
  });
});

describe("F1-3 AC12/AC13: the flip", () => {
  it("one tap turns the card, splashes the house colour and moves the focus to the card", async () => {
    const { container } = await readyCard();
    fireEvent.click(flipButton() as HTMLElement);
    expect(phase(container)).toBe("revealing");
    expect(typeHeading()?.textContent).toBe("INTJ");
    expect(house(container)).toBe("Foxwit");
    expect(typeHeading()?.closest("[tabindex='-1']")).toBe(document.activeElement);
    expect(screen.getByText("E 30%")).toBeTruthy();
  });

  it("holds, turns and bursts, then celebrates with sparkles, then is done", async () => {
    const { container } = await readyCard();
    fireEvent.click(flipButton() as HTMLElement);
    await advance(REVEALING_MS - 1);
    expect(phase(container)).toBe("revealing");
    await advance(1);
    expect(phase(container)).toBe("celebrating");
    expect(screen.getByTestId("sparkles")).toBeTruthy();
    await advance(FULL.celebrateMs);
    expect(phase(container)).toBe("done");
    expect(screen.queryByTestId("sparkles")).toBeNull();
  });

  it.each([
    ["a tap", (card: Element) => fireEvent.click(card)],
    ["Escape", () => fireEvent.keyDown(document.activeElement as Element, { key: "Escape" })],
    ["Enter", () => fireEvent.keyDown(document.activeElement as Element, { key: "Enter" })],
    ["Space", () => fireEvent.keyDown(document.activeElement as Element, { key: " " })],
  ])("skips to the end on %s", async (_name, skip) => {
    const { container } = await readyCard();
    fireEvent.click(flipButton() as HTMLElement);
    skip(container.querySelector("[data-reveal]") as Element);
    expect(phase(container)).toBe("done");
    expect(typeHeading()?.textContent).toBe("INTJ");
  });
});

describe("F1-3 AC14: no second reveal", () => {
  it("shows the result at once when the page is opened again (refresh, link, back)", async () => {
    const first = await readyCard();
    first.unmount();
    const { container } = renderScreen();
    await advance(0);
    expect(typeHeading()?.textContent).toBe("INTJ");
    expect(flipButton()).toBeNull();
    expect(house(container)).toBe("Foxwit");
  });
});

describe("F1-3 AC15: reduced motion", () => {
  it("fades in for 200ms, with no sparkles", async () => {
    reduceMotion();
    const { container } = await readyCard();
    fireEvent.click(flipButton() as HTMLElement);
    expect(screen.queryByTestId("sparkles")).toBeNull();
    await advance(199);
    expect(phase(container)).toBe("revealing");
    await advance(1);
    expect(screen.queryByTestId("sparkles")).toBeNull();
    await advance(0);
    expect(phase(container)).toBe("done");
  });
});

describe("F1-3: a result that does not load during the reveal", () => {
  it("shows the same error as before, and a retry that works still plays the reveal", async () => {
    const outcomes = [
      () => Promise.resolve(json({ error: {} }, 500)),
      () => Promise.resolve(json(result)),
    ];
    vi.stubGlobal("fetch", vi.fn(() => (outcomes.shift() as () => Promise<Response>)()));
    const { container } = renderScreen();
    await advance(0);
    expect(screen.getByRole("alert").textContent).toMatch(/โหลดผลไม่สำเร็จ/);
    fireEvent.click(screen.getByRole("button", { name: "ลองใหม่" }));
    await advance(0);
    fireEvent.load(picture(container));
    await advance(FULL.minWaitMs);
    expect(typeHeading()).toBeNull();
    fireEvent.click(flipButton() as HTMLElement);
    expect(typeHeading()?.textContent).toBe("INTJ");
  });
});
