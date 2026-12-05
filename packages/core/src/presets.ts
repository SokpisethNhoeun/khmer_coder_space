/**
 * Game input presets (§4.10). Lives in code (not the DB) so the web form, AI tools and
 * server validation share ONE definition. Client-safe: no DB imports.
 */
import { z } from "zod";
import type { InputPresetName } from "./types";

export type FieldKey = "playerId" | "zoneId" | "server";

export type FieldSpec = {
  key: FieldKey;
  label: string;
  type: "text" | "select";
  placeholder?: string;
  options?: string[];
};

export type PlayerInput = { playerId?: string; zoneId?: string; server?: string };

export const UID_SERVERS = ["Asia", "America", "Europe", "TW/HK/MO"] as const;

const t = (max: number) => z.string().trim().max(max);

export type PresetDef = {
  fields: FieldSpec[];
  /** Validates the player fields for this preset and strips any field the preset does not use. */
  schema: z.ZodType<PlayerInput>;
  format(v: PlayerInput): string;
};

export const PRESETS: Record<InputPresetName, PresetDef> = {
  PLAYER_ID: {
    fields: [{ key: "playerId", label: "Player ID", type: "text", placeholder: "12345678" }],
    schema: z
      .object({ playerId: t(15).regex(/^\d{4,15}$/, "Player ID must be 4–15 digits") })
      .transform((v): PlayerInput => ({ playerId: v.playerId })),
    format: (v) => v.playerId ?? "",
  },
  PLAYER_ID_ZONE: {
    fields: [
      { key: "playerId", label: "Player ID", type: "text", placeholder: "12345678" },
      { key: "zoneId", label: "Zone ID", type: "text", placeholder: "1234" },
    ],
    schema: z
      .object({
        playerId: t(15).regex(/^\d{4,15}$/, "Player ID must be 4–15 digits"),
        zoneId: t(6).regex(/^\d{1,6}$/, "Zone ID must be 1–6 digits"),
      })
      .transform((v): PlayerInput => ({ playerId: v.playerId, zoneId: v.zoneId })),
    format: (v) => `${v.playerId ?? ""} (${v.zoneId ?? ""})`,
  },
  UID_SERVER: {
    fields: [
      { key: "playerId", label: "UID", type: "text", placeholder: "812345678" },
      { key: "server", label: "Server", type: "select", options: [...UID_SERVERS] },
    ],
    schema: z
      .object({
        playerId: t(10).regex(/^\d{9,10}$/, "UID must be 9–10 digits"),
        server: z.enum(UID_SERVERS, { message: "Choose a server" }),
      })
      .transform((v): PlayerInput => ({ playerId: v.playerId, server: v.server })),
    format: (v) => `${v.playerId ?? ""} · ${v.server ?? ""}`,
  },
  RIOT_ID: {
    fields: [{ key: "playerId", label: "Riot ID", type: "text", placeholder: "Player#SEA1" }],
    schema: z
      .object({ playerId: t(22).regex(/^.{3,16}#[A-Za-z0-9]{2,5}$/, "Riot ID must look like Name#TAG") })
      .transform((v): PlayerInput => ({ playerId: v.playerId })),
    format: (v) => v.playerId ?? "",
  },
  PLAYER_TAG: {
    fields: [{ key: "playerId", label: "Player Tag", type: "text", placeholder: "#2PP9QYL8V" }],
    schema: z
      .object({ playerId: t(13).regex(/^#?[0289PYLQGRJCUV]{3,12}$/i, "Player Tag must look like #2PP9QYL8V") })
      .transform((v): PlayerInput => ({ playerId: `#${v.playerId.replace(/^#/, "").toUpperCase()}` })),
    format: (v) => v.playerId ?? "",
  },
  NONE: {
    fields: [],
    schema: z.object({}).transform((): PlayerInput => ({})),
    format: () => "Gift card",
  },
};

/** Validate player fields with the game's preset. Returns only the fields that preset uses. */
export function parsePlayerInput(preset: InputPresetName, input: PlayerInput): PlayerInput {
  return PRESETS[preset].schema.parse(input);
}
