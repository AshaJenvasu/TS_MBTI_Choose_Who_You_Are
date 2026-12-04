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

// Written out here, not imported from the bank: a changed wording must fail this file.
const APPROVED_TEXTS: Record<number, string> = {
  1: "เราชอบเวลาได้โชว์คาถาหน้าชั้นให้เพื่อนๆ ดู",
  2: "จบวันที่วุ่นวายแล้ว ได้อยู่เงียบๆ คนเดียวในห้อง ดีกว่าออกไปเที่ยวคุยกับเพื่อนต่อ",
  3: "เจอเพื่อนใหม่ในชมรมเวทมนตร์ เรามักเป็นฝ่ายชวนคุยก่อน",
  4: "คิดวิธีแก้คาถาไม่ออก พอได้เล่าให้เพื่อนฟัง ความคิดเราจะแล่นขึ้น",
  5: "ตอนทีมประชุมก่อนออกภารกิจ เราชอบคิดในใจให้ดีก่อนแล้วค่อยพูด",
  6: "ได้ยินว่ามีงานเทศกาลเวทมนตร์คนคึกคัก เราอยากไปร่วมด้วย",
  7: "เรียนคาถาใหม่ เราอยากเห็นคนร่ายให้ดูจริงๆ ก่อน แล้วค่อยฟังทฤษฎี",
  8: "เห็นของวิเศษชิ้นใหม่ เรามักคิดต่อว่ามันเอาไปทำอะไรได้อีกบ้าง",
  9: "เดินตลาดเวทมนตร์ เรามักสังเกตรายละเอียดเล็กๆ อย่างสี กลิ่น หรือป้ายราคา",
  10: "ตอนปรุงยา เราเชื่อสูตรที่มีคนลองแล้วได้ผล มากกว่าวิธีใหม่ที่ยังไม่มีใครลอง",
  11: "อ่านตำนานเก่าๆ เราสนใจความหมายที่ซ่อนอยู่ มากกว่าว่าเกิดอะไรขึ้นบ้าง",
  12: "เลือกวิชาเสริมทั้งที เราเลือกวิชาที่เอาไปใช้ได้จริงในชีวิตประจำวัน",
  13: "เลือกหัวหน้าทีมภารกิจ เราเลือกคนที่เหมาะกับงานที่สุด ถึงจะไม่ใช่เพื่อนสนิท",
  14: "เพื่อนในทีมร่ายคาถาพลาด เราจะปลอบเขาก่อน แล้วค่อยช่วยดูว่าพลาดตรงไหน",
  15: "เพื่อนถามว่าชุดไปงานเทศกาลเป็นยังไง ถ้ายังไม่เข้ากัน เราจะบอกตรงๆ",
  16: "ถ้าเพื่อนสนิททำผิดกฎโรงเรียน เราคิดว่าเขาควรรับผลเหมือนคนอื่น",
  17: "ก่อนตัดสินใจเรื่องของกลุ่ม เราจะนึกก่อนว่าแต่ละคนจะรู้สึกยังไง",
  18: "เวลาเพื่อนเถียงกัน เรามักช่วยแยกว่าอันไหนข้อเท็จจริง อันไหนความเห็น",
  19: "ก่อนเริ่มสัปดาห์ใหม่ เรามักจดไว้ว่าจะทำอะไรวันไหน",
  20: "เราทำงานได้ลื่นตอนมีอารมณ์อยากทำ มากกว่าตอนถึงเวลาตามตาราง",
  21: "ขวดยาและอุปกรณ์เวทมนตร์ของเรา มีที่เก็บประจำของมัน",
  22: "ได้การบ้านคาถามา เรามักทำให้เสร็จตั้งแต่ยังไม่ใกล้วันส่ง",
  23: "แผนเปลี่ยนกลางภารกิจ เรากลับสนุกที่ได้พลิกแพลงตามสถานการณ์",
  24: "เรื่องที่ยังไม่ได้ข้อสรุป เราอยากรีบตัดสินใจให้จบ",
};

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

  it("sends the approved texts: no axis, no pole, no letter of a direction", async () => {
    const { questions } = await getQuestions();

    for (const { id, text } of questions) expect(text).toBe(APPROVED_TEXTS[id]);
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
