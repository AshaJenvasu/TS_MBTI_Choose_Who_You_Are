import type { GetResultResponse } from "@/features/assessment/schemas/get-result.schema";

type AxisBreakdownProps = { breakdown: GetResultResponse["breakdown"] };

// Each value is the % of the first letter; the other letter is 100 minus it.
const AXES = [
  { key: "ei", first: "E", second: "I" },
  { key: "sn", first: "S", second: "N" },
  { key: "tf", first: "T", second: "F" },
  { key: "jp", first: "J", second: "P" },
] as const;

export function AxisBreakdown({ breakdown }: AxisBreakdownProps) {
  return (
    <section aria-labelledby="axes-heading" className="flex flex-col gap-3">
      <h2 id="axes-heading" className="font-heading text-h2 font-bold">
        สัดส่วนของแต่ละแกน
      </h2>
      {AXES.map(({ key, first, second }) => {
        const percent = breakdown[key];
        return (
          <div key={key}>
            <div className="mb-1 flex justify-between text-small font-semibold">
              <span>{`${first} ${percent}%`}</span>
              <span>{`${second} ${100 - percent}%`}</span>
            </div>
            <div
              aria-hidden="true"
              className="h-2.5 overflow-hidden rounded-field border-2 border-base-content"
            >
              <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
            </div>
          </div>
        );
      })}
    </section>
  );
}
