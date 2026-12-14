type QuizProgressBarProps = {
  answered: number;
  total: number;
  /** 1-based number of the question on screen. */
  position: number;
};

export function QuizProgressBar({ answered, total, position }: QuizProgressBarProps) {
  const percent = total === 0 ? 0 : Math.round((answered / total) * 100);
  return (
    <div>
      <div className="mb-2 flex justify-between text-small text-muted">
        <span>{`ข้อ ${position} จาก ${total}`}</span>
        <span>{`ตอบแล้ว ${answered}/${total}`}</span>
      </div>
      <div
        role="progressbar"
        aria-label="ความคืบหน้า"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answered}
        className="h-2 overflow-hidden rounded-field bg-base-300"
      >
        <div className="h-full rounded-field bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
