import { CACHE_TIMEOUT_MS, cacheAside } from "../../cache/cache-aside";
import type { CachePort } from "../../cache/cache-port";
import type { Db } from "../../db/client";
import { type Breakdown, toBreakdown } from "./breakdown";
import {
  type CharacterProfile,
  type HouseName,
  parseHouse,
  toCharacterProfile,
} from "./character-profile";
import {
  COMPAT_CACHE_TTL_SECONDS,
  CompatibilityRowsSchema,
  compatCacheKey,
} from "./compatibility-cache";
import {
  findCompatibilityByType,
  findResultWithTypeInfoById,
} from "../repositories/get-result.repository";

export type GetResultResponse = {
  mbtiType: string;
  character: CharacterProfile;
  house: HouseName;
  goldenPair: string;
  compatibleTypes: string[];
  challengingTypes: string[];
  breakdown: Breakdown;
};

/**
 * Thrown for a missing result AND for someone else's result, so the two cases
 * cannot be told apart from outside (OWASP API1 BOLA / resource enumeration).
 */
export class ResultNotFoundError extends Error {
  constructor() {
    super("Result not found");
  }
}

/**
 * Who is asking: a guest token from X-Guest-Token, or the session user's id.
 * The caller picks one (guest token first); there is no fallback between them.
 */
export type ResultViewer = { guestToken: string } | { userId: string };

/**
 * The one definition of "this viewer owns this result". Exported for Assessment's published
 * API (src/assessment/public/), which wraps it; never re-exported from there as is.
 */
export const isOwner = (
  row: { guestToken: string | null; userId: string | null },
  viewer: ResultViewer,
) =>
  "guestToken" in viewer
    ? // A UUID in any letter case (Postgres gives it back in lower case).
      row.guestToken !== null && row.guestToken === viewer.guestToken.toLowerCase()
    : row.userId !== null && row.userId === viewer.userId;

/** Returns the result only to its owner: the guest token or the user that owns it. */
export async function getResult(
  db: Db,
  resultId: string,
  viewer: ResultViewer,
  cache?: CachePort,
  cacheTimeoutMs = CACHE_TIMEOUT_MS,
): Promise<GetResultResponse> {
  const row = await findResultWithTypeInfoById(db, resultId);

  // No row, or a row this viewer does not own (other token/user, or the other
  // owner kind): all the same error.
  if (!row || !isOwner(row, viewer)) {
    throw new ResultNotFoundError();
  }

  // Only after the ownership check: a 404 never touches the cache. Reference data only,
  // keyed by the type from the DB row (no user data in the key or the value).
  const compatibility = await cacheAside({
    cache,
    key: compatCacheKey(row.mbtiType),
    ttlSeconds: COMPAT_CACHE_TTL_SECONDS,
    schema: CompatibilityRowsSchema,
    load: () => findCompatibilityByType(db, row.mbtiType),
    timeoutMs: cacheTimeoutMs,
  });

  return {
    mbtiType: row.mbtiType,
    character: toCharacterProfile({
      name: row.characterName,
      imageUrl: row.characterImageUrl,
      description: row.characterDescription,
    }),
    house: parseHouse(row.house),
    goldenPair: row.goldenPairType,
    compatibleTypes: compatibility.filter((c) => c.kind === "compatible").map((c) => c.otherType),
    challengingTypes: compatibility.filter((c) => c.kind === "challenging").map((c) => c.otherType),
    // From the stored net scores (raw answers are not kept), so it matches submit exactly.
    breakdown: toBreakdown({
      EI: row.eiScore,
      SN: row.snScore,
      TF: row.tfScore,
      JP: row.jpScore,
    }),
  };
}
