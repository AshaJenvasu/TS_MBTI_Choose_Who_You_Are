// Review finding 4-2: the frontend gets the questions from the API, so ids cannot drift.
// Only id and text leave the server: never the axis or the pole of a question.
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp, OPENAPI_CONFIG } from "../../app";
import { createDb } from "../../db/client";
import { clearTestData } from "../../db/testing/test-database";
import { testDatabaseUrl } from "../../db/testing/test-db-url";
import { QUESTIONS } from "../services/question-bank";

const url = testDatabaseUrl();
const pool = new pg.Pool({ connectionString: url });
const { db, close } = createDb(url);
const app = createApp(db);

beforeAll(() => clearTestData(pool));
afterAll(async () => {
  await clearTestData(pool);
  await pool.end();
  await close();
});

type Body = { questions: Array<{ id: number; text: string }> };
const getQuestions = async () => (await app.request("/api/questions")).json() as Promise<Body>;
const submit = (ids: number[]) =>
  app.request("/api/test/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ answers: ids.map((questionId) => ({ questionId, value: 3 })) }),
  });

describe("GET /api/questions", () => {
  it("is public and answers 200 with exactly { questions: [{ id, text }] }", async () => {
    const res = await app.request("/api/questions");
    const body = (await res.json()) as Body;

    expect(res.status).toBe(200);
    expect(Object.keys(body)).toEqual(["questions"]);
    expect(body.questions).toHaveLength(QUESTIONS.length);
    for (const question of body.questions) expect(Object.keys(question)).toEqual(["id", "text"]);
  });

  it("sends the neutral placeholder: no axis, no pole, no letter of a direction", async () => {
    const { questions } = await getQuestions();

    for (const { id, text } of questions) expect(text).toBe(`Placeholder question ${id}`);
    expect(JSON.stringify(questions)).not.toMatch(/pole|dichotomy|\b(EI|SN|TF|JP)\b/i);
  });

  it("lists ids 1..24 in order", async () => {
    const { questions } = await getQuestions();

    expect(questions.map((q) => q.id)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  });

  it("the ids it sends are exactly the ids submit accepts", async () => {
    const ids = (await getQuestions()).questions.map((q) => q.id);

    expect((await submit(ids)).status).toBe(201);
    // Swapping any one of them for an id that was not sent is refused.
    const outside = Math.max(...ids) + 1;
    for (const index of ids.keys()) {
      expect((await submit(ids.map((id, i) => (i === index ? outside : id)))).status).toBe(400);
    }
  });

  it("is documented as public, with exactly id and text", () => {
    const doc = app.getOpenAPIDocument(OPENAPI_CONFIG) as any;
    const operation = doc.paths["/api/questions"]?.get;

    expect(operation?.security).toBeUndefined();
    expect(Object.keys(operation.responses).sort()).toEqual(["200", "500"]);
    expect(Object.keys(doc.components.schemas.Question.properties)).toEqual(["id", "text"]);
  });
});
