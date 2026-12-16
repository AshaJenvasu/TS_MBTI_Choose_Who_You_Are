import type { GetResultResponse } from "@/features/assessment/schemas/get-result.schema";
import { CharacterImage } from "./character-image";

type ResultCardProps = Pick<GetResultResponse, "mbtiType" | "character" | "house"> & {
  onImageSettled?: () => void;
};

export const CARD_FRAME = "mx-[4px] rounded-arch border-[5px] border-ink ring-4 ring-primary shadow-glow";

/** The result card of DESIGN.md: picture, type, house, tagline, body. */
export function ResultCard({ mbtiType, character, house, onImageSettled }: ResultCardProps) {
  return (
    <article
      className={`${CARD_FRAME} flex flex-col items-center gap-2 bg-card px-3.5 pt-3.5 pb-5 text-center text-ink`}
    >
      <CharacterImage name={character.name} src={character.imageUrl} onSettled={onImageSettled} />
      <h1 className="font-heading text-type font-black tracking-wide">{mbtiType}</h1>
      <p className="rounded-field bg-ink px-5 py-1 font-heading text-h2 font-bold text-primary">{`บ้าน ${house}`}</p>
      <p className="font-heading text-h2 font-bold">{character.tagline}</p>
      <p className="text-small">{character.body}</p>
    </article>
  );
}
