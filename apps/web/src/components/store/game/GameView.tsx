"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { PRESETS, type InputPresetName, type PlayerInput } from "@shop/core/client";
import { BuyBar } from "./BuyBar";
import { BuySummary } from "./BuySummary";
import { GameHeader } from "./GameHeader";
import { InputFields } from "./InputFields";
import { PackageList } from "./PackageList";
import { useBuy } from "./use-buy";
import { initialValues, validatePlayerInput, type FieldErrors, type GamePackage, type PlayerFormValues } from "./buy-form";

export type GameViewProps = {
  game: {
    slug: string;
    name: string;
    imageUrl: string | null;
    tagline: string | null;
    currencyName: string | null;
    inputPreset: InputPresetName;
    packages: GamePackage[];
  };
  loggedIn: boolean;
  savedIds: PlayerInput;
  initialPackageId: string | null;
};

/** /game/[slug]: header, package picker, player fields, desktop summary + mobile sticky Buy bar. */
export function GameView({ game, loggedIn, savedIds, initialPackageId }: GameViewProps) {
  const fields = PRESETS[game.inputPreset].fields;
  const [selectedId, setSelectedId] = useState<string | null>(initialPackageId);
  const [errors, setErrors] = useState<FieldErrors>({});
  const { register, handleSubmit } = useForm<PlayerFormValues>({ defaultValues: initialValues(savedIds) });
  const { loading, buy, goLogin } = useBuy(game.slug, loggedIn);

  const selected = game.packages.find((p) => p.id === selectedId) ?? null;

  const onSubmit = handleSubmit(async (values) => {
    if (!selected || loading) return;
    if (!loggedIn) {
      goLogin(selected.id);
      return;
    }
    const result = validatePlayerInput(game.inputPreset, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    await buy(selected.id, result.data);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-24 md:pb-0">
      <GameHeader name={game.name} imageUrl={game.imageUrl} tagline={game.tagline} currencyName={game.currencyName} />
      <PackageList packages={game.packages} selectedId={selectedId} onSelect={setSelectedId} />
      <InputFields fields={fields} register={register} errors={errors} disabled={loading} />
      <BuySummary selected={selected} loading={loading} loggedIn={loggedIn} />
      <BuyBar selected={selected} loading={loading} />
    </form>
  );
}
