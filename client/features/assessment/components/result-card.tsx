import type { GetResultResponse } from "@/features/assessment/schemas/get-result.schema";
import { CharacterImage } from "./character-image";

type ResultCardProps = Pick<GetResultResponse, "mbtiType" | "character" | "house">;

/** The result card of DESIGN.md: picture, type, house, tagline, body. Plain: no house colour or glow yet. */
export function ResultCard({ mbtiType, character, house }: ResultCardProps) {
  return (
    <article className="mx-[4px] flex flex-col items-center gap-2 rounded-arch border-[5px] border-ink bg-card px-3.5 pt-3.5 pb-5 text-center text-ink ring-4 ring-primary">
      <CharacterImage name={character.name} src={character.imageUrl} />
      <h1 className="font-heading text-type font-black tracking-wide">{mbtiType}</h1>
      <p className="rounded-field bg-ink px-5 py-1 font-heading text-h2 font-bold text-primary">{`บ้าน ${house}`}</p>
      <p className="font-heading text-h2 font-bold">{character.tagline}</p>
      <p className="text-small">{character.body}</p>
    </article>
  );
}
