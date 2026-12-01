// RED stub (S1): signatures only, no logic. GREEN replaces the bodies.
import type { Db } from "../../db/client";
import type { Auth } from "../../identity/auth";
import type { ResultViewer } from "../services/get-result.services";

export async function findOwnedResult(
  _db: Db,
  _resultId: string,
  _viewer: ResultViewer,
): Promise<{ id: string } | undefined> {
  return undefined;
}

export function createViewerReader(_auth?: Auth) {
  return async (_request: {
    guestToken: string | undefined;
    headers: Headers;
  }): Promise<ResultViewer | null> => null;
}
