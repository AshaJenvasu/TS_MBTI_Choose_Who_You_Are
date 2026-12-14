import { describe, expect, it } from "vitest";
import { orderQuestions } from "./question-order";

// The server lays the bank out as 4 axes x 6 items in a row (ids 1-6, 7-12, 13-18, 19-24).
// The axis is never sent to the client: this test derives it from the id on its own.
const bank = Array.from({ length: 24 }, (_, i) => ({ id: i + 1, text: `q${i + 1}` }));
const axisOf = (id: number) => Math.floor((id - 1) / 6);

describe("orderQuestions", () => {
  it("returns every question exactly once", () => {
    const ids = orderQuestions(bank).map((q) => q.id);
    expect([...ids].sort((a, b) => a - b)).toEqual(bank.map((q) => q.id));
  });

  it("never puts two questions of the same axis next to each other", () => {
    const ordered = orderQuestions(bank);
    for (let i = 1; i < ordered.length; i++) {
      expect(axisOf(ordered[i]!.id), `positions ${i - 1} and ${i}`).not.toBe(
        axisOf(ordered[i - 1]!.id),
      );
    }
  });

  it("is not the id order", () => {
    expect(orderQuestions(bank).map((q) => q.id)).not.toEqual(bank.map((q) => q.id));
  });

  it("is the same on every call", () => {
    expect(orderQuestions(bank)).toEqual(orderQuestions(bank));
  });

  it("starts with one item of each axis", () => {
    expect(orderQuestions(bank).map((q) => q.id).slice(0, 4)).toEqual([1, 7, 13, 19]);
  });

  it("does not change its input", () => {
    const copy = bank.map((q) => ({ ...q }));
    orderQuestions(copy);
    expect(copy).toEqual(bank);
  });

  it("keeps a list that is not 24 long as it came", () => {
    const short = bank.slice(0, 5);
    expect(orderQuestions(short)).toEqual(short);
    expect(orderQuestions([])).toEqual([]);
  });
});
