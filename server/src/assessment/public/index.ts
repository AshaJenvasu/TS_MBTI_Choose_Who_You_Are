// Assessment's published API for Sharing. Sharing may import Assessment only from here
// (rule sharing-to-assessment-only-via-public). Export only what Sharing really uses.
import type { Db } from "../../db/client";
import type { Auth } from "../../identity/auth";
import { findResultOwnerById } from "../repositories/result-owner.repository";
import { findSharedResultById } from "../repositories/shared-result.repository";
import { findTypePairFactsByTypes } from "../repositories/type-pair-facts.repository";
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
): Promise<{ id: string; mbtiType: string } | undefined> {
  const row = await findResultOwnerById(db, resultId);
  if (!row || !isOwner(row, viewer)) return undefined;
  return { id: row.id, mbtiType: row.mbtiType };
}

/** What a shared link may show about a result (S2): no owner, no id, no scores, no dates. */
export type SharedResultData = {
  mbtiType: string;
  character: { name: string; imageUrl: string; description: string };
  house: string;
  goldenPair: string;
};

/**
 * A result id that came from a share_link row found by its token. Minted in one place only
 * (Sharing's findResultIdByToken), so the no-owner-check load below cannot be called with an
 * id that was not proven by a share token. Type only: nothing at runtime.
 */
export type ShareVerifiedResultId = string & { readonly __brand: "ShareVerifiedResultId" };

/**
 * The result for a shared link, WITHOUT an owner check: call it only after the share token was
 * resolved (the ShareVerifiedResultId parameter enforces that). View fields only, one query;
 * no getResult, no cache. undefined if no such result.
 */
export async function findResultAfterShareTokenCheck(
  db: Db,
  resultId: ShareVerifiedResultId,
): Promise<SharedResultData | undefined> {
  return findSharedResultById(db, resultId);
}

/**
 * Reference data Sharing needs to label (myType, theirType): the golden pair of myType and
 * the compatibility table's kind for the pair (null when the table has no row). One query,
 * no cache. undefined if myType is unknown.
 */
export async function findTypePairFacts(
  db: Db,
  myType: string,
  theirType: string,
): Promise<{ goldenPair: string; kind: "compatible" | "challenging" | null } | undefined> {
  return findTypePairFactsByTypes(db, myType, theirType);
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
