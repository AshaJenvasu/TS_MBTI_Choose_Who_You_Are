import { OpenAPIHono } from "@hono/zod-openapi";
import { bodyLimit } from "hono/body-limit";
import { createClaimResultRoutes } from "./assessment/controllers/claim-result.controllers";
import { createGetResultRoutes } from "./assessment/controllers/get-result.controllers";
import { createListResultsRoutes } from "./assessment/controllers/list-results.controllers";
import { createSubmitTestRoutes } from "./assessment/controllers/submit-test.controllers";
import { createViewerReader } from "./assessment/public";
import type { CachePort } from "./cache/cache-port";
import type { Db } from "./db/client";
import { globalErrorHandler, NOT_FOUND_BODY, PAYLOAD_TOO_LARGE_BODY } from "./errors";
import type { Auth } from "./identity/auth";
import { createMeRoutes } from "./identity/controllers/me.controllers";
import { createShareCompareRoutes } from "./sharing/controllers/compare-share.controllers";
import { createShareRoutes } from "./sharing/controllers/create-share.controllers";
import { createShareViewRoutes } from "./sharing/controllers/view-share.controllers";

export const OPENAPI_CONFIG = {
  openapi: "3.0.0",
  info: { title: "MBTI API", version: "0.1.0" },
} as const;

/** Largest request body of any route. The biggest real one (24 answers) is about 1 KB. */
export const MAX_BODY_BYTES = 16 * 1024;

export function createApp(db: Db, auth?: Auth, cache?: CachePort) {
  const app = new OpenAPIHono();
  app.onError(globalErrorHandler);
  app.notFound((c) => c.json(NOT_FOUND_BODY, 404));
  // Before every route (/api/auth/* too): an oversized body is never parsed.
  app.use(
    "*",
    bodyLimit({ maxSize: MAX_BODY_BYTES, onError: (c) => c.json(PAYLOAD_TOO_LARGE_BODY, 413) }),
  );
  // Better Auth owns /api/auth/* (sign-in, callback, sign-out, get-session).
  // Not in OpenAPI: see Better Auth docs. Optional so tests without auth still build the app.
  if (auth) {
    app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
    app.route("/", createMeRoutes(auth));
    app.route("/", createListResultsRoutes(db, auth));
    app.route("/", createClaimResultRoutes(db, auth));
  }
  // Guests and signed-in users both use these: the session is optional (no auth → guest only).
  app.route("/", createSubmitTestRoutes(db, auth));
  app.route("/", createGetResultRoutes(db, auth, cache));
  // Sharing gets "who is asking" injected (it never imports identity), like the CachePort above.
  app.route("/", createShareRoutes(db, createViewerReader(auth)));
  // Public: a share link opens for anyone with the token, no session involved.
  app.route("/", createShareViewRoutes(db));
  // Compare: the asker proves their own result like POST /share (injected reader, no identity import).
  app.route("/", createShareCompareRoutes(db, createViewerReader(auth)));
  return app;
}
