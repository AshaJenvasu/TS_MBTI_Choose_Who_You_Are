import { z } from "@hono/zod-openapi";

/** What a client may know about a question. Never its axis or its pole. */
export const Question = z
  .object({
    id: z.number().int().openapi({ description: "Send it back as answers[].questionId" }),
    text: z.string(),
  })
  .openapi("Question");

export const ListQuestionsResponse = z
  .object({ questions: z.array(Question) })
  .openapi("ListQuestionsResponse", { description: "Every question once, in id order" });
