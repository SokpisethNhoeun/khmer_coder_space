"use client";

import type { FieldError as RhfFieldError, UseFormRegisterReturn } from "react-hook-form";
import { SlugField } from "./slug-field";
import { TextField } from "./text-field";
import type { SlugStatus } from "./use-slug-check";

type Reg = { registration: UseFormRegisterReturn; error?: RhfFieldError };

/** Phone + store name + subdomain (live check) — shared by the email, Google and upgrade forms. */
export function StoreDetailsFields({
  origin,
  phone,
  storeName,
  slug,
  slugValue,
  slugCheck,
}: {
  origin: string;
  phone: Reg;
  storeName: Reg;
  slug: Reg;
  slugValue: string;
  slugCheck: { status: SlugStatus; reason: string | null };
}) {
  return (
    <>
      <TextField
        id="phone"
        label="Phone"
        type="tel"
        autoComplete="tel"
        placeholder="+855 12 345 678"
        registration={phone.registration}
        error={phone.error}
      />
      <TextField
        id="storeName"
        label="Store name"
        placeholder="My Game Shop"
        autoComplete="off"
        description="2-40 characters: letters, numbers, spaces and simple punctuation."
        registration={storeName.registration}
        error={storeName.error}
      />
      <SlugField
        origin={origin}
        value={slugValue}
        registration={slug.registration}
        error={slug.error}
        status={slugCheck.status}
        reason={slugCheck.reason}
      />
    </>
  );
}
