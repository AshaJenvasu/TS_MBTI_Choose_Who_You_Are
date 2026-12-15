import { z } from "zod";

// Same shape as GET /api/results/{resultId} (server: assessment/schema/get-result.schema.ts).
const Percent = z.number().int().min(0).max(100);
const TypeCode = z.string().length(4);

export const GetResultResponse = z.object({
  mbtiType: TypeCode,
  character: z.object({
    name: z.string(),
    imageUrl: z.string(),
    tagline: z.string(),
    body: z.string(),
  }),
  house: z.enum(["Foxwit", "Moonmoth", "Wolfward", "Swiftwing"]),
  goldenPair: TypeCode,
  compatibleTypes: z.array(TypeCode),
  challengingTypes: z.array(TypeCode),
  /** % of the first letter of each axis (E, S, T, J); the other letter is 100 minus it. */
  breakdown: z.object({ ei: Percent, sn: Percent, tf: Percent, jp: Percent }),
});
export type GetResultResponse = z.infer<typeof GetResultResponse>;
