import { Coins } from "lucide-react";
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
    <div className="flex items-center gap-4">
      <GameImage src={imageUrl} name={name} className="size-20 w-20 shrink-0" priority />
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold">{name}</h1>
        {tagline ? <p className="text-muted-foreground text-sm">{tagline}</p> : null}
        {currencyName ? (
          <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <Coins className="size-4" aria-hidden />
            {currencyName}
          </p>
        ) : null}
      </div>
    </div>
  );
}
