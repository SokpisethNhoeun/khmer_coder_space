'use client';

import { useId, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import type { WithdrawalView } from '@shop/core/client';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { money } from '@/lib/client/format';

const NOTE_MAX = 300;

type Props = {
  withdrawal: WithdrawalView;
  /** Throws on failure (fetcher already toasted) — the dialog then stays open. */
  onConfirm: (note: string | undefined) => Promise<void>;
};

/** "Mark paid" confirmation with an OPTIONAL admin note (ConfirmDialog's reason field is required). */
export function MarkPaidDialog({ withdrawal, onConfirm }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const isDeposit = withdrawal.source === 'DEPOSIT';

  function handleOpenChange(next: boolean) {
    if (busy) return;
    setOpen(next);
    if (!next) setNote('');
  }

  async function confirm() {
    setBusy(true);
    try {
      const trimmed = note.trim();
      await onConfirm(trimmed ? trimmed : undefined);
      setOpen(false);
      setNote('');
    } catch {
      // fetcher already showed the error toast; keep the dialog open.
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button size='sm' variant='outline'>
            <CheckCircle2 />
            Mark paid
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Mark {money(withdrawal.amount)} as paid?</AlertDialogTitle>
          <AlertDialogDescription>
            Confirm you sent {money(withdrawal.amount)} to {withdrawal.storeName} via {withdrawal.method} (
            {withdrawal.accountInfo}).
            {isDeposit && ' This is the store-close deposit refund: the store will be CLOSED.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor={`${id}-note`}>Note to reseller (optional)</Label>
          <Textarea
            id={`${id}-note`}
            value={note}
            maxLength={NOTE_MAX}
            rows={3}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button disabled={busy} onClick={() => void confirm()}>
            {busy && <Loader2 className='animate-spin' />}
            Mark paid
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default MarkPaidDialog;
