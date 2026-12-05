"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight } from "lucide-react";
import { sileo } from "sileo";
import { WithdrawalInput, type WithdrawalView } from "@shop/core/client";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/client/fetcher";
import { money } from "@/lib/client/format";
import { toCents } from "@/components/dashboard/money";
import { MethodSelect } from "./method-select";

type Props = { earnings: string; minWithdrawal: string };

/** Earnings withdrawal form: amount ≥ minWithdrawal and ≤ earnings (integer cents), method, account info. */
export function WithdrawDialog({ earnings, minWithdrawal }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const minCents = toCents(minWithdrawal) ?? 0;
  const maxCents = toCents(earnings) ?? 0;
  const canWithdraw = maxCents > 0 && maxCents >= minCents;

  const schema = useMemo(
    () =>
      WithdrawalInput.superRefine((v, ctx) => {
        const cents = toCents(v.amount);
        if (cents === null) return;
        if (cents < minCents || cents <= 0) {
          ctx.addIssue({ code: "custom", path: ["amount"], message: `Minimum withdrawal is ${money(minWithdrawal)}` });
        } else if (cents > maxCents) {
          ctx.addIssue({ code: "custom", path: ["amount"], message: `You can withdraw up to ${money(earnings)}` });
        }
      }),
    [minCents, maxCents, minWithdrawal, earnings],
  );

  const form = useForm<WithdrawalInput>({
    resolver: zodResolver(schema),
    defaultValues: { amount: "", method: "ABA", accountInfo: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: WithdrawalInput) {
    try {
      await apiPost<WithdrawalView>("/api/reseller/withdrawals", values);
    } catch {
      return; // fetcher already showed the error toast
    }
    sileo.success({ title: "Withdrawal requested", description: `${money(values.amount)} via ${values.method}` });
    setOpen(false);
    form.reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button disabled={!canWithdraw} />}>
        <ArrowUpRight />
        Withdraw
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw earnings</DialogTitle>
          <DialogDescription>
            Available {money(earnings)}. Minimum {money(minWithdrawal)}. The amount is taken from your earnings now and
            paid out by the admin.
          </DialogDescription>
        </DialogHeader>
        <form id="withdraw-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.amount}>
              <FieldLabel htmlFor="withdraw-amount">Amount (USD)</FieldLabel>
              <Input
                id="withdraw-amount"
                inputMode="decimal"
                placeholder={minWithdrawal}
                aria-invalid={!!errors.amount}
                {...form.register("amount")}
              />
              <FieldError errors={[errors.amount]} />
            </Field>
            <Field data-invalid={!!errors.method}>
              <FieldLabel htmlFor="withdraw-method">Method</FieldLabel>
              <MethodSelect id="withdraw-method" aria-invalid={!!errors.method} {...form.register("method")} />
              <FieldError errors={[errors.method]} />
            </Field>
            <Field data-invalid={!!errors.accountInfo}>
              <FieldLabel htmlFor="withdraw-account">Account info</FieldLabel>
              <Input
                id="withdraw-account"
                placeholder="Account name and number"
                aria-invalid={!!errors.accountInfo}
                {...form.register("accountInfo")}
              />
              <FieldDescription>Where the admin should send the money.</FieldDescription>
              <FieldError errors={[errors.accountInfo]} />
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button type="submit" form="withdraw-form" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Request withdrawal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
