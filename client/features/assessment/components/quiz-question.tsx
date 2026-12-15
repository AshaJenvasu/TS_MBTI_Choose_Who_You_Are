import { ANSWER_SCALE } from "./answer-scale";

type QuizQuestionProps = {
  question: { id: number; text: string };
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
// The input itself is hidden from the eye (sr-only) and the pill around it is the visible control.
export function QuizQuestion({ question, value, onChange }: QuizQuestionProps) {
  const labelId = `question-${question.id}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="mx-[3px] flex flex-col items-center gap-2 rounded-arch border-4 border-ink bg-card px-6 pt-8 pb-5 text-center text-ink ring-3 ring-primary">
        <Star />
        <h2 id={labelId} className="text-balance font-heading text-h2 font-bold">
          {question.text}
        </h2>
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-col gap-3 px-[3px]">
        {ANSWER_SCALE.map((option) => {
          const selected = value === option.value;
          return (
            <label
              key={option.value}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-field border-2 border-control px-5 py-1 has-checked:border-ink has-checked:bg-primary has-checked:font-semibold has-checked:text-primary-content has-checked:ring-3 has-checked:ring-base-content has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary has-checked:has-focus-visible:outline-offset-6"
            >
              <input
                type="radio"
                name={`answer-${question.id}`}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span className="font-semibold">{option.value}</span>
              <span className="flex-1">{option.label}</span>
              {selected && <span aria-hidden="true">✦</span>}
            </label>
          );
        })}
      </div>
    </div>
  );
}
