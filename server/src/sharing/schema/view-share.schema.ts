import { z } from "@hono/zod-openapi";

export const ViewShareParams = z.object({
  shareToken: z.uuid().openapi({
    param: { name: "shareToken", in: "path" },
    description: "Public token of a share link (UUID), from POST /share",
  }),
});

/** Same field names and shapes as GET /results/{resultId}, and nothing else (anonymous). */
export const SharedResultViewResponse = z
  .object({
    mbtiType: z.string().length(4),
    character: z.object({
      name: z.string(),
      imageUrl: z.string(),
      description: z.string(),
    }),
    house: z.string(),
    goldenPair: z.string().length(4).openapi({
      description: "MBTI type code of the golden pair, e.g. ENFP",
    }),
  })
  .openapi("SharedResultView");
