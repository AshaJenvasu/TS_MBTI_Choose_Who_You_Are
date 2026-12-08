// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuestionsSmoke } from "./questions-smoke";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <QuestionsSmoke />
    </QueryClientProvider>,
  );
}

function stubJson(body: unknown, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify(body), {
          status,
          headers: { "content-type": "application/json" },
        }),
      ),
    ),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("QuestionsSmoke", () => {
  it("shows a loading state while the request is pending", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
    renderPage();
    expect(screen.getByRole("status").textContent).toMatch(/loading/i);
  });

  it("shows the number of questions and the text of the first one", async () => {
    stubJson({
      questions: [
        { id: 1, text: "first question" },
        { id: 2, text: "second question" },
      ],
    });
    renderPage();
    expect((await screen.findByTestId("question-count")).textContent).toBe("2");
    expect(screen.getByTestId("first-question").textContent).toBe("first question");
  });

  it("shows an empty state for an empty list", async () => {
    stubJson({ questions: [] });
    renderPage();
    expect((await screen.findByTestId("empty")).textContent).toMatch(/no questions/i);
  });

  it("shows an error state with a retry button when the server fails", async () => {
    stubJson({ error: { code: "INTERNAL_SERVER_ERROR" } }, 500);
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/500/);
    expect(screen.getByRole("button", { name: /retry/i })).toBeTruthy();
  });

  it("shows an error state when the network is down", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("fetch failed"))));
    renderPage();
    expect((await screen.findByRole("alert")).textContent).toMatch(/could not reach/i);
  });

  it("shows an error state when the body has the wrong shape", async () => {
    stubJson({ questions: [{ id: 1 }] });
    renderPage();
    expect((await screen.findByRole("alert")).textContent).toMatch(/expected shape/i);
  });
});
