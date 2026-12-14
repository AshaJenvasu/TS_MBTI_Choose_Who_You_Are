import { CircleAlert } from "lucide-react";
import { Button } from "@/shared/ui/button";

type QuizNoticeProps = {
  message: string;
  onRetry: () => void;
  retrying: boolean;
};

/** Failure or empty list: an icon and words (never colour alone) and a way to try again. */
export function QuizNotice({ message, onRetry, retrying }: QuizNoticeProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-box border border-error bg-base-200 p-4"
    >
      <p className="flex items-start gap-3">
        <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0 text-error" />
        <span>{message}</span>
      </p>
      <Button variant="secondary" loading={retrying} onClick={onRetry}>
        ลองใหม่
      </Button>
    </div>
  );
}
