export type Dichotomy = "EI" | "SN" | "TF" | "JP";

export type Question = {
  id: number;
  text: string;
  dichotomy: Dichotomy;
  /** The letter an agreeing answer points to. The other letter of the axis is the reverse. */
  pole: string;
};

// The wording is approved content, one entry per id in TEXT_BY_ID below.
// The text is sent to clients (GET /api/questions): it must never name the axis or the pole.
//
// Layout: ids 1-6 EI, 7-12 SN, 13-18 TF, 19-24 JP (fixed, never shuffled).
// Each axis has 4 items pointing to the first letter (E/S/T/J) and 2 reverse-scored
// items pointing to the second letter (I/N/F/P), in the fixed order
// [first, second, first, first, second, first].
// The uneven 4:2 split is on purpose: answering the same value everywhere (all 5 or
// all 1) can never tie, because the 4-item side always outweighs the 2-item side.
const AXES: ReadonlyArray<readonly [Dichotomy, string, string]> = [
  ["EI", "E", "I"],
  ["SN", "S", "N"],
  ["TF", "T", "F"],
  ["JP", "J", "P"],
];

const ITEMS_PER_AXIS = 6;

// true = the item points to the second (reverse-scored) letter of its axis.
const IS_SECOND_POLE = [false, true, false, false, true, false] as const;

const TEXT_BY_ID: Readonly<Record<number, string>> = {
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

export const QUESTIONS: readonly Question[] = AXES.flatMap(
  ([dichotomy, first, second], axisIndex) =>
    Array.from({ length: ITEMS_PER_AXIS }, (_, i) => {
      const id = axisIndex * ITEMS_PER_AXIS + i + 1;
      const text = TEXT_BY_ID[id];
      if (!text) throw new Error(`No text for question ${id}`);
      const pole = IS_SECOND_POLE[i] ? second : first;
      return { id, text, dichotomy, pole };
    }),
);
