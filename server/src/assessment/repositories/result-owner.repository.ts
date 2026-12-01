import { eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { testResult } from "./schema";

/** Only what the ownership check needs (id + owner columns), or undefined if no such id. */
export async function findResultOwnerById(db: Db, resultId: string) {
  const [row] = await db
    .select({
      id: testResult.id,
      userId: testResult.userId,
      guestToken: testResult.guestToken,
    })
    .from(testResult)
    .where(eq(testResult.id, resultId));
  return row;
}
