import { ANSWER_SCALE } from "./answer-scale";

type QuizQuestionProps = {
  question: { id: number; text: string };
  value: number | undefined;
  onChange: (value: number) => void;
};

// Native radios of one group: Tab enters the group, the arrow keys move and select (AC4).
export function QuizQuestion({ question, value, onChange }: QuizQuestionProps) {
  const labelId = `question-${question.id}`;
  return (
    <div>
      <h2 id={labelId} className="mb-6 font-heading text-h2 font-semibold">
        {question.text}
      </h2>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-col gap-3">
        {ANSWER_SCALE.map((option) => (
          <label
            key={option.value}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-box border border-control bg-base-200 px-4 py-2 has-checked:border-primary has-checked:bg-base-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name={`answer-${question.id}`}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 accent-primary focus-visible:outline-none"
            />
            <span className="font-semibold">{option.value}</span>
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
