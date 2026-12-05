"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DoorClosed } from "lucide-react";
import { sileo } from "sileo";
import { StoreCloseInput, type WithdrawalView } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/client/fetcher";
import { money } from "@/lib/client/format";
import { MethodSelect } from "./method-select";

type Props = { slug: string; deposit: string };

/** Close store: pick payout method + account, type the subdomain to confirm → CLOSING + deposit refund request. */
export function CloseStoreDialog({ slug, deposit }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const expected = slug.toLowerCase();

  const schema = useMemo(
    () =>
      StoreCloseInput.refine((v) => v.confirmSlug === expected, {
        path: ["confirmSlug"],
        message: "Type your subdomain to confirm",
      }),
    [expected],
  );

  const form = useForm<StoreCloseInput>({
    resolver: zodResolver(schema),
    defaultValues: { method: "ABA", accountInfo: "", confirmSlug: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const typed = form.watch("confirmSlug");
  const confirmed = typed.trim().toLowerCase() === expected;

  async function onSubmit(values: StoreCloseInput) {
    try {
      await apiPost<WithdrawalView>("/api/reseller/close-store", values);
    } catch {
      return; // fetcher already showed the error toast
    }
    sileo.success({ title: "Store closing", description: "Your deposit refund has been requested." });
    setOpen(false);
    form.reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" />}>
        <DoorClosed />
        Close store
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Close your store</DialogTitle>
          <DialogDescription>
            Your store stops taking orders right away and your {money(deposit)} deposit is refunded once the admin pays
            it out. Your earnings stay withdrawable.
          </DialogDescription>
        </DialogHeader>
        <form id="close-store-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.method}>
              <FieldLabel htmlFor="close-method">Refund method</FieldLabel>
              <MethodSelect id="close-method" aria-invalid={!!errors.method} {...form.register("method")} />
              <FieldError errors={[errors.method]} />
            </Field>
            <Field data-invalid={!!errors.accountInfo}>
              <FieldLabel htmlFor="close-account">Account info</FieldLabel>
              <Input
                id="close-account"
                placeholder="Account name and number"
                aria-invalid={!!errors.accountInfo}
                {...form.register("accountInfo")}
              />
              <FieldError errors={[errors.accountInfo]} />
            </Field>
            <Field data-invalid={!!errors.confirmSlug}>
              <FieldLabel htmlFor="close-confirm">
                Type <span className="font-mono font-semibold">{slug}</span> to confirm
              </FieldLabel>
              <Input
                id="close-confirm"
                autoComplete="off"
                spellCheck={false}
                placeholder={slug}
                aria-invalid={!!errors.confirmSlug}
                {...form.register("confirmSlug")}
              />
              <FieldError errors={[errors.confirmSlug]} />
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button type="submit" form="close-store-form" variant="destructive" disabled={!confirmed || isSubmitting}>
            {isSubmitting ? "Closing..." : "Close store"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
