"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleAlert, RefreshCw } from "lucide-react";
import { fetchQuestions } from "@/features/assessment/api/questions";

/** Smoke test of the whole pipe: browser → /api proxy → Hono. Not a real screen. */
export function QuestionsSmoke() {
  const { data, error, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["questions"],
    queryFn: fetchQuestions,
    retry: false, // a smoke test should show a broken pipe at once
  });

  if (isPending) {
    return (
      <div role="status" className="flex items-center gap-3">
        <span className="loading loading-spinner loading-md" aria-hidden="true" />
        <span>Loading questions…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="alert alert-error flex-col items-start sm:flex-row sm:items-center">
        <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
        <span className="flex-1 break-words">{error.message}</span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          Retry
        </button>
      </div>
    );
  }

  const first = data.questions[0];
  if (!first) {
    return (
      <p data-testid="empty" className="rounded-lg border border-dashed p-4">
        No questions returned.
      </p>
    );
  }

  return (
    <dl className="grid gap-4 md:grid-cols-[12rem_1fr]">
      <dt className="font-semibold">Questions</dt>
      <dd data-testid="question-count">{data.questions.length}</dd>
      <dt className="font-semibold">First question</dt>
      <dd data-testid="first-question" className="break-words">
        {first.text}
      </dd>
    </dl>
  );
}
