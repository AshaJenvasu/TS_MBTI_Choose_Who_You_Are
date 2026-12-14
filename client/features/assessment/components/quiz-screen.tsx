"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { fetchQuestions } from "@/features/assessment/api/questions";
import { orderQuestions } from "@/features/assessment/hooks/question-order";
import {
  answeredCount,
  canSubmit,
  firstUnansweredIndex,
  remainingCount,
} from "@/features/assessment/hooks/quiz-progress";
import { useQuizDraft } from "@/features/assessment/hooks/use-quiz-draft";
import type { Answers } from "@/features/assessment/schemas/draft-answers.schema";
import { QuizNav } from "./quiz-nav";
import { QuizNotice } from "./quiz-notice";
import { QuizProgressBar } from "./quiz-progress-bar";
import { QuizQuestion } from "./quiz-question";

type Question = { id: number; text: string };

function Loading() {
  return (
    <div role="status" className="flex items-center gap-3">
      <span className="loading loading-spinner loading-md" aria-hidden="true" />
      <span>กำลังโหลดคำถาม…</span>
    </div>
  );
}

export function QuizScreen() {
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["questions"],
    queryFn: fetchQuestions,
    retry: false, // the reader has a retry button; silent retries would only look like a hang
  });

  // Questions already here win over a failed reload in the background (e.g. coming back to the
  // tab): react-query keeps `data` and sets `isError`, and the quiz must keep going. The error
  // page is only for when there are no questions at all.
  let content: React.ReactNode;
  if (isPending) {
    content = <Loading />;
  } else if (!data) {
    content = (
      <QuizNotice
        message="โหลดคำถามไม่สำเร็จ ลองอีกครั้งนะ"
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  } else if (data.questions.length === 0) {
    content = (
      <QuizNotice
        message="ตอนนี้ยังไม่มีคำถาม ลองอีกครั้งนะ"
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  } else {
    content = <QuizSession questions={data.questions} />;
  }

  return (
    <main className="mx-auto w-full max-w-120 px-4 py-8 md:max-w-3xl md:py-12">
      <h1 className="mb-6 font-heading text-h1 font-bold">แบบทดสอบ</h1>
      {content}
    </main>
  );
}

/** Answers + the saved draft. Mounted once the questions are here, so ids are known. */
function QuizSession({ questions }: { questions: readonly Question[] }) {
  const ordered = useMemo(() => orderQuestions(questions), [questions]);
  const ids = useMemo(() => ordered.map((question) => question.id), [ordered]);
  const { answers, ready, setAnswer } = useQuizDraft(ids);

  if (!ready) return <Loading />;
  return <QuizPlay ordered={ordered} answers={answers} onAnswer={setAnswer} />;
}

type QuizPlayProps = {
  ordered: readonly Question[];
  answers: Answers;
  onAnswer: (id: number, value: number) => void;
};

function QuizPlay({ ordered, answers, onAnswer }: QuizPlayProps) {
  // Starts where the reader stopped. It is read once: answering must not move the page by itself.
  const [index, setIndex] = useState(() => firstUnansweredIndex(answers, ordered));
  const question = ordered[index];
  if (!question) return null;

  return (
    <div className="flex flex-col gap-8">
      <QuizProgressBar
        answered={answeredCount(answers, ordered)}
        total={ordered.length}
        position={index + 1}
      />
      <QuizQuestion
        key={question.id}
        question={question}
        value={answers[question.id]}
        onChange={(value) => onAnswer(question.id, value)}
      />
      <QuizNav
        canGoBack={index > 0}
        canGoNext={index < ordered.length - 1}
        onBack={() => setIndex(index - 1)}
        onNext={() => setIndex(index + 1)}
        canSubmit={canSubmit(answers, ordered)}
        remaining={remainingCount(answers, ordered)}
      />
    </div>
  );
}
