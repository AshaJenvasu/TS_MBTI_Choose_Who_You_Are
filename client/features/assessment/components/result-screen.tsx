"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { fetchResult, ResultFetchError } from "@/features/assessment/api/result";
import { browserStorage } from "@/features/assessment/hooks/browser-storage";
import { readGuestToken } from "@/features/assessment/hooks/guest-token-storage";
import { Button } from "@/shared/ui/button";
import { AxisBreakdown } from "./axis-breakdown";
import { CompatibilityTypes } from "./compatibility-types";
import { LoadingStatus } from "./loading-status";
import { QuizNotice } from "./quiz-notice";
import { ResultCard } from "./result-card";

export function ResultScreen({ resultId }: { resultId: string }) {
  const router = useRouter();
  const { data, error, isPending, refetch, isFetching } = useQuery({
    queryKey: ["result", resultId],
    // The token is read when the request is made (in the browser), never kept in the key or the URL.
    queryFn: () => fetchResult(resultId, readGuestToken(browserStorage(), resultId)),
    retry: false, // the reader has a retry button; silent retries would only look like a hang
  });

  // A result already on screen wins over a failed reload in the background (e.g. coming back to the
  // tab): react-query keeps `data` and sets the error, and the result must stay. The error page is
  // only for when there is no result at all.
  let content: React.ReactNode;
  if (isPending) {
    content = <LoadingStatus message="กำลังโหลดผล…" />;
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
        <ResultCard mbtiType={data.mbtiType} character={data.character} house={data.house} />
        <AxisBreakdown breakdown={data.breakdown} />
        <CompatibilityTypes
          goldenPair={data.goldenPair}
          compatibleTypes={data.compatibleTypes}
          challengingTypes={data.challengingTypes}
        />
      </div>
    );
  }

  return <main className="mx-auto w-full max-w-112 px-4 py-4 md:py-12">{content}</main>;
}
