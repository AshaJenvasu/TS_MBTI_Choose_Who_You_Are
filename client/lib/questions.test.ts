import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchQuestions, QuestionsFetchError } from "./questions";

// fetch is faked: no backend, no network.
function stubFetch(impl: () => Promise<Response>) {
  const fake = vi.fn((_input: RequestInfo | URL) => impl());
  vi.stubGlobal("fetch", fake);
  return fake;
}

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    }),
  );
}

async function failureOf(promise: Promise<unknown>): Promise<QuestionsFetchError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(QuestionsFetchError);
    return err as QuestionsFetchError;
  }
  throw new Error("expected fetchQuestions to reject, but it resolved");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchQuestions", () => {
  it("returns the questions of a well-formed response", async () => {
    const fake = stubFetch(() =>
      jsonResponse({
        questions: [
          { id: 1, text: "first" },
          { id: 2, text: "second" },
        ],
      }),
    );

    await expect(fetchQuestions()).resolves.toEqual({
      questions: [
        { id: 1, text: "first" },
        { id: 2, text: "second" },
      ],
    });
    expect(fake).toHaveBeenCalledTimes(1);
    expect(String(fake.mock.calls[0]?.[0])).toBe("/api/questions");
  });

  it("accepts an empty list (the page shows its empty state)", async () => {
    stubFetch(() => jsonResponse({ questions: [] }));
    await expect(fetchQuestions()).resolves.toEqual({ questions: [] });
  });

  it("rejects an item without text", async () => {
    stubFetch(() => jsonResponse({ questions: [{ id: 1 }] }));
    expect((await failureOf(fetchQuestions())).kind).toBe("shape");
  });

  it("rejects an item whose id is not an integer", async () => {
    stubFetch(() => jsonResponse({ questions: [{ id: "1", text: "x" }] }));
    expect((await failureOf(fetchQuestions())).kind).toBe("shape");
  });

  it("rejects questions that is not an array", async () => {
    stubFetch(() => jsonResponse({ questions: "nope" }));
    expect((await failureOf(fetchQuestions())).kind).toBe("shape");
  });

  it("rejects a body without the questions key", async () => {
    stubFetch(() => jsonResponse({ items: [] }));
    expect((await failureOf(fetchQuestions())).kind).toBe("shape");
  });

  it("rejects a body that is not JSON", async () => {
    stubFetch(() => Promise.resolve(new Response("<html>oops</html>", { status: 200 })));
    expect((await failureOf(fetchQuestions())).kind).toBe("shape");
  });

  it("rejects a non-2xx response with its status, even if the body looks right", async () => {
    stubFetch(() => jsonResponse({ questions: [{ id: 1, text: "x" }] }, 502));
    const err = await failureOf(fetchQuestions());
    expect(err.kind).toBe("http");
    expect(err.status).toBe(502);
  });

  it("rejects when the network fails", async () => {
    stubFetch(() => Promise.reject(new TypeError("fetch failed")));
    const err = await failureOf(fetchQuestions());
    expect(err.kind).toBe("network");
    expect(err.status).toBeUndefined();
  });
});
