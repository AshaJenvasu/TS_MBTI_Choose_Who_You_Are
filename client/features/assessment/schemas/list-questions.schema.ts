import { z } from "zod";

// Same shape as GET /api/questions (server: assessment/schema/list-questions.schema.ts).
export const QuestionsResponse = z.object({
  questions: z.array(z.object({ id: z.number().int(), text: z.string() })),
});
export type QuestionsResponse = z.infer<typeof QuestionsResponse>;
