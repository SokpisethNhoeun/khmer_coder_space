import { Gem } from "lucide-react";
import { GameImage } from "@/components/store/shared/GameImage";

type GameHeaderProps = {
  name: string;
  imageUrl: string | null;
  tagline: string | null;
  currencyName: string | null;
};

/** Game image + name + tagline (+ in-game currency name). */
export function GameHeader({ name, imageUrl, tagline, currencyName }: GameHeaderProps) {
  return (
    <div className="bg-card flex items-center gap-4 rounded-2xl border p-4 shadow-xs">
      <GameImage src={imageUrl} name={name} className="size-20 w-20 shrink-0" priority />
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
        {tagline ? <p className="text-muted-foreground text-sm">{tagline}</p> : null}
        {currencyName ? (
          <p className="flex w-fit items-center gap-1.5 rounded-full bg-(--brand)/10 px-2.5 py-0.5 text-xs font-medium text-(--brand-text)">
            <Gem className="size-3.5" aria-hidden />
            {currencyName}
          </p>
        ) : null}
      </div>
    </div>
  );
}
