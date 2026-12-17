import { ANSWER_SCALE } from "./answer-scale";

type QuizQuestionProps = {
  question: { id: number; scene: string; left: string; right: string };
  value: number | undefined;
  onChange: (value: number) => void;
};

// Four-point star above the question. Decoration only: hidden from screen readers.
function Star() {
  return (
    <svg width="40" height="40" viewBox="0 0 54 54" aria-hidden="true" className="fill-primary stroke-ink">
      <path d="M27 2l6 19 19 6-19 6-6 19-6-19-19-6 19-6z" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

// Native radios of one group: Tab enters the group, the arrow keys move and select (AC4).
// The input itself is hidden from the eye (sr-only) and the cell around it is the visible control.
// The two sides sit side by side, left on the left, and the five steps run left to right under
// them in value order (1 next to the left side), so the arrow keys and the words ซ้าย/ขวา agree.
// A screen reader gets the scene as the group's name and both sides, each said with its side,
// as the group's description.
export function QuizQuestion({ question, value, onChange }: QuizQuestionProps) {
  const labelId = `question-${question.id}`;
  const leftId = `${labelId}-left`;
  const rightId = `${labelId}-right`;
  return (
    <div className="flex flex-col gap-4">
      <div className="mx-[3px] flex flex-col items-center gap-2 rounded-arch border-4 border-ink bg-card px-6 pt-8 pb-5 text-center text-ink ring-3 ring-primary">
        <Star />
        <h2 id={labelId} className="text-balance font-heading text-h2 font-bold">
          {question.scene}
        </h2>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={`${leftId} ${rightId}`}
        className="flex flex-col gap-3 px-[3px]"
      >
        <div className="grid grid-cols-2 gap-2 font-semibold">
          <p id={leftId} className="rounded-box bg-base-200 p-3 text-left">
            <span className="sr-only">ฝั่งซ้าย: </span>
            <span>{question.left}</span>
          </p>
          <p id={rightId} className="rounded-box bg-base-200 p-3 text-right">
            <span className="sr-only">ฝั่งขวา: </span>
            <span>{question.right}</span>
          </p>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {ANSWER_SCALE.map((option) => {
            const selected = value === option.value;
            return (
              <label
                key={option.value}
                className="flex min-h-12 cursor-pointer flex-col items-center rounded-box border-2 border-control px-0.5 pb-2 text-center has-checked:border-ink has-checked:bg-primary has-checked:text-primary-content has-checked:ring-3 has-checked:ring-base-content has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary has-checked:has-focus-visible:outline-offset-6"
              >
                <input
                  type="radio"
                  name={`answer-${question.id}`}
                  value={option.value}
                  checked={selected}
                  onChange={() => onChange(option.value)}
                  className="sr-only"
                />
                {/* Always takes its line, so picking an answer does not move the row. */}
                <span aria-hidden="true" className="h-6">
                  {selected && "✦"}
                </span>
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
