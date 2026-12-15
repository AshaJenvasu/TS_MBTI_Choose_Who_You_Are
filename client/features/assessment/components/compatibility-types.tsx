import type { GetResultResponse } from "@/features/assessment/schemas/get-result.schema";

type CompatibilityTypesProps = Pick<
  GetResultResponse,
  "goldenPair" | "compatibleTypes" | "challengingTypes"
>;

function TypeGroup({ id, title, types }: { id: string; title: string; types: readonly string[] }) {
  if (types.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="font-heading text-h2 font-bold">
        {title}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {types.map((type) => (
          <li
            key={type}
            className="rounded-field border-2 border-base-content px-4 py-1 font-semibold"
          >
            {type}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CompatibilityTypes({
  goldenPair,
  compatibleTypes,
  challengingTypes,
}: CompatibilityTypesProps) {
  return (
    <div className="flex flex-col gap-4">
      <TypeGroup id="golden-heading" title="คู่ทอง" types={[goldenPair]} />
      <TypeGroup id="good-heading" title="เข้ากันดี" types={compatibleTypes} />
      <TypeGroup id="watch-heading" title="ต้องระวัง" types={challengingTypes} />
      <p className="text-small text-muted">ความเข้ากันนี้ตามความนิยมในชุมชน MBTI</p>
    </div>
  );
}
