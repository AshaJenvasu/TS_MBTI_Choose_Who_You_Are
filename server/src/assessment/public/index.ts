// Assessment's published API for Sharing. Sharing may import Assessment only from here
// (rule sharing-to-assessment-only-via-public). Export only what Sharing really uses.
import type { Db } from "../../db/client";
import type { Auth } from "../../identity/auth";
import { findResultOwnerById } from "../repositories/result-owner.repository";
import { isOwner, type ResultViewer } from "../services/get-result.services";

/** For Sharing's FK (share_link.result_id) only. Sharing never queries test_result itself. */
export { testResult } from "../repositories/schema";

/**
 * The result, only if `viewer` owns it (the same isOwner as GET /results/:resultId).
 * A missing result and someone else's result both give undefined: callers cannot tell them apart.
 */
export async function findOwnedResult(
  db: Db,
  resultId: string,
  viewer: ResultViewer,
): Promise<{ id: string } | undefined> {
  const row = await findResultOwnerById(db, resultId);
  if (!row || !isOwner(row, viewer)) return undefined;
  return { id: row.id };
}

/**
 * Builds "who is asking" for routes outside Assessment, with the same logic as
 * GET /results/:resultId (get-result.controllers.ts): the guest token first, then the session
 * user, no fallback between them; null when there is neither.
 * The session is looked up on every call, even with a guest token, exactly like optionalAuth
 * (identity/middleware/optional-auth.ts): a session lookup error still becomes a 500.
 */
export function createViewerReader(auth?: Auth) {
  return async (request: {
    guestToken: string | undefined;
    headers: Headers;
  }): Promise<ResultViewer | null> => {
    const session = auth ? await auth.api.getSession({ headers: request.headers }) : null;
    const user = session?.user ?? null;
    if (request.guestToken !== undefined) return { guestToken: request.guestToken };
    if (user) return { userId: user.id };
    return null;
  };
}
