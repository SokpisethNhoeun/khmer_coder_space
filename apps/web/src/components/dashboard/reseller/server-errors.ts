"use client";

import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { FetchError } from "@/lib/client/fetcher";

/** What the caller still has to render itself after the error was mapped. */
export type ServerErrorOutcome = { emailTaken: boolean };

/**
 * Put an API error next to the right form field instead of (only) a toast.
 * - VALIDATION "<field>: <message>" → that field (when the form has it), else the form root.
 * - SLUG_TAKEN → "slug"; EMAIL_TAKEN → "email" when editable, else `emailTaken: true` for the caller.
 * - anything else → form root.
 */
export function applyServerError<T extends FieldValues>(
  e: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): ServerErrorOutcome {
  const has = (name: string): name is Path<T> => (fields as readonly string[]).includes(name);
  const message = e instanceof Error && e.message ? e.message : "Something went wrong";

  if (e instanceof FetchError) {
    if (e.code === "SLUG_TAKEN" && has("slug")) {
      setError("slug" as Path<T>, { type: "server", message }, { shouldFocus: true });
      return { emailTaken: false };
    }
    if (e.code === "EMAIL_TAKEN") {
      if (has("email")) {
        setError("email" as Path<T>, { type: "server", message }, { shouldFocus: true });
        return { emailTaken: false };
      }
      return { emailTaken: true };
    }
    if (e.code === "VALIDATION") {
      const m = /^([A-Za-z][\w.]*):\s*(.+)$/.exec(message);
      if (m && has(m[1]!)) {
        setError(m[1] as Path<T>, { type: "server", message: m[2]! }, { shouldFocus: true });
        return { emailTaken: false };
      }
    }
  }
  setError("root", { type: "server", message });
  return { emailTaken: false };
}
