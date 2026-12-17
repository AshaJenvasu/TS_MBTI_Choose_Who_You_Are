"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { fetchResult, ResultFetchError } from "@/features/assessment/api/result";
import { browserStorage } from "@/features/assessment/hooks/browser-storage";
import { readGuestToken } from "@/features/assessment/hooks/guest-token-storage";
import { useReveal } from "@/features/assessment/hooks/use-reveal";
import { Button } from "@/shared/ui/button";
import { AxisBreakdown } from "./axis-breakdown";
import { CompatibilityTypes } from "./compatibility-types";
import { LoadingStatus } from "./loading-status";
import { QuizNotice } from "./quiz-notice";
import { ResultCard } from "./result-card";
import { RevealCard } from "./reveal-card";

export function ResultScreen({ resultId }: { resultId: string }) {
  const router = useRouter();
  const { data, error, isPending, refetch, isFetching } = useQuery({
    queryKey: ["result", resultId],
    // The token is read when the request is made (in the browser), never kept in the key or the URL.
    queryFn: () => fetchResult(resultId, readGuestToken(browserStorage(), resultId)),
    retry: false, // the reader has a retry button; silent retries would only look like a hang
  });
  const reveal = useReveal(resultId, data !== undefined);
  const faceUp = reveal.phase !== "waiting" && reveal.phase !== "ready";
  const playing = reveal.phase === "revealing" || reveal.phase === "celebrating";
  const card = (
    <RevealCard
      phase={reveal.phase}
      motion={reveal.motion}
      onFlip={reveal.flip}
      onSkip={reveal.skip}
    >
      {data && (
        <ResultCard
          mbtiType={data.mbtiType}
          character={data.character}
          house={data.house}
          onImageSettled={reveal.imageSettled}
        />
      )}
    </RevealCard>
  );

  // A result already on screen wins over a failed reload in the background (e.g. coming back to the
  // tab): react-query keeps `data` and sets the error, and the result must stay. The error page is
  // only for when there is no result at all.
  let content: React.ReactNode;
  if (isPending) {
    content = reveal.phase === "done" ? <LoadingStatus message="กำลังโหลดผล…" /> : card;
  } else if (!data) {
    content =
      error instanceof ResultFetchError && error.kind === "not-found" ? (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-box border border-error bg-base-200 p-4"
        >
          <p className="flex items-start gap-3">
            <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0 text-error" />
            <span>ไม่พบผลนี้</span>
          </p>
          <Button onClick={() => router.push("/quiz")}>ไปทำแบบทดสอบ</Button>
        </div>
      ) : (
        <QuizNotice
          message="โหลดผลไม่สำเร็จ ลองอีกครั้งนะ"
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      );
  } else {
    content = (
      <div className="flex flex-col gap-8">
        {card}
        {faceUp && (
          <>
            <AxisBreakdown mbtiType={data.mbtiType} breakdown={data.breakdown} />
            <CompatibilityTypes
              goldenPair={data.goldenPair}
              compatibleTypes={data.compatibleTypes}
              challengingTypes={data.challengingTypes}
            />
          </>
        )}
      </div>
    );
  }

  return (
    <div
      data-house={data && faceUp ? data.house : undefined}
      className="isolate min-h-dvh overflow-x-clip transition-[background-color] delay-(--reveal-start) duration-(--reveal-burst)"
      style={
        playing
          ? ({
              "--reveal-hold": `${reveal.timing.holdMs}ms`,
              "--reveal-turn": `${reveal.timing.turnMs}ms`,
              "--reveal-start": `${reveal.timing.holdMs + reveal.timing.turnMs}ms`,
              "--reveal-burst": `${reveal.timing.burstMs}ms`,
              "--reveal-celebrate": `${reveal.timing.celebrateMs}ms`,
            } as React.CSSProperties)
          : undefined
      }
    >
      <main className="mx-auto w-full max-w-112 px-4 py-4 md:py-12">{content}</main>
    </div>
  );
}
