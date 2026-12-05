'use client';

import { type ReactElement, type ReactNode, useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const REASON_MIN = 2;
const REASON_MAX = 300;

export type ConfirmDialogProps = {
  /** The element that opens the dialog, e.g. `<Button size="sm">Deliver</Button>`. */
  trigger: ReactElement;
  title: string;
  description: ReactNode;
  confirmText: string;
  /** May be async; the dialog stays open (and shows a spinner) until it resolves; closes on success. */
  onConfirm: (reason?: string) => void | Promise<void>;
  /** The user must type this exact text to enable the confirm button (e.g. a subdomain). */
  requireText?: string;
  /** Show a required reason/note textarea; its trimmed value is passed to onConfirm. */
  withReason?: boolean;
  reasonLabel?: string;
  destructive?: boolean;
};

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmText,
  onConfirm,
  requireText,
  withReason = false,
  reasonLabel = 'Reason',
  destructive = false
}: ConfirmDialogProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const trimmedReason = reason.trim();
  const textOk = !requireText || typed.trim() === requireText;
  const reasonOk = !withReason || (trimmedReason.length >= REASON_MIN && trimmedReason.length <= REASON_MAX);
  const canConfirm = textOk && reasonOk && !busy;

  function handleOpenChange(next: boolean) {
    if (busy) return;
    setOpen(next);
    if (!next) {
      setTyped('');
      setReason('');
    }
  }

  async function confirm() {
    if (!canConfirm) return;
    setBusy(true);
    try {
      await onConfirm(withReason ? trimmedReason : undefined);
      setOpen(false);
      setTyped('');
      setReason('');
    } catch {
      // The caller (fetcher) already showed a toast; keep the dialog open so the user can retry.
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {(withReason || requireText) && (
          <div className='flex flex-col gap-3'>
            {withReason && (
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor={`${id}-reason`}>{reasonLabel}</Label>
                <Textarea
                  id={`${id}-reason`}
                  value={reason}
                  maxLength={REASON_MAX}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                />
              </div>
            )}
            {requireText && (
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor={`${id}-confirm`}>
                  Type <span className='font-mono font-semibold'>{requireText}</span> to confirm
                </Label>
                <Input
                  id={`${id}-confirm`}
                  value={typed}
                  autoComplete='off'
                  onChange={(e) => setTyped(e.target.value)}
                />
              </div>
            )}
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={!canConfirm}
            onClick={() => void confirm()}
          >
            {busy && <Loader2 className='animate-spin' />}
            {confirmText}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default ConfirmDialog;
