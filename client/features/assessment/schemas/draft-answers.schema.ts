import { z } from "zod";

export const DRAFT_STORAGE_KEY = "mbti:quiz-draft:v1";

/** Answers by question id. 1 = disagree strongly … 5 = agree strongly. */
export type Answers = Record<number, number>;

export const AnswerValue = z.number().int().min(1).max(5);

// Entries stay `unknown` here: one bad entry must not throw the whole draft away (see readDraft).
export const StoredDraft = z.object({
  version: z.literal(1),
  answers: z.record(z.string(), z.unknown()),
});
